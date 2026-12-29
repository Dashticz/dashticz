const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'css/garbageconfig.css'), 'utf8');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('Garbage Kliko settings are forced below the text styling section', () => {
  assert.match(css, /\.garbage-text-style-section/);
  assert.match(css, /\.garbage-kliko-scale-fields/);
  assert.match(css, /grid-column:\s*1\s*\/\s*-1/);
  assert.match(css, /flex:\s*0 0 100%/);
  assert.match(css, /width:\s*100%/);
  assert.match(index, /'css\/garbageconfig\.css\?t=' \+ bust/);
});

test('Garbage layout 2 setting is saved and rendered as a card', () => {
  const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
  assert.match(read('js/savewidgets.php'), /'garbage_layout'\s*=>\s*'number'/);
  assert.match(
    read('js/savewidgets.php'),
    /'garbage_switchtime'\s*=>\s*'string'/
  );
  const editor = read('js/widgeteditor.js');
  assert.match(editor, /garbage_layout: _s\('garbage_layout', '1'\)/);
  // The tile options are saved with the tile, not as a global setting.
  assert.match(editor, /glayout: 'garbage_layout'/);
  assert.match(editor, /_hydrateGarbageTile\(definition\)/);
  assert.doesNotMatch(
    editor,
    /'garbage_use_cors_prefix',\n\s*'garbage_layout'/
  );
  assert.match(read('js/savewidgets.php'), /\$widget\['garbageTile'\]/);
  for (const file of ['js/layouteditor.js', 'js/deviceeditor.js']) {
    assert.match(read(file), /'maxdays',\s*'glayout',\s*'switchtime'/);
  }
  const garbage = read('js/components/garbage.js');
  assert.match(
    garbage,
    /glayout: parseInt\(settings\['garbage_layout'\], 10\)/
  );
  assert.match(garbage, /daysahead: parseInt\(settings\['garbage_daysahead'\]/);
  assert.match(garbage, /function truckBackground\(me\)/);
  assert.match(read('js/savewidgets.php'), /'garbage_bgspeed'\s*=>\s*'number'/);
  assert.match(garbage, /function klikoUri\(rgb, type\)/);
  assert.match(garbage, /function fillsTile\(me\)/);
  assert.match(read('tpl/garbage_3.tpl'), /trashcal-day/);
  assert.match(garbage, /function renderCard\(me\)/);
  assert.match(css + read('css/creative.css'), /\.trashcard-kliko/);
});

test('Garbage layout 2 scenes draw the bins in the color of the waste', () => {
  const vm = require('node:vm');
  const DT_function = {
    clampNumber: (value, fallback, min, max) =>
      Math.min(max, Math.max(min, Number(value) || fallback)),
  };
  const context = vm.createContext({
    Dashticz: { register() {} },
    DT_function,
    settings: {},
    language: {},
    console,
  });
  for (const file of ['js/scene.js', 'js/components/garbage.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context);
  }
  const garbage = vm.runInContext('DT_garbage', context);
  const bins = [
    { rgb: [1, 2, 3], type: 'gft' },
    { rgb: [4, 5, 6], type: 'papier' },
  ];
  for (const name of ['street', 'lift', 'line']) {
    for (const state of ['tomorrow', 'today', 'emptied']) {
      const html = garbage.sceneHtml(
        name,
        state,
        bins,
        { scene_transparency: 60, truck_transparency: 25, bgspeed: 50 },
        'x'
      );
      assert.doesNotMatch(html, /undefined|NaN/);
      assert.match(html, /--scene-speed:2"/);
      assert.match(html, /surroundings" style="opacity:0\.4"/);
      assert.match(html, /;opacity:0\.75"/);
      // The truck is only there on the day of the collection.
      assert.equal(html.includes('dt-scene-wheel'), state === 'today');
      assert.equal(
        html.includes('trash-lift'),
        name === 'lift' && state === 'today'
      );
      // By day the street is light and the stars and the lamps are gone.
      const day = garbage.sceneHtml(name, state, bins, {}, 'x', true);
      assert.doesNotMatch(day, /undefined|NaN|dt-scene-stars|dt-scene-beam/);
      assert.equal(html.includes('dt-scene-stars'), name !== 'line');
      assert.equal(day.includes('#6fa3c4'), name !== 'line');
      assert.match(day, /trash-scene-day/);
      assert.doesNotMatch(html, /trash-scene-day/);
    }
  }
});
