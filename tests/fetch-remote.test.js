const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { spawn, spawnSync } = require('node:child_process');
const { freePort, waitForPort } = require('./helpers/ports');

const root = path.resolve(__dirname, '..');

test('dashticz_fetch_remote returns the whole body and enforces the size limit', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dashticz-fetch-'));
  const body = 'abcdefghij'.repeat(30000);
  fs.writeFileSync(path.join(dir, 'big.txt'), body);
  const port = await freePort();
  const server = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', dir], {
    stdio: 'ignore',
  });
  try {
    await waitForPort(port);
    const securityPhp = path.join(root, 'vendor/dashticz/security.php');
    const url = `http://127.0.0.1:${port}/big.txt`;
    const script = `require '${securityPhp}';
$r = dashticz_fetch_remote('${url}', 1000000, 3, true);
echo md5($r['body']);
try { dashticz_fetch_remote('${url}', 1000, 3, true); } catch (RuntimeException $e) { echo '|' . $e->getMessage(); }`;
    const result = spawnSync('php', ['-r', script], { encoding: 'utf8' });
    const [hash, message] = result.stdout.split('|');
    assert.equal(
      hash,
      require('node:crypto').createHash('md5').update(body).digest('hex')
    );
    assert.equal(message, 'Remote response exceeds the size limit.');
  } finally {
    server.kill();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('dashticz_fetch_remote has an overall time limit', () => {
  const source = fs.readFileSync(
    path.join(root, 'vendor/dashticz/security.php'),
    'utf8'
  );
  assert.match(source, /\$deadline = time\(\) \+ 30;/);
});
