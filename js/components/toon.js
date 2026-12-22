/* global Dashticz DT_function Domoticz language */
//# sourceURL=js/components/toon.js
/* Toon widget: the sensors and controls of a (rooted) Toon thermostat, as the
 * domoticz_toon plugin creates them in Domoticz. The block (dispatched on
 * toonmode, added with the Widgets menu's Toon card) has no devices to choose:
 * the devices of the hardware whose name contains "Toon" are found by name:
 *   room temperature and thermostat setpoint (with - and + buttons),
 *   boiler pressure, boiler state and modulation,
 *   the scene (buttons), the program info and the summer mode (button).
 * With toonsource 'dashticz' the widget does not use Domoticz: the Toon is
 * asked directly, by vendor/dashticz/toon/index.php, with the settings of the
 * block (toonhost, toonport, toonpoll in seconds).
 * Only the devices that exist are drawn.
 * The block setting toontype chooses what the tile is:
 *   'toon' (default): as described above, nothing to choose.
 *   'thermostat': any thermostat; the devices are chosen in the block (idx):
 *     toonroom, toonsetpoint (also a selector switch with temperatures as
 *     levels), toonhumidity, toonboiler, toonmodulation, toonstatus,
 *     toonlevel (a selector switch, for example the mode).
 *   'heatit': a Heatit Z-TRM3 floor thermostat; the devices are chosen in the
 *     block (idx): toonroom, toonsetpoint, toonfloor (floor temperature),
 *     toonclimate (mode), toonstate (heating or idle), toonusage (watt).
 *   'pellet': a pellet stove; the devices are chosen in the block (idx):
 *     toonroom, toonsetpoint, toonpower (switch), toonstatus (text),
 *     toonlevel (selector or dimmer), toonexhaust, toonfuel.
 * A block without toontype that has chosen devices is a thermostat.
 */
