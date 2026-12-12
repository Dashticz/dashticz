/* global Dashticz Domoticz DT_function createDelayedFunction getIconStatusClass switchDevice _TEMP_SYMBOL */
//# sourceURL=js/components/cluster.js
/* Cluster: a Dashticz-only block that renders a fixed list of Domoticz
 * devices as individual rows inside one tile, added via the Screen
 * Editor's "Add items" -> Cluster quick-add popup (js/deviceeditor.js's
 * _showClusterPopup()). Three mutually exclusive row types (block.mode,
 * chosen once per cluster in that popup - a cluster is never a mix of
 * the others):
 *
 * - Switch (block.mode absent/'switch', the default): name plus its own
 *   on/off toggle. Unlike Group (js/components/group.js), which shows one
 *   combined status/icon and switches every member device to the same new
 *   state together, each row here switches only its own device. A row's
 *   own device idx has no wattage of its own - many switches
 *   (Shelly/Zigbee2MQTT/Sonoff plugs, etc.) instead report their
 *   consumption through a separate companion Domoticz device (Type
 *   'Usage', or Type 'General'/SubType 'kWh'), picked per row via the
 *   optional block.usage map (switch idx -> companion device idx).
 * - Temperature (block.mode === 'temperature'): name plus that device's
 *   own .Temp reading, no toggle - these are plain sensors, not switches.
 * - Other (block.mode === 'other'): name plus that device's own Data value,
 *   no toggle - for every device that is neither a switch nor a
 *   temperature reading (humidity, wind, lux, energy meters, ...).
 *
 * Either mode's row name defaults to the device's own Domoticz Name, but
 * can be overridden per row via the optional block.titles map (device idx
 * -> custom name), same popups as above - "net zo als bij een device
 * toevoegen" (same as a normal device's own Title field).
 *
 * See docs/blocks/specials/cluster.rst.
 */
