// @ts-check
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

// Choosing the LMS layout in Device Config has to survive the real
// js/saveblocks.php and js/configwriter.php, and show the chosen tile. Only
// the LMS server itself is mocked.

const baseUrl = process.env.DASHTICZ_TEST_URL || 'http://build:8082';
const root = path.join(__dirname, '..');

const SECTION = `
// [grid-layout-editor-start]
if (typeof blocks === 'undefined') var blocks = {}
blocks['lms_a'] = {width: 6, type: 'lms', server: '192.168.1.6', port: 9000, username: '', password: '', player: 'aa:bb:cc:dd:ee:ff', refresh: 5, title: 'LMS Control'};
blocks['lms_a']['grid'] = {x:1, y:1, w:10, h:7};
if (typeof screens === 'undefined') var screens = {}
if (typeof screens[1] === 'undefined') screens[1] = {};
screens[1]['layout'] = 'grid';
screens[1]['gridColumns'] = 24;
screens[1]['rowHeight'] = 20;
screens[1]['gap'] = 5;
screens[1]['mobileLayout'] = 'stack';
screens[1]['blocks'] = [{key:'lms_a', grid:{x:1, y:1, w:10, h:7}}];
// [grid-layout-editor-end]
`;

let cfgName = '';
let cfgPath = '';

test.beforeEach(async ({ request }, testInfo) => {
  cfgName = `CONFIGLMS${process.pid}${testInfo.workerIndex}${Date.now()}.js`;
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
  for (const file of [cfgPath, cfgPath + '.lock']) {
    fs.rmSync(file, { force: true });
  }
});

