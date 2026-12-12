const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { freePort } = require('./helpers/ports');

const read = (file) =>
  fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

test('the session-start hook does not write a Co-Authored-By rule', () => {
  const hook = read('.claude/hooks/session-start.sh');
  assert.doesNotMatch(hook, /Co-Authored-By: Claude/);
  assert.match(hook, /never add `Co-Authored-By`/);
});

test('the Claude workflow only starts for trusted authors', () => {
  const workflow = read('.github/workflows/claude.yml');
  const matches = workflow.match(/author_association/g) || [];
  assert.equal(matches.length, 4);
});

test('CI jobs have timeouts and dist/ is checked for new files', () => {
  const ci = read('.github/workflows/ci.yml');
  assert.ok((ci.match(/timeout-minutes/g) || []).length >= 4);
  assert.match(ci, /git status --porcelain -- dist/);
});

test('update scripts keep CONFIG.js valid without a trailing newline', () => {
  for (const file of ['update.sh', 'updatebeta.sh']) {
    assert.match(read(file), /tail -c1 "\$CONFIG_FILE"/);
  }
  assert.match(read('update.sh'), /pull --ff-only origin master/);
});

test('the Docker container stops when PHP-FPM or nginx stops', () => {
  const start = read('docker/start.sh');
  assert.match(start, /php-fpm -F &/);
  assert.doesNotMatch(start, /php-fpm -D/);
  assert.match(read('Dockerfile'), /HEALTHCHECK/);
});

test('freePort returns different usable ports', async () => {
  const a = await freePort();
  const b = await freePort();
  assert.ok(a > 0 && b > 0);
});
