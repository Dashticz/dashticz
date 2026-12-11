<?php

/* js/widgets.json: the special block kinds and their flags, shared with the
   editors (js/dt_function.js). Returns the kinds that have $flag. */
function dashticz_widget_kinds($flag)
{
    $manifest = json_decode((string) @file_get_contents(dirname(__DIR__, 2) . '/js/widgets.json'), true);
    $kinds = array();
    foreach (isset($manifest['kinds']) && is_array($manifest['kinds']) ? $manifest['kinds'] : array() as $kind => $entry) {
        if (!empty($entry[$flag])) {
            $kinds[] = $kind;
        }
    }
    return $kinds;
}

// Columns of a new block of this kind without a width.
function dashticz_widget_default_width($kind)
{
    $manifest = json_decode((string) @file_get_contents(dirname(__DIR__, 2) . '/js/widgets.json'), true);
    return isset($manifest['kinds'][$kind]['defaultWidth']) ? (int) $manifest['kinds'][$kind]['defaultWidth'] : 3;
}

function dashticz_json_error($status, $message)
{
    // Server errors go to custom/logs/dashticz.log (see log.php).
    if ($status >= 500 && is_file(__DIR__ . '/log.php')) {
        require_once __DIR__ . '/log.php';
        dashticz_log_write('error', 'php', basename((string) ($_SERVER['SCRIPT_NAME'] ?? '')) . ': ' . $message);
    }
    http_response_code($status);
    header('Content-Type: application/json');
    die(json_encode(array('error' => $message)));
}

/* Headers for a response that relays a remote body (cors.php, nocache.php).
   The body is untrusted: when it is opened as a page (typed URL, a browser
   without Fetch Metadata) a remote text/html or image/svg+xml document would
   otherwise run its scripts in the dashboard origin. nosniff stops the browser
   from guessing a script/HTML type, and the sandbox CSP gives such a document
   an opaque origin without script execution. Images, JSON and text fetched by
   the dashboard itself are not affected. */
function dashticz_remote_response_headers($contentType = null, $contentEncoding = null)
{
    $headers = array(
        'X-Content-Type-Options: nosniff',
        "Content-Security-Policy: sandbox; default-src 'none'; img-src * data:; media-src *; style-src 'unsafe-inline'",
    );
    if ($contentType && !preg_match('/[\r\n]/', $contentType)) {
        $headers[] = 'Content-Type: ' . $contentType;
    }
    if ($contentEncoding && !preg_match('/[\r\n]/', $contentEncoding)) {
        $headers[] = 'Content-Encoding: ' . $contentEncoding;
    }
    return $headers;
}

function dashticz_send_remote_response($response, $relayEncoding = false)
{
    $headers = dashticz_remote_response_headers(
        $response['contentType'],
        $relayEncoding ? $response['contentEncoding'] : null
    );
    foreach ($headers as $header) {
        header($header);
    }
    echo $response['body'];
}

function dashticz_request_origin()
{
    if (empty($_SERVER['HTTP_ORIGIN'])) {
        return null;
    }

    $origin = parse_url($_SERVER['HTTP_ORIGIN']);
    if (!$origin || empty($origin['host'])) {
        return false;
    }

    $requestHost = isset($_SERVER['HTTP_HOST']) ? strtolower($_SERVER['HTTP_HOST']) : '';
    $originHost = strtolower($origin['host']);
    if (isset($origin['port'])) {
        $originHost .= ':' . $origin['port'];
    }

    return hash_equals($requestHost, $originHost);
}

function dashticz_require_same_origin()
{
    if (dashticz_request_origin() === false) {
        dashticz_json_error(403, 'Cross-origin requests are not allowed.');
    }

    if (isset($_SERVER['HTTP_SEC_FETCH_SITE']) && $_SERVER['HTTP_SEC_FETCH_SITE'] === 'cross-site') {
        dashticz_json_error(403, 'Cross-site requests are not allowed.');
    }
}

function dashticz_start_session()
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    $secure = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
    if (PHP_VERSION_ID >= 70300) {
        session_set_cookie_params(array(
            'lifetime' => 0,
            'path' => '/',
            'secure' => $secure,
            'httponly' => true,
            'samesite' => 'Strict',
        ));
    } else {
        session_set_cookie_params(0, '/', '', $secure, true);
    }
    session_start();
}

