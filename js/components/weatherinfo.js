/* global Dashticz DT_function Domoticz */
//# sourceURL=js/components/weatherinfo.js
/* Weather Info widget: the rain forecast and the current weather of a
 * location, based on the domoticz_weatherinfo plugin
 * (https://github.com/MadPatrick/domoticz_weatherinfo). It is standalone - no
 * Domoticz device needed. The Buienradar rain forecast and the Buienradar
 * weather station data are downloaded by vendor/dashticz/weatherinfo/index.php, a
 * same-origin PHP bridge like the F1 and HP iLO widgets; the texts below
 * mirror the plugin's status line.
 *
 * It is a repeatable block (Widgets -> Weather info, multiple per screen),
 * configured per block, and dispatched on wimode ('forecast'):
 *
 *   wilat, wilon   optional location; empty = the location of Domoticz
 *   wistation      optional name of a Buienradar weather station for the
 *                  temperature, wind, description and icon (default: the
 *                  nearest station, description from Open-Meteo)
 *   wipollminutes  how often the rain forecast is downloaded (default 5)
 *   wilanguage     'nl' (default) | 'en': language of the status text, the
 *                  weather description and the wind direction
 *   wiparts        the parts of the text and their order, comma separated;
 *                  parts: status (the rain status), temp, desc, wind and logo
 *                  (the weather icon), shown after each other on one row. Default 'status,temp,desc,wind,logo' (the
 *                  plugin's Text device); a part that is left out is hidden
 *   wilayout       'card' (default): the temperature and icon on the left, the
 *                  rain forecast of the next two hours as small bars on the
 *                  right (a droplet and the status text when it stays dry);
 *                  'classic': the text row of wiparts
 *   wiicons        'animated' (default): animated SVG weather icons; 'glass':
 *                  larger frosted glass icons; 'emoji': the emoji of the plugin
 *   wibackground   true: a moving background that follows the weather and the
 *                  rain forecast as a wave instead of the bars (layout 'card')
 *   wishowicon     false: no weather icon in layout 'card' (default true)
 *   wisun          the sun in the background of a tile without icon: empty =
 *                  thin rays with sparks, 'sparks' = more sparks, 'crown' = a
 *                  ring of rays on the horizon, 'beams' = soft beams on the
 *                  horizon
 *   wispeed        speed of the moving background in percent (10-300,
 *                  default 100)
 *   wishowrainfall an extra row with the current rain intensity in mm/h, the
 *                  value of the plugin's Rainfall device (default off)
 *   wifontsize     optional font size in px (8-60); empty = the theme's
 */
