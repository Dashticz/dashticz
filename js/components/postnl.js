/* global Dashticz DT_function DT_scene settings language moment Debug */
//# sourceURL=js/components/postnl.js
/* Parcel Tracker widget (block type 'postnl', alias 'parcels'; the name
 * PostNL is kept for existing configs and settings): shows incoming and sent PostNL shipments (Track & Trace),
 * fetched through vendor/dashticz/postnl/index.php - a same-origin PHP
 * bridge that performs PostNL's own (unofficial, reverse-engineered) login
 * and GraphQL shipment lookup server-side, mirroring how the Lyrion Music
 * Server block (js/components/lms.js) never talks to its server directly
 * from the browser. The widget's own e-mail address/password/days-shown/
 * poll-interval are global settings (Settings -> Widgets -> PostNL, see
 * js/widgeteditor.js), not per-tile config - there is nothing to pick per
 * tile, same as Weather or Garbage.
 *
 * Incoming and sent shipments are shown in one list, each line with an
 * icon. Nothing is shown when there are no shipments - no
 * filler/placeholder text, by design. Status text and
 * date/time formatting happen here (not in the PHP backend) purely from the
 * raw {status, who, from, to, deliveryDate} fields it returns, so the
 * display always follows Dashticz's own active language automatically,
 * with no separate language setting of its own.
 *
 * DHL: when a My DHL account is set as well (dhl_username/dhl_password,
 * same Settings -> Widgets -> PostNL popup), its parcels come from a second
 * bridge, vendor/dashticz/dhl/index.php, in the same {incoming, sent} shape
 * and are merged into the same list. With both carriers configured, each
 * line names its carrier after the sender ("Coolblue (DHL)"). Either account
 * alone works too.
 *
 * DPD: the same for a myDPD account (dpd_username/dpd_password), through
 * vendor/dashticz/dpd/index.php ("Coolblue (DPD)"). UPS is not supported:
 * it has no consumer account feed that can be read without a browser login.
 */