var DT_cluster = (function () {
  return {
    name: 'cluster',
    defaultCfg: function () {
      return {
        width: 4,
        refresh: 3600,
        containerClass: 'cluster-block',
        // template: 1 (js/dashticz.js's getSpecialBlock()) puts the block's
        // own icon/title in their own row and renders .dt_state - the rows -
        // as a sibling spanning the block's full width, instead of the
        // framework default that reserves a .col-icon-wide column beside the
        // rows for the whole block height. A row list has no use for that
        // reserved column past the header, so the default layout left rows
        // indented with dead space to their left; explicit template: 0 in a
        // block definition still opts back into the old side-by-side layout.
        template: 1,
      };
    },
    run: function (me) {
      me.mode =
        me.block.mode === 'temperature' || me.block.mode === 'other'
          ? me.block.mode
          : 'switch';
      me.devices = me.block.devices || [];
      me.usageMap = me.mode === 'switch' ? me.block.usage || {} : {};
      me.titlesMap = me.block.titles || {};
      me.iconsMap = me.block.icons || {};
      me.devices.forEach(function (idx) {
        Dashticz.subscribeDevice(me, idx, false, function () {
          return refresh(me);
        });
      });
      // A usage device is subscribed independently of its switch, since its
      // own updates (wattage changing while the switch stays on) must also
      // trigger a re-render. Several switches could in principle share one
      // companion device, so subscribe each usage idx only once.
      var subscribedUsageIdx = {};
      Object.keys(me.usageMap).forEach(function (switchIdx) {
        var usageIdx = me.usageMap[switchIdx];
        if (!usageIdx || subscribedUsageIdx[usageIdx]) return;
        subscribedUsageIdx[usageIdx] = true;
        Dashticz.subscribeDevice(me, usageIdx, false, function () {
          return refresh(me);
        });
      });
      me.delayed100 = createDelayedFunction(100);
      refresh(me);
    },
    refresh: refresh,
  };

  function refresh(me) {
    me.delayed100(function () {
      doRefresh(me);
    });
  }

  // The companion device's own current-wattage field depends on its
  // Domoticz Type (see js/deviceeditor.js's _clusterUsageDeviceList(),
  // which offers exactly these two shapes as pickable candidates): a plain
  // 'Usage' device reports through .Data ("4.05 Watt"), while a combined
  // kWh meter's .Data holds its cumulative energy reading instead, with the
  // *current* wattage in .Usage.
  function usageText(usageDevice) {
    if (!usageDevice) return null;
    var raw =
      usageDevice.Type === 'Usage'
        ? usageDevice.Data
        : usageDevice.Type === 'General' && usageDevice.SubType === 'kWh'
          ? usageDevice.Usage
          : null;
    if (!raw) return null;
    return String(raw).replace(/\bWatt\b/, 'W');
  }

  // Row icons (block.icons: device idx -> 'auto' or a Font Awesome class
  // string, chosen per row in the Cluster popups): the HP iLO look, a small
  // blue icon in front of the name. 'auto' derives one from the device's own
  // Domoticz type; absent means no icon, as before.
  function autoIcon(device) {
    var type = String(device.Type || '');
    var subType = String(device.SubType || '');
    if (device.SwitchType) {
      return String(device.SwitchType).indexOf('Blinds') === 0
        ? 'fas fa-window-maximize'
        : 'fas fa-lightbulb';
    }
    if (/^Temp/.test(type)) return 'fas fa-thermometer-half';
    if (/Humidity/.test(type)) return 'fas fa-droplet';
    if (/Wind/.test(type)) return 'fas fa-wind';
    if (/Rain/.test(type)) return 'fas fa-cloud-rain';
    if (type === 'Lux' || subType === 'Lux') return 'fas fa-sun';
    if (/Usage|Energy|P1|kWh|Current|Power/.test(type + ' ' + subType))
      return 'fas fa-bolt';
    if (/Baro/.test(type + ' ' + subType)) return 'fas fa-gauge-high';
    return 'fas fa-circle-info';
  }

  // anyIcon (true once any row in the cluster has an icon configured, see
  // doRefresh()) keeps every row's own .cluster-row-icon slot reserved, even
  // a row with no icon of its own - otherwise that row's title started
  // 1.4em further left than its icon-having neighbours, i.e. the row
  // "jumps" against the rest of the list. A cluster with no icons
  // configured anywhere renders no spacer at all, same as before this.
  function iconHtml(me, idx, device, anyIcon) {
    var setting = me.iconsMap[idx];
    var icon = setting
      ? setting === 'auto'
        ? autoIcon(device)
        : String(setting)
      : '';
    if (icon && !/^[A-Za-z0-9 _-]+$/.test(icon)) icon = '';
    if (!icon && !anyIcon) return '';
    return (
      '<i class="' +
      (icon ? icon + ' ' : '') +
      'cluster-row-icon" aria-hidden="true"></i>'
    );
  }

  // Temperature rows show name, a thin meter and the value on one line. The
  // meter fills from the left up to the current reading on a fixed
  // blue-green-orange scale of 0-30 degrees Celsius (32-86 for Fahrenheit);
  // colours step with the temperature in Celsius.
  function tempCelsius(value) {
    return _TEMP_SYMBOL === '\u00b0F' ? ((value - 32) * 5) / 9 : value;
  }

  function tempColor(c) {
    if (c < 12) return '#3a86d8';
    if (c < 17) return '#4aa9c9';
    if (c < 23) return '#4cc38a';
    if (c < 26) return '#f0b840';
    return '#ee6a4a';
  }

  function esc(value) {
    return DT_function.escapeHtml(value);
  }

  function temperatureRowHtml(idx, device, title, icon) {
    var hasTemp = typeof device.Temp === 'number';
    var reading = hasTemp ? device.Temp.toFixed(1) + _TEMP_SYMBOL : '';
    var celsius = hasTemp ? tempCelsius(device.Temp) : 0;
    var pct = Math.max(0, Math.min(1, celsius / 30)) * 100;
    return (
      '<div class="cluster-row" data-idx="' +
      idx +
      '">' +
      icon +
      '<span class="cluster-row-title">' +
      esc(title) +
      '</span>' +
      '<span class="cluster-temp-bar">' +
      (hasTemp
        ? '<span class="cluster-temp-fill" style="width:' +
          pct.toFixed(1) +
          '%;background-size:' +
          (pct > 0 ? (10000 / pct).toFixed(1) : 100) +
          '% 100%"></span>'
        : '') +
      '</span>' +
      '<span class="cluster-row-temp" style="color:' +
      tempColor(celsius) +
      '">' +
      esc(reading) +
      '</span>' +
      '</div>'
    );
  }

  // Other mode: the device's own Data string ("54 %", "3.2 m/s", ...).
  function otherRowHtml(idx, device, title, icon) {
    var reading =
      typeof device.Data === 'string' || typeof device.Data === 'number'
        ? String(device.Data)
        : '';
    return (
      '<div class="cluster-row" data-idx="' +
      idx +
      '">' +
      icon +
      '<span class="cluster-row-title">' +
      esc(title) +
      '</span>' +
      (reading
        ? '<span class="cluster-row-temp">' + esc(reading) + '</span>'
        : '') +
      '</div>'
    );
  }

  function switchRowHtml(idx, device, usage, title, icon) {
    var status = getIconStatusClass(device.Status);
    return (
      '<div class="cluster-row ' +
      status +
      '" data-idx="' +
      idx +
      '">' +
      icon +
      '<span class="cluster-row-title">' +
      esc(title) +
      '</span>' +
      (usage
        ? '<span class="cluster-row-usage">' + esc(usage) + '</span>'
        : '') +
      '<label class="cluster-row-switch">' +
      '<input type="checkbox" class="cluster-row-checkbox" name="cluster-row-state"' +
      (status === 'on' ? ' checked' : '') +
      '>' +
      '<span class="cluster-row-track">' +
      '<span class="cluster-row-thumb"></span>' +
      '</span>' +
      '</label>' +
      '</div>'
    );
  }

  function doRefresh(me) {
    var allDevices = Domoticz.getAllDevices();
    // Cluster is a normal special block: js/dashticz.js's renderBlock()
    // already painted .dt_block's own .col-icon/.dt_title (from the block's
    // configured icon/title) before run()/refresh() ever runs. Writing into
    // .dt_state - the framework's own content slot, same as e.g. OWM/Weather
    // - instead of replacing .dt_block wholesale keeps that icon/title
    // intact instead of wiping it every refresh.
    var anyIcon = me.devices.some(function (idx) {
      return !!me.iconsMap[idx];
    });
    var html = '<div class="cluster-rows">';
    me.devices.forEach(function (idx) {
      var device = allDevices[idx];
      if (!device) return;
      var title = me.titlesMap[idx] || device.Name || idx;
      if (me.mode === 'temperature') {
        html += temperatureRowHtml(
          idx,
          device,
          title,
          iconHtml(me, idx, device, anyIcon)
        );
      } else if (me.mode === 'other') {
        html += otherRowHtml(
          idx,
          device,
          title,
          iconHtml(me, idx, device, anyIcon)
        );
      } else {
        var usage = usageText(allDevices[me.usageMap[idx]]);
        html += switchRowHtml(
          idx,
          device,
          usage,
          title,
          iconHtml(me, idx, device, anyIcon)
        );
      }
    });
    html += '</div>';
    me.$mountPoint.find('.dt_state').html(html);
    // Optional block.switchScale resizes .cluster-row-switch (css/
    // creative.css reads --cluster-switch-scale with a var() fallback of
    // 1, so this only needs to be set when an override is actually
    // configured); set on every refresh, not just run(), so a live config
    // update (Dashticz.subscribeBlock -> special.refresh, no special.run)
    // still picks up a changed value.
    var switchScale = parseFloat(me.block.switchScale);
    me.$mountPoint.css(
      '--cluster-switch-scale',
      switchScale > 0 ? switchScale : ''
    );

    // Optional block.fontSize (px, 8-60) sizes the whole cluster: the row
    // title/usage/value spans read --font-device-title (css/creative.css),
    // so setting it on the block also covers the block's own title. Set on
    // every refresh, like switchScale above; empty removes the override.
    var fontSize = parseInt(me.block.fontSize, 10);
    me.$mountPoint.css(
      '--font-device-title',
      fontSize >= 8 && fontSize <= 60 ? fontSize + 'px' : ''
    );

    if (me.mode !== 'switch') return;

    me.$mountPoint
      .find('.cluster-row-switch')
      .off('click')
      .on('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        var $row = $(this).closest('.cluster-row');
        var idx = $row.attr('data-idx');
        var device = allDevices[idx];
        if (!device) return;
        var newState =
          getIconStatusClass(device.Status) === 'on' ? 'Off' : 'On';
        switchDevice(
          {
            idx: idx,
            type: 'cluster',
            device: device,
            $mountPoint: me.$mountPoint,
          },
          newState
        );
      });
  }
})();

Dashticz.register(DT_cluster);