var DT_weatherinfo = (function () {
  var BAR_COUNT_MAX = 24;
  var DROPLET =
    '<svg class="weatherinfo-drop" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5c-3.3 4.4-6 7.6-6 11a6 6 0 0 0 12 0c0-3.4-2.7-6.6-6-11z"/></svg>';
  var PARTS = ['status', 'temp', 'desc', 'wind', 'logo'];
  var DEFAULT_PARTS = PARTS.join(',');

  var TEXTS = {
    en: {
      rainingNow: 'Raining now',
      rainExpected: 'Rain expected',
      rainExpectedAt: 'rain expected at',
      dry: 'Dry for now',
      range: 'to',
      unit: 'mm/h',
      now: 'now',
      hour: 'h',
    },
    nl: {
      rainingNow: 'Het regent nu',
      rainExpected: 'Regen verwacht',
      rainExpectedAt: 'regen verwacht om',
      dry: 'Voorlopig droog',
      range: 'tot',
      unit: 'mm/u',
      now: 'nu',
      hour: 'uur',
    },
  };

  var COMPASS = {
    nl: ['N', 'NO', 'O', 'ZO', 'Z', 'ZW', 'W', 'NW'],
    en: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  };

  // English descriptions by Buienradar icon letter (the feed text is Dutch).
  var DESCRIPTIONS_EN = {
    a: 'Clear',
    b: 'Partly cloudy',
    j: 'Partly cloudy',
    c: 'Cloudy',
    d: 'Fog',
    n: 'Fog',
    f: 'Light rain',
    m: 'Light rain',
    q: 'Rain',
    w: 'Rain',
    g: 'Thunderstorms possible',
    s: 'Thunderstorms possible',
    t: 'Heavy snow',
    u: 'Light snow',
    v: 'Light snow',
  };
  var DRY_LETTERS = ['a', 'b', 'j', 'c', 'd', 'n'];

  // The plugin's icons: plain Unicode with U+FE0F (full colour emoji), in the
  // colour of the plugin.
  var SHAPES = {
    sun: '☀️',
    moon: '🌙️',
    cloud: '☁️',
    sun_cloud: '⛅️',
    moon_cloud: '🌙️☁️',
    fog: '🌫️',
    rain_cloud: '🌧️',
    snow: '❄️',
    lightning: '⚡️',
  };
  // Buienradar icon letter (the plugin's map) -> [shape, colour]; the night
  // icon is the same letter doubled.
  var ICONS = {
    a: ['sun', '#FFC107'],
    j: ['sun_cloud', '#FFC107'],
    b: ['sun_cloud', '#FFC107'],
    c: ['cloud', '#D3D3D3'],
    d: ['fog', '#B0B0B0'],
    n: ['fog', '#B0B0B0'],
    f: ['rain_cloud', '#4FC3F7'],
    m: ['rain_cloud', '#4FC3F7'],
    q: ['rain_cloud', '#3B82C4'],
    w: ['rain_cloud', '#3B82C4'],
    g: ['lightning', '#FFC107'],
    s: ['lightning', '#FFC107'],
    t: ['snow', '#E0F7FA'],
    u: ['snow', '#E0F7FA'],
    v: ['snow', '#E0F7FA'],
  };
  var NIGHT_ICONS = {
    sun: ['moon', '#4A6FA5'],
    sun_cloud: ['moon_cloud', '#4A6FA5'],
  };
  var DEFAULT_ICON = ['cloud', '#D3D3D3'];
  var DRY_SHAPES = ['sun', 'moon', 'sun_cloud', 'moon_cloud', 'cloud', 'fog'];
  // Dutch feed text -> icon letter, when the feed gives no usable icon.
  var KEYWORDS = [
    [/onweer/i, 'g'],
    [/hagel|sneeuw/i, 't'],
    [/mist|nevel/i, 'd'],
    [/regen|bui|motregen/i, 'q'],
    [/gedeeltelijk|opklaring|half/i, 'j'],
    [/bewolkt/i, 'c'],
    [/onbewolkt|zonnig|helder/i, 'a'],
  ];

  // The animated icons: inline SVG (64x64) animated by css/creative.css
  // (.weatherinfo-svg), no images or libraries. Keyed like SHAPES.
  var CLOUD =
    '<path class="wi-drift" fill="#E3E9F0" d="M20 48h27a10.5 10.5 0 0 0 1.6-20.9A14.5 14.5 0 0 0 21 30.5 8.8 8.8 0 0 0 20 48z"/>';
  var DARK_CLOUD =
    '<path class="wi-drift" fill="#9AA5B1" d="M20 40h27a10.5 10.5 0 0 0 1.6-20.9A14.5 14.5 0 0 0 21 22.5 8.8 8.8 0 0 0 20 40z"/>';
  var SUN =
    '<g class="wi-spin"><g stroke="#FFB300" stroke-width="3" stroke-linecap="round">' +
    '<path d="M32 6v7M32 51v7M6 32h7M51 32h7M13.6 13.6l5 5M45.4 45.4l5 5M13.6 50.4l5-5M45.4 18.6l5-5"/>' +
    '</g></g><circle cx="32" cy="32" r="12" fill="#FFC107"/>';
  var MOON =
    '<path class="wi-glow" fill="#FFE082" d="M40 10a22 22 0 1 0 14 38A18 18 0 0 1 40 10z"/>' +
    '<circle class="wi-twinkle" cx="50" cy="16" r="1.8" fill="#FFF8E1"/>' +
    '<circle class="wi-twinkle wi-d2" cx="56" cy="28" r="1.3" fill="#FFF8E1"/>';
  var DROPS =
    '<g stroke="#4FC3F7" stroke-width="3" stroke-linecap="round">' +
    '<path class="wi-fall" d="M25 52l-2 5"/><path class="wi-fall wi-d2" d="M34 52l-2 5"/>' +
    '<path class="wi-fall wi-d3" d="M43 52l-2 5"/></g>';
  var FLAKES =
    '<g fill="#E0F7FA"><circle class="wi-snowfall" cx="25" cy="54" r="2.2"/>' +
    '<circle class="wi-snowfall wi-d2" cx="34" cy="54" r="2.2"/>' +
    '<circle class="wi-snowfall wi-d3" cx="43" cy="54" r="2.2"/></g>';
  var BOLT =
    '<path class="wi-flash" fill="#FFC107" d="M35 38l-9 13h7l-3 10 12-15h-7l4-8z"/>';
  var FOG =
    '<g stroke="#B0BEC5" stroke-width="4" stroke-linecap="round">' +
    '<path class="wi-slide" d="M14 24h36"/><path class="wi-slide wi-d2" d="M10 34h40"/>' +
    '<path class="wi-slide wi-d3" d="M16 44h34"/></g>';
  var SVG_ICONS = {
    sun: SUN,
    moon: MOON,
    cloud: CLOUD,
    sun_cloud:
      '<svg x="0" y="-4" width="42" height="42" viewBox="0 0 64 64">' +
      SUN +
      '</svg>' +
      CLOUD,
    moon_cloud:
      '<svg x="0" y="-4" width="42" height="42" viewBox="0 0 64 64">' +
      MOON +
      '</svg>' +
      CLOUD,
    fog: FOG,
    rain_cloud: CLOUD + DROPS,
    snow: CLOUD + FLAKES,
    lightning: DARK_CLOUD + BOLT,
  };

  // The glass icons (wiicons 'glass'): a frosted cloud with a coloured glow
  // behind it. The gradients get ids of their own per icon ({id}), because a
  // gradient in a hidden tile cannot be used by a visible one.
  var GLASS_DEFS =
    '<defs><linearGradient id="{id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".5" stop-color="#cfe2ff" stop-opacity=".38"/><stop offset="1" stop-color="#9dbcf5" stop-opacity=".3"/></linearGradient>' +
    '<linearGradient id="{id}e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".15"/></linearGradient>' +
    '<linearGradient id="{id}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffcf4a"/><stop offset="1" stop-color="#ff5a7d"/></linearGradient>' +
    '<linearGradient id="{id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b79bff"/><stop offset="1" stop-color="#4b6bff"/></linearGradient>' +
    [
      ['b', '#5b8dff'],
      ['v', '#7a5cff'],
      ['o', '#ff8a5a'],
    ]
      .map(function (glow) {
        return (
          '<radialGradient id="{id}' +
          glow[0] +
          '"><stop offset="0" stop-color="' +
          glow[1] +
          '" stop-opacity=".9"/><stop offset="1" stop-color="' +
          glow[1] +
          '" stop-opacity="0"/></radialGradient>'
        );
      })
      .join('') +
    '</defs>';
  var GLASS_CLOUD =
    '<g class="wi-float"><path d="M17 48h31a11.5 11.5 0 0 0 1.4-22.9A16 16 0 0 0 18.8 29 9.6 9.6 0 0 0 17 48z" fill="url(#{id}g)" stroke="url(#{id}e)" stroke-width="1.1"/>' +
    '<path d="M21 28a14 14 0 0 1 17-11" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="1.4" stroke-linecap="round"/></g>';
  var GLASS_LIGHT =
    '<circle cx="42" cy="26" r="17" fill="url(#{id}b)"/>' + GLASS_CLOUD;
  var GLASS_DARK =
    '<circle cx="24" cy="34" r="17" fill="url(#{id}v)"/><circle cx="43" cy="28" r="17" fill="url(#{id}b)"/>' +
    GLASS_CLOUD;
  var GLASS_SUN =
    '<circle class="wi-pulse" cx="32" cy="32" r="31" fill="url(#{id}o)"/><circle cx="32" cy="32" r="17" fill="url(#{id}s)" stroke="url(#{id}e)"/>';
  var GLASS_MOON =
    '<circle class="wi-pulse" cx="30" cy="34" r="29" fill="url(#{id}v)"/><path d="M38 9a23 23 0 1 0 17 35A20 20 0 0 1 38 9z" fill="url(#{id}m)" stroke="url(#{id}e)"/>' +
    '<circle class="wi-twinkle" cx="50" cy="17" r="1.8" fill="#fff"/><circle class="wi-twinkle wi-d2" cx="56" cy="30" r="1.3" fill="#fff"/>';

  function glassUp(html) {
    return '<g transform="translate(0 -7)">' + html + '</g>';
  }

  // The same shape three times under the cloud, one after the other.
  function glassThree(cls, path) {
    return [
      [23, 54, ''],
      [34, 56, ' wi-d2'],
      [44, 54, ' wi-d3'],
    ]
      .map(function (at) {
        return (
          '<g transform="translate(' +
          at[0] +
          ' ' +
          at[1] +
          ')"><path class="' +
          cls +
          at[2] +
          '" ' +
          path +
          '/></g>'
        );
      })
      .join('');
  }

  function glassBehind(html) {
    return (
      '<svg x="22" y="-3" width="42" height="42" viewBox="0 0 64 64" overflow="visible">' +
      html +
      '</svg>' +
      '<g transform="translate(-3 5)">' +
      GLASS_CLOUD +
      '</g>'
    );
  }

  var GLASS_ICONS = {
    sun: GLASS_SUN,
    moon: GLASS_MOON,
    cloud: GLASS_LIGHT,
    sun_cloud: glassBehind(GLASS_SUN),
    moon_cloud: glassBehind(GLASS_MOON),
    fog: [
      [12, 18, 44, ''],
      [6, 28, 46, ' wi-d2'],
      [14, 38, 42, ' wi-d3'],
    ]
      .map(function (bar) {
        return (
          '<rect class="wi-slide' +
          bar[3] +
          '" x="' +
          bar[0] +
          '" y="' +
          bar[1] +
          '" width="' +
          bar[2] +
          '" height="8" rx="4" fill="url(#{id}g)" stroke="url(#{id}e)" stroke-width=".8"/>'
        );
      })
      .join(''),
    rain_cloud:
      glassUp(GLASS_DARK) +
      glassThree(
        'wi-fall',
        'fill="#48b7ff" d="M0-5c-2 3-3.4 4.7-3.4 6.6a3.4 3.4 0 0 0 6.8 0c0-1.9-1.4-3.6-3.4-6.6z"'
      ),
    snow:
      glassUp(GLASS_LIGHT) +
      glassThree(
        'wi-snowfall',
        'stroke="#fff" stroke-width="1.4" stroke-linecap="round" d="M0-3.6V3.6M-3.1-1.8L3.1 1.8M-3.1 1.8L3.1-1.8"'
      ),
    lightning:
      glassUp(GLASS_DARK) +
      '<path class="wi-flash" d="M36 34l-11 14h8l-4 12 14-17h-8l5-9z" fill="url(#{id}s)"/>',
  };
  var glassCount = 0;

  function glassIcon(shape) {
    var id = 'wiglass' + ++glassCount;
    return (GLASS_DEFS + GLASS_ICONS[shape]).replace(/\{id\}/g, id);
  }

  // ---- The moving background (wibackground) ----

  var TAU = Math.PI * 2;
  // Speed of all movement in the background at wispeed 100; 1 was too restless
  // on a standby screen.
  var BACKGROUND_SPEED = 0.4;
  var WIND_LINES_BFT = 5; // wind lines from a fresh breeze
  // Fixed random numbers for the particles, shared by all tiles.
  var PARTICLES = [];
  for (var i = 0; i < 90; i++) {
    PARTICLES.push({
      x: Math.random(),
      y: Math.random(),
      z: 0.35 + Math.random() * 0.65, // depth: size, speed and brightness
      p: Math.random() * TAU,
    });
  }

  function mod(a, b) {
    return ((a % b) + b) % b;
  }

  function gradient(ctx, x0, y0, x1, y1, colors) {
    var fill = ctx.createLinearGradient(x0, y0, x1, y1);
    colors.forEach(function (color, index) {
      fill.addColorStop(index / (colors.length - 1), color);
    });
    return fill;
  }

  function softDot(ctx, x, y, radius, rgb, alpha) {
    var fill = ctx.createRadialGradient(x, y, 0, x, y, radius);
    fill.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')');
    fill.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = fill;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  // Every scene gets (ctx, width, height, time in ms, scene); scene.way is the
  // distance the wind has blown, so a change of wind makes nothing jump.
  function drawWind(ctx, w, h, time, scene) {
    var wind = scene.wind;
    ctx.lineWidth = 1.6;
    PARTICLES.slice(0, 8 + Math.min(wind, 10) * 5).forEach(function (p) {
      var length = 30 + wind * 16 * p.z;
      var span = w + 2 * length;
      var x = mod(p.x * span + scene.way * p.z, span) - length;
      ctx.strokeStyle = gradient(ctx, x, 0, x + length, 0, [
        'rgba(130,200,240,0)',
        'rgba(130,200,240,' + 0.6 * p.z + ')',
      ]);
      ctx.beginPath();
      for (var k = 0; k <= length; k += 6) {
        var at = x + k;
        ctx.lineTo(
          at,
          p.y * h +
            Math.sin(at / 70 + p.p) * 7 +
            Math.sin(at / 31 + time / 900 + p.p * 2) * 2.5
        );
      }
      ctx.stroke();
    });
  }

  // The sun or the moon at the right of the tile, for a tile without the
  // weather icon.
  function drawSun(ctx, w, h, time, scene) {
    var style = scene && scene.sunStyle;
    if (style && SUN_STYLES[style]) {
      SUN_STYLES[style](ctx, w, h, time);
    } else {
      drawClassicSun(ctx, w, h, time);
    }
    fadeRightEdge(ctx, w, h);
  }

  // Partly cloudy by day: a soft half sun over the top edge, above the middle
  // of the tile, behind the clouds. 30% more transparent than the first
  // design.
  function drawTopSun(ctx, w, h, time) {
    var x = w * 0.56;
    var pulse = 0.85 + 0.15 * Math.sin(time / 1800);
    softDot(ctx, x, -h * 0.1, h * 1.5, '255,190,100', 0.21 * pulse);
    softDot(ctx, x, -h * 0.05, h * 0.55, '255,225,160', 0.455 * pulse);
    fadeRightEdge(ctx, w, h);
  }

  // The light fades smoothly to black at the right edge of the tile.
  function fadeRightEdge(ctx, w, h) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = gradient(ctx, w * 0.9, 0, w, 0, [
      'rgba(0,0,0,0)',
      'rgba(0,0,0,1)',
    ]);
    ctx.fillRect(w * 0.9, 0, w * 0.1 + 1, h);
    ctx.restore();
  }

  // The sun style 'classic': the sun with thin rays and sparks of light.
  function drawClassicSun(ctx, w, h, time) {
    var x = w * 0.88;
    var y = h * 0.45;
    var radius = Math.min(h * 0.17, w * 0.05);
    var pulse = 0.5 + 0.5 * Math.sin(time / 1300);
    // Thin rays that turn very slowly.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time / 6400);
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.9;
    for (var n = 0; n < 30; n++) {
      var length = h * (n % 2 ? 0.55 : 0.95);
      ctx.rotate(TAU / 30);
      ctx.strokeStyle = gradient(ctx, radius * 1.45, 0, length, 0, [
        'rgba(255,205,120,0.22)',
        'rgba(255,180,90,0)',
      ]);
      ctx.beginPath();
      ctx.moveTo(radius * 1.45, 0);
      ctx.lineTo(length, 0);
      ctx.stroke();
    }
    ctx.restore();
    // Sparks of light that float away from the sun, most of them to the left.
    PARTICLES.slice(0, 34).forEach(function (p, i) {
      var way = mod(time / (4400 + p.p * 520) + p.x, 1);
      var angle = p.p + Math.sin(time / 1600 + i) * 0.15;
      var distance = radius * 1.2 + way * w * 0.62 * p.z;
      var side = i % 5 ? -1 : 0.25;
      softDot(
        ctx,
        x + side * Math.abs(Math.cos(angle)) * distance,
        y + Math.sin(angle) * distance * 0.42 + Math.sin(time / 360 + p.p) * 3,
        2 + 4.5 * p.z,
        '255,205,120',
        0.75 * Math.sin(Math.PI * way)
      );
    });
    softDot(ctx, x, y, h * 0.55, '255,165,70', 0.2 + 0.06 * pulse);
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = gradient(
      ctx,
      x - radius,
      y - radius,
      x + radius,
      y + radius,
      ['#ffe08a', '#ffb45c', '#f58a5a']
    );
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // The sun styles 'sparks', 'crown' and 'beams': the sun low on the horizon
  // (crown, beams) or free in the tile (sparks). Positions follow the size of
  // the tile.
  function rayLine(ctx, angle, from, to, alpha, width) {
    var cos = Math.cos(angle);
    var sin = Math.sin(angle);
    ctx.strokeStyle = gradient(
      ctx,
      cos * from,
      sin * from,
      cos * to,
      sin * to,
      ['rgba(255,208,125,' + alpha + ')', 'rgba(255,180,90,0)']
    );
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cos * from, sin * from);
    ctx.lineTo(cos * to, sin * to);
    ctx.stroke();
  }

  // A soft beam of light of the sun; to the right it is weaker.
  function lightBeam(ctx, angle, width, length, alpha) {
    var cos = Math.cos(angle);
    var level = alpha * (cos > 0 ? 1 - 0.82 * cos : 1);
    ctx.fillStyle = gradient(
      ctx,
      0,
      0,
      cos * length,
      Math.sin(angle) * length,
      [
        'rgba(255,205,120,' + level + ')',
        'rgba(255,185,95,' + level * 0.35 + ')',
        'rgba(255,170,80,0)',
      ]
    );
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(
      Math.cos(angle - width) * length,
      Math.sin(angle - width) * length
    );
    ctx.lineTo(
      Math.cos(angle + width) * length,
      Math.sin(angle + width) * length
    );
    ctx.fill();
  }

  // The sun on the horizon: a glow, the sun itself (half hidden) and a thin
  // horizon line. draw(ctx, x, y, radius) paints the rays above the horizon.
  function drawHorizonSun(ctx, w, h, time, drawRays) {
    var horizon = h * 0.78;
    var x = w * 0.86;
    var radius = Math.min(h * 0.17, w * 0.05);
    var y = horizon - h * 0.09;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, horizon);
    ctx.clip();
    ctx.save();
    ctx.translate(x, horizon);
    ctx.scale(3.2, 0.55);
    softDot(ctx, 0, 0, h * 0.9, '255,140,50', 0.34);
    ctx.restore();
    softDot(ctx, x, y, h * 1.2, '255,150,50', 0.22);
    ctx.save();
    ctx.translate(x, y);
    drawRays(ctx, radius);
    ctx.restore();
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = gradient(
      ctx,
      x - radius,
      y - radius,
      x + radius,
      y + radius,
      ['#ffe08a', '#ffb45c', '#f58a5a']
    );
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = gradient(ctx, w * 0.3, 0, w, 0, [
      'rgba(255,190,100,0)',
      'rgba(255,190,100,.55)',
      'rgba(255,190,100,.2)',
    ]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(w * 0.3, horizon);
    ctx.lineTo(w, horizon);
    ctx.stroke();
    // A faint glow in the water under the sun.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, horizon, w, h - horizon);
    ctx.clip();
    ctx.translate(x, horizon);
    ctx.scale(0.6, 1);
    softDot(ctx, 0, 0, 60, '255,170,70', 0.2);
    ctx.restore();
  }

  // Eight wide beams over the upper half that sway slowly.
  function drawSunBeams(ctx, w, h, time) {
    drawHorizonSun(ctx, w, h, time, function (c) {
      for (var k = 0; k < 9; k++) {
        var angle =
          -Math.PI + (k / 8) * Math.PI + Math.sin(time / 3200 + k * 1.2) * 0.04;
        lightBeam(
          c,
          angle,
          0.075 + 0.015 * Math.sin(time / 2300 + k),
          w * 0.85,
          0.26
        );
      }
    });
  }

  // A ring of thin rays that turns very slowly.
  function drawSunCrown(ctx, w, h, time) {
    drawHorizonSun(ctx, w, h, time, function (c, radius) {
      c.rotate(time / 7000);
      for (var k = 0; k < 36; k++) {
        c.rotate(TAU / 36);
        rayLine(c, 0, radius * 1.4, h * (k % 2 ? 0.6 : 1.05), 0.3, 1);
      }
    });
  }

  // The sun with thin rays and many sparks of light drifting to the left.
  function drawSunSparks(ctx, w, h, time) {
    var x = w * 0.88;
    var y = h * 0.46;
    var radius = Math.min(h * 0.15, w * 0.05);
    softDot(ctx, x, y, h * 0.8, '255,165,70', 0.22);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time / 6400);
    for (var n = 0; n < 36; n++) {
      ctx.rotate(TAU / 36);
      rayLine(ctx, 0, radius * 1.4, h * 0.9, 0.24, 0.9);
    }
    ctx.restore();
    PARTICLES.forEach(function (p) {
      var way = mod(time / (5200 + p.p * 600) + p.x, 1);
      var distance = radius * 1.3 + way * w * 0.85 * p.z;
      softDot(
        ctx,
        x - Math.abs(Math.cos(p.p)) * distance,
        y + Math.sin(p.p) * distance * 0.45 + Math.sin(time / 400 + p.p) * 3,
        1.5 + 4 * p.z,
        '255,210,130',
        0.85 * Math.sin(Math.PI * way)
      );
    });
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = gradient(
      ctx,
      x - radius,
      y - radius,
      x + radius,
      y + radius,
      ['#ffe08a', '#ffb45c', '#f58a5a']
    );
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  var SUN_STYLES = {
    sparks: drawSunSparks,
    crown: drawSunCrown,
    beams: drawSunBeams,
  };

  // The stars of the night sky. With drift they float slowly to the left (a
  // clear sky); without, they stay where they are (an overcast sky, where the
  // clouds are the ones that move). Now and then one star sparkles.
  var STAR_COUNT = 45;
  function starPosition(p, w, h, time, drift) {
    var x = p.x * w;
    if (drift) x -= (time / 1000) * (1.2 + 2 * p.z);
    return [mod(x, w), p.y * h];
  }

  function drawStars(ctx, w, h, time, drift) {
    PARTICLES.slice(0, STAR_COUNT).forEach(function (p) {
      var at = starPosition(p, w, h, time, drift);
      ctx.fillStyle =
        'rgba(255,255,255,' +
        (0.2 + 0.6 * Math.abs(Math.sin((time / 1300) * p.z + p.p))) +
        ')';
      ctx.beginPath();
      ctx.arc(at[0], at[1], 1.4 * p.z, 0, TAU);
      ctx.fill();
    });
    // A few random stars sparkle, each on its own rhythm of four to nine
    // seconds, so now and then one, two or three stars sparkle together.
    for (var track = 0; track < 6; track++) {
      var q = PARTICLES[track + 40];
      var period = 4000 + q.z * 5000;
      var shifted = time + q.p * period;
      var round = Math.floor(shifted / period);
      var phase = (shifted % period) / 1800;
      if (phase >= 1) continue;
      var star = PARTICLES[(round * 13 + track * 7 + 3) % STAR_COUNT];
      var spot = starPosition(star, w, h, time, drift);
      var level = Math.sin(Math.PI * phase);
      var size = 6 + 9 * level;
      softDot(
        ctx,
        spot[0],
        spot[1],
        10 + 8 * level,
        '210,225,255',
        0.5 * level
      );
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255,255,255,' + 0.9 * level + ')';
      ctx.beginPath();
      ctx.moveTo(spot[0] - size, spot[1]);
      ctx.lineTo(spot[0] + size, spot[1]);
      ctx.moveTo(spot[0], spot[1] - size);
      ctx.lineTo(spot[0], spot[1] + size);
      ctx.stroke();
    }
  }

  function drawMoon(ctx, w, h, time, scene) {
    var x = w * 0.88;
    var y = h * 0.45;
    var radius = Math.min(h * 0.17, w * 0.05);
    // The stars float by in a clear sky and stand still behind the clouds.
    drawStars(ctx, w, h, time, !(scene && scene.shape === 'moon_cloud'));
    softDot(ctx, x, y, h * 0.55, '120,130,255', 0.26);
    ctx.fillStyle = gradient(
      ctx,
      x - radius,
      y - radius,
      x + radius,
      y + radius,
      ['#fff', '#c3c9ff', '#7f8cff']
    );
    // The crescent: the outer edge, and the inner edge back.
    ctx.beginPath();
    ctx.arc(x, y, radius, Math.PI * 0.12, Math.PI * 1.38);
    ctx.arc(
      x + radius * 0.52,
      y - radius * 0.38,
      radius * 0.83,
      Math.PI * 1.22,
      Math.PI * 0.28,
      true
    );
    ctx.fill();
    fadeRightEdge(ctx, w, h);
  }

  // Two soft clouds, drawn once: round puffs on a flat base, light at the top
  // and dark below.
  var cloudImages = null;
  function getClouds() {
    if (cloudImages) return cloudImages;
    cloudImages = [
      [
        [70, 92, 40],
        [118, 66, 50],
        [172, 56, 54],
        [226, 78, 44],
        [262, 98, 32],
        [150, 98, 46],
        [205, 102, 42],
      ],
      [
        [58, 100, 32],
        [104, 82, 42],
        [152, 88, 38],
        [198, 64, 50],
        [246, 86, 42],
        [128, 106, 36],
        [190, 104, 42],
      ],
    ].map(function (puffs) {
      var image = document.createElement('canvas');
      image.width = 320;
      image.height = 160;
      var ctx = image.getContext('2d');
      puffs.forEach(function (puff) {
        var fill = ctx.createRadialGradient(
          puff[0],
          puff[1],
          puff[2] * 0.35,
          puff[0],
          puff[1],
          puff[2]
        );
        fill.addColorStop(0, 'rgba(255,255,255,.95)');
        fill.addColorStop(0.6, 'rgba(255,255,255,.6)');
        fill.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = fill;
        ctx.fillRect(0, 0, 320, 160);
      });
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = gradient(ctx, 0, 15, 0, 140, [
        '#dfe8f5',
        '#8d9db5',
        '#3d495e',
      ]);
      ctx.fillRect(0, 0, 320, 160);
      return image;
    });
    return cloudImages;
  }

  // Clouds that drift with the wind: a few with a partly cloudy sky, a closed
  // row with an overcast sky. From WIND_LINES_BFT the wind lines are added.
  function drawClouds(ctx, w, h, time, scene) {
    var images = getClouds();
    var overcast = scene.shape === 'cloud';
    if (!scene.icon && scene.shape === 'sun_cloud') {
      drawTopSun(ctx, w, h, time);
    }
    if (!scene.icon && scene.shape === 'moon_cloud') {
      drawMoon(ctx, w, h, time, scene);
    }
    if (scene.night && overcast) drawStars(ctx, w, h, time, false);
    var size = h * (overcast ? 2.1 : 1.7);
    var count = overcast
      ? Math.max(6, Math.round((w / size) * 3))
      : Math.max(3, Math.round((w / size) * 1.1));
    for (var n = 0; n < count; n++) {
      var p = PARTICLES[n];
      var width = size * (0.6 + 0.4 * p.z);
      var span = w + size * 2;
      var speed = 0.1 + 0.16 * p.z;
      var x =
        mod(((n + p.x * 0.5) / count) * span + scene.way * speed, span) - size;
      var y = h * (0.02 + 0.42 * p.y) - width * 0.16;
      ctx.globalAlpha = (overcast ? 0.4 : 0.34) * (0.55 + 0.45 * p.z);
      ctx.drawImage(images[n % 2], x, y, width, width / 2);
    }
    ctx.globalAlpha = 1;
    if (scene.wind >= WIND_LINES_BFT) drawWind(ctx, w, h, time, scene);
  }

  function drawRain(ctx, w, h, time, scene) {
    var slant = 2 + scene.wind * 1.5;
    var ground = h - 12;
    // 35 drops for a drizzle up to 180 for heavy rain.
    var count = Math.round(35 + Math.min(1, scene.mm / 8) * 145);
    ctx.lineCap = 'round';
    for (var n = 0; n < count; n++) {
      var p = PARTICLES[n % PARTICLES.length];
      var second = n >= PARTICLES.length ? 1 : 0;
      var k = mod(time / (650 - 220 * p.z) + p.p + second * 0.5, 1);
      var x0 = mod(p.x + second * 0.37, 1) * w;
      var x = x0 + (k - 1) * slant * 4;
      var length = 15 * p.z;
      ctx.strokeStyle = 'rgba(120,205,255,' + (0.2 + 0.6 * p.z) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, k * ground);
      ctx.lineTo(x - (slant * length) / 18, k * ground - length);
      ctx.stroke();
      if (k < 0.28) {
        // The ring of the drop that has just landed.
        ctx.strokeStyle = 'rgba(170,225,255,' + 0.6 * (1 - k * 3.5) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(
          x0,
          ground + p.z * 4,
          k * 40 * p.z + 1,
          k * 9 * p.z + 0.5,
          0,
          0,
          TAU
        );
        ctx.stroke();
      }
    }
    ctx.lineCap = 'butt';
  }

  function drawSnow(ctx, w, h, time, scene) {
    PARTICLES.forEach(function (p) {
      var y = mod(p.y * (h + 16) + time * 0.022 * p.z, h + 16) - 8;
      var x =
        mod(
          p.x * w + Math.sin(time / 1100 + p.p) * 9 + scene.way * 0.12 * p.z,
          w + 16
        ) - 8;
      if (p.z > 0.9) {
        softDot(ctx, x, y, 9, '225,240,255', 0.55);
        return;
      }
      ctx.fillStyle = 'rgba(255,255,255,' + p.z + ')';
      ctx.beginPath();
      ctx.arc(x, y, 1 + 2.3 * p.z, 0, TAU);
      ctx.fill();
    });
  }

  function drawFog(ctx, w, h, time) {
    for (var i = 0; i < 7; i++) {
      var veil = function (x) {
        return (
          h * (0.1 + i * 0.125) +
          Math.sin(
            x / (90 + i * 13) + (time / (2600 - i * 150)) * (i % 2 ? 1 : -1) + i
          ) *
            6
        );
      };
      var x;
      ctx.beginPath();
      for (x = 0; x <= w + 6; x += 6) ctx.lineTo(x, veil(x));
      for (x = w + 6; x >= 0; x -= 6) {
        ctx.lineTo(x, veil(x) + 9 + Math.sin(x / 70 + i) * 4);
      }
      var light = 0.5 + 0.35 * Math.sin(time / 2400 + i * 1.8);
      ctx.fillStyle = gradient(ctx, 0, 0, w, 0, [
        'rgba(200,212,228,.03)',
        'rgba(200,212,228,' + (0.3 * light + 0.08) + ')',
        'rgba(200,212,228,.04)',
      ]);
      ctx.fill();
    }
  }

  // A clear sky only has a scene when the tile shows no weather icon.
  var SCENES = {
    sun: drawSun,
    moon: drawMoon,
    cloud: drawClouds,
    sun_cloud: drawClouds,
    moon_cloud: drawClouds,
    fog: drawFog,
    rain_cloud: drawRain,
    lightning: drawRain,
    snow: drawSnow,
  };

  // The wave is full height at this rain intensity in mm/h; below that the
  // height grows linearly with the rain intensity.
  var WAVE_FULL_MM = 20;

  // Height of the wave (0-1) for a raw Buienradar value (mm/h = 10^((raw -
  // 109) / 32)). Light rain stays a low wave at the bottom of the tile.
  function waveHeight(raw) {
    var mm = raw > 0 ? Math.pow(10, (raw - 109) / 32) : 0;
    return raw > 0 ? Math.max(0.05, Math.min(1, mm / WAVE_FULL_MM)) : 0;
  }

  // The wave is drawn at 60% of its full height.
  var WAVE_SCALE = 0.6;

  // The rain forecast from now (left) to the last value (right).
  function drawWave(ctx, w, h, time, scene) {
    var last = scene.rain.length - 1;
    var edge = 0.09; // the sides of the canvas fade out
    function rainAt(x) {
      var at = ((x / w - edge) / (1 - 2 * edge)) * last;
      at = Math.max(0, Math.min(last, at));
      var low = Math.floor(at);
      var high = Math.min(last, low + 1);
      return (
        scene.rain[low] + (scene.rain[high] - scene.rain[low]) * (at - low)
      );
    }
    [
      [1, 0, 700],
      [1.12, 2, 500],
    ].forEach(function (layer) {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (var x = 0; x <= w + 4; x += 4) {
        var rain = rainAt(x);
        // While it is still dry the wave sinks out of sight and only rises
        // from the moment rain is expected (0.05 is the lowest wet value).
        var wet = Math.min(1, rain / 0.05);
        ctx.lineTo(
          x,
          h -
            wet * 13 -
            (h - 13) * 0.74 * WAVE_SCALE * rain * layer[0] -
            wet *
              Math.sin(x / 38 + time / layer[2] + layer[1]) *
              (2 + 2.5 * Math.min(1, rain * 3))
        );
      }
      ctx.lineTo(w, h);
      ctx.fillStyle = gradient(ctx, 0, h * 0.25, 0, h, [
        'rgba(79,195,247,.5)',
        'rgba(20,80,150,.35)',
      ]);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.font = scene.font;
    ctx.textAlign = 'center';
    scene.labels.forEach(function (label, index) {
      if (label) ctx.fillText(label, w * (edge + 0.41 * index), h - 4);
    });
  }

  function startBackground(me, canvas) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var last = 0;
    me.wiCanvas = canvas; // the canvas with a running loop
    function frame(time) {
      if (me.wiCanvas !== canvas) return;
      if (!document.body.contains(canvas) || !me.wiScene) {
        me.wiCanvas = null; // the next refresh starts it again
        return;
      }
      window.requestAnimationFrame(frame);
      var passed = time - last;
      if (passed < 38) return; // about 25 frames a second is enough
      last = time;
      var w = canvas.clientWidth;
      var h = canvas.clientHeight;
      if (!w || !h) return; // hidden
      var scale = Math.min(1.5, window.devicePixelRatio || 1);
      var pixels = [Math.round(w * scale), Math.round(h * scale)];
      if (canvas.width !== pixels[0]) canvas.width = pixels[0];
      if (canvas.height !== pixels[1]) canvas.height = pixels[1];
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, w, h);
      var scene = me.wiScene;
      var step = Math.min(passed, 100) * scene.speed;
      me.wiTime = (me.wiTime || 0) + step;
      me.wiWay = (me.wiWay || 0) + step * (0.012 + scene.wind * 0.028);
      scene.way = me.wiWay;
      if (scene.draw) scene.draw(ctx, w, h, me.wiTime, scene);
      if (scene.rain) drawWave(ctx, w, h, me.wiTime, scene);
    }
    window.requestAnimationFrame(frame);
  }

  // What the background shows for this reply, or null for no background:
  // without weather, and with a clear sky while it stays dry. The wave is only
  // there when rain is in the forecast.
  function backgroundScene(res, block) {
    var rain = res.rain && res.rain.length ? parseRain(res.rain) : null;
    if (!res.weather) return null;
    var shape = weatherIcon(res.weather, !!rain && rain.mmNow > 0)[0];
    var icon = showIcon(block);
    var scene = {
      shape: shape,
      icon: icon,
      draw:
        icon && (shape === 'sun' || shape === 'moon') ? null : SCENES[shape],
      wind: Math.max(0, Number(res.weather.windBft) || 0),
      sunStyle: sunStyle(block),
      night: res.weather.isDay === false,
      mm: rain ? rain.mmNow : 0,
      rain: null,
    };
    if (rain && rain.maxRaw) {
      var texts = TEXTS[lang(block)];
      var rows = res.rain.slice(0, BAR_COUNT_MAX);
      scene.rain = rows.map(function (row) {
        return waveHeight(parseInt(row[0], 10) || 0);
      });
      // Two hours in steps of 5 minutes; a shorter forecast gets its end time.
      scene.labels =
        rows.length > 21
          ? [texts.now, '+1 ' + texts.hour, '+2 ' + texts.hour]
          : [texts.now, '', rows.length > 1 ? rows[rows.length - 1][1] : ''];
    }
    return scene.draw || scene.rain ? scene : null;
  }

  // The style of the sun in the background: classic, sparks, crown or beams.
  function sunStyle(block) {
    var style = String(block.wisun || '');
    return SUN_STYLES[style] ? style : '';
  }

  function backgroundSpeed(block) {
    return (
      (BACKGROUND_SPEED *
        DT_function.clampNumber(block.wispeed, 100, 10, 300, true)) /
      100
    );
  }

  function hasBackground(block) {
    return isOn(block.wibackground) && block.wilayout !== 'classic';
  }

  function updateBackground(me, res) {
    var scene = hasBackground(me.block) ? backgroundScene(res, me.block) : null;
    if (!scene && !me.wiScene) return;
    me.wiScene = scene;
    var $tile = me.$mountPoint
      .find('.weatherinfo-block')
      .addBack('.weatherinfo-block')
      .first();
    var $canvas = $tile.children('.weatherinfo-bg');
    if (!scene) {
      $canvas.remove();
      return;
    }
    if (!$canvas.length) {
      $canvas = $(
        '<canvas class="weatherinfo-bg" aria-hidden="true"></canvas>'
      );
      $tile.append($canvas);
    }
    scene.speed = backgroundSpeed(me.block);
    scene.font = '12px ' + window.getComputedStyle($canvas[0]).fontFamily;
    if (me.wiCanvas !== $canvas[0]) startBackground(me, $canvas[0]);
  }

  return {
    name: 'weatherinfo',
    canHandle: function (block) {
      return !!(block && block.wimode === 'forecast');
    },
    defaultCfg: {
      width: 4,
      icon: 'fas fa-cloud-sun-rain',
      refresh: 60,
      containerClass: 'weatherinfo-block dt-widget-rows',
    },
    // Mounting calls refresh() itself when block.refresh is set.
    run: function (me) {
      if (!me.block.refresh) refresh(me);
    },
    refresh: refresh,
    // Exposed for the tests.
    parseRain: parseRain,
    rainStatus: rainStatus,
    rawToMm: rawToMm,
    compass: compass,
    weatherIcon: weatherIcon,
    partsList: partsList,
    partsHtml: partsHtml,
    cardHtml: cardHtml,
    barHeight: barHeight,
    waveHeight: waveHeight,
    backgroundScene: backgroundScene,
    backgroundSpeed: backgroundSpeed,
    render: render,
    parseCoordinate: parseCoordinate,
  };

  function esc(value) {
    return DT_function.escapeHtml(value);
  }

  function lang(block) {
    return block.wilanguage === 'en' ? 'en' : 'nl';
  }

  // block.wiparts -> the known parts, each once, in the order of the block.
  function partsList(block) {
    var parts = String(
      block && typeof block.wiparts === 'string' ? block.wiparts : DEFAULT_PARTS
    )
      .split(',')
      .map(function (part) {
        return part.trim();
      })
      .filter(function (part, index, list) {
        return PARTS.indexOf(part) > -1 && list.indexOf(part) === index;
      });
    return parts.length ? parts : PARTS.slice();
  }

  // One decimal, with a comma in Dutch.
  function fmt(value, language) {
    var text = value.toFixed(1);
    return language === 'nl' ? text.replace('.', ',') : text;
  }

  // Raw Buienradar value (0-255) -> mm/h.
  function rawToMm(raw) {
    return raw === 0 ? 0 : Math.pow(10, (raw - 109) / 32);
  }

  function compass(degrees, language) {
    var dirs = COMPASS[language] || COMPASS.nl;
    return dirs[((Math.floor((degrees + 22.5) / 45) % 8) + 8) % 8];
  }

  // A latitude or longitude from the block ("52,37" is accepted) -> number,
  // or null when it is empty or not a number.
  function parseCoordinate(value) {
    var text = String(value === undefined || value === null ? '' : value)
      .trim()
      .replace(',', '.');
    var number = parseFloat(text);
    return text !== '' && isFinite(text) && !isNaN(number) ? number : null;
  }

  // The location of the block, else the one of Domoticz: {lat, lon} or null.
  function location(block) {
    var lat = parseCoordinate(block.wilat);
    var lon = parseCoordinate(block.wilon);
    if (lat === null || lon === null) {
      var domoticz = {};
      try {
        domoticz = (Domoticz.getAllDevices()['_settings'] || {}).Location || {};
      } catch (e) {
        domoticz = {};
      }
      if (lat === null) lat = parseCoordinate(domoticz.Latitude);
      if (lon === null) lon = parseCoordinate(domoticz.Longitude);
    }
    return lat === null || lon === null ? null : { lat: lat, lon: lon };
  }

  // [[raw, 'HH:MM'], ...] -> the numbers of the plugin's parse_buienradar().
  function parseRain(rows) {
    var result = {
      maxNowRaw: 0,
      maxSoonRaw: 0,
      maxRaw: 0,
      firstRainAt: '',
    };
    (rows || []).forEach(function (row, counter) {
      var raw = parseInt(row[0], 10);
      if (isNaN(raw)) return;
      if (counter <= 1 && raw > result.maxNowRaw) result.maxNowRaw = raw;
      if (counter <= 3 && raw > result.maxSoonRaw) result.maxSoonRaw = raw;
      if (result.firstRainAt === '' && raw > 0)
        result.firstRainAt = row[1] || '';
      if (raw > result.maxRaw) result.maxRaw = raw;
    });
    result.mmNow = rawToMm(result.maxNowRaw);
    result.mmSoon = rawToMm(result.maxSoonRaw);
    result.mmMax = rawToMm(result.maxRaw);
    return result;
  }

  function hl(text) {
    return '<span class="weatherinfo-hl">' + esc(text) + '</span>';
  }

  // "Raining now 0.8 mm/h", "Rain expected 1.2 to 2.4 mm/h", "Rain expected at
  // 14:35: 2.4 mm/h" or "Dry for now", as html.
  function rainStatus(parsed, language) {
    var texts = TEXTS[language] || TEXTS.nl;
    function amount(prefix, now, max) {
      return (
        esc(prefix) +
        ' ' +
        (max !== null && max > now
          ? hl(fmt(now, language)) +
            ' ' +
            esc(texts.range) +
            ' ' +
            hl(fmt(max, language) + ' ' + texts.unit)
          : hl(fmt(now, language) + ' ' + texts.unit))
      );
    }
    if (parsed.maxNowRaw > 0) {
      return amount(texts.rainingNow, parsed.mmNow, parsed.mmMax);
    }
    if (parsed.maxSoonRaw > 0) {
      return amount(texts.rainExpected, parsed.mmSoon, parsed.mmMax);
    }
    if (parsed.firstRainAt) {
      return (
        hl(fmt(parsed.mmMax, language) + ' ' + texts.unit) +
        ' ' +
        esc(texts.rainExpectedAt) +
        ' ' +
        hl(parsed.firstRainAt)
      );
    }
    return esc(texts.dry);
  }

  // The icon letter of the station: from the icon code of the feed (a doubled
  // letter is the night icon), else guessed from the Dutch text.
  function iconLetter(weather) {
    var code = String(weather.icon || '').toLowerCase();
    if (/^[a-z]{1,2}$/.test(code) && ICONS[code.charAt(0)]) {
      return code.charAt(0);
    }
    for (var i = 0; i < KEYWORDS.length; i++) {
      if (KEYWORDS[i][0].test(weather.description || '')) return KEYWORDS[i][1];
    }
    return '';
  }

  // The icon: [shape, colour], day or night. While Buienradar reports rain
  // right now, a dry icon (sun, moon, cloud or fog) becomes a rain cloud, so
  // the icon agrees with the rain status.
  function weatherIcon(weather, raining) {
    var icon = ICONS[iconLetter(weather)] || DEFAULT_ICON;
    if (weather.isDay === false && NIGHT_ICONS[icon[0]]) {
      icon = NIGHT_ICONS[icon[0]];
    }
    return raining && DRY_SHAPES.indexOf(icon[0]) > -1
      ? ['rain_cloud', '#4FC3F7']
      : icon;
  }

  // The description: the Dutch text of the feed, in English by icon letter.
  // While Buienradar reports rain right now (mm/h), a dry description is
  // replaced by light rain, rain or heavy rain, like the icon.
  function description(weather, language, rainMm) {
    var letter = iconLetter(weather);
    if (rainMm > 0 && (!letter || DRY_LETTERS.indexOf(letter) > -1)) {
      var level = rainMm < 2.5 ? 0 : rainMm < 7.6 ? 1 : 2;
      return (
        language === 'en'
          ? ['Light rain', 'Rain', 'Heavy rain']
          : ['Lichte regen', 'Regen', 'Zware regen']
      )[level];
    }
    if (language === 'en' && DESCRIPTIONS_EN[letter]) {
      return DESCRIPTIONS_EN[letter];
    }
    return weather.description || '';
  }

  // Direction and force: "NW4"; empty when one of the two is unknown.
  function windText(weather, language) {
    if (
      typeof weather.windBft !== 'number' ||
      typeof weather.windDirection !== 'number'
    ) {
      return '';
    }
    return compass(weather.windDirection, language) + weather.windBft;
  }

  // The html of one part of the text, or '' when there is nothing to show.
  function partHtml(part, res, block) {
    var language = lang(block);
    var weather = res.weather;
    if (part === 'status') {
      return res.rain ? rainStatus(parseRain(res.rain), language) : '';
    }
    if (!weather) return '';
    var rain = res.rain ? parseRain(res.rain) : null;
    var rainMm = rain ? rain.mmNow : 0;
    if (part === 'temp') {
      return typeof weather.temperature === 'number'
        ? esc(fmt(weather.temperature, language) + '°C')
        : '';
    }
    if (part === 'desc') return esc(description(weather, language, rainMm));
    if (part === 'wind') return esc(windText(weather, language));
    if (part === 'logo') {
      var icon = weatherIcon(weather, rainMm > 0);
      if (block.wiicons !== 'emoji') {
        var glass = block.wiicons === 'glass';
        return (
          '<svg class="weatherinfo-svg' +
          (glass ? ' weatherinfo-glass' : '') +
          '" viewBox="0 0 64 64" role="img" aria-label="' +
          esc(description(weather, language, rainMm)) +
          '"><title>' +
          esc(description(weather, language, rainMm)) +
          '</title>' +
          (glass ? glassIcon(icon[0]) : SVG_ICONS[icon[0]]) +
          '</svg>'
        );
      }
      return (
        '<span class="weatherinfo-icon" title="' +
        esc(description(weather, language, rainMm)) +
        '" style="color:' +
        icon[1] +
        '">' +
        SHAPES[icon[0]] +
        '</span>'
      );
    }
    return '';
  }

  // The text: all parts after each other on one row, in the order of the
  // block.
  function partsHtml(res, block) {
    var texts = partsList(block)
      .map(function (part) {
        return partHtml(part, res, block);
      })
      .filter(Boolean);
    return texts.length
      ? '<div class="weatherinfo-row weatherinfo-weather">' +
          texts.join('<span class="weatherinfo-dot"> ● </span>') +
          '</div>'
      : '';
  }

  // Height of a bar in percent of the bars area, from the raw Buienradar
  // value (0-255, a logarithmic scale; 109 is 1 mm/h). Dry stays a thin line.
  function barHeight(raw) {
    return raw > 0 ? Math.max(14, Math.min(100, Math.round(raw / 1.8))) : 5;
  }

  // The rain part of the card: bars while rain is in the forecast, else the
  // droplet and the status text.
  function rainCardHtml(res, block) {
    if (!res.rain || !res.rain.length) return '';
    var language = lang(block);
    var parsed = parseRain(res.rain);
    var status =
      '<div class="weatherinfo-status">' +
      rainStatus(parsed, language) +
      '</div>';
    if (!parsed.maxRaw || hasBackground(block)) {
      // Dry, or the wave in the background shows the forecast: only the
      // droplet and the status, without a timeline.
      return (
        '<div class="weatherinfo-rain weatherinfo-rain-dry"><div class="weatherinfo-dry">' +
        DROPLET +
        status +
        '</div></div>'
      );
    }
    var rows = res.rain.slice(0, BAR_COUNT_MAX);
    var bars = rows
      .map(function (row) {
        var raw = parseInt(row[0], 10) || 0;
        return (
          '<i class="weatherinfo-bar' +
          (raw > 0 ? ' weatherinfo-bar-wet' : '') +
          '" style="height:' +
          barHeight(raw) +
          '%"></i>'
        );
      })
      .join('');
    var last = rows[rows.length - 1][1] || '';
    return (
      '<div class="weatherinfo-rain">' +
      '<div class="weatherinfo-timeline"><span>' +
      esc(DT_function.t('weatherinfo_now', language === 'en' ? 'now' : 'nu')) +
      '</span><div class="weatherinfo-bars">' +
      bars +
      '</div><span>' +
      esc(last) +
      '</span></div>' +
      status +
      '</div>'
    );
  }

  // The card layout: icon, temperature and description on the left, the rain
  // forecast on the right.
  function cardHtml(res, block) {
    var language = lang(block);
    var weather = res.weather;
    var main = '';
    if (weather) {
      var rain = res.rain ? parseRain(res.rain) : null;
      var rainMm = rain ? rain.mmNow : 0;
      main =
        '<div class="weatherinfo-main">' +
        (showIcon(block) ? partHtml('logo', res, block) : '') +
        '<div class="weatherinfo-now">' +
        (typeof weather.temperature === 'number'
          ? '<div class="weatherinfo-temp">' +
            esc(fmt(weather.temperature, language) + '°') +
            '</div>'
          : '') +
        '<div class="weatherinfo-sub"><div>' +
        esc(description(weather, language, rainMm)) +
        '</div><div>' +
        esc(windText(weather, language)) +
        '</div></div></div></div>';
    }
    var rainHtml = rainCardHtml(res, block);
    return main || rainHtml
      ? '<div class="weatherinfo-row weatherinfo-card' +
          (hasBackground(block) && res.rain && parseRain(res.rain).maxRaw
            ? ' weatherinfo-wave'
            : '') +
          '">' +
          main +
          rainHtml +
          '</div>'
      : '';
  }

  function render(me, res) {
    var block = me.block;
    var language = lang(block);
    var html =
      block.wilayout === 'classic'
        ? partsHtml(res, block)
        : cardHtml(res, block);
    if (res.rain && showRainfall(block)) {
      var texts = TEXTS[language];
      html +=
        '<div class="weatherinfo-row weatherinfo-rainfall"><span class="weatherinfo-label">' +
        esc(DT_function.t('weatherinfo_rainfall', 'Rainfall')) +
        '</span><span class="weatherinfo-value">' +
        esc(fmt(parseRain(res.rain).mmNow, language) + ' ' + texts.unit) +
        '</span></div>';
    }
    if (res.errors && res.errors.length) {
      DT_function.widgetLog('Weather info', res.errors.join(' '));
      html +=
        '<div class="weatherinfo-row weatherinfo-error">' +
        esc(res.errors.join(' ')) +
        '</div>';
    }
    me.$mountPoint
      .find('.dt_state')
      .html('<div class="weatherinfo-rows">' + html + '</div>');
    updateBackground(me, res);
  }

  function isOn(value) {
    return value === true || value === 1 || String(value) === 'true';
  }

  // On unless it is switched off.
  function showIcon(block) {
    return String(block.wishowicon) !== 'false' && block.wishowicon !== 0;
  }

  function showRainfall(block) {
    return isOn(
      typeof block.wishowrainfall === 'string'
        ? block.wishowrainfall.toLowerCase()
        : block.wishowrainfall
    );
  }

  function showError(me, text) {
    DT_function.widgetLog('Weather info', text, 'error');
    me.$mountPoint
      .find('.dt_state')
      .html(
        '<div class="weatherinfo-rows"><div class="weatherinfo-row weatherinfo-error">' +
          esc(text) +
          '</div></div>'
      );
  }

  function refresh(me) {
    var block = me.block;
    // Set on every refresh; empty removes the override.
    var fontSize = parseInt(block.wifontsize, 10);
    me.$mountPoint.css(
      '--font-device-title',
      fontSize >= 8 && fontSize <= 60 ? fontSize + 'px' : ''
    );
    var where = location(block);
    if (!where) {
      showError(
        me,
        DT_function.t(
          'weatherinfo_nolocation',
          'No location found. Enter the latitude and longitude in the widget settings.'
        )
      );
      return;
    }
    DT_function.bridge('weatherinfo/index.php', {
      lat: where.lat,
      lon: where.lon,
      station: String(block.wistation || ''),
      pollMinutes: DT_function.clampNumber(block.wipollminutes, 5, 1, 60, true),
    }).then(
      function (res) {
        render(me, res || {});
      },
      function (jqXHR) {
        showError(
          me,
          DT_function.bridgeError(
            jqXHR,
            DT_function.t('weatherinfo_error', 'Unable to fetch the weather.')
          )
        );
      }
    );
  }
})();

Dashticz.register(DT_weatherinfo);