/* The body of a POST request, at most $max bytes (413 when it is larger). */
function dashticz_read_request_body($max = 2097152)
{
    $body = file_get_contents('php://input', false, null, 0, $max + 1);
    if ($body !== false && strlen($body) > $max) {
        dashticz_json_error(413, 'The request is too large.');
    }
    return $body;
}

function dashticz_csrf_token()
{
    static $token = null;
    if ($token !== null) {
        return $token;
    }
    dashticz_start_session();
    if (empty($_SESSION['dashticz_csrf'])) {
        $_SESSION['dashticz_csrf'] = bin2hex(random_bytes(32));
    }
    $token = $_SESSION['dashticz_csrf'];
    // Nothing else is stored in the session: release its lock, so a slow
    // request (updater, big save) does not block the other requests.
    session_write_close();
    return $token;
}

/* Switches that the owner of the server sets, never a client:
   - DASHTICZ_READ_ONLY (environment variable of the web server or PHP-FPM) or
     an empty file custom/.readonly: the editors, the Settings page, the
     configuration list and the updater cannot change anything.
   - DASHTICZ_DISABLE_UPDATE or an empty file custom/.noupdate: only the
     updater (js/update.php) is switched off.
   An environment variable is "on" when it is set to anything but empty, 0,
   false, off or no. */
function dashticz_server_flag($variable, $file)
{
    $value = getenv($variable);
    if (($value === false || $value === '') && isset($_SERVER[$variable])) {
        $value = $_SERVER[$variable];
    }
    if (is_string($value) && $value !== ''
        && !in_array(strtolower($value), array('0', 'false', 'off', 'no'), true)) {
        return true;
    }
    return is_file(dirname(__DIR__, 2) . '/custom/' . $file);
}

function dashticz_require_writable()
{
    if (dashticz_server_flag('DASHTICZ_READ_ONLY', '.readonly')) {
        dashticz_json_error(403, 'Editing is disabled on this server (read-only mode).');
    }
}

function dashticz_require_update_allowed()
{
    if (dashticz_server_flag('DASHTICZ_DISABLE_UPDATE', '.noupdate')
        || dashticz_server_flag('DASHTICZ_READ_ONLY', '.readonly')) {
        dashticz_json_error(403, 'Updating from the dashboard is disabled on this server.');
    }
}

// Every request that changes something on the server comes through here.
function dashticz_require_csrf()
{
    dashticz_require_writable();
    dashticz_start_session();
    $provided = isset($_SERVER['HTTP_X_DASHTICZ_CSRF'])
        ? $_SERVER['HTTP_X_DASHTICZ_CSRF']
        : '';
    $expected = isset($_SESSION['dashticz_csrf'])
        ? $_SESSION['dashticz_csrf']
        : '';
    session_write_close();

    if (!$provided || !$expected || !hash_equals($expected, $provided)) {
        dashticz_json_error(403, 'Invalid CSRF token.');
    }
}

function dashticz_allowed_remote_hosts()
{
    $configured = getenv('DASHTICZ_ALLOWED_REMOTE_HOSTS');
    if (!$configured) {
        return array();
    }

    return array_values(array_filter(array_map(function ($host) {
        return strtolower(trim($host));
    }, explode(',', $configured))));
}

function dashticz_host_is_explicitly_allowed($host)
{
    $host = strtolower(rtrim($host, '.'));
    foreach (dashticz_allowed_remote_hosts() as $allowed) {
        $allowed = rtrim($allowed, '.');
        if ($host === $allowed) {
            return true;
        }
        if (substr($allowed, 0, 2) === '*.' && substr($host, -strlen(substr($allowed, 1))) === substr($allowed, 1)) {
            return true;
        }
    }
    return false;
}

/* IPv4-mapped (::ffff:a.b.c.d) and NAT64 (64:ff9b::a.b.c.d) addresses are
   judged by the IPv4 address they carry. */
function dashticz_normalize_ip($ip)
{
    $packed = @inet_pton((string) $ip);
    if ($packed === false || strlen($packed) !== 16) {
        return $ip;
    }
    $mapped = str_repeat("\0", 10) . "\xff\xff";
    $nat64 = "\x00\x64\xff\x9b" . str_repeat("\0", 8);
    $prefix = substr($packed, 0, 12);
    if ($prefix === $mapped || $prefix === $nat64) {
        return inet_ntop(substr($packed, 12));
    }
    return $ip;
}

function dashticz_ip_is_public($ip)
{
    $ip = dashticz_normalize_ip($ip);
    if (preg_match('/^100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\./', $ip)) {
        return false; // carrier-grade NAT, 100.64.0.0/10
    }
    return filter_var(
        $ip,
        FILTER_VALIDATE_IP,
        FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE
    ) !== false;
}

