/* global Dashticz settings language DT_function */
// Lyrion Music Server (LMS) "Now Playing" block. The component keeps
// Dashticz's existing per-block refresh timer, while DT_lms_scheduler below
// deduplicates LMS requests shared by blocks on the same server. Interactive
// transport, volume and power controls use the same backend bridge as status
// polling. Existing cover-icon and per-line text-style support from beta is
// intentionally retained.

// Shared LMS backend bridge, also reused by js/deviceeditor.js for player
// discovery and connection testing.
// eslint-disable-next-line no-unused-vars
var DT_lms_api = {
  _errorMessage: function (jqXHR) {
    return (jqXHR && jqXHR.responseJSON && jqXHR.responseJSON.error) || '';
  },

  request: function (block, params, player) {
    return $.ajax({
      url: settings['dashticz_php_path'] + 'lms/index.php',
      method: 'POST',
      contentType: 'application/json',
      dataType: 'json',
      data: JSON.stringify({
        action: 'rpc',
        server: block.server,
        port: block.port,
        username: block.username || '',
        password: block.password || '',
        player: player || '',
        params: params,
      }),
    }).then(function (res) {
      return res && res.result;
    });
  },

  cover: function (block, player, coverid, artworkUrl) {
    return $.ajax({
      url: settings['dashticz_php_path'] + 'lms/index.php',
      method: 'POST',
      contentType: 'application/json',
      dataType: 'json',
      data: JSON.stringify({
        action: 'cover',
        server: block.server,
        port: block.port,
        username: block.username || '',
        password: block.password || '',
        player: player || '',
        coverid: coverid || '',
        artworkUrl: artworkUrl || '',
      }),
    }).then(function (res) {
      return res && res.dataUrl;
    });
  },

  getPlayers: function (block) {
    return this.request(block, ['players', 0, 100], '').then(function (result) {
      if (!result || !Array.isArray(result.players_loop)) {
        throw new Error('LMS player list unavailable');
      }
      return result.players_loop;
    });
  },
};

var STATUS_TAGS = 'tags:aclKNu'; // (a)artist, (l)album, (c)coverid, (K)artwork_url, (N)remote_title, (u)url