var DT_toon = (function () {
  // key: a function that tells whether a Domoticz device is that Toon device.
  var FINDERS = {
    room: function (d) {
      return d.Type === 'Temp' || d.Type === 'Temp + Humidity';
    },
    setpoint: function (d) {
      return d.Type === 'Setpoint';
    },
    humidity: function (d) {
      return d.Type === 'Humidity';
    },
    pressure: function (d) {
      return d.SubType === 'Pressure' || /keteldruk|pressure/i.test(d.Name);
    },
    boiler: function (d) {
      return /ketelstand|ketelmode|boiler ?(state|mode)/i.test(d.Name);
    },
    modulation: function (d) {
      return /modulat/i.test(d.Name);
    },
    scene: function (d) {
      return /scene/i.test(d.Name) && !!d.LevelNames;
    },
    program: function (d) {
      return /programinfo|program info/i.test(d.Name);
    },
    summer: function (d) {
      return /zomermodus|summer/i.test(d.Name);
    },
  };
  var ORDER = [
    'room',
    'setpoint',
    'humidity',
    'pressure',
    'boiler',
    'modulation',
    'scene',
    'program',
    'summer',
  ];
  var TYPES = ['toon', 'thermostat', 'pellet', 'heatit'];
  // type -> part -> block setting with the idx of the device of that part.
  var CHOSEN = {
    thermostat: {
      room: 'toonroom',
      setpoint: 'toonsetpoint',
      humidity: 'toonhumidity',
      boiler: 'toonboiler',
      modulation: 'toonmodulation',
      status: 'toonstatus',
      level: 'toonlevel',
    },
    pellet: {
      room: 'toonroom',
      setpoint: 'toonsetpoint',
      power: 'toonpower',
      status: 'toonstatus',
      level: 'toonlevel',
      exhaust: 'toonexhaust',
      fuel: 'toonfuel',
    },
    heatit: {
      room: 'toonroom',
      setpoint: 'toonsetpoint',
      floor: 'toonfloor',
      climate: 'toonclimate',
      state: 'toonstate',
      usage: 'toonusage',
    },
  };
  var LEGACY_FIELDS = [
    'toonroom',
    'toonsetpoint',
    'toonhumidity',
    'toonboiler',
    'toonmodulation',
  ];
  // A small icon in front of the caption of a row.
  var ICONS = {
    humidity: 'fa-droplet',
    floor: 'fa-water',
    state: 'fa-fire',
    climate: 'fa-sliders',
    usage: 'fa-bolt',
    status: 'fa-fire-flame-simple',
    exhaust: 'fa-temperature-arrow-up',
    fuel: 'fa-cubes',
    pressure: 'fa-gauge',
    boiler: 'fa-fire-flame-curved',
    modulation: 'fa-wave-square',
    level: 'fa-gauge-high',
  };

  var STEP = 0.5;
  var SCENES = [
    [10, 'Weg'],
    [20, 'Slapen'],
    [30, 'Thuis'],
    [40, 'Comfort'],
  ];

  return {
    name: 'toon',
    canHandle: function (block) {
      return !!(block && block.toonmode === 'info');
    },
    defaultCfg: {
      width: 6,
      image: 'custom/thermostat.png',
      containerClass: 'toon-block',
      template: 1,
    },
    run: function (me) {
      if (usesBridge(me.block)) {
        bind(me);
        render(me);
        // With a refresh setting on the block the framework calls refresh()
        // itself, at start and at that interval: no second timer and no
        // second request then.
        if (me.block.refresh) return;
        fetchStatus(me);
        clearInterval(me.timer);
        me.timer = setInterval(
          function () {
            if (!me.$mountPoint.closest('body').length) clearInterval(me.timer);
            else fetchStatus(me);
          },
          pollSeconds(me.block) * 1000
        );
        return;
      }
      var devices = findDevices(me.block);
      Object.keys(devices).forEach(function (key) {
        if (devices[key])
          Dashticz.subscribeDevice(me, devices[key].idx, false, function () {
            render(me);
          });
      });
      bind(me);
      render(me);
    },
    destroy: function (me) {
      clearInterval(me.timer);
    },
    refresh: function (me) {
      if (usesBridge(me.block)) fetchStatus(me);
      else render(me);
    },
    // Exposed for the tests.
    render: render,
    findDevices: findDevices,
    typeOf: typeOf,
    isOn: isOn,
    nextSetpointLevel: nextSetpointLevel,
    fromBridge: fromBridge,
    levels: levels,
    parseNumber: parseNumber,
    humidityOf: humidityOf,
  };

  function esc(value) {
    return DT_function.escapeHtml(value);
  }

  function label(key, fallback) {
    var misc = (typeof language !== 'undefined' && language.misc) || {};
    return misc['toon_' + key] || fallback;
  }

  function typeOf(block) {
    if (!block) return 'toon';
    if (TYPES.indexOf(block.toontype) > -1) return block.toontype;
    // A block from before the type choice that has chosen devices.
    var chosen = LEGACY_FIELDS.some(function (field) {
      return block[field] !== undefined && block[field] !== '';
    });
    return chosen ? 'thermostat' : 'toon';
  }

  function usesBridge(block) {
    return (
      !!block && block.toonsource === 'dashticz' && typeOf(block) === 'toon'
    );
  }

  function pollSeconds(block) {
    var seconds = parseInt(block.toonpoll, 10);
    return seconds >= 5 && seconds <= 600 ? seconds : 30;
  }

  function connection(block) {
    return {
      host: block.toonhost || '',
      port: parseInt(block.toonport, 10) || 80,
    };
  }

  // The answer of the Toon bridge as the devices the widget draws.
  function fromBridge(data) {
    var result = {};
    ORDER.forEach(function (key) {
      result[key] = null;
    });
    if (!data) return result;
    if (typeof data.room === 'number') result.room = { Temp: data.room };
    if (typeof data.setpoint === 'number')
      result.setpoint = { SetPoint: data.setpoint };
    if (typeof data.pressure === 'number')
      result.pressure = { Data: data.pressure + ' Bar' };
    if (data.boiler)
      result.boiler = {
        Data: label('boiler_' + data.boiler, data.boiler),
      };
    if (typeof data.modulation === 'number')
      result.modulation = { Data: data.modulation + ' %' };
    if (data.scene) result.scene = { Level: data.scene, Levels: SCENES };
    if (data.program) result.program = { Data: data.program };
    return result;
  }

  function fetchStatus(me) {
    // A slow bridge must not pile up requests.
    if (me.fetching) return;
    me.fetching = true;
    DT_function.bridge(
      'toon/index.php',
      $.extend({ action: 'status' }, connection(me.block))
    ).then(
      function (data) {
        me.fetching = false;
        me.data = data || null;
        me.error = '';
        render(me);
      },
      function (jqXHR) {
        me.fetching = false;
        me.error = DT_function.bridgeError(
          jqXHR,
          label('error', 'Unable to reach the Toon.')
        );
        render(me);
      }
    );
  }

  function send(me, command, value) {
    DT_function.bridge(
      'toon/index.php',
      $.extend(
        { action: 'command', command: command, value: value },
        connection(me.block)
      )
    ).then(
      function () {
        setTimeout(function () {
          fetchStatus(me);
        }, 1500);
      },
      function (jqXHR) {
        me.error = DT_function.bridgeError(
          jqXHR,
          label('error', 'Unable to reach the Toon.')
        );
        render(me);
      }
    );
  }

  // The devices a thermostat or pellet tile uses: the ones chosen in the
  // block. A chosen device that does not exist is not replaced by another one.
  function chosenDevices(block, type) {
    var all =
      (typeof Domoticz !== 'undefined' && Domoticz.getAllDevices()) || {};
    var result = {};
    Object.keys(CHOSEN[type]).forEach(function (key) {
      var idx = block[CHOSEN[type][key]];
      result[key] =
        idx !== undefined && idx !== null && idx !== ''
          ? all[DT_function.getDomoticzIdx(idx)] || null
          : null;
    });
    return result;
  }

  // {room: device, setpoint: device, ...} of the tile: the devices of the Toon
  // hardware, the chosen devices of a thermostat or pellet tile, or the Toon
  // itself (data of the bridge) when the block's source is Dashticz.
  function findDevices(block, data) {
    var type = typeOf(block);
    if (type !== 'toon') return chosenDevices(block, type);
    if (usesBridge(block)) return fromBridge(data);
    var all =
      (typeof Domoticz !== 'undefined' && Domoticz.getAllDevices()) || {};
    var toon = Object.keys(all)
      .map(function (idx) {
        return all[idx];
      })
      .filter(function (d) {
        return d && d.idx !== undefined && /toon/i.test(d.HardwareName || '');
      });
    var result = {};
    ORDER.forEach(function (key) {
      result[key] = toon.filter(FINDERS[key])[0] || null;
    });
    return result;
  }

  function parseNumber(value) {
    var match = /(-?\d+(?:[.,]\d+)?)/.exec(
      String(value === undefined ? '' : value)
    );
    return match ? parseFloat(match[1].replace(',', '.')) : null;
  }

  // [[level, name], ...] of a selector switch, without the hidden off level;
  // with withOff the off level is kept when the switch does not hide it.
  function levels(dev, withOff) {
    if (dev.Levels) return dev.Levels;
    var names = '';
    try {
      names = atob(dev.LevelNames || '');
    } catch (e) {
      names = '';
    }
    return names
      .split('|')
      .map(function (name, i) {
        return [i * 10, name];
      })
      .filter(function (item) {
        return (
          item[1] !== '' &&
          (item[0] > 0 || (withOff && dev.LevelOffHidden === false))
        );
      });
  }

  // The level of a selector switch that is a setpoint (levels named after a
  // temperature, like 20.0 °C) next to the current one, in the direction dir
  // (1 or -1); null when there is none.
  function nextSetpointLevel(dev, dir) {
    var temperatures = levels(dev)
      .map(function (item) {
        return { level: item[0], value: parseNumber(item[1]) };
      })
      .filter(function (item) {
        return item.value !== null;
      })
      .sort(function (a, b) {
        return a.value - b.value;
      });
    var current = parseNumber(dev.Data);
    var next = temperatures.filter(function (item) {
      return dir > 0 ? item.value > current : item.value < current;
    });
    if (!next.length) return null;
    return dir > 0 ? next[0] : next[next.length - 1];
  }

  function degrees(value) {
    return value === null ? '-' : value.toFixed(1) + '°';
  }

  function pair(key, fallback, value) {
    return (
      '<div class="toon-pair toon-' +
      key +
      '">' +
      (ICONS[key]
        ? '<i class="fas ' + ICONS[key] + ' toon-icon" aria-hidden="true"></i>'
        : '') +
      '<span class="toon-caption">' +
      esc(label(key, fallback)) +
      '</span><span class="toon-value">' +
      esc(value) +
      '</span></div>'
    );
  }

  // The humidity of the chosen humidity device, or else of a temperature
  // device that measures it as well.
  function humidityOf(dev) {
    if (dev.humidity)
      return parseNumber(
        dev.humidity.Humidity !== undefined
          ? dev.humidity.Humidity
          : dev.humidity.Data
      );
    if (
      dev.room &&
      dev.room.Humidity !== undefined &&
      dev.room.Type !== undefined
    )
      return parseNumber(dev.room.Humidity);
    return null;
  }

  function mainHtml(dev) {
    var room = dev.room
      ? parseNumber(dev.room.Temp !== undefined ? dev.room.Temp : dev.room.Data)
      : null;
    var parts = '';
    if (dev.room) {
      parts +=
        '<div class="toon-temp"><span class="toon-temp-value">' +
        esc(degrees(room)) +
        '</span><span class="toon-caption">' +
        esc(label('room', 'Room')) +
        '</span></div>';
    }
    if (dev.setpoint) {
      var sp = parseNumber(
        dev.setpoint.SetPoint !== undefined
          ? dev.setpoint.SetPoint
          : dev.setpoint.Data
      );
      parts +=
        '<div class="toon-setpoint"><span class="toon-caption">' +
        esc(label('setpoint', 'Setpoint')) +
        '</span><span class="toon-sp-row"><button type="button" class="toon-btn" data-act="down" aria-label="-">&minus;</button>' +
        '<span class="toon-sp-value">' +
        esc(degrees(sp)) +
        '</span><button type="button" class="toon-btn" data-act="up" aria-label="+">+</button></span></div>';
    }
    return parts ? '<div class="toon-main">' + parts + '</div>' : '';
  }

  function infoHtml(dev) {
    var html = '';
    var humidity = humidityOf(dev);
    if (humidity !== null)
      html += pair('humidity', 'Humidity', Math.round(humidity) + ' %');
    if (dev.floor) html += pair('floor', 'Floor temperature', dev.floor.Data);
    if (dev.state) html += pair('state', 'State', dev.state.Data);
    if (dev.climate) html += pair('climate', 'Mode', dev.climate.Data);
    if (dev.usage) html += pair('usage', 'Usage', dev.usage.Data);
    if (dev.status) html += pair('status', 'Status', dev.status.Data);
    if (dev.exhaust)
      html += pair('exhaust', 'Exhaust temperature', dev.exhaust.Data);
    if (dev.fuel) html += pair('fuel', 'Pellets', dev.fuel.Data);
    if (dev.pressure)
      html += pair('pressure', 'Boiler pressure', dev.pressure.Data);
    if (dev.boiler) html += pair('boiler', 'Boiler', dev.boiler.Data);
    if (dev.modulation) {
      var percentage = Math.max(
        0,
        Math.min(100, parseNumber(dev.modulation.Data) || 0)
      );
      html +=
        pair('modulation', 'Modulation', dev.modulation.Data) +
        '<div class="toon-bar"><span class="toon-bar-fill" style="width:' +
        percentage +
        '%"></span></div>';
    }
    return html ? '<div class="toon-info">' + html + '</div>' : '';
  }

  function scenesHtml(dev) {
    if (!dev.scene) return '';
    var current = parseInt(dev.scene.Level, 10);
    return (
      '<div class="toon-scenes" role="group" aria-label="' +
      esc(label('scene', 'Scene')) +
      '">' +
      levels(dev.scene)
        .map(function (item) {
          return (
            '<button type="button" class="toon-btn toon-scene' +
            (item[0] === current ? ' active' : '') +
            '" data-act="scene" data-level="' +
            item[0] +
            '">' +
            esc(item[1]) +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  function isOn(device) {
    return !/^(off|uit|aus|arr[êe]t|idle|standby|stopped)$/i.test(
      String(device.Status || device.Data || '').trim()
    );
  }

  // The icon or image of the tile follows the state of the status device (or
  // else the power switch): the block settings imageOn and imageOff (file in
  // img/, for example custom/stove.png) or iconOn and iconOff (icon class).
  function applyStateIcon(me, dev) {
    var block = me.block || {};
    var device = dev.status || dev.power || dev.state || null;
    if (!device || !me.$mountPoint || !me.$mountPoint.find) return;
    var on = isOn(device);
    // The icon is active by default; it is only dimmed when the thermostat is
    // off and the block setting toondim is on.
    var dim = !!block.toondim;
    var $tile = me.$mountPoint.find('.col-icon');
    if ($tile.length && $tile.first)
      $tile
        .first()
        .toggleClass('toon-icon-on', !dim || on)
        .toggleClass('toon-icon-off', dim && !on);
    if (!block.imageOn && !block.imageOff && !block.iconOn && !block.iconOff)
      return;
    var image = on ? block.imageOn : block.imageOff;
    var icon = on ? block.iconOn : block.iconOff;
    var $col = me.$mountPoint.find('.col-icon').first();
    if (!$col.length) return;
    if (image) {
      var $img = $col.find('img.icon');
      if (!$img.length) {
        $col.find('em.icon').remove();
        $img = $('<img class="icon"/>').appendTo($col);
      }
      $img.attr('src', 'img/' + image);
    } else if (icon) {
      var $em = $col.find('em.icon');
      if (!$em.length) {
        $col.find('img.icon').remove();
        $em = $('<em class="icon"></em>').appendTo($col);
      }
      $em.attr('class', icon + ' icon');
    }
  }

  // The power level of a pellet stove: the levels of a selector as buttons,
  // or - and + for a dimmer.
  function levelHtml(dev) {
    if (!dev.level) return '';
    var current = parseInt(dev.level.Level, 10);
    if (dev.level.LevelNames)
      return (
        '<div class="toon-scenes toon-levels" role="group" aria-label="' +
        esc(label('level', 'Power level')) +
        '">' +
        levels(dev.level, true)
          .map(function (item) {
            return (
              '<button type="button" class="toon-btn toon-scene' +
              (item[0] === current ? ' active' : '') +
              '" data-act="level" data-level="' +
              item[0] +
              '">' +
              esc(item[1]) +
              '</button>'
            );
          })
          .join('') +
        '</div>'
      );
    return (
      '<div class="toon-pair toon-level"><span class="toon-caption">' +
      esc(label('level', 'Power level')) +
      '</span><span class="toon-sp-row"><button type="button" class="toon-btn" data-act="leveldown" aria-label="-">&minus;</button>' +
      '<span class="toon-value">' +
      esc(isNaN(current) ? '-' : current + ' %') +
      '</span><button type="button" class="toon-btn" data-act="levelup" aria-label="+">+</button></span></div>'
    );
  }

  function footHtml(dev) {
    var html = '';
    if (dev.power) {
      var running = isOn(dev.power);
      html +=
        '<button type="button" class="btn toon-btn toon-power' +
        (running ? ' active' : '') +
        '" data-act="power" aria-pressed="' +
        running +
        '">' +
        esc(label('power', 'Power')) +
        '</button>';
    }
    if (dev.program)
      html +=
        '<span class="toon-program">' + esc(dev.program.Data || '') + '</span>';
    if (dev.summer) {
      var on = /^on$/i.test(dev.summer.Status || dev.summer.Data);
      html +=
        '<button type="button" class="toon-btn toon-summer' +
        (on ? ' active' : '') +
        '" data-act="summer" aria-pressed="' +
        on +
        '">' +
        esc(label('summer', 'Summer mode')) +
        '</button>';
    }
    return html ? '<div class="toon-foot">' + html + '</div>' : '';
  }

  function render(me) {
    var bridge = usesBridge(me.block);
    var dev = findDevices(me.block, me.data);
    var $state = me.$mountPoint.find('.dt_state');
    var type = typeOf(me.block);
    var html =
      mainHtml(dev) +
      infoHtml(dev) +
      scenesHtml(dev) +
      levelHtml(dev) +
      footHtml(dev);
    applyStateIcon(me, dev);
    if (me.error) DT_function.widgetLog('Toon', me.error, 'error');
    if (html && me.error)
      html += '<div class="toon-error">' + esc(me.error) + '</div>';
    var empty = bridge
      ? me.error || label('loading', 'Loading...')
      : type !== 'toon'
        ? label('not_chosen', 'Choose the devices in the widget settings.')
        : label('not_found', 'No Toon devices found in Domoticz.');
    $state.html(
      html
        ? '<div class="toon-widget toon-type-' + type + '">' + html + '</div>'
        : '<div class="toon-empty">' + esc(empty) + '</div>'
    );
  }

  // The buttons of the tile, handled on the tile itself so that they keep
  // working when the tile is drawn again.
  function bind(me) {
    me.$mountPoint.on('click', '.toon-btn', function () {
      var dev = findDevices(me.block, me.data);
      var bridge = usesBridge(me.block);
      var act = $(this).attr('data-act');
      if (act === 'up' || act === 'down') {
        if (!dev.setpoint) return;
        var selector = !!dev.setpoint.LevelNames && !bridge;
        var current = parseNumber(
          dev.setpoint.SetPoint !== undefined
            ? dev.setpoint.SetPoint
            : dev.setpoint.Data
        );
        if (current === null) return;
        var value =
          Math.round((current + (act === 'up' ? STEP : -STEP)) / STEP) * STEP;
        if (selector) {
          // A setpoint that is a selector switch: the next or previous level
          // with a temperature as name.
          var step = nextSetpointLevel(dev.setpoint, act === 'up' ? 1 : -1);
          if (!step) return;
          value = step.value;
          Domoticz.request(
            'type=command&param=switchlight&idx=' +
              dev.setpoint.idx +
              '&switchcmd=Set%20Level&level=' +
              step.level
          );
          $(this)
            .closest('.toon-main')
            .find('.toon-sp-value')
            .text(degrees(value));
          return;
        }
        $(this)
          .closest('.toon-main')
          .find('.toon-sp-value')
          .text(degrees(value));
        if (bridge) {
          me.data.setpoint = value;
          send(me, 'setpoint', value);
        } else
          Domoticz.request(
            'type=command&param=setsetpoint&idx=' +
              dev.setpoint.idx +
              '&setpoint=' +
              value
          );
      } else if (act === 'scene' && dev.scene && bridge) {
        send(me, 'scene', parseInt($(this).attr('data-level'), 10));
      } else if (act === 'scene' && dev.scene) {
        Domoticz.request(
          'type=command&param=switchlight&idx=' +
            dev.scene.idx +
            '&switchcmd=Set%20Level&level=' +
            parseInt($(this).attr('data-level'), 10)
        );
      } else if (act === 'power' && dev.power) {
        Domoticz.request(
          'type=command&param=switchlight&idx=' +
            dev.power.idx +
            '&switchcmd=' +
            (isOn(dev.power) ? 'Off' : 'On')
        );
      } else if (act === 'level' && dev.level) {
        Domoticz.request(
          'type=command&param=switchlight&idx=' +
            dev.level.idx +
            '&switchcmd=Set%20Level&level=' +
            parseInt($(this).attr('data-level'), 10)
        );
      } else if ((act === 'levelup' || act === 'leveldown') && dev.level) {
        var level = parseInt(dev.level.Level, 10) || 0;
        level = Math.max(
          0,
          Math.min(100, level + (act === 'levelup' ? 10 : -10))
        );
        Domoticz.request(
          'type=command&param=switchlight&idx=' +
            dev.level.idx +
            '&switchcmd=Set%20Level&level=' +
            level
        );
      } else if (act === 'summer' && dev.summer) {
        var on = /^on$/i.test(dev.summer.Status || dev.summer.Data);
        Domoticz.request(
          'type=command&param=switchlight&idx=' +
            dev.summer.idx +
            '&switchcmd=' +
            (on ? 'Off' : 'On')
        );
      }
    });
  }
})();

Dashticz.register(DT_toon);
