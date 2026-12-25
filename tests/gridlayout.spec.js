/* global DashticzGridLayout blocks settings */
// @ts-check
import { test, expect } from '@playwright/test';

const dashboardUrl =
  (process.env.DASHTICZ_TEST_URL || 'http://build:8082') +
  '/?cfg=CONFIG.pw.js&folder=tests';

test.describe('optional screen grid layout', () => {
  test.afterEach(async ({ page }) => {
    // Leave the dashboard before removing the mocks. A save chain that is
    // still running after a test's last assertion (savewidgets.php /
    // savelayout.php after the asserted saveblocks.php) otherwise reaches
    // the real PHP endpoints, which reject it (403), and the editor's
    // alert() then pops up while Playwright closes the page - an
    // intermittent "Page.handleJavaScriptDialog ... session closed" failure.
    // beforeunload is accepted so an active Layout Editor cannot block this.
    page.on('dialog', (dialog) =>
      (dialog.type() === 'beforeunload'
        ? dialog.accept()
        : dialog.dismiss()
      ).catch(() => {})
    );
    await page.goto('about:blank').catch(() => {});
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  });
  test('keeps legacy column screens on the Bootstrap path', async ({
    page,
  }) => {
    await page.goto(dashboardUrl);
    await waitForDashboard(page);

    await expect(page.locator('.screen1 .row .col1')).toBeVisible();
    await expect(page.locator('.screen1 .dt-grid-layout')).toHaveCount(0);
  });

  test('applies a saved shared background to screen 2 despite its legacy background', async ({
    page,
  }) => {
    let savedBackground = 'img/bg1.jpg';
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          "\nconfig['background_image'] = " +
          JSON.stringify(savedBackground) +
          `;
screens[2]['background'] = 'bg1.jpg';
screens[2]['background_morning'] = '';
screens[2]['background_noon'] = '';
screens[2]['background_afternoon'] = '';
screens[2]['background_night'] = '';
`,
      });
    });
    await page.route('**/info.php?get=csrf*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'background-save-token' }),
      })
    );
    await page.route('**/js/savecustomcss.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );
    await page.route('**/js/savesettings.php*', (route) => {
      const fields = new URLSearchParams(route.request().postData() || '');
      savedBackground = JSON.parse(fields.get('background_image') || 'null');
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.mouse.move(10, 10);
    await page.getByRole('button', { name: 'Open settings' }).first().click();
    await expect(page.locator('#settingspopup')).toBeVisible();
    await page.locator('[data-settings-category="theme"]').click();
    await page.locator('#setting-background_image').fill('img/bg2.jpg');

    const reloaded = page.waitForEvent('framenavigated', {
      predicate: (frame) => frame === page.mainFrame(),
    });
    await page.locator('#settingspopup .btn-save').click();
    await reloaded;
    await waitForDashboard(page);

    expect(savedBackground).toBe('img/bg2.jpg');
    await page.locator('.dt-screen-btn[data-screen="2"]').first().click();
    await expect(page.locator('.screen2')).toBeVisible();
    await expect
      .poll(() =>
        page
          .locator('.screen2')
          .evaluate((screen) => getComputedStyle(screen).backgroundImage)
      )
      .toContain('img/bg2.jpg');
  });

  test('does not pin the active theme values into custom.css when saving settings', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body: (await response.text()) + "\nconfig['theme'] = 'modern-dark';\n",
      });
    });
    await page.route('**/info.php?get=csrf*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'theme-save-token' }),
      })
    );
    /** @type {Record<string, string>[]} */
    const savedVars = [];
    await page.route('**/js/savecustomcss.php*', (route) => {
      savedVars.push(JSON.parse(route.request().postData() || '{}').vars);
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });
    await page.route('**/js/savesettings.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.mouse.move(10, 10);
    await page.getByRole('button', { name: 'Open settings' }).first().click();
    await expect(page.locator('#settingspopup')).toBeVisible();
    await page.locator('[data-settings-category="theme"]').click();
    // The panel shows the theme's computed values ...
    await expect(
      page.locator('[data-cssvar="--icon-column-width"]')
    ).toHaveValue('45');

    // ... but a save without edits must not write them back as overrides.
    const reloaded = page.waitForEvent('framenavigated', {
      predicate: (frame) => frame === page.mainFrame(),
    });
    await page.locator('#settingspopup .btn-save').click();
    await reloaded;
    expect(savedVars).toEqual([{}]);
  });

  test('keeps legacy iframe iconless, lets a classic dial fill its column, and gives Sunrise a default icon', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['legacy_dial'] = {idx: 1247, type: 'dial', width: 3};
blocks['legacy_frame'] = {frameurl: 'about:blank', width: 3, height: 180};
blocks['sunrise'] = {width: 3};
columns = {1: {blocks: ['legacy_dial', 'legacy_frame', 'sunrise'], width: 12}};
screens[1] = {background: 'bg2.jpg', columns: [1]};
`,
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);

    const dialBlock = page.locator(
      '.screen1 .dt_block.dial[data-id="legacy_dial"]'
    );
    await expect(dialBlock).toBeVisible();
    const dialSizes = await dialBlock.evaluate((block) => {
      const dial = block.querySelector('.dt_content .dial');
      return {
        blockWidth: block.getBoundingClientRect().width,
        dialWidth: dial ? dial.getBoundingClientRect().width : 0,
      };
    });
    expect(dialSizes.dialWidth).toBeGreaterThan(dialSizes.blockWidth * 0.8);
    expect(dialSizes.dialWidth).toBeLessThanOrEqual(dialSizes.blockWidth + 1);

    const frame = page.locator(
      '.screen1 .dt_block.frame[data-id="legacy_frame"]'
    );
    await expect(frame.locator('iframe')).toBeAttached();
    await expect(frame.locator('.col-icon')).toHaveCount(0);
    // Unlike iframe, Sunrise has an obvious default icon ('fas fa-sun'), so a
    // hand-written block without `icon` now renders it, rather than staying
    // iconless like the legacy behaviour above.
    await expect(
      page.locator(
        '.screen1 .sunriseholder[data-id="sunrise"] .sunrise-header .fa-sun'
      )
    ).toBeVisible();
  });

  test('keeps grid dials constrained and renders explicitly configured icons', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['grid_dial'] = {
  idx: 1247,
  type: 'dial',
  grid: {x: 1, y: 1, w: 8, h: 8}
};
blocks['grid_frame_icon'] = {
  frameurl: 'about:blank',
  icon: 'fas fa-window-maximize',
  grid: {x: 10, y: 1, w: 7, h: 8}
};
blocks['sunrise'] = {
  icon: 'fas fa-sun',
  grid: {x: 18, y: 1, w: 7, h: 8}
};
screens[1] = {
  layout: 'grid',
  gridColumns: 24,
  rowHeight: 20,
  gap: 5,
  blocks: ['grid_dial', 'grid_frame_icon', 'sunrise']
};
`,
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);

    const dialItem = page.locator('.screen1 [data-grid-block="grid_dial"]');
    await expect(dialItem.locator('.dt_block.dial')).toBeVisible();
    const dialSizes = await dialItem.evaluate((item) => {
      const dial = item.querySelector('.dt_content .dial');
      const itemRect = item.getBoundingClientRect();
      const dialRect = dial ? dial.getBoundingClientRect() : null;
      return {
        itemWidth: itemRect.width,
        itemHeight: itemRect.height,
        dialWidth: dialRect ? dialRect.width : 0,
        dialHeight: dialRect ? dialRect.height : 0,
      };
    });
    expect(dialSizes.dialWidth).toBeGreaterThan(100);
    expect(dialSizes.dialWidth).toBeLessThanOrEqual(dialSizes.itemWidth + 1);
    expect(dialSizes.dialHeight).toBeLessThanOrEqual(dialSizes.itemHeight + 1);

    // Wizard/Layout Editor resizing updates the outer grid item. Growing used
    // to work because min-height stretched the inner block, but shrinking then
    // measured the stale inline height that dial.js had written on the previous
    // pass. Exercise both directions so the Dial must follow the actual cell.
    await dialItem.evaluate((item) => {
      DashticzGridLayout.applyGridPosition(item, {
        x: 1,
        y: 1,
        w: 8,
        h: 12,
      });
    });
    await expect
      .poll(() =>
        dialItem.evaluate((item) => {
          const dial = item.querySelector('.dt_content .dial');
          return dial ? dial.getBoundingClientRect().height : 0;
        })
      )
      .toBeGreaterThan(dialSizes.dialHeight + 20);
    const grownDialHeight = await dialItem
      .locator('.dt_content .dial')
      .evaluate((dial) => dial.getBoundingClientRect().height);

    await dialItem.evaluate((item) => {
      DashticzGridLayout.applyGridPosition(item, {
        x: 1,
        y: 1,
        w: 8,
        h: 5,
      });
    });
    await expect
      .poll(() =>
        dialItem.evaluate((item) => {
          const block = item.querySelector('.dt_block');
          const dial = item.querySelector('.dt_content .dial');
          const itemHeight = item.getBoundingClientRect().height;
          return Boolean(
            block &&
            dial &&
            block.getBoundingClientRect().height <= itemHeight + 1 &&
            dial.getBoundingClientRect().height <= itemHeight + 1
          );
        })
      )
      .toBe(true);
    const shrunkDialHeight = await dialItem
      .locator('.dt_content .dial')
      .evaluate((dial) => dial.getBoundingClientRect().height);
    expect(shrunkDialHeight).toBeLessThan(grownDialHeight);

    await expect(
      page.locator('.screen1 [data-grid-block="grid_frame_icon"] .col-icon')
    ).toBeVisible();
    await expect(
      page.locator(
        '.screen1 [data-grid-block="sunrise"] .sunrise-header .fa-sun'
      )
    ).toBeVisible();
  });

  test('separator/blocktitle icon absence renders no icon, same as Wizard\'s explicit "off" (#169)', async ({
    page,
  }) => {
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['sep_missing_icon'] = {
  type: 'blocktitle',
  title: 'Missing icon',
  grid: {x: 1, y: 1, w: 8, h: 2}
};
blocks['sep_icon_off'] = {
  type: 'blocktitle',
  title: 'Icon off',
  icon: '',
  grid: {x: 1, y: 4, w: 8, h: 2}
};
blocks['sep_icon_set'] = {
  type: 'blocktitle',
  title: 'Icon set',
  icon: 'fas fa-star',
  grid: {x: 1, y: 7, w: 8, h: 2}
};
screens[1] = {
  layout: 'grid',
  gridColumns: 24,
  rowHeight: 20,
  gap: 5,
  mobileLayout: 'stack',
  blocks: ['sep_missing_icon', 'sep_icon_off', 'sep_icon_set']
};
`,
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);

    // A legacy/custom-mode separator with no `icon` property at all must
    // render with no icon - exactly like Wizard's explicit icon: '' (off)
    // state - rather than falling back to a runtime default icon.
    await expect(
      page.locator('[data-grid-block="sep_missing_icon"] .col-icon')
    ).toHaveCount(0);
    await expect(
      page.locator('[data-grid-block="sep_icon_off"] .col-icon')
    ).toHaveCount(0);
    // An explicitly configured icon must still render normally.
    await expect(
      page.locator('[data-grid-block="sep_icon_set"] .col-icon .fa-star')
    ).toBeVisible();
  });

  test('hides the Title control only while Device Config is a Dial, independently of the Icon toggle', async ({
    page,
  }) => {
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['wizard_dial_options'] = {
  idx: 1247,
  type: 'dial',
  icon: 'fas fa-star',
  hide_title: true,
  grid: {x: 1, y: 1, w: 8, h: 8}
};
screens[1] = {
  layout: 'grid',
  gridColumns: 24,
  rowHeight: 20,
  gap: 5,
  blocks: ['wizard_dial_options']
};
`,
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.locator('.screen1 .layouteditoricon').click();
    await expect(page.locator('body')).toHaveClass(/dle-active/);
    await page
      .locator('[data-grid-block="wizard_dial_options"] .dle-config-button')
      .click();

    const popup = page.locator('#de-config-popup');
    await expect(popup).toBeVisible();
    const titleControl = popup.locator('[data-option="show_title"]');
    // Icon is its own independent toggle now (#195), no longer part of the
    // Dial/Bar/Slider mutually-exclusive mode group.
    const iconToggle = popup.locator('[data-option="icon"]');
    const dialMode = popup.locator('[data-visual-mode="dial"]');

    await expect(titleControl).toBeHidden();
    // The fixture's non-empty `icon` string leaves the Icon toggle on by
    // default, and its field row visible, independently of Dial being
    // active too.
    await expect(iconToggle).toHaveAttribute('aria-pressed', 'true');
    await expect(popup.locator('.de-icon-field-row')).toBeVisible();
    await expect(popup.locator('[data-option="hide_data"]')).toBeVisible();
    await expect(popup.locator('[data-option="last_update"]')).toBeVisible();
    await expect(dialMode).toHaveAttribute('aria-pressed', 'true');

    await iconToggle.click();
    await expect(iconToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(popup.locator('.de-icon-field-row')).toBeHidden();
    // Toggling Icon never touches Dial or Title's own visibility.
    await expect(dialMode).toHaveAttribute('aria-pressed', 'true');
    await expect(titleControl).toBeHidden();

    // Clicking the active Dial mode again restores the historic all-off
    // state, which un-hides Title.
    await dialMode.click();
    await expect(dialMode).toHaveAttribute('aria-pressed', 'false');
    await expect(titleControl).toBeVisible();
    await expect(titleControl).not.toHaveClass(/active/);
  });

  test('does not restore Dial from another block with the same IDX when saving another device', async ({
    page,
  }) => {
    let blocksRequest = null;
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
Object.keys(blocks).forEach(function (key) {
  if (blocks[key] && parseInt(blocks[key].idx, 10) === 1247) delete blocks[key];
});
blocks['offscreen_dial'] = {idx: 1247, type: 'dial', width: 3};
blocks['device_1247'] = {idx: 1247, width: 3};
blocks['device_43'] = {idx: 43, width: 3, icon: 'fas fa-bolt'};
screens[1] = {
  layout: 'grid', gridColumns: 24, rowHeight: 20, gap: 5,
  blocks: [
    {key: 'device_1247', grid: {x: 1, y: 1, w: 8, h: 5}},
    {key: 'device_43', grid: {x: 10, y: 1, w: 8, h: 5}}
  ]
};
screens[2] = {
  layout: 'grid', gridColumns: 24, rowHeight: 20, gap: 5,
  blocks: [{key: 'offscreen_dial', grid: {x: 1, y: 1, w: 8, h: 5}}]
};
`,
      });
    });
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'dial-reference-token' }),
      })
    );
    await page.route('**/js/saveblocks.php*', async (route) => {
      blocksRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          blockKeys: ['device_1247', 'device_43'],
        }),
      });
    });
    await page.route('**/js/savewidgets.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: [] }),
      })
    );
    await page.route('**/js/savegridlayout.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await openDeviceEditorFromScreenEditor(page);

    await page.locator('[data-order-key="device:43"] .de-config-btn').click();
    await expect(page.locator('#de-config-popup')).toBeVisible();
    // Icon is its own independent toggle now (#195), not a Dial/Bar/Slider
    // visual mode.
    const iconToggle = page.locator('[data-option="icon"]');
    await expect(iconToggle).toHaveAttribute('aria-pressed', 'true');
    await iconToggle.click();
    await expect(iconToggle).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#de-config-ok').click();
    await expect(page.locator('#deviceeditorpopup')).toBeVisible();
    await page.locator('#de-save-btn').evaluate((button) => {
      button.disabled = false;
    });
    await page.locator('#de-save-btn').click();

    await expect.poll(() => blocksRequest).not.toBeNull();
    const normalDevice = blocksRequest.devices.find(
      (device) => device.key === 'device_1247'
    );
    const editedDevice = blocksRequest.devices.find(
      (device) => device.key === 'device_43'
    );
    expect(normalDevice).toBeDefined();
    expect(normalDevice).not.toHaveProperty('type');
    expect(editedDevice.icon).toBe('');
  });

  test('keeps the sub-index of a named sub-device block when its Device Config is saved (#1309)', async ({
    page,
  }) => {
    // savegridlayout.php stores a sub-device picked from the Device Editor
    // list under a key named after its "Power (1)" label, which the Device
    // Editor then treats as a Custom device. Saving its Device Config used to
    // parseInt() '43_1' down to 43, so the tile showed every value of the P1
    // meter instead of the one sub-device.
    let blocksRequest = null;
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['Power_1'] = {idx: '43_1', width: 3, title: 'Power (1)', last_update: false};
blocks['Power_2'] = {idx: '43_2', width: 3, title: 'Power (2)', last_update: false};
blocks['device_43'] = {idx: 43, width: 3};
screens[1] = {
  layout: 'grid', gridColumns: 24, rowHeight: 20, gap: 5,
  blocks: [
    {key: 'Power_1', grid: {x: 1, y: 1, w: 6, h: 5}},
    {key: 'Power_2', grid: {x: 7, y: 1, w: 6, h: 5}},
    {key: 'device_43', grid: {x: 13, y: 1, w: 6, h: 5}}
  ]
};
`,
      });
    });
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'subdevice-idx-token' }),
      })
    );
    await page.route('**/js/saveblocks.php*', async (route) => {
      blocksRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          blockKeys: ['Power_1', 'Power_2', 'device_43'],
        }),
      });
    });
    await page.route('**/js/savewidgets.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: [] }),
      })
    );
    await page.route('**/js/savegridlayout.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await openDeviceEditorFromScreenEditor(page);

    await page
      .locator('[data-order-key="special:Power_1"] .de-config-btn')
      .click();
    await expect(page.locator('#de-config-popup')).toBeVisible();
    await expect(page.locator('.de-config-idx-label')).toHaveText('[43_1]');
    await expect(page.locator('#de-config-idx')).toHaveValue('43_1');
    const iconToggle = page.locator('[data-option="icon"]');
    await expect(iconToggle).toHaveAttribute('aria-pressed', 'true');
    await iconToggle.click();
    await expect(iconToggle).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#de-config-ok').click();
    await expect(page.locator('#de-config-popup')).toBeHidden();
    await expect(page.locator('#deviceeditorpopup')).toBeVisible();
    await page.locator('#de-save-btn').evaluate((button) => {
      button.disabled = false;
    });
    await page.locator('#de-save-btn').click();

    await expect.poll(() => blocksRequest).not.toBeNull();
    const byKey = (key) =>
      blocksRequest.devices.find((device) => device.key === key);
    expect(byKey('Power_1')).toMatchObject({
      kind: 'custom',
      idx: '43_1',
      icon: '',
    });
    // Untouched siblings keep their own shape: the other sub-device its
    // sub-index, the plain full device its integer idx.
    expect(byKey('Power_2')).toMatchObject({ kind: 'custom', idx: '43_2' });
    expect(byKey('device_43')).toMatchObject({ idx: 43 });
  });

  test('persists a default icon for a newly added Sunrise widget', async ({
    page,
  }) => {
    let widgetRequest = null;
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'legacy-icon-token' }),
      })
    );
    await page.route('**/js/savewidgets.php*', async (route) => {
      widgetRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          blockKeys: widgetRequest.widgets.map((entry) => entry.key),
        }),
      });
    });
    await page.route('**/js/savelayout.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    // The production UI lazy-loads this module from the Screen Editor. Load
    // the same script directly so this regression can focus on its payload
    // semantics without first converting the legacy column screen to a grid.
    await page.addScriptTag({
      url: new URL('/js/widgeteditor.js', dashboardUrl).href,
    });
    await page.evaluate('DashticzWidgetEditor.open()');
    await expect(page.locator('#widgeteditorpopup')).toBeVisible();

    await page.locator('.we-widget-card[data-widget-id="sunrise"]').click();
    await page.locator('#we-save-btn').click();
    await expect.poll(() => widgetRequest).not.toBeNull();

    const sunrise = widgetRequest.widgets.find(
      (entry) => entry.id === 'sunrise'
    );
    expect(sunrise.icon).toBe('fas fa-sun');
  });

  test('iFrame quick-add popup persists its default icon on a newly added block', async ({
    page,
  }) => {
    // iframe moved from the Widgets catalog's singleton toggle+config flow
    // (still exercised above by the Sunrise case) to its own repeatable
    // quick-add popup (js/deviceeditor.js's _showIframePopup(), reached via
    // its "Click to add" card in the Widgets catalog) - this is the same
    // regression coverage as the old combined test, scoped to the new flow.
    let blocksRequest = null;
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'iframe-quickadd-token' }),
      })
    );
    await page.route('**/js/saveblocks.php*', async (route) => {
      blocksRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: ['my_iframe'] }),
      });
    });
    await page.route('**/js/savewidgets.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: [] }),
      })
    );
    await page.route('**/js/savelayout.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.addScriptTag({
      url: new URL('/js/widgeteditor.js', dashboardUrl).href,
    });
    await page.evaluate('DashticzWidgetEditor.open()');
    await expect(page.locator('#widgeteditorpopup')).toBeVisible();

    await page.locator('.we-widget-card[data-special-widget="iframe"]').click();
    await expect(page.locator('#iframeblockpopup')).toBeVisible();
    const iframeUrl = page.locator('#if-device-url');
    // WebKit on Windows can clear programmatic typing in a URL input. This
    // regression covers the save payload, so set the DOM value directly.
    await iframeUrl.evaluate((input) => {
      input.value = 'https://example.invalid/embedded';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(iframeUrl).toHaveValue('https://example.invalid/embedded');
    await page.locator('#if-save-btn').click();

    await expect.poll(() => blocksRequest).not.toBeNull();
    const iframe = blocksRequest.devices.find((d) => d.kind === 'iframe');
    expect(iframe).toBeTruthy();
    // The reference/key is auto-generated (iframe_1, iframe_2, ...) - see
    // _nextSpecialReference() in js/deviceeditor.js - rather than typed by
    // the user, so only its shape is asserted here, not an exact value.
    expect(iframe.key).toMatch(/^iframe_\d+$/);
    expect(iframe.icon).toBe('fas fa-window-maximize');
    expect(iframe.custom_fields.frameurl).toBe(
      'https://example.invalid/embedded'
    );
  });

  test('Camera quick-add popup saves an independently-addable block (#201)', async ({
    page,
  }) => {
    // Camera moved to the same repeatable managedSpecials mechanism as
    // iFrame/Calendar/Public transport/Timegraph/TV Guide/LMS above: its
    // "Click to add" card opens its own quick-add popup
    // (js/deviceeditor.js's _showCameraPopup()) and can be placed any
    // number of times, independently of the Widgets catalog's singleton
    // 'camera' entry (its own multi-camera tray/carousel config).
    let blocksRequest = null;
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'camera-quickadd-token' }),
      })
    );
    await page.route('**/js/saveblocks.php*', async (route) => {
      blocksRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: ['camera_1'] }),
      });
    });
    await page.route('**/js/savewidgets.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: [] }),
      })
    );
    await page.route('**/js/savelayout.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.addScriptTag({
      url: new URL('/js/widgeteditor.js', dashboardUrl).href,
    });
    await page.evaluate('DashticzWidgetEditor.open()');
    await expect(page.locator('#widgeteditorpopup')).toBeVisible();

    await page.locator('.we-widget-card[data-special-widget="camera"]').click();
    await expect(page.locator('#camerablockpopup')).toBeVisible();
    const imageUrl = page.locator('#cam-device-imageurl');
    // WebKit on Windows can clear programmatic typing in a URL input. This
    // regression covers the save payload, so set the DOM value directly.
    await imageUrl.evaluate((input) => {
      input.value = 'https://example.invalid/camera.jpg';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(imageUrl).toHaveValue('https://example.invalid/camera.jpg');
    await page.locator('#cam-save-btn').click();

    await expect.poll(() => blocksRequest).not.toBeNull();
    const camera = blocksRequest.devices.find((d) => d.kind === 'camera');
    expect(camera).toBeTruthy();
    // The reference/key is auto-generated (camera_1, camera_2, ...) - see
    // _nextSpecialReference() in js/deviceeditor.js - rather than typed by
    // the user, so only its shape is asserted here, not an exact value.
    expect(camera.key).toMatch(/^camera_\d+$/);
    expect(camera.custom_fields.imageUrl).toBe(
      'https://example.invalid/camera.jpg'
    );
  });

  test('News quick-add popup saves an independently-addable block (#201)', async ({
    page,
  }) => {
    // News moved to the same repeatable managedSpecials mechanism as
    // iFrame/Calendar/Public transport/Timegraph/TV Guide/LMS/Camera
    // above: its "Click to add" card opens its own quick-add popup
    // (js/deviceeditor.js's _showNewsPopup()) and can be placed any
    // number of times, independently of the Widgets catalog's singleton
    // 'news' entry (its own global default_news_url/news_scroll_after
    // config).
    let blocksRequest = null;
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'news-quickadd-token' }),
      })
    );
    await page.route('**/js/saveblocks.php*', async (route) => {
      blocksRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: ['news_1'] }),
      });
    });
    await page.route('**/js/savewidgets.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: [] }),
      })
    );
    await page.route('**/js/savelayout.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.addScriptTag({
      url: new URL('/js/widgeteditor.js', dashboardUrl).href,
    });
    await page.evaluate('DashticzWidgetEditor.open()');
    await expect(page.locator('#widgeteditorpopup')).toBeVisible();

    await page.locator('.we-widget-card[data-special-widget="news"]').click();
    await expect(page.locator('#newsblockpopup')).toBeVisible();
    const feedUrl = page.locator('#nw-device-feed');
    // WebKit on Windows can clear programmatic typing in a URL input. This
    // regression covers the save payload, so set the DOM value directly.
    await feedUrl.evaluate((input) => {
      input.value = 'https://example.invalid/feed.xml';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(feedUrl).toHaveValue('https://example.invalid/feed.xml');
    await page.locator('#nw-save-btn').click();

    await expect.poll(() => blocksRequest).not.toBeNull();
    const news = blocksRequest.devices.find((d) => d.kind === 'news');
    expect(news).toBeTruthy();
    // The reference/key is auto-generated (news_1, news_2, ...) - see
    // _nextSpecialReference() in js/deviceeditor.js - rather than typed by
    // the user, so only its shape is asserted here, not an exact value.
    expect(news.key).toMatch(/^news_\d+$/);
    expect(news.custom_fields.feed).toBe('https://example.invalid/feed.xml');
  });

  test('F1 quick-add migrates an existing legacy F1 widget when a second one is saved', async ({
    page,
  }) => {
    let blocksRequest = null;
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['widget_f1'] = {
  width: 4,
  title: 'Next session',
  type: 'f1'
};
config['f1_language'] = 'nl';
columns = {1: {blocks: ['widget_f1'], width: 12}};
screens[1] = {background: 'bg2.jpg', columns: [1]};
`,
      });
    });
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'f1-repeatable-token' }),
      })
    );
    await page.route('**/js/saveblocks.php*', async (route) => {
      blocksRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          blockKeys: blocksRequest.devices.map((entry) => entry.key),
        }),
      });
    });
    await page.route('**/js/savewidgets.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: [] }),
      })
    );
    await page.route('**/js/savelayout.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.addScriptTag({
      url: new URL('/js/widgeteditor.js', dashboardUrl).href,
    });
    await page.evaluate('DashticzWidgetEditor.open()');
    await expect(page.locator('#widgeteditorpopup')).toBeVisible();

    await page.locator('.we-widget-card[data-special-widget="f1"]').click();
    await expect(page.locator('#f1blockpopup')).toBeVisible();
    await page.locator('#f1-f1-mode [data-mode="all"]').click();
    await page.locator('#f1-save-btn').click();

    await expect.poll(() => blocksRequest).not.toBeNull();
    const f1Blocks = blocksRequest.devices.filter(
      (entry) => entry.kind === 'f1'
    );
    expect(f1Blocks).toHaveLength(2);
    expect(f1Blocks.map((entry) => entry.key)).toEqual(['widget_f1', 'f1_1']);
    expect(f1Blocks.map((entry) => entry.custom_fields.f1mode)).toEqual([
      'next',
      'all',
    ]);
    expect(f1Blocks[0].custom_fields.f1language).toBe('nl');
  });

  test('TVgids quick-add picks channels from their logos, per group, in click order', async ({
    page,
  }) => {
    let blocksRequest = null;
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'tvgids-token' }),
      })
    );
    await page.route('**/js/saveblocks.php*', async (route) => {
      blocksRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          blockKeys: blocksRequest.devices.map((entry) => entry.key),
        }),
      });
    });
    await page.route('**/js/savewidgets.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: [] }),
      })
    );
    await page.route('**/js/savelayout.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.addScriptTag({
      url: new URL('/js/widgeteditor.js', dashboardUrl).href,
    });
    await page.evaluate('DashticzWidgetEditor.open()');
    await expect(page.locator('#widgeteditorpopup')).toBeVisible();

    await page.locator('.we-widget-card[data-special-widget="tvgids"]').click();
    const popup = page.locator('#tvgidsblockpopup');
    await expect(popup).toBeVisible();
    await expect(popup.locator('.de-tvgids-group-title')).toHaveCount(5);
    await expect(popup.locator('.de-tvgids-tile')).toHaveCount(86);

    // Saving without a channel is refused.
    await page.locator('#tvgids-save-btn').click();
    await expect(popup.locator('.cd-custom-message')).toHaveClass(
      /text-danger/
    );

    await popup.locator('.de-tvgids-tile[data-channel="rtl_4"]').click();
    await popup.locator('.de-tvgids-tile[data-channel="npo_1"]').click();
    await popup.locator('.de-tvgids-tile[data-channel="espn"]').click();
    await popup.locator('.de-tvgids-tile[data-channel="espn"]').click();
    await expect(
      popup.locator('.de-tvgids-tile[data-channel="rtl_4"] .de-tvgids-order')
    ).toHaveText('1');
    await expect(
      popup.locator('.de-tvgids-tile[data-channel="npo_1"] .de-tvgids-order')
    ).toHaveText('2');
    await expect(
      popup.locator('.de-tvgids-tile[data-channel="espn"]')
    ).not.toHaveClass(/active/);
    await page.locator('#tvgids-tvgids-maxitems').fill('5');
    await page.locator('#tvgids-save-btn').click();

    await expect.poll(() => blocksRequest).not.toBeNull();
    const tvgids = blocksRequest.devices.filter(
      (entry) => entry.kind === 'tvgids'
    );
    expect(tvgids).toHaveLength(1);
    expect(tvgids[0].key).toBe('tvgids_1');
    expect(tvgids[0].width).toBe(12);
    expect(tvgids[0].custom_fields.tvgids).toBe('rtl_4,npo_1');
    expect(tvgids[0].custom_fields.tvgidsmaxitems).toBe(5);
  });

  test('Weather Info quick-add shows the text parts as a list: tick to show, drag to order', async ({
    page,
  }) => {
    let blocksRequest = null;
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'weatherinfo-token' }),
      })
    );
    await page.route('**/js/saveblocks.php*', async (route) => {
      blocksRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          blockKeys: blocksRequest.devices.map((entry) => entry.key),
        }),
      });
    });
    await page.route('**/js/savewidgets.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: [] }),
      })
    );
    await page.route('**/js/savelayout.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.addScriptTag({
      url: new URL('/js/widgeteditor.js', dashboardUrl).href,
    });
    await page.evaluate('DashticzWidgetEditor.open()');
    await expect(page.locator('#widgeteditorpopup')).toBeVisible();

    await page
      .locator('.we-widget-card[data-special-widget="weatherinfo"]')
      .click();
    const popup = page.locator('#weatherinfoblockpopup');
    await expect(popup).toBeVisible();
    // A list with a checkbox and a drag handle per part, not a menu.
    const items = popup.locator('.de-parts-item');
    await expect(items).toHaveCount(5);
    await expect(popup.locator('select[id$="-parts"]')).toHaveCount(0);
    // The card layout does not use the text parts; the speed belongs to the
    // moving background and the icon style to the weather icon.
    await expect(items.first()).toBeHidden();
    const speed = popup.locator('[id$="-weatherinfo-speed"]');
    const icons = popup.locator('[id$="-weatherinfo-icons"]');
    await expect(speed).toBeHidden();
    await popup.locator('[id$="-weatherinfo-background"]').check();
    await speed.fill('50');
    await expect(icons).toBeVisible();
    await popup.locator('[id$="-weatherinfo-showicon"]').uncheck();
    await expect(icons).toBeHidden();
    // The classic layout: the text parts, without the settings of the card.
    await popup.locator('[id$="-weatherinfo-layout"]').selectOption('classic');
    await expect(items.first()).toBeVisible();
    await expect(speed).toBeHidden();
    await expect(icons).toBeVisible();
    await expect(items.locator('.de-parts-check:checked')).toHaveCount(5);

    // Hide the description and drag the logo to the top.
    await popup.locator('.de-parts-item[data-part="desc"] label').click();
    // The sortable list follows the pointer, so move it in steps to the top
    // edge of the first item instead of jumping there (dragTo), which can
    // drop the logo one place too low. The boxes are measured right before
    // each attempt, once the popup has stopped moving: in WebKit the popup
    // can still be sliding in, and a box measured then misses the list. A
    // drag that did not land is tried again from where the logo is now.
    const logoHandle = popup.locator(
      '.de-parts-item[data-part="logo"] .de-parts-handle'
    );
    await expect(async () => {
      await logoHandle.scrollIntoViewIfNeeded();
      const before = await logoHandle.boundingBox();
      await page.waitForTimeout(100);
      const handle = await logoHandle.boundingBox();
      expect(handle).toEqual(before);
      const first = await items.first().boundingBox();
      await page.mouse.move(
        handle.x + handle.width / 2,
        handle.y + handle.height / 2
      );
      await page.mouse.down();
      await page.mouse.move(first.x + 40, first.y + first.height / 2, {
        steps: 20,
      });
      await page.mouse.move(first.x + 40, first.y + 2, { steps: 5 });
      await page.mouse.up();
      await expect(items.first()).toHaveAttribute('data-part', 'logo', {
        timeout: 1000,
      });
    }).toPass({ timeout: 15000 });
    await expect(items.first()).toHaveAttribute('data-part', 'logo');
    await page.locator('#weatherinfo-save-btn').click();

    await expect.poll(() => blocksRequest).not.toBeNull();
    const blocks = blocksRequest.devices.filter(
      (entry) => entry.kind === 'weatherinfo'
    );
    expect(blocks).toHaveLength(1);
    expect(blocks[0].custom_fields.wimode).toBe('forecast');
    expect(blocks[0].custom_fields.wiparts).toBe('logo,status,temp,wind');
    expect(String(blocks[0].custom_fields.wishowicon)).toBe('false');
    expect(Number(blocks[0].custom_fields.wispeed)).toBe(50);
  });

  test('Car status quick-add needs a device and saves the idx values as custom fields', async ({
    page,
  }) => {
    let blocksRequest = null;
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'carstatus-token' }),
      })
    );
    await page.route('**/js/saveblocks.php*', async (route) => {
      blocksRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          blockKeys: blocksRequest.devices.map((entry) => entry.key),
        }),
      });
    });
    await page.route('**/js/savewidgets.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: [] }),
      })
    );
    await page.route('**/js/savelayout.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.addScriptTag({
      url: new URL('/js/widgeteditor.js', dashboardUrl).href,
    });
    await page.evaluate('DashticzWidgetEditor.open()');
    await expect(page.locator('#widgeteditorpopup')).toBeVisible();

    await page
      .locator('.we-widget-card[data-special-widget="carstatus"]')
      .click();
    const popup = page.locator('#carstatusblockpopup');
    await expect(popup).toBeVisible();
    await popup.locator('#carstatus-device-title').fill('BMW');
    // Without a device nothing is saved.
    await page.locator('#carstatus-save-btn').click();
    await expect(popup.locator('.cd-custom-message')).not.toHaveText('');
    expect(blocksRequest).toBeNull();

    // The pickers list every device of the dashboard.
    await popup
      .locator('#carstatus-carstatus-battery')
      .selectOption({ index: 1 });
    await popup
      .locator('#carstatus-carstatus-mileage')
      .selectOption({ index: 2 });
    await page.locator('#carstatus-save-btn').click();

    await expect.poll(() => blocksRequest).not.toBeNull();
    const blocks = blocksRequest.devices.filter(
      (entry) => entry.kind === 'carstatus'
    );
    expect(blocks).toHaveLength(1);
    expect(blocks[0].custom_fields.csmode).toBe('status');
    expect(String(blocks[0].custom_fields.csbattery)).toMatch(/^\d+$/);
    expect(String(blocks[0].custom_fields.csmileage)).toMatch(/^\d+$/);
    expect(blocks[0].custom_fields.csbattery).not.toBe(
      blocks[0].custom_fields.csmileage
    );
  });

  test('TVgids block shows one column per channel, as many next to each other as fit', async ({
    page,
  }) => {
    let request = null;
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['tvgids_1'] = {
  width: 12,
  title: 'TVgids',
  tvgids: 'npo_1,npo_2,npo_3,rtl_4',
  tvgidscolumnwidth: 250
};
columns = {1: {blocks: ['tvgids_1'], width: 12}};
screens[1] = {background: 'bg2.jpg', columns: [1]};
`,
      });
    });
    const now = Math.floor(Date.now() / 1000);
    await page.route('**/vendor/dashticz/tvgids/index.php*', (route) => {
      request = route.request().postDataJSON();
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          channels: request.channels.map((id) => ({
            id,
            name: id.toUpperCase(),
            programmes: [
              { start: now - 3600, end: now - 60, title: 'Earlier' },
              { start: now - 60, end: now + 1800, title: 'Now on ' + id },
              { start: now + 1800, end: now + 3600, title: 'Next' },
            ],
          })),
        }),
      });
    });

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    const block = page.locator('.tvgids-block');
    await expect(block.locator('.tvgids-channel')).toHaveCount(4);
    expect(request.channels).toEqual(['npo_1', 'npo_2', 'npo_3', 'rtl_4']);
    await expect(block.locator('.tvgids-now').first()).toContainText(
      'Now on npo_1'
    );
    await expect(block.locator('.tvgids-past')).toHaveCount(0);
    await expect(
      block.locator('.tvgids-channel[data-channel="npo_1"] .tvgids-logo')
    ).toHaveAttribute('src', 'img/custom/tvgids/npo_1.png');

    // Columns in the first row: all four on a wide screen, fewer when the
    // block gets narrower.
    const columnsInFirstRow = () =>
      block.locator('.tvgids-channel').evaluateAll((columns) => {
        const top = columns[0].getBoundingClientRect().top;
        return columns.filter(
          (column) => Math.abs(column.getBoundingClientRect().top - top) < 2
        ).length;
      });
    expect(await columnsInFirstRow()).toBe(4);
    await page.setViewportSize({ width: 700, height: 900 });
    await expect.poll(columnsInFirstRow).toBe(2);
  });

  test('TVgids Device Config shows the chosen channels and saves a changed selection', async ({
    page,
  }) => {
    let blocksRequest = null;
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['tvgids_1'] = {
  width: 12,
  title: 'TVgids',
  tvgids: 'npo_1,rtl_4',
  tvgidsmaxitems: 8,
  tvgidsshowpast: true
};
columns = {1: {blocks: ['tvgids_1'], width: 12}};
screens[1] = {background: 'bg2.jpg', columns: [1]};
`,
      });
    });
    await page.route('**/vendor/dashticz/tvgids/index.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ channels: [] }),
      })
    );
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'tvgids-config-token' }),
      })
    );
    await page.route('**/js/saveblocks.php*', async (route) => {
      blocksRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          blockKeys: blocksRequest.devices.map((entry) => entry.key),
        }),
      });
    });
    await page.route('**/js/savelayout.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.addScriptTag({
      url: new URL('/js/deviceeditor.js', dashboardUrl).href,
    });
    await page.evaluate("DashticzDeviceEditor.openLayoutConfig('tvgids_1')");
    const popup = page.locator('#de-config-popup');
    await expect(popup.locator('.de-tvgids-tile')).toHaveCount(86);
    await expect(
      popup.locator('.de-tvgids-tile[data-channel="npo_1"] .de-tvgids-order')
    ).toHaveText('1');
    await expect(
      popup.locator('.de-tvgids-tile[data-channel="rtl_4"] .de-tvgids-order')
    ).toHaveText('2');
    await expect(page.locator('#de-config-tvgids-maxitems')).toHaveValue('8');
    await expect(page.locator('#de-config-tvgids-showpast')).toBeChecked();
    // The TVgids fields are not repeated in the generic Custom fields list.
    const customNames = await popup
      .locator('.de-custom-field-name')
      .evaluateAll((inputs) => inputs.map((input) => input.value));
    expect(customNames.filter((name) => /^tvgids/.test(name))).toEqual([]);

    await popup.locator('.de-tvgids-tile[data-channel="npo_1"]').click();
    await popup
      .locator('.de-tvgids-tile[data-channel="omroep_brabant"]')
      .click();
    await page.locator('#de-config-ok').click();

    await expect.poll(() => blocksRequest).not.toBeNull();
    const tvgids = blocksRequest.devices.filter(
      (entry) => entry.kind === 'tvgids'
    );
    expect(tvgids).toHaveLength(1);
    expect(tvgids[0].key).toBe('tvgids_1');
    expect(tvgids[0].custom_fields.tvgids).toBe('rtl_4,omroep_brabant');
    expect(tvgids[0].custom_fields.tvgidsmaxitems).toBe(8);
    expect(tvgids[0].custom_fields.tvgidsshowpast).toBe(true);
  });

  test('Widget Config hides legacy globals and keeps current widget controls', async ({
    page,
  }) => {
    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.addScriptTag({
      url: new URL('/js/widgeteditor.js', dashboardUrl).href,
    });
    await page.evaluate('DashticzWidgetEditor.open()');
    await expect(page.locator('#widgeteditorpopup')).toBeVisible();

    const cases = [
      {
        id: 'weather',
        hidden: ['owm-days', 'translate-windspeed'],
        visible: ['owm-api'],
      },
      {
        id: 'garbage',
        hidden: ['garbage-width'],
        visible: ['garbage-company'],
      },
      {
        id: 'secpanel',
        hidden: ['security-button-icons', 'security-panel-lock'],
        visible: [],
      },
      {
        id: 'map',
        hidden: ['gm-zoomlevel', 'gm-latitude', 'gm-longitude'],
        visible: ['gm-api'],
      },
      { id: 'moon', hidden: ['idx-moonpicture'], visible: [] },
    ];

    for (const item of cases) {
      await page.locator(`.we-config-btn[data-widget-id="${item.id}"]`).click();
      await expect(page.locator('#we-config-popup')).toBeVisible();
      for (const field of item.hidden) {
        await expect(page.locator(`#we-cfg-${field}`)).toHaveCount(0);
      }
      for (const field of item.visible) {
        await expect(page.locator(`#we-cfg-${field}`)).toBeVisible();
      }
      await page.locator('#we-config-popup .btn-secondary').click();
      await expect(page.locator('#we-config-popup')).toHaveCount(0);
    }

    await page.locator('.we-config-btn[data-widget-id="clock"]').click();
    await expect(page.locator('#we-config-popup')).toBeVisible();
    await page.locator('#we-cfg-clock-type').selectOption('flipclock');
    await expect(page.locator('#we-cfg-showSeconds')).toBeVisible();
    await page.locator('#we-cfg-clock-type').selectOption('stationclock');
    await expect(page.locator('#we-cfg-boss')).toBeVisible();
    await expect(page.locator('#we-cfg-secondhand')).toBeVisible();
  });

  test('Widget Config closes when OK is clicked while it is still opening', async ({
    page,
  }) => {
    // Bootstrap's Modal.hide() is a no-op while the modal is still fading
    // in, so an early OK click applied the settings but left the popup open
    // (the intermittent "Calendar Widget Config reloads a legacy single
    // icalurl safely" failure).
    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.addScriptTag({
      url: new URL('/js/widgeteditor.js', dashboardUrl).href,
    });
    await page.evaluate('DashticzWidgetEditor.open()');
    await expect(page.locator('#widgeteditorpopup')).toBeVisible();

    await page.evaluate(() => {
      document.querySelector('.we-config-btn[data-widget-id="clock"]').click();
      // The popup is built and shown synchronously, so it is still fading
      // in here: the earliest possible OK click.
      document.getElementById('we-cfg-ok-btn').click();
    });
    await expect(page.locator('#we-config-popup')).toHaveCount(0);
    await expect(page.locator('#widgeteditorpopup')).toBeVisible();
  });

  test('popup actions clicked while a popup is still opening are not lost', async ({
    page,
  }) => {
    // Each step below is clicked the moment its popup starts opening, while
    // Bootstrap still ignores Modal.hide(): the Add menu tile (simpleblock.js),
    // a device's cog while the Device Editor opens (the editor must close for
    // Device Config to appear, deviceeditor.js) and Device Config's own OK.
    // Before, each of them left its popup open and the chain stalled.
    let blocksRequest = null;
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['device_43'] = {idx: 43, width: 3, icon: 'fas fa-bolt'};
screens[1] = {
  layout: 'grid', gridColumns: 24, rowHeight: 20, gap: 5,
  blocks: [{key: 'device_43', grid: {x: 1, y: 1, w: 8, h: 5}}]
};
`,
      });
    });
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'early-click-token' }),
      })
    );
    await page.route('**/js/saveblocks.php*', async (route) => {
      blocksRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: ['device_43'] }),
      });
    });
    await page.route('**/js/savewidgets.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: [] }),
      })
    );
    await page.route('**/js/savegridlayout.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.locator('.screen1 .layouteditoricon').click();
    await expect(page.locator('body')).toHaveClass(/dle-active/);

    await page.evaluate(() => {
      const steps = [
        {
          selector:
            '#screeneditoraddpopup .dt-screeneditor-add-tile[data-add-action="device"]',
          click: (element) => element.click(),
        },
        {
          selector:
            '#deviceeditorpopup.show [data-order-key="device:43"] .de-config-btn',
          click: (element) => element.click(),
        },
        {
          selector: '#de-config-popup #de-config-ok',
          click: (element) => {
            document
              .querySelector('#de-config-popup [data-option="icon"]')
              .click();
            element.click();
          },
        },
      ];
      const observer = new MutationObserver(() => {
        const step = steps[0];
        const element = step && document.querySelector(step.selector);
        if (!element) return;
        steps.shift();
        if (!steps.length) observer.disconnect();
        step.click(element);
      });
      observer.observe(document.body, {
        attributes: true,
        attributeFilter: ['class'],
        childList: true,
        subtree: true,
      });
    });
    await page.locator('.screen1 .screeneditoraddicon').click();

    await expect(page.locator('#de-config-popup')).toHaveCount(0);
    await expect(page.locator('#screeneditoraddpopup')).toHaveCount(0);
    await expect(page.locator('#deviceeditorpopup')).toBeVisible();
    await page.locator('#de-save-btn').evaluate((button) => {
      button.disabled = false;
    });
    await page.locator('#de-save-btn').click();

    await expect.poll(() => blocksRequest).not.toBeNull();
    const device = blocksRequest.devices.find(
      (entry) => entry.key === 'device_43'
    );
    expect(device.icon).toBe('');
  });

  test('converts a Wizard column screen to a compact grid after confirmation', async ({
    page,
  }) => {
    let conversionRequest = null;
    await page.route('**/info.php?get=csrf', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'conversion-token' }),
      });
    });
    await page.route('**/js/savegridlayout.php*', async (route) => {
      conversionRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });
    await page.route('**/js/savecustomcss.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    const confirmation = page.waitForEvent('dialog');
    await page.locator('.screen1 .layouteditoricon').click();
    const dialog = await confirmation;
    expect(dialog.message()).toContain('24-column grid');
    await dialog.accept();

    await expect.poll(() => conversionRequest).not.toBeNull();
    expect(conversionRequest.gridColumns).toBe(24);
    expect(conversionRequest.rowHeight).toBe(20);
    expect(conversionRequest.items.length).toBeGreaterThan(10);
    const numericDevice = conversionRequest.items.find(
      (item) => item.create && item.create.idx === 43
    );
    expect(numericDevice.create.kind).toBe('device');
    expect(numericDevice.grid.x).toBeGreaterThanOrEqual(1);

    for (let i = 0; i < conversionRequest.items.length; i++) {
      for (let j = i + 1; j < conversionRequest.items.length; j++) {
        const left = conversionRequest.items[i].grid;
        const right = conversionRequest.items[j].grid;
        const overlaps =
          left.x < right.x + right.w &&
          left.x + left.w > right.x &&
          left.y < right.y + right.h &&
          left.y + left.h > right.y;
        expect(overlaps).toBe(false);
      }
    }
  });

  test('converts Custom to Wizard grid in one confirmed save', async ({
    page,
  }) => {
    let conversionRequest = null;
    let separateModeWrites = 0;
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body: (await response.text()) + `\nconfig['config_mode'] = 'custom';\n`,
      });
    });
    await page.route('**/info.php?get=csrf', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'mode-conversion-token' }),
      });
    });
    await page.route('**/js/savegridlayout.php*', async (route) => {
      conversionRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });
    await page.route('**/js/saveconfigmode.php*', async (route) => {
      separateModeWrites++;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.locator('.screen1 .configmodeicon').first().click();
    await expect(page.locator('#configmodepopup')).toBeVisible();
    await expect(
      page.locator('#configmodepopup .config-mode-btn[data-mode="custom"]')
    ).toHaveClass(/active/);
    await page
      .locator('#configmodepopup .config-mode-btn[data-mode="wizard"]')
      .click();
    await expect(page.locator('#configmodepopup')).toHaveCount(0);
    await expect(page.locator('#configmodewarningpopup')).toBeVisible();
    await expect(page.locator('#config-mode-warning-message')).toContainText(
      'Wizard'
    );
    await page.locator('#config-mode-warning-continue').click();

    await expect.poll(() => conversionRequest).not.toBeNull();
    expect(conversionRequest.configMode).toBe('wizard');
    expect(separateModeWrites).toBe(0);
  });

  test('warns before switching from Wizard to Custom', async ({ page }) => {
    let modeRequest = null;
    await page.route('**/info.php?get=csrf', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'custom-mode-token' }),
      });
    });
    await page.route('**/js/saveconfigmode.php*', async (route) => {
      modeRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    const modeIcon = page.locator('.screen1 .configmodeicon').first();
    const customTile = page.locator(
      '#configmodepopup .config-mode-btn[data-mode="custom"]'
    );

    await modeIcon.click();
    await customTile.click();
    await expect(page.locator('#configmodewarningpopup')).toBeVisible();
    await expect(page.locator('#config-mode-warning-message')).toContainText(
      'Custom'
    );
    await page.locator('#configmodewarningpopup .btn-secondary').click();
    await expect(page.locator('#configmodewarningpopup')).toHaveCount(0);
    expect(modeRequest).toBeNull();

    await modeIcon.click();
    await customTile.click();
    await expect(page.locator('#configmodewarningpopup')).toBeVisible();
    await page.locator('#config-mode-warning-continue').click();
    await expect.poll(() => modeRequest).toEqual({ config_mode: 'custom' });
  });

  test('creates an empty Wizard grid from a clean configuration', async ({
    page,
  }) => {
    let conversionRequest = null;
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks = {};
columns = {};
screens = {};
config['config_mode'] = 'custom';
config['auto_positioning'] = 0;
`,
      });
    });
    await page.route('**/info.php?get=csrf', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'empty-wizard-token' }),
      });
    });
    await page.route('**/js/savegridlayout.php*', async (route) => {
      conversionRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blocks: [] }),
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.locator('.screen1 .configmodeicon').first().click();
    await page
      .locator('#configmodepopup .config-mode-btn[data-mode="wizard"]')
      .click();
    await expect(page.locator('#configmodewarningpopup')).toBeVisible();
    await page.locator('#config-mode-warning-continue').click();

    await expect.poll(() => conversionRequest).not.toBeNull();
    expect(conversionRequest.screen).toBe(1);
    expect(conversionRequest.configMode).toBe('wizard');
    expect(conversionRequest.items).toEqual([]);
    expect(conversionRequest.gridColumns).toBe(24);
  });

  test('converts legacy Standby columns to the same Wizard grid', async ({
    page,
  }) => {
    let conversionRequest = null;
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
var columns_standby = {};
columns_standby[1] = {blocks: ['tc1', 'tc2'], width: 12};
`,
      });
    });
    await page.route('**/info.php?get=csrf', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'standby-conversion-token' }),
      });
    });
    await page.route('**/js/savegridlayout.php*', async (route) => {
      conversionRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page
      .locator('.screen1 .dt-screen-btn[data-screen="standby"]')
      .first()
      .click();
    await expect(page.locator('.screenstandby')).toBeVisible();
    await page.mouse.move(10, 10);
    await expect(
      page.locator('.screenstandby .layouteditoricon')
    ).toBeVisible();

    const confirmation = page.waitForEvent('dialog');
    await page.locator('.screenstandby .layouteditoricon').click();
    const dialog = await confirmation;
    expect(dialog.message()).toContain('24-column grid');
    await dialog.accept();

    await expect.poll(() => conversionRequest).not.toBeNull();
    expect(conversionRequest.screen).toBe('standby');
    expect(conversionRequest.items).toHaveLength(2);
    expect(conversionRequest.items.every((item) => item.clone === true)).toBe(
      true
    );
    expect(conversionRequest.items[0].grid.x).toBeGreaterThanOrEqual(1);
    expect(conversionRequest.items[0].grid.w).toBeGreaterThanOrEqual(1);
  });

  test('renders a configured Standby grid', async ({ page }) => {
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['tc1'].grid = {x: 2, y: 2, w: 8, h: 3};
blocks['tc2'].grid = {x: 12, y: 1, w: 10, h: 5};
var standby_screen = {
  layout: 'grid',
  gridColumns: 24,
  rowHeight: 40,
  gap: 5,
  mobileLayout: 'stack',
  blocks: ['tc1', 'tc2']
};
`,
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page
      .locator('.screen1 .dt-screen-btn[data-screen="standby"]')
      .first()
      .click();

    const standbyGrid = page.locator(
      '.screenstandby.dt-grid-screen > .dt-grid-layout'
    );
    await expect(standbyGrid).toHaveCSS('display', 'grid');
    await expect(standbyGrid).toHaveCSS('--dt-grid-row-height', '20px');
    await expect(standbyGrid.locator('[data-grid-block="tc1"]')).toHaveCSS(
      'grid-column-start',
      '2'
    );
    await expect(standbyGrid.locator('[data-grid-block="tc2"]')).toHaveCSS(
      'grid-row-end',
      'span 10'
    );
    const standbyScreen = page.locator('.screenstandby');
    await expect(standbyScreen).toHaveCSS('position', 'fixed');
    await expect(standbyScreen).toHaveCSS('background-size', 'cover');
    const standbyBox = await standbyScreen.boundingBox();
    expect(standbyBox.width).toBeLessThanOrEqual(page.viewportSize().width);
    expect(standbyBox.height).toBeLessThanOrEqual(page.viewportSize().height);
  });

  test('Layout Editor device config popup preserves grid positions and custom blocks', async ({
    page,
  }) => {
    let gridRequest = null;
    let blocksRequest = null;
    let widgetsRequest = null;
    let customCssWrites = 0;
    let columnSaves = 0;
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['tc1'].grid = {x: 2, y: 2, w: 6, h: 3};
blocks['grid_text'] = {
  type: 'blocktitle',
  title: 'Keep me',
  c: {legacy: true},
  emptyObject: {},
  emptyArray: [],
  unknownOption: {enabled: true},
  text_alignment: 'center',
  grid: {x: 10, y: 5, w: 8, h: 2}
};
screens[1] = {
  layout: 'grid',
  gridColumns: 24,
  rowHeight: 20,
  gap: 5,
  mobileLayout: 'stack',
  blocks: ['tc1', 'grid_text']
};
`,
      });
    });
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'device-grid-token' }),
      })
    );
    await page.route('**/js/saveblocks.php*', async (route) => {
      blocksRequest = route.request().postDataJSON();
      expect(route.request().postDataJSON().blocksOnly).toBe(true);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: ['s5', 'grid_text'] }),
      });
    });
    await page.route('**/js/savewidgets.php*', async (route) => {
      const payload = route.request().postDataJSON();
      widgetsRequest = payload;
      expect(payload.blocksOnly).toBe(true);
      expect(payload.widgets).toEqual([]);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: [] }),
      });
    });
    await page.route('**/js/savecustomcss.php*', async (route) => {
      customCssWrites++;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });
    await page.route('**/js/savelayout.php*', async (route) => {
      columnSaves++;
      await route.fulfill({ status: 500, body: '{}' });
    });
    await page.route('**/js/savegridlayout.php*', async (route) => {
      gridRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    // grid_text defines no `icon` property at all (legacy/custom-mode style) -
    // absence of the property must render as a clean separator with no icon,
    // not the runtime default fa-divide (#169).
    await expect(
      page.locator('[data-grid-block="grid_text"] .col-icon .fa-divide')
    ).toHaveCount(0);
    await page.locator('.screen1 .layouteditoricon').click();
    await expect(page.locator('body')).toHaveClass(/dle-active/);
    const separatorOverlay = page.locator(
      '[data-grid-block="grid_text"] .dle-overlay'
    );
    await expect(separatorOverlay.locator('.dle-drag-icon')).toHaveCount(0);
    await expect(separatorOverlay.locator('.dle-config-button')).toHaveCount(1);
    for (const control of ['.dle-config-button', '.dle-remove-button']) {
      await expect(separatorOverlay.locator(control)).toHaveCSS(
        'width',
        '32px'
      );
      await expect(separatorOverlay.locator(control)).toHaveCSS(
        'height',
        '32px'
      );
    }
    await separatorOverlay.locator('.dle-config-button').click();
    await expect(page.locator('#de-config-popup')).toBeVisible();
    await expect(page.locator('#deviceeditorpopup')).toBeHidden();
    // Icon + Title (configOptions for a separator/title block) plus
    // button.js's injected Background toggle (#170), which reuses
    // .de-config-option for its shared active-state look (#195).
    await expect(page.locator('.de-config-option')).toHaveCount(3);
    // grid_text has no icon and renders none (#169, asserted above), so its
    // Icon option opens off - reading it as on made any save add
    // fas fa-divide to the separator. Turning it on offers that default.
    await expect(page.locator('[data-option="icon"]')).not.toHaveClass(
      /active/
    );
    await expect(page.locator('[data-option="show_title"]')).toHaveClass(
      /active/
    );
    await expect(page.locator('[data-dt-no-background]')).toHaveClass(/active/);
    const separatorIconRow = page.locator('.de-icon-field-row');
    await expect(separatorIconRow).toBeHidden();
    await page.locator('[data-option="icon"]').click();
    await expect(page.locator('[data-option="icon"]')).toHaveClass(/active/);
    await expect(separatorIconRow).toBeVisible();
    await expect(separatorIconRow.locator('.de-custom-field-name')).toHaveValue(
      'icon'
    );
    await expect(
      separatorIconRow.locator('.de-custom-field-setting')
    ).toHaveValue('fas fa-divide');
    await separatorIconRow.locator('.de-icon-source').selectOption('image');
    await expect(
      separatorIconRow.locator('.de-custom-field-setting')
    ).toHaveValue('');
    await expect(
      separatorIconRow.locator('.de-custom-field-setting')
    ).toHaveAttribute('placeholder', 'custom/icon.png');
    await separatorIconRow.locator('.de-icon-source').selectOption('icon');
    await expect(
      separatorIconRow.locator('.de-custom-field-setting')
    ).toHaveValue('fas fa-divide');
    await separatorIconRow.locator('.de-custom-field-remove').click();
    await expect(separatorIconRow).toHaveCount(0);
    await expect(page.locator('[data-option="icon"]')).not.toHaveClass(
      /active/
    );
    // Icon is now a plain toggle button (#195), not a checkbox.
    await page.locator('[data-option="icon"]').click();
    await expect(page.locator('[data-option="icon"]')).toHaveClass(/active/);
    await expect(separatorIconRow).toBeVisible();
    await page.locator('[data-option="icon"]').click();
    await expect(page.locator('[data-option="icon"]')).not.toHaveClass(
      /active/
    );
    await expect(separatorIconRow).toBeHidden();
    await expect(page.locator('.de-custom-field-name').first()).toHaveValue(
      'title'
    );
    await expect(page.locator('.de-custom-field-setting').first()).toHaveValue(
      'Keep me'
    );
    await expect(
      page.locator(
        '.de-custom-field-row:not(.de-icon-field-row) .de-custom-field-name'
      )
    ).toHaveCount(4);
    expect(
      await page
        .locator('.de-custom-field-name')
        .evaluateAll((inputs) => inputs.map((input) => input.value))
    ).not.toContain('c');
    await page.locator('.de-custom-field-add').first().click();
    await page.locator('.de-custom-field-name').nth(1).fill('Layout');
    await page.locator('.de-custom-field-setting').nth(1).fill('1');
    await page.locator('.de-custom-field-add').nth(1).click();
    await expect(
      page.locator('.de-custom-field-row:not(.de-icon-field-row)')
    ).toHaveCount(6);
    await page.locator('.de-custom-field-name').nth(2).fill('Classes');
    await page.locator('.de-custom-field-setting').nth(2).fill('["wide"]');
    await page.locator('#de-config-ok').click();

    // openLayoutConfig() persists this one popup's confirmed change by itself
    // (blocksOnly) and never builds the full Device Editor as a detour - the
    // Layout Editor this popup was opened from stays open, untouched,
    // underneath it the whole time.
    await expect(page.locator('#de-config-popup')).toBeHidden();
    await expect(page.locator('#deviceeditorpopup')).toHaveCount(0);
    await expect(page.locator('body')).toHaveClass(/dle-active/);
    await expect(separatorOverlay.locator('.dle-config-button')).toHaveCount(1);

    await expect.poll(() => blocksRequest).not.toBeNull();
    // tc1 is a scene ('s5') under its own key: it is saved as a Custom
    // device and keeps that key and its settings, instead of being renamed
    // to the bare 's5' device key.
    expect(blocksRequest.devices).toEqual([
      {
        kind: 'custom',
        key: 'tc1',
        idx: 's5',
        width: 2,
        title: 'Tuin',
        icon: 'fas fa-car',
        hide_data: true,
        last_update: false,
        switch: false,
      },
      {
        kind: 'title',
        key: 'grid_text',
        title: 'Keep me',
        width: 12,
        icon: '',
        custom_fields: {
          c: { legacy: true },
          layout: 1,
          classes: ['wide'],
          emptyObject: { __dashticz_empty_object__: true },
          emptyArray: [],
          unknownOption: { enabled: true },
        },
      },
    ]);
    // Confirming a single device's config from the Layout Editor must never
    // touch anything layout-related: no widgets save, no grid/column layout
    // save, no custom.css rewrite. Grid positions for both blocks - including
    // the untouched tc1 device - are left exactly as the Layout Editor still
    // holds them, not re-derived from a stale pre-edit snapshot.
    expect(widgetsRequest).toBeNull();
    expect(gridRequest).toBeNull();
    expect(columnSaves).toBe(0);
    expect(customCssWrites).toBe(0);
  });

  test('HTML blocks show the config cog (not a remove-only control) and each opens its own config (#168)', async ({
    page,
  }) => {
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['html_a'] = {
  htmlfile: 'a.html',
  title: 'HTML A',
  grid: {x: 1, y: 1, w: 6, h: 4}
};
blocks['html_b'] = {
  htmlfile: 'b.html',
  title: 'HTML B',
  grid: {x: 8, y: 1, w: 6, h: 4}
};
screens[1] = {
  layout: 'grid',
  gridColumns: 24,
  rowHeight: 20,
  gap: 5,
  mobileLayout: 'stack',
  blocks: ['html_a', 'html_b']
};
`,
      });
    });
    await page.route('**/custom/a.html', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: 'A content',
      })
    );
    await page.route('**/custom/b.html', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: 'B content',
      })
    );
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'html-grid-token' }),
      })
    );
    await page.route('**/js/saveblocks.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          blockKeys: ['html_a', 'html_b'],
        }),
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.locator('.screen1 .layouteditoricon').click();
    await expect(page.locator('body')).toHaveClass(/dle-active/);

    const htmlAOverlay = page.locator(
      '[data-grid-block="html_a"] .dle-overlay'
    );
    const htmlBOverlay = page.locator(
      '[data-grid-block="html_b"] .dle-overlay'
    );

    // Both HTML blocks must show the normal configuration cog - not the
    // generic drag control an unconfigurable block gets - so the settings
    // control is never mistaken for a remove/close action (#168).
    for (const overlay of [htmlAOverlay, htmlBOverlay]) {
      await expect(overlay.locator('.dle-drag-icon')).toHaveCount(0);
      await expect(overlay.locator('.dle-config-button')).toHaveCount(1);
      await expect(overlay.locator('.dle-config-button .fa-cog')).toHaveCount(
        1
      );
      // The remove control stays available and separate from the cog.
      await expect(overlay.locator('.dle-remove-button')).toHaveCount(1);
    }

    // Clicking the cog on html_a must open that exact block's configuration.
    await htmlAOverlay.locator('.dle-config-button').click();
    await expect(page.locator('#de-config-popup')).toBeVisible();
    await expect(page.locator('#de-config-popup .modal-title')).toContainText(
      'HTML A'
    );
    await page.locator('#de-config-popup .modal-footer .btn-secondary').click();
    await expect(page.locator('#de-config-popup')).toBeHidden();

    // Clicking the cog on html_b (a second HTML block on the same dashboard)
    // must open its own configuration, not html_a's.
    await htmlBOverlay.locator('.dle-config-button').click();
    await expect(page.locator('#de-config-popup')).toBeVisible();
    await expect(page.locator('#de-config-popup .modal-title')).toContainText(
      'HTML B'
    );
    await page.locator('#de-config-popup .modal-footer .btn-secondary').click();
    await expect(page.locator('#de-config-popup')).toBeHidden();
  });

  test('a TVgids grid tile keeps its config cog in the Layout Editor', async ({
    page,
  }) => {
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['tvgids_1'] = {
  tvgids: 'npo_1,rtl_4',
  title: 'TVgids',
  grid: {x: 1, y: 1, w: 24, h: 10}
};
screens[1] = {
  layout: 'grid',
  gridColumns: 24,
  rowHeight: 20,
  gap: 5,
  mobileLayout: 'stack',
  blocks: ['tvgids_1']
};
`,
      });
    });
    await page.route('**/vendor/dashticz/tvgids/index.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          channels: [
            { id: 'npo_1', name: 'NPO 1', programmes: [] },
            { id: 'rtl_4', name: 'RTL 4', programmes: [] },
          ],
        }),
      })
    );
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'tvgids-grid-token' }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await expect(
      page.locator('[data-grid-block="tvgids_1"] .tvgids-channel')
    ).toHaveCount(2);
    await page.locator('.screen1 .layouteditoricon').click();
    await expect(page.locator('body')).toHaveClass(/dle-active/);

    const overlay = page.locator('[data-grid-block="tvgids_1"] .dle-overlay');
    await expect(overlay.locator('.dle-config-button .fa-cog')).toHaveCount(1);
    await overlay.locator('.dle-config-button').click();
    const popup = page.locator('#de-config-popup');
    await expect(popup).toBeVisible();
    await expect(
      popup.locator('.de-tvgids-tile[data-channel="rtl_4"] .de-tvgids-order')
    ).toHaveText('2');
    await popup.locator('.modal-footer .btn-secondary').click();
    await expect(popup).toBeHidden();
  });

  test('the remove button asks for confirmation before deleting a tile', async ({
    page,
  }) => {
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['grid_dial'] = {
  idx: 1247,
  type: 'dial',
  grid: {x: 1, y: 1, w: 8, h: 8}
};
screens[1] = {
  layout: 'grid',
  gridColumns: 24,
  rowHeight: 20,
  gap: 5,
  blocks: ['grid_dial']
};
`,
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.locator('.screen1 .layouteditoricon').click();
    await expect(page.locator('body')).toHaveClass(/dle-active/);

    const gridItem = page.locator('[data-grid-block="grid_dial"]');
    const removeButton = gridItem.locator('.dle-overlay .dle-remove-button');

    // Dismissing the confirmation must leave the tile exactly in place.
    let dialogMessage = null;
    page.once('dialog', (dialog) => {
      dialogMessage = dialog.message();
      dialog.dismiss();
    });
    await removeButton.click();
    await expect.poll(() => dialogMessage).not.toBeNull();
    expect(dialogMessage).toMatch(/remove this tile/i);
    await expect(gridItem).toHaveCount(1);

    // Accepting the confirmation removes the tile, same as before this
    // confirmation step existed.
    page.once('dialog', (dialog) => dialog.accept());
    await removeButton.click();
    await expect(gridItem).toHaveCount(0);
  });

  test('separator image replaces a stale explicit icon', async ({ page }) => {
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['grid_image_separator'] = {
  type: 'blocktitle',
  title: 'Lightschakelaars',
  icon: 'fas fa-divide',
  image: 'custom/power.png',
  grid: {x: 1, y: 1, w: 10, h: 3}
};
screens[1] = {
  layout: 'grid', gridColumns: 24, rowHeight: 20, gap: 5,
  mobileLayout: 'stack', blocks: ['grid_image_separator']
};
`,
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);

    const separator = page.locator('[data-grid-block="grid_image_separator"]');
    await expect(separator.locator('.col-icon em')).toHaveCount(0);
    await expect(separator.locator('.col-icon img')).toHaveCount(1);
    await expect(separator.locator('.col-icon img')).toHaveAttribute(
      'src',
      'img/custom/power.png'
    );
  });

  test('Device Editor opens full Widget Config and preserves typed widget fields', async ({
    page,
  }) => {
    let widgetRequest = null;
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['grid_weather'] = {
  type: 'weather', widget_provider: 'openweather', title: 'Forecast',
  icon: 'fas fa-cloud', hide_data: true, last_update: true,
  c: 'legacy-grid', emptyObject: {}, emptyArray: [],
  futureOption: {enabled: true}, grid: {x: 2, y: 2, w: 8, h: 4}
};
config['owm_days'] = 1;
config['translate_windspeed'] = 0;
config['garbage_width'] = 9;
config['security_button_icons'] = 1;
config['security_panel_lock'] = 2;
config['gm_zoomlevel'] = 11;
config['gm_latitude'] = '52.1';
config['gm_longitude'] = '5.1';
config['idx_moonpicture'] = '817';
screens[1] = {
  layout: 'grid', gridColumns: 24, rowHeight: 20, gap: 5,
  mobileLayout: 'stack', blocks: ['grid_weather']
};
`,
      });
    });
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'widget-from-device-token' }),
      })
    );
    await page.route('**/js/listcustomicons.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          images: [
            'custom/door.png',
            'custom/garage.png',
            'custom/light.png',
            'custom/motion.png',
            'custom/weather.png',
            'custom/window.png',
            'custom/z-wave.png',
          ],
        }),
      })
    );
    await page.route('**/js/saveblocks.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: [] }),
      })
    );
    await page.route('**/js/savewidgets.php*', async (route) => {
      widgetRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: ['grid_weather'] }),
      });
    });
    await page.route('**/js/savegridlayout.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    expect(await page.evaluate(() => blocks.grid_weather.c)).toBe(
      'legacy-grid'
    );
    await openDeviceEditorFromScreenEditor(page);
    await page
      .locator('[data-order-key="widget:weather"] .de-config-btn')
      .click();
    await expect(page.locator('#we-config-popup')).toBeVisible();
    // OpenWeather is the only weather provider: no provider selector.
    await expect(page.locator('#we-cfg-owm-api')).toBeVisible();
    await expect(page.locator('#we-cfg-weather-provider')).toHaveCount(0);

    for (const option of ['icon', 'show_title']) {
      await expect(
        page.locator(`[data-block-option="${option}"]`)
      ).toHaveAttribute('aria-pressed', 'true');
    }
    await expect(page.locator('[data-block-option="hide_data"]')).toHaveCount(
      0
    );
    await expect(page.locator('[data-block-option="last_update"]')).toHaveCount(
      0
    );
    await expect(
      page.getByText('Custom fields', { exact: true })
    ).toBeVisible();
    await expect(page.locator('[data-block-option="icon"]')).toHaveCSS(
      'min-width',
      '72px'
    );
    await expect(page.locator('.we-custom-field-name').first()).toHaveValue(
      'title'
    );
    await expect(page.locator('.we-custom-field-setting').first()).toHaveValue(
      'Forecast'
    );
    const widgetIconRow = page.locator('.we-icon-field-row');
    await expect(widgetIconRow).toBeVisible();
    await expect(widgetIconRow.locator('.we-custom-field-name')).toHaveValue(
      'icon'
    );
    await expect(widgetIconRow.locator('.we-custom-field-setting')).toHaveValue(
      'fas fa-cloud'
    );
    await widgetIconRow.locator('.we-custom-field-remove').click();
    await expect(widgetIconRow).toHaveCount(0);
    await expect(page.locator('[data-block-option="icon"]')).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    await page.locator('[data-block-option="icon"]').click();
    await expect(widgetIconRow).toBeVisible();
    await widgetIconRow.locator('.we-icon-source').selectOption('image');
    await expect(widgetIconRow.locator('.we-custom-field-setting')).toHaveValue(
      ''
    );
    await expect(
      widgetIconRow.locator('.we-custom-field-setting')
    ).toHaveAttribute('placeholder', 'custom/icon.png');
    await widgetIconRow.locator('.we-custom-field-setting').click();
    const customImageGrid = widgetIconRow.locator('.dt-custom-image-grid');
    await expect(
      widgetIconRow.locator('.dt-custom-image-picker')
    ).toBeVisible();
    await expect(
      customImageGrid.locator('.dt-custom-image-option')
    ).toHaveCount(7);
    expect(
      await customImageGrid.evaluate(
        (grid) => getComputedStyle(grid).gridTemplateColumns.split(' ').length
      )
    ).toBe(6);
    await customImageGrid
      .locator('.dt-custom-image-option[data-image-path="custom/weather.png"]')
      .click();
    await expect(widgetIconRow.locator('.we-custom-field-setting')).toHaveValue(
      'custom/weather.png'
    );
    await expect(widgetIconRow.locator('.dt-custom-image-picker')).toBeHidden();
    expect(
      await page
        .locator('.we-custom-field-name')
        .evaluateAll((inputs) => inputs.map((input) => input.value))
    ).not.toContain('c');
    await page
      .locator('.we-custom-field-setting')
      .first()
      .fill('Forecast changed');
    await page.locator('#we-cfg-ok-btn').click();
    await expect(page.locator('#deviceeditorpopup')).toBeVisible();
    await page.locator('#de-save-btn').evaluate((button) => {
      button.disabled = false;
    });
    await page.locator('#de-save-btn').click();

    await expect.poll(() => widgetRequest).not.toBeNull();
    const savedWidget = widgetRequest.widgets[0];
    expect(savedWidget.title).toBe('Forecast changed');
    expect(savedWidget).not.toHaveProperty('icon');
    expect(savedWidget.hide_data).toBe(true);
    expect(savedWidget.last_update).toBe(true);
    expect(savedWidget.custom_fields.c).toBe('legacy-grid');
    expect(savedWidget.custom_fields.emptyObject).toEqual({
      __dashticz_empty_object__: true,
    });
    expect(savedWidget.custom_fields.emptyArray).toEqual([]);
    expect(savedWidget.custom_fields.futureOption).toEqual({ enabled: true });
    expect(savedWidget.custom_fields.image).toBe('custom/weather.png');
    expect(widgetRequest.settings).not.toHaveProperty('security_panel_lock');
    expect(await page.evaluate(() => settings.security_panel_lock)).toBe(2);
  });

  test('Calendar Widget Config manages named sources without dropping calendar options', async ({
    page,
  }) => {
    let widgetRequest = null;
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['grid_calendar_sources'] = {
  type: 'calendar', title: 'Family agenda', layout: 2,
  icalurl: {
    Personal: {ics: 'https://calendar.test/personal.ics', color: 'blue'},
    Business: {ics: 'https://calendar.test/business.ics', color: 'purple'}
  },
  holidayurl: 'https://calendar.test/holidays.ics', maxitems: 100,
  weeks: 5, lastweek: true, isoweek: false, width: 12,
  c: 'legacy-calendar-grid', futureCalendarOption: {enabled: true},
  grid: {x: 1, y: 1, w: 24, h: 8}
};
screens[1] = {
  layout: 'grid', gridColumns: 24, rowHeight: 20, gap: 5,
  mobileLayout: 'stack', blocks: ['grid_calendar_sources']
};
`,
      });
    });
    await page.route(/\/ical\/index\.php\?/, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '{}',
      })
    );
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'calendar-widget-token' }),
      })
    );
    await page.route('**/js/saveblocks.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: [] }),
      })
    );
    await page.route('**/js/savewidgets.php*', async (route) => {
      widgetRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          blockKeys: ['grid_calendar_sources'],
        }),
      });
    });
    await page.route('**/js/savegridlayout.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await openDeviceEditorFromScreenEditor(page);
    await page
      .locator('[data-order-key="widget:calendar"] .de-config-btn')
      .click();
    await expect(page.locator('#we-config-popup')).toBeVisible();
    await expect(page.locator('.we-calendar-row')).toHaveCount(2);
    await expect(page.locator('.we-calendar-name').nth(0)).toHaveValue(
      'Personal'
    );
    await expect(page.locator('.we-calendar-url').nth(1)).toHaveValue(
      'https://calendar.test/business.ics'
    );

    await page
      .locator('.we-calendar-url')
      .nth(0)
      .fill('https://calendar.test/personal-new.ics');
    await page.locator('.we-calendar-color').nth(0).fill('#ff0000');
    await page.locator('#we-calendar-add').click();
    await page.locator('.we-calendar-name').nth(2).fill('Family');
    await page
      .locator('.we-calendar-url')
      .nth(2)
      .fill('https://calendar.test/family.ics');
    await page.locator('.we-calendar-color').nth(2).fill('#008000');
    await page.locator('.we-calendar-remove').nth(1).click();
    await expect(page.locator('.we-calendar-row')).toHaveCount(2);
    await page.locator('#we-cfg-ok-btn').click();

    await expect(page.locator('#deviceeditorpopup')).toBeVisible();
    await page
      .locator('[data-order-key="widget:calendar"] .de-config-btn')
      .click();
    await expect(page.locator('.we-calendar-row')).toHaveCount(2);
    await expect(page.locator('.we-calendar-name').nth(0)).toHaveValue(
      'Personal'
    );
    await expect(page.locator('.we-calendar-name').nth(1)).toHaveValue(
      'Family'
    );
    await page.locator('#we-cfg-ok-btn').click();
    await expect(page.locator('#deviceeditorpopup')).toBeVisible();
    await page.locator('#de-save-btn').evaluate((button) => {
      button.disabled = false;
    });
    await page.locator('#de-save-btn').click();

    await expect.poll(() => widgetRequest).not.toBeNull();
    const calendar = widgetRequest.widgets[0];
    expect(calendar.icalurl).toEqual({
      Personal: {
        ics: 'https://calendar.test/personal-new.ics',
        color: '#ff0000',
      },
      Family: {
        ics: 'https://calendar.test/family.ics',
        color: '#008000',
      },
    });
    expect(calendar.maxitems).toBe(100);
    expect(calendar.width).toBe(12);
    expect(calendar.custom_fields).toMatchObject({
      layout: 2,
      holidayurl: 'https://calendar.test/holidays.ics',
      weeks: 5,
      lastweek: true,
      isoweek: false,
      c: 'legacy-calendar-grid',
      futureCalendarOption: { enabled: true },
    });
    expect(calendar.icalurl.Business).toBeUndefined();
  });

  test('Calendar Widget Config reloads a legacy single icalurl safely', async ({
    page,
  }) => {
    let widgetRequest = null;
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['single_calendar'] = {
  type: 'calendar', title: 'Single agenda',
  icalurl: 'https://calendar.test/single.ics',
  holidayurl: 'https://calendar.test/holidays.ics', maxitems: 25,
  weeks: 4, lastweek: false, isoweek: true, width: 8,
  grid: {x: 1, y: 1, w: 16, h: 6}
};
screens[1] = {
  layout: 'grid', gridColumns: 24, rowHeight: 20, gap: 5,
  mobileLayout: 'stack', blocks: ['single_calendar']
};
`,
      });
    });
    await page.route(/\/ical\/index\.php\?/, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '{}',
      })
    );
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'single-calendar-token' }),
      })
    );
    await page.route('**/js/savewidgets.php*', async (route) => {
      widgetRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: ['single_calendar'] }),
      });
    });
    await page.route('**/js/savegridlayout.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await openWidgetEditorFromScreenEditor(page);
    await page.locator('.we-config-btn[data-widget-id="calendar"]').click();
    await expect(page.locator('.we-calendar-row')).toHaveCount(1);
    await expect(page.locator('.we-calendar-name')).toHaveValue('Calendar');
    await expect(page.locator('.we-calendar-url')).toHaveValue(
      'https://calendar.test/single.ics'
    );
    await expect(page.locator('.we-calendar-color')).toHaveAttribute(
      'data-calendar-color-value',
      'white'
    );
    await page.locator('#we-cfg-ok-btn').click();
    await expect(page.locator('#we-config-popup')).toHaveCount(0);
    await expect(page.locator('#widgeteditorpopup')).toBeVisible();
    await page.locator('#we-save-btn').click();

    await expect.poll(() => widgetRequest).not.toBeNull();
    const calendar = widgetRequest.widgets[0];
    expect(calendar.icalurl).toEqual({
      Calendar: {
        ics: 'https://calendar.test/single.ics',
        color: 'white',
      },
    });
    expect(calendar.maxitems).toBe(25);
    expect(calendar.width).toBe(8);
    expect(calendar.custom_fields).toMatchObject({
      holidayurl: 'https://calendar.test/holidays.ics',
      weeks: 4,
      lastweek: false,
      isoweek: true,
    });
  });

  test('calendar runtime fetches a named icalurl object containing one source', async ({
    page,
  }) => {
    const calendarUrls = [];
    const calendarRequests = [];
    page.on('request', (request) => {
      if (request.url().includes('ical')) calendarRequests.push(request.url());
    });
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['one_named_calendar'] = {
  type: 'calendar',
  icalurl: {
    Personal: {ics: 'https://calendar.test/one-object.ics', color: 'blue'}
  },
  grid: {x: 1, y: 1, w: 12, h: 6}
};
screens[1] = {
  layout: 'grid', gridColumns: 24, rowHeight: 20, gap: 5,
  mobileLayout: 'stack', blocks: ['one_named_calendar']
};
`,
      });
    });
    await page.route(/\/ical\/index\.php\?/, async (route) => {
      calendarUrls.push(new URL(route.request().url()).searchParams.get('url'));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '{}',
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.evaluate(() => {
      window.prepareCalendar(
        {
          block: window.blocks.one_named_calendar,
          mountPoint: '[data-grid-block="one_named_calendar"]',
        },
        'one_named_calendar_runtime_test'
      );
    });
    await expect.poll(() => calendarRequests).not.toHaveLength(0);
    await expect
      .poll(() => calendarUrls)
      .toContain('https://calendar.test/one-object.ics');
    await expect(
      page.locator('[data-grid-block="one_named_calendar"] .calendar')
    ).toBeVisible();
  });

  test('Theme panel identifies the active custom stylesheet', async ({
    page,
  }) => {
    await page.route('**/tests/custom.pw.css*', (route) =>
      route.fulfill({ status: 404, body: '' })
    );
    await page.route('**/tests/custom.css*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'text/css',
        body: '/* existing custom stylesheet */\n.user-rule { color: red; }',
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.mouse.move(10, 10);
    await page.getByRole('button', { name: 'Open settings' }).first().click();
    await expect(page.locator('#settingspopup')).toBeVisible();
    await page.locator('[data-settings-category="theme"]').click();
    const notice = page.locator('[data-custom-css-notice]');
    await expect(notice).toBeVisible();
    await expect(notice).toContainText('tests/custom.css');
    await expect(notice).toHaveCSS('border-top-width', '2px');
  });

  test('Widget settings only show tiles with supported global settings', async ({
    page,
  }) => {
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `\nconfig['config_mode'] = 'custom';\nconfig['security_panel_lock'] = 2;\n`,
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await page.mouse.move(10, 10);
    await page.getByRole('button', { name: 'Open settings' }).first().click();
    await expect(page.locator('#settingspopup')).toBeVisible();
    await expect(page.locator('.settings-back')).toBeHidden();
    await page.locator('[data-settings-category="widgets"]').click();
    const settingsBack = page.locator('.settings-back');
    const settingsClose = page
      .locator('.settings-footer-actions [data-bs-dismiss="modal"]')
      .first();
    await expect(settingsBack).toBeVisible();
    await expect(settingsBack).toHaveClass(/btn-secondary/);
    await expect(settingsClose).toHaveClass(/btn-secondary/);
    const [backBox, closeBox] = await Promise.all([
      settingsBack.boundingBox(),
      settingsClose.boundingBox(),
    ]);
    expect(backBox.x + backBox.width).toBeLessThanOrEqual(closeBox.x);

    for (const widgetId of [
      'publictransport',
      'alarmmeldingen',
      'camera',
      'moon',
    ]) {
      await expect(
        page.locator(`.settings-widget-tile[data-widget-id="${widgetId}"]`)
      ).toHaveCount(0);
    }
    await expect(
      page.locator('.settings-widget-tile[data-widget-id="secpanel"]')
    ).toBeVisible();
    await page
      .locator('.settings-widget-tile[data-widget-id="secpanel"]')
      .click();
    await expect(page.locator('#setting-security_panel_lock')).toBeVisible();
    await expect(page.locator('#setting-security_panel_lock')).toHaveValue('2');
    await expect(
      page.locator('#setting-security_panel_lock option')
    ).toHaveCount(3);
    await expect(
      page.locator('#setting-security_panel_lock option').nth(0)
    ).toHaveAttribute('value', '0');
    await expect(
      page.locator('#setting-security_panel_lock option').nth(1)
    ).toHaveAttribute('value', '1');
    await expect(
      page.locator('#setting-security_panel_lock option').nth(2)
    ).toHaveAttribute('value', '2');
    await expect(page.locator('#setting-security_button_icons')).toHaveCount(0);
    await settingsBack.click();
    await expect(
      page.locator('.settings-widget-tile[data-widget-id="map"]')
    ).toBeVisible();
    await page.locator('.settings-widget-tile[data-widget-id="map"]').click();
    for (const setting of [
      'gm_api',
      'gm_zoomlevel',
      'gm_latitude',
      'gm_longitude',
    ]) {
      await expect(page.locator(`#setting-${setting}`)).toBeVisible();
    }
    await settingsBack.click();
    await expect(
      page.locator('.settings-widget-tile[data-widget-id="clock"]')
    ).toBeVisible();
    await page.locator('.settings-widget-tile[data-widget-id="clock"]').click();
    for (const setting of [
      'boss_stationclock',
      'hide_seconds',
      'hide_seconds_stationclock',
    ]) {
      await expect(page.locator(`#setting-${setting}`)).toHaveCount(1);
    }
    await settingsBack.click();
    await page
      .locator('.settings-widget-tile[data-widget-id="calendar"]')
      .click();
    await expect(page.locator('label[for="setting-calendarurl"]')).toHaveText(
      'Full calendar link'
    );
    await expect(
      page
        .locator('#setting-calendarurl')
        .locator('xpath=ancestor::div[contains(@class,"settings-row")]')
        .locator('.settings-help')
    ).toHaveAttribute(
      'aria-label',
      /Calendar data is configured separately with an ICS source\./
    );
    await settingsBack.click();
    await expect(
      page.locator('.settings-widget-tile[data-widget-id="calendar"]')
    ).toBeVisible();
    await settingsBack.click();
    await expect(page.locator('#settings-home')).toBeVisible();
    await expect(settingsBack).toBeHidden();
  });

  test('Custom devices accept empty objects and arrays as typed settings', async ({
    page,
  }) => {
    let blocksRequest = null;
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
screens[1] = {
  layout: 'grid', gridColumns: 24, rowHeight: 20, gap: 5,
  mobileLayout: 'stack', blocks: []
};
`,
      });
    });
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'custom-device-token' }),
      })
    );
    await page.route('**/js/saveblocks.php*', async (route) => {
      blocksRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: ['CustomObject'] }),
      });
    });
    await page.route('**/js/savewidgets.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: [] }),
      })
    );
    await page.route('**/js/savegridlayout.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await openScreenEditorAddMenu(page);
    await page
      .locator('.dt-screeneditor-add-tile[data-add-action="custom"]')
      .click();
    await expect(page.locator('#customdevicepopup')).toBeVisible();
    await page.locator('#cd-device-name').fill('CustomObject');
    await page.locator('#cd-device-idx').fill('42');
    await page.locator('.cd-custom-field-setting').first().fill('{}');
    await page.locator('.cd-custom-field-add').last().click();
    await page.locator('.cd-custom-field-name').last().fill('items');
    await page.locator('.cd-custom-field-setting').last().fill('[]');
    await page.locator('#cd-save-btn').click();

    await expect.poll(() => blocksRequest).not.toBeNull();
    const customDevice = blocksRequest.devices[0];
    expect(customDevice.kind).toBe('custom');
    expect(customDevice.key).toBe('CustomObject');
    expect(customDevice.custom_fields.values).toEqual({
      __dashticz_empty_object__: true,
    });
    expect(customDevice.custom_fields.items).toEqual([]);
  });

  test('Custom device popup accepts the documented s<idx> scene/group IDX', async ({
    page,
  }) => {
    // docs/wizard/specialblocks.rst documents 's3' for a Custom device's
    // IDX; the popup used to reject it as an invalid IDX.
    let blocksRequest = null;
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
screens[1] = {
  layout: 'grid', gridColumns: 24, rowHeight: 20, gap: 5,
  mobileLayout: 'stack', blocks: []
};
`,
      });
    });
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'custom-scene-token' }),
      })
    );
    await page.route('**/js/saveblocks.php*', async (route) => {
      blocksRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: ['CustomScene'] }),
      });
    });
    await page.route('**/js/savewidgets.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: [] }),
      })
    );
    await page.route('**/js/savegridlayout.php*', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await openScreenEditorAddMenu(page);
    await page
      .locator('.dt-screeneditor-add-tile[data-add-action="custom"]')
      .click();
    await expect(page.locator('#customdevicepopup')).toBeVisible();
    await page.locator('#cd-device-name').fill('CustomScene');
    await page.locator('#cd-device-idx').fill('s5');
    await page.locator('#cd-save-btn').click();

    await expect.poll(() => blocksRequest).not.toBeNull();
    const customDevice = blocksRequest.devices[0];
    expect(customDevice.kind).toBe('custom');
    expect(customDevice.key).toBe('CustomScene');
    expect(customDevice.idx).toBe('s5');
  });

  test('Widget Editor updates widgets without replacing grid layout', async ({
    page,
  }) => {
    let gridRequest = null;
    let columnSaves = 0;
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['grid_weather'] = {
  type: 'weather',
  widget_provider: 'openweather',
  grid: {x: 3, y: 2, w: 8, h: 4}
};
blocks['grid_text'] = {
  type: 'blocktitle',
  title: 'Keep me',
  grid: {x: 12, y: 8, w: 6, h: 2}
};
screens[1] = {
  layout: 'grid',
  gridColumns: 24,
  rowHeight: 20,
  gap: 5,
  mobileLayout: 'stack',
  blocks: ['grid_weather', 'grid_text']
};
`,
      });
    });
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'widget-grid-token' }),
      })
    );
    await page.route('**/js/savewidgets.php*', async (route) => {
      const payload = route.request().postDataJSON();
      expect(payload.blocksOnly).toBe(true);
      expect(payload.widgets[0].key).toBe('grid_weather');
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          blockKeys: ['grid_weather'],
        }),
      });
    });
    await page.route('**/js/savelayout.php*', async (route) => {
      columnSaves++;
      await route.fulfill({ status: 500, body: '{}' });
    });
    await page.route('**/js/savegridlayout.php*', async (route) => {
      gridRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await openWidgetEditorFromScreenEditor(page);

    // The Layout Editor toolbar must remain behind the Widget Editor. Besides
    // being visually wrong, a higher toolbar intercepts clicks on Save.
    const toolbarZ = await page
      .locator('.dle-toolbar')
      .evaluate((element) => parseInt(getComputedStyle(element).zIndex, 10));
    const widgetModalZ = await page
      .locator('#widgeteditorpopup')
      .evaluate((element) => parseInt(getComputedStyle(element).zIndex, 10));
    expect(toolbarZ).toBeLessThan(widgetModalZ);

    await page.locator('#we-save-btn').click();

    await expect.poll(() => gridRequest).not.toBeNull();
    expect(columnSaves).toBe(0);
    expect(gridRequest.items).toEqual([
      { ref: 'grid_weather', grid: { x: 3, y: 2, w: 8, h: 4 } },
      { ref: 'grid_text', grid: { x: 12, y: 8, w: 6, h: 2 } },
    ]);
  });

  test('Widget Editor grafts configurable widgets into the active grid layout', async ({
    page,
  }) => {
    let widgetRequest = null;
    let gridSaveRequest = null;

    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['tc1'].grid = {x: 1, y: 1, w: 6, h: 4};
screens[1] = {
  layout: 'grid', gridColumns: 24, rowHeight: 20, gap: 5,
  mobileLayout: 'stack', blocks: ['tc1']
};
`,
      });
    });

    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'widget-config-save-token' }),
      })
    );
    await page.route('**/js/savewidgets.php*', async (route) => {
      widgetRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          blockKeys: ['widget_weather', 'widget_spotify', 'widget_clock'],
        }),
      });
    });
    await page.route('**/js/savegridlayout.php*', async (route) => {
      gridSaveRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);
    await openWidgetEditorFromScreenEditor(page);

    for (const widgetId of ['weather', 'spotify', 'clock']) {
      await page
        .locator(`.we-widget-card[data-widget-id="${widgetId}"]`)
        .click();
    }

    // A real click is important here: it fails when the fixed Layout Editor
    // toolbar sits above the modal footer and intercepts pointer events.
    await page.locator('#we-save-btn').click();

    // While Layout Editor is active, Widget Editor only grafts new tiles
    // into that in-memory session. Persistence belongs to Layout Save.
    expect(widgetRequest).toBeNull();
    expect(gridSaveRequest).toBeNull();
    for (const widgetId of ['weather', 'spotify', 'clock']) {
      await expect(
        page.locator(`[data-grid-block="widget_${widgetId}"]`)
      ).toBeVisible();
    }
    await page.locator('.dle-save').click();

    await expect.poll(() => gridSaveRequest).not.toBeNull();
    expect(widgetRequest).toBeNull();
    const createdWidgetTypes = gridSaveRequest.items
      .filter((item) => item.create)
      .map((item) => JSON.parse(item.create.propsJson).type);
    expect(createdWidgetTypes).toEqual(['weather', 'spotify', 'basicclock']);
  });

  test('places blocks at explicit coordinates and stacks on mobile', async ({
    page,
  }) => {
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      const source = await response.text();
      await route.fulfill({
        response,
        body:
          source +
          `
blocks['tc1'].grid = {x: 1, y: 1, w: 6, h: 3};
blocks['tc2'].grid = {x: 10, y: 1, w: 5, h: 6};
blocks['tc4'].grid = {x: 3, y: 9, w: 8, h: 3};
blocks['grid_camera'] = {
  type: 'camera',
  cameras: [
    {title: 'Front', imageUrl: 'img/dashticz.png'},
    {title: 'Back', imageUrl: 'img/dashticz.png'}
  ],
  grid: {x: 17, y: 1, w: 8, h: 6}
};
blocks['grid_weather'] = {
  type: 'weather',
  widget_provider: 'openweather',
  apikey: '',
  layout: 2,
  grid: {x: 1, y: 13, w: 8, h: 4}
};
blocks['grid_calendar'] = {
  type: 'calendar',
  icalurl: 'data:text/calendar,BEGIN:VCALENDAR%0AEND:VCALENDAR',
  grid: {x: 1, y: 18, w: 7, h: 6}
};
blocks['grid_graph'] = {
  devices: [708],
  grid: {x: 9, y: 18, w: 7, h: 6}
};
blocks['grid_frame'] = {
  frameurl: 'about:blank',
  grid: {x: 17, y: 18, w: 8, h: 6}
};
blocks['grid_text'] = {
  type: 'blocktitle',
  title: 'Grid text',
  grid: {x: 1, y: 26, w: 8, h: 2}
};
screens[1] = {
  layout: 'grid',
  gridColumns: 24,
  rowHeight: 20,
  gap: 5,
  mobileLayout: 'stack',
  blocks: [
    'tc1',
    'tc2',
    'tc4',
    'grid_camera',
    'grid_weather',
    'grid_calendar',
    'grid_graph',
    'grid_frame',
    'grid_text'
  ]
};
`,
      });
    });

    await page.goto(dashboardUrl);
    await waitForDashboard(page);

    const grid = page.locator('.screen1 > .dt-grid-layout');
    const first = grid.locator('[data-grid-block="tc1"]');
    const second = grid.locator('[data-grid-block="tc2"]');
    const third = grid.locator('[data-grid-block="tc4"]');
    const camera = grid.locator('[data-grid-block="grid_camera"]');
    const weather = grid.locator('[data-grid-block="grid_weather"]');
    const calendar = grid.locator('[data-grid-block="grid_calendar"]');
    const graph = grid.locator('[data-grid-block="grid_graph"]');
    const frame = grid.locator('[data-grid-block="grid_frame"]');
    const text = grid.locator('[data-grid-block="grid_text"]');

    await expect(grid).toHaveCSS('display', 'grid');
    await expect(first).toHaveCSS('grid-column-start', '1');
    await expect(first).toHaveCSS('grid-row-start', '1');
    await expect(second).toHaveCSS('grid-column-start', '10');
    await expect(second).toHaveCSS('grid-row-end', 'span 6');
    await expect(third).toHaveCSS('grid-column-start', '3');
    await expect(third).toHaveCSS('grid-row-start', '9');

    const desktopBoxes = await Promise.all([
      first.boundingBox(),
      second.boundingBox(),
      third.boundingBox(),
    ]);
    expect(desktopBoxes.every(Boolean)).toBe(true);
    expect(desktopBoxes[0].x).toBeLessThan(desktopBoxes[1].x);
    expect(desktopBoxes[2].y).toBeGreaterThan(
      desktopBoxes[1].y + desktopBoxes[1].height
    );
    await expect(camera.locator(':scope > [id^="block_"]')).toHaveCount(2);

    const weatherWidth = await weather.evaluate(
      (element) => element.getBoundingClientRect().width
    );
    const weatherFontSize = await weather
      .locator('.dt_block')
      .evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(weatherFontSize).toBeGreaterThan(weatherWidth / 15);
    await expect(calendar.locator('.calendar.dt_block')).toBeVisible();
    await expect(graph.locator('canvas')).toBeAttached();
    await expect(frame.locator('iframe')).toBeAttached();
    await expect(text.locator('.dt_title')).toHaveText('Grid text');
    await expect(first.locator('.mh')).toBeVisible();

    for (const item of [calendar, graph, frame, text]) {
      await expect(item).toHaveCSS('overflow', 'auto');
    }

    await page.locator('.screen1 .layouteditoricon').click();
    await expect(page.locator('body')).toHaveClass(/dle-active/);
    const graphOverlay = graph.locator('.dle-overlay');
    await expect(graphOverlay.locator('.dle-drag-icon')).toHaveCount(0);
    await expect(
      graphOverlay.locator('.dle-config-button .fa-cog')
    ).toHaveCount(1);
    await graphOverlay.locator('.dle-config-button').click();
    await expect(page.locator('#de-config-popup')).toBeVisible();
    await expect(page.locator('#de-config-popup')).toHaveAttribute(
      'data-block-kind',
      'special'
    );
    await expect(page.locator('#de-config-graph-devices')).toHaveValue('708');
    await expect(page.locator('#de-config-graph-type')).toHaveValue('line');
    await expect(page.locator('#de-config-graph-groupby')).toHaveValue('');
    await expect(page.locator('#de-config-graph-legend')).not.toBeChecked();
    await expect(page.locator('#de-config-graph-height')).toHaveValue('');
    // The dedicated fields replace their raw Custom-field duplicates, while
    // that section remains available for advanced Graph options.
    await expect(
      page.locator('#de-config-popup .de-custom-field-name[value="devices"]')
    ).toHaveCount(0);
    await expect(
      page.locator('#de-config-popup .de-custom-fields')
    ).toBeVisible();
    await page
      .locator('#de-config-popup [data-bs-dismiss="modal"]')
      .last()
      .click();
    await expect(page.locator('#de-config-popup')).toBeHidden();

    await openDeviceEditorFromScreenEditor(page);
    await page
      .locator('#deviceeditorpopup [data-bs-dismiss="modal"]')
      .last()
      .click();
    await expect(page.locator('#deviceeditorpopup')).toHaveCount(0);
    await page.locator('.dle-cancel').click();
    await expect(page.locator('body')).not.toHaveClass(/dle-active/);

    await page.setViewportSize({ width: 500, height: 900 });
    await expect(grid).toHaveCSS('display', 'flex');

    await expect
      .poll(async () => {
        const [firstBox, secondBox] = await Promise.all([
          first.boundingBox(),
          second.boundingBox(),
        ]);
        if (!firstBox || !secondBox) return Number.POSITIVE_INFINITY;
        return Math.abs(firstBox.width - secondBox.width);
      })
      .toBeLessThan(1);
    const mobileBoxes = await Promise.all([
      first.boundingBox(),
      second.boundingBox(),
      third.boundingBox(),
    ]);
    expect(mobileBoxes.every(Boolean)).toBe(true);
    expect(mobileBoxes[0].y).toBeLessThan(mobileBoxes[1].y);
    expect(mobileBoxes[1].y).toBeLessThan(mobileBoxes[2].y);

    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(grid).toHaveCSS('display', 'grid');
    let savedGridRequest = null;
    await page.route('**/info.php?get=csrf', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'grid-test-token' }),
      });
    });
    await page.route('**/js/savegridlayout.php*', async (route) => {
      savedGridRequest = {
        headers: route.request().headers(),
        payload: route.request().postDataJSON(),
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    const layoutEditorButton = page.locator('.screen1 .layouteditoricon');
    // The icon briefly animates while the responsive layout settles back
    // from the mobile viewport above, and in WebKit that settle can still be
    // in progress once the desktop viewport is applied - especially now that
    // this test already cycles the Layout Editor open/closed once beforehand
    // (see the Graph config-cog check above), leaving less margin than the
    // default 5s timeout before this second, later open. Reuse
    // waitForDashboard()'s own 15s allowance instead of the default.
    // Dispatching the click via evaluate() (rather than Playwright's own
    // actionability-checked click()) avoids a false failure on the element
    // still being mid-motion once it is visible.
    await expect(layoutEditorButton).toBeVisible({ timeout: 15000 });
    await layoutEditorButton.evaluate((button) => button.click());
    await expect(page.locator('body')).toHaveClass(/dle-active/);
    await expect(grid).toHaveClass(/dle-grid-canvas/);

    const resizeHandle = first.locator('.dle-resize-handle').last();
    await resizeHandle.hover();
    const resizeBox = await resizeHandle.boundingBox();
    expect(resizeBox).not.toBeNull();
    await page.mouse.move(
      resizeBox.x + resizeBox.width / 2,
      resizeBox.y + resizeBox.height / 2
    );
    await page.mouse.down();
    await page.mouse.move(resizeBox.x + 110, resizeBox.y + 65, { steps: 5 });
    await page.mouse.up();
    await expect
      .poll(() =>
        first.evaluate((element) =>
          parseInt(element.style.getPropertyValue('--dt-grid-h'), 10)
        )
      )
      .toBeGreaterThan(3);
    const resizedHeight = await first.evaluate((element) =>
      parseInt(element.style.getPropertyValue('--dt-grid-h'), 10)
    );

    const firstOverlay = first.locator('.dle-overlay').first();
    const dragBox = await firstOverlay.boundingBox();
    const editorGridBox = await grid.boundingBox();
    expect(dragBox).not.toBeNull();
    expect(editorGridBox).not.toBeNull();
    const targetX = 12;
    const columnStride = (editorGridBox.width + 5) / 24;
    const pointerOffsetX = dragBox.width / 2;
    await page.mouse.move(dragBox.x + dragBox.width / 2, dragBox.y + 25);
    await page.mouse.down();
    await page.mouse.move(
      editorGridBox.x + pointerOffsetX + (targetX - 1) * columnStride,
      885,
      { steps: 8 }
    );
    await expect
      .poll(
        () =>
          first.evaluate((element) =>
            parseInt(element.style.getPropertyValue('--dt-grid-y'), 10)
          ),
        { timeout: 5000 }
      )
      .toBeGreaterThan(28);
    await page.mouse.up();
    await expect(first).toHaveCSS('grid-column-start', String(targetX));
    const draggedY = await first.evaluate((element) =>
      parseInt(element.style.getPropertyValue('--dt-grid-y'), 10)
    );

    await page.locator('.dle-save').click();
    await expect.poll(() => savedGridRequest).not.toBeNull();
    expect(savedGridRequest.headers['x-dashticz-csrf']).toBe('grid-test-token');
    const savedFirst = savedGridRequest.payload.items.find(
      (item) => item.ref === 'tc1'
    );
    expect(savedFirst.grid.x).toBe(targetX);
    expect(savedFirst.grid.y).toBe(draggedY);
    expect(savedFirst.grid.h).toBe(resizedHeight);
    expect(savedGridRequest.payload.gridColumns).toBe(24);
  });

  test('Lyrion Music Server block renders local/radio metadata and cover art independently per block (#22)', async ({
    page,
  }) => {
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
blocks['lms_living'] = {
  type: 'lms',
  server: '192.168.1.6',
  port: 9000,
  username: '',
  password: '',
  player: 'aa:bb:cc:dd:ee:ff',
  refresh: 5,
  title: 'Living Room',
  grid: {x: 1, y: 1, w: 8, h: 6}
};
blocks['lms_kitchen'] = {
  type: 'lms',
  server: '192.168.1.6',
  port: 9000,
  player: '11:22:33:44:55:66',
  refresh: 5,
  title: 'Kitchen',
  grid: {x: 10, y: 1, w: 8, h: 6}
};
screens[1] = {
  layout: 'grid',
  gridColumns: 24,
  rowHeight: 20,
  gap: 5,
  mobileLayout: 'stack',
  blocks: ['lms_living', 'lms_kitchen']
};
`,
      });
    });

    const TINY_PNG =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

    await page.route('**/vendor/dashticz/lms/index.php', async (route) => {
      const payload = route.request().postDataJSON();
      if (payload.action === 'cover') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ dataUrl: TINY_PNG }),
        });
        return;
      }
      // action: 'rpc' - the per-block "status" poll. Player-specific result
      // so the two blocks below can be asserted never to swap metadata.
      const player = payload.player;
      let result;
      if (player === 'aa:bb:cc:dd:ee:ff') {
        // Local track.
        result = {
          power: 1,
          mode: 'play',
          remote: 0,
          playlist_loop: [
            {
              title: 'Brothers in Arms',
              artist: 'Dire Straits',
              album: 'Brothers in Arms',
              coverid: 'cover-living',
            },
          ],
        };
      } else if (player === '11:22:33:44:55:66') {
        // Internet radio.
        result = {
          power: 1,
          mode: 'play',
          remote: 1,
          current_title: 'Radio 538',
          remoteMeta: { artist: 'Some DJ', title: 'Live Set' },
          playlist_loop: [{ artwork_url: 'http://icecast.example/logo.png' }],
        };
      } else {
        result = {};
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ result }),
      });
    });

    await page.goto(dashboardUrl);
    // Two independently-polling LMS blocks add real request volume on top of
    // the usual startup load, which can run past waitForDashboard()'s normal
    // 15s allowance on a slower runner - give this specific test more room
    // rather than loosening that shared helper for every other test.
    await page
      .locator('#loaderHolder')
      .waitFor({ state: 'hidden', timeout: 30000 });

    const living = page.locator('[data-grid-block="lms_living"]');
    const kitchen = page.locator('[data-grid-block="lms_kitchen"]');

    // Local track: title/artist/album, cover art loaded, no station line.
    await expect(living.locator('.lms-artist')).toHaveText('Dire Straits');
    await expect(living.locator('.lms-title')).toHaveText('Brothers in Arms');
    await expect(living.locator('.lms-album')).toHaveText('Brothers in Arms');
    await expect(living.locator('.lms-station')).toHaveCount(0);
    expect(
      await living
        .locator('.lms-info > div')
        .evaluateAll((lines) => lines.map((line) => line.className))
    ).toEqual(['lms-title', 'lms-artist', 'lms-album']);
    const textSizes = await living.evaluate((block) => ({
      title: parseFloat(
        getComputedStyle(block.querySelector('.lms-title')).fontSize
      ),
      artist: parseFloat(
        getComputedStyle(block.querySelector('.lms-artist')).fontSize
      ),
      album: parseFloat(
        getComputedStyle(block.querySelector('.lms-album')).fontSize
      ),
    }));
    expect(textSizes.title).toBe(textSizes.artist);
    expect(textSizes.album).toBe(textSizes.artist - 2);
    await expect(living.locator('.lms-cover-img')).toHaveAttribute(
      'src',
      TINY_PNG
    );
    await expect(living.locator('.lms-cover-placeholder')).toHaveCount(0);

    // Internet radio: title/artist/station, no album line (LMS supplied none),
    // and never any of the Living Room block's own metadata (#22).
    await expect(kitchen.locator('.lms-station')).toHaveText('Radio 538');
    await expect(kitchen.locator('.lms-artist')).toHaveText('Some DJ');
    await expect(kitchen.locator('.lms-title')).toHaveText('Live Set');
    await expect(kitchen.locator('.lms-album')).toHaveCount(0);
    expect(
      await kitchen
        .locator('.lms-info > div')
        .evaluateAll((lines) => lines.map((line) => line.className))
    ).toEqual(['lms-title', 'lms-artist', 'lms-station']);
    await expect(kitchen.locator('.lms-artist')).not.toHaveText('Dire Straits');
    await expect(kitchen.locator('.lms-title')).not.toHaveText(
      'Brothers in Arms'
    );

    // No raw "undefined"/"null" ever rendered (#7 in the task).
    const livingText = await living.innerText();
    const kitchenText = await kitchen.innerText();
    expect(livingText).not.toMatch(/undefined|null/);
    expect(kitchenText).not.toMatch(/undefined|null/);
  });

  test('Lyrion Music Server Widgets-catalog entry discovers players and saves the selected one', async ({
    page,
  }) => {
    let blocksRequest = null;
    let gridRequest = null;
    await page.route('**/tests/CONFIG.pw.js*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
screens[1] = {
  layout: 'grid', gridColumns: 24, rowHeight: 20, gap: 5,
  mobileLayout: 'stack', blocks: []
};
`,
      });
    });
    await page.route('**/info.php?get=csrf', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'lms-wizard-token' }),
      })
    );
    await page.route('**/vendor/dashticz/lms/index.php', async (route) => {
      const payload = route.request().postDataJSON();
      if (payload.action === 'rpc' && payload.params[0] === 'serverstatus') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            result: {
              players_loop: [
                {
                  playerid: 'aa:bb:cc:dd:ee:ff',
                  name: 'Living Room',
                  connected: 1,
                },
                {
                  playerid: '11:22:33:44:55:66',
                  name: 'Kitchen',
                  connected: 1,
                },
              ],
            },
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ result: {} }),
      });
    });
    await page.route('**/js/saveblocks.php*', async (route) => {
      blocksRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: ['lms_1'] }),
      });
    });
    // No configurable widgets are placed in this test, but _save() always
    // chains a savewidgets.php call (with an empty list) before it can reach
    // savegridlayout.php - it must be mocked too, or that chain 403s against
    // the real backend's CSRF check and the grid save below never fires.
    await page.route('**/js/savewidgets.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, blockKeys: [] }),
      });
    });
    await page.route('**/js/savegridlayout.php*', async (route) => {
      gridRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.goto(dashboardUrl);
    // See the rendering test above: give this test's cold start more room
    // than waitForDashboard()'s normal 15s on a slower runner.
    await page
      .locator('#loaderHolder')
      .waitFor({ state: 'hidden', timeout: 30000 });
    // The entry point lives in the "Widgets" catalog popup (next to Spotify/
    // Sonarr), not as its own tile in the Screen Editor's "Add items" grid.
    await openWidgetEditorFromScreenEditor(page);
    await page.locator('.we-widget-card[data-special-widget="lms"]').click();
    await expect(page.locator('#lmsblockpopup')).toBeVisible();

    await page.locator('#lm-lms-server').fill('192.168.1.6');
    await page.locator('#lm-lms-port').fill('9000');
    // Save must be rejected before a player has been discovered/selected.
    await page.locator('#lm-save-btn').click();
    await expect(page.locator('#lmsblockpopup .cd-custom-message')).toHaveText(
      /Test the connection and select a player/
    );

    await page.locator('#lm-lms-test').click();
    await expect(
      page.locator('#lmsblockpopup .de-lms-test-status')
    ).toContainText('2');
    await expect(page.locator('#lm-lms-player option')).toHaveCount(2);
    await page.locator('#lm-lms-player').selectOption('11:22:33:44:55:66');
    await page.locator('#lm-device-title').fill('Kitchen Speaker');

    await page.locator('#lm-save-btn').click();
    await expect.poll(() => blocksRequest).not.toBeNull();
    const saved = blocksRequest.devices.find((d) => d.kind === 'lms');
    expect(saved).toBeTruthy();
    expect(saved.server).toBe('192.168.1.6');
    expect(saved.port).toBe(9000);
    expect(saved.player).toBe('11:22:33:44:55:66');
    expect(saved.refresh).toBe(5);
    expect(saved.title).toBe('Kitchen Speaker');
    // width is the classic-layout value carried on the device itself; grid
    // placement is a separate 5x8 cell size sent to savegridlayout.php below,
    // so the device payload no longer carries a `height` at all.
    expect(saved.width).toBe(6);
    expect(saved.height).toBeUndefined();

    await expect.poll(() => gridRequest).not.toBeNull();
    expect(gridRequest.items).toHaveLength(1);
    expect(gridRequest.items[0].ref).toBe('lms_1');
    expect(gridRequest.items[0].grid).toEqual({ x: 1, y: 1, w: 5, h: 8 });
  });
});