function dashticz_validate_remote_url($url, $allowPrivate = false)
{
    if (!is_string($url) || strlen($url) > 4096) {
        throw new RuntimeException('Invalid remote URL.');
    }

    $parts = parse_url($url);
    if (
        !$parts ||
        empty($parts['scheme']) ||
        empty($parts['host']) ||
        !in_array(strtolower($parts['scheme']), array('http', 'https'), true) ||
        isset($parts['user']) ||
        isset($parts['pass'])
    ) {
        throw new RuntimeException('Only public HTTP(S) URLs without credentials are allowed.');
    }

    $host = strtolower(rtrim(trim($parts['host'], '[]'), '.'));
    if (dashticz_host_is_explicitly_allowed($host)) {
        return $url;
    }

    if (filter_var($host, FILTER_VALIDATE_IP)) {
        if (!$allowPrivate && !dashticz_ip_is_public($host)) {
            throw new RuntimeException('Private and reserved addresses are blocked.');
        }
        return $url;
    }

    $records = function_exists('dns_get_record')
        ? @dns_get_record($host, DNS_A | DNS_AAAA)
        : false;
    if (!$records) {
        $ipv4 = @gethostbynamel($host);
        $records = $ipv4 ? array_map(function ($ip) {
            return array('ip' => $ip);
        }, $ipv4) : array();
    }

    if (!$records) {
        throw new RuntimeException('Remote host could not be resolved.');
    }

    foreach ($records as $record) {
        $ip = isset($record['ip']) ? $record['ip'] : (isset($record['ipv6']) ? $record['ipv6'] : null);
        if ($ip && !$allowPrivate && !dashticz_ip_is_public($ip)) {
            throw new RuntimeException('Remote host resolves to a private or reserved address.');
        }
    }

    return $url;
}

/* The LAN bridges (Lyrion, Toon, Fully Kiosk, HP iLO) connect to a host that
   the browser posts, so without a check they would be a proxy to any host,
   including services on this server itself. Only addresses on the local
   network are accepted (private ranges, e.g. 192.168.x.x, 10.x.x.x and
   fd00::/8). A host in DASHTICZ_ALLOWED_REMOTE_HOSTS, or any host when
   DASHTICZ_ALLOW_PUBLIC_BRIDGE_HOSTS is set (or custom/.allowpublichosts
   exists), is accepted as well, and that also allows the loopback address
   (a Lyrion server on this machine). The link-local range (cloud metadata
   services) and unspecified addresses are always refused. */
function dashticz_bridge_ip_allowed($ip, $allowPublic)
{
    if (!filter_var($ip, FILTER_VALIDATE_IP)) {
        return false;
    }
    $ip = dashticz_normalize_ip($ip);
    if (preg_match('/^(0\.|169\.254\.)/', $ip) || $ip === '::' || preg_match('/^fe[89ab][0-9a-f]:/i', $ip)) {
        return false;
    }
    $loopback = preg_match('/^127\./', $ip) || $ip === '::1';
    return $allowPublic || (!$loopback && !dashticz_ip_is_public($ip));
}

function dashticz_require_bridge_host($host)
{
    $host = strtolower(trim((string) $host, "[]. \t"));
    $allowPublic = dashticz_host_is_explicitly_allowed($host)
        || dashticz_server_flag('DASHTICZ_ALLOW_PUBLIC_BRIDGE_HOSTS', '.allowpublichosts');
    if (filter_var($host, FILTER_VALIDATE_IP)) {
        $ips = array($host);
    } else {
        $ips = array();
        $records = function_exists('dns_get_record') ? @dns_get_record($host, DNS_A | DNS_AAAA) : false;
        foreach (is_array($records) ? $records : array() as $record) {
            if (isset($record['ip'])) {
                $ips[] = $record['ip'];
            } elseif (isset($record['ipv6'])) {
                $ips[] = $record['ipv6'];
            }
        }
        $ipv4 = @gethostbynamel($host);
        $ips = array_merge($ips, is_array($ipv4) ? $ipv4 : array());
    }
    if (!$ips) {
        throw new RuntimeException('The host could not be resolved.');
    }
    foreach ($ips as $ip) {
        if (!dashticz_bridge_ip_allowed($ip, $allowPublic)) {
            throw new RuntimeException('Only hosts on the local network are allowed here.');
        }
    }
    return $host;
}

