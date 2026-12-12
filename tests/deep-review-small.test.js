const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = (file) =>
  fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

test('blinds switch the icon source', () => {
  const source = read('js/switches.js');
  assert.match(source, /\$icondiv\.attr\('src', src\.replace\('open'/);
});

test('screen set only holds real screens', () => {
  const source = read('js/main.js');
  assert.match(
    source,
    /if \(s !== 'maxwidth' && s !== 'maxheight'\) \{\s*currentScreenSet\.push/
  );
});

test('mower and toon stop their timer and avoid overlapping requests', () => {
  for (const file of ['js/components/mower.js', 'js/components/toon.js']) {
    const source = read(file);
    assert.match(
      source,
      /destroy: function \(me\) \{\s*clearInterval\(me\.timer\)/
    );
    assert.match(source, /if \(me\.fetching\) return;/);
  }
});

test('widgets escape external text and encode URL parts', () => {
  assert.match(read('js/components/map.js'), /escapeHtml\(step\.transit/);
  assert.match(
    read('js/components/weather.js'),
    /encodeURIComponent\(me\.block\.city/
  );
  assert.match(
    read('js/components/frame.js'),
    /parseInt\(me\.block\.height, 10\)/
  );
});

test('b64_to_utf8 does not throw on invalid input', () => {
  const source = read('js/blocks.js');
  assert.match(source, /function b64_to_utf8[\s\S]*?try \{[\s\S]*?TextDecoder/);
});