// Shared request scheduler. It owns no timer: Dashticz continues to call each
// block's refresh() at block.refresh seconds. The short cache only coalesces
// calls arriving in the same refresh window.
// eslint-disable-next-line no-unused-vars
var DT_lms_scheduler = {
  CACHE_TTL_MS: 1000,
  playersCache: {},
  statusCache: {},

  _key: function (block) {
    return block.server + ':' + block.port;
  },

  _statusKey: function (block, playerid) {
    return this._key(block) + ':' + playerid;
  },

  poll: function (block, playerid, cb) {
    var self = this;
    this._getPlayersMap(block)
      .then(function (playersMap) {
        var playerInfo = playersMap[playerid];

        if (!playerInfo || Number(playerInfo.connected) === 0) {
          cb({
            playerid: playerid,
            connected: 0,
            power: 0,
            known: true,
          });
          return;
        }

        if (Number(playerInfo.power) === 0) {
          cb({
            playerid: playerid,
            connected: 1,
            power: 0,
            player_name: playerInfo.name || playerInfo.player_name || '',
            known: true,
          });
          return;
        }

        self
          ._getStatus(block, playerid)
          .then(function (detail) {
            var merged = $.extend({}, playerInfo, detail || {});
            merged.known = true;
            cb(merged);
          })
          .catch(function () {
            playerInfo.known = true;
            cb(playerInfo);
          });
      })
      .catch(function (playersError) {
        // Backwards-compatible fallback: if an older/mock backend does not
        // expose the server-wide players query, keep the block functional by
        // using the historical direct status request for this player.
        self
          ._getStatus(block, playerid)
          .then(function (detail) {
            cb(detail || {});
          })
          .catch(function (statusError) {
            cb(null, statusError || playersError);
          });
      });
  },

  invalidate: function (block, playerid) {
    delete this.playersCache[this._key(block)];
    if (playerid) delete this.statusCache[this._statusKey(block, playerid)];
  },

  _getPlayersMap: function (block) {
    var self = this;
    var key = this._key(block);
    var entry = this.playersCache[key];
    var now = Date.now();

    if (entry && entry.inFlight) return entry.inFlight;
    if (entry && now - entry.ts < this.CACHE_TTL_MS) {
      return $.Deferred().resolve(entry.data).promise();
    }

    var req = DT_lms_api.getPlayers(block)
      .then(function (playersLoop) {
        var map = self._indexPlayersLoop(playersLoop);
        self.playersCache[key] = { data: map, ts: Date.now() };
        return map;
      })
      .catch(function (err) {
        delete self.playersCache[key];
        throw err;
      });

    this.playersCache[key] = {
      data: (entry && entry.data) || {},
      ts: 0,
      inFlight: req,
    };
    req.always(function () {
      if (self.playersCache[key] && self.playersCache[key].inFlight === req) {
        delete self.playersCache[key].inFlight;
      }
    });
    return req;
  },

  _getStatus: function (block, playerid) {
    var self = this;
    var key = this._statusKey(block, playerid);
    var entry = this.statusCache[key];
    var now = Date.now();

    if (entry && entry.inFlight) return entry.inFlight;
    if (entry && now - entry.ts < this.CACHE_TTL_MS) {
      return $.Deferred().resolve(entry.data).promise();
    }

    var req = DT_lms_api.request(
      block,
      ['status', '-', 1, STATUS_TAGS],
      playerid
    )
      .then(function (detail) {
        self.statusCache[key] = { data: detail, ts: Date.now() };
        return detail;
      })
      .catch(function (err) {
        delete self.statusCache[key];
        throw err;
      });

    this.statusCache[key] = {
      data: (entry && entry.data) || null,
      ts: 0,
      inFlight: req,
    };
    req.always(function () {
      if (self.statusCache[key] && self.statusCache[key].inFlight === req) {
        delete self.statusCache[key].inFlight;
      }
    });
    return req;
  },

  _indexPlayersLoop: function (playersLoop) {
    var map = {};
    (playersLoop || []).forEach(function (player) {
      if (player && player.playerid) map[player.playerid] = player;
    });
    return map;
  },
};

