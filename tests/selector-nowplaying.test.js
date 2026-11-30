const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const blocksJs = fs.readFileSync(
  path.resolve(__dirname, '../js/blocks.js'),
  'utf8'
);
const helpers = blocksJs.slice(
  blocksJs.indexOf('function getNowPlayingLines('),
  blocksJs.indexOf('function getSelectorSwitch(block)')
);

const favorites = [
  'Select',
  'NPO Radio 2 92.9 (Pop)',
  "Radio 10 103.8 (90's)",
  'Radio Veronica 88.6 (Muzi',
  'NPO Radio 5 (Classic Hits',
].map((name, value) => ({ name, value }));

function select(text, level) {
  const context = {
    Domoticz: { getAllDevices: () => ({ Data: text }) },
    getNowPlayingIdx: (block) => block.nowPlayingIdx,
    selectorPlaceholderOption: () => '',
  };
  vm.runInNewContext(helpers, context);
  // Round trip: objects of another vm context are not deepStrictEqual.
  return JSON.parse(
    JSON.stringify(
      context.getNowPlayingSelection(
        { nowPlayingIdx: 1483, device: { Level: level } },
        favorites.slice(1)
      )
    )
  );
}

const station = (name) =>
  "&#128251; <b><span style='color:#969696;'>" +
  name +
  '</span></b><br>&#127908; Artist';

test('selects the level of the station that is playing', () => {
  assert.deepEqual(select(station('Radio Veronica'), 0), { value: 30 });
  assert.deepEqual(select(station('Radio Veronica'), 10), { value: 30 });
  assert.deepEqual(select(station('Radio 10'), 0), { value: 20 });
  assert.deepEqual(select(station('Radio Veronica 88.6 (Muziek)'), 0), {
    value: 30,
  });
});

test('names a station that is not in the list instead of an old level', () => {
  assert.deepEqual(select(station('Radio 1'), 20), { label: 'Radio 1' });
  assert.deepEqual(select(station('Q &amp; A FM'), 0), { label: 'Q & A FM' });
});

test('does not guess between two matching levels', () => {
  assert.deepEqual(select(station('NPO Radio'), 0), { label: 'NPO Radio' });
  assert.deepEqual(select(station('NPO Radio'), 40), { value: 40 });
});

test('keeps the device level without a station', () => {
  assert.deepEqual(select('', 30), { value: 30 });
  assert.deepEqual(select('&#127908; Some Artist', 20), { value: 20 });
  assert.deepEqual(select('&#128276; LMS update available', 0), { value: 0 });
});

function dropdown(block, text) {
  const context = {
    Domoticz: { getAllDevices: () => ({ Data: text }) },
    getNowPlayingIdx: (block) => block.nowPlayingIdx,
    selectorPlaceholderOption: () => '',
  };
  vm.runInNewContext(helpers, context);
  return context.getDropdownSelection(block, favorites);
}

test('adds no extra entry to a selector without nowPlayingIdx', () => {
  const block = { device: { Level: 0, LevelOffHidden: true } };
  assert.equal(dropdown(block, station('Radio 10')).extraOption, '');
});

test('adds a disabled entry only while no level is selected', () => {
  const block = {
    nowPlayingIdx: 1483,
    device: { Level: 0, LevelOffHidden: true },
  };
  assert.equal(dropdown(block, station('Radio 10')).extraOption, '');
  assert.equal(
    dropdown(block, station('A &lt;b&gt; FM')).extraOption,
    '<option value="" selected disabled>A &lt;b&gt; FM</option>'
  );
  assert.equal(
    dropdown(block, '').extraOption,
    '<option value="" selected disabled>-</option>'
  );
});
