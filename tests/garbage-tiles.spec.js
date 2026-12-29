// @ts-check
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

// The Garbage options in Widget Config belong to one tile: a second screen
// with its own Garbage tile, also one that still shares the block of the first
// screen, keeps its options. Uses the real save chain (js/savewidgets.php).

const baseUrl = process.env.DASHTICZ_TEST_URL || 'http://build:8082';
const root = path.join(__dirname, '..');

function screens(second) {
  const block = (key) =>
    `blocks['${key}'] = {width: 5, type: 'garbage', title: 'Bins', maxitems: 3, maxdays: 32};\n`;
  const screen = (nr, key) => `
// [grid-layout-editor-${nr > 1 ? 's' + nr + '-' : ''}start]
if (typeof blocks === 'undefined') var blocks = {}
${nr === 1 || key !== 'widget_garbage' ? block(key) : ''}if (typeof screens === 'undefined') var screens = {}
if (typeof screens[${nr}] === 'undefined') screens[${nr}] = {};
screens[${nr}]['layout'] = 'grid';
screens[${nr}]['gridColumns'] = 24;
screens[${nr}]['rowHeight'] = 20;
screens[${nr}]['gap'] = 5;
screens[${nr}]['mobileLayout'] = 'stack';
screens[${nr}]['blocks'] = [{key:'${key}', grid:{x:1, y:1, w:10, h:6}}];
// [grid-layout-editor-${nr > 1 ? 's' + nr + '-' : ''}end]
`;
  return screen(1, 'widget_garbage') + screen(2, second);
}

const GLOBALS = `
config['garbage_company'] = 'ical';
config['garbage_icalurl'] = 'https://example.org/bins.ics';
config['garbage_layout'] = 1;
`;

/** @type {string[]} */
let files = [];

test.afterEach(async ({ page }) => {
  await page.goto('about:blank').catch(() => {});
  files.forEach((file) => {
    fs.rmSync(file, { force: true });
    fs.rmSync(file + '.lock', { force: true });
  });
  files = [];
});

for (const [name, second, saveLayout] of [
  ['its own block', 'screen2_widget_garbage', false],
  ['its own block and a saved layout', 'screen2_widget_garbage', true],
  ['the block of the first screen', 'widget_garbage', false],
  ['the block of the first screen and a saved layout', 'widget_garbage', true],
]) {
  test(`a tile with ${name} keeps its own Garbage options`, async ({
    page,
    request,
  }, testInfo) => {
    test.setTimeout(90000);
    const cfgName = `CONFIGBIN${process.pid}${testInfo.workerIndex}${Date.now()}.js`;
    const cfgPath = path.join(root, 'custom', cfgName);
    files.push(cfgPath);
    fs.writeFileSync(
      cfgPath,
      fs.readFileSync(path.join(root, 'tests', 'CONFIG.pw.js'), 'utf8') +
        GLOBALS +
        screens(second) +
        `// ${cfgName}\n`
    );
    const served = await request
      .get(`${baseUrl}/custom/${cfgName}`)
      .then((response) => response.text())
      .catch(() => '');
    test.skip(
      !served.includes(`// ${cfgName}`),
      'dashboard is not served from this checkout'
    );

    const day = (days) => {
      const date = new Date();
      date.setDate(date.getDate() + days);
      const pad = (value) => String(value).padStart(2, '0');
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    };
    await page.route('**/ical/index.php*', (route) =>
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          1: { date: day(2), title: 'GFT' },
          2: { date: day(3), title: 'Papier' },
          3: { date: day(9), title: 'Restafval' },
        }),
      })
    );
    page.on('dialog', (dialog) => dialog.accept().catch(() => {}));

    const tile = (nr) => page.locator(`.screen${nr} .trash`);
    const open = async () => {
      await page.goto(`${baseUrl}/?cfg=${cfgName}`);
      await page
        .locator('#loaderHolder')
        .waitFor({ state: 'hidden', timeout: 30000 });
    };

    await open();
    await expect(tile(1).locator('.trashcol')).toHaveCount(3);
    await expect(tile(2).locator('.trashcol')).toHaveCount(3);

    // Choose layout 3 for the tile of the second screen only.
    await page.evaluate(() => window['toSlide'](1));
    await page.locator('.screen2 .layouteditoricon').click();
    await expect(page.locator('body')).toHaveClass(/dle-active/);
    await page.locator('.screen2 .dle-config-button').first().click();
    const layout = page.locator('[data-cfg-key="garbage_layout"]');
    await expect(layout).toHaveValue('1');
    await layout.selectOption('3');
    await page.locator('#we-cfg-ok-btn').click();
    await expect(page.locator('#we-config-popup')).toHaveCount(0);
    if (saveLayout) {
      // Saving the layout afterwards keeps the chosen options too.
      const saved = page.waitForResponse(/\/js\/savegridlayout\.php/);
      await page.locator('.dle-save').click();
      expect((await saved).status()).toBe(200);
      await page.waitForTimeout(1500);
    }

    await open();
    await expect(tile(1).locator('.trashcol')).toHaveCount(3);
    await expect(tile(2).locator('.trashcal-row')).toHaveCount(3);
    // No row color chosen: readable text, not the black of an empty picker.
    await expect(tile(2).locator('.trashdate').first()).toHaveCSS(
      'color',
      'rgb(255, 255, 255)'
    );
    if (process.env.GARBAGE_SHOT) {
      await page.evaluate(() => window['toSlide'](1));
      await tile(2).screenshot({ path: process.env.GARBAGE_SHOT });
    }
  });
}