/* Strips a pasted scheme ("http://"/"https://"), any trailing path/query/
   fragment, and an accidentally-included ":port" from a plain server/host
   field, so a value like "http://192.168.1.6/" (scheme + trailing slash,
   as typed into the Lyrion Music Server "Server / IP" field) still resolves
   instead of being concatenated into a malformed "http://http://..." URL
   downstream. Used by both js/saveblocks.php (persisting the block) and
   vendor/dashticz/lms/index.php (the live JSON-RPC bridge), so the same
   value is accepted - and normalized identically - in both places. */
function dashticz_normalize_host_input($value)
{
    $host = trim((string) $value);
    $host = preg_replace('#^[a-z][a-z0-9+.-]*://#i', '', $host);
    $host = preg_replace('~[/?#].*$~', '', $host);
    $host = trim($host);
    // Only strip a trailing ":port" for a plain "host:port" typo - skip
    // bracketed/bare IPv6 literals (more than one colon, or a "[") where a
    // colon is part of the address itself, not a port separator.
    if (substr_count($host, ':') === 1 && strpos($host, '[') === false) {
        $host = substr($host, 0, strpos($host, ':'));
    }
    return trim($host, '.');
}

function dashticz_header_value($headers, $name)
{
    foreach ($headers as $header) {
        if (stripos($header, $name . ':') === 0) {
            return trim(substr($header, strlen($name) + 1));
        }
    }
    return null;
}

function dashticz_owner_info($path)
{
    if (!function_exists('fileowner') || !function_exists('posix_getpwuid') || !function_exists('posix_geteuid')) {
        return '';
    }
    $ownerUid = @fileowner($path);
    $ownerName = $ownerUid !== false
        ? (($pw = @posix_getpwuid($ownerUid)) ? $pw['name'] : (string) $ownerUid)
        : 'onbekend';
    $phpUid = posix_geteuid();
    $phpPw = @posix_getpwuid($phpUid);
    $phpName = $phpPw ? $phpPw['name'] : (string) $phpUid;
    return ' (eigenaar: ' . $ownerName . ', PHP-gebruiker: ' . $phpName . ')';
}

function dashticz_acquire_file_update_lock($path)
{
    $lock = @fopen($path . '.lock', 'c');
    if ($lock === false && is_file($path)) {
        // A .lock file owned by another OS user (for example created by root
        // from the CLI) cannot be opened for writing. Lock the target file
        // itself instead of failing every save.
        $lock = @fopen($path, 'r');
    }
    if ($lock === false || !@flock($lock, LOCK_EX)) {
        if (is_resource($lock)) {
            @fclose($lock);
        }
        return false;
    }
    return $lock;
}

function dashticz_release_file_update_lock($lock)
{
    if (!is_resource($lock)) {
        return;
    }
    @flock($lock, LOCK_UN);
    @fclose($lock);
}

// Temporary files left behind by a request that died between tempnam() and
// rename() (fatal error, timeout). Only old files are removed, so a write that
// is in progress is never touched.
function dashticz_remove_stale_write_files($directory)
{
    $files = @glob(rtrim($directory, '/\\') . '/.dashticz-write-*');
    if (!$files) {
        return;
    }
    foreach ($files as $file) {
        if (is_file($file) && filemtime($file) < time() - 3600) {
            @unlink($file);
        }
    }
}

function dashticz_atomic_write_file($path, $contents, $mode = 0664)
{
    $directory = dirname($path);
    // tempnam() silently falls back to the system temp directory when
    // $directory is not writable; rename() from there would then fail or turn
    // the write into a non-atomic one.
    if (!is_writable($directory)) {
        return false;
    }
    dashticz_remove_stale_write_files($directory);
    $temporary = @tempnam($directory, '.dashticz-write-');
    if ($temporary === false) {
        return false;
    }
    if (realpath(dirname($temporary)) !== realpath($directory)) {
        @unlink($temporary);
        return false;
    }

    $written = @file_put_contents($temporary, $contents, LOCK_EX);
    if ($written === false) {
        @unlink($temporary);
        return false;
    }
    @chmod($temporary, $mode);

    // rename() replaces atomically on the Unix hosts used by the official
    // images. Some Windows PHP builds refuse to replace an existing target;
    // keep the old locked write as a compatibility fallback there.
    if (!@rename($temporary, $path)) {
        $written = @file_put_contents($path, $contents, LOCK_EX);
        @unlink($temporary);
        if ($written === false) {
            return false;
        }
    }

    @chmod($path, $mode);
    return true;
}