var DT_postnl = (function () {
  // Used by the delivery scene below; set before the return, or they stay
  // undefined.
  var VAN_WHEELS = [42, 158];
  var VAN_LOGO =
    '<path d="m24 24 11-5 11 5v13l-11 5-11-5zM24 24l11 5 11-5M35 29v13" fill="none" stroke-width="1.8" stroke-linejoin="round" ';

  return {
    name: 'postnl',
    init: function () {
      DT_function.loadCSS('./js/components/postnl.css');
      DT_function.loadCSS('./css/scene.css');
      return DT_function.loadDTScript('js/scene.js');
    },
    canHandle: function (block) {
      return !!(block && (block.type === 'postnl' || block.type === 'parcels'));
    },
    defaultCfg: {
      width: 6,
      icon: 'fas fa-box',
      refresh: (parseInt(settings['postnl_pollminutes'], 10) || 60) * 60,
      containerClass: 'postnl-block',
    },
    // Mounting calls refresh() itself when block.refresh is set.
    run: function (me) {
      if (!me.block.refresh) refresh(me);
    },
    refresh: refresh,
    // Exposed for the tests.
    listHtml: listHtml,
    sceneState: sceneState,
    sceneHtml: sceneHtml,
  };

  function fontSize() {
    var size = parseInt(settings['postnl_fontsize'], 10);
    return size >= 8 && size <= 60 ? size : 14;
  }

  // Vertical position of the list in the tile (Settings -> Widgets): top
  // (default), middle or bottom.
  function valignClass() {
    var v = String(settings['postnl_valign'] || '');
    return v === 'middle' || v === 'bottom' ? ' postnl-valign-' + v : '';
  }

  function showDelivered() {
    return parseInt(settings['postnl_showdelivered'], 10) !== 0;
  }

  // Optional per-part colors (Settings -> Widgets -> PostNL); empty = theme default.
  // The carrier and the status fall back to the text color.
  function colorStyle(key) {
    var c =
      settings['postnl_' + key + '_color'] ||
      (key === 'carrier' || key === 'status'
        ? settings['postnl_text_color']
        : '');
    return c && /^#[0-9a-f]{3,8}$/i.test(String(c))
      ? ' style="color:' + c + ' !important"'
      : '';
  }

  function part(cls, text) {
    return (
      '<span class="postnl-' +
      cls +
      '"' +
      colorStyle(cls) +
      '>' +
      text +
      '</span>'
    );
  }

  function statusLabel(status) {
    var misc = (typeof language !== 'undefined' && language.misc) || {};
    return misc['postnl_status_' + String(status).toLowerCase()] || status;
  }

  // The cells of one line: sender, carrier, status and the date with the time.
  // The list is a grid, so each kind of cell stands in its own column.
  function lineCells(entry, showCarrier) {
    var misc = (typeof language !== 'undefined' && language.misc) || {};
    var who = DT_function.escapeHtml(
      entry.who || misc.postnl_unknown_sender || 'Unknown'
    );
    var carrier =
      showCarrier && entry.carrier
        ? part('carrier', DT_function.escapeHtml(entry.carrier))
        : '';
    var label = DT_function.escapeHtml(statusLabel(entry.status));
    var date = '';
    var time = '';
    if (entry.status === 'Delivered' && entry.deliveryDate) {
      date = moment(entry.deliveryDate).format('DD/MM');
      time = moment(entry.deliveryDate).format('HH:mm');
    } else if (entry.from) {
      date = moment(entry.from).format('DD/MM');
      var timeFrom = moment(entry.from).format('HH:mm');
      var timeTo = entry.to ? moment(entry.to).format('HH:mm') : '';
      time = timeFrom && timeTo ? timeFrom + '-' + timeTo : timeFrom || timeTo;
    }
    return (
      '<span class="postnl-row-text">' +
      part('text', who) +
      '</span>' +
      '<span class="postnl-carrier-cell">' +
      carrier +
      '</span>' +
      '<span class="postnl-status-cell">' +
      part('status', label) +
      '</span>' +
      '<span class="postnl-when-cell">' +
      (date || time
        ? '<span class="postnl-when">' +
          (date ? part('date', date) : '') +
          (date && time ? ' ' : '') +
          (time ? part('time', time) : '') +
          '</span>'
        : '') +
      '</span>'
    );
  }

  function useEmoji() {
    return settings['postnl_iconstyle'] === 'emoji';
  }

  // Delivered: open box / package; otherwise a delivery truck (incoming) or a
  // paper plane / outbox (sent). Emoji style keeps its own colors; Font Awesome icons are the
  // text size + 2px.
  function icon(item) {
    var delivered = item.entry.status === 'Delivered';
    if (useEmoji()) {
      if (delivered) return '📦';
      return item.role === 'in' ? '🚚' : '📤';
    }
    var cls = delivered
      ? 'fa-box-open'
      : item.role === 'in'
        ? 'fa-truck'
        : 'fa-paper-plane';
    return (
      '<i class="fas ' +
      cls +
      '" style="font-size:' +
      (fontSize() + 2) +
      'px" aria-hidden="true"></i>'
    );
  }

  function sortKey(entry) {
    var date = entry.status === 'Delivered' ? entry.deliveryDate : entry.from;
    return date ? moment(date).valueOf() : 8.64e15;
  }

  // One combined list, soonest first: each line gets an icon
  // (truck = incoming, paper plane = sent, open box = delivered).
  // results: one {carrier, res} per carrier that answered.
  function listHtml(results, showCarrier) {
    var entries = [];
    results.forEach(function (result) {
      var res = result.res;
      var tag = function (entry) {
        return $.extend({}, entry, { carrier: result.carrier });
      };
      entries = entries.concat(
        ((res && res.incoming) || []).map(function (entry) {
          return { role: 'in', entry: tag(entry) };
        }),
        ((res && res.sent) || []).map(function (entry) {
          return { role: 'out', entry: tag(entry) };
        })
      );
    });
    entries = entries
      .filter(function (item) {
        return showDelivered() || item.entry.status !== 'Delivered';
      })
      .sort(function (a, b) {
        return sortKey(a.entry) - sortKey(b.entry);
      });
    return entries
      .map(function (item) {
        return (
          '<div class="postnl-row postnl-row-' +
          item.role +
          (item.entry.status === 'Delivered' ? ' postnl-row-delivered' : '') +
          '">' +
          '<span class="postnl-icon postnl-icon-' +
          item.role +
          (useEmoji() ? ' postnl-icon-emoji' : '') +
          '" aria-hidden="true">' +
          icon(item) +
          '</span>' +
          lineCells(item.entry, showCarrier) +
          '</div>'
        );
      })
      .join('');
  }

  // The carriers with an account in the settings, each with its own bridge.
  function carriers() {
    var list = [];
    [
      { name: 'PostNL', prefix: 'postnl', bridge: 'postnl/index.php' },
      { name: 'DHL', prefix: 'dhl', bridge: 'dhl/index.php' },
      { name: 'DPD', prefix: 'dpd', bridge: 'dpd/index.php' },
    ].forEach(function (carrier) {
      var username = settings[carrier.prefix + '_username'] || '';
      var password = settings[carrier.prefix + '_password'] || '';
      if (username && password) {
        list.push(
          $.extend({ username: username, password: password }, carrier)
        );
      }
    });
    return list;
  }

  // Always resolves, to {carrier, res} or {carrier, error}, so one failing
  // carrier never hides the packages of the other.
  function fetchCarrier(carrier) {
    var misc = (typeof language !== 'undefined' && language.misc) || {};
    var done = $.Deferred();
    DT_function.bridge(carrier.bridge, {
      username: carrier.username,
      password: carrier.password,
      days: parseInt(settings['postnl_days'], 10) || 2,
      pollMinutes: parseInt(settings['postnl_pollminutes'], 10) || 60,
    }).then(
      function (res) {
        done.resolve({ carrier: carrier.name, res: res });
      },
      function (jqXHR) {
        var fallbacks = {
          DHL: misc.postnl_dhl_error || 'Unable to fetch DHL shipments.',
          DPD: misc.postnl_dpd_error || 'Unable to fetch DPD shipments.',
        };
        var fallback =
          fallbacks[carrier.name] ||
          misc.postnl_error ||
          'Unable to fetch PostNL shipments.';
        done.resolve({
          carrier: carrier.name,
          error: DT_function.bridgeError(jqXHR, fallback),
        });
      }
    );
    return done.promise();
  }

  // --- Delivery scene (postnl_scene) ---------------------------------------
  // A moving background while a package is on its way: a delivery van in an
  // evening street, in the hills, or as a line drawing (js/scene.js).

  function sceneName() {
    var name = String(settings['postnl_scene'] || '');
    return /^(street|line|landscape)$/.test(name) ? name : '';
  }

  // '' = no scene. 'today' and 'underway' show the van (the surroundings are
  // dimmed when it does not come today), 'delivered' shows the package for the
  // rest of the day, also when delivered packages are hidden in the list.
  function sceneState(results) {
    var now = moment().format('YYYY-MM-DD');
    var isToday = function (date) {
      return !!date && moment(date).format('YYYY-MM-DD') === now;
    };
    var state = '';
    var rank = { '': 0, underway: 1, delivered: 2, today: 3 };
    results.forEach(function (result) {
      ((result.res && result.res.incoming) || []).forEach(function (entry) {
        var next = '';
        if (entry.status === 'Delivered') {
          if (isToday(entry.deliveryDate)) next = 'delivered';
        } else if (/^(Open|InTransit|Problem)$/.test(entry.status)) {
          next = isToday(entry.from) ? 'today' : 'underway';
        }
        if (rank[next] > rank[state]) state = next;
      });
    });
    return state;
  }

  // The van, drawn on 200 x 90 units.
  function vanDrawing(id) {
    var body =
      'M6 70V15q0-7 7-7H118q10 0 17 6l25 21q20 3 28 10 6 5 6 13v12q0 4-4 4H10q-4 0-4-4z';
    var wheels = VAN_WHEELS.map(function (x) {
      return (
        '<circle cx="' +
        x +
        '" cy="74" r="13.5" fill="#07080b"/>' +
        '<circle cx="' +
        x +
        '" cy="74" r="11.5" fill="#15171c" stroke="#3a3f48"/>' +
        '<g class="dt-scene-wheel"><circle cx="' +
        x +
        '" cy="74" r="7" fill="#7d8590"/>' +
        [0, 72, 144, 216, 288]
          .map(function (angle) {
            return (
              '<path d="M' +
              x +
              ' 74v-6" stroke="#23272e" stroke-width="2.4" transform="rotate(' +
              angle +
              ' ' +
              x +
              ' 74)"/>'
            );
          })
          .join('') +
        '</g>'
      );
    }).join('');
    return (
      '<defs>' +
      DT_scene.gradient(id + 'b', [
        [0, '#e2a12a'],
        [0.45, '#a8700f'],
        [1, '#4a3005'],
      ]) +
      DT_scene.gradient(
        id + 'g',
        [
          [0, '#5c7590'],
          [0.5, '#1b2836'],
          [1, '#0c131b'],
        ],
        'x2="1" y2="1"'
      ) +
      DT_scene.gradient(
        id + 'l',
        [
          [0, '#ffe9b0', 0.6],
          [1, '#ffe9b0', 0],
        ],
        'x2="1" y2="0"'
      ) +
      '</defs>' +
      '<path class="dt-scene-beam" d="M190 50 262 34V92L190 62z" fill="url(#' +
      id +
      'l)"/><g class="dt-scene-bob">' +
      '<path d="' +
      body +
      '" fill="url(#' +
      id +
      'b)"/>' +
      '<path d="M8 13q1-4 6-4H118q9 0 16 6l24 20" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.3"/>' +
      '<path d="M6 62H194v8q0 4-4 4H10q-4 0-4-4z" fill="#0b0c10" opacity=".55"/>' +
      '<path d="M112 17h7q7 0 12 5l17 15h-36zM137 20h5l20 17h-9z" fill="url(#' +
      id +
      'g)"/><path d="M117 18h6l12 18h-7z" fill="#fff" opacity=".13"/>' +
      '<path d="M107 12v50M151 40q2 10 1 22M60 11v50" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.2"/>' +
      '<path d="M62 38h6M112 44h7" stroke="#000" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>' +
      VAN_LOGO +
      'stroke="#fff" stroke-opacity=".75"/>' +
      '<path d="M146 34h6v8h-5z" fill="#101318"/>' +
      '<path d="M181 47q9 3 11 11h-9q-4-4-2-11z" fill="#fff4cf"/>' +
      '<path d="M6 38h4v14H6z" fill="#ff3b30"/>' +
      wheels +
      '</g>'
    );
  }

  // The van as a line drawing: a light runs slowly along the outline.
  function vanLines() {
    var outline =
      'M10 74H29A13 13 0 0 1 55 74H145A13 13 0 0 1 171 74H190q4 0 4-4V58q0-8-6-13-8-7-28-10L135 14q-7-6-17-6H13q-7 0-7 7V70q0 4 4 4z';
    return (
      '<g class="dt-scene-bob" fill="none" stroke="#ffb300" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path stroke-opacity=".5" d="' +
      outline +
      'M112 17h7q7 0 12 5l17 15h-36zM107 12v62M151 40q2 10 1 22M60 11v63M62 38h6M112 44h7M181 47q9 3 11 11h-9q-4-4-2-11zM6 62h31M47 62h106M163 62h31"/>' +
      '<path class="dt-scene-run" stroke="#ffe0a0" stroke-width="2.2" pathLength="100" d="' +
      outline +
      '"/>' +
      VAN_LOGO +
      'stroke-opacity=".75"/>' +
      VAN_WHEELS.map(function (x) {
        return (
          '<circle cx="' +
          x +
          '" cy="74" r="11"/><g class="dt-scene-wheel"><circle cx="' +
          x +
          '" cy="74" r="6"/><path d="M' +
          (x - 6) +
          ' 74h12M' +
          x +
          ' 68v12"/></g>'
        );
      }).join('') +
      '</g>'
    );
  }

  function packageDrawing(id) {
    return (
      '<defs>' +
      DT_scene.gradient(
        id + 'c',
        [
          [0, '#d9a567'],
          [1, '#8a5a27'],
        ],
        'x2="1" y2="1"'
      ) +
      '<radialGradient id="' +
      id +
      'd"><stop offset="0" stop-color="#3ddc97" stop-opacity=".45"/>' +
      '<stop offset="1" stop-color="#3ddc97" stop-opacity="0"/></radialGradient></defs>' +
      '<ellipse cx="80" cy="84" rx="66" ry="17" fill="url(#' +
      id +
      'd)"/><g transform="translate(52 46)">' +
      '<path d="M0 10 34 14V48L0 42z" fill="url(#' +
      id +
      'c)"/><path d="M34 14 58 8V40L34 48z" fill="#6e4519"/>' +
      '<path d="M0 10 25 5l33 3-24 6z" fill="#e9bd84"/>' +
      '<path d="m13 7.5 6-1.3 29 4.3-7 1.8zM14 11.6l7 .9v11l-7-1z" fill="#f6deb6" opacity=".75"/>' +
      '<path d="M4 30l9 1.6v7L4 37z" fill="#fff" opacity=".8"/>' +
      '<circle cx="58" cy="10" r="8.5" fill="#3ddc97"/>' +
      '<path d="m54 10 3 3 5-6" fill="none" stroke="#05291a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>'
    );
  }

  // id: prefix of the gradient ids, unique per tile.
  function sceneHtml(name, state, id) {
    if (!name || !state) return '';
    var surroundings =
      name === 'street'
        ? DT_scene.street()
        : name === 'landscape'
          ? DT_scene.landscape()
          : '';
    var subject =
      state === 'delivered'
        ? packageDrawing(id)
        : '<g transform="translate(0 38) scale(.66)">' +
          (name === 'line' ? vanLines() : vanDrawing(id)) +
          '</g>';
    return DT_scene.html({
      cls: 'postnl-scene postnl-scene-' + state,
      surroundings: surroundings,
      subject: subject,
      width: 158,
      sceneTransparency: settings['postnl_scene_transparency'],
      subjectTransparency: settings['postnl_van_transparency'],
      dim: state === 'underway' ? 0.55 : 1,
    });
  }

  function showScene(me, results) {
    if (!me.postnlSceneId) me.postnlSceneId = DT_scene.newId();
    DT_scene.show(
      me.$mountPoint.find('.postnl-block').first(),
      sceneHtml(sceneName(), sceneState(results), me.postnlSceneId)
    );
  }

  function refresh(me) {
    var misc = (typeof language !== 'undefined' && language.misc) || {};
    me.$mountPoint.find('.dt_state').css('font-size', fontSize() + 'px');
    var active = carriers();
    if (!active.length) {
      showScene(me, []);
      me.$mountPoint
        .find('.dt_state')
        .html(
          '<div class="postnl-rows postnl-error">' +
            (misc.postnl_not_configured ||
              'Configure your PostNL, DHL and/or DPD account in Settings -> Widgets -> Parcel Tracker.') +
            '</div>'
        );
      return;
    }

    $.when.apply($, active.map(fetchCarrier)).then(function () {
      var results = Array.prototype.slice.call(arguments);
      var ok = results.filter(function (result) {
        return !result.error;
      });
      var showCarrier = active.length > 1;
      var errors = results
        .filter(function (result) {
          return result.error;
        })
        .map(function (result) {
          if (typeof Debug !== 'undefined' && Debug.widget) {
            Debug.widget(
              'PostNL',
              (showCarrier ? result.carrier + ': ' : '') + result.error,
              'error'
            );
          }
          return (
            '<div class="postnl-rows postnl-error">' +
            DT_function.escapeHtml(
              (showCarrier ? result.carrier + ': ' : '') + result.error
            ) +
            '</div>'
          );
        })
        .join('');
      var html = ok.length
        ? '<div class="postnl-rows' +
          valignClass() +
          '">' +
          listHtml(ok, showCarrier) +
          '</div>'
        : '';
      me.$mountPoint.find('.dt_state').html(html + errors);
      showScene(me, ok);
    });
  }
})();

Dashticz.register(DT_postnl);
