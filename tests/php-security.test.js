const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { spawn, spawnSync } = require('node:child_process');
const { freePort, waitForPort } = require('./helpers/ports');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

/* Runs dashticz_normalize_host_input() through the real PHP interpreter
   (not a regex on the source) so the fix for the exact reported bug -
   "http://192.168.1.6/" (pasted scheme + trailing slash) producing
   "Remote host could not be resolved." because it got concatenated into
   "http://http://192.168.1.6/:9000/jsonrpc.js" - is verified against
   actual PHP semantics, not just a pattern match. */
function normalizeHostInput(value) {
  const securityPhp = path.join(root, 'vendor/dashticz/security.php');
  const script = `require '${securityPhp}'; echo json_encode(dashticz_normalize_host_input(${JSON.stringify(value)}));`;
  const result = spawnSync('php', ['-r', script], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

/* Runs vendor/dashticz/lms/index.php's header setup + shutdown-handler
   registration (everything before its own try/catch) followed by a
   deliberate, uncatchable fatal error, to prove the shutdown handler turns
   that into the fixed JSON error message instead of the empty/broken
   response a bare PHP fatal error would otherwise produce (see the
   "Content-Length: 0" HTTP 500 reported for a live, genuinely unreachable
   LMS server - a fatal error the try/catch's `catch (RuntimeException)`
   can't see at all). */
function lmsShutdownFatalOutput() {
  const source = read('vendor/dashticz/lms/index.php');
  const marker = '/* Single backend bridge';
  const cut = source.indexOf(marker);
  assert.ok(cut !== -1, 'try/catch marker not found in lms/index.php');
  const prefix =
    source.slice(0, cut) +
    '\ndashticz_lms_test_only_undefined_function_call();\n';
  // __DIR__ resolves against the process cwd under `php -r`, and the file's
  // own require_once(__DIR__ . '/../security.php') expects to sit in
  // vendor/dashticz/lms/, so cwd is pointed there to match.
  const result = spawnSync('php', ['-r', prefix.replace(/^<\?php\n?/, '')], {
    encoding: 'utf8',
    cwd: path.join(root, 'vendor/dashticz/lms'),
  });
  return result.stdout;
}

/* Runs the real vendor/dashticz/lms/index.php end to end, over a real HTTP
   request, with the curl extension disabled (`php -n`, confirmed by the
   test below to actually remove ext-curl in this environment) - exactly
   like the live PHP-FPM/Apache request that produced "Uncaught Error:
   Undefined constant \"CURLOPT_POST\"" (an ext-curl-less server built a
   CURLOPT_* array as part of *calling* dashticz_lms_curl(), before that
   function's own function_exists('curl_init') guard was ever reached).
   php://input only ever carries a request body under a web SAPI (Apache/
   FPM/the CLI dev server) - a direct `php -r`/`php file.php` invocation
   always sees it as empty, so a real `php -S` server is required here
   rather than piping into a CLI invocation. Confirms the guard moved into
   the try block actually prevents the crash, not just that the source
   contains the check.
   `-n` also drops ext-json on PHP < 8 (where it's a loadable module,
   unlike 8.0+ where it's a permanent core extension) - explicitly
   reloading it keeps json_decode()/json_encode() (used by both the
   request parser and the shutdown handler's own fallback) working while
   curl stays disabled, so this only ever exercises the curl guard. */
async function lmsRequestWithoutCurl(payload) {
  const port = await freePort();
  const proc = spawn(
    'php',
    [
      '-n',
      '-d',
      'extension=json',
      '-d',
      'display_errors=0',
      '-S',
      `127.0.0.1:${port}`,
    ],
    { cwd: root }
  );
  let serverStderr = '';
  proc.stderr.on('data', (chunk) => {
    serverStderr += chunk;
  });
  try {
    const deadline = Date.now() + 3000;
    let ready = false;
    while (Date.now() < deadline && !ready) {
      const probe = spawnSync('curl', [
        '-s',
        '-S',
        '-o',
        '/dev/null',
        '-w',
        '%{http_code}',
        `http://127.0.0.1:${port}/`,
      ]);
      if (probe.stdout && probe.stdout.toString().trim() !== '000')
        ready = true;
    }
    const result = spawnSync(
      'curl',
      [
        '-s',
        '-S',
        '-X',
        'POST',
        '-H',
        'Content-Type: application/json',
        '-H',
        `Origin: http://127.0.0.1:${port}`,
        '-H',
        `Host: 127.0.0.1:${port}`,
        '--data',
        JSON.stringify(payload),
        `http://127.0.0.1:${port}/vendor/dashticz/lms/index.php`,
      ],
      { encoding: 'utf8' }
    );
    // A brief settle so the server's own stderr (its per-request access log
    // line, or a fatal error) has actually been flushed and read before it
    // gets attached to the diagnostics below.
    await new Promise((resolve) => setTimeout(resolve, 200));
    return {
      stdout: result.stdout,
      stderr: result.stderr,
      curlStatus: result.status,
      curlError: result.error ? result.error.message : null,
      serverStderr,
    };
  } finally {
    proc.kill();
  }
}

/* vendor/dashticz/lms/index.php's own top level reads php://input and can
   die() (dashticz_require_same_origin/dashticz_json_error), so it can't be
   require()'d directly from a CLI one-liner - only the function definitions
   (everything from dashticz_lms_read_input() onward) are pulled out and
   required, to call dashticz_lms_connect_error_reason() in isolation. */
function lmsConnectErrorReason(errno) {
  const source = read('vendor/dashticz/lms/index.php');
  const marker = 'function dashticz_lms_read_input';
  const cut = source.indexOf(marker);
  assert.ok(cut !== -1, 'dashticz_lms_read_input() not found in lms/index.php');
  const securityPhp = path.join(root, 'vendor/dashticz/security.php');
  const funcsFile = path.join(
    os.tmpdir(),
    `dashticz-lms-funcs-${process.pid}.php`
  );
  fs.writeFileSync(funcsFile, '<?php\n' + source.slice(cut));
  try {
    const script = `require '${securityPhp}'; require '${funcsFile}'; echo dashticz_lms_connect_error_reason(${Number(errno)});`;
    const result = spawnSync('php', ['-r', script], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  } finally {
    fs.unlinkSync(funcsFile);
  }
}

/* cors.php / nocache.php relay untrusted remote bodies. Opened as a page, a
   remote text/html or image/svg+xml document must not run scripts in the
   dashboard origin, so the response carries nosniff and a sandbox CSP. */
test('remote proxy responses are sandboxed and cannot inject headers', () => {
  const securityPhp = path.join(root, 'vendor/dashticz/security.php');
  const script = `require '${securityPhp}'; echo json_encode(array(
    dashticz_remote_response_headers("text/html\r\nX-Evil: 1", "gzip"),
    dashticz_remote_response_headers("image/png", "gzip"),
  ));`;
  const result = spawnSync('php', ['-r', script], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const [injected, png] = JSON.parse(result.stdout);
  assert.ok(injected.includes('X-Content-Type-Options: nosniff'));
  assert.ok(injected.some((h) => /^Content-Security-Policy: sandbox;/.test(h)));
  assert.ok(!injected.some((h) => /^Content-Type:/.test(h)));
  assert.ok(!injected.some((h) => /X-Evil/.test(h)));
  assert.ok(png.includes('Content-Type: image/png'));
  assert.ok(png.includes('Content-Encoding: gzip'));
  for (const file of ['cors.php', 'nocache.php']) {
    assert.match(
      read('vendor/dashticz/' + file),
      /dashticz_send_remote_response\(/
    );
  }
});

test('remote proxy endpoints use the validated fetch helper', () => {
  for (const file of [
    'vendor/dashticz/cors.php',
    'vendor/dashticz/nocache.php',
  ]) {
    const source = read(file);
    assert.match(source, /dashticz_require_same_origin\(\)/);
    assert.match(source, /dashticz_fetch_remote\(/);
    assert.doesNotMatch(source, /Access-Control-Allow-Origin:\s*\*/);
    assert.doesNotMatch(
      source,
      /file_get_contents\(\$_SERVER\["QUERY_STRING"\]\)/
    );
  }
});

test('xmltv proxy validates remote URLs and keeps cache handling local', () => {
  const source = read('vendor/dashticz/xmltv.php');
  assert.match(source, /dashticz_require_same_origin\(\)/);
  assert.match(source, /dashticz_validate_remote_url\(\$url,\s*true\)/);
  assert.match(
    source,
    /dashticz_fetch_remote\(\$url,\s*20971520,\s*3,\s*true\)/
  );
  assert.match(source, /sha1\(\$url\)/);
  assert.match(source, /86400/);
  assert.match(source, /gzdecode/);
  assert.match(source, /ZipArchive/);
  assert.match(source, /tempnam\(dirname\(\$cacheFile\)/);
  assert.match(source, /file_put_contents\(\$tmpFile,\s*\$xml\)/);
  assert.doesNotMatch(source, /shell_exec|exec\(|passthru|system\(/);
});

test('LMS backend bridge is same-origin gated, allows LAN access, and never leaks credentials', () => {
  const source = read('vendor/dashticz/lms/index.php');
  assert.match(source, /dashticz_require_same_origin\(\)/);
  // A pasted "http://192.168.1.6/" (scheme + trailing slash) must be
  // normalized before being concatenated into 'http://' . $server . ':' .
  // $port . '/jsonrpc.js' below, or it produces a malformed double-scheme
  // URL whose host resolves to the literal string "http" and fails with
  // "Remote host could not be resolved."
  assert.match(
    source,
    /\$server = isset\(\$input\['server'\]\) \? dashticz_normalize_host_input\(\$input\['server'\]\) : '';/
  );
  // dashticz_lms_curl()'s own function_exists('curl_init') guard runs too
  // late without ext-curl: dashticz_lms_request() builds a CURLOPT_POST/...
  // array as part of *calling* that function, so PHP resolves those
  // undefined constants (a PHP 8+ fatal Error) before the guard is ever
  // reached. The same check must also run in the try block, before either
  // branch, so it is hit first.
  assert.match(
    source,
    /\$input = dashticz_lms_read_input\(\);\s*\n(?:\s*\/\/[^\n]*\n)*\s*if \(!function_exists\('curl_init'\)\) \{\s*\n\s*throw new RuntimeException\('The PHP curl extension is required for the Lyrion Music Server block\.'\);\s*\n\s*\}\s*\n\s*if \(\$input\['action'\] === 'cover'\)/
  );
  // LMS is virtually always a LAN-only server, like Domoticz itself, so the
  // private/reserved-IP block dashticz_validate_remote_url() applies by
  // default must be explicitly lifted here (mirrors xmltv.php above).
  assert.match(
    source,
    /dashticz_validate_remote_url\(\s*\n?\s*'http:\/\/' \. \$request\['server'\] \. ':' \. \$request\['port'\] \. '\/jsonrpc\.js',\s*\n\s*true/
  );
  // artwork_url is LMS-server-relative (its own image proxy/cache, e.g.
  // "/imageproxy/https%3A%2F%2Flastfm.../image.jpg" for an internet radio
  // track, or "imageproxy/..." without the leading slash from some plugins
  // - confirmed live) whenever it isn't itself an absolute http(s) URL, so
  // THAT gets the same private-IP allowance as LMS's own endpoints, after
  // normalizing a missing leading slash; only a genuinely absolute external
  // artwork_url must NOT get it (SSRF hygiene).
  assert.match(
    source,
    /if \(!preg_match\('#\^https\?:\/\/#i', \$artworkUrl\)\) \{/
  );
  assert.match(source, /\$lmsPath = '\/' \. ltrim\(\$artworkUrl, '\/'\);/);
  assert.match(
    source,
    /dashticz_validate_remote_url\(\s*\n\s*'http:\/\/' \. \$request\['server'\] \. ':' \. \$request\['port'\] \. \$lmsPath,\s*\n\s*true/
  );
  assert.match(source, /dashticz_validate_remote_url\(\$artworkUrl, false\)/);
  // artwork_url is preferred over coverid whenever LMS provides one - a
  // radio track's synthetic negative coverid has no real library artwork.
  assert.match(source, /if \(\$artworkUrl !== ''\) \{/);
  // POST-only credentials: a username/password never appears in a URL
  // (query string, <img src>) where it could end up in logs/browser history.
  assert.doesNotMatch(source, /\$_GET\[.username.\]|\$_GET\[.password.\]/);
  assert.match(source, /'userpwd'/);
  assert.match(read('vendor/dashticz/security.php'), /CURLAUTH_BASIC/);
  // Every failure path is a fixed, generic message - never the raw curl
  // error or response body, which might otherwise echo a password back. The
  // connect-failure reason is narrowed by curl_errno() alone (a fixed,
  // enumerated string), never curl_error()'s free-text message.
  assert.doesNotMatch(source, /curl_error\(/);
  assert.doesNotMatch(
    source,
    /\$response\b.*(?:\.|,)\s*getMessage|var_dump|print_r/
  );
  assert.match(
    source,
    /'Unable to connect to Lyrion Music Server' \. \$reason \. '\.'/
  );
  assert.match(source, /function dashticz_lms_connect_error_reason\(\$errno\)/);
  assert.match(source, /CURLE_COULDNT_RESOLVE_HOST/);
  assert.match(source, /CURLE_COULDNT_CONNECT/);
  assert.match(source, /CURLE_OPERATION_TIMEDOUT/);
  assert.match(source, /Authentication failed\./);
  // No SSL-verification opt-out (unlike the known legacy garbage/index.php
  // ignoressl option flagged in AGENTS.md - LMS has no such precedent to follow).
  assert.doesNotMatch(source, /verifyTls/);
  // Cover artwork is returned as a data: URI (base64), never a URL the
  // browser would fetch directly - so LMS/radio credentials and any LAN-only
  // hostname never reach the browser's own network requests.
  assert.match(source, /base64_encode\(\$response\['body'\]\)/);
  // A genuinely unreachable server can block in curl_exec() long enough for
  // the host's own max_execution_time to kill the script first - before this
  // file's own try/catch gets a chance to send a clean JSON error - leaving
  // the client with an empty HTTP 500 its dataType: 'json' AJAX call can't
  // parse (reported live as Content-Length: 0). A time budget above curl's
  // own worst case, plus a shutdown handler as a last-resort net for any
  // other fatal error, guarantee a parseable JSON body either way.
  // Comfortably above the image-proxy cover fetch's own worst case
  // (CONNECTTIMEOUT 4 + the 20s timeout override below).
  assert.match(source, /set_time_limit\(30\)/);
  assert.match(source, /'timeout' => 20/);
  assert.match(source, /register_shutdown_function\(function \(\) \{/);
  assert.match(source, /error_get_last\(\)/);
  assert.match(source, /E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR/);
  // A PHP engine fatal here only ever describes this file's own code (never
  // LMS response data or request credentials), so its message/line/basename
  // are safe to always surface for diagnosis - unlike a curl transport
  // error, which is still never exposed raw (checked above).
  assert.match(source, /'message' => \$error\['message'\]/);
  assert.match(source, /'file' => basename\(\$error\['file'\]\)/);
});

test('dashticz_normalize_host_input() cleans a pasted scheme/path/port from a server field', () => {
  // The exact value the user pasted into the "Server / IP" field that
  // triggered "Remote host could not be resolved.".
  assert.equal(normalizeHostInput('http://192.168.1.6/'), '192.168.1.6');
  assert.equal(normalizeHostInput('https://192.168.1.6'), '192.168.1.6');
  assert.equal(normalizeHostInput('http://lms.local/'), 'lms.local');
  assert.equal(normalizeHostInput('  192.168.1.6  '), '192.168.1.6');
  assert.equal(normalizeHostInput('192.168.1.6/'), '192.168.1.6');
  // A trailing path beyond a bare slash is stripped the same way.
  assert.equal(
    normalizeHostInput('http://192.168.1.6/jsonrpc.js'),
    '192.168.1.6'
  );
  // An accidentally-included port (the field's own job) is dropped too.
  assert.equal(normalizeHostInput('192.168.1.6:9000'), '192.168.1.6');
  // A plain host/IP with nothing to strip is returned unchanged.
  assert.equal(normalizeHostInput('192.168.1.6'), '192.168.1.6');
  assert.equal(normalizeHostInput('lms.local'), 'lms.local');
  // Multi-colon / bracketed values are left alone rather than mis-parsed as
  // "host:port" - not a realistic LMS address, but must not corrupt input.
  assert.equal(normalizeHostInput('[::1]:9000'), '[::1]:9000');
  assert.equal(normalizeHostInput(''), '');
});

test('dashticz_lms_connect_error_reason() narrows a curl connect failure to a fixed, safe reason', () => {
  // 7 = CURLE_COULDNT_CONNECT - what a genuinely unreachable/closed
  // server/port (the follow-up "Unable to connect to Lyrion Music Server"
  // report, after the address-parsing bug above was fixed) produces.
  assert.equal(
    lmsConnectErrorReason(7),
    ': check the address/port and that the server is reachable on your network'
  );
  assert.equal(
    lmsConnectErrorReason(6),
    ': the server address could not be resolved'
  );
  assert.equal(lmsConnectErrorReason(28), ': the connection timed out');
  // Any other curl errno falls back to no extra detail rather than guessing.
  assert.equal(lmsConnectErrorReason(99999), '');
});

/* Runs a real POST to the real vendor/dashticz/lms/index.php's 'cover'
   action against a mock "LMS" server distinguishing its two artwork
   endpoints (a 1x1 red PNG under /imageproxy/, a 1x1 blue PNG under
   /music/), using the exact payload shape a live radio track report sent:
   both a synthetic negative coverid AND an LMS-relative artwork_url
   ("/imageproxy/<url-encoded external URL>/image.jpg"). Confirms which one
   actually got fetched by decoding the returned data: URI and comparing it
   byte-for-byte against the two known images, rather than just asserting
   the source contains the right branch. */
async function lmsFetchCover(payload) {
  const mockDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dashticz-lms-mock-'));
  const redPng = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64'
  );
  const bluePng = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  );
  fs.writeFileSync(
    path.join(mockDir, 'router.php'),
    [
      '<?php',
      "header('Content-Type: image/png');",
      "if (strpos($_SERVER['REQUEST_URI'], '/imageproxy/') === 0) {",
      `  echo base64_decode('${redPng.toString('base64')}');`,
      '  exit;',
      '}',
      "if (strpos($_SERVER['REQUEST_URI'], '/music/') === 0) {",
      `  echo base64_decode('${bluePng.toString('base64')}');`,
      '  exit;',
      '}',
      'http_response_code(404);',
    ].join('\n')
  );

  const mockPort = await freePort();
  const dashticzPort = await freePort();
  const mockServer = spawn('php', [
    '-S',
    `127.0.0.1:${mockPort}`,
    path.join(mockDir, 'router.php'),
  ]);
  const dashticzServer = spawn('php', ['-S', `127.0.0.1:${dashticzPort}`], {
    cwd: root,
    env: Object.assign({}, process.env, {
      DASHTICZ_ALLOW_PUBLIC_BRIDGE_HOSTS: '1',
    }),
  });
  try {
    const deadline = Date.now() + 3000;
    while (
      Date.now() < deadline &&
      (spawnSync('curl', [
        '-s',
        '-o',
        '/dev/null',
        '-w',
        '%{http_code}',
        `http://127.0.0.1:${dashticzPort}/`,
      ])
        .stdout.toString()
        .trim() === '000' ||
        spawnSync('curl', [
          '-s',
          '-o',
          '/dev/null',
          '-w',
          '%{http_code}',
          `http://127.0.0.1:${mockPort}/`,
        ])
          .stdout.toString()
          .trim() === '000')
    ) {
      /* poll until both servers accept connections */
    }
    const result = spawnSync(
      'curl',
      [
        '-s',
        '-X',
        'POST',
        '-H',
        'Content-Type: application/json',
        '-H',
        `Origin: http://127.0.0.1:${dashticzPort}`,
        '-H',
        `Host: 127.0.0.1:${dashticzPort}`,
        '--data',
        JSON.stringify(
          Object.assign(
            { action: 'cover', server: '127.0.0.1', port: mockPort },
            payload
          )
        ),
        `http://127.0.0.1:${dashticzPort}/vendor/dashticz/lms/index.php`,
      ],
      { encoding: 'utf8' }
    );
    const parsed = JSON.parse(result.stdout);
    const gotBytes = Buffer.from(parsed.dataUrl.split(',')[1], 'base64');
    return {
      matchesRed: gotBytes.equals(redPng),
      matchesBlue: gotBytes.equals(bluePng),
    };
  } finally {
    mockServer.kill();
    dashticzServer.kill();
    fs.rmSync(mockDir, { recursive: true, force: true });
  }
}

test('LMS cover fetch prefers artwork_url over a synthetic radio coverid', async () => {
  // The exact payload shape reported live for "Radio Veronica" / "Bryan
  // Adams": a synthetic negative coverid (no real library artwork - LMS's
  // own /music/<id>/cover_*.jpg lookup just returns a generic placeholder)
  // alongside an LMS-relative artwork_url (its own image proxy/cache for
  // the actual, externally-hosted track artwork).
  const result = await lmsFetchCover({
    coverid: '-94832537157032',
    artworkUrl:
      '/imageproxy/https%3A%2F%2Flastfm.example%2Fimage.jpg/image.jpg',
  });
  assert.equal(
    result.matchesRed,
    true,
    'expected the imageproxy (artwork_url) image'
  );
  assert.equal(
    result.matchesBlue,
    false,
    'must not fall back to the generic coverid placeholder'
  );
});

test('LMS backend fails gracefully without the curl extension instead of crashing', async () => {
  // Sanity check that `php -n` (no php.ini) genuinely removes ext-curl in
  // this environment, so a pass below actually exercises the no-curl path
  // rather than passing vacuously because curl was loaded anyway.
  const curlCheck = spawnSync(
    'php',
    ['-n', '-r', "var_dump(function_exists('curl_init'));"],
    {
      encoding: 'utf8',
    }
  );
  assert.equal(
    curlCheck.stdout.trim(),
    'bool(false)',
    'php -n did not disable ext-curl here'
  );

  const payload = {
    action: 'rpc',
    server: '192.168.1.6',
    port: 9000,
    username: '',
    password: '',
    player: '',
    params: ['serverstatus', 0, 999],
  };
  const result = await lmsRequestWithoutCurl(payload);
  let parsed;
  assert.doesNotThrow(() => {
    parsed = JSON.parse(result.stdout);
  }, `expected valid JSON, got stdout: ${result.stdout}\nstderr: ${result.stderr}\ncurl exit status: ${result.curlStatus}\ncurl spawn error: ${result.curlError}\nphp -S server stderr: ${result.serverStderr}`);
  assert.equal(
    parsed.error,
    'The PHP curl extension is required for the Lyrion Music Server block.'
  );
  // Not the shutdown handler's fallback - the guard must catch this before
  // any CURLOPT_*/CURLE_* constant is ever referenced, so no fatal happens
  // at all (compare the "unexpectedly" test below, which does hit a fatal).
  assert.equal(parsed.debug, undefined);
});

test('LMS backend shutdown handler turns an uncaught fatal error into valid JSON', () => {
  const output = lmsShutdownFatalOutput();
  let parsed;
  assert.doesNotThrow(() => {
    parsed = JSON.parse(output);
  }, `expected valid JSON, got: ${output}`);
  assert.equal(
    parsed.error,
    'Lyrion Music Server request failed unexpectedly.'
  );
  // The debug block only ever describes this file's own code (an engine
  // fatal, never LMS/request data), and the file name is a basename only -
  // no server path - so it is safe to always include for diagnosis.
  assert.match(
    parsed.debug.message,
    /dashticz_lms_test_only_undefined_function_call/
  );
  // Run via `php -r` (no real source file), so PHP reports its own
  // "Command line code" placeholder here rather than index.php's basename -
  // this only confirms basename() is applied (no directory separator), the
  // real basename is exercised in production.
  assert.doesNotMatch(parsed.debug.file, /[/\\]/);
  assert.equal(typeof parsed.debug.line, 'number');
});

test('calendar fetching is URL validated and does not expose stack traces', () => {
  const source = read('vendor/dashticz/ical/index.php');
  const security = read('vendor/dashticz/security.php');
  assert.match(source, /dashticz_require_same_origin\(\)/);
  assert.match(source, /dashticz_fetch_remote\(/);
  assert.doesNotMatch(source, /debug_backtrace/);
  assert.doesNotMatch(source, /initUrl\(\$ICS/);
  assert.doesNotMatch(source, /die\(\$e\)/);
  assert.doesNotMatch(source, /Access-Control-Allow-Origin:\s*\*/);
  // The separate legacy SG_iCal endpoint is gone (sabre/vobject only).
  assert.ok(!fs.existsSync(path.join(root, 'vendor/dashticz/ical/ical5')));
  assert.match(security, /function dashticz_resolve_redirect_url/);
  assert.match(security, /if \(\$location\[0\] === '\?'\)/);
});

test('editor writes lock the read-modify-write cycle and replace atomically', () => {
  const security = read('vendor/dashticz/security.php');
  const writer = read('js/configwriter.php');
  assert.match(security, /function dashticz_acquire_file_update_lock/);
  assert.match(security, /flock\(\$lock, LOCK_EX\)/);
  assert.match(security, /function dashticz_atomic_write_file/);
  assert.match(security, /tempnam\(/);
  assert.match(security, /rename\(\$temporary, \$path\)/);
  assert.match(
    writer,
    /configwriter_read_config[\s\S]*dashticz_acquire_file_update_lock/
  );
  assert.match(writer, /dashticz_atomic_write_file\(\$configPath/);
  assert.match(writer, /configwriter_release_config_lock/);
});

test('settings writes require CSRF and serialize values as JSON', () => {
  const source = read('js/savesettings.php');
  const writer = read('js/configwriter.php');
  assert.match(source, /dashticz_require_same_origin\(\)/);
  assert.match(source, /dashticz_require_csrf\(\)/);
  assert.match(source, /json_decode\(\$serializedValue/);
  assert.match(source, /configwriter_read_config/);
  assert.match(source, /configwriter_upsert_root_config_settings/);
  assert.match(source, /configwriter_write_config/);
  assert.match(writer, /function configwriter_upsert_root_config_settings/);
  assert.match(writer, /function configwriter_remove_config_key/);
  assert.match(writer, /PREG_OFFSET_CAPTURE/);
  assert.doesNotMatch(source, /\$rows/);
  assert.doesNotMatch(source, /unset\(\$rows/);
});

test('every configuration editor writes to the active safe cfg file', () => {
  const writer = read('js/configwriter.php');
  assert.match(writer, /function configwriter_resolve_config_path/);
  assert.match(writer, /basename\(\$cfgFile\) !== \$cfgFile/);
  assert.match(writer, /\^CONFIG\[A-Za-z0-9_-\]\*\\\.js\$/);
  assert.match(writer, /CONFIG_DEFAULT\.js/);

  [
    'saveblocks.php',
    'savewidgets.php',
    'savelayout.php',
    'savegridlayout.php',
    'saveconfigmode.php',
    'savescreens.php',
    'savesettings.php',
    'savecustomcss.php',
  ].forEach((file) => {
    assert.match(
      read('js/' + file),
      /configwriter_resolve_config_path\(\$customDir\)/,
      file + ' must honor ?cfg='
    );
  });
});

test('config mode writer only accepts custom or wizard', () => {
  const source = read('js/saveconfigmode.php');
  const writer = read('js/configwriter.php');
  assert.match(source, /dashticz_require_same_origin\(\)/);
  assert.match(source, /dashticz_require_csrf\(\)/);
  assert.match(source, /REQUEST_METHOD.*POST/);
  assert.match(source, /config_mode/);
  assert.match(source, /custom/);
  assert.match(source, /wizard/);
  assert.match(source, /configwriter_set_config_mode/);
  assert.match(writer, /function configwriter_set_config_mode/);
  assert.match(source, /configwriter_write_config/);
});

test('first-run access check verifies CONFIG.js as the web server user', () => {
  const source = read('js/checkconfigaccess.php');
  assert.match(source, /dashticz_require_same_origin\(\)/);
  assert.match(source, /REQUEST_METHOD.*GET/);
  assert.match(source, /is_writable\(\$configPath\)/);
  assert.match(source, /is_writable\(\$customDir\)/);
  assert.match(source, /'writable' => \$writable/);
  assert.doesNotMatch(source, /chmod|file_put_contents/);
});

test('Apache write-access installer derives the path and verifies a real write', () => {
  const installer = read('tools/install-dashticz-write-access.sh');
  const mainInstaller = read('install.sh');

  assert.match(installer, /INSTALL_DIR=.*SCRIPT_DIR\/\.\./);
  assert.match(installer, /js\/savesettings\.php/);
  assert.match(installer, /chmod 2775/);
  assert.match(installer, /runuser -u .* touch/);
  assert.match(installer, /Refusing --git-update/);
  assert.match(installer, /CUSTOM_DIR"\/CONFIG\*\.js/);
  assert.match(installer, /custom\[A-Za-z0-9_-\]\*\.css/);
  assert.doesNotMatch(installer, /chown -R/);
  assert.doesNotMatch(mainInstaller, /--git-update/);
  assert.doesNotMatch(installer, /sudoers/);
  assert.doesNotMatch(installer, /NOPASSWD/);
  assert.doesNotMatch(installer, /\/var\/www\/html/);
});

test('Git permission hint does not recommend exposing the checkout', () => {
  const source = read('js/update.php');

  assert.match(source, /application code and \.git should not be writable/);
  assert.match(source, /\.\/update\.sh/);
  assert.doesNotMatch(source, /sudo chown -R/);
  assert.doesNotMatch(source, /install-dashticz-write-access\.sh --git-update/);
});

test('bundled Horizon remote requires POST, CSRF and a key allowlist', () => {
  const source = read('tools/switch_horizon.php');
  assert.match(source, /dashticz_require_csrf\(\)/);
  assert.match(source, /REQUEST_METHOD.*POST/);
  assert.match(source, /\$allowedKeys = array\(/);
  assert.doesNotMatch(source, /\$_GET\['key'\]/);
});

test('blocks writer requires CSRF, POST, and generates named block definitions', () => {
  const source = read('js/saveblocks.php');
  const writer = read('js/configwriter.php');
  assert.match(source, /dashticz_require_same_origin\(\)/);
  assert.match(source, /dashticz_require_csrf\(\)/);
  assert.match(source, /REQUEST_METHOD.*POST/);
  assert.match(source, /configwriter_write_config/);
  /* generates named block entries, not raw IDX arrays */
  assert.match(writer, /typeof blocks/);
  assert.match(writer, /typeof columns/);
  assert.match(writer, /typeof screens/);
  assert.match(source, /configwriter_editor_markers\('device'/);
  assert.match(source, /configwriter_editor_markers\('widget'/);
  assert.match(writer, /function configwriter_editor_markers/);
  assert.match(source, /blockKeys/);
  assert.match(source, /configwriter_make_device_block_key/);
  assert.match(
    source,
    /\$keyCollisionConfig = configwriter_remove_editor_sections/
  );
  assert.match(source, /configwriter_editor_markers\(\s*'grid-layout'/);
  assert.match(source, /extract_declared_block_refs\(\$keyCollisionConfig\)/);
  assert.match(writer, /function configwriter_make_device_block_key/);
  assert.match(writer, /'device_'\s*\.\s*\(int\)\$idx/);
  assert.match(writer, /isset\(\$device\['title'\]\)[\s\S]*\$props\['title'\]/);
  assert.match(writer, /\$isGroup && \(!isset\(\$device\['title'\]\)/);
  assert.match(source, /\$blocksOnly/);
  /* accepts both legacy bare integers and {idx,name} objects */
  assert.match(source, /is_int\(\$entry\)/);
  assert.match(source, /\$entry\['idx'\]/);
  assert.match(source, /array_key_exists\('height'/);
  assert.match(source, /round\(\$height \/ 10\) \* 10/);
  assert.match(writer, /height/);
  /* Device Editor helper blocks are explicitly validated and whitelisted,
     via a single $specialBlockKinds array shared by both the whitelist
     check and the title-required check below, instead of two separately
     hand-duplicated kind lists - adding another repeatable special (see
     the iframe/calendar/publictransport/timegraph/xmltvguide entries for
     the pattern) only touches this one array. */
  assert.match(
    source,
    /\$specialBlockKinds = dashticz_widget_kinds\('saved'\);/
  );
  // The kinds themselves are in js/widgets.json.
  const manifest = JSON.parse(read('js/widgets.json'));
  assert.deepEqual(
    Object.keys(manifest.kinds).filter((kind) => manifest.kinds[kind].saved),
    [
      'title',
      'dummy',
      'custom',
      'group',
      'cluster',
      'html',
      'iframe',
      'calendar',
      'publictransport',
      'timegraph',
      'xmltvguide',
      'lms',
      'camera',
      'news',
      'graph',
      'f1',
      'tvgids',
      'fullykiosk',
      'weatherinfo',
      'car',
      'mower',
      'toon',
      'carstatus',
      'homeconnect',
    ].sort(
      (a, b) =>
        Object.keys(manifest.kinds).indexOf(a) -
        Object.keys(manifest.kinds).indexOf(b)
    )
  );
  assert.match(
    source,
    /in_array\(\$entry\['kind'\], \$specialBlockKinds, true\)/
  );
  /* Cluster block: requires a non-empty devices array of positive integer
     idx values (js/components/cluster.js), same shape as Graph's own
     requirement, and always writes type: 'cluster' server-side. */
  assert.match(source, /kind === 'cluster'/);
  assert.match(source, /A cluster block requires at least one device\./);
  assert.match(
    source,
    /A cluster block requires positive integer device idx values\./
  );
  assert.match(writer, /\$kind === 'cluster'/);
  assert.match(writer, /'type' => 'cluster'/);
  /* Cluster's optional usage map (switch idx -> companion consumption
     device idx, js/components/cluster.js): each key must be one of the
     block's own devices, each value a positive integer idx - otherwise a
     hand-crafted request could point a row's "consumption" at an arbitrary
     idx it was never actually given. */
  assert.match(source, /isset\(\$customFields\['usage'\]\)/);
  assert.match(
    source,
    /A cluster block\\'s usage map key must be one of its own devices\./
  );
  assert.match(
    source,
    /A cluster block\\'s usage map values must be positive integer device idx values\./
  );
  /* Cluster's optional mode field (js/components/cluster.js): switches
     every row from a toggle to a plain temperature reading. Only
     'temperature' is a valid value - anything else (including a hand-typed
     string) is rejected rather than silently ignored. */
  assert.match(
    source,
    /isset\(\$customFields\['mode'\]\) && \$customFields\['mode'\] !== 'temperature'/
  );
  /* Cluster's optional titles map (device idx -> custom row name,
     js/components/cluster.js): same key/value shape as usage above - each
     key must be one of the block's own devices, each value a non-empty
     string. */
  assert.match(source, /isset\(\$customFields\['titles'\]\)/);
  assert.match(
    source,
    /A cluster block\\'s titles map key must be one of its own devices\./
  );
  assert.match(
    source,
    /A cluster block\\'s titles map values must be non-empty strings\./
  );
  /* Cluster's optional switchScale field (js/components/cluster.js sets
     --cluster-switch-scale from it): must be a number within the same
     0.3-3 range js/deviceeditor.js's own input already clamps to
     client-side - a hand-crafted request could otherwise send an
     arbitrary/non-numeric value straight into a CSS custom property. */
  assert.match(source, /isset\(\$customFields\['switchScale'\]\)/);
  assert.match(source, /A cluster block\\'s switchScale must be a number\./);
  assert.match(
    source,
    /A cluster block\\'s switchScale must be between 0\.3 and 3\./
  );
  /* Lyrion Music Server block: server/port/player validated, credentials
     never echoed back in an error message. */
  assert.match(source, /kind === 'lms'/);
  assert.match(source, /Enter the Lyrion Music Server address\./);
  assert.match(source, /Enter a valid Lyrion Music Server port\./);
  assert.match(source, /Select a Lyrion Music Server player\./);
  assert.match(writer, /\$kind === 'lms'/);
  assert.match(writer, /'type' => 'lms'/);
  assert.match(source, /\^dummyblock_/);
  assert.match(source, /Existing hand-written blocktitle keys remain editable/);
  assert.match(source, /\^\[A-Za-z_\$\]/);
  assert.match(source, /positive integer idx/);
  assert.match(source, /configwriter_special_block_props/);
  assert.match(
    writer,
    /array_key_exists\('icon', \$block\) && \$block\['icon'\] !== null/
  );
  assert.match(source, /custom_fields/);
  assert.match(source, /Invalid or reserved custom device field/);
  assert.match(source, /_validate_custom_device_value/);
  assert.match(writer, /\$device\['custom_fields'\]/);
  assert.match(source, /\$height = \$kind === 'title' \? 120 : null/);
  assert.match(source, /Special block key already exists/);
  assert.match(source, /\$device\['preserveExisting'\] = in_array/);
  assert.match(source, /if \(!empty\(\$device\['preserveExisting'\]\)\)/);
  assert.doesNotMatch(source, /array_chunk\(\$.*,\s*4\)/);
  /* no raw IDX-only column block from the old implementation */
  assert.doesNotMatch(source, /columns\['device_editor'\]/);
});

test('widget writer whitelists widgets and protects CONFIG.js writes', () => {
  const source = read('js/savewidgets.php');
  const writer = read('js/configwriter.php');
  assert.match(source, /dashticz_require_same_origin\(\)/);
  assert.match(source, /dashticz_require_csrf\(\)/);
  assert.match(source, /REQUEST_METHOD.*POST/);
  assert.match(source, /\$catalog = \[/);
  assert.match(source, /custom_fields/);
  assert.match(source, /Invalid or reserved custom widget field/);
  // Checkbox/core widget properties duplicated in custom_fields are ignored;
  // truly dangerous prototype keys remain rejected.
  assert.match(source, /\$managedCustomFields = \[/);
  assert.match(source, /in_array\(\$fieldKey, \$managedCustomFields, true\)/);
  assert.match(
    source,
    /\$dangerousCustomFields = \['__proto__', 'prototype', 'constructor'\]/
  );
  assert.match(source, /legacy custom icons/);
  assert.match(source, /_validate_custom_widget_value/);
  for (const id of [
    'weather',
    'garbage',
    'spotify',
    'sonarr',
    'clock',
    'calendar',
    'secpanel',
    'publictransport',
    'trafficinfo',
    'alarmmeldingen',
    'camera',
    'map',
    'longfonds',
    'moon',
    'news',
    'xmltvguide',
    'radio',
    'log',
    'sunrise',
    'owm',
    'timegraph',
  ]) {
    assert.match(source, new RegExp(`'${id}'\\s*=>`));
  }
  assert.match(source, /weather_icons/);
  assert.match(source, /showGust/);
  assert.match(source, /allowedWeatherIcons/);
  assert.match(source, /'garbage_maxdays'\s*=>\s*'number'/);
  assert.match(source, /'calendar_maxitems'\s*=>\s*'number'/);
  assert.match(source, /\$props\['maxdays'\] = \$widget\['maxdays'\]/);
  assert.match(source, /\$props\['maxitems'\] = \$widget\['maxitems'\]/);
  assert.match(source, /\$props\['aspectratio'\] = \$widget\['aspectratio'\]/);
  assert.match(source, /Unknown widget id/);
  assert.match(source, /Unknown weather provider/);
  assert.match(source, /Unknown clock type/);
  assert.match(source, /Calendar requires a valid http\(s\) ICS URL/);
  assert.match(source, /Calendar requires one to twenty calendar sources/);
  assert.match(source, /foreach \(\$icalurl as \$name => \$source\)/);
  assert.match(source, /Camera requires a valid http\(s\) image URL/);
  assert.match(source, /A camera widget supports up to 12 cameras/);
  assert.match(source, /\$props\['cameras'\] = \$widget\['cameras'\]/);
  assert.match(writer, /is_array\(\$value\)/);
  assert.match(source, /configwriter_editor_markers\('widget'/);
  assert.match(source, /blockKeys/);
  assert.match(source, /\$blocksOnly/);
  assert.match(source, /configwriter_write_config/);
});

test('custom CSS writer only manages theme variables', () => {
  const source = read('js/savecustomcss.php');
  assert.match(source, /dashticz_require_same_origin\(\)/);
  assert.match(source, /dashticz_require_csrf\(\)/);
  assert.match(source, /array_key_exists\('vars', \$data\)/);
  assert.match(source, /if \(\$updateVars\)/);
  assert.match(source, /dashticz-theme-vars/);
  assert.doesNotMatch(source, /deviceAlignments/);
  assert.doesNotMatch(source, /dashticz-device-align/);
  assert.doesNotMatch(source, /text-align/);
  assert.match(source, /dashticz_acquire_file_update_lock\(\$cssPath\)/);
  assert.match(source, /dashticz_atomic_write_file\(\$cssPath/);
  assert.match(source, /dashticz_release_file_update_lock\(\$cssLock\)/);
});

test('layout writer stores safe references in one grouped dashboard section', () => {
  const source = read('js/savelayout.php');
  const writer = read('js/configwriter.php');
  assert.match(source, /dashticz_require_same_origin\(\)/);
  assert.match(source, /dashticz_require_csrf\(\)/);
  assert.match(source, /REQUEST_METHOD.*POST/);
  assert.match(source, /\^\[A-Za-z_\]\[A-Za-z0-9_\]\*\$/);
  assert.match(source, /configwriter_editor_markers\(\s*'dashboard'/);
  assert.match(source, /configwriter\.php/);
  assert.match(source, /configwriter_extract_section_config_settings/);
  assert.match(source, /configwriter_extract_wrapped_section/);
  assert.match(source, /configwriter_remove_editor_sections/);
  assert.match(source, /configwriter_upsert_root_config_settings/);
  // configwriter_upsert_root_config_settings() must run AFTER the temporary
  // editor sections are removed, in both the standby (screen 0) and normal
  // screen branches - not before. It prefers to rewrite an existing simple
  // `config['key'] = value;` line in place rather than appending a new one;
  // if the widget-editor section still existed at that point, the in-place
  // match would find the old line still sitting inside it, so the
  // "preserved" value would be deleted right along with the whole section a
  // moment later instead of actually being preserved (discussion #271).
  assert.match(
    source,
    /configwriter_remove_editor_sections\(\$config, 0\)[\s\S]*?configwriter_upsert_root_config_settings/
  );
  assert.match(
    source,
    /configwriter_remove_editor_sections\(\$config, \$screenNumber\)[\s\S]*?configwriter_upsert_root_config_settings/
  );
  assert.match(source, /configwriter_build_layout_section/);
  assert.match(source, /configwriter_parse_screen_number/);
  assert.match(writer, /function configwriter_upsert_root_config_settings/);
  assert.match(writer, /function configwriter_extract_wrapped_section/);
  assert.match(writer, /function configwriter_editor_markers/);
  assert.match(writer, /configwriter_section_header\('BLOCKS'\)/);
  assert.match(writer, /configwriter_section_header\('COLUMNS'\)/);
  assert.match(writer, /configwriter_section_header\('SCREENS'\)/);
  assert.match(writer, /\(de\|we\|le\)_col/);
  assert.match(writer, /configwriter_column_prefix\('le'/);
  assert.match(source, /configwriter_write_config/);
});

test('grid layout writer validates and stores positions without column packing', () => {
  const source = read('js/savegridlayout.php');
  const writer = read('js/configwriter.php');
  assert.match(source, /dashticz_require_same_origin\(\)/);
  assert.match(source, /dashticz_require_csrf\(\)/);
  assert.match(source, /REQUEST_METHOD.*POST/);
  assert.match(source, /CONTENT_LENGTH/);
  assert.match(source, /1048576/);
  assert.match(source, /\^\[A-Za-z_\]\[A-Za-z0-9_\]\*\$/);
  assert.match(source, /FILTER_VALIDATE_INT/);
  assert.match(source, /configwriter_extract_declared_block_refs/);
  assert.match(
    source,
    /configwriter_remove_editor_sections\(\$config, \$screenNumber\)/
  );
  assert.match(source, /\/\/ \[standby-editor-start\]/);
  assert.match(source, /propsJson/);
  assert.match(source, /is_object\(\$decodedProps\)/);
  assert.match(source, /configwriter_make_block_key/);
  assert.match(source, /configwriter_set_config_mode/);
  // TAAK1 (issue #98 follow-up): a plain repositioning within this screen's
  // grid must also clone when the ref is owned by another screen, not just
  // on a Wizard-conversion clone request - except for streamplayer/sunrise,
  // which are dispatched by their literal block key matching a registered
  // component name, so cloning them under a renamed key would make the
  // clone invisible to every component's dispatch check. 'log' used to be
  // exempted the same way, but now carries an explicit type:'log' so it can
  // be cloned per screen too (see savewidgets.php's _widgetBlockProps).
  assert.match(
    source,
    /\$forceClone = !configwriter_is_component_dispatched_key\(\$ref\)\s*\n\s*&& \(\(\$screenNumber === 0 && !empty\(\$entry\['clone'\]\)\) \|\| \$ownedByOtherScreen\);/
  );
  assert.match(
    writer,
    /function configwriter_is_component_dispatched_key\(\$key\)/
  );
  assert.match(
    writer,
    /return in_array\(\$key, \['streamplayer', 'sunrise'\], true\);/
  );
  assert.match(source, /configwriter_normalise_grid_position/);
  assert.match(source, /configwriter_build_grid_layout_section/);
  assert.match(source, /configwriter_editor_markers\(\s*'grid-layout'/);
  assert.match(source, /\$data\['deleteScreen'\] === true/);
  assert.match(source, /configwriter_extract_numbered_screens/);
  assert.match(source, /configwriter_remove_numbered_screen_and_compact/);
  assert.match(source, /'removedScreen'\s*=>\s*\$screenNumber/);
  assert.match(source, /configwriter_write_config/);
  assert.doesNotMatch(source, /configwriter_pack_columns_by_height/);
  assert.doesNotMatch(source, /configwriter_build_layout_section/);
  assert.match(writer, /function configwriter_extract_declared_block_refs/);
  assert.match(writer, /PREG_OFFSET_CAPTURE/);
  assert.match(writer, /\$objectStart/);
  assert.match(writer, /\$depth\+\+/);
  assert.doesNotMatch(writer, /\\\{\[\^;\]\*\\\}/);
  assert.match(writer, /function configwriter_normalise_grid_position/);
  assert.match(writer, /function configwriter_build_grid_layout_section/);
  assert.match(writer, /function configwriter_extract_numbered_screens/);
  assert.match(
    writer,
    /function configwriter_remove_numbered_screen_and_compact/
  );
  assert.match(
    writer,
    /\['device', 'widget', 'layout', 'dashboard', 'grid-layout'\]/
  );
  assert.match(writer, /\(de\|we\|le\)_s/);
  assert.match(writer, /isset\(\$item\['props'\]\)/);
  assert.match(writer, /isset\(\$item\['propsLiteral'\]\)/);
  assert.match(writer, /\$target \. "\['layout'\] = 'grid'/);
  assert.match(writer, /blocks\['.*'\]\['grid'\]/);
  assert.match(writer, /standby_screen/);
  assert.doesNotMatch(source, /not available for standby/);
});

test('device and widget writers keep the grouped layout until consolidation', () => {
  const devices = read('js/saveblocks.php');
  const widgets = read('js/savewidgets.php');
  for (const source of [devices, widgets]) {
    assert.doesNotMatch(
      source,
      /configwriter_remove_section\(\s*\$config,\s*['"]\/\/ \[layout-editor-start\]/
    );
    assert.doesNotMatch(
      source,
      /configwriter_remove_section\(\s*\$config,\s*['"]\/\/ \[dashboard-editor-start\]/
    );
  }
});

test('layout writer keeps tall blocks on the same full-width grid', () => {
  const writer = read('js/configwriter.php');
  const layout = read('js/savelayout.php');
  const styles = read('css/creative.css');
  assert.match(writer, /function configwriter_pack_columns_by_height/);
  assert.match(writer, /rowsBeside/);
  assert.match(writer, /Keep every tile in one full-width parent column/);
  assert.match(layout, /configwriter_build_layout_section/);
  assert.match(layout, /height/);
  assert.match(styles, /display: contents/);
  assert.match(styles, /id\^='block_'/);
});

test('widget writer preserves existing settings when none are posted', () => {
  const source = read('js/savewidgets.php');
  const writer = read('js/configwriter.php');
  assert.match(source, /configwriter_extract_section_config_settings/);
  assert.match(source, /existingSettings/);
  assert.match(writer, /function configwriter_extract_section_config_settings/);
  assert.match(writer, /function configwriter_emit_config_settings/);
});

test('git update endpoint allowlists branches and requires CSRF', () => {
  const source = read('js/update.php');
  assert.match(source, /dashticz_require_same_origin\(\)/);
  assert.match(source, /dashticz_require_csrf\(\)/);
  assert.match(source, /REQUEST_METHOD.*POST/);
  assert.match(source, /branchMap/);
  assert.match(source, /'beta'\s*=>\s*'beta'/);
  assert.match(source, /'main'\s*=>\s*'master'/);
  assert.match(source, /pull',\s*'--ff-only'/);
  assert.match(source, /bypass_shell/);
  assert.match(source, /safe\.directory/);
  assert.match(source, /dashticz_git_writable_check/);
  assert.match(source, /Permission denied/);
  assert.doesNotMatch(source, /shell_exec|exec\(|passthru|system\(/);
});

test('standby editor section removal does not target screen 1', () => {
  const writer = read('js/configwriter.php');
  // Previously max(1, (int)$screenNumber) turned standby (0) into screen 1
  // and deleted the dashboard section.
  assert.match(
    writer,
    /function configwriter_remove_editor_sections\(\$config, \$screenNumber = 1\)/
  );
  assert.match(writer, /Screen 0 = standby; do not coerce to 1/);
  assert.doesNotMatch(
    writer,
    /function configwriter_remove_editor_sections[\s\S]{0,200}max\(1,\s*\(int\)\$screenNumber\)/
  );
  assert.match(writer, /\$n === 0[\s\S]{0,80}editor-standby-start/);
});

test('settings writer leaves the standby layout untouched', () => {
  const source = read('js/savesettings.php');
  assert.doesNotMatch(source, /standby_blocks/);
  assert.doesNotMatch(source, /configwriter_replace_standby_section/);
  assert.match(source, /configwriter_upsert_root_config_settings/);
});

test('background list endpoint safely exposes bundled and custom images', () => {
  const source = read('js/listbackgrounds.php');
  assert.match(source, /dashticz_require_same_origin\(\)/);
  assert.match(source, /REQUEST_METHOD.*GET/);
  assert.match(source, /preg_match\(\'\/\^\(bg/);
  assert.match(
    source,
    /\$customDir = \$imgDir \. DIRECTORY_SEPARATOR \. 'custom'/
  );
  assert.match(source, /preg_match\(\'\/\^\(bg_\[a-z0-9\]/);
  assert.match(source, /\$images\[\] = 'img\/custom\/' \. \$entry/);
  assert.match(source, /is_link\(\$full\)/);
  assert.doesNotMatch(source, /\$_GET\[/);
  assert.doesNotMatch(source, /\$_POST\[/);
});

test('custom icon list endpoint safely exposes non-background images', () => {
  const source = read('js/listcustomicons.php');
  assert.match(source, /dashticz_require_same_origin\(\)/);
  assert.match(source, /REQUEST_METHOD.*GET/);
  assert.match(source, /realpath\(__DIR__ \. '\/\.\.\/img\/custom'\)/);
  assert.match(source, /preg_match\('\/\^bg_\/i', \$entry\)/);
  assert.match(source, /\(\?:jpe\?g\|png\|webp\|gif\)/);
  assert.match(source, /is_link\(\$full\)/);
  assert.match(source, /\$images\[\] = 'custom\/' \. \$entry/);
  assert.doesNotMatch(source, /\$_GET\[/);
  assert.doesNotMatch(source, /\$_POST\[/);
});

test('streamplayer local logo lookup safely exposes tvg-id to filename mappings', () => {
  const source = read('vendor/dashticz/streamplayer.php');
  assert.match(source, /dashticz_require_same_origin\(\)/);
  assert.match(source, /REQUEST_METHOD.*GET/);
  assert.match(
    source,
    /realpath\(__DIR__ \. '\/\.\.\/\.\.\/img\/custom\/radio'\)/
  );
  assert.match(source, /\(\?:jpe\?g\|png\|webp\|gif\)/);
  assert.match(source, /is_link\(\$full\)/);
  assert.match(source, /PATHINFO_FILENAME/);
  assert.doesNotMatch(source, /\$_GET\[/);
  assert.doesNotMatch(source, /\$_POST\[/);
});

test('theme list endpoint exposes only valid direct theme directories', () => {
  const source = read('js/listthemes.php');

  assert.match(source, /dashticz_require_same_origin\(\)/);
  assert.match(source, /REQUEST_METHOD.*GET/);
  assert.match(source, /realpath\(__DIR__ \. '\/\.\.\/themes'\)/);
  assert.match(source, /preg_match\('\/\^\[a-z0-9\]\[a-z0-9_-\]\*\$\/i'/);
  assert.match(source, /\$entry \. '\.css'/);
  assert.match(source, /is_link\(\$themeDir\)/);
  assert.match(source, /is_link\(\$themeCss\)/);
});

test('screens writer can add extra screens with CSRF protection', () => {
  const source = read('js/savescreens.php');
  const writer = read('js/configwriter.php');
  assert.match(source, /dashticz_require_same_origin\(\)/);
  assert.match(source, /dashticz_require_csrf\(\)/);
  assert.match(source, /REQUEST_METHOD.*POST/);
  assert.match(source, /configwriter_replace_screens_section/);
  assert.match(source, /Only extra screens/);
  assert.match(writer, /function configwriter_replace_screens_section/);
  assert.match(writer, /function configwriter_emit_new_screen/);
  assert.match(writer, /screens-editor-start/);
});

/* Runs dashticz_cache_dir() through PHP in a temporary copy of the
   vendor/dashticz layout: the cache must land in <dashticz>/custom/cache
   (not vendor/custom/cache, where earlier versions wrote the F1, HP iLO and
   PostNL caches), the cache root must get a deny-all .htaccess, and the
   misplaced files of earlier versions must be removed. */
test('PHP proxy caches live in custom/cache, closed to browsers', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dashticz-cache-'));
  try {
    const vendorDir = path.join(tmp, 'vendor', 'dashticz');
    fs.mkdirSync(vendorDir, { recursive: true });
    fs.copyFileSync(
      path.join(root, 'vendor/dashticz/security.php'),
      path.join(vendorDir, 'security.php')
    );
    const oldDir = path.join(tmp, 'vendor', 'custom', 'cache', 'postnl');
    fs.mkdirSync(oldDir, { recursive: true });
    fs.writeFileSync(path.join(oldDir, 'old.json'), '{"refreshToken":"x"}');

    const securityPhp = path
      .join(vendorDir, 'security.php')
      .replace(/\\/g, '/');
    const script = `require '${securityPhp}'; echo json_encode(dashticz_cache_dir('postnl'));`;
    const result = spawnSync('php', ['-r', script], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);

    const cacheDir = JSON.parse(result.stdout);
    assert.equal(
      path.resolve(cacheDir),
      path.join(tmp, 'custom', 'cache', 'postnl')
    );
    assert.ok(fs.statSync(cacheDir).isDirectory());
    const htaccess = fs.readFileSync(
      path.join(tmp, 'custom', 'cache', '.htaccess'),
      'utf8'
    );
    assert.match(htaccess, /Require all denied/);
    assert.match(htaccess, /Deny from all/);
    assert.ok(!fs.existsSync(path.join(tmp, 'vendor', 'custom')));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('F1, HP iLO, PostNL, DHL, DPD and XMLTV proxies use the shared cache folder', () => {
  for (const [file, name] of [
    ['vendor/dashticz/f1/f1.php', 'f1'],
    ['vendor/dashticz/hpilo/index.php', 'hpilo'],
    ['vendor/dashticz/postnl/index.php', 'postnl'],
    ['vendor/dashticz/dhl/dhl.php', 'dhl'],
    ['vendor/dashticz/dpd/dpd.php', 'dpd'],
    ['vendor/dashticz/xmltv.php', 'xmltv'],
  ]) {
    const source = read(file);
    assert.match(source, new RegExp(`dashticz_cache_dir\\('${name}'\\)`));
    assert.doesNotMatch(source, /'\/custom\/cache/);
  }
  // The PostNL file holds a refresh token: its name must not be derivable
  // from the e-mail address alone.
  const postnl = read('vendor/dashticz/postnl/index.php');
  assert.match(
    postnl,
    /hash_hmac\('sha256', strtolower\(\$username\), \(string\) \$password\)/
  );
  assert.match(postnl, /dashticz_postnl_cache_file\(\$username, \$password\)/);

  const nginx = read('docker/default.conf');
  assert.match(nginx, /location \^~ \/custom\/cache\/ \{\s*return 404;/);
  assert.match(nginx, /location \^~ \/vendor\/custom\/ \{\s*return 404;/);
});

/* Runs the DHL bridge's mapping (vendor/dashticz/dhl/dhl.php) through PHP on
   a My DHL parcels list and sent-shipments list: statuses, who, the split
   into incoming/sent (a return is sent) and the delivered-days window. */
test('DHL bridge maps My DHL parcels to the PostNL widget entries', () => {
  const now = Date.now();
  const iso = (offsetHours) =>
    new Date(now + offsetHours * 3600 * 1000).toISOString().slice(0, 19) + 'Z';
  const input = {
    parcels: [
      {
        barcode: 'A1',
        category: 'IN_DELIVERY',
        status: 'OUT_FOR_DELIVERY',
        isReturn: false,
        sender: { name: 'Coolblue' },
        receivingTimeIndication: {
          indicationType: 'IntervalIndication',
          start: iso(2),
          end: iso(4),
        },
      },
      {
        barcode: 'A2',
        category: 'DELIVERED',
        status: 'DELIVERED',
        isReturn: false,
        sender: { name: 'Zalando' },
        receivingTimeIndication: {
          indicationType: 'MomentIndication',
          moment: iso(-3),
        },
      },
      {
        barcode: 'A3',
        category: 'DELIVERED',
        status: 'DELIVERED',
        isReturn: false,
        sender: { name: 'Old' },
        receivingTimeIndication: {
          indicationType: 'MomentIndication',
          moment: iso(-24 * 10),
        },
      },
      {
        barcode: 'A4',
        category: 'IN_DELIVERY',
        status: 'NOTIFICATION_FOR_PARCELSHOP_COLLECTION_HAS_BEEN_SENT',
        isReturn: false,
        sender: null,
      },
      {
        barcode: 'A5',
        category: 'EXCEPTION',
        status: 'PARCEL_DAMAGED',
        isReturn: false,
        sender: { name: 'Bol' },
      },
      {
        barcode: 'A6',
        category: 'INTERVENTION',
        status: 'INTERVENTION_RECEIVER_REQUESTS_DELIVERY_AT_NEIGHBOURS',
        isReturn: false,
        sender: { name: 'Neighbour' },
      },
      {
        barcode: 'R1',
        category: 'UNDERWAY',
        status: 'PARCEL_READY_FOR_RETURN_TO_HUB',
        isReturn: true,
        receiver: { name: 'AE-RTN-NL' },
      },
    ],
    sent: [
      {
        barcode: 'S1',
        category: 'UNDERWAY',
        type: 'outgoing',
        receiver: { name: 'Jan' },
      },
      {
        barcode: 'S2',
        category: 'UNDERWAY',
        type: 'incoming',
        receiver: { name: 'Skip' },
      },
    ],
  };
  const dir = path.join(root, 'vendor/dashticz').replace(/\\/g, '/');
  const script =
    `require '${dir}/security.php'; require '${dir}/dhl/dhl.php';` +
    ` $in = json_decode(stream_get_contents(STDIN), true);` +
    ` echo json_encode(dashticz_dhl_split($in['parcels'], $in['sent'], 2));`;
  const result = spawnSync('php', ['-r', script], {
    encoding: 'utf8',
    input: JSON.stringify(input),
  });
  assert.equal(result.status, 0, result.stderr);
  const { incoming, sent } = JSON.parse(result.stdout);
  const summary = (list) => list.map((e) => [e.who, e.status]);
  assert.deepEqual(summary(incoming), [
    ['', 'AtPickupPoint'],
    ['Bol', 'Problem'],
    ['Neighbour', 'InTransit'],
    ['Coolblue', 'Open'],
    ['Zalando', 'Delivered'],
  ]);
  const coolblue = incoming.find((e) => e.who === 'Coolblue');
  assert.equal(Date.parse(coolblue.from), Date.parse(iso(2)));
  assert.equal(Date.parse(coolblue.to), Date.parse(iso(4)));
  const zalando = incoming.find((e) => e.who === 'Zalando');
  assert.equal(Date.parse(zalando.deliveryDate), Date.parse(iso(-3)));
  assert.equal(zalando.from, '');
  assert.deepEqual(summary(sent), [
    ['AE-RTN-NL', 'InTransit'],
    ['Jan', 'InTransit'],
  ]);
});

/* Runs the DPD bridge's mapping (vendor/dashticz/dpd/dpd.php) through PHP on
   a myDPD parcels answer: statuses, who, the time window and the
   delivered-days window. */
test('DPD bridge maps myDPD parcels to the PostNL widget entries', () => {
  const pad = (n) => String(n).padStart(2, '0');
  const local = (offsetHours) => {
    const d = new Date(Date.now() + offsetHours * 3600 * 1000);
    return (
      d.getFullYear() +
      '-' +
      pad(d.getMonth() + 1) +
      '-' +
      pad(d.getDate()) +
      'T' +
      pad(d.getHours()) +
      ':' +
      pad(d.getMinutes()) +
      ':00'
    );
  };
  const today = local(0).slice(0, 10);
  const payload = {
    incomingShipments: [
      {
        parcelNumber: 'D1',
        senderName: 'Coolblue',
        status: { description: 'PARCEL_OUT_FOR_DELIVERY' },
        deliveryDate: today,
        deliveryTimeFrom: '10:00:00',
        deliveryTimeTo: '12:00:00',
      },
      {
        parcelNumber: 'D2',
        senderName: 'Zalando',
        status: { description: 'DELIVERED', eventDateAndTime: local(-3) },
      },
      {
        parcelNumber: 'D3',
        senderName: 'Old',
        status: { description: 'DELIVERED', eventDateAndTime: local(-240) },
      },
      {
        parcelNumber: 'D4',
        senderName: 'Bol',
        status: {
          description: 'AVAILABLE_FOR_COLLECTION',
          deliveryType: 'PARCELSHOP',
        },
      },
      {
        parcelNumber: 'D5',
        senderName: 'Missed',
        status: { description: 'UNSUCCESSFUL_DELIVERY_ATTEMPT' },
      },
      {
        parcelNumber: 'D6',
        senderName: 'Back',
        status: { description: 'RETURN_TO_SENDER' },
      },
    ],
    sendingShipments: [
      {
        parcelNumber: 'S1',
        receiverName: 'Jan',
        status: { description: 'IN_TRANSIT' },
      },
    ],
  };
  const dir = path.join(root, 'vendor/dashticz').replace(/\\/g, '/');
  const script =
    `require '${dir}/security.php'; require '${dir}/dpd/dpd.php';` +
    ` echo json_encode(dashticz_dpd_split(json_decode(stream_get_contents(STDIN), true), 2));`;
  const result = spawnSync('php', ['-r', script], {
    encoding: 'utf8',
    input: JSON.stringify(payload),
  });
  assert.equal(result.status, 0, result.stderr);
  const { incoming, sent } = JSON.parse(result.stdout);
  const summary = (list) => list.map((e) => [e.who, e.status]);
  assert.deepEqual(summary(incoming), [
    ['Bol', 'AtPickupPoint'],
    ['Missed', 'Problem'],
    ['Coolblue', 'Open'],
    ['Zalando', 'Delivered'],
  ]);
  const coolblue = incoming.find((e) => e.who === 'Coolblue');
  assert.equal(coolblue.from, today + 'T10:00:00');
  assert.equal(coolblue.to, today + 'T12:00:00');
  const zalando = incoming.find((e) => e.who === 'Zalando');
  assert.equal(zalando.deliveryDate, local(-3));
  assert.equal(zalando.from, '');
  assert.deepEqual(summary(sent), [['Jan', 'InTransit']]);
});

/* Runs the TVgids bridge's parser (vendor/dashticz/tvgids/tvgids.php)
   through PHP on a piece of a tvgids24.nl channel page. */
test('TVgids bridge reads the BroadcastEvent items of a tvgids24.nl page', () => {
  const page = `
<li itemscope itemtype="https://schema.org/TelevisionChannel"><a href="zender/npo_1" itemprop="name">NPO 1</a></li>
<li itemscope itemtype="https://schema.org/BroadcastEvent">
<meta itemprop="name" content="Tom &amp; Jerry">
<meta itemprop="startDate" content="2026-10-03T21:35+02:00">
<meta itemprop="endDate" content="2026-10-03T22:30+02:00">
<span class="one" itemprop="publishedOn" itemscope itemtype="https://schema.org/BroadcastService">
<meta itemprop="name" content="NPO 1">
</span>
<a class="prog" href="51829622/tom-jerry">Tom &amp; Jerry</a>
</li>
<li itemscope itemtype="https://schema.org/BroadcastEvent" class="active">
<meta itemprop="name" content="Beste Zangers">
<meta itemprop="startDate" content="2026-10-03T20:30+02:00">
<meta itemprop="endDate" content="2026-10-03T21:35+02:00">
<a class="prog" href="51829621/beste-zangers">Beste Zangers</a>
</li>
<li itemscope itemtype="https://schema.org/BroadcastEvent">
<meta itemprop="name" content="Spanje - Tsjechiu00eb">
<meta itemprop="startDate" content="2026-10-03T22:30+02:00">
<meta itemprop="endDate" content="2026-10-03T23:00+02:00">
</li>
<li itemscope itemtype="https://schema.org/BroadcastEvent">
<meta itemprop="name" content="No end">
<meta itemprop="startDate" content="2026-10-03T23:00+02:00">
</li>`;
  const dir = path.join(root, 'vendor/dashticz').replace(/\\/g, '/');
  const script =
    `require '${dir}/security.php'; require '${dir}/tvgids/tvgids.php';` +
    ` echo json_encode(array(dashticz_tvgids_parse(stream_get_contents(STDIN)),` +
    ` count(dashticz_tvgids_channels())));`;
  const result = spawnSync('php', ['-r', script], {
    encoding: 'utf8',
    input: page,
  });
  assert.equal(result.status, 0, result.stderr);
  const [programmes, channelCount] = JSON.parse(result.stdout);
  assert.deepEqual(programmes, [
    {
      start: Date.parse('2026-10-03T20:30+02:00') / 1000,
      end: Date.parse('2026-10-03T21:35+02:00') / 1000,
      title: 'Beste Zangers',
      url: 'https://www.tvgids24.nl/51829621/beste-zangers',
    },
    {
      start: Date.parse('2026-10-03T21:35+02:00') / 1000,
      end: Date.parse('2026-10-03T22:30+02:00') / 1000,
      title: 'Tom & Jerry',
      url: 'https://www.tvgids24.nl/51829622/tom-jerry',
    },
    {
      // The site's own broken escape of "Tsjechië" is repaired.
      start: Date.parse('2026-10-03T22:30+02:00') / 1000,
      end: Date.parse('2026-10-03T23:00+02:00') / 1000,
      title: 'Spanje - Tsjechië',
      url: '',
    },
  ]);
  assert.equal(channelCount, 86);
});

test('TVgids bridge only fetches known channels from tvgids24.nl, cached', () => {
  const index = read('vendor/dashticz/tvgids/index.php');
  const helpers = read('vendor/dashticz/tvgids/tvgids.php');
  assert.match(index, /dashticz_require_same_origin\(\)/);
  // Only ids from channels.json reach the URL.
  assert.match(index, /isset\(\$known\[\$id\]\)/);
  assert.match(
    helpers,
    /dashticz_fetch_remote\('https:\/\/www\.tvgids24\.nl\/zender\/' \. \$id \. '\/vandaag'/
  );
  assert.match(helpers, /dashticz_cache_dir\('tvgids'\)/);
  assert.match(helpers, /dashticz_tvgids_today\(\), 300\)/);
  assert.doesNotMatch(index + helpers, /shell_exec|exec\(|passthru|system\(/);
});

/* Runs PHP code that has security.php and the F1 helpers loaded. */
function runPhp(code) {
  const dir = path.join(root, 'vendor/dashticz').replace(/\\/g, '/');
  const result = spawnSync(
    'php',
    [
      '-r',
      `require '${dir}/security.php'; require '${dir}/f1/f1.php'; ${code}`,
    ],
    { encoding: 'utf8' }
  );
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test('F1 bridge parses the sessions of an ICS feed', () => {
  const ics = [
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT',
    'DTSTART:20260306T043000Z',
    'DTEND:20260306T053000Z',
    'SUMMARY:F1: Practice 1 (Australian Grand Prix)',
    'LOCATION:Melbourne\\, Australia',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'DTSTART:20260308T040000Z',
    'SUMMARY:F1: Australian Grand Prix',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const events = runPhp(
    `echo json_encode(dashticz_f1_parse(${JSON.stringify(ics).replace(/\$/g, '\\$')}));`
  );
  assert.equal(events.length, 2);
  assert.deepEqual(events[0], {
    start: Date.parse('2026-03-06T04:30:00Z') / 1000,
    end: Date.parse('2026-03-06T05:30:00Z') / 1000,
    session: 'Practice 1',
    gp: 'Australian Grand Prix',
    location: 'Melbourne, Australia',
  });
  // A session without a "(Grand Prix)" part has no gp and a 2 hour length.
  assert.equal(events[1].session, 'Australian Grand Prix');
  assert.equal(events[1].gp, '');
  assert.equal(events[1].end - events[1].start, 7200);
});

test('F1 bridge extracts a valid time zone from the lookup answer', () => {
  const zones = runPhp(
    `echo json_encode(array(
      dashticz_f1_timezone_from_json('{"timezone":"Europe\\/Amsterdam"}'),
      dashticz_f1_timezone_from_json('{"timezone":"Not\\/AZone"}'),
      dashticz_f1_timezone_from_json('{"timezone":"../etc/passwd"}'),
      dashticz_f1_timezone_from_json('{"other":1}'),
      dashticz_f1_timezone_from_json('nonsense'),
      dashticz_f1_coordinate('52.37', -90, 90),
      dashticz_f1_coordinate('120', -90, 90),
      dashticz_f1_coordinate('abc', -90, 90)
    ));`
  );
  assert.deepEqual(zones, [
    'Europe/Amsterdam',
    '',
    '',
    '',
    '',
    52.37,
    null,
    null,
  ]);
});

test('dashticz_cached_json caches, falls back to stale data and remembers failures', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dt-cache-'));
  try {
    const file = dir.replace(/\\/g, '/') + '/c.json';
    const result = runPhp(`
      $file = '${file}';
      $calls = 0;
      $ok = function () use (&$calls) { $calls++; return array('n' => $calls); };
      $out = array();
      $out[] = dashticz_cached_json($file, 60, $ok);            // miss: produce
      $out[] = dashticz_cached_json($file, 60, $ok);            // hit
      $out[] = dashticz_cached_json($file, 60, $ok, 'other');   // other tag: produce
      $fail = function () use (&$calls) { $calls++; throw new RuntimeException('down'); };
      $out[] = dashticz_cached_json($file, 0, $fail, 'other');  // expired, failing: stale
      $f2 = '${file}2';
      foreach (array(1, 2) as $i) {
          try { dashticz_cached_json($f2, 60, $fail, '', 300); }
          catch (RuntimeException $e) { $out[] = $e->getMessage() . $calls; }
      }
      echo json_encode($out);
    `);
    assert.deepEqual(result[0], { n: 1 });
    assert.deepEqual(result[1], { n: 1 });
    assert.deepEqual(result[2], { n: 2 });
    assert.deepEqual(result[3], { n: 2 });
    // Two failing calls, but the producer ran only once (calls: 3 -> 4).
    assert.deepEqual(result.slice(4), ['down4', 'down4']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('dashticz_cached_json remembers a failure with stale data and limits the age of stale data', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dt-cache-'));
  try {
    const file = dir.replace(/\\/g, '/') + '/c.json';
    const result = runPhp(`
      $file = '${file}';
      $calls = 0;
      $ok = function () use (&$calls) { $calls++; return array('n' => $calls); };
      $fail = function () use (&$calls) { $calls++; throw new RuntimeException('down'); };
      $out = array();
      $out[] = dashticz_cached_json($file, 0, $ok, '', 300);
      // Expired and failing: stale data, and the failure is remembered, so the
      // producer is not asked again for 300 seconds.
      $out[] = dashticz_cached_json($file, 0, $fail, '', 300);
      $out[] = dashticz_cached_json($file, 0, $fail, '', 300);
      $out[] = $calls;
      // Stale data older than the limit is an error, not old data.
      $f2 = '${file}2';
      dashticz_cached_json($f2, 0, $ok);
      $data = json_decode(file_get_contents($f2), true);
      $data['fetchedAt'] = time() - 7200;
      file_put_contents($f2, json_encode($data));
      try { dashticz_cached_json($f2, 0, $fail, '', 0, 3600); $out[] = 'stale'; }
      catch (RuntimeException $e) { $out[] = $e->getMessage(); }
      echo json_encode($out);
    `);
    assert.deepEqual(result[0], { n: 1 });
    assert.deepEqual(result[1], { n: 1 });
    assert.deepEqual(result[2], { n: 1 });
    assert.equal(result[3], 2);
    assert.equal(result[4], 'down');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('account bridge failures are remembered and sorting is stable', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dt-cache-'));
  try {
    const file = dir.replace(/\\/g, '/') + '/a.json';
    const result = runPhp(`
      $file = '${file}';
      $cache = array('refreshToken' => 'r', 'fetchedAt' => 1, 'incoming' => array());
      dashticz_cache_note_failure($file, $cache, 'rejected');
      $stored = json_decode(file_get_contents($file), true);
      $list = array();
      for ($i = 0; $i < 40; $i++) { $list[] = array('k' => $i % 2, 'i' => $i); }
      $sorted = dashticz_stable_sort($list, function ($a, $b) { return $a['k'] - $b['k']; });
      echo json_encode(array(
          $stored['refreshToken'], $stored['error'],
          dashticz_cache_failure_recent($stored, 300),
          dashticz_cache_failure_recent($stored, 0),
          dashticz_cache_failure_recent(array('fetchedAt' => 1), 300),
          array_slice(array_column($sorted, 'i'), 0, 5),
          substr(sprintf('%o', fileperms($file)), -4)
      ));
    `);
    assert.equal(result[0], 'r');
    assert.equal(result[1], 'rejected');
    assert.equal(result[2], true);
    assert.equal(result[3], false);
    assert.equal(result[4], false);
    assert.deepEqual(result[5], [0, 2, 4, 6, 8]);
    assert.equal(result[6], '0600');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the account bridges do not log in again right after a failure', () => {
  for (const [file, name] of [
    ['vendor/dashticz/postnl/index.php', 'postnl'],
    ['vendor/dashticz/dhl/dhl.php', 'dhl'],
    ['vendor/dashticz/dpd/dpd.php', 'dpd'],
  ]) {
    const source = read(file);
    assert.match(source, /dashticz_cache_failure_recent\(\$cache, 300\)/, name);
    assert.match(source, /dashticz_cache_note_failure\(\$cacheFile/, name);
  }
  const hpilo = read('vendor/dashticz/hpilo/index.php');
  assert.match(hpilo, /dashticz_cache_failure_recent\(\$cache, 300\)/);
  assert.match(hpilo, /hash_hmac\('sha256', \$key, \$input\['password'\]\)/);
  assert.match(hpilo, /\$path\[0\] !== '\/'/);
  assert.match(
    read('vendor/dashticz/husqvarna/husqvarna.php'),
    /unlink\(\$file\)/
  );
});

test('dashticz_http_request stops a transfer that is larger than maxBytes', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dashticz-maxbytes-'));
  fs.writeFileSync(
    path.join(dir, 'big.php'),
    `<?php echo str_repeat('x', 100000);\n`
  );
  const port = await freePort();
  const server = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', dir], {
    stdio: 'ignore',
  });
  try {
    await waitForPort(port);
    const securityPhp = path.join(root, 'vendor/dashticz/security.php');
    const script = `require '${securityPhp}';
$url = 'http://127.0.0.1:${port}/big.php';
$small = dashticz_http_request($url, array('maxBytes' => 1000));
$large = dashticz_http_request($url, array('maxBytes' => 200000));
$none = dashticz_http_request($url);
echo json_encode(array($small['failed'], strlen($small['body']), $large['failed'], strlen($large['body']), $none['failed'], strlen($none['body'])));`;
    const result = spawnSync('php', ['-r', script], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), [
      true,
      0,
      false,
      100000,
      false,
      100000,
    ]);
  } finally {
    server.kill();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('xmltv limits the unpacked size and sends the remote response headers', () => {
  const source = read('vendor/dashticz/xmltv.php');
  assert.match(source, /gzdecode\(\$body, 62914561\)/);
  assert.match(source, /getFromIndex\(\$candidateIndex, 62914561\)/);
  assert.match(source, /dashticz_remote_response_headers\(/);
  assert.doesNotMatch(source, /header\('Content-Type: application\/xml/);
  assert.match(read('vendor/dashticz/lms/index.php'), /'maxBytes' => 8388608/);
});

test('js/widgets.json is read the same way by PHP and by DT_function', () => {
  const manifest = JSON.parse(read('js/widgets.json'));
  const dir = path.join(root, 'vendor/dashticz').replace(/\\/g, '/');
  const php = spawnSync(
    'php',
    [
      '-r',
      `require '${dir}/security.php'; echo json_encode(array(dashticz_widget_kinds('titleOptional'), dashticz_widget_default_width('tvgids'), dashticz_widget_default_width('f1'), dashticz_widget_default_width('news')));`,
    ],
    { encoding: 'utf8' }
  );
  assert.equal(php.status, 0, php.stderr);
  const [titleOptional, tvgidsWidth, f1Width, newsWidth] = JSON.parse(
    php.stdout
  );
  assert.ok(titleOptional.includes('f1') && titleOptional.includes('tvgids'));
  assert.deepEqual([tvgidsWidth, f1Width, newsWidth], [12, 4, 3]);

  // Same answer from the browser side.
  const context = {
    $: { getJSON: () => ({ then: (done) => done(manifest) }) },
    _DASHTICZ_VERSION: '1',
  };
  vm.createContext(context);
  vm.runInContext(read('js/dt_function.js'), context);
  context.DT_function.loadWidgetManifest();
  assert.deepEqual(
    Array.from(context.DT_function.widgetKinds('titleOptional')),
    titleOptional
  );
  assert.equal(context.DT_function.widgetDefaultWidth('f1'), 4);
});

test('RWS bridge: same-origin, cached, and used through DT_function.rwsTrafficUrl()', () => {
  const bridge = read('vendor/dashticz/rws/index.php');
  assert.match(bridge, /dashticz_require_same_origin\(\)/);
  assert.match(bridge, /dashticz_cache_dir\('rws'\)/);
  assert.match(bridge, /dashticz_cached_json\(/);
  assert.match(
    bridge,
    /dashticz_fetch_remote\('https:\/\/api\.rwsverkeersinfo\.nl/
  );

  const url = (corsPath) => {
    const context = {
      $: {},
      _DASHTICZ_VERSION: '1',
      settings: { dashticz_php_path: 'vendor/dashticz/' },
      _CORS_PATH: corsPath,
    };
    vm.createContext(context);
    vm.runInContext(read('js/dt_function.js'), context);
    return context.DT_function.rwsTrafficUrl();
  };
  assert.equal(
    url('vendor/dashticz/cors.php?'),
    'vendor/dashticz/rws/index.php'
  );
  assert.equal(
    url('https://proxy.example/'),
    'https://proxy.example/https://api.rwsverkeersinfo.nl/api/traffic/'
  );
});

/* The Fully Kiosk bridge (vendor/dashticz/fullykiosk/fullykiosk.php) keeps the
   battery level between 0 and 100, like the domoticz_fullykiosk plugin. */
test('Fully Kiosk bridge summarises the device info and maps the commands of the plugin', () => {
  const dir = path.join(root, 'vendor/dashticz').replace(/\\/g, '/');
  const script =
    `require '${dir}/fullykiosk/fullykiosk.php';` +
    ` echo json_encode(array(` +
    `dashticz_fullykiosk_summary(array('batteryLevel' => 54, 'isPlugged' => true, 'screenOn' => false, 'isInScreensaver' => true, 'motionDetectorStarted' => true, 'screenBrightness' => 40)),` +
    `dashticz_fullykiosk_summary(array('batteryLevel' => 140, 'screenBrightness' => 500)),` +
    `dashticz_fullykiosk_summary(array('batteryLevel' => 'abc')),` +
    `dashticz_fullykiosk_command_params('screen', 'off'),` +
    `dashticz_fullykiosk_command_params('screensaver', 'on'),` +
    `dashticz_fullykiosk_command_params('motion', 'on'),` +
    `dashticz_fullykiosk_command_params('brightness', 250)));`;
  const result = spawnSync('php', ['-r', script], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), [
    {
      battery: 54,
      plugged: true,
      screenOn: false,
      screensaver: true,
      motion: true,
      brightness: 40,
    },
    {
      battery: 100,
      plugged: false,
      screenOn: false,
      screensaver: false,
      motion: false,
      brightness: 100,
    },
    {
      battery: null,
      plugged: false,
      screenOn: false,
      screensaver: false,
      motion: false,
      brightness: 0,
    },
    { cmd: 'screenOff' },
    { cmd: 'startScreensaver' },
    { cmd: 'setConfig', key: 'motionDetectionEnabled', value: 'true' },
    { cmd: 'setScreenBrightness', value: '100' },
  ]);
  const unknown = spawnSync(
    'php',
    [
      '-r',
      `require '${dir}/fullykiosk/fullykiosk.php'; dashticz_fullykiosk_command_params('reboot', 'on');`,
    ],
    { encoding: 'utf8' }
  );
  assert.notEqual(unknown.status, 0);
});

test('Fully Kiosk bridge is same-origin, never cached and keeps the password out of the URL of the page', () => {
  const source = read('vendor/dashticz/fullykiosk/index.php');
  assert.match(source, /dashticz_require_same_origin\(\);/);
  assert.match(source, /Cache-Control: no-store/);
  assert.match(source, /dashticz_normalize_host_input\(/);
  assert.match(source, /dashticz_http_request\(/);
  // The shared helper never follows redirects.
  assert.match(
    read('vendor/dashticz/security.php'),
    /CURLOPT_FOLLOWLOCATION => false/
  );
});

/* The Toon bridge (vendor/dashticz/toon/toon.php) uses the calls of the
   domoticz_toon plugin. */
test('Toon bridge summarises the thermostat and only allows known commands', () => {
  const dir = path.join(root, 'vendor/dashticz').replace(/\\/g, '/');
  const script =
    `require '${dir}/toon/toon.php';` +
    ` echo json_encode(array(` +
    `dashticz_toon_summary(array('currentTemp' => 1970, 'currentSetpoint' => 2050, 'activeState' => 1, 'burnerInfo' => 1, 'nextProgram' => 0, 'nextSetpoint' => 0, 'nextTime' => 0, 'nextState' => 0), array('boilerPressure' => '1.6', 'boilerModulationLevel' => 145)),` +
    `dashticz_toon_command_path('setpoint', '20.5'),` +
    `dashticz_toon_command_path('scene', 20)));`;
  const result = spawnSync('php', ['-r', script], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), [
    {
      room: 19.7,
      setpoint: 20.5,
      scene: 30,
      boiler: 'heating',
      program: 'Program is off',
      pressure: 1.6,
      modulation: 100,
    },
    'happ_thermstat?action=setSetpoint&Setpoint=2050',
    'happ_thermstat?action=changeSchemeState&state=2&temperatureState=2',
  ]);
  for (const bad of ["'setpoint', 99", "'scene', 55", "'reboot', 1"]) {
    const rejected = spawnSync(
      'php',
      [
        '-r',
        `require '${dir}/toon/toon.php'; dashticz_toon_command_path(${bad});`,
      ],
      { encoding: 'utf8' }
    );
    assert.notEqual(rejected.status, 0, bad);
  }
});

test('Toon and Husqvarna bridges are same-origin and never cached by the browser', () => {
  for (const name of ['toon', 'husqvarna']) {
    const source = read(`vendor/dashticz/${name}/index.php`);
    assert.match(source, /dashticz_require_same_origin\(\);/);
    assert.match(source, /Cache-Control: no-store/);
  }
  assert.match(
    read('vendor/dashticz/toon/index.php'),
    /dashticz_normalize_host_input\(/
  );
});

/* The Husqvarna bridge (vendor/dashticz/husqvarna/husqvarna.php) uses the
   Automower Connect API like the Domoticz Husqvarna plugin. */
test('Husqvarna bridge summarises the mower and only allows known actions', () => {
  const dir = path.join(root, 'vendor/dashticz').replace(/\\/g, '/');
  const script =
    `require '${dir}/husqvarna/husqvarna.php';` +
    ` echo json_encode(array(` +
    `dashticz_husqvarna_summary(array('attributes' => array('system' => array('name' => 'Mow'), 'battery' => array('batteryPercent' => 180), 'mower' => array('activity' => 'PARKED_IN_CS', 'state' => 'RESTRICTED'), 'planner' => array('nextStartTimestamp' => 1793617200000, 'restrictedReason' => 'PARK_OVERRIDE')))),` +
    `json_decode(dashticz_husqvarna_action_body('Start', 90), true),` +
    `json_decode(dashticz_husqvarna_action_body('ResumeSchedule', 90), true)));`;
  const result = spawnSync('php', ['-r', script], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), [
    {
      name: 'Mow',
      status: 'Parked in base',
      activity: 'PARKED_IN_CS',
      state: 'RESTRICTED',
      parked: true,
      running: false,
      nextStart: 1793617200000,
      reason: 'PARK_OVERRIDE',
      battery: 100,
    },
    { data: { type: 'Start', attributes: { duration: 90 } } },
    { data: { type: 'ResumeSchedule' } },
  ]);
  const rejected = spawnSync(
    'php',
    [
      '-r',
      `require '${dir}/husqvarna/husqvarna.php'; dashticz_husqvarna_action_body('Delete', 1);`,
    ],
    { encoding: 'utf8' }
  );
  assert.notEqual(rejected.status, 0);
});

/* The Weather Info bridge (vendor/dashticz/weatherinfo/weatherinfo.php) parses
   the two Buienradar feeds of the domoticz_weatherinfo plugin. */
test('Weather Info bridge validates the location and parses both feeds', () => {
  const dir = path.join(root, 'vendor/dashticz').replace(/\\/g, '/');
  const rain = '077|12:00\r\n000|12:05\r\nfoo|12:10\r\n255|12:15\r\n';
  const feed = JSON.stringify({
    actual: {
      stationmeasurements: [
        {
          stationname: 'Meetstation Schiphol',
          lat: 52.3,
          lon: 4.77,
          iconurl: 'https://x.nl/image/weather-icons/cc.png',
          weatherdescription: 'Zwaar bewolkt',
          temperature: 19.7,
          windspeedBft: 3,
          winddirectiondegrees: 310,
        },
        {
          stationname: 'Meetstation Zonder',
          lat: 52.4,
          lon: 4.8,
          iconurl: 'https://x.nl/image/weather-icons/bad.png',
          weatherdescription: 'Bewolkt',
        },
        { stationname: 'Geen positie' },
      ],
    },
  });
  const script =
    `require '${dir}/weatherinfo/weatherinfo.php';` +
    ` echo json_encode(array(` +
    `dashticz_weatherinfo_coordinate('52,3712', -90, 90),` +
    `dashticz_weatherinfo_coordinate('', -90, 90),` +
    `dashticz_weatherinfo_coordinate('91', -90, 90),` +
    `dashticz_weatherinfo_coordinate('abc', -180, 180),` +
    `dashticz_weatherinfo_parse_rain(${JSON.stringify(rain)}),` +
    `dashticz_weatherinfo_pick(dashticz_weatherinfo_parse_stations(${JSON.stringify(feed)}), 52.35, 4.78),` +
    `dashticz_weatherinfo_pick(dashticz_weatherinfo_parse_stations(${JSON.stringify(feed)}), 52.45, 4.8)));`;
  const result = spawnSync('php', ['-r', script], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), [
    '52.37',
    null,
    null,
    null,
    [
      [77, '12:00'],
      [0, '12:05'],
      [255, '12:15'],
    ],
    {
      station: 'Schiphol',
      distance: 6,
      icon: 'cc',
      description: 'Zwaar bewolkt',
      isDay: false,
      temperature: 19.7,
      windBft: 3,
      windDirection: 310,
    },
    {
      station: 'Zonder',
      distance: 6,
      icon: '',
      description: 'Bewolkt',
      temperature: 19.7,
      windBft: 3,
      windDirection: 310,
    },
  ]);
  for (const bad of [
    "dashticz_weatherinfo_parse_rain('nothing here')",
    "dashticz_weatherinfo_parse_stations('{}')",
    "dashticz_weatherinfo_pick(array(array('name' => 'x', 'lat' => 0, 'lon' => 0, 'icon' => '', 'description' => '')), 52, 5)",
  ]) {
    const failed = spawnSync(
      'php',
      ['-r', `require '${dir}/weatherinfo/weatherinfo.php'; ${bad};`],
      { encoding: 'utf8' }
    );
    assert.notEqual(failed.status, 0, bad);
  }
});

test('Weather Info picks a chosen station and lists the stations in range', () => {
  const dir = path.join(root, 'vendor/dashticz').replace(/\\/g, '/');
  const feed = JSON.stringify({
    actual: {
      stationmeasurements: [
        {
          stationname: 'Meetstation Schiphol',
          lat: 52.3,
          lon: 4.77,
          iconurl: 'https://x.nl/image/weather-icons/a.png',
          weatherdescription: 'Zonnig',
          temperature: 9.5,
        },
        {
          stationname: 'Meetstation Zonder',
          lat: 52.4,
          lon: 4.8,
          iconurl: 'https://x.nl/image/weather-icons/c.png',
          weatherdescription: 'Bewolkt',
        },
        {
          stationname: 'Meetstation Ver weg',
          lat: 40,
          lon: 4,
          iconurl: 'https://x.nl/image/weather-icons/c.png',
          weatherdescription: 'Bewolkt',
        },
      ],
    },
  });
  const stations = `dashticz_weatherinfo_parse_stations(${JSON.stringify(feed)})`;
  const script =
    `require '${dir}/weatherinfo/weatherinfo.php';` +
    ` echo json_encode(array(` +
    `dashticz_weatherinfo_pick(${stations}, 52.45, 4.8, 75, 'schiphol'),` +
    `dashticz_weatherinfo_pick(${stations}, 52.45, 4.8, 75, 'Bestaat niet'),` +
    `dashticz_weatherinfo_station_list(${stations}, 52.45, 4.8)));`;
  const result = spawnSync('php', ['-r', script], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const [chosen, unknown, list] = JSON.parse(result.stdout);
  assert.equal(chosen.station, 'Schiphol');
  assert.equal(chosen.selected, true);
  assert.equal(chosen.description, 'Zonnig');
  assert.equal(chosen.temperature, 9.5);
  assert.equal(unknown.station, 'Zonder');
  assert.equal(unknown.selected, undefined);
  assert.deepEqual(list, [
    { name: 'Zonder', distance: 6 },
    { name: 'Schiphol', distance: 17 },
  ]);
});

test('Weather Info calculates day and night from the position of the sun', () => {
  const dir = path.join(root, 'vendor/dashticz').replace(/\\/g, '/');
  const noon = Date.UTC(2026, 11, 28, 12, 0) / 1000;
  const evening = Date.UTC(2026, 11, 28, 17, 30) / 1000;
  const script =
    `require '${dir}/weatherinfo/weatherinfo.php';` +
    ` echo json_encode(array(` +
    `dashticz_weatherinfo_is_day(52.37, 4.9, ${noon}),` +
    `dashticz_weatherinfo_is_day(52.37, 4.9, ${evening}),` +
    `dashticz_weatherinfo_is_day(80, 20, ${noon})));`;
  const result = spawnSync('php', ['-r', script], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  // Day at noon, night at 18:30 local time, polar night in December.
  assert.deepEqual(JSON.parse(result.stdout), [true, false, false]);
});

test('Weather Info takes description and icon from Open-Meteo', () => {
  const dir = path.join(root, 'vendor/dashticz').replace(/\\/g, '/');
  const script =
    `require '${dir}/weatherinfo/weatherinfo.php';` +
    ` $w = array('station' => 'X', 'icon' => 'c', 'description' => 'Zwaar bewolkt', 'isDay' => true, 'temperature' => 5.5);` +
    ` echo json_encode(array(` +
    `dashticz_weatherinfo_merge_openmeteo($w, dashticz_weatherinfo_parse_openmeteo('{"current":{"weather_code":2,"is_day":1,"cloud_cover":45}}')),` +
    `dashticz_weatherinfo_parse_openmeteo('{"current":{"weather_code":61,"is_day":0}}')));`;
  const result = spawnSync('php', ['-r', script], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), [
    {
      station: 'X',
      icon: 'j',
      description: 'Half bewolkt',
      isDay: true,
      temperature: 5.5,
      source: 'open-meteo',
    },
    { icon: 'ff', description: 'Lichte regen', isDay: false },
  ]);
  for (const bad of ["'{}'", '\'{"current":{"weather_code":4}}\'']) {
    const failed = spawnSync(
      'php',
      [
        '-r',
        `require '${dir}/weatherinfo/weatherinfo.php'; dashticz_weatherinfo_parse_openmeteo(${bad});`,
      ],
      { encoding: 'utf8' }
    );
    assert.notEqual(failed.status, 0, bad);
  }
});

test('Weather Info bridge only downloads the Buienradar feeds of the plugin and Open-Meteo', () => {
  const index = fs.readFileSync(
    path.join(root, 'vendor/dashticz/weatherinfo/index.php'),
    'utf8'
  );
  const helpers = fs.readFileSync(
    path.join(root, 'vendor/dashticz/weatherinfo/weatherinfo.php'),
    'utf8'
  );
  assert.match(index, /dashticz_require_same_origin\(\)/);
  assert.match(helpers, /gpsgadget\.buienradar\.nl\/data\/raintext/);
  assert.match(helpers, /data\.buienradar\.nl\/2\.0\/feed\/json/);
  assert.match(helpers, /api\.open-meteo\.com\/v1\/forecast/);
  assert.match(helpers, /dashticz_fetch_remote\(/);
  assert.match(helpers, /dashticz_cached_json\(/);
  // The request only supplies numbers, never a URL.
  assert.doesNotMatch(index, /\$input\['url'\]/);
});

test('dashticz_http_request sends method, body, basic auth and headers and reports the status', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dashticz-http-'));
  fs.writeFileSync(
    path.join(dir, 'echo.php'),
    `<?php
http_response_code(isset($_GET['s']) ? (int) $_GET['s'] : 200);
echo json_encode(array('method' => $_SERVER['REQUEST_METHOD'], 'user' => isset($_SERVER['PHP_AUTH_USER']) ? $_SERVER['PHP_AUTH_USER'] . ':' . $_SERVER['PHP_AUTH_PW'] : null, 'header' => isset($_SERVER['HTTP_X_TEST']) ? $_SERVER['HTTP_X_TEST'] : null, 'body' => file_get_contents('php://input')));
`
  );
  const port = await freePort();
  const server = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', dir], {
    stdio: 'ignore',
  });
  try {
    await waitForPort(port);
    const securityPhp = path.join(root, 'vendor/dashticz/security.php');
    const base = `http://127.0.0.1:${port}/echo.php`;
    const script = `require '${securityPhp}';
echo json_encode(array(
  dashticz_http_request('${base}', array('method' => 'POST', 'body' => 'hello', 'userpwd' => 'user:secret', 'headers' => array('X-Test: 1'))),
  dashticz_http_request('${base}?s=401'),
  dashticz_http_request('http://127.0.0.1:1/', array('connectTimeout' => 2)),
));`;
    const result = spawnSync('php', ['-r', script], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    const [ok, denied, unreachable] = JSON.parse(result.stdout);
    assert.equal(ok.failed, false);
    assert.equal(ok.status, 200);
    assert.deepEqual(JSON.parse(ok.body), {
      method: 'POST',
      user: 'user:secret',
      header: '1',
      body: 'hello',
    });
    assert.equal(denied.status, 401);
    assert.match(ok.headers['content-type'], /text\/html/);
    assert.equal(unreachable.failed, true);
    assert.equal(unreachable.errno, 7);
  } finally {
    server.kill();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('garbage curlWeb() goes through the shared helper, keeps the cookies and passes the provider options', async () => {
  const source = read('vendor/dashticz/garbage/index.php');
  assert.match(source, /dashticz_http_request\(/);
  assert.doesNotMatch(source, /curl_init|curl_exec/);
  const start = source.indexOf('function report(');
  const end = source.indexOf('// A request parameter');
  assert.ok(start !== -1 && end > start, 'garbage helper functions not found');
  const functions = source.slice(start, end);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dashticz-garbage-'));
  fs.writeFileSync(
    path.join(dir, 'cookie.php'),
    `<?php
setcookie('CB_SESSION', 'abc');
echo json_encode(array('method' => $_SERVER['REQUEST_METHOD'], 'body' => file_get_contents('php://input')));
`
  );
  const port = await freePort();
  const server = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', dir], {
    stdio: 'ignore',
  });
  try {
    await waitForPort(port);
    const securityPhp = path.join(root, 'vendor/dashticz/security.php');
    const script = `require '${securityPhp}';
$messages = array(); $debug = 0; $ignoressl = true; $cookies = array();
${functions.replace(/^<\?php/, '')}
$url = 'http://127.0.0.1:${port}/cookie.php';
$posted = curlPostJson($url, 'a=b');
$seenCookies = $cookies;
$failed = curlWeb('http://127.0.0.1:1/');
echo json_encode(array($posted, $seenCookies, $failed, $messages));`;
    const result = spawnSync('php', ['-r', script], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    const [posted, cookies, failed, messages] = JSON.parse(result.stdout);
    assert.deepEqual(posted, { method: 'POST', body: 'a=b' });
    assert.match(cookies.CB_SESSION, /^abc/);
    assert.equal(failed, false);
    assert.equal(messages[0].dt_msg, 'SSL check disabled');
  } finally {
    server.kill();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('LAN bridges only connect to hosts on the local network', () => {
  const result = runPhp(`
    $out = array();
    foreach (array('192.168.1.5', '10.0.0.2', 'fd12::1', '8.8.8.8', '127.0.0.1', '169.254.169.254', '0.0.0.0', '::1', 'fe80::1', 'nonsense') as $ip) {
      $out[$ip] = dashticz_bridge_ip_allowed($ip, false);
    }
    $out['public-allowed'] = dashticz_bridge_ip_allowed('8.8.8.8', true);
    $out['loopback-allowed'] = dashticz_bridge_ip_allowed('127.0.0.1', true);
    foreach (array('192.168.1.5', '8.8.8.8', '127.0.0.1') as $host) {
      try {
        dashticz_require_bridge_host($host);
        $out['host-' . $host] = true;
      } catch (RuntimeException $error) {
        $out['host-' . $host] = false;
      }
    }
    echo json_encode($out);
  `);
  assert.deepEqual(result, {
    '192.168.1.5': true,
    '10.0.0.2': true,
    'fd12::1': true,
    '8.8.8.8': false,
    '127.0.0.1': false,
    '169.254.169.254': false,
    '0.0.0.0': false,
    '::1': false,
    'fe80::1': false,
    nonsense: false,
    'public-allowed': true,
    'loopback-allowed': true,
    'host-192.168.1.5': true,
    'host-8.8.8.8': false,
    'host-127.0.0.1': false,
  });
  for (const file of [
    'vendor/dashticz/toon/index.php',
    'vendor/dashticz/fullykiosk/index.php',
    'vendor/dashticz/hpilo/index.php',
    'vendor/dashticz/lms/index.php',
  ]) {
    assert.match(read(file), /dashticz_require_bridge_host\(\$(host|server)\)/);
  }
});

test('HP iLO bridge keeps within its time budget', () => {
  const hpilo = read('vendor/dashticz/hpilo/index.php');
  assert.match(hpilo, /'deadline' => microtime\(true\) \+ 50/);
  assert.match(hpilo, /dashticz_hpilo_out_of_time\(\$input\)/);
  assert.match(hpilo, /'timeout' => \(int\) min\(15, ceil\(\$remaining\)\)/);
});

test('cached JSON serialises refreshes and does not serve stale data of another tag', () => {
  const source = read('vendor/dashticz/security.php');
  assert.match(source, /flock\(\$lock, LOCK_EX\)/);
  assert.match(
    source,
    /\(\$cached\['tag'\] \?\? ''\) === \$tag\s*&& \(\$maxStale/
  );
  assert.match(source, /function dashticz_prune_cache_dir/);
  assert.match(source, /function dashticz_read_request_body/);
});

test('the updater takes a lock and reads both git pipes with a deadline', () => {
  const source = read('js/update.php');
  assert.match(source, /LOCK_EX \| LOCK_NB/);
  assert.match(source, /stream_select/);
  assert.match(source, /GIT_TERMINAL_PROMPT/);
});

test('session lock is released after the CSRF token is read', () => {
  const source = read('vendor/dashticz/security.php');
  assert.equal((source.match(/session_write_close\(\)/g) || []).length, 2);
});

test('settings writer rejects non-string and non-finite values', () => {
  const source = read('js/savesettings.php');
  assert.match(source, /!is_string\(\$serializedValue\)/);
  assert.match(source, /is_float\(\$value\) && !is_finite\(\$value\)/);
  const writer = read('js/configwriter.php');
  assert.match(writer, /\$expression === false/);
  assert.match(writer, /\$encodedValue === false/);
});

test('URL parameters can not change credentials, host settings or theme paths', () => {
  const main = read('js/main.js');
  assert.match(
    main,
    /URL_PARAM_BLOCKED_SETTINGS = \[[\s\S]*'domoticz_ip'[\s\S]*'pass_word'[\s\S]*'dashticz_php_path'/
  );
  assert.match(main, /\^\[A-Za-z0-9_-\]\+\$/);
  assert.match(
    main,
    /function resolveBackgroundImagePath[\s\S]*padStart\(2, '0'\)/
  );
});

test('error messages with markup are rebuilt from an allowlist of tags', () => {
  const main = read('js/main.js');
  assert.match(main, /function appendErrorHtml/);
  assert.doesNotMatch(main, /\$\('#error'\)\.html\(/);
});