test('layout 2 is saved from Device Config, shown and can be set back', async ({
  page,
}) => {
  test.setTimeout(90000);
  const commands = [];
  let power = 1;
  await page.route('**/vendor/dashticz/lms/index.php', async (route) => {
    const payload = route.request().postDataJSON();
    const params = payload.params || [];
    let result = {};
    if (params[0] === 'players') {
      result = {
        players_loop: [
          {
            playerid: 'aa:bb:cc:dd:ee:ff',
            name: 'Living',
            connected: 1,
            power,
          },
        ],
      };
    } else if (params[0] === 'status') {
      result = {
        power,
        mode: 'play',
        player_name: 'Living',
        playlist_loop: [
          { title: 'Song', artist: 'Artist', url: 'http://radio2.example/' },
        ],
      };
    } else if (params[0] === 'favorites' && params[1] === 'items') {
      result = {
        loop_loop: [
          { id: '5', name: 'Jazz', url: 'http://jazz.example/' },
          { id: '0', name: 'Radio 2', url: 'http://radio2.example/' },
        ],
      };
    } else if (payload.action !== 'cover') {
      commands.push(params);
      if (params[0] === 'power') power = params[1];
    }
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify(payload.action === 'cover' ? {} : { result }),
    });
  });
  page.on('dialog', (dialog) => dialog.accept().catch(() => {}));

  const tile = page.locator('.screen1 [data-grid-block="lms_a"]');

  async function open() {
    await page.goto(`${baseUrl}/?cfg=${cfgName}`);
    await page
      .locator('#loaderHolder')
      .waitFor({ state: 'hidden', timeout: 30000 });
  }

  async function chooseLayout(current, next, controls = true) {
    await page.locator('.screen1 .layouteditoricon').click();
    await expect(page.locator('body')).toHaveClass(/dle-active/);
    await tile.locator('.dle-config-button').first().click();
    const select = page.locator('#de-config-lms-layout');
    await expect(select).toHaveValue(current);
    await select.selectOption(next);
    await page.locator('#de-config-lms-player-controls').setChecked(controls);
    // The options of the moving background are only shown with a background.
    const speed = page.locator('#de-config-lms-visualizer-speed');
    const visualizer = page.locator('#de-config-lms-visualizer');
    await visualizer.selectOption('none');
    await expect(speed).toBeHidden();
    await visualizer.selectOption(next === '2' ? 'lines' : 'led');
    await speed.fill('80');
    await page.locator('#de-config-lms-visualizer-brightness').fill('999');
    await page.locator('#de-config-lms-visualizer-colors').check();
    const saved = page.waitForResponse(/\/js\/saveblocks\.php/);
    await page.locator('#de-config-ok').click();
    expect((await saved).status()).toBe(200);
    await expect(page.locator('#de-config-popup')).toHaveCount(0);
  }

  await open();
  await expect(tile.locator('.lms-title')).toHaveText('Song');
  await expect(tile.locator('.lms-l2')).toHaveCount(0);

  await chooseLayout('1', '2');
  expect(fs.readFileSync(cfgPath, 'utf8')).toMatch(
    /blocks\['lms_a'\] = \{[^\n]*layout:2[^\n]*visualizer:'lines', visualizer_speed:80, visualizer_brightness:100, visualizer_colors:true/
  );

  await open();
  await expect(tile.locator('.lms-l2-now')).toHaveText('Song - Artist');
  await expect(tile.locator('.lms-cover')).toHaveCount(0);
  await expect(tile.locator('.lms-l2-fav option')).toHaveCount(3);
  // The favorite that is playing is selected in the dropdown.
  await expect(tile.locator('.lms-l2-fav')).toHaveValue('0');
  // The moving background draws while the player plays.
  const drawn = () =>
    tile.locator('canvas.lms-viz').evaluate((canvas) => {
      const { width, height } = canvas;
      return canvas
        .getContext('2d')
        .getImageData(0, 0, width, height)
        .data.some((value) => value > 0);
    });
  await expect.poll(drawn).toBe(true);
  await page.waitForTimeout(1500); // until the lines are at full height
  // Nothing is cut off at this tile size.
  const overflow = await tile.locator('.lms-l2').evaluate((inner) => {
    const box = inner.closest('[data-grid-block]').getBoundingClientRect();
    return inner.getBoundingClientRect().bottom - box.bottom;
  });
  expect(overflow).toBeLessThanOrEqual(0);
  if (process.env.LMS_SHOT)
    await tile.screenshot({ path: process.env.LMS_SHOT });

  await expect(tile.locator('.lms-l2-btn')).toHaveCount(4);
  await tile.locator('.lms-l2-stop').click();
  await tile.locator('.lms-l2-volup').click();
  await tile.locator('.lms-l2-fav').selectOption('0');
  await tile.locator('.lms-l2-power').click();
  await expect(tile.locator('.lms-l2-play')).toBeDisabled();
  await expect(tile.locator('.lms-l2-power')).toBeEnabled();
  await expect.poll(drawn, { timeout: 15000 }).toBe(false);
  expect(commands).toEqual([
    ['stop'],
    ['mixer', 'volume', '+2'],
    ['favorites', 'playlist', 'play', 'item_id:0'],
    ['power', 0],
  ]);
  if (process.env.LMS_SHOT)
    await tile.screenshot({
      path: process.env.LMS_SHOT.replace('.png', '-uit.png'),
    });

  // Player controls off hides the buttons in both layouts.
  power = 1;
  await chooseLayout('2', '2', false);
  await open();
  await expect(tile.locator('.lms-l2-now')).toHaveText('Song - Artist');
  await expect(tile.locator('.lms-l2-btns')).toBeHidden();
  await expect(tile.locator('.lms-l2-power')).toBeVisible();

  await chooseLayout('2', '1', false);
  expect(fs.readFileSync(cfgPath, 'utf8')).not.toMatch(
    /blocks\['lms_a'\] = \{[^\n]*layout:/
  );
  await open();
  await expect(tile.locator('.lms-title')).toHaveText('Song');
  await expect(tile.locator('.lms-controls')).toBeHidden();
  // Layout 1 has the moving background too.
  expect(fs.readFileSync(cfgPath, 'utf8')).toMatch(
    /blocks\['lms_a'\] = \{[^\n]*visualizer:'led'/
  );
  await expect.poll(drawn).toBe(true);
});