// Directory for a PHP proxy's server-side cache: custom/cache/<name>, or a
// folder in the system temp directory when that isn't writable. Returns null
// when neither can be used. custom/cache gets an .htaccess that keeps the
// cache files away from browsers on Apache (docker/default.conf does the same
// for nginx). Cache files that earlier versions wrote to the wrong place,
// vendor/custom/cache/<name>, are removed.
/* Cache files are named after client-supplied input (URLs, locations,
   accounts), so the folder would grow without limit. Now and then (about 1
   in 50 calls) files older than 30 days are removed, and when more than 300
   files remain, the oldest ones. */
function dashticz_prune_cache_dir($dir)
{
    if (mt_rand(1, 50) !== 1) {
        return;
    }
    $files = array();
    foreach ((array) @scandir($dir) as $entry) {
        $path = $dir . '/' . $entry;
        if ($entry === '' || $entry[0] === '.' || !is_file($path)) {
            continue;
        }
        $files[$path] = (int) @filemtime($path);
    }
    asort($files);
    $excess = count($files) - 300;
    foreach ($files as $path => $mtime) {
        if ($mtime < time() - 30 * 86400 || $excess-- > 0) {
            @unlink($path);
        }
    }
}

function dashticz_cache_dir($name)
{
    $name = preg_replace('/[^a-z0-9_-]/', '', strtolower((string) $name));
    if ($name === '') {
        return null;
    }
    dashticz_remove_misplaced_cache($name);

    // This file is vendor/dashticz/security.php: two levels up is the
    // Dashticz folder.
    $root = dirname(__DIR__, 2) . '/custom/cache';
    $baseDir = $root . '/' . $name;
    if (!is_dir($baseDir)) {
        @mkdir($baseDir, 0775, true);
    }
    if (is_dir($baseDir) && is_writable($baseDir)) {
        dashticz_protect_cache_root($root);
        dashticz_prune_cache_dir($baseDir);
        return $baseDir;
    }

    $baseDir = rtrim(sys_get_temp_dir(), '/\\') . '/dashticz-' . $name . '-cache';
    if (!is_dir($baseDir)) {
        // Only the owner: another local user must not be able to put files here.
        @mkdir($baseDir, 0700, true);
    }
    if (is_dir($baseDir) && is_writable($baseDir)) {
        if (function_exists('posix_geteuid') && @fileowner($baseDir) !== posix_geteuid()) {
            return null;
        }
        dashticz_prune_cache_dir($baseDir);
        return $baseDir;
    }
    return null;
}

/* JSON cache shared by the PHP proxies: $producer() returns the data to
   cache (and throws a RuntimeException when it can't).
   - A cache file younger than $ttl seconds, with the same $tag, is returned.
   - When $producer() fails, stale data is returned instead of an error, for
     at most $maxStale seconds after it was fetched (0: no limit).
   - A failure is remembered for $failTtl seconds, with or without stale data,
     so a site that is down (or a rejected password) isn't asked again by every
     dashboard refresh: the stale data, or the error, is returned meanwhile.
   $mode is the file mode of the cache file (0600 for a file with a token).
   $file may be null (no writable cache folder): then nothing is cached. */
