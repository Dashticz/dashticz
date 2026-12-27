// @ts-check
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

// The delivery background of the Parcel Tracker: chosen in Widget Config,
// saved through the real js/savewidgets.php and drawn behind the list.

const baseUrl = process.env.DASHTICZ_TEST_URL || 'http://build:8082';
const root = path.join(__dirname, '..');

const SCREEN = `
config['postnl_username'] = 'someone@example.org';
config['postnl_password'] = 'x';
config['postnl_fontsize'] = 16;
config['postnl_iconstyle'] = 'emoji';
config['postnl_showdelivered'] = 0;
// [grid-layout-editor-start]
if (typeof blocks === 'undefined') var blocks = {}
blocks['widget_postnl'] = {width: 6, type: 'postnl', title: 'PostNL', hide_title: true, icon: '', last_update: false, no_background: true};
if (typeof screens === 'undefined') var screens = {}
if (typeof screens[1] === 'undefined') screens[1] = {};
screens[1]['layout'] = 'grid';
screens[1]['gridColumns'] = 24;
screens[1]['rowHeight'] = 10;
screens[1]['gap'] = 5;
screens[1]['mobileLayout'] = 'stack';
screens[1]['blocks'] = [{key:'widget_postnl', grid:{x:8, y:6, w:10, h:7}}];
// [grid-layout-editor-end]
`;

let file = '';

test.afterEach(async ({ page }) => {
  await page.goto('about:blank').catch(() => {});
  if (!file) return;
  fs.rmSync(file, { force: true });
  fs.rmSync(file + '.lock', { force: true });
  file = '';
});

test('the Parcel Tracker background is saved and follows the package', async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(90000);
  const cfgName = `CONFIGPARCEL${process.pid}${testInfo.workerIndex}${Date.now()}.js`;
  file = path.join(root, 'custom', cfgName);
  fs.writeFileSync(
    file,
    fs.readFileSync(path.join(root, 'tests', 'CONFIG.pw.js'), 'utf8') +
      SCREEN +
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

  const now = new Date().toISOString();
  /** @type {object[]} */
  let incoming = [{ who: 'Bol', status: 'Open', from: now, to: now }];
  await page.route('**/postnl/index.php*', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ incoming, sent: [] }),
    })
  );
  page.on('dialog', (dialog) => dialog.accept().catch(() => {}));
  const open = async () => {
    await page.goto(`${baseUrl}/?cfg=${cfgName}`);
    await page
      .locator('#loaderHolder')
      .waitFor({ state: 'hidden', timeout: 30000 });
    await expect(page.locator('.postnl-block')).toHaveCount(1);
  };
  const scene = page.locator('.postnl-block > .postnl-scene');

  await open();
  await expect(page.locator('.postnl-row')).toHaveCount(1);
  await expect(scene).toHaveCount(0);

  await page.locator('.screen1 .layouteditoricon').click();
  await expect(page.locator('body')).toHaveClass(/dle-active/);
  await page.locator('.screen1 .dle-config-button').first().click();
  const choice = page.locator('[data-cfg-key="postnl_scene"]');
  const surroundings = page.locator(
    '[data-cfg-key="postnl_scene_transparency"]'
  );
  const van = page.locator('[data-cfg-key="postnl_van_transparency"]');
  await expect(choice).toHaveValue('none');
  await expect(surroundings).toBeHidden();
  await expect(van).toBeHidden();
  await choice.selectOption('street');
  await surroundings.fill('40');
  await van.fill('20');
  if (process.env.PARCEL_SHOTS) {
    await choice.scrollIntoViewIfNeeded();
    await page.screenshot({ path: process.env.PARCEL_SHOTS + '/config.png' });
  }
  await page.locator('#we-cfg-ok-btn').click();
  await expect(page.locator('#we-config-popup')).toHaveCount(0);

  await open();
  await expect(scene).toHaveClass(/postnl-scene-today/);
  await expect(scene.locator('.dt-scene-surroundings')).toHaveCSS(
    'opacity',
    '0.6'
  );
  await expect(scene.locator('.dt-scene-subject')).toHaveCSS('opacity', '0.8');
  await expect(scene.locator('.dt-scene-layer-near')).toHaveCount(1);
  // As high as the inside of the tile.
  const inside = await page
    .locator('.postnl-block')
    .evaluate((block) => block.clientHeight);
  const box = await scene.boundingBox();
  expect(Math.abs(inside - (box?.height || 0))).toBeLessThan(2);

  // Delivered today and hidden in the list: the package is still shown.
  incoming = [{ who: 'Bol', status: 'Delivered', deliveryDate: now }];
  await open();
  await expect(scene).toHaveClass(/postnl-scene-delivered/);
  await expect(page.locator('.postnl-row')).toHaveCount(0);

  incoming = [];
  await open();
  await page.waitForTimeout(500);
  await expect(scene).toHaveCount(0);
});