(function (Dashticz) {
  'use strict';

  var VOLUME_STEP = 2;
  var ARTWORK_RETRY_MS = 30000;
  var LMS_CURL_REQUIRED_ERROR =
    'The PHP curl extension is required for the Lyrion Music Server block.';

  // Device Config Title/Artist/Station styling introduced on current beta.
  var LMS_TEXT_STYLE_VARS = {
    title_size: '--lms-title-font-size',
    title_color: '--lms-title-color',
    artist_size: '--lms-artist-font-size',
    artist_color: '--lms-artist-color',
    album_size: '--lms-station-font-size',
    album_color: '--lms-station-color',
    station_size: '--lms-station-font-size',
    station_color: '--lms-station-color',
  };

  function _applyTextStyleVars(me, $el) {
    var el = $el[0];
    if (!el) return;
    Object.keys(LMS_TEXT_STYLE_VARS).forEach(function (blockProp) {
      var cssVar = LMS_TEXT_STYLE_VARS[blockProp];
      var value = me.block[blockProp];
      if (value === undefined || value === null || value === '') {
        el.style.removeProperty(cssVar);
        return;
      }
      el.style.setProperty(
        cssVar,
        /_size$/.test(blockProp) ? value + 'px' : String(value)
      );
    });
  }

  function _esc(value) {
    return $('<div>')
      .text(value === null || typeof value === 'undefined' ? '' : String(value))
      .html();
  }

  function _lmsText(key, fallback) {
    return (language.misc && language.misc[key]) || fallback;
  }

  function normalizeStatus(status, fallbackName) {
    status = status || {};

    if (status.connected === 0 || Number(status.connected) === 0) {
      return {
        playerName: fallbackName || '',
        known: true,
        power: false,
        connected: false,
        state: 'disconnected',
        remote: false,
        station: '',
        artist: '',
        title: '',
        album: '',
        coverid: '',
        url: '',
        artworkUrl: '',
        volume: null,
      };
    }

    var power = Number(status.power) === 1;
    var mode = status.mode || 'stop';
    var remote = Number(status.remote) === 1;
    var track =
      (Array.isArray(status.playlist_loop) && status.playlist_loop[0]) || {};
    var remoteMeta = status.remoteMeta || {};
    var currentTitle = status.current_title || '';

    var meta = {
      playerName: status.player_name || status.name || fallbackName || '',
      known:
        status.known === true ||
        typeof status.mode !== 'undefined' ||
        typeof status.power !== 'undefined',
      power: power,
      connected: true,
      state: !power
        ? 'off'
        : mode === 'play' || mode === 'pause'
          ? mode
          : 'stop',
      remote: remote,
      station: '',
      artist: '',
      title: '',
      album: '',
      coverid: track.coverid || '',
      url: track.url || '',
      artworkUrl: track.artwork_url || remoteMeta.artwork_url || '',
      volume:
        typeof status['mixer volume'] !== 'undefined'
          ? Math.max(0, Math.min(100, Number(status['mixer volume'])))
          : null,
    };

    if (!power || meta.state === 'stop') {
      // A stopped/off player must not keep showing the last track (#18).
      return meta;
    }

    if (remote) {
      meta.station = remoteMeta.remote_title || currentTitle;
      meta.artist = remoteMeta.artist || '';
      meta.title = remoteMeta.title || (meta.station ? '' : currentTitle);
      meta.album = remoteMeta.album || '';
    } else {
      meta.artist = track.artist || '';
      meta.title = track.title || currentTitle;
      meta.album = track.album || '';
    }
    return meta;
  }

  function _line(cls, text) {
    return text ? '<div class="' + cls + '">' + _esc(text) + '</div>' : '';
  }

  // Current-beta LMS icon/image handling (#217): keep the generic icon column
  // out of the cover and render the configured icon as an artwork badge.
  function _coverIconHtml(me) {
    var icon = me.block.icon;
    if (icon) return '<em class="' + icon + ' lms-cover-icon"></em>';
    var image = me.block.image;
    if (image)
      return (
        '<img src="img/' +
        image +
        '" class="lms-cover-icon lms-cover-icon-img"/>'
      );
    return '';
  }

  function _skeletonHtml(me) {
    return (
      '<div class="lms-block-inner">' +
      '<div class="lms-cover">' +
      _coverIconHtml(me) +
      '<div class="lms-cover-placeholder"><em class="fas fa-music" aria-hidden="true"></em></div></div>' +
      '<div class="lms-info"><div class="lms-title">' +
      _esc(_lmsText('loading', 'Loading...')) +
      '</div></div>' +
      '<div class="lms-controls"></div>' +
      '</div>'
    );
  }

  function _renderCover(me, $cover, dataUrl) {
    var iconHtml = _coverIconHtml(me);
    if (!dataUrl) {
      $cover.html(
        iconHtml +
          '<div class="lms-cover-placeholder"><em class="fas fa-music" aria-hidden="true"></em></div>'
      );
      return;
    }
    $cover.html(iconHtml);
    var $img = $('<img class="lms-cover-img" alt="">');
    $img.on('error', function () {
      $cover.html(
        iconHtml +
          '<div class="lms-cover-placeholder"><em class="fas fa-music" aria-hidden="true"></em></div>'
      );
    });
    $img.attr('src', dataUrl);
    $cover.append($img);
  }

  function _setImportantStyle($nodes, property, value) {
    $nodes.each(function () {
      if (!this || !this.style) return;
      if (value === null) this.style.removeProperty(property);
      else this.style.setProperty(property, value, 'important');
    });
  }

  function _setHiddenOff(me, hidden) {
    var $block = me.$mountPoint
      .find('.lms-block')
      .addBack('.lms-block')
      .first();
    if (!$block.length) $block = me.$mountPoint;
    var $content = $block.find('.col-icon, .dt_content');

    if (hidden) {
      _setImportantStyle($block, 'background', 'transparent');
      _setImportantStyle($block, 'border-color', 'transparent');
      _setImportantStyle($block, 'box-shadow', 'none');
      _setImportantStyle($block, 'backdrop-filter', 'none');
      _setImportantStyle($block, '-webkit-backdrop-filter', 'none');
      _setImportantStyle($content, 'visibility', 'hidden');
      _setImportantStyle($content, 'pointer-events', 'none');
      return;
    }

    [
      'background',
      'border-color',
      'box-shadow',
      'backdrop-filter',
      '-webkit-backdrop-filter',
    ].forEach(function (property) {
      _setImportantStyle($block, property, null);
    });
    ['visibility', 'pointer-events'].forEach(function (property) {
      _setImportantStyle($content, property, null);
    });
  }

  function _artworkKey(meta) {
    if (meta.state !== 'play' && meta.state !== 'pause') return '';
    return [
      meta.remote ? 'remote' : 'local',
      meta.station,
      meta.artist,
      meta.title,
      meta.album,
      meta.coverid,
      meta.artworkUrl,
    ].join('|');
  }

  function _resetArtworkState(me) {
    me.lmsArtworkCurrentKey = '';
    me.lmsArtworkLoadedKey = '';
    me.lmsArtworkRequestKey = '';
    me.lmsArtworkRetryKey = '';
    me.lmsArtworkRetryAt = 0;
  }

  var CONTROL_BUTTONS = [
    {
      action: 'power',
      icon: 'fa-power-off',
      labelKey: 'lms_power',
      fallback: 'Power',
    },
    {
      action: 'playpause',
      icon: 'fa-play',
      labelKey: 'lms_playpause',
      fallback: 'Play/Pause',
    },
    {
      action: 'voldown',
      icon: 'fa-volume-down',
      labelKey: 'lms_vol_down',
      fallback: 'Volume down',
    },
    {
      action: 'volup',
      icon: 'fa-volume-up',
      labelKey: 'lms_vol_up',
      fallback: 'Volume up',
    },
  ];

  function _controlsHtml(meta) {
    if (!meta.known || meta.state === 'disconnected') return '';

    var html = '';
    CONTROL_BUTTONS.forEach(function (def) {
      var icon = def.icon;
      var active = false;
      if (def.action === 'playpause') {
        icon = meta.state === 'play' ? 'fa-pause' : 'fa-play';
      } else if (def.action === 'power') {
        active = meta.power;
      }
      var label = _esc(_lmsText(def.labelKey, def.fallback));
      html +=
        '<button type="button" class="transbg hover dt-btn lms-btn lms-btn-' +
        def.action +
        (active ? ' lms-btn-active on' : '') +
        '" data-action="' +
        def.action +
        '" title="' +
        label +
        '" aria-label="' +
        label +
        '"><em class="fas fa-small ' +
        icon +
        '" aria-hidden="true"></em></button>';
    });
    return html;
  }

  function _sendCommand(me, params) {
    DT_lms_api.request(me.block, params, me.block.player).always(function () {
      DT_lms_scheduler.invalidate(me.block, me.block.player);
      DT_lms.refresh(me);
    });
  }

  function _handleControlClick(me, action) {
    var meta = me.lmsLastMeta || {};
    switch (action) {
      case 'power':
        _sendCommand(me, ['power', meta.power ? 0 : 1]);
        break;
      case 'playpause':
        _sendCommand(me, meta.state === 'play' ? ['pause'] : ['play']);
        break;
      case 'stop':
        _sendCommand(me, ['stop']);
        break;
      case 'play':
        _sendCommand(me, ['play']);
        break;
      case 'volup':
        _sendCommand(me, ['mixer', 'volume', '+' + VOLUME_STEP]);
        break;
      case 'voldown':
        _sendCommand(me, ['mixer', 'volume', '-' + VOLUME_STEP]);
        break;
    }
  }

  var LONG_PRESS_MS = 600;

  function _bindControls(me) {
    if (me.lmsControlsBound) return;
    me.lmsControlsBound = true;

    var $state = me.$mountPoint.find('.dt_state');
    var longPressTimer = null;
    var longPressFired = false;

    $state.on('pointerdown', '.lms-btn-playpause', function () {
      longPressFired = false;
      clearTimeout(longPressTimer);
      longPressTimer = setTimeout(function () {
        longPressFired = true;
        _handleControlClick(me, 'stop');
      }, LONG_PRESS_MS);
    });

    $state.on(
      'pointerup pointerleave pointercancel',
      '.lms-btn-playpause',
      function () {
        clearTimeout(longPressTimer);
      }
    );

    $state.on('click', '.lms-btn', function (event) {
      event.preventDefault();
      event.stopPropagation();
      var action = $(this).data('action');
      if (action === 'playpause' && longPressFired) {
        longPressFired = false;
        return; // déjà traité par le long press, on ignore le click playpause
      }
      _handleControlClick(me, action);
    });
  }

  // ---- Layout 2: power switch, play / stop, volume and a favorites selector.
  // Built once per block, after that only classes/text are updated so an open
  // favorites dropdown is not rebuilt while it is being used.

  function _isLayout2(me) {
    return Number(me.block.layout) === 2;
  }

  function _l2Button(action, icon, labelKey, fallback) {
    var label = _esc(_lmsText(labelKey, fallback));
    return (
      '<button type="button" class="transbg hover dt-btn lms-l2-btn lms-l2-' +
      action +
      '" data-l2="' +
      action +
      '" title="' +
      label +
      '" aria-label="' +
      label +
      '"><em class="fas ' +
      icon +
      '" aria-hidden="true"></em></button>'
    );
  }

  function _l2Html() {
    return (
      '<div class="lms-block-inner lms-l2" data-lms-layout="2">' +
      '<div class="lms-l2-head">' +
      '<div class="lms-l2-text"><div class="lms-l2-name"></div><div class="lms-l2-now"></div></div>' +
      '<button type="button" class="lms-l2-power" data-l2="power"></button>' +
      '</div>' +
      '<div class="lms-l2-btns">' +
      _l2Button('play', 'fa-play', 'lms_play', 'Play') +
      _l2Button('stop', 'fa-stop', 'lms_stop', 'Stop') +
      _l2Button('voldown', 'fa-volume-down', 'lms_vol_down', 'Volume down') +
      _l2Button('volup', 'fa-volume-up', 'lms_vol_up', 'Volume up') +
      '</div>' +
      '<select class="lms-l2-fav" aria-label="' +
      _esc(_lmsText('lms_favorites', 'Favorites')) +
      '"><option value="">' +
      _esc(_lmsText('lms_favorites', 'Favorites')) +
      '</option></select>' +
      '</div>'
    );
  }

  function _l2LoadFavorites(me, $inner) {
    if (me.lmsFavoritesRequested) return;
    me.lmsFavoritesRequested = true;
    DT_lms_api.request(
      me.block,
      ['favorites', 'items', 0, 100, 'want_url:1'],
      me.block.player
    ).then(
      function (result) {
        var items = (result && result.loop_loop) || [];
        var $sel = $inner.find('.lms-l2-fav');
        me.lmsFavorites = [];
        items.forEach(function (item) {
          if (!item || typeof item.id === 'undefined') return;
          me.lmsFavorites.push({
            id: String(item.id),
            name: item.name || '',
            url: item.url || '',
          });
          $sel.append(
            $('<option>')
              .val(String(item.id))
              .text(item.name || item.id)
          );
        });
        _l2SelectPlaying(me, $inner); // the list arrives after the first status
      },
      function () {
        me.lmsFavoritesRequested = false; // retry on a later refresh
      }
    );
  }

  // Show the favorite that is playing in the dropdown: by the url of the
  // current track, else by the station name, else the one chosen last (while
  // the player keeps playing). Nothing playing: back to the placeholder.
  function _l2SelectPlaying(me, $inner) {
    var meta = me.lmsLastMeta || {};
    var favs = me.lmsFavorites || [];
    var found = '';
    if (meta.power && (meta.state === 'play' || meta.state === 'pause')) {
      var byUrl = favs.filter(function (f) {
        return f.url && meta.url && f.url === meta.url;
      })[0];
      var byName = favs.filter(function (f) {
        return (
          f.name &&
          [meta.station, meta.title].some(function (t) {
            return t && t.toLowerCase() === f.name.toLowerCase();
          })
        );
      })[0];
      var chosen = favs.filter(function (f) {
        return f.id === me.lmsChosenFavorite;
      })[0];
      found = (byUrl || byName || chosen || {}).id || '';
    }
    var $sel = $inner.find('.lms-l2-fav');
    if ($sel.val() !== found) $sel.val(found);
  }

  function _l2Bind(me, $inner) {
    $inner.on('click', '[data-l2]', function (event) {
      event.preventDefault();
      event.stopPropagation();
      _handleControlClick(me, $(this).data('l2'));
    });
    $inner.on('change', '.lms-l2-fav', function () {
      var id = $(this).val();
      if (!id) return;
      me.lmsChosenFavorite = id;
      _sendCommand(me, ['favorites', 'playlist', 'play', 'item_id:' + id]);
    });
  }

  // ---- Moving background of layout 2 (block option visualizer): glowing
  // lines behind the tile. LMS gives no audio data, so the movement is
  // simulated: it runs while the player plays and fades out otherwise.

  // Height (part of the tile), waves over the width, speed (lower is faster)
  // and opacity of each line.
  var VIZ_LINES = [
    [0.42, 7, 420, 1],
    [0.3, 10, 330, 0.7],
    [0.16, 13, 260, 0.45],
  ];

  function _vizDraw(ctx, w, h, time, level) {
    var beat = Math.pow(Math.max(0, Math.sin(time / 160)), 3);
    ctx.lineJoin = 'round';
    VIZ_LINES.forEach(function (line, k) {
      ctx.beginPath();
      for (var x = 0; x <= w + 3; x += 3) {
        var p = Math.min(1, x / w);
        var y =
          h / 2 +
          Math.sin(p * line[1] + time / line[2] + k) *
            Math.sin(p * 5 - time / 900) *
            Math.sin(Math.PI * p) * // flat at both ends
            h *
            line[0] *
            (0.75 + beat * 0.35) *
            level;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      // Wide and faint under thin and bright: a glow without canvas shadows,
      // which are slow on a wall tablet.
      [
        [10, 0.15],
        [5, 0.3],
        [2, 1],
      ].forEach(function (stroke) {
        ctx.lineWidth = stroke[0];
        ctx.globalAlpha = stroke[1] * line[3] * level;
        ctx.stroke();
      });
    });
    ctx.globalAlpha = 1;
  }

  function _vizStart(me, canvas) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var level = 0;
    var last = 0;
    me.lmsVizCanvas = canvas; // the canvas with a running loop
    function frame(time) {
      if (me.lmsVizCanvas !== canvas) return;
      if (
        !document.body.contains(canvas) ||
        (!me.lmsVizPlaying && level < 0.02)
      ) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        me.lmsVizCanvas = null; // the next status that plays starts it again
        return;
      }
      window.requestAnimationFrame(frame);
      if (time - last < 38) return; // about 25 frames a second is enough
      last = time;
      var w = canvas.clientWidth;
      var h = canvas.clientHeight;
      if (!w || !h) return; // hidden
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      level += ((me.lmsVizPlaying ? 1 : 0) - level) * 0.1;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = window.getComputedStyle(canvas).color;
      _vizDraw(ctx, w, h, time, level);
    }
    window.requestAnimationFrame(frame);
  }

  function _l2Visualizer(me, playing) {
    if (me.block.visualizer !== true) return;
    var $block = me.$mountPoint
      .find('.lms-block')
      .addBack('.lms-block')
      .first();
    var $canvas = $block.children('.lms-viz');
    if (!$canvas.length) {
      $canvas = $('<canvas class="lms-viz" aria-hidden="true"></canvas>');
      $block.append($canvas);
    }
    me.lmsVizPlaying = playing;
    if (playing && me.lmsVizCanvas !== $canvas[0]) _vizStart(me, $canvas[0]);
  }

  function renderLayout2(me, meta) {
    me.lmsLastMeta = meta;
    var $state = me.$mountPoint.find('.dt_state');
    var $inner = $state.find('.lms-l2');
    if (!$inner.length) {
      $state.html(_l2Html());
      $inner = $state.find('.lms-l2');
    }
    // defaultContent may already have created the markup, so bind per element.
    if (!$inner.data('lmsBound')) {
      $inner.data('lmsBound', true);
      _l2Bind(me, $inner);
    }
    _applyTextStyleVars(me, $inner);

    var hideWhenOff =
      me.block.hide_when_off === true && meta.known && !meta.power;
    _setHiddenOff(me, hideWhenOff);
    $inner.toggleClass('lms-l2-hidden', hideWhenOff);
    _l2Visualizer(me, !!meta.power && meta.state === 'play');
    if (hideWhenOff) return;

    var usable = meta.known && meta.state !== 'disconnected';
    $inner.find('.lms-l2-name').text(
      // The block title already names the player; saves a line of height.
      me.$mountPoint.find('.dt_title').text().trim()
        ? ''
        : meta.playerName || me.block.title || ''
    );
    var now = '';
    if (!meta.known) {
      now = _lmsText('lms_player_unavailable', 'Player unavailable');
    } else if (meta.state === 'disconnected') {
      now = _lmsText('lms_player_disconnected', 'Player disconnected');
    } else if (!meta.power) {
      now = _lmsText('lms_player_off', 'Player off');
    } else if (meta.state === 'play' || meta.state === 'pause') {
      now = [meta.title || meta.station, meta.artist]
        .filter(Boolean)
        .join(' - ');
    } else {
      now = _lmsText(
        'mediaplayer_nothing_playing',
        'Nothing is playing right now'
      );
    }
    $inner.find('.lms-l2-now').text(now).attr('title', now);

    $inner
      .find('.lms-l2-power')
      .text(meta.power ? _lmsText('lms_on', 'ON') : _lmsText('lms_off', 'OFF'))
      .toggleClass('on', !!meta.power)
      .prop('disabled', !usable);
    $inner.find('.lms-l2-btn').prop('disabled', !usable || !meta.power);
    $inner.find('.lms-l2-play').toggleClass('on', meta.state === 'play');
    $inner.find('.lms-l2-stop').toggleClass('on', meta.state === 'stop');
    $inner.find('.lms-l2-fav').prop('disabled', !usable || !meta.power);

    if (usable) _l2LoadFavorites(me, $inner);
    _l2SelectPlaying(me, $inner);
  }

  function render(me, meta) {
    if (_isLayout2(me)) return renderLayout2(me, meta);
    _bindControls(me);
    me.lmsLastMeta = meta;

    var $state = me.$mountPoint.find('.dt_state');
    var $existing = $state.find('.lms-block-inner');
    if (!$existing.length) {
      $state.html(
        '<div class="lms-block-inner"><div class="lms-cover"></div><div class="lms-info"></div><div class="lms-controls"></div></div>'
      );
      $existing = $state.find('.lms-block-inner');
    }
    _applyTextStyleVars(me, $existing);
    $existing
      .attr('data-lms-state', meta.state)
      .toggleClass('lms-remote', !!meta.remote);

    var hideWhenOff =
      me.block.hide_when_off === true && meta.known && !meta.power;
    _setHiddenOff(me, hideWhenOff);

    var $info = $existing.find('.lms-info');
    var $controls = $existing.find('.lms-controls');
    if (hideWhenOff) {
      $info.empty();
      $controls.empty();
    } else {
      var lines = '';
      if (!meta.known) {
        lines = _line(
          'lms-state-label text-center',
          _lmsText('lms_player_unavailable', 'Player unavailable')
        );
      } else if (meta.state === 'disconnected') {
        lines = _line(
          'lms-state-label text-center',
          _lmsText('lms_player_disconnected', 'Player disconnected')
        );
      } else if (!meta.power) {
        lines = _line(
          'lms-state-label text-center',
          _lmsText('lms_player_off', 'Player off')
        );
      } else if (meta.state === 'stop') {
        lines = _line(
          'lms-state-label text-center',
          _lmsText(
            'mediaplayer_nothing_playing',
            'Nothing is playing right now'
          )
        );
      } else {
        lines += _line('lms-title', meta.title);
        lines += _line('lms-artist', meta.artist);
        lines += _line('lms-album', meta.album);
        lines += _line('lms-station', meta.station);
        if (meta.state === 'pause') {
          lines += _line(
            'lms-state-label lms-paused',
            _lmsText('lms_paused', 'Paused')
          );
        }
      }

      $info.html(
        lines ||
          _line(
            'lms-state-label text-center',
            _lmsText('lms_player_unavailable', 'Player unavailable')
          )
      );
      $controls.html(_controlsHtml(meta));
    }

    var $cover = $existing.find('.lms-cover');
    if (hideWhenOff) {
      $cover.empty();
      _resetArtworkState(me);
      return;
    }

    var artworkKey = _artworkKey(meta);
    me.lmsArtworkCurrentKey = artworkKey;

    if (!artworkKey) {
      _resetArtworkState(me);
      _renderCover(me, $cover, null);
      return;
    }

    if (me.lmsArtworkLoadedKey === artworkKey) return;
    if (me.lmsArtworkRequestKey === artworkKey) return;
    if (
      me.lmsArtworkRetryKey === artworkKey &&
      me.lmsArtworkRetryAt &&
      Date.now() < me.lmsArtworkRetryAt
    )
      return;

    if (me.lmsArtworkRetryKey !== artworkKey) {
      me.lmsArtworkRetryKey = '';
      me.lmsArtworkRetryAt = 0;
    }

    me.lmsArtworkRequestKey = artworkKey;
    DT_lms_api.cover(me.block, me.block.player, meta.coverid, meta.artworkUrl)
      .then(function (dataUrl) {
        if (me.lmsArtworkRequestKey === artworkKey)
          me.lmsArtworkRequestKey = '';
        if (me.lmsArtworkCurrentKey !== artworkKey) return;
        if (dataUrl) {
          me.lmsArtworkLoadedKey = artworkKey;
          me.lmsArtworkRetryKey = '';
          me.lmsArtworkRetryAt = 0;
          _renderCover(me, $cover, dataUrl);
        } else {
          me.lmsArtworkLoadedKey = '';
          me.lmsArtworkRetryKey = artworkKey;
          me.lmsArtworkRetryAt = Date.now() + ARTWORK_RETRY_MS;
          _renderCover(me, $cover, null);
        }
      })
      .catch(function () {
        if (me.lmsArtworkRequestKey === artworkKey)
          me.lmsArtworkRequestKey = '';
        if (me.lmsArtworkCurrentKey !== artworkKey) return;
        me.lmsArtworkLoadedKey = '';
        me.lmsArtworkRetryKey = artworkKey;
        me.lmsArtworkRetryAt = Date.now() + ARTWORK_RETRY_MS;
        _renderCover(me, $cover, null);
      });
  }

  var DT_lms = {
    name: 'lms',
    canHandle: function (block) {
      return block && block.type === 'lms';
    },
    init: function () {
      return DT_function.loadCSS('./js/components/lms.css');
    },
    defaultCfg: {
      containerClass: 'lms-block',
      width: 6,
      port: 9000,
      refresh: 5,
    },
    defaultContent: function (me) {
      return _isLayout2(me) ? _l2Html() : _skeletonHtml(me);
    },
    refresh: function (me) {
      if (!me.block.server || !me.block.player) {
        _setHiddenOff(me, false);
        me.$mountPoint
          .find('.dt_state')
          .html(
            _line(
              'lms-state-label text-center',
              _lmsText('lms_server_unavailable', 'LMS unavailable')
            )
          );
        return;
      }

      DT_lms_scheduler.poll(
        me.block,
        me.block.player,
        function (rawStatus, serverError) {
          if (!rawStatus) {
            _setHiddenOff(me, false);
            serverError = DT_lms_api._errorMessage(serverError);
            var text =
              serverError === LMS_CURL_REQUIRED_ERROR
                ? serverError
                : _lmsText('lms_server_unavailable', 'LMS unavailable');
            DT_function.widgetLog('LMS', text, 'error');
            me.$mountPoint
              .find('.dt_state')
              .html(_line('lms-state-label text-center', text));
            return;
          }
          render(me, normalizeStatus(rawStatus, me.block.title));
        }
      );
    },
  };

  Dashticz.register(DT_lms);
})(Dashticz);

//# sourceURL=js/components/lms.js