function dashticz_cached_json($file, $ttl, $producer, $tag = '', $failTtl = 0, $maxStale = 0, $mode = 0664)
{
    // Only one request at a time refreshes a cache file: the others wait and
    // then find the fresh data (no stampede, and a rotating refresh token is
    // used once).
    $lock = null;
    if ($file) {
        $current = is_file($file) ? json_decode((string) @file_get_contents($file), true) : null;
        if (is_array($current) && array_key_exists('data', $current) && isset($current['fetchedAt'])
            && ($current['tag'] ?? '') === $tag && time() - $current['fetchedAt'] < $ttl) {
            return $current['data'];
        }
        $lock = @fopen($file . '.lock', 'c');
        if ($lock) {
            flock($lock, LOCK_EX);
        }
    }
    try {
        return dashticz_cached_json_unlocked($file, $ttl, $producer, $tag, $failTtl, $maxStale, $mode);
    } finally {
        if ($lock) {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }
}

function dashticz_cached_json_unlocked($file, $ttl, $producer, $tag, $failTtl, $maxStale, $mode)
{
    $cached = null;
    if ($file && is_file($file)) {
        $cached = json_decode((string) @file_get_contents($file), true);
        if (!is_array($cached)) {
            $cached = null;
        }
    }
    $hasData = $cached !== null && array_key_exists('data', $cached) && isset($cached['fetchedAt']);
    // Stale data is only a fallback for the same $tag (e.g. the same day).
    $stale = $hasData
        && ($cached['tag'] ?? '') === $tag
        && ($maxStale <= 0 || time() - $cached['fetchedAt'] < $maxStale);
    if ($hasData && ($cached['tag'] ?? '') === $tag && time() - $cached['fetchedAt'] < $ttl) {
        return $cached['data'];
    }
    if ($failTtl > 0 && $cached !== null && isset($cached['failedAt'], $cached['error'])
        && time() - $cached['failedAt'] < $failTtl) {
        if ($stale) {
            return $cached['data'];
        }
        throw new RuntimeException($cached['error']);
    }
    try {
        $data = $producer();
    } catch (RuntimeException $error) {
        if ($file && $failTtl > 0) {
            $failure = $hasData ? $cached : array();
            $failure['failedAt'] = time();
            $failure['error'] = $error->getMessage();
            dashticz_atomic_write_file($file, json_encode($failure), $mode);
        }
        if ($stale) {
            return $cached['data'];
        }
        throw $error;
    }
    if ($file) {
        dashticz_atomic_write_file($file, json_encode(array('fetchedAt' => time(), 'tag' => $tag, 'data' => $data)), $mode);
    }
    return $data;
}

/* Failure bookkeeping for the bridges of an account (PostNL, DHL, DPD): the
   cache array of such a bridge gets 'failedAt' and 'error' when a refresh
   failed, so for $seconds the stale list (or the error) is returned instead of
   logging in again with every dashboard refresh. A successful refresh writes a
   new cache array without these keys. */
function dashticz_cache_failure_recent($cache, $seconds)
{
    return is_array($cache) && isset($cache['failedAt'], $cache['error'])
        && time() - (int) $cache['failedAt'] < $seconds;
}

function dashticz_cache_note_failure($file, $cache, $message)
{
    $failure = is_array($cache) ? $cache : array();
    $failure['failedAt'] = time();
    $failure['error'] = (string) $message;
    dashticz_atomic_write_file($file, json_encode($failure), 0600);
}

/* usort() is not stable before PHP 8.0: entries that compare equal keep their
   original order here. Returns the sorted list (re-indexed). */
function dashticz_stable_sort($list, $compare)
{
    $indexed = array();
    foreach (array_values($list) as $i => $entry) {
        $indexed[] = array($i, $entry);
    }
    usort($indexed, function ($a, $b) use ($compare) {
        $result = call_user_func($compare, $a[1], $b[1]);
        return $result !== 0 ? $result : $a[0] - $b[0];
    });
    return array_map(function ($pair) {
        return $pair[1];
    }, $indexed);
}

function dashticz_protect_cache_root($root)
{
    $file = $root . '/.htaccess';
    if (is_file($file)) {
        return;
    }
    @file_put_contents(
        $file,
        "# Written by Dashticz: server-side cache of the PHP proxies, never served.\n"
        . "<IfModule mod_authz_core.c>\n    Require all denied\n</IfModule>\n"
        . "<IfModule !mod_authz_core.c>\n    Order deny,allow\n    Deny from all\n</IfModule>\n",
        LOCK_EX
    );
}

function dashticz_remove_misplaced_cache($name)
{
    $oldDir = dirname(__DIR__) . '/custom/cache/' . $name;
    if (!is_dir($oldDir)) {
        return;
    }
    foreach (scandir($oldDir) ?: array() as $entry) {
        if (preg_match('/\.(json|xml|tmp)$/', $entry) && is_file($oldDir . '/' . $entry)) {
            @unlink($oldDir . '/' . $entry);
        }
    }
    // The folders go when they are empty (rmdir fails otherwise).
    @rmdir($oldDir);
    @rmdir(dirname($oldDir));
    @rmdir(dirname($oldDir, 2));
}

function dashticz_resolve_redirect_url($baseUrl, $location)
{
    $location = trim((string) $location);
    if ($location === '') {
        throw new RuntimeException('Remote redirect was rejected.');
    }

    if (parse_url($location, PHP_URL_SCHEME)) {
        return $location;
    }

    $base = parse_url($baseUrl);
    if (!$base || empty($base['scheme']) || empty($base['host'])) {
        throw new RuntimeException('Remote redirect was rejected.');
    }

    if (substr($location, 0, 2) === '//') {
        return $base['scheme'] . ':' . $location;
    }

    $origin = $base['scheme'] . '://' . $base['host'];
    if (isset($base['port'])) {
        $origin .= ':' . $base['port'];
    }

    if ($location[0] === '?') {
        return $origin . (isset($base['path']) ? $base['path'] : '/') . $location;
    }
    if ($location[0] === '#') {
        $query = isset($base['query']) ? '?' . $base['query'] : '';
        return $origin . (isset($base['path']) ? $base['path'] : '/') . $query . $location;
    }

    $relative = parse_url($location);
    if ($relative === false) {
        throw new RuntimeException('Remote redirect was rejected.');
    }
    $relativePath = isset($relative['path']) ? $relative['path'] : '';
    if (substr($relativePath, 0, 1) === '/') {
        $path = $relativePath;
    } else {
        $basePath = isset($base['path']) ? $base['path'] : '/';
        $path = rtrim(str_replace('\\', '/', dirname($basePath)), '/') . '/' . $relativePath;
    }

    $segments = array();
    foreach (explode('/', $path) as $segment) {
        if ($segment === '' || $segment === '.') {
            continue;
        }
        if ($segment === '..') {
            array_pop($segments);
            continue;
        }
        $segments[] = $segment;
    }
    $path = '/' . implode('/', $segments);
    if ($relativePath !== '' && substr($relativePath, -1) === '/') {
        $path .= '/';
    }
    if (isset($relative['query'])) {
        $path .= '?' . $relative['query'];
    }
    if (isset($relative['fragment'])) {
        $path .= '#' . $relative['fragment'];
    }

    return $origin . $path;
}

function dashticz_fetch_remote($url, $maxBytes = 5242880, $maxRedirects = 3, $allowPrivate = false)
{
    for ($redirects = 0; $redirects <= $maxRedirects; $redirects++) {
        $url = dashticz_validate_remote_url($url, $allowPrivate);
        $context = stream_context_create(array(
            'http' => array(
                'follow_location' => 0,
                'ignore_errors' => true,
                'timeout' => 10,
                'header' => "User-Agent: Dashticz/3\r\nConnection: close\r\n",
            ),
            'ssl' => array(
                'verify_peer' => true,
                'verify_peer_name' => true,
            ),
        ));

        $handle = @fopen($url, 'rb', false, $context);
        if (!$handle) {
            throw new RuntimeException('Unable to fetch remote URL.');
        }

        $metadata = stream_get_meta_data($handle);
        $headers = isset($metadata['wrapper_data']) && is_array($metadata['wrapper_data'])
            ? $metadata['wrapper_data']
            : array();
        // The stream timeout is per read: a server that sends one byte every
        // few seconds would hold the worker for a very long time. Overall
        // limit of 30 seconds.
        $body = '';
        $deadline = time() + 30;
        $timedOut = false;
        while (!feof($handle) && strlen($body) <= $maxBytes) {
            $chunk = fread($handle, 8192);
            if ($chunk === false) {
                break;
            }
            $body .= $chunk;
            if (time() > $deadline) {
                $timedOut = true;
                break;
            }
        }
        fclose($handle);

        if ($timedOut) {
            throw new RuntimeException('Unable to read remote response.');
        }
        if (strlen($body) > $maxBytes) {
            throw new RuntimeException('Remote response exceeds the size limit.');
        }

        $status = 0;
        if (isset($headers[0]) && preg_match('#^HTTP/\S+\s+(\d{3})#', $headers[0], $match)) {
            $status = (int) $match[1];
        }

        if ($status >= 300 && $status < 400) {
            $location = dashticz_header_value($headers, 'Location');
            if (!$location || $redirects === $maxRedirects) {
                throw new RuntimeException('Remote redirect was rejected.');
            }
            $url = dashticz_resolve_redirect_url($url, $location);
            continue;
        }

        if ($status >= 400) {
            throw new RuntimeException('Remote server returned HTTP ' . $status . '.');
        }

        return array(
            'body' => $body,
            'headers' => $headers,
            'contentType' => dashticz_header_value($headers, 'Content-Type'),
            'contentEncoding' => dashticz_header_value($headers, 'Content-Encoding'),
        );
    }

    throw new RuntimeException('Too many redirects.');
}

/* One HTTP request through curl, for the bridges that talk to a device or
   service the user configured themselves (Fully Kiosk, iLO, Toon, Husqvarna).
   Unlike dashticz_fetch_remote() it does no address checks: the caller is
   responsible for validating the host.
   $options: method (default GET), headers (list of "Name: value"), body,
   userpwd ("user:password", basic auth), verifyTls (default true; false for
   the self-signed certificate of a LAN device), connectTimeout (default 5)
   and timeout (default 15) in seconds, maxBytes (largest body accepted), post (true: send a POST also without
   a body), cookieFile (cookies are read from and saved to this file) and
   userAgent. headerCallback (callable($ch, $headerLine), replaces the
   collection of the response headers) and curlOptions (raw CURLOPT_* => value
   pairs, applied last, for the legacy garbage providers). A timeout of 0
   means no limit. Redirects are not followed unless curlOptions says so.
   Returns array('failed' => bool, 'errno' => int (curl error number when
   failed), 'status' => int, 'body' => string, 'contentType' => string,
   'headers' => array of response headers: lower-case name => value);
   'failed' is true when no response was received. */
function dashticz_http_request($url, $options = array())
{
    $ch = curl_init($url);
    $curlOptions = array(
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => isset($options['connectTimeout']) ? $options['connectTimeout'] : 5,
        CURLOPT_TIMEOUT => isset($options['timeout']) ? $options['timeout'] : 15,
        CURLOPT_FOLLOWLOCATION => false,
    );
    if (isset($options['method'])) {
        $curlOptions[CURLOPT_CUSTOMREQUEST] = $options['method'];
    }
    if (!empty($options['headers'])) {
        $curlOptions[CURLOPT_HTTPHEADER] = $options['headers'];
    }
    if (!empty($options['post'])) {
        $curlOptions[CURLOPT_POST] = true;
    }
    if (isset($options['body'])) {
        $curlOptions[CURLOPT_POSTFIELDS] = $options['body'];
    }
    if (isset($options['cookieFile'])) {
        $curlOptions[CURLOPT_COOKIEJAR] = $options['cookieFile'];
        $curlOptions[CURLOPT_COOKIEFILE] = $options['cookieFile'];
    }
    if (isset($options['userAgent'])) {
        $curlOptions[CURLOPT_USERAGENT] = $options['userAgent'];
    }
    $responseHeaders = array();
    $curlOptions[CURLOPT_HEADERFUNCTION] = isset($options['headerCallback']) ? $options['headerCallback'] : function ($curlHandle, $headerLine) use (&$responseHeaders) {
        $parts = explode(':', $headerLine, 2);
        if (count($parts) === 2) {
            $responseHeaders[strtolower(trim($parts[0]))] = trim($parts[1]);
        }
        return strlen($headerLine);
    };
    if (!empty($options['curlOptions'])) {
        $curlOptions = array_replace($curlOptions, $options['curlOptions']);
    }
    if (isset($options['userpwd'])) {
        $curlOptions[CURLOPT_HTTPAUTH] = CURLAUTH_BASIC;
        $curlOptions[CURLOPT_USERPWD] = $options['userpwd'];
    }
    if (isset($options['verifyTls']) && !$options['verifyTls']) {
        $curlOptions[CURLOPT_SSL_VERIFYPEER] = false;
        $curlOptions[CURLOPT_SSL_VERIFYHOST] = 0;
    }
    // maxBytes: the transfer is stopped when the body gets larger than this
    // (the request then counts as failed), so a huge answer cannot fill the
    // memory of PHP.
    $collected = null;
    if (!empty($options['maxBytes'])) {
        $collected = '';
        $limit = (int) $options['maxBytes'];
        $curlOptions[CURLOPT_WRITEFUNCTION] = function ($curlHandle, $chunk) use (&$collected, $limit) {
            if (strlen($collected) + strlen($chunk) > $limit) {
                return 0;
            }
            $collected .= $chunk;
            return strlen($chunk);
        };
    }
    curl_setopt_array($ch, $curlOptions);
    $body = curl_exec($ch);
    if ($collected !== null && $body !== false) {
        $body = $collected;
    }
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $contentType = (string) curl_getinfo($ch, CURLINFO_CONTENT_TYPE);
    $failed = ($body === false);
    $errno = $failed ? curl_errno($ch) : 0;
    curl_close($ch);

    return array(
        'failed' => $failed,
        'errno' => $errno,
        'status' => $status,
        'body' => $failed ? '' : (string) $body,
        'contentType' => $contentType,
        'headers' => $responseHeaders,
    );
}
