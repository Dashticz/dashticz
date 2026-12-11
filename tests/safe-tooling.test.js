const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = (file) =>
  fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

test('nginx sends nosniff on every kind of static answer', () => {
  const conf = read('docker/default.conf');
  assert.equal(
    (conf.match(/X-Content-Type-Options "nosniff" always/g) || []).length,
    4
  );
});

test('the garbage bridge honours its debug parameter in getCalendar', () => {
  assert.match(
    read('vendor/dashticz/garbage/index.php'),
    /global \$cookies, \$debug;/
  );
});

test('the calendar bridge has its own time limit', () => {
  assert.match(read('vendor/dashticz/ical/index.php'), /set_time_limit\(60\)/);
});

test('PHP static analysis runs in CI without failing the build', () => {
  const ci = read('.github/workflows/ci.yml');
  assert.match(ci, /phpstan analyse[^\n]*\n\s+continue-on-error: true/);
});
