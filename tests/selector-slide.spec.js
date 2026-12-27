// @ts-check
/* global Domoticz */
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

// The compact Selector Switch with two to four levels as a switch with a
// sliding knob (js/blocks.js selectorKnob(), themes/modern-dark) and as pictures
// of a roller shutter (shutterPicture()).

const baseUrl = process.env.DASHTICZ_TEST_URL || 'http://build:8082';
const root = path.join(__dirname, '..');

const SECTION = `
config['theme'] = 'modern-dark';
// [grid-layout-editor-start]
blocks['shutter'] = {idx: 9001, width: 3, hide_data: false, last_update: false, image: 'custom/blinds.png', compactSelector: true, compactLayout: 2};
blocks['scene'] = {idx: 9002, width: 3, last_update: false, compactSelector: true, compactLayout: 2};
blocks['bar'] = {idx: 9001, width: 3, last_update: false, icon: 'fas fa-question', compactSelector: true, compactLayout: 3};
blocks['roll'] = {idx: 9001, width: 3, last_update: false, icon: '', compactSelector: true, compactLayout: 4};
blocks['device_9001'] = {idx: 9001, width: 3, last_update: false, image: 'custom/blinds.png', compactSelector: true, compactLayout: 1};
if (typeof screens === 'undefined') var screens = {}
screens[1] = {layout: 'grid', gridColumns: 12, rowHeight: 10, gap: 5, mobileLayout: 'stack', blocks: [
  {key: 'shutter', grid: {x: 1, y: 1, w: 4, h: 9}},
  {key: 'scene', grid: {x: 5, y: 1, w: 4, h: 9}},
  {key: 'device_9001', grid: {x: 9, y: 1, w: 4, h: 9}},
  {key: 'bar', grid: {x: 1, y: 10, w: 4, h: 9}},
  {key: 'roll', grid: {x: 5, y: 10, w: 4, h: 9}},
]};
// [grid-layout-editor-end]
`;

let cfgName = '';
let cfgPath = '';