async function openScreenEditorAddMenu(page) {
  if (
    !(await page
      .locator('body')
      .evaluate((body) => body.classList.contains('dle-active')))
  ) {
    await page.locator('.screen1 .layouteditoricon').click();
    await expect(page.locator('body')).toHaveClass(/dle-active/);
  }
  const addButton = page.locator('.screen1 .screeneditoraddicon');
  await expect(addButton).toBeVisible();
  await addButton.click();
  await expect(page.locator('#screeneditoraddpopup')).toBeVisible();
  await expect(page.locator('.dt-screeneditor-add-tile')).toHaveCount(9);
}

async function openDeviceEditorFromScreenEditor(page) {
  await openScreenEditorAddMenu(page);
  await page
    .locator('.dt-screeneditor-add-tile[data-add-action="device"]')
    .click();
  await expect(page.locator('#deviceeditorpopup')).toBeVisible();
}

async function openWidgetEditorFromScreenEditor(page) {
  await openScreenEditorAddMenu(page);
  await page
    .locator('.dt-screeneditor-add-tile[data-add-action="widgets"]')
    .click();
  await expect(page.locator('#widgeteditorpopup')).toBeVisible();
}

async function waitForDashboard(page) {
  await page.locator('#loaderHolder').waitFor({
    state: 'hidden',
    timeout: 15000,
  });
}