test('the scene of layout 2 and its transparency are kept', async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(90000);
  const cfgName = `CONFIGBIN${process.pid}${testInfo.workerIndex}${Date.now()}.js`;
  const cfgPath = path.join(root, 'custom', cfgName);
  files.push(cfgPath);
  fs.writeFileSync(
    cfgPath,
    fs.readFileSync(path.join(root, 'tests', 'CONFIG.pw.js'), 'utf8') +
      GLOBALS +
      // The switch of a tile from before the choice of a scene.
      screens('screen2_widget_garbage').replace(
        "title: 'Bins',",
        "title: 'Bins', glayout: 2, background: 1, daysahead: 7, switchtime: '00:00',"
      ) +
      `// ${cfgName}\n`
  );
  const served = await request
    .get(`${baseUrl}/custom/${cfgName}`)
    .then((response) => response.text())
    .catch(() => '');
  test.skip(
    !served.includes(`// ${cfgName}`),
    'dashboard is not served from this checkout'
  );
  const date = new Date();
  date.setDate(date.getDate() + 3);
  const pad = (value) => String(value).padStart(2, '0');
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  await page.route('**/ical/index.php*', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        1: { date: day, title: 'GFT' },
        2: { date: day, title: 'Papier' },
      }),
    })
  );
  page.on('dialog', (dialog) => dialog.accept().catch(() => {}));
  const open = async () => {
    await page.goto(`${baseUrl}/?cfg=${cfgName}`);
    await page
      .locator('#loaderHolder')
      .waitFor({ state: 'hidden', timeout: 30000 });
  };
  const tile = page.locator('.screen1 .trash');
  const scene = tile.locator('> .trash-scene');

  await open();
  await expect(tile.locator('.trashcard-kliko')).toHaveCount(2);
  await expect(scene).toHaveCount(0);

  await page.locator('.screen1 .layouteditoricon').click();
  await expect(page.locator('body')).toHaveClass(/dle-active/);
  await page.locator('.screen1 .dle-config-button').first().click();
  const field = (key) => page.locator(`[data-cfg-key="garbage_${key}"]`);
  await expect(field('scene')).toHaveValue('truck');
  await expect(field('scene_transparency')).toBeHidden();
  await field('layout').selectOption('1');
  await expect(field('scene')).toBeHidden();
  await field('layout').selectOption('2');
  await field('scene').selectOption('street');
  await field('scene_transparency').fill('40');
  await field('truck_transparency').fill('20');
  if (process.env.GARBAGE_SHOT) {
    await field('scene').scrollIntoViewIfNeeded();
    await page.screenshot({ path: process.env.GARBAGE_SHOT + '-config.png' });
  }
  await page.locator('#we-cfg-ok-btn').click();
  await expect(page.locator('#we-config-popup')).toHaveCount(0);

  await open();
  await expect(scene).toHaveClass(/trash-scene-street/);
  await expect(scene.locator('.dt-scene-surroundings')).toHaveCSS(
    'opacity',
    '0.6'
  );
  await expect(scene.locator('.dt-scene-subject')).toHaveCSS('opacity', '0.8');
  // The scene brings its own bins.
  await expect(tile.locator('.trashcard-kliko')).toHaveCount(0);
});

test('the street of layout 2 is light from sunrise to sunset', async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(90000);
  const cfgName = `CONFIGBIN${process.pid}${testInfo.workerIndex}${Date.now()}.js`;
  const cfgPath = path.join(root, 'custom', cfgName);
  files.push(cfgPath);
  fs.writeFileSync(
    cfgPath,
    fs.readFileSync(path.join(root, 'tests', 'CONFIG.pw.js'), 'utf8') +
      GLOBALS +
      screens('screen2_widget_garbage').replace(
        "title: 'Bins',",
        "title: 'Bins', glayout: 2, scene: 'street', daysahead: 7, switchtime: '00:00',"
      ) +
      `// ${cfgName}\n`
  );
  const served = await request
    .get(`${baseUrl}/custom/${cfgName}`)
    .then((response) => response.text())
    .catch(() => '');
  test.skip(
    !served.includes(`// ${cfgName}`),
    'dashboard is not served from this checkout'
  );
  await page.route('**/ical/index.php*', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ 1: { date: '2025-04-12', title: 'Papier' } }),
    })
  );
  const stars = page.locator('.screen1 .trash > .trash-scene .dt-scene-stars');
  const house = page
    .locator('.screen1 .trash > .trash-scene [fill="#6fa3c4"]')
    .first();

  // The devices of the test config have the sun up from 06:54 to 20:20.
  for (const [time, before, after] of [
    ['06:53:00', 'night', 'day'],
    ['20:19:00', 'day', 'night'],
  ]) {
    await page.clock.install({ time: new Date(`2025-04-09T${time}`) });
    await page.goto(`${baseUrl}/?cfg=${cfgName}`);
    await page
      .locator('#loaderHolder')
      .waitFor({ state: 'hidden', timeout: 30000 });
    for (const part of [before, after]) {
      await expect(stars).toHaveCount(part === 'night' ? 1 : 0);
      await expect(house).toHaveCount(part === 'day' ? 1 : 0);
      if (part === before) await page.clock.runFor(62000);
    }
  }
});