test.beforeEach(async ({ request }, testInfo) => {
  cfgName = `CONFIGSEL${process.pid}${testInfo.workerIndex}${Date.now()}.js`;
  cfgPath = path.join(root, 'custom', cfgName);
  fs.writeFileSync(
    cfgPath,
    fs.readFileSync(path.join(root, 'tests', 'CONFIG.pw.js'), 'utf8') +
      SECTION +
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
});

test.afterEach(async ({ page }) => {
  await page.goto('about:blank').catch(() => {});
  for (const file of [cfgPath, cfgPath + '.lock'])
    fs.rmSync(file, { force: true });
});

const setDevice = (page, idx, Name, names, Level) =>
  page.evaluate(
    ([idx, Name, names, Level]) =>
      Domoticz.setDevice(idx, {
        idx: String(idx),
        Name,
        Type: 'Light/Switch',
        SubType: 'Selector Switch',
        SwitchType: 'Selector',
        Status: 'Set Level',
        Data: 'Set Level',
        LastUpdate: '2026-01-01 10:00:00',
        Level,
        LevelInt: Level,
        LevelNames: Domoticz.info.levelNamesEncoded ? btoa(names) : names,
        LevelActions: '',
        LevelOffHidden: false,
        SelectorStyle: 0,
        Image: 'Light',
        HardwareName: 'test',
      }),
    [idx, Name, names, Level]
  );

test('the knob slides to the level that is tapped', async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: baseUrl,
    hasTouch: true,
    viewport: { width: 1000, height: 600 },
  });
  const page = await context.newPage();
  try {
    await page.goto(`/?cfg=${cfgName}`);
    await expect(page.locator('body')).not.toHaveClass(/loading/);
    await page.waitForFunction(() => typeof Domoticz !== 'undefined');
    await setDevice(page, 9001, 'Bay 1', 'Open|Half|Dicht', 0);
    await setDevice(page, 9002, 'Scene', 'A|B|C|D|E', 10);

    const tile = page.locator('.mh.dt-sc-l2');
    await expect(tile).toHaveCount(1); // five levels stay separate buttons
    const buttons = tile.locator('.btn');
    await expect(buttons).toHaveCount(3);
    const center = async (locator) => {
      const box = await locator.boundingBox();
      return box ? box.x + box.width / 2 : -1;
    };
    const knobAt = (index) =>
      expect
        .poll(async () =>
          Math.abs(
            (await center(tile.locator('.dt-sc-knob'))) -
              (await center(buttons.nth(index)))
          )
        )
        .toBeLessThan(3);
    await knobAt(0);

    // Big enough to tap, inside the tile and clear of the title.
    const box = await tile.boundingBox();
    const track = await tile.locator('.dt-sc-track').boundingBox();
    const title = await tile.locator('.title').boundingBox();
    expect(track.height).toBeGreaterThanOrEqual(40);
    expect(track.width).toBeGreaterThan(box.width - 40);
    expect(track.y).toBeGreaterThanOrEqual(title.y + title.height);
    expect(track.y + track.height).toBeLessThan(box.y + box.height);

    await buttons.nth(2).tap();
    await expect(tile.locator('.dt-sc-knob')).toHaveClass(/dt-sc-move/);
    // Domoticz confirms: the tile is rendered again, the knob stays there.
    await setDevice(page, 9001, 'Bay 1', 'Open|Half|Dicht', 20);
    await knobAt(2);
    await expect(buttons.nth(2)).toHaveClass(/active/);

    // The same device as pictures: no cloth, half and closed.
    const pictures = page.locator('.mh.dt-sc-l1');
    await expect(pictures).toHaveCount(1);
    const cloth = [];
    for (const button of await pictures.locator('.btn').all()) {
      cloth.push(
        await button
          .locator('.dt-shutter-cloth')
          .evaluateAll((all) => all.map((one) => one.getAttribute('height')))
      );
      const size = await button.boundingBox();
      expect(size.height).toBeGreaterThanOrEqual(60);
      expect(size.width).toBeGreaterThanOrEqual(60);
    }
    expect(cloth).toEqual([[], ['27'], ['54']]);
    await expect(pictures.locator('.btn.active')).toHaveText('Dicht');
    // Layout 3 and 4 show the state at once, and the shutter comes down.
    const bar = page.locator('.mh.dt-sc-l3');
    const roll = page.locator('.mh.dt-sc-l4');
    await expect(bar.locator('.state-pill')).toHaveText('Dicht');
    await expect(bar.locator('.state-pill')).toHaveClass(/off/);
    const pill = await bar.locator('.state-pill').boundingBox();
    const barBox = await bar.locator('.dt-sc-track').boundingBox();
    expect(pill.y + pill.height).toBeLessThan(barBox.y);
    // No icon chosen: a picture of the shutter that follows the position.
    const iconCloth = bar.locator('.col-icon .dt-shutter-cloth');
    await expect(iconCloth).toHaveAttribute('height', '54');
    await expect(bar.locator('.fa-question')).toHaveCount(0);
    await expect(tile.locator('.col-icon img')).toHaveCount(1); // own image
    await bar.locator('.btn').nth(1).tap();
    await expect(iconCloth).toHaveAttribute('height', '27');
    await expect(bar.locator('.state-pill')).toHaveText('Half');
    await expect(bar.locator('.state-pill')).toHaveClass(/mixed/);
    await expect(roll.locator('.dt-sc-state')).toHaveText('Dicht');
    const covered = () =>
      roll.evaluate((tile) => {
        const slats = tile.querySelector('.dt-sc-roll > span');
        const box = tile.getBoundingClientRect();
        return slats
          ? Math.round(
              ((slats.getBoundingClientRect().bottom - box.top) / box.height) *
                10
            )
          : 0;
      });
    await expect.poll(covered).toBe(10);
    await roll.locator('.btn').nth(0).tap();
    await expect(roll.locator('.dt-sc-state')).toHaveText('Open');
    await expect.poll(covered).toBe(1);

    await pictures.locator('.btn').nth(1).tap();
    await expect(pictures.locator('.btn.active')).toHaveText('Half');

    // A level that is none of the buttons has no knob.
    await setDevice(page, 9001, 'Bay 1', 'Open|Half|Dicht', 55);
    await expect(tile.locator('.dt-sc-knob')).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test('the layout is saved from Device Config', async ({ page }) => {
  test.setTimeout(60000);
  page.on('dialog', (dialog) => dialog.accept().catch(() => {}));
  await page.goto(`${baseUrl}/?cfg=${cfgName}`);
  await page
    .locator('#loaderHolder')
    .waitFor({ state: 'hidden', timeout: 30000 });
  await setDevice(page, 9001, 'Bay 1', 'Open|Half|Dicht', 0);
  const tile = page.locator('.screen1 [data-grid-block="device_9001"]');
  await expect(tile.locator('.dt-shutter')).toHaveCount(3);

  await page.locator('.screen1 .layouteditoricon').click();
  await expect(page.locator('body')).toHaveClass(/dle-active/);
  await tile.locator('.dle-config-button').first().click();
  const layout = page.locator('#de-config-compact-layout');
  const iconOption = page.locator('.de-config-option[data-option="icon"]');
  const icons = page.locator('.de-compact-icons');
  await expect(layout).toHaveValue('1');
  await expect(icons).toBeHidden(); // the pictures replace the icons
  await page.locator('#de-config-compact-selector').uncheck();
  await expect(layout).toBeHidden();
  await page.locator('#de-config-compact-selector').check();
  await layout.selectOption('2');
  await expect(icons).toBeVisible();
  await expect(iconOption).toHaveClass(/active/);
  await layout.selectOption('1');
  await expect(iconOption).not.toHaveClass(/active/); // off by default
  const saved = page.waitForResponse(/\/js\/saveblocks\.php/);
  await page.locator('#de-config-ok').click();
  expect((await saved).status()).toBe(200);
  expect(fs.readFileSync(cfgPath, 'utf8')).toMatch(
    /blocks\['device_9001'\] = \{[^\n]*compactSelector:true[^\n]*compactLayout:1/
  );
});
