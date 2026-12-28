/* global settings columns columns_standby blocks screens standby_screen language DashticzScreenSwitcher standbyActive DashticzLayoutEditor DT_function DashticzDeviceEditor DT_simpleblock DT_streamplayer configEditorUrl */
// eslint-disable-next-line no-unused-vars
var DashticzWidgetEditor = (function () {
  'use strict';

  var customImageListPromise = null;
  var DEFAULT_GRID_SIZE = { width: 6, height: 6 };
  // Snapshot of selectedWidgets (which widget ids are on-screen) taken when
  // this popup opened, only while the Layout Editor was already open
  // underneath it. Used by _save() to graft newly checked widgets into
  // that still-open editor instead of persisting immediately (see
  // _graftIntoLayoutEditor). Null whenever the Layout Editor isn't active.
  var layoutEditorBaseline = null;

  var catalog = [
    {
      id: 'weather',
      blockKey: 'widget_weather',
      title: 'Weather',
      description: 'Weather forecast via OpenWeather or Weather Underground.',
      icon: 'fas fa-cloud-sun',
      width: 3,
      height: 120,
    },
    {
      id: 'garbage',
      blockKey: 'widget_garbage',
      title: 'Garbage',
      description: 'Upcoming waste collections.',
      icon: 'fas fa-trash-alt',
      width: 3,
      height: 120,
    },
    {
      id: 'postnl',
      blockKey: 'widget_postnl',
      title: 'Parcel Tracker',
      description: 'Incoming and sent PostNL, DHL and DPD parcels.',
      icon: 'fas fa-box',
      width: 6,
      height: 160,
    },
    {
      id: 'hpilo',
      blockKey: 'widget_hpilo',
      title: 'HP iLO',
      description: 'HPE server status (power, fans, temperatures) via iLO.',
      icon: 'fas fa-server',
      width: 4,
      height: 200,
    },
    {
      id: 'spotify',
      blockKey: 'widget_spotify',
      title: 'Spotify',
      description: 'Spotify Connect remote control.',
      icon: 'fab fa-spotify',
      width: 3,
      height: 120,
    },
    {
      id: 'sonarr',
      blockKey: 'widget_sonarr',
      title: 'Sonarr',
      description: 'Upcoming episodes from Sonarr.',
      icon: 'fas fa-tv',
      width: 3,
      height: 120,
    },
    {
      id: 'clock',
      blockKey: 'widget_clock',
      title: 'Clock',
      description: 'Large clock with date and weekday.',
      icon: 'far fa-clock',
      width: 3,
    },
    {
      id: 'calendar',
      blockKey: 'widget_calendar',
      title: 'Calendar (ICS)',
      description: 'Events from an online ICS calendar.',
      icon: 'fas fa-calendar-alt',
      width: 3,
      height: 120,
    },
    {
      id: 'secpanel',
      blockKey: 'widget_secpanel',
      title: 'Security panel',
      description: 'Domoticz security panel with PIN code.',
      icon: 'fas fa-shield-alt',
      width: 6,
    },
    {
      id: 'publictransport',
      blockKey: 'widget_publictransport',
      title: 'Public transport',
      description: 'Departure times for trains, buses or trams.',
      icon: 'fas fa-train',
      width: 3,
      height: 160,
    },
    {
      id: 'trafficinfo',
      blockKey: 'widget_trafficinfo',
      title: 'Traffic information',
      description: 'RWS traffic jams and roadworks.',
      icon: 'fas fa-car',
      width: 3,
      height: 160,
    },
    {
      id: 'alarmmeldingen',
      blockKey: 'widget_alarmmeldingen',
      title: '112',
      description: 'Dutch emergency alerts from alarmeringen.nl.',
      icon: 'fas fa-bullhorn',
      width: 3,
      height: 160,
    },
    {
      id: 'camera',
      blockKey: 'widget_cameras',
      title: 'Cameras',
      description: 'Camera image or MJPEG stream.',
      icon: 'fas fa-video',
      width: 3,
      height: 200,
    },
    {
      id: 'map',
      blockKey: 'widget_map',
      title: 'Google Maps',
      description: 'Map with optional traffic and directions.',
      icon: 'fas fa-map-marked-alt',
      width: 3,
      height: 400,
    },
    {
      id: 'longfonds',
      blockKey: 'widget_longfonds',
      title: 'Air quality',
      description: 'World Air Quality Index (WAQI) for a city.',
      icon: 'fas fa-wind',
      width: 3,
      // The WAQI embed scales to the block's actual rendered width, then sets
      // its own height to width * aspectratio (default layout 'large': 1.3),
      // so a short default clips it. Size for that instead of a fixed badge.
      height: 400,
    },
    {
      id: 'moon',
      blockKey: 'widget_moon',
      title: 'Moon',
      description: 'Current moon phase.',
      icon: 'fas fa-moon',
      width: 3,
    },
    {
      id: 'news',
      blockKey: 'widget_news',
      title: 'News',
      description: 'RSS news feed with automatic scrolling.',
      icon: 'fas fa-newspaper',
      width: 3,
      height: 200,
    },
    // iframe widget: embeds any external URL in an inline frame
    {
      id: 'iframe',
      blockKey: 'widget_iframe',
      title: 'iFrame',
      description: 'Embed any website or local URL in a frame.',
      icon: 'fas fa-window-maximize',
      width: 6,
      height: 400,
    },
    {
      id: 'xmltvguide',
      blockKey: 'widget_xmltvguide',
      title: 'XMLTV TV Guide',
      description: 'TV programme guide from an XMLTV-format URL.',
      icon: 'fas fa-tv',
      width: 3,
      height: 300,
    },
    // Radio widget: a graphical front end for the existing Streamplayer
    // component (js/components/streamplayer.js). That component is matched
    // directly by its registered name (see Dashticz._mount in dashticz.js),
    // so the block MUST be keyed 'streamplayer' — not a 'widget_' key like
    // the other catalog entries — to stay compatible with hand-written
    // _STREAMPLAYER_TRACKS-based configs that already use that key.
    {
      id: 'radio',
      blockKey: 'streamplayer',
      title: 'Radio',
      description: 'Internet radio stream player (Streamplayer).',
      icon: 'fas fa-broadcast-tower',
      width: 3,
      height: 120,
    },
    // Domoticz log widget: DT_log (js/components/log.js) is matched directly by
    // its registered component name ('log'), exactly like Streamplayer/Radio
    // above, so the block MUST be keyed 'log' to stay compatible with the
    // documented columns[n] = {blocks: ['log']} shorthand (blocks.js's
    // convertBlock() merges blocks['log'] into that bare string reference).
    {
      id: 'log',
      blockKey: 'log',
      title: 'Domoticz log',
      description: 'Scrolling view of the Domoticz event log.',
      icon: 'fas fa-align-left',
      width: 12,
      // Grid mode only: an 8x8 grid cell (in grid columns/rows, not px) reads
      // better than the full-width default this widget's column-mode width
      // (12) would otherwise scale to. Column-mode width stays 12 (full
      // width), matching every other widget's column-mode default.
      gridDefaultSize: { width: 8, height: 8 },
    },
    // Sunrise/sunset widget: DT_simpleblock dispatches 'sunrise' by block type,
    // and blocks.js's convertBlock() derives that type from the bare 'sunrise'
    // key automatically (see docs: columns[1]['blocks'] = ['sunrise']), so this
    // block is also keyed by its plain name rather than a 'widget_' prefix.
    {
      id: 'sunrise',
      blockKey: 'sunrise',
      title: 'Sunrise / Sunset',
      description: "Today's sunrise and sunset time.",
      icon: 'fas fa-sun',
      width: 2,
    },
    // OWM widget: one of 24 OpenWeatherMap layouts (DT_owmwidget, js/components/owmwidget.js).
    {
      id: 'owm',
      blockKey: 'widget_owmwidget',
      title: 'OpenWeatherMap',
      description: 'OpenWeatherMap widget with 24 selectable layouts.',
      icon: 'fas fa-cloud-sun-rain',
      width: 6,
      height: 240,
    },
    // Timegraph widget: moving time chart of one or more Domoticz device values
    // (DT_timegraph, js/components/timegraph.js).
    {
      id: 'timegraph',
      blockKey: 'widget_timegraph',
      title: 'Timegraph',
      description: 'Moving time chart of one or more Domoticz device values.',
      icon: 'fas fa-chart-line',
      width: 6,
      height: 300,
    },
  ];

  function _widgetEditorLanguage() {
    return (
      (typeof language !== 'undefined' &&
        language.settings &&
        language.settings.widgeteditor) ||
      {}
    );
  }

  function _t(key, fallback) {
    return _widgetEditorLanguage()[key] || fallback;
  }

  /* Back button for the widget picker modal, left of Close/Save - reopens
     the Screen Editor's Add items tile menu instead of just closing.
     Matches js/deviceeditor.js's own _backButtonHtml()/_wireBackButton(). */
  function _backButtonHtml() {
    var backLabel =
      (typeof language !== 'undefined' &&
        language.settings &&
        language.settings.back) ||
      'Back';
    return (
      '<button type="button" class="btn btn-secondary we-back-btn">' +
      '<i class="fas fa-arrow-left me-1" aria-hidden="true"></i>' +
      backLabel +
      '</button>'
    );
  }

  /* Tracks the click in a closure variable rather than $popup.data(), since
     a $(this).remove() cleanup handler racing ahead of this one would clear
     data stored on the element (jQuery's documented behavior for .remove())
     depending on handler registration order. */
  function _wireBackButton(popupId) {
    var popup = document.getElementById(popupId);
    var $popup = $(popup);
    var backRequested = false;
    $popup.on('click', '.we-back-btn', function () {
      backRequested = true;
      _hideModal(popup);
    });
    $popup.one('hidden.bs.modal', function () {
      if (
        backRequested &&
        typeof DT_simpleblock !== 'undefined' &&
        typeof DT_simpleblock.openAddMenu === 'function'
      ) {
        DT_simpleblock.openAddMenu();
      }
    });
  }

  function _widgetTitle(item) {
    return _t(item.id + '_title', item.title);
  }

  function _widgetConfigDisplayName(item) {
    var options = widgetBlockOptions[item.id] || {};
    var rows = options.customFields || [];
    for (var i = 0; i < rows.length; i++) {
      if (_normaliseCustomFieldName(rows[i].field) !== 'title') continue;
      var configuredTitle = String(rows[i].setting || '').trim();
      if (configuredTitle) return configuredTitle;
    }
    return _widgetTitle(item);
  }

  function _widgetDescription(item) {
    return _t(item.id + '_description', item.description);
  }

  function _calendarLanguages() {
    var localize =
      (typeof language !== 'undefined' &&
        language.settings &&
        language.settings.localize) ||
      {};
    return {
      zh_CN: localize.cn || 'Chinese',
      da_DK: localize.da || 'Danish',
      de_DE: localize.de || 'German',
      en_US: localize.en || 'English',
      es_ES: localize.es || 'Spanish',
      fi_FI: localize.fi || 'Finnish',
      fr_FR: localize.fr || 'French',
      hu_HU: localize.hu || 'Hungarian',
      it_IT: localize.it || 'Italian',
      ja_JP: localize.ja || 'Japanese',
      lt_LT: localize.lt || 'Lithuanian',
      nl_NL: localize.nl || 'Dutch',
      nb_NO: localize.no || 'Norwegian',
      pl_PL: localize.pl || 'Polish',
      pt_PT: localize.pt || 'Portuguese',
      ro_RO: localize.ro || 'Romanian',
      ru_RU: localize.ru || 'Russian',
      sk_SK: localize.sk || 'Slovak',
      sl_SI: localize.sl || 'Slovenian',
      sv_SE: localize.sv || 'Swedish',
      uk_UA: localize.uk || 'Ukrainian',
    };
  }

  var _GARBAGE_COMPANIES = {
    afvalinfo: '99% coverage in NL',
    afvalalert: 'Afval Alert (NL)',
    afvalstoffendienst: 'Afvalstoffendienst: Hertogenbosch, Vlijmen, ... (NL)',
    almere: 'Almere',
    alphenaandenrijn: 'Alphen aan de Rijn (NL)',
    area: 'Area',
    avalex: 'Avalex (NL)',
    avri: 'Rivierenland (Zaltbommel, ...)(NL)',
    barafvalbeheer: 'Bar-afvalbeheer (Barendrecht, Rhoon)(NL)',
    best: 'Best (NL)',
    blink:
      'Blink: Asten, Deurne, Gemert-Bakel, Heeze-Leende, Helmond, Laarbeek, Nuenen, Someren (NL)',
    circulusberkel: 'Circulus Berkel (NL)',
    cure: 'Cure: Eindhoven, Geldrop-Mierlo, Valkenswaard (NL)',
    cyclusnv:
      'Cyclus NV: Bodegraven-Reeuwijk, Gouda, Kaag en Braassem, Krimpen aan den IJssel, Krimpenerwaard, Montfoort, Nieuwkoop, Waddinxveen en Zuidplas (NL)',
    dar: 'Dar: Berg en Dal, Beuningen, Druten, Heumen, Nijmegen, Wijchen (NL)',
    deafvalapp: 'Afval App (NL)',
    edg: 'EDG (DE)',
    gad: 'Grondstoffen- en Afvalstoffendienst regio Gooi en Vechtstreek (NL)',
    gemeenteberkelland: 'Berkelland: Borculo, Eibergen, Neede en Ruurlo (NL)',
    goes: 'Goes (NL)',
    googlecalendar: 'Google Calender',
    groningen: 'Groningen (NL)',
    hvc: 'HVC Groep (NL)',
    ical: 'iCal',
    katwijk: 'Katwijk (NL)',
    maashorst: 'Maashorst (NL)',
    meerlanden: 'Meerlanden (NL)',
    mijnafvalwijzer: 'Mijn Afval Wijzer (NL)',
    omrin: 'Omrin (NL)',
    purmerend: 'Purmerend',
    rd4: 'Rd4',
    recycleapp: 'RecycleApp (BE)',
    reinis: 'Reinis (NL, iCal URL)',
    rmn: 'RMN (NL)',
    rova: 'Rova (NL)',
    sudwestfryslan: 'Sudwest Fryslan (NL)',
    suez: 'Suez: Arnhem (NL)',
    twentemilieu: 'Twente Milieu (NL)',
    uden: 'Uden (NL)',
    veldhoven: 'Veldhoven (NL)',
    venlo: 'Venlo (NL)',
    venray: 'Venray (NL)',
    vianen: 'Vianen (NL)',
    waalre: 'Waalre (NL)',
    waardlanden:
      'Waardlanden: Gorinchem, Hardinxveld-Giessendam, Molenlanden en Vijfheerenlanden (NL)',
  };

  var selectedWidgets = {};
  var widgetDimensions = {};
  var layoutOrder = [];
  var widgetConfigs = {};
  var widgetBlockOptions = {};
  var gridMode = false;
  var gridConfig = null;
  var gridPositions = {};
  var widgetBlockRefs = {};

  var commonManagedWidgetProperties = {
    type: true,
    width: true,
    height: true,
    grid: true,
    idx: true,
    subidx: true,
    icon: true,
    hide_data: true,
    last_update: true,
    hide_title: true,
    text_alignment: true,
    text_align: true,
  };
  var managedWidgetPropertiesById = {
    weather: {
      widget_provider: true,
      showRain: true,
      showDescription: true,
      showWind: true,
      showGust: true,
      icons: true,
    },
    calendar: { icalurl: true, calendars: true, maxitems: true },
    garbage: {
      maxitems: true,
      maxdays: true,
      glayout: true,
      switchtime: true,
      daysahead: true,
      pickuptime: true,
      background: true,
      bgspeed: true,
      scene: true,
      scene_transparency: true,
      truck_transparency: true,
      hideicon: true,
      icon_use_colors: true,
      use_colors: true,
      use_names: true,
    },
    clock: {
      scale: true,
      showSeconds: true,
      clockFace: true,
      body: true,
      dial: true,
      hourhand: true,
      minutehand: true,
      secondhand: true,
      boss: true,
      minutehandbehavior: true,
      secondhandbehavior: true,
    },
    publictransport: { station: true, provider: true },
    trafficinfo: {
      fontsize: true,
      // provider is deliberately unmanaged-but-hidden: no field renders or
      // collects it (see the fields builder and _buildWidgetPayloadEntry
      // below), so a leftover provider from before the RWS-only switch
      // just drops off the block on the next save instead of showing up
      // as a stray "Extra fields" row with nothing to edit it.
      provider: true,
      // Like provider: no field, an old radars property just drops off the
      // block (the RWS API has no speed-camera category).
      radars: true,
      trafficJams: true,
      roadWorks: true,
      results: true,
      maxDistance: true,
      latitude: true,
      longitude: true,
      filter: true,
      road: true,
      showemptyroads: true,
    },
    camera: { imageUrl: true, videoUrl: true, cameras: true },
    alarmmeldingen: { rss: true, filter: true, fontsize: true },
    iframe: {
      frameurl: true,
      scrollbars: true,
      scaletofit: true,
      aspectratio: true,
      forcerefresh: true,
      refresh: true,
    },
    xmltvguide: {
      xmltvurl: true,
      channels: true,
      maxitems: true,
      layout: true,
      separator: true,
      refresh: true,
    },
    // tracks is edited through the dedicated station-list UI; without this it
    // would also show up as a raw JSON row in the generic Custom fields list.
    radio: { tracks: true },
    log: {
      scrolltimeout: true,
      ascending: true,
      aspectratio: true,
      maxitems: true,
    },
    owm: { apikey: true, layout: true, city: true, country: true },
    // idx is already a common managed property (main Domoticz device); values
    // is edited through the dedicated repeater UI below.
    timegraph: {
      duration: true,
      xTicks: true,
      yTicks: true,
      xLabels: true,
      animation: true,
      lineTension: true,
      pointRadius: true,
      values: true,
    },
  };

  // Garbage options that every tile keeps for itself (block property: editor
  // key). The global garbage_* settings are the start value of a tile that has
  // none of its own; address and company stay global.
  var garbageTileOptions = {
    glayout: 'garbage_layout',
    switchtime: 'garbage_switchtime',
    daysahead: 'garbage_daysahead',
    pickuptime: 'garbage_pickuptime',
    bgspeed: 'garbage_bgspeed',
    scene: 'garbage_scene',
    scene_transparency: 'garbage_scene_transparency',
    truck_transparency: 'garbage_truck_transparency',
    hideicon: 'garbage_hideicon',
    icon_use_colors: 'garbage_icon_use_colors',
    use_colors: 'garbage_use_colors',
    use_names: 'garbage_use_names',
  };
  var garbageTileSwitches = {
    hideicon: true,
    icon_use_colors: true,
    use_colors: true,
    use_names: true,
  };

  function _garbageSwitch(value) {
    return value === true || Number(value) ? 1 : 0;
  }

  function _hydrateGarbageTile(definition) {
    var cfg = widgetConfigs.garbage;
    if (typeof definition.maxitems !== 'undefined') {
      cfg.garbage_maxitems = String(definition.maxitems);
    }
    if (typeof definition.maxdays !== 'undefined') {
      cfg.garbage_maxdays = String(definition.maxdays);
    }
    Object.keys(garbageTileOptions).forEach(function (property) {
      if (typeof definition[property] === 'undefined') return;
      cfg[garbageTileOptions[property]] = garbageTileSwitches[property]
        ? _garbageSwitch(definition[property])
        : String(definition[property]);
    });
    // Tiles from before the choice of a scene have a switch (background).
    if (!definition.scene && typeof definition.background !== 'undefined') {
      cfg.garbage_scene = _garbageSwitch(definition.background)
        ? 'truck'
        : 'none';
    }
  }

  function _isManagedWidgetProperty(item, property) {
    if (commonManagedWidgetProperties[property]) return true;
    var widgetProperties = managedWidgetPropertiesById[item.id] || {};
    return widgetProperties[property] === true;
  }
  var protectedCustomWidgetProperties = {
    type: true,
    id: true,
    key: true,
    width: true,
    height: true,
    grid: true,
    idx: true,
    subidx: true,
    icon: true,
    hide_data: true,
    last_update: true,
    hide_title: true,
    text_alignment: true,
    text_align: true,
    custom_fields: true,
    c: true,
    __proto__: true,
    prototype: true,
    constructor: true,
  };

  function _isProtectedCustomWidgetProperty(property) {
    var key = String(property || '').toLowerCase();
    return (
      key === '__proto__' ||
      key === 'prototype' ||
      key === 'constructor' ||
      Object.prototype.hasOwnProperty.call(protectedCustomWidgetProperties, key)
    );
  }

  function _usesExplicitEditorDefaultIcon(item) {
    return item && (item.id === 'iframe' || item.id === 'sunrise');
  }

  function _defaultWidgetBlockOptions(item) {
    var explicitDefaultIcon = _usesExplicitEditorDefaultIcon(item)
      ? item.icon
      : null;
    return {
      icon: true,
      // A newly added iframe/Sunrise widget persists the catalog icon into
      // its saved config explicitly, rather than leaving `icon` unset and
      // relying on a runtime default, so the Icon picker always has a
      // concrete value to show and future catalog-icon changes don't alter
      // widgets already saved.
      iconValue: explicitDefaultIcon,
      hide_data: false,
      // undefined: the block follows the global last_update setting
      last_update: undefined,
      show_title: true,
      customFields: [{ field: 'title', setting: '', system: true }],
      preservedFields: {},
    };
  }

  function _fontIconClass($icon) {
    if (!$icon || !$icon.length) return '';
    return String($icon.attr('class') || '')
      .split(/\s+/)
      .filter(function (className) {
        return /^(?:fa[brsld]?|fa-|wi(?:-|$))/.test(className);
      })
      .join(' ');
  }

  function _effectiveWidgetConfigIcon(item, options) {
    if (options.iconValue) return options.iconValue;
    var reference = widgetBlockRefs[item.id] || item.blockKey;
    var referenceText = String(reference || '');
    var $mount = $('[data-grid-block]')
      .filter(function () {
        return String($(this).attr('data-grid-block')) === referenceText;
      })
      .first();
    if (!$mount.length) {
      $mount = $('[data-id]')
        .filter(function () {
          return String($(this).attr('data-id')) === referenceText;
        })
        .first();
    }
    return (
      _fontIconClass($mount.find('.col-icon em, .sunrise-header em').first()) ||
      item.icon ||
      'fas fa-question'
    );
  }

  function _loadCustomImages() {
    if (customImageListPromise) return customImageListPromise;
    customImageListPromise = $.getJSON('js/listcustomicons.php').then(
      function (data) {
        return data && Array.isArray(data.images) ? data.images : [];
      }
    );
    customImageListPromise.fail(function () {
      customImageListPromise = null;
    });
    return customImageListPromise;
  }

  function _renderCustomImageGrid($picker, images, selectedPath) {
    var $grid = $picker.find('.dt-custom-image-grid').empty();
    $picker
      .find('.dt-custom-image-status')
      .toggle(!images.length)
      .text(
        images.length ? '' : _t('no_custom_images', 'No custom images found.')
      );
    images.forEach(function (imagePath) {
      var filename = String(imagePath).replace(/^custom\//, '');
      var $button = $(
        '<button type="button" class="dt-custom-image-option"></button>'
      )
        .attr('data-image-path', imagePath)
        .attr('title', filename)
        .toggleClass('is-selected', String(selectedPath || '') === imagePath);
      $('<img class="dt-custom-image-thumb" loading="lazy" alt="">')
        .attr('src', 'img/' + imagePath)
        .appendTo($button);
      $('<span class="dt-custom-image-name"></span>')
        .text(filename)
        .appendTo($button);
      $grid.append($button);
    });
  }

  function _settingToText(value) {
    if (value !== null && typeof value === 'object') {
      try {
        return JSON.stringify(value);
      } catch (ignore) {
        return '';
      }
    }
    var text = String(value);
    if (value === '') return '""'; // an empty row would block the popup
    if (typeof value === 'string') {
      // A text value that would read back as another type ('007', 'true') is
      // shown as a JSON string, so a save keeps it a string.
      var parsed = _parseCustomSetting(text);
      if (!parsed.valid || parsed.value !== value || /^"/.test(text)) {
        return JSON.stringify(value);
      }
    }
    return text;
  }

  function _hydrateWidgetBlockOptions(item, definition) {
    var options = _defaultWidgetBlockOptions();
    // iframe has no sensible icon to guess, so a hand-written/legacy iframe
    // block without `icon` keeps its historical iconless appearance here.
    // Sunrise does have an obvious default ('fas fa-sun' - see renderSunrise()
    // in js/components/simpleblock.js), so it's excluded from this legacy
    // quirk and shows the Icon checkbox on, same as any other widget.
    var legacyImplicitIcon =
      item && item.id === 'iframe' && typeof definition.icon === 'undefined';
    options.icon =
      (typeof definition.image === 'string' && definition.image !== '') ||
      (!legacyImplicitIcon && definition.icon !== '');
    options.iconValue =
      typeof definition.icon === 'string' && definition.icon !== ''
        ? definition.icon
        : null;
    options.hide_data = !!definition.hide_data;
    // Keep an explicit false; undefined stays undefined (global setting).
    options.last_update =
      typeof definition.last_update === 'undefined'
        ? undefined
        : !!definition.last_update;
    if (
      (item.id === 'alarmmeldingen' || item.id === 'trafficinfo') &&
      typeof definition.last_update === 'undefined'
    ) {
      // These widgets show the update time by default (112) or not (Traffic):
      // the older show_lastupdate setting decides.
      options.last_update =
        typeof definition.show_lastupdate !== 'undefined'
          ? definition.show_lastupdate == true
          : item.id === 'alarmmeldingen';
    }
    options.show_title = definition.hide_title !== true;
    options.customFields = [
      {
        field: 'title',
        setting:
          typeof definition.title === 'string'
            ? definition.title
            : _widgetTitle(item),
        system: true,
      },
    ];
    if (typeof definition.image === 'string' && definition.image !== '') {
      options.customFields.push({ field: 'image', setting: definition.image });
    } else if (options.iconValue) {
      options.customFields.push({ field: 'icon', setting: options.iconValue });
    }
    if (Object.prototype.hasOwnProperty.call(definition, 'c')) {
      options.preservedFields.c = definition.c;
    }
    if (
      item.id === 'calendar' &&
      !definition.icalurl &&
      Array.isArray(definition.calendars)
    ) {
      var legacyAdjustments = {};
      definition.calendars.forEach(function (legacy) {
        var calendar = legacy && legacy.calendar ? legacy.calendar : {};
        ['adjustTZ', 'adjustAllDayTZ'].forEach(function (property) {
          if (
            typeof definition[property] === 'undefined' &&
            typeof legacyAdjustments[property] === 'undefined' &&
            typeof calendar[property] !== 'undefined'
          ) {
            legacyAdjustments[property] = calendar[property];
          }
        });
      });
      Object.keys(legacyAdjustments).forEach(function (property) {
        options.customFields.push({
          field: property,
          setting: _settingToText(legacyAdjustments[property]),
        });
      });
    }
    Object.keys(definition || {}).forEach(function (property) {
      // Editor-managed properties belong to the regular widget payload, never
      // to custom_fields. This also filters stale/legacy copies of checkbox
      // properties such as icon, hide_data, last_update and hide_title.
      if (
        _isManagedWidgetProperty(item, property) ||
        property === 'title' ||
        property === 'image' ||
        _isProtectedCustomWidgetProperty(property) ||
        /^_dashticz/.test(property)
      )
        return;
      options.customFields.push({
        field: property,
        setting: _settingToText(definition[property]),
      });
    });
    widgetBlockOptions[item.id] = options;
  }

  function _ensureWidgetSystemFields(item, options) {
    options.customFields = (options.customFields || []).map(function (row) {
      return $.extend({}, row);
    });
    var titleRow = null;
    var iconRow = null;
    options.customFields.forEach(function (row) {
      var field = _normaliseCustomFieldName(row.field);
      if (field === 'title') titleRow = row;
      if (field === 'icon' || field === 'image') iconRow = row;
    });
    if (!titleRow) {
      titleRow = { field: 'title', setting: _widgetTitle(item), system: true };
      options.customFields.unshift(titleRow);
    }
    titleRow.system = true;
    if (!iconRow) {
      var effectiveIcon = _effectiveWidgetConfigIcon(item, options);
      options.customFields.splice(1, 0, {
        field: 'icon',
        setting: effectiveIcon,
        generated: !options.iconValue,
      });
    }
  }

  function _normaliseCustomFieldName(value) {
    value = String(value || '')
      .trim()
      .replace(/[\s-]+/g, '_');
    if (value) value = value.charAt(0).toLowerCase() + value.slice(1);
    return value;
  }

  function _parseCustomSetting(value) {
    var text = String(value || '').trim();
    if (text === 'true') return { valid: true, value: true };
    if (text === 'false') return { valid: true, value: false };
    if (/^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(text)) {
      return { valid: true, value: Number(text) };
    }
    if (/^".*"$/.test(text)) {
      try {
        var quoted = JSON.parse(text);
        if (typeof quoted === 'string') return { valid: true, value: quoted };
      } catch (ignore) {
        /* not a JSON string: keep the text as typed */
      }
      return { valid: true, value: text };
    }
    if (/^[\[{]/.test(text)) {
      try {
        var parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object') {
          return { valid: true, value: parsed };
        }
      } catch (ignore) {
        /* validation message is shown below */
      }
      return { valid: false };
    }
    return { valid: true, value: text };
  }

  function _encodeCustomSettingValue(value) {
    if (Array.isArray(value)) {
      return value.map(_encodeCustomSettingValue);
    }
    if (value && Object.prototype.toString.call(value) === '[object Object]') {
      var keys = Object.keys(value);
      if (!keys.length) return { __dashticz_empty_object__: true };
      var encoded = {};
      keys.forEach(function (key) {
        encoded[key] = _encodeCustomSettingValue(value[key]);
      });
      return encoded;
    }
    return value;
  }

  function _defaultTimegraphValueRow() {
    return { idx: '', value: '', label: '' };
  }

  function _defaultCameraConfig(index) {
    return {
      title: _t('camera', 'Camera') + ' ' + (index + 1),
      imageUrl: '',
      videoUrl: '',
    };
  }

  function _defaultCameraConfigs() {
    return [_defaultCameraConfig(0)];
  }

  function _cameraWidgetConfig() {
    if (!widgetConfigs.camera) {
      widgetConfigs.camera = { cameras: _defaultCameraConfigs() };
    } else if (
      !Array.isArray(widgetConfigs.camera.cameras) ||
      !widgetConfigs.camera.cameras.length
    ) {
      widgetConfigs.camera.cameras = _defaultCameraConfigs();
    }
    return widgetConfigs.camera;
  }

  function _defaultRadioTracks() {
    // Mirrors DT_streamplayer's own built-in default (js/components/streamplayer.js),
    // so a brand new Radio widget previews the same stations it will actually play
    // when no _STREAMPLAYER_TRACKS global is defined.
    if (
      typeof window !== 'undefined' &&
      Array.isArray(window._STREAMPLAYER_TRACKS) &&
      window._STREAMPLAYER_TRACKS.length
    ) {
      return window._STREAMPLAYER_TRACKS.map(function (track) {
        return {
          name: track.name || '',
          file: track.file || '',
          logo: track.logo || '',
        };
      });
    }

    if (
      typeof DT_streamplayer !== 'undefined' &&
      Array.isArray(DT_streamplayer.defaultTracks)
    ) {
      return DT_streamplayer.defaultTracks.map(function (track) {
        return {
          name: track.name || '',
          file: track.file || '',
          logo: track.logo || '',
        };
      });
    }
    return [];
  }

  function _radioWidgetConfig() {
    if (!widgetConfigs.radio) {
      widgetConfigs.radio = { tracks: _defaultRadioTracks() };
    } else if (
      !Array.isArray(widgetConfigs.radio.tracks) ||
      !widgetConfigs.radio.tracks.length
    ) {
      widgetConfigs.radio.tracks = _defaultRadioTracks();
    }
    return widgetConfigs.radio;
  }

  function _defaultCalendarSource(index) {
    return {
      name: _t('calendar_default_name', 'Calendar') + ' ' + (index + 1),
      ics: '',
      color: 'blue',
    };
  }

  function _normaliseCalendarSources(icalurl, legacyCalendars) {
    var sources = [];
    if (typeof icalurl === 'string') {
      if (String(icalurl == null ? '' : icalurl).trim()) {
        var single = _defaultCalendarSource(0);
        single.name = _t('calendar_default_name', 'Calendar');
        single.ics = icalurl;
        single.color = 'white';
        sources.push(single);
      }
    } else if (
      icalurl &&
      typeof icalurl === 'object' &&
      !Array.isArray(icalurl)
    ) {
      Object.keys(icalurl).forEach(function (name) {
        var source = icalurl[name];
        if (typeof source === 'string') source = { ics: source };
        if (!source || typeof source !== 'object') return;
        sources.push({
          name: name,
          ics: typeof source.ics === 'string' ? source.ics : '',
          color:
            typeof source.color === 'string' && source.color
              ? source.color
              : 'white',
        });
      });
    } else if (Array.isArray(legacyCalendars)) {
      legacyCalendars.forEach(function (legacy, index) {
        var definition = legacy && legacy.calendar ? legacy.calendar : {};
        if (!definition.icalurl) return;
        var source = _defaultCalendarSource(index);
        source.ics = definition.icalurl;
        source.color = legacy.color || 'white';
        sources.push(source);
      });
    }
    return sources.length ? sources : [_defaultCalendarSource(0)];
  }

  function _calendarWidgetConfig() {
    if (!widgetConfigs.calendar) widgetConfigs.calendar = {};
    if (!Array.isArray(widgetConfigs.calendar.sources)) {
      widgetConfigs.calendar.sources = _normaliseCalendarSources(
        widgetConfigs.calendar.icalurl
      );
      delete widgetConfigs.calendar.icalurl;
    }
    if (!widgetConfigs.calendar.sources.length) {
      widgetConfigs.calendar.sources.push(_defaultCalendarSource(0));
    }
    return widgetConfigs.calendar;
  }

  function _calendarSourcesObject(sources) {
    var result = Object.create(null);
    (sources || []).forEach(function (source) {
      result[source.name] = {
        ics: source.ics,
        color: source.color || 'white',
      };
    });
    return result;
  }

  function open() {
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _readConfiguredWidgets();
    _buildAndShowModal();
  }

  function openConfig(widgetId, options) {
    options = options || {};
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _readConfiguredWidgets();
    if (options.draft) {
      if (options.draft.widgetConfig) {
        widgetConfigs[widgetId] = $.extend(
          true,
          {},
          options.draft.widgetConfig
        );
      }
      if (options.draft.blockOptions) {
        widgetBlockOptions[widgetId] = $.extend(
          true,
          {},
          options.draft.blockOptions
        );
      }
      selectedWidgets[widgetId] = true;
    }
    _openConfigModal(widgetId, options);
  }

  /** Open a widget config directly from Layout Editor and persist only widget
   * blocks/settings. Layout data is intentionally untouched until Layout Editor
   * itself is saved. */
  function openLayoutConfig(widgetId) {
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _readConfiguredWidgets();
    _openConfigModal(widgetId, {
      onApply: function () {
        return _saveConfigOnly();
      },
    });
  }

  function _readConfiguredWidgets() {
    selectedWidgets = {};
    widgetDimensions = {};
    layoutOrder = [];
    widgetBlockOptions = {};
    gridPositions = {};
    widgetBlockRefs = {};
    gridConfig = gridMode ? _readGridConfig() : null;
    function _n(key, def) {
      return typeof settings[key] !== 'undefined'
        ? Number(settings[key])
        : def !== undefined
          ? def
          : 0;
    }
    function _s(key, def) {
      return typeof settings[key] !== 'undefined' && settings[key] !== null
        ? String(settings[key])
        : def !== undefined
          ? def
          : '';
    }

    widgetConfigs = {
      weather: {
        provider: 'openweather',
        owm_api: _s('owm_api'),
        owm_city: _s('owm_city'),
        owm_name: _s('owm_name'),
        owm_country: _s('owm_country'),
        owm_lang: _s('owm_lang'),
        owm_days: _n('owm_days'),
        owm_cnt: _s('owm_cnt', '4'),
        owm_min: _n('owm_min', 1),
        weather_show_rain: _n('weather_show_rain', 1),
        weather_show_description: _n('weather_show_description', 1),
        weather_show_wind: _n('weather_show_wind', 0),
        weather_show_gust: _n('weather_show_gust', 0),
        weather_icons: _s('weather_icons', 'line'),
        use_fahrenheit: _n('use_fahrenheit'),
        use_beaufort: _n('use_beaufort'),
        translate_windspeed: _n('translate_windspeed', 1),
      },
      clock: {
        clockType: 'basicclock',
        size: '',
        scale: '',
        showSeconds: 1,
        clockFace: '24',
        body: 'RoundBody',
        dial: 'GermanStrokeDial',
        hourhand: 'PointedHourHand',
        minutehand: 'PointedMinuteHand',
        secondhand: 'HoleShapedSecondHand',
        boss: 'RedBoss',
        minutehandbehavior: 'BouncingMinuteHand',
        secondhandbehavior: 'OverhastySecondHand',
      },
      garbage: {
        garbage_company: _s('garbage_company', 'afvalinfo'),
        garbage_icalurl: _s('garbage_icalurl'),
        google_api_key: _s('google_api_key'),
        garbage_calendar_id: _s('garbage_calendar_id'),
        garbage_zipcode: _s('garbage_zipcode'),
        garbage_street: _s('garbage_street'),
        garbage_housenumber: _s('garbage_housenumber'),
        garbage_housenumberadd: _s('garbage_housenumberadd'),
        garbage_maxitems: _s('garbage_maxitems', '4'),
        garbage_maxdays: _s('garbage_maxdays', '32'),
        garbage_width: _s('garbage_width'),
        garbage_hideicon: _n('garbage_hideicon'),
        garbage_icon_use_colors: _n('garbage_icon_use_colors', 1),
        garbage_use_colors: _n('garbage_use_colors', 1),
        garbage_row1_fontsize: _s('garbage_row1_fontsize'),
        garbage_row1_color: _s('garbage_row1_color'),
        garbage_row2_fontsize: _s('garbage_row2_fontsize'),
        garbage_row2_color: _s('garbage_row2_color'),
        garbage_use_names: _n('garbage_use_names', 1),
        garbage_use_cors_prefix: _n('garbage_use_cors_prefix', 1),
        garbage_layout: _s('garbage_layout', '1'),
        garbage_switchtime: _s('garbage_switchtime', '16:00'),
        garbage_daysahead: _s('garbage_daysahead', '1'),
        garbage_pickuptime: _s('garbage_pickuptime', '12:00'),
        garbage_scene: _n('garbage_background', 1) ? 'truck' : 'none',
        garbage_bgspeed: _s('garbage_bgspeed', '100'),
        garbage_scene_transparency: '0',
        garbage_truck_transparency: '0',
      },
      sonarr: {
        sonarr_url: _s('sonarr_url'),
        sonarr_apikey: _s('sonarr_apikey'),
        sonarr_maxitems: _s('sonarr_maxitems'),
      },
      postnl: {
        postnl_username: _s('postnl_username'),
        postnl_password: _s('postnl_password'),
        dhl_username: _s('dhl_username'),
        dhl_password: _s('dhl_password'),
        dpd_username: _s('dpd_username'),
        dpd_password: _s('dpd_password'),
        postnl_days: _s('postnl_days', '2'),
        postnl_pollminutes: _s('postnl_pollminutes', '60'),
        postnl_fontsize: _s('postnl_fontsize', '14'),
        postnl_showdelivered: _n('postnl_showdelivered', 1),
        postnl_iconstyle: _s('postnl_iconstyle', 'fa'),
        postnl_valign: _s('postnl_valign', 'top'),
        postnl_scene: _s('postnl_scene', 'none'),
        postnl_scene_transparency: _s('postnl_scene_transparency', '0'),
        postnl_van_transparency: _s('postnl_van_transparency', '0'),
        postnl_date_color: _s('postnl_date_color'),
        postnl_time_color: _s('postnl_time_color'),
        postnl_text_color: _s('postnl_text_color'),
        postnl_carrier_color: _s('postnl_carrier_color'),
        postnl_status_color: _s('postnl_status_color'),
      },
      hpilo: {
        hpilo_host: _s('hpilo_host'),
        hpilo_port: _s('hpilo_port', '443'),
        hpilo_username: _s('hpilo_username'),
        hpilo_password: _s('hpilo_password'),
        hpilo_pollseconds: _s('hpilo_pollseconds', '300'),
        hpilo_fontsize: _s('hpilo_fontsize', '14'),
        hpilo_rows: _s(
          'hpilo_rows',
          'power,health,uptime,fanspeed,cputemp,inlettemp'
        ),
        hpilo_icons: _s('hpilo_icons', '{}'),
      },
      spotify: {
        spot_clientid: _s('spot_clientid'),
      },
      calendar: {
        sources: [_defaultCalendarSource(0)],
        calendarformat: _s('calendarformat', 'dd DD-MM HH:mm'),
        calendarlanguage: _s('calendarlanguage', 'en_US'),
        calendar_maxitems: _s('calendar_maxitems', '15'),
      },
      publictransport: {
        provider: 'treinen',
        station: 'UT',
      },
      secpanel: {
        security_button_icons: _n('security_button_icons'),
      },
      alarmmeldingen: {
        rss: 'https://www.alarmeringen.nl/feeds/all.rss',
        filter: '',
        fontsize: '',
      },
      camera: {
        cameras: _defaultCameraConfigs(),
      },
      trafficinfo: {
        trafficJams: 1,
        roadWorks: 1,
        results: 5,
        maxDistance: 40,
        filter: 'distance',
        road: '',
        showemptyroads: 0,
        fontsize: '',
      },
      map: {
        gm_api: _s('gm_api'),
        gm_zoomlevel: _s('gm_zoomlevel'),
        gm_latitude: _s('gm_latitude'),
        gm_longitude: _s('gm_longitude'),
      },
      longfonds: {
        waqi_city: _s('waqi_city'),
        waqi_layout: _s('waqi_layout', 'large'),
      },
      moon: {
        idx_moonpicture: _s('idx_moonpicture'),
      },
      news: {
        default_news_url: _s(
          'default_news_url',
          'https://www.nu.nl/rss/Algemeen'
        ),
        news_scroll_after: _s('news_scroll_after', '7'),
      },
      // iframe widget block properties (block-specific, not global config settings)
      // scaletofit/aspectratio default to empty: an iframe with neither set simply
      // fills the tile's actual width/height (see DT_frame.run in frame.js), so a
      // newly added iframe widget "just works" without users needing to guess the
      // embedded page's design width. Existing saved blocks that already have
      // these properties keep their explicit values (see the hydration below).
      iframe: {
        frameurl: '',
        height: '',
        scrollbars: 1,
        scaletofit: '',
        aspectratio: '',
        forcerefresh: 0,
        refresh: '300',
      },
      // xmltvguide widget settings (saved in global config, but block overrides remain supported)
      xmltvguide: {
        xmltvurl: _s('xmltv_url'),
        channels: _s('xmltv_channels'),
        maxitems: _s('xmltv_maxitems', '10'),
        layout: _s('xmltv_layout', '0'),
        separator: _s('xmltv_separator', '-'),
        refresh: _s('xmltv_refresh', '3600'),
      },
      // radio widget: stations are block-specific (blocks['streamplayer'].tracks),
      // not global settings; a legacy _STREAMPLAYER_TRACKS global is only used
      // as the initial preview when no block-level tracks exist yet.
      radio: {
        tracks: _defaultRadioTracks(),
      },
      // Domoticz log widget block properties. height/aspectratio stay empty by
      // default so Dashticz keeps its own automatic sizing (see dashticz.js
      // renderBlock: aspectratio wins over a fixed height when both are set).
      log: {
        height: '',
        aspectratio: '',
        scrolltimeout: '60',
        ascending: 1,
        maxitems: '',
      },
      // OWM widget block properties. apikey/city/country stay empty by default
      // so DT_owmwidget falls back to the global config['owm_api']/owm_city/
      // owm_country settings instead of a block-level override.
      owm: {
        apikey: '',
        layout: '11',
        city: '',
        country: '',
      },
      // Timegraph widget block properties.
      timegraph: {
        idx: '',
        height: '',
        duration: '300',
        xTicks: '10',
        yTicks: '5',
        xLabels: 1,
        animation: '0',
        lineTension: '0.1',
        pointRadius: '1',
        values: [_defaultTimegraphValueRow()],
      },
    };

    if (gridMode) {
      _readGridConfiguredWidgets();
      _cameraWidgetConfig();
      _radioWidgetConfig();
      _captureLayoutEditorBaseline();
      return;
    }
    if (typeof columns === 'undefined') return;

    _readManagedLayoutOrder();

    _orderedColumnKeys().forEach(function (columnKey) {
      var column = columns[columnKey];
      if (!column || !Array.isArray(column.blocks)) return;

      column.blocks.forEach(function (reference) {
        if (typeof reference !== 'string') return;
        var definition =
          typeof blocks !== 'undefined' && blocks[reference]
            ? blocks[reference]
            : {};
        var item = _catalogItemForDefinition(reference, definition);
        // Only the first block of a kind is managed here. Repeatable blocks
        // (a second iframe, camera, ...) map to the same catalog item; they
        // stay untouched so the layout never gets two blocks with one ref.
        if (!item || selectedWidgets[item.id]) return;

        selectedWidgets[item.id] = true;
        // Keep an existing custom reference, while new widgets use the stable
        // catalog reference before the blocks/layout save chain starts.
        widgetBlockRefs[item.id] = reference;
        widgetDimensions[item.id] = {
          width: parseInt(definition.width, 10) || null,
          height: parseInt(definition.height, 10) || null,
        };
        _hydrateWidgetBlockOptions(item, definition);
        if (item.id === 'weather') {
          if (typeof definition.showRain !== 'undefined') {
            widgetConfigs.weather.weather_show_rain = Number(
              definition.showRain
            )
              ? 1
              : 0;
          }
          if (typeof definition.showDescription !== 'undefined') {
            widgetConfigs.weather.weather_show_description = Number(
              definition.showDescription
            )
              ? 1
              : 0;
          }
          if (typeof definition.showWind !== 'undefined') {
            widgetConfigs.weather.weather_show_wind = Number(
              definition.showWind
            )
              ? 1
              : 0;
          }
          if (typeof definition.showGust !== 'undefined') {
            widgetConfigs.weather.weather_show_gust = Number(
              definition.showGust
            )
              ? 1
              : 0;
          }
          if (typeof definition.icons === 'string') {
            widgetConfigs.weather.weather_icons = definition.icons;
          }
        }
        if (item.id === 'calendar') {
          widgetConfigs.calendar.sources = _normaliseCalendarSources(
            definition.icalurl,
            definition.calendars
          );
        }
        if (
          item.id === 'calendar' &&
          typeof definition.maxitems !== 'undefined'
        ) {
          widgetConfigs.calendar.calendar_maxitems = String(
            definition.maxitems
          );
        }
        if (item.id === 'garbage') _hydrateGarbageTile(definition);
        if (
          item.id === 'clock' &&
          /^(basicclock|stationclock|flipclock|haymanclock|glassclock|miniclock)$/.test(
            definition.type
          )
        ) {
          widgetConfigs.clock.clockType = definition.type;
          if (
            typeof definition.scale !== 'undefined' &&
            definition.scale !== null &&
            definition.scale !== ''
          ) {
            widgetConfigs.clock.scale = definition.scale;
          }
          if (typeof definition.showSeconds !== 'undefined') {
            widgetConfigs.clock.showSeconds = Number(definition.showSeconds)
              ? 1
              : 0;
          }
          if (
            typeof definition.clockFace !== 'undefined' &&
            definition.clockFace !== null
          ) {
            widgetConfigs.clock.clockFace = String(definition.clockFace);
          }
          var stationMaps = {
            body: [
              'NoBody',
              'SmallWhiteBody',
              'RoundBody',
              'RoundGreenBody',
              'SquareBody',
              'ViennaBody',
            ],
            dial: [
              'NoDial',
              'GermanHourStrokeDial',
              'GermanStrokeDial',
              'AustriaStrokeDial',
              'SwissStrokeDial',
              'ViennaStrokeDial',
            ],
            hourhand: [
              null,
              'PointedHourHand',
              'BarHourHand',
              'SwissHourHand',
              'ViennaHourHand',
            ],
            minutehand: [
              null,
              'PointedMinuteHand',
              'BarMinuteHand',
              'SwissMinuteHand',
              'ViennaMinuteHand',
            ],
            secondhand: [
              'NoSecondHand',
              'BarSecondHand',
              'HoleShapedSecondHand',
              'NewHoleShapedSecondHand',
              'SwissSecondHand',
            ],
            boss: ['NoBoss', 'BlackBoss', 'RedBoss', 'ViennaBoss'],
            minutehandbehavior: [
              'CreepingMinuteHand',
              'BouncingMinuteHand',
              'ElasticBouncingMinuteHand',
            ],
            secondhandbehavior: [
              'CreepingSecondHand',
              'BouncingSecondHand',
              'ElasticBouncingSecondHand',
              'OverhastySecondHand',
            ],
          };
          Object.keys(stationMaps).forEach(function (prop) {
            if (
              typeof definition[prop] === 'undefined' ||
              definition[prop] === null ||
              definition[prop] === ''
            ) {
              return;
            }
            var val = definition[prop];
            if (typeof val === 'number' || /^\d+$/.test(String(val))) {
              var named = stationMaps[prop][Number(val)];
              if (named) {
                widgetConfigs.clock[prop] = named;
                return;
              }
            }
            widgetConfigs.clock[prop] = val;
          });
        }
        if (item.id === 'publictransport') {
          if (typeof definition.station === 'string') {
            widgetConfigs.publictransport.station = definition.station;
          }
          if (typeof definition.provider === 'string') {
            widgetConfigs.publictransport.provider = definition.provider;
          }
        }
        if (item.id === 'trafficinfo') {
          if (typeof definition.trafficJams !== 'undefined') {
            widgetConfigs.trafficinfo.trafficJams = definition.trafficJams
              ? 1
              : 0;
          }
          if (typeof definition.roadWorks !== 'undefined') {
            widgetConfigs.trafficinfo.roadWorks = definition.roadWorks ? 1 : 0;
          }
          if (typeof definition.results !== 'undefined') {
            widgetConfigs.trafficinfo.results = definition.results;
          }
          if (typeof definition.maxDistance !== 'undefined') {
            widgetConfigs.trafficinfo.maxDistance = definition.maxDistance;
          }
          if (definition.fontsize) {
            widgetConfigs.trafficinfo.fontsize = String(definition.fontsize);
          }
          if (typeof definition.latitude !== 'undefined') {
            widgetConfigs.trafficinfo.latitude = definition.latitude;
          }
          if (typeof definition.longitude !== 'undefined') {
            widgetConfigs.trafficinfo.longitude = definition.longitude;
          }
          _hydrateTrafficRoadFilter(definition);
        }
        if (item.id === 'camera') {
          if (Array.isArray(definition.cameras) && definition.cameras.length) {
            widgetConfigs.camera.cameras = definition.cameras.map(
              function (camera, index) {
                return {
                  title:
                    camera && typeof camera.title === 'string'
                      ? camera.title
                      : 'Camera ' + (index + 1),
                  imageUrl:
                    camera && typeof camera.imageUrl === 'string'
                      ? camera.imageUrl
                      : '',
                  videoUrl:
                    camera && typeof camera.videoUrl === 'string'
                      ? camera.videoUrl
                      : '',
                };
              }
            );
          } else if (typeof definition.imageUrl === 'string') {
            widgetConfigs.camera.cameras = [
              {
                title:
                  typeof definition.title === 'string'
                    ? definition.title
                    : 'Camera',
                imageUrl: definition.imageUrl,
                videoUrl:
                  typeof definition.videoUrl === 'string'
                    ? definition.videoUrl
                    : '',
              },
            ];
          }
        }
        if (item.id === 'alarmmeldingen') {
          if (typeof definition.rss === 'string') {
            widgetConfigs.alarmmeldingen.rss = definition.rss;
          }
          if (typeof definition.filter === 'string') {
            widgetConfigs.alarmmeldingen.filter = definition.filter;
          }
          if (definition.fontsize) {
            widgetConfigs.alarmmeldingen.fontsize = String(definition.fontsize);
          }
        }
        // Hydrate iframe widget settings from an existing block definition (managed layout)
        if (item.id === 'iframe') {
          if (typeof definition.frameurl === 'string') {
            widgetConfigs.iframe.frameurl = definition.frameurl;
          }
          widgetConfigs.iframe.height =
            typeof definition.height !== 'undefined'
              ? String(definition.height)
              : '';
          if (typeof definition.scrollbars !== 'undefined') {
            widgetConfigs.iframe.scrollbars =
              definition.scrollbars === false ? 0 : 1;
          }
          widgetConfigs.iframe.scaletofit =
            typeof definition.scaletofit !== 'undefined'
              ? String(definition.scaletofit)
              : '';
          widgetConfigs.iframe.aspectratio =
            typeof definition.aspectratio !== 'undefined'
              ? String(definition.aspectratio)
              : '';
          if (typeof definition.forcerefresh !== 'undefined') {
            widgetConfigs.iframe.forcerefresh = definition.forcerefresh ? 1 : 0;
          }
          if (typeof definition.refresh !== 'undefined') {
            widgetConfigs.iframe.refresh = String(definition.refresh);
          }
        }
        // Hydrate xmltvguide widget settings from an existing block definition (managed layout)
        if (item.id === 'xmltvguide') {
          if (typeof definition.xmltvurl === 'string') {
            widgetConfigs.xmltvguide.xmltvurl = definition.xmltvurl;
          }
          if (Array.isArray(definition.channels)) {
            widgetConfigs.xmltvguide.channels = definition.channels.join(', ');
          } else if (typeof definition.channels === 'string') {
            widgetConfigs.xmltvguide.channels = definition.channels;
          }
          if (typeof definition.maxitems !== 'undefined') {
            widgetConfigs.xmltvguide.maxitems = String(definition.maxitems);
          }
          if (typeof definition.layout !== 'undefined') {
            widgetConfigs.xmltvguide.layout = String(definition.layout);
          }
          if (typeof definition.separator === 'string') {
            widgetConfigs.xmltvguide.separator = definition.separator;
          }
          if (typeof definition.refresh !== 'undefined') {
            widgetConfigs.xmltvguide.refresh = String(definition.refresh);
          }
        }
        // Hydrate radio (Streamplayer) stations from an existing block definition.
        // Backward compatible: a block without its own `tracks` (relying on the
        // legacy _STREAMPLAYER_TRACKS global) still shows that global as a preview.
        if (item.id === 'radio' && Array.isArray(definition.tracks)) {
          widgetConfigs.radio.tracks = definition.tracks.map(function (track) {
            return {
              name: (track && track.name) || '',
              file: (track && track.file) || '',
              logo: (track && track.logo) || '',
            };
          });
        }
        // Hydrate Domoticz log settings from an existing block definition
        if (item.id === 'log') {
          _hydrateLogWidgetConfig(definition);
        }
        // Hydrate OWM widget settings from an existing block definition
        if (item.id === 'owm') {
          _hydrateOwmWidgetConfig(definition);
        }
        // Hydrate Timegraph widget settings from an existing block definition
        if (item.id === 'timegraph') {
          _hydrateTimegraphWidgetConfig(definition);
        }
      });
    });

    _cameraWidgetConfig();
    _radioWidgetConfig();
    _captureLayoutEditorBaseline();
  }

  /* Snapshot of which widget ids are already on-screen, taken only while
     the Layout Editor was already open underneath this popup. Used by
     _save() to graft newly checked widgets into that still-open editor
     instead of persisting immediately (see _graftIntoLayoutEditor). */
  function _captureLayoutEditorBaseline() {
    layoutEditorBaseline =
      typeof DashticzLayoutEditor !== 'undefined' &&
      DashticzLayoutEditor.isActive &&
      DashticzLayoutEditor.isActive()
        ? Object.keys(selectedWidgets).filter(function (id) {
            return selectedWidgets[id];
          })
        : null;
  }

  function _activeScreenTarget() {
    if (
      typeof DashticzScreenSwitcher !== 'undefined' &&
      DashticzScreenSwitcher.getActiveScreenNumber
    ) {
      return DashticzScreenSwitcher.getActiveScreenNumber();
    }
    if (typeof standbyActive !== 'undefined' && standbyActive) {
      return 'standby';
    }
    if ($('.screenstandby:visible').length) return 'standby';
    var $active = $(
      '.dt-container .screen.swiper-slide-active[data-screenindex]'
    );
    if (!$active.length) {
      $active = $('.dt-container .screen[data-screenindex]:visible').first();
    }
    var fromDom = parseInt($active.attr('data-screenindex'), 10);
    return fromDom > 0 ? fromDom : 1;
  }

  function _activeScreenPayload() {
    var target = _activeScreenTarget();
    return target === 'standby' ? 'standby' : parseInt(target, 10) || 1;
  }

  function _activeScreenDom() {
    if (_activeScreenTarget() === 'standby') {
      var $standby = $('.screenstandby:visible');
      if ($standby.length) return $standby;
      return $('.screenstandby').first();
    }
    var num = _activeScreenPayload();
    var $byIndex = $('.dt-container .screen[data-screenindex="' + num + '"]');
    if ($byIndex.length) return $byIndex.first();
    var $active = $('.dt-container .screen.swiper-slide-active');
    if ($active.length) return $active;
    return $('.dt-container .screen:visible').first();
  }

  function _orderedColumnKeys() {
    var result = [];
    var $activeScreen = _activeScreenDom();
    $activeScreen.find('[data-colindex]').each(function () {
      var columnKey = String($(this).attr('data-colindex'));
      if (result.indexOf(columnKey) < 0) result.push(columnKey);
    });

    if (_activeScreenTarget() === 'standby') {
      if (typeof columns_standby !== 'undefined' && columns_standby) {
        Object.keys(columns_standby).forEach(function (columnKey) {
          if (result.indexOf(String(columnKey)) < 0) {
            result.push(String(columnKey));
          }
        });
      }
      return result;
    }

    // Do not fall back to other screens' columns — empty screen stays empty.
    return result;
  }

  function _catalogItemByBlockKey(blockKey) {
    for (var i = 0; i < catalog.length; i++) {
      if (catalog[i].blockKey === blockKey) return catalog[i];
    }
    return null;
  }

  function _catalogItemForDefinition(reference, definition) {
    var byKey = _catalogItemByBlockKey(reference);
    if (byKey) return byKey;
    // Blocks identified by a frameurl property (no type needed) map to iframe
    if (definition && typeof definition.frameurl === 'string') {
      return (
        catalog.find(function (item) {
          return item.id === 'iframe';
        }) || null
      );
    }
    // Blocks identified by an xmltvurl property map to xmltvguide
    if (definition && typeof definition.xmltvurl === 'string') {
      return (
        catalog.find(function (item) {
          return item.id === 'xmltvguide';
        }) || null
      );
    }
    if (
      definition &&
      (typeof definition.station === 'string' ||
        typeof definition.tpc === 'string')
    ) {
      return (
        catalog.find(function (item) {
          return item.id === 'publictransport';
        }) || null
      );
    }
    if (definition && typeof definition.rss === 'string') {
      return (
        catalog.find(function (item) {
          return item.id === 'alarmmeldingen';
        }) || null
      );
    }
    if (
      definition &&
      (Array.isArray(definition.cameras) ||
        typeof definition.imageUrl === 'string')
    ) {
      return (
        catalog.find(function (item) {
          return item.id === 'camera';
        }) || null
      );
    }
    var type = String((definition && definition.type) || '').toLowerCase();
    var typeMap = {
      weather: 'weather',
      wunderground: 'weather',
      garbage: 'garbage',
      postnl: 'postnl',
      hpilo: 'hpilo',
      spotify: 'spotify',
      sonarr: 'sonarr',
      calendar: 'calendar',
      secpanel: 'secpanel',
      publictransport: 'publictransport',
      trafficinfo: 'trafficinfo',
      alarmmeldingen: 'alarmmeldingen',
      camera: 'camera',
      map: 'map',
      longfonds: 'longfonds',
      waqi: 'longfonds',
      moon: 'moon',
      news: 'news',
      basicclock: 'clock',
      stationclock: 'clock',
      flipclock: 'clock',
      haymanclock: 'clock',
      glassclock: 'clock',
      miniclock: 'clock',
      // blocks with frameurl are treated as iframe widgets
      frame: 'iframe',
      xmltvguide: 'xmltvguide',
      log: 'log',
      sunrise: 'sunrise',
      owmwidget: 'owm',
      timegraph: 'timegraph',
    };
    var id = typeMap[type];
    if (!id) return null;
    return catalog.find(function (item) {
      return item.id === id;
    });
  }

  // A layout item belongs to a managed widget only when it is the block this
  // editor tracks for that kind; any other block of the same kind is passed
  // through unchanged.
  function _isManagedLayoutItem(item) {
    if (!item.widgetId) return false;
    var tracked = widgetBlockRefs[item.widgetId];
    return !tracked || tracked === item.ref;
  }

  function _readGridConfig() {
    var $grid = _activeScreenDom().children('.dt-grid-layout').first();
    function number(property, fallback) {
      var value = parseFloat(
        $grid[0] ? getComputedStyle($grid[0]).getPropertyValue(property) : ''
      );
      return isFinite(value) ? value : fallback;
    }
    return {
      gridColumns: number('--dt-grid-columns', 24),
      rowHeight: number('--dt-grid-row-height', 20),
      gap: number('--dt-grid-gap', 0),
      mobileLayout: $grid.hasClass('dt-grid-mobile-stack') ? 'stack' : 'stack',
    };
  }

  function _defaultGridColumns() {
    return typeof settings !== 'undefined' && settings.gridColumns > 0
      ? Number(settings.gridColumns)
      : 24;
  }

  function _defaultRowHeight() {
    return typeof settings !== 'undefined' && settings.rowHeight > 0
      ? Number(settings.rowHeight)
      : 20;
  }

  function _readGridConfiguredWidgets() {
    _activeScreenDom()
      .children('.dt-grid-layout')
      .children('.dt-grid-item')
      .each(function (index) {
        var reference = String($(this).attr('data-grid-block') || '');
        var definition =
          typeof blocks !== 'undefined' && blocks[reference]
            ? blocks[reference]
            : {};
        var item = _catalogItemForDefinition(reference, definition);
        // See the column-mode reader: a repeated kind stays an unmanaged block.
        if (item && selectedWidgets[item.id]) item = null;
        var grid = {
          x: _gridValue(this, '--dt-grid-x', 1),
          y: _gridValue(this, '--dt-grid-y', index + 1),
          w: _gridValue(this, '--dt-grid-w', 1),
          h: _gridValue(this, '--dt-grid-h', 1),
        };
        layoutOrder.push({
          ref: reference,
          widgetId: item ? item.id : null,
          width: parseInt(definition.width, 10) || 3,
          height: parseInt(definition.height, 10) || null,
          grid: grid,
        });
        gridPositions[reference] = grid;
        if (!item) return;
        selectedWidgets[item.id] = true;
        widgetBlockRefs[item.id] = reference;
        widgetDimensions[item.id] = {
          width: parseInt(definition.width, 10) || item.width,
          // Never read a saved height back in here: _buildWidgetPayloadEntry
          // resends this on every save (including a save that only touches a
          // different widget's config), so a height read back from a widget
          // with no way to edit it here (e.g. camera) - or read once and then
          // left stale after the user clears its own height field (iframe/
          // log/timegraph, see their entry.*Height handling further down) -
          // got silently reinstated forever with no way to remove it (#100
          // follow-up). Grid mode only keeps a height a widget's own field
          // explicitly (re)sets on this save.
          height: null,
        };
        _hydrateGridWidget(item, definition);
        _hydrateWidgetBlockOptions(item, definition);
      });
  }

  function _gridValue(element, property, fallback) {
    var value = parseInt(element.style.getPropertyValue(property), 10);
    return value > 0 ? value : fallback;
  }

  function _hydrateGridWidget(item, definition) {
    if (item.id === 'weather') {
      // Weather Underground blocks are shown with OpenWeather.
      widgetConfigs.weather.provider = 'openweather';
      [
        ['showRain', 'weather_show_rain'],
        ['showDescription', 'weather_show_description'],
        ['showWind', 'weather_show_wind'],
        ['showGust', 'weather_show_gust'],
      ].forEach(function (mapping) {
        if (typeof definition[mapping[0]] !== 'undefined') {
          widgetConfigs.weather[mapping[1]] = Number(definition[mapping[0]])
            ? 1
            : 0;
        }
      });
      if (typeof definition.icons === 'string') {
        widgetConfigs.weather.weather_icons = definition.icons;
      }
    } else if (item.id === 'calendar') {
      widgetConfigs.calendar.sources = _normaliseCalendarSources(
        definition.icalurl,
        definition.calendars
      );
      if (typeof definition.maxitems !== 'undefined') {
        widgetConfigs.calendar.calendar_maxitems = String(definition.maxitems);
      }
    } else if (item.id === 'garbage') {
      _hydrateGarbageTile(definition);
    } else if (item.id === 'clock') {
      widgetConfigs.clock.clockType = definition.type || 'basicclock';
      [
        'scale',
        'showSeconds',
        'clockFace',
        'body',
        'dial',
        'hourhand',
        'minutehand',
        'secondhand',
        'boss',
        'minutehandbehavior',
        'secondhandbehavior',
      ].forEach(function (property) {
        if (typeof definition[property] !== 'undefined') {
          widgetConfigs.clock[property] = definition[property];
        }
      });
    } else if (item.id === 'publictransport') {
      widgetConfigs.publictransport.station = definition.station || 'UT';
      widgetConfigs.publictransport.provider = definition.provider || 'treinen';
    } else if (item.id === 'trafficinfo') {
      [
        ['trafficJams', 1],
        ['roadWorks', 1],
      ].forEach(function (mapping) {
        var prop = mapping[0];
        widgetConfigs.trafficinfo[prop] =
          typeof definition[prop] === 'undefined'
            ? mapping[1]
            : Number(definition[prop])
              ? 1
              : 0;
      });
      widgetConfigs.trafficinfo.results =
        typeof definition.results === 'undefined' ? 5 : definition.results;
      widgetConfigs.trafficinfo.maxDistance =
        typeof definition.maxDistance === 'undefined'
          ? 40
          : definition.maxDistance;
      if (typeof definition.latitude !== 'undefined') {
        widgetConfigs.trafficinfo.latitude = definition.latitude;
      }
      if (typeof definition.longitude !== 'undefined') {
        widgetConfigs.trafficinfo.longitude = definition.longitude;
      }
      widgetConfigs.trafficinfo.fontsize = definition.fontsize
        ? String(definition.fontsize)
        : '';
      _hydrateTrafficRoadFilter(definition);
    } else if (item.id === 'camera') {
      if (Array.isArray(definition.cameras) && definition.cameras.length) {
        widgetConfigs.camera.cameras = definition.cameras;
      } else if (definition.imageUrl) {
        widgetConfigs.camera.cameras = [
          {
            title: definition.title || 'Camera',
            imageUrl: definition.imageUrl,
            videoUrl: definition.videoUrl || '',
          },
        ];
      }
    } else if (item.id === 'alarmmeldingen') {
      widgetConfigs.alarmmeldingen.rss =
        definition.rss || widgetConfigs.alarmmeldingen.rss;
      widgetConfigs.alarmmeldingen.filter = definition.filter || '';
      widgetConfigs.alarmmeldingen.fontsize = definition.fontsize
        ? String(definition.fontsize)
        : '';
    } else if (item.id === 'iframe') {
      // Hydrate iframe widget settings from an existing block definition
      if (typeof definition.frameurl === 'string') {
        widgetConfigs.iframe.frameurl = definition.frameurl;
      }
      widgetConfigs.iframe.height =
        typeof definition.height !== 'undefined'
          ? String(definition.height)
          : '';
      if (typeof definition.scrollbars !== 'undefined') {
        widgetConfigs.iframe.scrollbars =
          definition.scrollbars === false ? 0 : 1;
      }
      widgetConfigs.iframe.scaletofit =
        typeof definition.scaletofit !== 'undefined'
          ? String(definition.scaletofit)
          : '';
      widgetConfigs.iframe.aspectratio =
        typeof definition.aspectratio !== 'undefined'
          ? String(definition.aspectratio)
          : '';
      if (typeof definition.forcerefresh !== 'undefined') {
        widgetConfigs.iframe.forcerefresh = definition.forcerefresh ? 1 : 0;
      }
      if (typeof definition.refresh !== 'undefined') {
        widgetConfigs.iframe.refresh = String(definition.refresh);
      }
    } else if (item.id === 'xmltvguide') {
      // Hydrate xmltvguide widget settings from an existing block definition
      if (typeof definition.xmltvurl === 'string') {
        widgetConfigs.xmltvguide.xmltvurl = definition.xmltvurl;
      }
      if (Array.isArray(definition.channels)) {
        widgetConfigs.xmltvguide.channels = definition.channels.join(', ');
      } else if (typeof definition.channels === 'string') {
        widgetConfigs.xmltvguide.channels = definition.channels;
      }
      if (typeof definition.maxitems !== 'undefined') {
        widgetConfigs.xmltvguide.maxitems = String(definition.maxitems);
      }
      if (typeof definition.layout !== 'undefined') {
        widgetConfigs.xmltvguide.layout = String(definition.layout);
      }
      if (typeof definition.separator === 'string') {
        widgetConfigs.xmltvguide.separator = definition.separator;
      }
      if (typeof definition.refresh !== 'undefined') {
        widgetConfigs.xmltvguide.refresh = String(definition.refresh);
      }
    } else if (item.id === 'radio' && Array.isArray(definition.tracks)) {
      // Backward compatible: a block without its own `tracks` (relying on the
      // legacy _STREAMPLAYER_TRACKS global) keeps showing that global as a preview.
      widgetConfigs.radio.tracks = definition.tracks.map(function (track) {
        return {
          name: (track && track.name) || '',
          file: (track && track.file) || '',
          logo: (track && track.logo) || '',
        };
      });
    } else if (item.id === 'log') {
      _hydrateLogWidgetConfig(definition);
    } else if (item.id === 'owm') {
      _hydrateOwmWidgetConfig(definition);
    } else if (item.id === 'timegraph') {
      _hydrateTimegraphWidgetConfig(definition);
    }
  }

  // Hydrate Domoticz log settings (blocks['log']) from an existing block definition.
  function _hydrateLogWidgetConfig(definition) {
    widgetConfigs.log.height =
      typeof definition.height !== 'undefined' ? String(definition.height) : '';
    widgetConfigs.log.aspectratio =
      typeof definition.aspectratio !== 'undefined'
        ? String(definition.aspectratio)
        : '';
    widgetConfigs.log.scrolltimeout =
      typeof definition.scrolltimeout !== 'undefined'
        ? String(definition.scrolltimeout)
        : '60';
    widgetConfigs.log.ascending = definition.ascending === false ? 0 : 1;
    widgetConfigs.log.maxitems =
      typeof definition.maxitems !== 'undefined'
        ? String(definition.maxitems)
        : '';
  }

  // Hydrate OWM widget settings (blocks['widget_owmwidget']) from an existing block definition.
  // apikey/city/country stay empty unless the block explicitly overrides the
  // global config['owm_api']/owm_city/owm_country settings.
  function _hydrateOwmWidgetConfig(definition) {
    widgetConfigs.owm.apikey =
      typeof definition.apikey === 'string' ? definition.apikey : '';
    widgetConfigs.owm.layout =
      typeof definition.layout !== 'undefined'
        ? String(definition.layout)
        : '11';
    widgetConfigs.owm.city =
      typeof definition.city === 'string' ? definition.city : '';
    widgetConfigs.owm.country =
      typeof definition.country === 'string' ? definition.country : '';
  }

  // Hydrate Timegraph widget settings (blocks['widget_timegraph']) from an existing block definition.
  function _hydrateTimegraphWidgetConfig(definition) {
    widgetConfigs.timegraph.idx =
      typeof definition.idx !== 'undefined' ? String(definition.idx) : '';
    widgetConfigs.timegraph.height =
      typeof definition.height !== 'undefined' ? String(definition.height) : '';
    [
      'duration',
      'xTicks',
      'yTicks',
      'animation',
      'lineTension',
      'pointRadius',
    ].forEach(function (property) {
      if (typeof definition[property] !== 'undefined') {
        widgetConfigs.timegraph[property] = String(definition[property]);
      }
    });
    widgetConfigs.timegraph.xLabels = definition.xLabels === false ? 0 : 1;
    if (Array.isArray(definition.values) && definition.values.length) {
      widgetConfigs.timegraph.values = definition.values.map(function (value) {
        if (typeof value === 'string') {
          return { idx: '', value: value, label: '' };
        }
        value = value || {};
        return {
          idx: typeof value.idx !== 'undefined' ? String(value.idx) : '',
          value: typeof value.value === 'string' ? value.value : '',
          label: typeof value.label === 'string' ? value.label : '',
        };
      });
    } else {
      widgetConfigs.timegraph.values = [_defaultTimegraphValueRow()];
    }
  }

  function _gridOverlap(left, right) {
    return (
      left.x < right.x + right.w &&
      left.x + left.w > right.x &&
      left.y < right.y + right.h &&
      left.y + left.h > right.y
    );
  }

  function _firstFreeGridPosition(occupied, width, height) {
    for (var y = 1; y < 10000; y++) {
      for (var x = 1; x <= gridConfig.gridColumns - width + 1; x++) {
        var candidate = { x: x, y: y, w: width, h: height };
        if (
          !occupied.some(function (position) {
            return _gridOverlap(candidate, position);
          })
        ) {
          return candidate;
        }
      }
    }
    return { x: 1, y: 10000, w: width, h: height };
  }

  function _readManagedLayoutOrder() {
    var seen = {};
    _orderedColumnKeys().forEach(function (columnKey) {
      var isStandby = _activeScreenTarget() === 'standby';
      var lookupKey = String(columnKey);
      if (isStandby && /^standby/.test(lookupKey)) {
        lookupKey = lookupKey.replace(/^standby/, '');
      }
      if (
        !isStandby &&
        !/^(de|we|le)_s\d+_col\d+$|^(de|we|le)_col\d+$|^col_\d+$/.test(
          String(columnKey)
        )
      ) {
        return;
      }
      var column = isStandby
        ? columns_standby && columns_standby[lookupKey]
        : columns[columnKey];
      if (!column || !Array.isArray(column.blocks)) return;

      column.blocks.forEach(function (reference) {
        if (
          typeof reference !== 'string' ||
          !/^[A-Za-z_][A-Za-z0-9_]*$/.test(reference) ||
          seen[reference]
        ) {
          return;
        }
        var definition =
          typeof blocks !== 'undefined' && blocks[reference]
            ? blocks[reference]
            : {};
        var widget = _catalogItemByBlockKey(reference);
        seen[reference] = true;
        layoutOrder.push({
          ref: reference,
          widgetId: widget ? widget.id : null,
          width: Math.max(1, Math.min(12, parseInt(definition.width, 10) || 3)),
          height: parseInt(definition.height, 10) || null,
        });
      });
    });
  }

  function _buildAndShowModal() {
    $('#widgeteditorpopup').remove();

    var html =
      '<div class="modal fade" id="widgeteditorpopup" tabindex="-1" aria-labelledby="we-title" aria-hidden="true">' +
      '<div class="modal-dialog modal-xl modal-dialog-scrollable">' +
      '<div class="modal-content">' +
      '<div class="modal-header">' +
      '<h5 class="modal-title" id="we-title"><i class="fas fa-puzzle-piece me-2" aria-hidden="true"></i>' +
      _t('title', 'Widgets') +
      '</h5>' +
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _t('close', 'Close') +
      '"></button>' +
      '</div>' +
      '<div class="modal-body">' +
      '<p class="text-muted">' +
      _t('choose', 'Choose the functions to show as tiles on screen 1.') +
      '</p>' +
      '<h6 class="we-widget-section-title">' +
      _t('widgets_single_heading', 'Widgets (once per screen)') +
      '</h6>' +
      '<div class="we-widget-grid">';

    // Repeatable widgets (managedSpecials-based, same mechanism as Group/
    // HTML Block) get their own always-clickable "click to add" card
    // below in addition to (not instead of) the normal singleton toggle
    // card - each remains a real `catalog` entry (kept for the existing
    // singleton 'widget_*' block's own config path, width/height/
    // description metadata, etc.). The normal card is only skipped when
    // hydration found no existing instance of that legacy shape
    // (selectedWidgets[item.id] false): a fresh install gets just the
    // clean repeatable card, while an existing install that already has
    // one of these placed (any key, matched by shape - see
    // _widgetIdFromDefinition()) keeps its familiar toggle/gear-icon
    // card so that instance stays editable/removable exactly as before,
    // alongside the new card for adding further independent instances.
    var repeatableWidgetIds = {
      iframe: true,
      calendar: true,
      publictransport: true,
      timegraph: true,
      xmltvguide: true,
      camera: true,
      news: true,
    };
    catalog.forEach(function (item) {
      if (repeatableWidgetIds[item.id] && !selectedWidgets[item.id]) return;
      html += _widgetCardHtml(item);
    });

    html +=
      '</div>' +
      '<h6 class="we-widget-section-title we-widget-section-title-multi">' +
      _t('widgets_multi_heading', 'Widgets (multiple per screen)') +
      '</h6>' +
      '<div class="we-widget-grid">';
    html += _iframeWidgetCardHtml();
    html += _calendarWidgetCardHtml();
    html += _publicTransportWidgetCardHtml();
    html += _timegraphWidgetCardHtml();
    html += _xmltvguideWidgetCardHtml();
    html += _cameraWidgetCardHtml();
    html += _newsWidgetCardHtml();
    html += _lmsWidgetCardHtml();
    html += _graphWidgetCardHtml();
    html += _f1WidgetCardHtml();
    html += _tvgidsWidgetCardHtml();
    html += _fullykioskWidgetCardHtml();
    html += _carstatusWidgetCardHtml();
    html += _weatherinfoWidgetCardHtml();
    html += _carWidgetCardHtml();
    html += _mowerWidgetCardHtml();
    html += _toonWidgetCardHtml();
    html += _homeconnectWidgetCardHtml();

    html +=
      '</div><div class="we-message" role="status"></div></div>' +
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _t('close', 'Close') +
      '</button>' +
      '<button type="button" class="btn btn-primary btn-save" id="we-save-btn">' +
      '<i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _t('save', 'Save') +
      '</button>' +
      '</div></div></div></div>';

    $('body').append(html);
    // Show the widget cards alphabetically (by the displayed, translated title).
    $('#widgeteditorpopup .we-widget-grid').each(function () {
      var $cards = $(this).children('.we-widget-card').get();
      $cards.sort(function (a, b) {
        return $(a)
          .find('.we-widget-title')
          .text()
          .localeCompare($(b).find('.we-widget-title').text(), undefined, {
            sensitivity: 'base',
          });
      });
      $(this).append($cards);
    });
    _attachHandlers();
    _wireBackButton('widgeteditorpopup');
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('widgeteditorpopup')
    ).show();
  }

  function _widgetHasConfig(id) {
    return (
      id === 'weather' ||
      id === 'calendar' ||
      id === 'clock' ||
      id === 'garbage' ||
      id === 'postnl' ||
      id === 'hpilo' ||
      id === 'sonarr' ||
      id === 'spotify' ||
      id === 'secpanel' ||
      id === 'publictransport' ||
      id === 'trafficinfo' ||
      id === 'alarmmeldingen' ||
      id === 'camera' ||
      id === 'map' ||
      id === 'longfonds' ||
      id === 'moon' ||
      id === 'news' ||
      id === 'iframe' ||
      id === 'xmltvguide' ||
      id === 'radio' ||
      id === 'log' ||
      id === 'sunrise' ||
      id === 'owm' ||
      id === 'timegraph'
    );
  }

  function _widgetCardHtml(item) {
    var selected = !!selectedWidgets[item.id];
    var itemTitle = _widgetTitle(item);
    var configBtn = _widgetHasConfig(item.id)
      ? '<button type="button" class="we-config-btn" data-widget-id="' +
        item.id +
        '" title="' +
        _t('settings', 'Settings') +
        '" aria-label="' +
        _t('settings_for', 'Settings for') +
        ' ' +
        itemTitle +
        '"><i class="fas fa-cog" aria-hidden="true"></i></button>'
      : '';

    return (
      '<div class="we-widget-card' +
      (selected ? ' we-selected' : '') +
      '" data-widget-id="' +
      item.id +
      '" role="button" tabindex="0" aria-pressed="' +
      (selected ? 'true' : 'false') +
      '">' +
      configBtn +
      '<div class="we-widget-icon"><i class="' +
      item.icon +
      '" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _widgetDescription(item) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      (selected ? _t('added', 'Added') : _t('click_to_add', 'Click to add')) +
      '</div></div>'
    );
  }

  /* Lyrion Music Server lives in this catalog grid (next to Spotify/Sonarr,
     the closest existing "now playing" widgets) rather than in `catalog`
     itself: every catalog entry is a singleton (selectedWidgets[id] is a
     single on/off flag, one fixed blockKey), but LMS supports multiple
     independent blocks (js/deviceeditor.js's managedSpecials, same as
     Group/HTML Block). So this card is not selectable/toggleable - clicking
     it always opens the existing multi-instance "Lyrion Music Server"
     quick-add popup (DashticzDeviceEditor.openLms()) instead of flipping a
     selectedWidgets flag, and it never shows an "Added" state. */
  function _lmsWidgetCardHtml() {
    return (
      '<div class="we-widget-card we-widget-card-lms" data-special-widget="lms" ' +
      'role="button" tabindex="0" aria-label="' +
      _t('lms_block', 'Lyrion Music Server') +
      '">' +
      '<div class="we-widget-icon"><i class="fas fa-music" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      _t('lms_block', 'Lyrion Music Server') +
      '</div><div class="we-widget-description">' +
      _t(
        'lms_description',
        'Now playing info for a Lyrion Music Server (Logitech Media Server) player.'
      ) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  function _openLmsFromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openLms();
    });
  }

  /* iFrame is a `catalog` entry (unlike LMS/Group/HTML Block above), kept
     there so an existing install's singleton 'widget_iframe' block - and
     its own config popup, reached via the Layout Editor's gear icon on
     that specific already-placed tile (openLayoutConfig('iframe') ->
     _openConfigModal('iframe'), which looks the item up in `catalog` by
     id) - keeps working completely unchanged. Only the card shown *here*,
     in the Widgets catalog grid, is replaced: instead of toggling
     selectedWidgets.iframe (which only ever wrote the one fixed
     'widget_iframe' key), clicking it always opens the repeatable iFrame
     quick-add popup (DashticzDeviceEditor.openIframe(), same
     managedSpecials mechanism as Group/HTML Block/LMS), so any number of
     independently-configured iframes can be added. Title/description are
     read from the existing catalog entry so they stay in sync with (and
     translated the same as) the legacy singleton widget's own labels. */
  function _iframeWidgetCardHtml() {
    var item = catalog.filter(function (candidate) {
      return candidate.id === 'iframe';
    })[0];
    if (!item) return '';
    var itemTitle = _widgetTitle(item);
    return (
      '<div class="we-widget-card we-widget-card-iframe" data-special-widget="iframe" ' +
      'role="button" tabindex="0" aria-label="' +
      itemTitle +
      '">' +
      '<div class="we-widget-icon"><i class="' +
      item.icon +
      '" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _widgetDescription(item) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  function _openIframeFromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openIframe();
    });
  }

  /* Calendar is a `catalog` entry, same reasoning as iFrame above: kept
     there so an existing install's singleton 'widget_calendar' block (its
     richer multi-source-with-color-picker config, reached via that
     specific placed tile's own gear icon) keeps working unchanged - only
     the card shown *here* is replaced with a repeatable one, opening the
     new Calendar quick-add popup (DashticzDeviceEditor.openCalendar())
     instead of toggling selectedWidgets.calendar. */
  function _calendarWidgetCardHtml() {
    var item = catalog.filter(function (candidate) {
      return candidate.id === 'calendar';
    })[0];
    if (!item) return '';
    var itemTitle = _widgetTitle(item);
    return (
      '<div class="we-widget-card we-widget-card-calendar" data-special-widget="calendar" ' +
      'role="button" tabindex="0" aria-label="' +
      itemTitle +
      '">' +
      '<div class="we-widget-icon"><i class="' +
      item.icon +
      '" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _widgetDescription(item) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  function _openCalendarFromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openCalendar();
    });
  }

  /* Public transport is a `catalog` entry, same reasoning as iFrame/
     Calendar above: kept there so an existing install's singleton
     'widget_publictransport' block keeps working unchanged - only the
     card shown *here* is replaced with a repeatable one, opening the new
     Public transport quick-add popup
     (DashticzDeviceEditor.openPublicTransport()) instead of toggling
     selectedWidgets.publictransport. */
  function _publicTransportWidgetCardHtml() {
    var item = catalog.filter(function (candidate) {
      return candidate.id === 'publictransport';
    })[0];
    if (!item) return '';
    var itemTitle = _widgetTitle(item);
    return (
      '<div class="we-widget-card we-widget-card-publictransport" data-special-widget="publictransport" ' +
      'role="button" tabindex="0" aria-label="' +
      itemTitle +
      '">' +
      '<div class="we-widget-icon"><i class="' +
      item.icon +
      '" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _widgetDescription(item) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  function _openPublicTransportFromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openPublicTransport();
    });
  }

  /* Timegraph is a `catalog` entry, same reasoning as iFrame/Calendar/
     Public transport above: kept there so an existing install's
     singleton 'widget_timegraph' block (its richer repeatable
     multi-value-row config) keeps working unchanged - only the card
     shown *here* is replaced with a repeatable one, opening the new
     Timegraph quick-add popup (DashticzDeviceEditor.openTimegraph())
     instead of toggling selectedWidgets.timegraph. */
  function _timegraphWidgetCardHtml() {
    var item = catalog.filter(function (candidate) {
      return candidate.id === 'timegraph';
    })[0];
    if (!item) return '';
    var itemTitle = _widgetTitle(item);
    return (
      '<div class="we-widget-card we-widget-card-timegraph" data-special-widget="timegraph" ' +
      'role="button" tabindex="0" aria-label="' +
      itemTitle +
      '">' +
      '<div class="we-widget-icon"><i class="' +
      item.icon +
      '" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _widgetDescription(item) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  function _openTimegraphFromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openTimegraph();
    });
  }

  /* TV Guide (XMLTV) is a `catalog` entry, same reasoning as iFrame/
     Calendar/Public transport/Timegraph above: kept there so an existing
     install's singleton 'widget_xmltvguide' block (whose settings can
     also fall back to global settings['xmltv_*']) keeps working
     unchanged - only the card shown *here* is replaced with a repeatable
     one, opening the new TV Guide quick-add popup
     (DashticzDeviceEditor.openXmltvguide()) instead of toggling
     selectedWidgets.xmltvguide. */
  function _xmltvguideWidgetCardHtml() {
    var item = catalog.filter(function (candidate) {
      return candidate.id === 'xmltvguide';
    })[0];
    if (!item) return '';
    var itemTitle = _widgetTitle(item);
    return (
      '<div class="we-widget-card we-widget-card-xmltvguide" data-special-widget="xmltvguide" ' +
      'role="button" tabindex="0" aria-label="' +
      itemTitle +
      '">' +
      '<div class="we-widget-icon"><i class="' +
      item.icon +
      '" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _widgetDescription(item) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  function _openXmltvguideFromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openXmltvguide();
    });
  }

  /* Camera is a `catalog` entry, same reasoning as iFrame/Calendar/Public
     transport/Timegraph/TV Guide above: kept there so an existing
     install's singleton 'widget_cameras' block (its richer multi-camera
     tray/carousel config) keeps working unchanged - only the card shown
     *here* is replaced with a repeatable one, opening the new Camera
     quick-add popup (DashticzDeviceEditor.openCamera()) instead of
     toggling selectedWidgets.camera. */
  function _cameraWidgetCardHtml() {
    var item = catalog.filter(function (candidate) {
      return candidate.id === 'camera';
    })[0];
    if (!item) return '';
    var itemTitle = _widgetTitle(item);
    return (
      '<div class="we-widget-card we-widget-card-camera" data-special-widget="camera" ' +
      'role="button" tabindex="0" aria-label="' +
      itemTitle +
      '">' +
      '<div class="we-widget-icon"><i class="' +
      item.icon +
      '" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _widgetDescription(item) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  function _openCameraFromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openCamera();
    });
  }

  /* News is a `catalog` entry, same reasoning as iFrame/Calendar/Public
     transport/Timegraph/TV Guide/Camera above: kept there so an existing
     install's singleton 'widget_news' block (its own config, which edits
     the *global* default_news_url/news_scroll_after settings) keeps
     working unchanged - only the card shown *here* is replaced with a
     repeatable one, opening the new News quick-add popup
     (DashticzDeviceEditor.openNews()) instead of toggling
     selectedWidgets.news. */
  function _newsWidgetCardHtml() {
    var item = catalog.filter(function (candidate) {
      return candidate.id === 'news';
    })[0];
    if (!item) return '';
    var itemTitle = _widgetTitle(item);
    return (
      '<div class="we-widget-card we-widget-card-news" data-special-widget="news" ' +
      'role="button" tabindex="0" aria-label="' +
      itemTitle +
      '">' +
      '<div class="we-widget-icon"><i class="' +
      item.icon +
      '" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _widgetDescription(item) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  function _openNewsFromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openNews();
    });
  }

  /* Graph (docs/blocks/graphs.rst, js/components/graph.js) has no
     pre-existing singleton widget shape to preserve - unlike iFrame/
     Calendar/Public transport/Timegraph/TV Guide/Camera/News above, it
     was never a `catalog` entry, so there is no legacy toggle card to
     keep working. It only ever exists as this repeatable card, opening
     the Graph quick-add popup (DashticzDeviceEditor.openGraph()) so any
     number of independently-configured graphs can be placed on one
     screen. */
  function _graphWidgetCardHtml() {
    var itemTitle = _t('graph_title', 'Graph');
    return (
      '<div class="we-widget-card we-widget-card-graph" data-special-widget="graph" ' +
      'role="button" tabindex="0" aria-label="' +
      itemTitle +
      '">' +
      '<div class="we-widget-icon"><i class="fas fa-chart-area" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _t(
        'graph_description',
        'Historical chart of one or more Domoticz device values, with Now/Today/Month buttons.'
      ) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  /* F1 (docs/blocks/specials/f1.rst, js/components/f1.js) is, like Graph,
     only ever a repeatable card: it opens the F1 quick-add popup
     (DashticzDeviceEditor.openF1()), where the tile itself is set to show
     the next event or all events. */
  function _f1WidgetCardHtml() {
    var itemTitle = _t('f1_title', 'F1');
    return (
      '<div class="we-widget-card we-widget-card-f1" data-special-widget="f1" ' +
      'role="button" tabindex="0" aria-label="' +
      itemTitle +
      '">' +
      '<div class="we-widget-icon"><i class="fas fa-flag-checkered" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _t(
        'f1_description',
        'Formula 1 race weekend: the next session, or all sessions (domoticz_F1 plugin).'
      ) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  function _openF1FromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openF1();
    });
  }

  /* TVgids (docs/blocks/specials/tvgids.rst, js/components/tvgids.js) is,
     like F1, only ever a repeatable card: it opens the TVgids quick-add
     popup (DashticzDeviceEditor.openTvgids()), where the channels are
     picked from their logos. */
  function _tvgidsWidgetCardHtml() {
    var itemTitle = _t('tvgids_title', 'TVgids24');
    return (
      '<div class="we-widget-card we-widget-card-tvgids" data-special-widget="tvgids" ' +
      'role="button" tabindex="0" aria-label="' +
      itemTitle +
      '">' +
      '<div class="we-widget-icon"><i class="fas fa-tv" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _t(
        'tvgids_description',
        "Today's TV programme of the chosen channels (tvgids24.nl)."
      ) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  function _openTvgidsFromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openTvgids();
    });
  }

  /* Fully Kiosk (docs/blocks/specials/fullykiosk.rst,
     js/components/fullykiosk.js) is also only a repeatable card: it opens the
     Fully Kiosk quick-add popup (DashticzDeviceEditor.openFullykiosk()). */
  function _fullykioskWidgetCardHtml() {
    var itemTitle = _t('fullykiosk_title', 'Fully Kiosk');
    return (
      '<div class="we-widget-card we-widget-card-fullykiosk" data-special-widget="fullykiosk" ' +
      'role="button" tabindex="0" aria-label="' +
      itemTitle +
      '">' +
      '<div class="we-widget-icon"><i class="fas fa-tablet-screen-button" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _t(
        'fullykiosk_description',
        'Battery of a Fully Kiosk tablet with charge control (domoticz_fullykiosk plugin).'
      ) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  function _openFullykioskFromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openFullykiosk();
    });
  }

  /* Car (docs/blocks/specials/carstatus.rst, js/components/carstatus.js) is also only a
     repeatable card: it opens the Car quick-add popup
     (DashticzDeviceEditor.openCarstatus()). */
  function _carstatusWidgetCardHtml() {
    var itemTitle = _t('carstatus_title', 'Car');
    return (
      '<div class="we-widget-card we-widget-card-carstatus" data-special-widget="carstatus" ' +
      'role="button" tabindex="0" aria-label="' +
      itemTitle +
      '">' +
      '<div class="we-widget-icon"><i class="fas fa-car" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _t(
        'carstatus_description',
        'Status of a car (BMW, MINI, ...) from Domoticz devices: battery, mileage, charging, doors and windows.'
      ) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  function _openCarstatusFromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openCarstatus();
    });
  }

  /* Weather Info (docs/blocks/specials/weatherinfo.rst,
     js/components/weatherinfo.js) is also only a repeatable card: it opens
     the Weather Info quick-add popup (DashticzDeviceEditor.openWeatherinfo()). */
  function _weatherinfoWidgetCardHtml() {
    var itemTitle = _t('weatherinfo_title', 'Weather info');
    return (
      '<div class="we-widget-card we-widget-card-weatherinfo" data-special-widget="weatherinfo" ' +
      'role="button" tabindex="0" aria-label="' +
      itemTitle +
      '">' +
      '<div class="we-widget-icon"><i class="fas fa-cloud-sun-rain" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _t(
        'weatherinfo_description',
        'Rain forecast and current weather (Buienradar and Open-Meteo, domoticz_weatherinfo plugin).'
      ) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  /* Car info (docs/blocks/specials/car.rst, js/components/car.js) is also only
     a repeatable card: one tile per car, added through the Car info quick-add
     popup (DashticzDeviceEditor.openCar()). */
  function _carWidgetCardHtml() {
    var itemTitle = _t('car_title', 'Car info');
    return (
      '<div class="we-widget-card we-widget-card-car" data-special-widget="car" ' +
      'role="button" tabindex="0" aria-label="' +
      itemTitle +
      '">' +
      '<div class="we-widget-icon"><i class="fas fa-car" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _t(
        'car_description',
        'Tyre pressures, battery and doors of one car. Add a tile per car.'
      ) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  /* Toon (docs/blocks/specials/toon.rst, js/components/toon.js): a card that
     adds a Toon tile through the Toon quick-add popup
     (DashticzDeviceEditor.openToon()). */
  function _toonWidgetCardHtml() {
    var itemTitle = _t('toon_title', 'Toon');
    return (
      '<div class="we-widget-card we-widget-card-toon" data-special-widget="toon" ' +
      'role="button" tabindex="0" aria-label="' +
      itemTitle +
      '">' +
      '<div class="we-widget-icon"><i class="fas fa-temperature-half" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _t(
        'toon_description',
        'Temperature, thermostat, boiler and scenes of your Toon.'
      ) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  function _openToonFromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openToon();
    });
  }

  /* Home Connect (docs/blocks/specials/homeconnect.rst, js/components/homeconnect.js):
     a card that adds a Home Connect tile through its quick-add popup
     (DashticzDeviceEditor.openHomeconnect()). */
  function _homeconnectWidgetCardHtml() {
    var itemTitle = _t('homeconnect_title', 'Home Connect');
    return (
      '<div class="we-widget-card we-widget-card-homeconnect" data-special-widget="homeconnect" ' +
      'role="button" tabindex="0" aria-label="' +
      itemTitle +
      '">' +
      '<div class="we-widget-icon"><i class="fas fa-home" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _t(
        'homeconnect_description',
        'Washing machine, dryer, coffee machine and other appliances of the Home Connect plugin.'
      ) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  function _openHomeconnectFromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openHomeconnect();
    });
  }

  /* Mower (docs/blocks/specials/mower.rst, js/components/mower.js): a card that
     adds a Mower tile through the Mower quick-add popup
     (DashticzDeviceEditor.openMower()). */
  function _mowerWidgetCardHtml() {
    var itemTitle = _t('mower_title', 'Mower');
    return (
      '<div class="we-widget-card we-widget-card-mower" data-special-widget="mower" ' +
      'role="button" tabindex="0" aria-label="' +
      itemTitle +
      '">' +
      '<div class="we-widget-icon"><i class="fas fa-robot" aria-hidden="true"></i></div>' +
      '<div class="we-widget-content"><div class="we-widget-title">' +
      itemTitle +
      '</div><div class="we-widget-description">' +
      _t(
        'mower_description',
        'Temperature, thermostat, boiler and scenes of your Mower.'
      ) +
      '</div></div>' +
      '<div class="we-widget-status">' +
      _t('click_to_add', 'Click to add') +
      '</div></div>'
    );
  }

  function _openMowerFromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openMower();
    });
  }

  function _openCarFromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openCar();
    });
  }

  function _openWeatherinfoFromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openWeatherinfo();
    });
  }

  function _openGraphFromWidgets() {
    _closeModalWithoutSaving();
    DT_function.loadDTScript('js/deviceeditor.js').then(function () {
      DashticzDeviceEditor.openGraph();
    });
  }

  function _cfgField(key, label, type, value, opts, help) {
    var id = 'we-cfg-' + key.replace(/_/g, '-');
    // we-cfg-field: one uniform field spacing in every Widget Config (see
    // css/creative.css); mb-3 stays for code that looks fields up by it.
    var html =
      '<div class="mb-3 we-cfg-field' +
      (type === 'checkbox' ? ' we-cfg-switch' : '') +
      '">';
    html +=
      '<label class="form-label we-field-label" for="' +
      _esc(id) +
      '">' +
      label +
      '</label>';
    if (type === 'text') {
      html +=
        '<input type="text" class="form-control form-control-sm we-widget-field" id="' +
        _esc(id) +
        '" data-cfg-key="' +
        _esc(key) +
        '" value="' +
        _esc(String(value !== null && value !== undefined ? value : '')) +
        '">';
    } else if (type === 'password') {
      html +=
        '<input type="password" class="form-control form-control-sm we-widget-field" id="' +
        _esc(id) +
        '" data-cfg-key="' +
        _esc(key) +
        '" autocomplete="new-password" value="' +
        _esc(String(value !== null && value !== undefined ? value : '')) +
        '">';
    } else if (type === 'checkbox') {
      html +=
        '<div class="form-check form-switch">' +
        '<input class="form-check-input we-widget-field" type="checkbox" id="' +
        _esc(id) +
        '" data-cfg-key="' +
        _esc(key) +
        '" value="1"' +
        (Number(value) === 1 ? ' checked' : '') +
        '>' +
        '</div>';
    } else if (type === 'select') {
      html +=
        '<select class="form-select form-select-sm we-widget-field" id="' +
        _esc(id) +
        '" data-cfg-key="' +
        _esc(key) +
        '">';
      for (var optVal in opts) {
        html +=
          '<option value="' +
          _esc(optVal) +
          '"' +
          (String(value) === String(optVal) ? ' selected' : '') +
          '>' +
          _esc(opts[optVal]) +
          '</option>';
      }
      html += '</select>';
    } else if (type === 'iconbuttons') {
      // Icon-only choice buttons (as in Device Config -> Text); opts is a list
      // of [value, tooltip, icon]. The hidden field holds the value.
      html +=
        '<input type="hidden" class="we-widget-field" id="' +
        _esc(id) +
        '" data-cfg-key="' +
        _esc(key) +
        '" value="' +
        _esc(String(value !== null && value !== undefined ? value : '')) +
        '"><div class="btn-group de-text-align-group we-iconbuttons" role="group">';
      (opts || []).forEach(function (option) {
        var active = String(value) === String(option[0]);
        html +=
          '<button type="button" class="btn btn-outline-secondary btn-sm' +
          (active ? ' active' : '') +
          '" data-we-value="' +
          _esc(option[0]) +
          '" title="' +
          _esc(option[1]) +
          '" aria-label="' +
          _esc(option[1]) +
          '" aria-pressed="' +
          active +
          '"><i class="fas ' +
          _esc(option[2]) +
          '"></i></button>';
      });
      html += '</div>';
    } else if (type === 'number') {
      // number inputs use opts for min/max/step, so the GUI cannot produce
      // out-of-range values for fields like duration, ticks or lineTension.
      // A stored value that is not a plain number (e.g. "0,9") keeps a text
      // input instead, so opening and saving the popup never drops it.
      opts = opts || {};
      var numberText =
        value !== null && value !== undefined ? String(value).trim() : '';
      var inputType =
        numberText === '' || isFinite(Number(numberText)) ? 'number' : 'text';
      html +=
        '<input type="' +
        inputType +
        '" class="form-control form-control-sm we-widget-field" id="' +
        _esc(id) +
        '" data-cfg-key="' +
        _esc(key) +
        '"' +
        (typeof opts.min !== 'undefined'
          ? ' min="' + _esc(opts.min) + '"'
          : '') +
        (typeof opts.max !== 'undefined'
          ? ' max="' + _esc(opts.max) + '"'
          : '') +
        (typeof opts.step !== 'undefined'
          ? ' step="' + _esc(opts.step) + '"'
          : '') +
        ' value="' +
        _esc(String(value !== null && value !== undefined ? value : '')) +
        '">';
    } else if (type === 'color') {
      // Same plain swatch as Automation's Tekstkleur field and the LMS
      // popup's title/artist/station color pickers (js/deviceeditor.js's
      // _lmsFieldsHtml()) - a direct <input type="color"> with data-cfg-key,
      // collected the same generic way as every other field type here.
      var colorValue =
        value && /^#[0-9a-f]{3,8}$/i.test(String(value))
          ? String(value)
          : opts && opts.default
            ? opts.default
            : '#000000';
      html +=
        '<input type="color" class="form-control form-control-color we-widget-field" id="' +
        _esc(id) +
        '" data-cfg-key="' +
        _esc(key) +
        '" value="' +
        _esc(colorValue) +
        '">';
    }
    if (help) {
      html += '<div class="form-text">' + _esc(help) + '</div>';
    }
    html += '</div>';
    return html;
  }

  // Traffic info: the Distance/Roads filter, the road list and the
  // show-empty-roads option of an existing block. A hand-written block with
  // a `road` list and no `filter` of its own is a Roads block (the 3.x
  // behaviour, see js/components/trafficinfo.js). showemptyroads may be a
  // custom text; it is kept so saving doesn't turn it back into `true`.
  function _hydrateTrafficRoadFilter(definition) {
    var cfg = widgetConfigs.trafficinfo;
    var road = Array.isArray(definition.road)
      ? definition.road.join(', ')
      : typeof definition.road === 'string' ||
          typeof definition.road === 'number'
        ? String(definition.road)
        : '';
    cfg.road = road;
    cfg.filter =
      definition.filter === 'roads' || definition.filter === 'distance'
        ? definition.filter
        : road.trim()
          ? 'roads'
          : 'distance';
    cfg.showemptyroads = definition.showemptyroads ? 1 : 0;
    cfg.showemptyroadsText =
      typeof definition.showemptyroads === 'string'
        ? definition.showemptyroads
        : '';
  }

  // Add button below a repeatable list (Calendar, Camera, Radio, Timegraph):
  // the same green, labelled button everywhere (css/creative.css
  // .dt-btn-green), like Automation's "Add automation".
  function _addButtonHtml(id, label) {
    return (
      '<button type="button" class="btn btn-sm dt-btn-green we-list-add" id="' +
      id +
      '"><i class="fas fa-plus" aria-hidden="true"></i>' +
      _esc(label) +
      '</button>'
    );
  }

  function _cfgHeading(text) {
    return '<h6 class="de-section-title">' + text + '</h6>';
  }

  function _cameraRowHtml(camera, index) {
    camera = camera || {};
    return (
      '<div class="we-camera-row border rounded p-2 mb-2" data-camera-index="' +
      index +
      '">' +
      '<div class="d-flex align-items-center justify-content-between mb-2">' +
      '<strong>' +
      _t('camera', 'Camera') +
      ' ' +
      (index + 1) +
      '</strong>' +
      '<button type="button" class="btn btn-sm btn-outline-danger we-camera-remove" aria-label="' +
      _t('camera_remove', 'Remove camera') +
      '">' +
      '<i class="fas fa-minus" aria-hidden="true"></i></button></div>' +
      '<div class="we-row-fields">' +
      '<div class="mb-3 we-cfg-field"><label class="form-label we-field-label">' +
      _t('name', 'Name') +
      '</label>' +
      '<input type="text" class="form-control form-control-sm we-camera-title" maxlength="100" value="' +
      _esc(camera.title || _t('camera', 'Camera') + ' ' + (index + 1)) +
      '"></div>' +
      '<div class="mb-3 we-cfg-field"><label class="form-label we-field-label">' +
      _t('image_url', 'Image URL') +
      '</label>' +
      '<input type="url" class="form-control form-control-sm we-camera-image" value="' +
      _esc(camera.imageUrl || '') +
      '"></div>' +
      '<div class="mb-3 we-cfg-field"><label class="form-label we-field-label">' +
      _t('video_url_optional', 'Video URL (optional, MJPEG)') +
      '</label>' +
      '<input type="url" class="form-control form-control-sm we-camera-video" value="' +
      _esc(camera.videoUrl || '') +
      '"></div></div></div>'
    );
  }

  // Radio station row: a + button on every row (per spec) adds another row,
  // mirroring the Custom Device field-row pattern used elsewhere in the editor.
  function _radioStationRowHtml(station, index) {
    station = station || {};
    return (
      '<div class="we-radio-row border rounded p-2 mb-2" data-radio-index="' +
      index +
      '">' +
      '<div class="d-flex align-items-center justify-content-between mb-2">' +
      '<strong>' +
      _t('radio_station', 'Station') +
      ' ' +
      (index + 1) +
      '</strong>' +
      '<button type="button" class="btn btn-sm btn-outline-danger we-radio-remove" title="' +
      _t('radio_remove', 'Remove station') +
      '"><i class="fas fa-minus" aria-hidden="true"></i></button>' +
      '</div>' +
      '<div class="we-row-fields">' +
      '<div class="mb-3 we-cfg-field"><label class="form-label we-field-label">' +
      _t('name', 'Name') +
      '</label>' +
      '<input type="text" class="form-control form-control-sm we-radio-name" maxlength="100" value="' +
      _esc(station.name || '') +
      '"></div>' +
      '<div class="mb-3 we-cfg-field"><label class="form-label we-field-label">' +
      _t('radio_url', 'Stream URL') +
      '</label>' +
      '<input type="url" class="form-control form-control-sm we-radio-url" value="' +
      _esc(station.file || '') +
      '"></div>' +
      '<div class="mb-3 we-cfg-field"><label class="form-label we-field-label">' +
      _t('radio_logo', 'Logo (URL or filename in img/custom/radio/)') +
      '</label>' +
      '<input type="text" class="form-control form-control-sm we-radio-logo" ' +
      'placeholder="https://... or logo.png" value="' +
      _esc(station.logo || '') +
      '"></div>' +
      '</div></div>'
    );
  }

  function _calendarPickerColor(color) {
    var named = {
      black: '#000000',
      blue: '#0000ff',
      green: '#008000',
      lightblue: '#add8e6',
      lightgreen: '#90ee90',
      orange: '#ffa500',
      purple: '#800080',
      red: '#ff0000',
      white: '#ffffff',
      yellow: '#ffff00',
    };
    var value = String(color || '').toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(value)) return value;
    if (/^#[0-9a-f]{3}$/.test(value)) {
      return (
        '#' +
        value.charAt(1) +
        value.charAt(1) +
        value.charAt(2) +
        value.charAt(2) +
        value.charAt(3) +
        value.charAt(3)
      );
    }
    return named[value] || '#0000ff';
  }

  function _calendarRowHtml(source, index) {
    source = source || _defaultCalendarSource(index);
    var color = source.color || 'blue';
    return (
      '<div class="we-calendar-row border rounded p-2 mb-2" data-calendar-index="' +
      index +
      '">' +
      '<div class="d-flex align-items-center justify-content-between mb-2">' +
      '<strong>' +
      _t('calendar_source', 'Calendar') +
      ' ' +
      (index + 1) +
      '</strong>' +
      '<button type="button" class="btn btn-sm btn-outline-danger we-calendar-remove" aria-label="' +
      _esc(_t('calendar_remove', 'Remove calendar')) +
      '">' +
      '<i class="fas fa-minus" aria-hidden="true"></i></button></div>' +
      '<div class="we-row-fields">' +
      '<div class="mb-3 we-cfg-field"><label class="form-label we-field-label">' +
      _t('calendar_name', 'Name') +
      '</label>' +
      '<input type="text" class="form-control form-control-sm we-calendar-name" maxlength="100" value="' +
      _esc(source.name || '') +
      '"></div>' +
      '<div class="mb-3 we-cfg-field"><label class="form-label we-field-label">' +
      _t('ics_url', 'ICS URL') +
      '</label>' +
      '<input type="url" class="form-control form-control-sm we-calendar-url" maxlength="2048" ' +
      'placeholder="https://…/calendar.ics" value="' +
      _esc(source.ics || '') +
      '"></div>' +
      '<div class="mb-3 we-cfg-field"><label class="form-label we-field-label">' +
      _t('calendar_color', 'Color') +
      '</label>' +
      '<input type="color" class="form-control form-control-color we-calendar-color" value="' +
      _calendarPickerColor(color) +
      '" data-calendar-color-value="' +
      _esc(color) +
      '"></div></div></div>'
    );
  }

  // Timegraph value row: combines idx/value/label into a single block, either
  // from the main device (idx left empty, falls back to the block's own idx)
  // or from another device entirely (its own idx set). No artificial row
  // limit, mirroring the Multi Device/Radio repeater pattern.
  function _timegraphValueRowHtml(row, index) {
    row = row || {};
    return (
      '<div class="we-timegraph-value-row border rounded p-2 mb-2" data-timegraph-index="' +
      index +
      '">' +
      '<div class="d-flex align-items-center justify-content-between mb-2">' +
      '<strong>' +
      _t('timegraph_value', 'Value') +
      ' ' +
      (index + 1) +
      '</strong>' +
      '<button type="button" class="btn btn-sm btn-outline-danger we-timegraph-value-remove" title="' +
      _t('timegraph_remove_value', 'Remove value') +
      '"><i class="fas fa-minus" aria-hidden="true"></i></button>' +
      '</div>' +
      '<div class="we-row-fields">' +
      '<div class="mb-3 we-cfg-field"><label class="form-label we-field-label">' +
      _t('timegraph_value_value', 'Value, e.g. Usage or NettUsage') +
      '</label>' +
      '<input type="text" class="form-control form-control-sm we-timegraph-value-value" value="' +
      _esc(row.value || '') +
      '"></div>' +
      '<div class="mb-3 we-cfg-field"><label class="form-label we-field-label">' +
      _t('timegraph_value_idx', 'IDX (optional, main device by default)') +
      '</label>' +
      '<input type="number" min="1" step="1" class="form-control form-control-sm we-timegraph-value-idx" value="' +
      _esc(row.idx || '') +
      '"></div>' +
      '<div class="mb-3 we-cfg-field"><label class="form-label we-field-label">' +
      _t('timegraph_value_label', 'Label (optional)') +
      '</label>' +
      '<input type="text" class="form-control form-control-sm we-timegraph-value-label" value="' +
      _esc(row.label || '') +
      '"></div></div></div>'
    );
  }

  function _customFieldRowHtml(row) {
    row = row || { field: '', setting: '' };
    var isSystem = row.system === true;
    var field = String(row.field || '');
    var lowerField = field.toLowerCase();
    var isIconSource = lowerField === 'icon' || lowerField === 'image';
    var rowClass = 'we-custom-field-row input-group input-group-sm mb-2';
    if (isIconSource) rowClass += ' we-icon-field-row';
    if (isSystem) rowClass += ' we-system-field-row';
    return (
      '<div class="' +
      rowClass +
      '"' +
      (row.generated === true
        ? ' data-generated-icon="true" data-initial-setting="' +
          _esc(row.setting || '') +
          '"'
        : '') +
      '>' +
      (isIconSource
        ? '<select class="form-select we-custom-field-name we-icon-source" aria-label="' +
          _esc(_t('field', 'Field')) +
          '"><option value="icon"' +
          (lowerField === 'icon' ? ' selected' : '') +
          '>' +
          _esc(_t('icon', 'Icon')) +
          '</option><option value="image"' +
          (lowerField === 'image' ? ' selected' : '') +
          '>' +
          _esc(_t('image', 'Image')) +
          '</option></select>'
        : '<input type="text" class="form-control we-custom-field-name" placeholder="' +
          _esc(_t('field', 'Field')) +
          '" value="' +
          _esc(field) +
          '"' +
          (isSystem ? ' readonly aria-readonly="true"' : '') +
          '>') +
      '<input type="text" class="form-control we-custom-field-setting" placeholder="' +
      _esc(
        lowerField === 'image' ? 'custom/icon.png' : _t('setting', 'Setting')
      ) +
      '" value="' +
      _esc(row.setting || '') +
      '">' +
      (isIconSource
        ? '<div class="dropdown-menu dt-custom-image-picker" role="dialog" aria-label="' +
          _esc(_t('custom_images', 'Custom images')) +
          '"><div class="dt-custom-image-status"></div>' +
          '<div class="dt-custom-image-grid"></div></div>'
        : '') +
      '<button type="button" class="btn btn-outline-success we-custom-field-add" title="' +
      _esc(_t('add_field', 'Add field')) +
      '"><i class="fas fa-plus" aria-hidden="true"></i></button>' +
      '<button type="button" class="btn btn-outline-danger we-custom-field-remove" title="' +
      _esc(_t('remove_field', 'Remove field')) +
      '"' +
      (isSystem ? ' disabled' : '') +
      '><i class="fas fa-minus" aria-hidden="true"></i></button>' +
      '</div>'
    );
  }

  // Every Widget Config has the same section order: Display options, the
  // widget's own Settings (see _buildConfigModalHtml()), then Custom fields
  // last - the same order as Device Config.
  function _widgetBlockOptionsFor(item) {
    var options =
      widgetBlockOptions[item.id] || _defaultWidgetBlockOptions(item);
    _ensureWidgetSystemFields(item, options);
    widgetBlockOptions[item.id] = options;
    return options;
  }

  function _widgetBlockOptionsHtml(item) {
    var options = _widgetBlockOptionsFor(item);
    var html = _cfgHeading(_t('display_options', 'Display options'));
    html +=
      '<div class="d-flex align-items-center justify-content-between flex-wrap mb-2">';
    // Icon/Title as icon buttons, same look as Device Config's own
    // .de-config-option row (#195). Most catalog widgets have no runtime use
    // for Data (hide_data) - see the "Catalog widgets do not expose
    // Data/Updated controls" comment on save below - so it's only added here
    // for widgets whose renderer actually reads it (currently just Sunrise's
    // sunrise/sunset time row, js/components/simpleblock.js).
    var blockOptionButtons = [
      ['icon', _t('icon', 'Icon'), 'fas fa-image', options.icon],
    ];
    // 112 Meldingen and Traffic information also read hide_data (hides the
    // messages) and last_update (shows the update time).
    var listWidget = item.id === 'alarmmeldingen' || item.id === 'trafficinfo';
    if (item.id === 'sunrise') {
      blockOptionButtons.push([
        'hide_data',
        _t('data', 'Data'),
        'fas fa-align-left',
        options.hide_data !== true,
      ]);
    } else if (listWidget) {
      blockOptionButtons.push([
        'hide_data',
        _t('data', 'Data'),
        'fas fa-align-left',
        options.hide_data !== true,
      ]);
    }
    if (listWidget) {
      blockOptionButtons.push([
        'last_update',
        _t('last_update', 'Update'),
        'fas fa-clock',
        typeof options.last_update === 'undefined'
          ? item.id === 'alarmmeldingen'
          : options.last_update,
      ]);
    }
    blockOptionButtons.push([
      'show_title',
      _t('show_title', 'Title'),
      'fas fa-heading',
      options.show_title,
    ]);
    html +=
      '<div class="d-flex flex-wrap gap-2 we-block-options-row" role="group" aria-label="' +
      _esc(_t('display_options', 'Display options')) +
      '">';
    blockOptionButtons.forEach(function (option) {
      html +=
        '<button type="button" class="btn btn-outline-secondary we-block-option' +
        (option[3] ? ' active' : '') +
        '" data-block-option="' +
        option[0] +
        '" aria-pressed="' +
        (option[3] ? 'true' : 'false') +
        '" title="' +
        _esc(option[1]) +
        '" style="min-width:72px;">' +
        '<i class="' +
        option[2] +
        '" aria-hidden="true"></i>' +
        '<span class="d-block small">' +
        _esc(option[1]) +
        '</span></button>';
    });
    html += '</div>';
    html += '</div>';
    return html;
  }

  function _widgetCustomFieldsHtml(item) {
    var options = _widgetBlockOptionsFor(item);
    var rows =
      options.customFields && options.customFields.length
        ? options.customFields
        : [{ field: '', setting: '' }];
    var html = _cfgHeading(_t('custom_fields', 'Custom fields'));
    html +=
      '<p class="form-text">' +
      _esc(
        _t(
          'custom_fields_help',
          'Field and Setting are written as typed block parameters in CONFIG.js.'
        )
      ) +
      '</p><div class="we-custom-fields">';
    rows.forEach(function (row) {
      html += _customFieldRowHtml(row);
    });
    html += '</div>';
    return html;
  }

  // HP iLO widget: the rows the tile shows, in order. Same add/remove picker
  // as the devices of a Cluster block; the order of the list is the order on
  // the tile. Stored as a comma-separated list in the hidden hpilo_rows field.
  var HPILO_ROWS = {
    name: 'Server name',
    model: 'Model',
    power: 'Server power',
    health: 'Server health',
    uptime: 'Server uptime',
    fanspeed: 'Server fanspeed',
    cputemp: 'CPU temperature',
    inlettemp: 'Inlet temperature',
    watts: 'Power usage',
    storage: 'Storage health',
    ssdlife: 'SSD lifetime',
    firmware: 'iLO firmware',
    network: 'Network',
    serial: 'Serial number',
    minfan: 'Minimum fan speed',
    thermalconfig: 'Thermal configuration',
    powerregulator: 'Power regulator',
  };

  // Default icon of every row (js/components/hpilo.js METRICS) and the icons
  // a row can be switched to. Stored per row in the hidden hpilo_icons field
  // as JSON, {"power": "fas fa-bolt"}: absent = the row's own default icon,
  // 'none' = no icon.
  var HPILO_DEFAULT_ICONS = {
    name: 'fas fa-server',
    model: 'fas fa-microchip',
    power: 'fas fa-power-off',
    health: 'fas fa-heart-pulse',
    uptime: 'fas fa-clock',
    fanspeed: 'fas fa-fan',
    cputemp: 'fas fa-temperature-half',
    inlettemp: 'fas fa-temperature-half',
    watts: 'fas fa-bolt',
    storage: 'fas fa-hard-drive',
    ssdlife: 'fas fa-hard-drive',
    firmware: 'fas fa-code-branch',
    network: 'fas fa-network-wired',
    serial: 'fas fa-barcode',
    minfan: 'fas fa-fan',
    thermalconfig: 'fas fa-gauge-high',
    powerregulator: 'fas fa-plug',
  };

  var HPILO_ICON_PRESETS = [
    ['fas fa-server', 'Server'],
    ['fas fa-power-off', 'Power'],
    ['fas fa-heart-pulse', 'Health'],
    ['fas fa-clock', 'Clock'],
    ['fas fa-fan', 'Fan'],
    ['fas fa-temperature-half', 'Temperature'],
    ['fas fa-thermometer-half', 'Thermometer'],
    ['fas fa-bolt', 'Energy'],
    ['fas fa-plug', 'Plug'],
    ['fas fa-gauge-high', 'Gauge'],
    ['fas fa-hard-drive', 'Storage'],
    ['fas fa-microchip', 'Chip'],
    ['fas fa-memory', 'Memory'],
    ['fas fa-network-wired', 'Network'],
    ['fas fa-wifi', 'Wifi'],
    ['fas fa-code-branch', 'Firmware'],
    ['fas fa-barcode', 'Serial'],
    ['fas fa-fire', 'Heating'],
    ['fas fa-snowflake', 'Cooling'],
    ['fas fa-droplet', 'Humidity'],
    ['fas fa-shield-halved', 'Security'],
    ['fas fa-circle-check', 'OK'],
    ['fas fa-triangle-exclamation', 'Warning'],
    ['fas fa-circle-info', 'Info'],
  ];

  // hpilo_icons value (JSON text) -> {rowKey: icon}, known rows and safe
  // class strings only.
  function _hpiloIconsMap(value) {
    var parsed = {};
    try {
      parsed = typeof value === 'object' ? value : JSON.parse(value || '{}');
    } catch (e) {
      parsed = {};
    }
    var result = {};
    Object.keys(parsed || {}).forEach(function (key) {
      var icon = String(parsed[key] || '');
      if (HPILO_ROWS[key] && /^[A-Za-z0-9 _-]{1,60}$/.test(icon)) {
        result[key] = icon;
      }
    });
    return result;
  }

  // The pull-down of one row: a button with the row's current icon and a
  // panel of icon-only choices (names as tooltip).
  function _hpiloIconPickerHtml(key, icons, lh) {
    var current = icons[key] || '';
    var shown = current === 'none' ? '' : current || HPILO_DEFAULT_ICONS[key];
    var html =
      '<span class="we-hpilo-icon-wrap" style="position:relative;flex:0 0 auto;">' +
      '<button type="button" class="btn btn-outline-secondary btn-sm we-hpilo-icon-toggle"' +
      ' aria-haspopup="true" title="' +
      _esc(lh.hpilo_row_icon || 'Icon for this row') +
      '" style="min-width:3.5em;">' +
      (shown
        ? '<i class="' + _esc(shown) + '" aria-hidden="true"></i>'
        : _esc(lh.hpilo_icon_none || 'None')) +
      ' <span aria-hidden="true">&#9662;</span></button>' +
      '<span class="we-hpilo-icon-panel d-none" style="position:absolute;top:100%;right:0;z-index:1060;width:max-content;min-width:4em;max-height:260px;overflow-x:hidden;overflow-y:auto;padding:4px;margin-top:2px;border:1px solid rgba(128,128,128,.5);border-radius:6px;background:var(--bs-body-bg,#fff);box-shadow:0 4px 12px rgba(0,0,0,.35);">';
    [
      ['', lh.hpilo_icon_default || 'Default'],
      ['none', lh.hpilo_icon_none || 'None'],
    ].forEach(function (choice) {
      html +=
        '<button type="button" class="btn btn-sm d-block w-100 text-center we-hpilo-icon-choice' +
        (current === choice[0] ? ' active' : '') +
        '" data-icon="' +
        choice[0] +
        '">' +
        _esc(choice[1]) +
        '</button>';
    });
    HPILO_ICON_PRESETS.forEach(function (p) {
      html +=
        '<button type="button" class="btn btn-sm d-block w-100 text-center we-hpilo-icon-choice' +
        (current === p[0] ? ' active' : '') +
        '" data-icon="' +
        _esc(p[0]) +
        '" title="' +
        _esc(p[1]) +
        '" aria-label="' +
        _esc(p[1]) +
        '"><i class="' +
        _esc(p[0]) +
        '" aria-hidden="true"></i></button>';
    });
    return html + '</span></span>';
  }

  function _hpiloRowLabel(key) {
    var misc = (typeof language !== 'undefined' && language.misc) || {};
    return misc['hpilo_' + key] || HPILO_ROWS[key];
  }

  function _hpiloRowKeys(value) {
    var seen = {};
    return String(value || '')
      .split(',')
      .map(function (key) {
        return String(key == null ? '' : key).trim();
      })
      .filter(function (key) {
        if (!HPILO_ROWS[key] || seen[key]) return false;
        seen[key] = true;
        return true;
      });
  }

  function _hpiloRowsInnerHtml(keys, icons) {
    icons = icons || {};
    var lng =
      typeof language !== 'undefined' && language.settings
        ? language.settings
        : {};
    var lh = lng.hpilo || {};
    var options =
      '<option value="">— ' +
      _esc(lh.hpilo_rows_select || 'Select a row') +
      ' —</option>';
    Object.keys(HPILO_ROWS).forEach(function (key) {
      if (keys.indexOf(key) === -1) {
        options +=
          '<option value="' +
          _esc(key) +
          '">' +
          _esc(_hpiloRowLabel(key)) +
          '</option>';
      }
    });
    var list = keys.length
      ? keys
          .map(function (key) {
            return (
              '<div class="de-device-item we-hpilo-item" data-key="' +
              _esc(key) +
              '" draggable="true">' +
              '<span class="de-drag-handle" title="' +
              _esc(lh.hpilo_rows_drag || 'Drag to reorder') +
              '"><i class="fas fa-grip-vertical" aria-hidden="true"></i></span>' +
              '<span class="we-hpilo-name">' +
              _esc(_hpiloRowLabel(key)) +
              '</span>' +
              '<span class="ms-auto"></span>' +
              _hpiloIconPickerHtml(key, icons, lh) +
              '<button type="button" class="btn btn-outline-danger btn-sm we-hpilo-remove"' +
              ' title="' +
              _esc(lh.hpilo_rows_remove || 'Remove') +
              '"><i class="fas fa-minus" aria-hidden="true"></i></button>' +
              '</div>'
            );
          })
          .join('')
      : '<div class="de-empty">' +
        _esc(lh.hpilo_rows_none || 'No rows added yet.') +
        '</div>';
    return { options: options, list: list };
  }

  function _hpiloRowsFieldHtml(value, iconsValue) {
    var lng =
      typeof language !== 'undefined' && language.settings
        ? language.settings
        : {};
    var lh = lng.hpilo || {};
    var keys = _hpiloRowKeys(value);
    var icons = _hpiloIconsMap(iconsValue);
    var inner = _hpiloRowsInnerHtml(keys, icons);
    return (
      '<div class="mb-3 we-cfg-field" id="we-hpilo-rows">' +
      '<label class="form-label we-field-label">' +
      _esc(lh.hpilo_rows || 'Rows') +
      '</label>' +
      '<input type="hidden" class="we-widget-field" id="we-cfg-hpilo-rows" data-cfg-key="hpilo_rows" value="' +
      _esc(keys.join(',')) +
      '">' +
      '<input type="hidden" class="we-widget-field" id="we-cfg-hpilo-icons" data-cfg-key="hpilo_icons" value="' +
      _esc(JSON.stringify(icons)) +
      '">' +
      '<div class="d-flex gap-2">' +
      '<select class="form-select form-select-sm" id="we-hpilo-select">' +
      inner.options +
      '</select>' +
      '<button type="button" class="btn btn-sm dt-btn-green" id="we-hpilo-add"><i class="fas fa-plus" aria-hidden="true"></i></button>' +
      '</div>' +
      '<div class="form-text">' +
      _esc(
        lh.hpilo_rows_help ||
          'Pick a row and click + to add it. The order below is the order on the tile.'
      ) +
      '</div>' +
      '<div id="we-hpilo-list" class="mt-2">' +
      inner.list +
      '</div></div>'
    );
  }

  function _buildConfigModalHtml(item) {
    var fields = '';
    var fontFieldHtml = '';
    var lng =
      typeof language !== 'undefined' && language.settings
        ? language.settings
        : {};
    var lw = lng.weather || {};
    var ll = lng.localize || {};
    var lg = lng.garbage || {};
    var lp = lng.postnl || {};
    var lh = lng.hpilo || {};
    var lm = lng.media || {};

    if (item.id === 'weather') {
      var cfg = widgetConfigs.weather || {};
      // Translated via lang/*.json settings.weather.icons_* (English text
      // below is only the fallback).
      var iconOpts = {
        line: lw.icons_line || 'Dynamic line icons',
        linestatic: lw.icons_linestatic || 'Static version of the line icons',
        fill: lw.icons_fill || 'Dynamic filled icons',
        static: lw.icons_static || 'Static icons',
        meteo: lw.icons_meteo || 'Alternative set of static icons',
      };
      fields += '<div class="we-weather-group">';
      fields += _cfgHeading(_t('openweather', 'OpenWeather'));
      fields += _cfgField(
        'owm_api',
        lw.owm_api || 'OpenWeather API key',
        'text',
        cfg.owm_api
      );
      fields += _cfgField(
        'owm_city',
        lw.owm_city || 'City',
        'text',
        cfg.owm_city
      );
      fields += _cfgField(
        'owm_name',
        lw.owm_name || 'Display name',
        'text',
        cfg.owm_name
      );
      fields += _cfgField(
        'owm_country',
        lw.owm_country || 'Country code',
        'text',
        cfg.owm_country
      );
      fields += _cfgField(
        'owm_lang',
        lw.owm_lang || 'Language code',
        'text',
        cfg.owm_lang,
        null,
        lw.owm_lang_help || ''
      );
      fields += _cfgField(
        'owm_cnt',
        lw.owm_cnt || 'Number of periods',
        'number',
        cfg.owm_cnt,
        { min: 1, max: 40, step: 1 },
        lw.owm_cnt_help || ''
      );
      fields += _cfgField(
        'owm_min',
        lw.owm_min || 'Show minimum temperature',
        'checkbox',
        cfg.owm_min,
        null,
        lw.owm_min_help || ''
      );
      fields += _cfgHeading(lw.display || _t('display', 'Display'));
      fields += _cfgField(
        'weather_show_rain',
        lw.show_rain || 'Show rain',
        'checkbox',
        cfg.weather_show_rain
      );
      fields += _cfgField(
        'weather_show_description',
        lw.show_description || 'Show description',
        'checkbox',
        cfg.weather_show_description
      );
      fields += _cfgField(
        'weather_show_wind',
        lw.show_wind || 'Show wind',
        'checkbox',
        cfg.weather_show_wind
      );
      fields += _cfgField(
        'weather_show_gust',
        lw.show_gust || 'Show gusts',
        'checkbox',
        cfg.weather_show_gust
      );
      fields += _cfgField(
        'weather_icons',
        lw.icons || 'Weather icons',
        'select',
        cfg.weather_icons || 'line',
        iconOpts
      );
      fields += '</div>';
      fields += _cfgHeading(
        lw.shared_display || _t('general_display', 'General display')
      );
      fields += _cfgField(
        'use_fahrenheit',
        lw.use_fahrenheit || 'Use Fahrenheit',
        'checkbox',
        cfg.use_fahrenheit
      );
      fields += _cfgField(
        'use_beaufort',
        lw.use_beaufort || 'Use Beaufort',
        'checkbox',
        cfg.use_beaufort
      );
    } else if (item.id === 'calendar') {
      var ccal = _calendarWidgetConfig();
      fields = '<div id="we-cfg-calendar-list">';
      ccal.sources.forEach(function (source, index) {
        fields += _calendarRowHtml(source, index);
      });
      fields += '</div>';
      fields += _addButtonHtml(
        'we-calendar-add',
        _t('calendar_add', 'Add calendar')
      );
      fields += _cfgField(
        'calendarformat',
        ll.calendarformat || 'Calendar format',
        'text',
        ccal.calendarformat
      );
      fields += _cfgField(
        'calendarlanguage',
        ll.calendarlanguage || 'Calendar language',
        'select',
        ccal.calendarlanguage,
        _calendarLanguages()
      );
      fields += _cfgField(
        'calendar_maxitems',
        ll.calendar_maxitems || 'Visible calendar rows',
        'number',
        ccal.calendar_maxitems,
        { min: 1, max: 100, step: 1 },
        ll.calendar_maxitems_help ||
          'Maximum number of calendar rows to display. Default: 15.'
      );
    } else if (item.id === 'clock') {
      var ccfg = widgetConfigs.clock || {};
      var bodyOpts = {
        NoBody: _t('clock_no_body', 'No body'),
        SmallWhiteBody: _t('clock_small_white_body', 'Small white'),
        RoundBody: _t('clock_round_body', 'Round'),
        RoundGreenBody: _t('clock_round_green_body', 'Round green'),
        SquareBody: _t('clock_square_body', 'Square'),
        ViennaBody: _t('clock_vienna', 'Vienna'),
      };
      var dialOpts = {
        NoDial: _t('clock_no_dial', 'No dial'),
        GermanHourStrokeDial: _t('clock_german_hours', 'German (hours)'),
        GermanStrokeDial: _t('clock_german', 'German'),
        AustriaStrokeDial: _t('clock_austrian', 'Austrian'),
        SwissStrokeDial: _t('clock_swiss', 'Swiss'),
        ViennaStrokeDial: _t('clock_vienna', 'Vienna'),
      };
      var hourOpts = {
        PointedHourHand: _t('clock_pointed', 'Pointed'),
        BarHourHand: _t('clock_bar', 'Bar'),
        SwissHourHand: _t('clock_swiss', 'Swiss'),
        ViennaHourHand: _t('clock_vienna', 'Vienna'),
      };
      var minuteOpts = {
        PointedMinuteHand: _t('clock_pointed', 'Pointed'),
        BarMinuteHand: _t('clock_bar', 'Bar'),
        SwissMinuteHand: _t('clock_swiss', 'Swiss'),
        ViennaMinuteHand: _t('clock_vienna', 'Vienna'),
      };
      var secondOpts = {
        NoSecondHand: _t('none', 'None'),
        BarSecondHand: _t('clock_bar', 'Bar'),
        HoleShapedSecondHand: _t('clock_hole', 'Hole'),
        NewHoleShapedSecondHand: _t('clock_hole_new', 'Hole (new)'),
        SwissSecondHand: _t('clock_swiss', 'Swiss'),
      };
      var bossOpts = {
        NoBoss: _t('none', 'None'),
        BlackBoss: _t('black', 'Black'),
        RedBoss: _t('red', 'Red'),
        ViennaBoss: _t('clock_vienna', 'Vienna'),
      };
      var minuteBehOpts = {
        CreepingMinuteHand: _t('clock_creeping', 'Creeping'),
        BouncingMinuteHand: _t('clock_bouncing', 'Bouncing'),
        ElasticBouncingMinuteHand: _t('clock_elastic', 'Elastic'),
      };
      var secondBehOpts = {
        CreepingSecondHand: _t('clock_creeping', 'Creeping'),
        BouncingSecondHand: _t('clock_bouncing', 'Bouncing'),
        ElasticBouncingSecondHand: _t('clock_elastic', 'Elastic'),
        OverhastySecondHand: _t('clock_overhasty', 'Overhasty'),
      };
      var clockFaceOpts = {
        24: _t('clock_24_hour', '24-hour'),
        12: _t('clock_12_hour', '12-hour'),
      };
      var currentClockType = ccfg.clockType || 'basicclock';
      var showSizeScale = currentClockType !== 'miniclock';
      fields +=
        '<div class="mb-3 we-cfg-field">' +
        '<label class="form-label we-field-label" for="we-cfg-clock-type">' +
        _t('clock_type', 'Clock type') +
        '</label>' +
        '<select class="form-select form-select-sm we-widget-field" id="we-cfg-clock-type">' +
        _clockOption(
          'basicclock',
          _t('basic_clock', 'Basic clock'),
          currentClockType
        ) +
        _clockOption(
          'stationclock',
          _t('station_clock', 'Station clock'),
          currentClockType
        ) +
        _clockOption(
          'flipclock',
          _t('flipclock', 'Flipclock'),
          currentClockType
        ) +
        _clockOption(
          'haymanclock',
          _t('hayman_clock', 'Hayman clock'),
          currentClockType
        ) +
        _clockOption(
          'glassclock',
          _t('glass_clock', 'Glass clock'),
          currentClockType
        ) +
        _clockOption(
          'miniclock',
          _t('miniclock', 'Miniclock'),
          currentClockType
        ) +
        '</select>' +
        '<img class="we-clock-preview" id="we-cfg-clock-preview" src="' +
        _clockPreviewSrc(currentClockType) +
        '" alt="">' +
        '</div>';

      fields +=
        '<div class="we-clock-size-group"' +
        (showSizeScale ? '' : ' style="display:none"') +
        '>';
      fields += _cfgField(
        'scale',
        _t('scale', 'Scale'),
        'number',
        ccfg.scale,
        { min: 0.1, max: 5, step: 0.05 },
        _t('scale_help', 'For example 0.75 (default 1)')
      );
      fields += '</div>';

      fields +=
        '<div class="we-clock-group" data-clock-type="flipclock"' +
        (currentClockType === 'flipclock' ? '' : ' style="display:none"') +
        '>';
      fields += _cfgHeading(_t('flipclock', 'Flipclock'));
      fields += _cfgField(
        'showSeconds',
        _t('show_seconds', 'Show seconds'),
        'checkbox',
        ccfg.showSeconds
      );
      fields += _cfgField(
        'clockFace',
        _t('clock_face', 'Clock face'),
        'select',
        ccfg.clockFace || '24',
        clockFaceOpts
      );
      fields += '</div>';

      fields +=
        '<div class="we-clock-group" data-clock-type="stationclock"' +
        (currentClockType === 'stationclock' ? '' : ' style="display:none"') +
        '>';
      fields += _cfgHeading(_t('station_clock', 'Station clock'));
      fields += _cfgField(
        'body',
        _t('clock_body', 'Body'),
        'select',
        ccfg.body || 'RoundBody',
        bodyOpts
      );
      fields += _cfgField(
        'dial',
        _t('clock_dial', 'Dial'),
        'select',
        ccfg.dial || 'GermanStrokeDial',
        dialOpts
      );
      fields += _cfgField(
        'hourhand',
        _t('clock_hour_hand', 'Hour hand'),
        'select',
        ccfg.hourhand || 'PointedHourHand',
        hourOpts
      );
      fields += _cfgField(
        'minutehand',
        _t('clock_minute_hand', 'Minute hand'),
        'select',
        ccfg.minutehand || 'PointedMinuteHand',
        minuteOpts
      );
      fields += _cfgField(
        'secondhand',
        _t('clock_second_hand', 'Second hand'),
        'select',
        ccfg.secondhand || 'HoleShapedSecondHand',
        secondOpts
      );
      fields += _cfgField(
        'boss',
        _t('clock_boss', 'Boss'),
        'select',
        ccfg.boss || 'RedBoss',
        bossOpts
      );
      fields += _cfgField(
        'minutehandbehavior',
        _t('clock_minute_behavior', 'Minute-hand behavior'),
        'select',
        ccfg.minutehandbehavior || 'BouncingMinuteHand',
        minuteBehOpts
      );
      fields += _cfgField(
        'secondhandbehavior',
        _t('clock_second_behavior', 'Second-hand behavior'),
        'select',
        ccfg.secondhandbehavior || 'OverhastySecondHand',
        secondBehOpts
      );
      fields += '</div>';

      fields +=
        '<div class="we-clock-group" data-clock-type="miniclock"' +
        (currentClockType === 'miniclock' ? '' : ' style="display:none"') +
        '>';
      fields +=
        '<p class="form-text" style="font-size:12px;color:#6c757d">' +
        _t(
          'miniclock_note',
          'Miniclock has no extra display options. Set width and height in the layout editor.'
        ) +
        '</p>';
      fields += '</div>';
    } else if (item.id === 'garbage') {
      var gcfg = widgetConfigs.garbage || {};
      // Company/Service keeps its own full-width line; the other text fields
      // sit in two columns and the switches below three per row.
      fields += _cfgField(
        'garbage_company',
        lg.garbage_company || 'Company / Service',
        'select',
        gcfg.garbage_company,
        _GARBAGE_COMPANIES
      );
      fields += '<div class="we-cfg-cols">';
      fields += _cfgField(
        'garbage_zipcode',
        lg.garbage_zipcode || 'Postcode',
        'text',
        gcfg.garbage_zipcode
      );
      fields += _cfgField(
        'garbage_street',
        lg.garbage_street || 'Street',
        'text',
        gcfg.garbage_street
      );
      fields += _cfgField(
        'garbage_housenumber',
        lg.garbage_housenumber || 'House number',
        'text',
        gcfg.garbage_housenumber
      );
      fields += _cfgField(
        'garbage_housenumberadd',
        lg.garbage_housenumberaddition || 'House-number addition',
        'text',
        gcfg.garbage_housenumberadd
      );
      fields += _cfgField(
        'garbage_maxitems',
        lg.garbage_maxitems || 'Maximum items',
        'number',
        gcfg.garbage_maxitems,
        { min: 1, max: 50, step: 1 }
      );
      fields += _cfgField(
        'garbage_maxdays',
        lg.garbage_maxdays || 'Maximum days',
        'number',
        gcfg.garbage_maxdays,
        { min: 1, max: 365, step: 1 },
        lg.garbage_maxdays_help ||
          'Maximum number of days ahead to search. Default: 32.'
      );
      fields += '</div>';
      fields += '<div class="we-cfg-cols">';
      fields += _cfgField(
        'garbage_layout',
        lg.garbage_layout || 'Layout',
        'select',
        gcfg.garbage_layout,
        {
          1: lg.garbage_layout_1 || '1: Bins side by side',
          2: lg.garbage_layout_2 || '2: Next container card',
          3: lg.garbage_layout_3 || '3: Calendar blocks',
        }
      );
      fields += _cfgField(
        'garbage_switchtime',
        lg.garbage_switchtime || 'Layout 2: switch time',
        'text',
        gcfg.garbage_switchtime,
        null,
        lg.garbage_switchtime_help ||
          'Layout 2 shows the next container from this time the day before until this time on the collection day (HH:MM). Default: 16:00.'
      );
      fields += '</div>';
      fields += '<div class="we-cfg-cols">';
      fields += _cfgField(
        'garbage_daysahead',
        lg.garbage_daysahead || 'Layout 2: days ahead',
        'number',
        gcfg.garbage_daysahead,
        { min: 1, max: 14, step: 1 },
        lg.garbage_daysahead_help ||
          'Layout 2 shows the container this many days before the collection day, from the switch time. Default: 1 (tomorrow and today).'
      );
      fields += _cfgField(
        'garbage_pickuptime',
        lg.garbage_pickuptime || 'Layout 2: collection time',
        'text',
        gcfg.garbage_pickuptime,
        null,
        lg.garbage_pickuptime_help ||
          'From this time on the collection day the bin counts as emptied and the card shows a check mark (HH:MM). Default: 12:00.'
      );
      fields += '</div>';
      fields += '<div class="we-cfg-cols">';
      fields += _cfgField(
        'garbage_scene',
        lg.garbage_background || 'Layout 2: moving background',
        'select',
        gcfg.garbage_scene,
        {
          none: lg.garbage_scene_none || 'None',
          truck: lg.garbage_scene_truck || 'Silhouette of a truck',
          street: lg.garbage_scene_street || 'Street (day and night)',
          lift: lg.garbage_scene_lift || 'Emptying the bin',
          line: lg.garbage_scene_line || 'Line drawing',
        }
      );
      fields += _cfgField(
        'garbage_bgspeed',
        lg.garbage_bgspeed || 'Layout 2: background speed (%)',
        'number',
        gcfg.garbage_bgspeed,
        { min: 20, max: 300, step: 10 }
      );
      fields += _cfgField(
        'garbage_scene_transparency',
        lg.garbage_scene_transparency ||
          'Layout 2: background transparency (%)',
        'number',
        gcfg.garbage_scene_transparency,
        { min: 0, max: 100, step: 5 },
        lg.garbage_scene_transparency_help ||
          '0 = fully visible, 100 = invisible.'
      );
      fields += _cfgField(
        'garbage_truck_transparency',
        lg.garbage_truck_transparency ||
          'Layout 2: transparency of truck and bins (%)',
        'number',
        gcfg.garbage_truck_transparency,
        { min: 0, max: 100, step: 5 }
      );
      fields += '</div>';
      fields += _cfgHeading(_t('ical_google', 'iCal / Google'));
      fields += '<div class="we-cfg-cols">';
      fields += _cfgField(
        'garbage_icalurl',
        lg.garbage_icalurl || 'iCal URL',
        'text',
        gcfg.garbage_icalurl
      );
      fields += _cfgField(
        'google_api_key',
        lg.google_api_key || 'Google API key',
        'text',
        gcfg.google_api_key
      );
      fields += _cfgField(
        'garbage_calendar_id',
        lg.garbage_calendar_id || 'Google Calendar ID',
        'text',
        gcfg.garbage_calendar_id,
        null,
        lg.garbage_calendar_id_help || ''
      );
      fields += '</div>';
      // js/garbageconfig.js puts its Bin scale field first in this row, so
      // scale + Hide icon + Icon colors share one line.
      fields +=
        '<div class="we-switch-grid we-switch-grid-three garbage-icon-row">';
      fields += _cfgField(
        'garbage_hideicon',
        lg.garbage_hideicon || 'Hide icon',
        'checkbox',
        gcfg.garbage_hideicon
      );
      fields += _cfgField(
        'garbage_icon_use_colors',
        lg.garbage_icon_use_colors || 'Use icon colors',
        'checkbox',
        gcfg.garbage_icon_use_colors
      );
      fields += '</div>';
      fields += '<div class="we-switch-grid we-switch-grid-three">';
      fields += _cfgField(
        'garbage_use_colors',
        lg.garbage_use_colors || 'Use colors',
        'checkbox',
        gcfg.garbage_use_colors
      );
      fields += _cfgField(
        'garbage_use_names',
        lg.garbage_use_names || 'Use names',
        'checkbox',
        gcfg.garbage_use_names
      );
      fields += _cfgField(
        'garbage_use_cors_prefix',
        lg.garbage_use_cors_prefix || 'Use CORS prefix',
        'checkbox',
        gcfg.garbage_use_cors_prefix
      );
      fields += '</div>';
      fields += _cfgField(
        'garbage_row1_fontsize',
        lg.garbage_row1_fontsize || 'Row 1 font size (px)',
        'number',
        gcfg.garbage_row1_fontsize,
        { min: 8, max: 60, step: 1 }
      );
      fields += _cfgField(
        'garbage_row1_color',
        lg.garbage_row1_color || 'Row 1 color',
        'color',
        gcfg.garbage_row1_color,
        { default: '#ffffff' }
      );
      fields += _cfgField(
        'garbage_row2_fontsize',
        lg.garbage_row2_fontsize || 'Row 2+ font size (px)',
        'number',
        gcfg.garbage_row2_fontsize,
        { min: 8, max: 60, step: 1 }
      );
      fields += _cfgField(
        'garbage_row2_color',
        lg.garbage_row2_color || 'Row 2+ color',
        'color',
        gcfg.garbage_row2_color,
        { default: '#cccccc' }
      );
    } else if (item.id === 'postnl') {
      var pncfg = widgetConfigs.postnl || {};
      fields += _cfgHeading(lp.postnl_section_accounts || 'Accounts');
      fields += '<div class="we-cfg-cols">';
      fields += _cfgField(
        'postnl_username',
        lp.postnl_username || 'PostNL e-mail address',
        'text',
        pncfg.postnl_username
      );
      fields += _cfgField(
        'postnl_password',
        lp.postnl_password || 'PostNL password',
        'password',
        pncfg.postnl_password
      );
      fields += _cfgField(
        'dhl_username',
        lp.dhl_username || 'My DHL e-mail address',
        'text',
        pncfg.dhl_username
      );
      fields += _cfgField(
        'dhl_password',
        lp.dhl_password || 'My DHL password',
        'password',
        pncfg.dhl_password
      );
      fields += _cfgField(
        'dpd_username',
        lp.dpd_username || 'myDPD e-mail address',
        'text',
        pncfg.dpd_username
      );
      fields += _cfgField(
        'dpd_password',
        lp.dpd_password || 'myDPD password',
        'password',
        pncfg.dpd_password
      );
      fields += '</div>';
      fields += _cfgHeading(lp.postnl_section_display || 'Display');
      fields += '<div class="we-cfg-inline">';
      fields += _cfgField(
        'postnl_showdelivered',
        lp.postnl_showdelivered || 'Show delivered packages',
        'checkbox',
        pncfg.postnl_showdelivered
      );
      fields += '</div>';
      fields += '<div class="we-cfg-cols">';
      fields += _cfgField(
        'postnl_days',
        lp.postnl_days || 'Show delivered for (days)',
        'number',
        pncfg.postnl_days || '2',
        { min: 1, max: 30, step: 1 },
        lp.postnl_days_help ||
          'How many days a package stays visible after delivery. Default: 2.'
      );
      fields += _cfgField(
        'postnl_pollminutes',
        lp.postnl_pollminutes || 'Poll interval (minutes)',
        'number',
        pncfg.postnl_pollminutes || '60',
        { min: 15, max: 720, step: 15 },
        lp.postnl_pollminutes_help ||
          'Minimum 15 minutes, to avoid your PostNL account being flagged. Default: 60.'
      );
      fields += '</div>';
      // Font size and the vertical alignment share one row.
      fontFieldHtml = '<div class="we-cfg-inline">';
      fontFieldHtml += _cfgField(
        'postnl_fontsize',
        lp.postnl_fontsize || 'Font size (px)',
        'number',
        pncfg.postnl_fontsize || '14',
        { min: 8, max: 60, step: 1 },
        lp.postnl_fontsize_help ||
          'Font size of the shipment text. Default: 14.'
      );
      fontFieldHtml += _cfgField(
        'postnl_valign',
        lp.postnl_valign || 'Vertical',
        'iconbuttons',
        pncfg.postnl_valign || 'top',
        [
          ['top', lp.postnl_valign_top || 'Top', 'fa-arrow-up'],
          ['middle', lp.postnl_valign_middle || 'Middle', 'fa-arrows-v'],
          ['bottom', lp.postnl_valign_bottom || 'Bottom', 'fa-arrow-down'],
        ]
      );
      fontFieldHtml += '</div>';
      // Icon style and the five colors share one row across both columns
      // (css/config-typography.css .we-cfg-inline).
      fields += _cfgHeading(lp.postnl_section_colors || 'Icons and colors');
      fields += '<div class="we-cfg-inline">';
      fields += _cfgField(
        'postnl_iconstyle',
        lp.postnl_iconstyle || 'Icon style',
        'select',
        pncfg.postnl_iconstyle || 'fa',
        {
          fa: lp.postnl_iconstyle_fa || 'Font Awesome',
          emoji: lp.postnl_iconstyle_emoji || 'Emoji (colorful)',
        }
      );
      fields += _cfgField(
        'postnl_date_color',
        lp.postnl_date_color || 'Date color',
        'color',
        pncfg.postnl_date_color,
        { default: '#ffffff' }
      );
      fields += _cfgField(
        'postnl_time_color',
        lp.postnl_time_color || 'Time color',
        'color',
        pncfg.postnl_time_color,
        { default: '#ffff00' }
      );
      fields += _cfgField(
        'postnl_text_color',
        lp.postnl_text_color || 'Text color',
        'color',
        pncfg.postnl_text_color,
        { default: '#2e9e5b' }
      );
      fields += _cfgField(
        'postnl_carrier_color',
        lp.postnl_carrier_color || 'Carrier color',
        'color',
        pncfg.postnl_carrier_color,
        { default: '#2e9e5b' }
      );
      fields += _cfgField(
        'postnl_status_color',
        lp.postnl_status_color || 'Status color',
        'color',
        pncfg.postnl_status_color,
        { default: '#2e9e5b' }
      );
      fields += '</div>';
      // The transparencies only count with a background
      // (togglePostnlScene).
      fields += _cfgHeading(lp.postnl_section_scene || 'Delivery background');
      fields += '<div class="we-cfg-inline">';
      fields += _cfgField(
        'postnl_scene',
        lp.postnl_scene || 'Background',
        'select',
        pncfg.postnl_scene || 'none',
        {
          none: lp.postnl_scene_none || 'None',
          street: lp.postnl_scene_street || 'Evening street',
          line: lp.postnl_scene_line || 'Line drawing',
          landscape: lp.postnl_scene_landscape || 'Landscape',
        },
        lp.postnl_scene_help ||
          'A delivery van drives by while a package is on its way.'
      );
      fields += _cfgField(
        'postnl_scene_transparency',
        lp.postnl_scene_transparency || 'Background transparency (%)',
        'number',
        pncfg.postnl_scene_transparency || '0',
        { min: 0, max: 100, step: 5 },
        lp.postnl_scene_transparency_help ||
          '0 = fully visible, 100 = invisible.'
      );
      fields += _cfgField(
        'postnl_van_transparency',
        lp.postnl_van_transparency || 'Van transparency (%)',
        'number',
        pncfg.postnl_van_transparency || '0',
        { min: 0, max: 100, step: 5 },
        lp.postnl_van_transparency_help ||
          'Also counts for the package after delivery.'
      );
      fields += '</div>';
    } else if (item.id === 'hpilo') {
      var hcfg = widgetConfigs.hpilo || {};
      fields += _cfgField(
        'hpilo_host',
        lh.hpilo_host || 'iLO IP address / hostname',
        'text',
        hcfg.hpilo_host
      );
      fields += _cfgField(
        'hpilo_port',
        lh.hpilo_port || 'Port',
        'number',
        hcfg.hpilo_port || '443',
        { min: 1, max: 65535, step: 1 },
        lh.hpilo_port_help || 'HTTPS port of the iLO. Default: 443.'
      );
      fields += _cfgField(
        'hpilo_username',
        lh.hpilo_username || 'Username',
        'text',
        hcfg.hpilo_username
      );
      fields += _cfgField(
        'hpilo_password',
        lh.hpilo_password || 'Password',
        'password',
        hcfg.hpilo_password
      );
      fields += _cfgField(
        'hpilo_pollseconds',
        lh.hpilo_pollseconds || 'Poll interval (sec)',
        'number',
        hcfg.hpilo_pollseconds || '300',
        { min: 30, max: 86400, step: 10 },
        lh.hpilo_pollseconds_help ||
          'Minimum 30 seconds; the iLO is a slow management processor. Default: 300.'
      );
      fontFieldHtml = _cfgField(
        'hpilo_fontsize',
        lh.hpilo_fontsize || 'Font size (px)',
        'number',
        hcfg.hpilo_fontsize || '14',
        { min: 8, max: 60, step: 1 },
        lh.hpilo_fontsize_help || 'Font size of the rows. Default: 14.'
      );
      fields += _hpiloRowsFieldHtml(hcfg.hpilo_rows, hcfg.hpilo_icons);
    } else if (item.id === 'sonarr') {
      var scfg = widgetConfigs.sonarr || {};
      fields += _cfgField(
        'sonarr_url',
        lm.sonarr_url || 'Sonarr URL',
        'text',
        scfg.sonarr_url
      );
      fields += _cfgField(
        'sonarr_apikey',
        lm.sonarr_apikey || 'Sonarr API key',
        'text',
        scfg.sonarr_apikey
      );
      fields += _cfgField(
        'sonarr_maxitems',
        lm.sonarr_maxitems || 'Maximum items',
        'number',
        scfg.sonarr_maxitems,
        { min: 1, max: 100, step: 1 }
      );
    } else if (item.id === 'spotify') {
      var spcfg = widgetConfigs.spotify || {};
      fields += _cfgField(
        'spot_clientid',
        lm.spot_clientid || 'Spotify Client ID',
        'text',
        spcfg.spot_clientid
      );
    } else if (item.id === 'publictransport') {
      var ptcfg = widgetConfigs.publictransport || {};
      fields +=
        '<div class="mb-3 we-cfg-field">' +
        '<label class="form-label we-field-label" for="we-cfg-pt-provider">' +
        _t('provider', 'Provider') +
        '</label>' +
        '<select class="form-select form-select-sm we-widget-field" id="we-cfg-pt-provider">' +
        _ptOption(
          'treinen',
          _t('trains_nl', 'Trains (NL)'),
          ptcfg.provider || 'treinen'
        ) +
        _ptOption('ovapi', 'OV API (NL)', ptcfg.provider || 'treinen') +
        _ptOption('drgl', 'DRGL (NL)', ptcfg.provider || 'treinen') +
        _ptOption('irailbe', 'iRail (BE)', ptcfg.provider || 'treinen') +
        _ptOption('delijnbe', 'De Lijn (BE)', ptcfg.provider || 'treinen') +
        '</select></div>';
      fields +=
        '<div class="mb-3 we-cfg-field">' +
        '<label class="form-label we-field-label" for="we-cfg-pt-station">' +
        _t('station_stop', 'Station / stop') +
        '</label>' +
        '<input type="text" class="form-control form-control-sm we-widget-field" id="we-cfg-pt-station" value="' +
        _esc(ptcfg.station || 'UT') +
        '">' +
        '<div class="form-text">' +
        _t('station_help', 'For example UT for Utrecht Centraal (trains).') +
        '</div></div>';
    } else if (item.id === 'trafficinfo') {
      // Rijkswaterstaat only - no provider choice (see AGENTS.md-tracked
      // history: ANWB no longer issues API keys, and a Custom endpoint
      // added no real value without a second built-in provider to compare
      // against). trafficJams/roadWorks/results/maxDistance/
      // latitude/longitude are per-block CONFIG.js properties (see
      // managedWidgetPropertiesById.trafficinfo and the hydration in
      // _readConfiguredWidgets()/_hydrateGridWidget() above).
      var tcfg = widgetConfigs.trafficinfo || {};
      var lwgt = lng.widgets || {};
      fields += '<div class="we-switch-grid we-switch-grid-three">';
      fields += _cfgField(
        'trafficJams',
        lwgt.traffic_jams || 'Traffic jams',
        'checkbox',
        typeof tcfg.trafficJams === 'undefined' ? 1 : tcfg.trafficJams,
        null,
        lwgt.traffic_jams_help || ''
      );
      fields += _cfgField(
        'roadWorks',
        lwgt.traffic_roadworks || 'Roadworks',
        'checkbox',
        typeof tcfg.roadWorks === 'undefined' ? 1 : tcfg.roadWorks,
        null,
        lwgt.traffic_roadworks_help || ''
      );
      fields += '</div>';
      var trafficFilter = tcfg.filter === 'roads' ? 'roads' : 'distance';
      fields += _cfgField(
        'filter',
        lwgt.traffic_filter || 'Show',
        'select',
        trafficFilter,
        {
          distance:
            lwgt.traffic_filter_distance || 'Everything within a distance',
          roads: lwgt.traffic_filter_roads || 'Selected roads',
        },
        lwgt.traffic_filter_help || ''
      );
      fields += _cfgField(
        'results',
        lwgt.traffic_results || 'Max results',
        'number',
        typeof tcfg.results === 'undefined' ? 5 : tcfg.results,
        { min: 1, step: 1 },
        lwgt.traffic_results_help || ''
      );
      // Roads: only the listed roads, in that order (Distance is ignored).
      fields +=
        '<div class="we-traffic-group" data-traffic-filter="roads"' +
        (trafficFilter === 'roads' ? '' : ' style="display:none"') +
        '>';
      fields += _cfgField(
        'road',
        lwgt.traffic_roads || 'Roads',
        'text',
        tcfg.road || '',
        null,
        lwgt.traffic_roads_help || ''
      );
      fields += _cfgField(
        'showemptyroads',
        lwgt.traffic_showemptyroads || 'Show roads without announcements',
        'checkbox',
        tcfg.showemptyroads ? 1 : 0,
        null,
        lwgt.traffic_showemptyroads_help || ''
      );
      fields += '</div>';
      // Distance: everything within maxDistance of latitude/longitude.
      fields +=
        '<div class="we-traffic-group" data-traffic-filter="distance"' +
        (trafficFilter === 'distance' ? '' : ' style="display:none"') +
        '>';
      fields += _cfgField(
        'maxDistance',
        lwgt.traffic_max_distance || 'Max distance (km)',
        'number',
        typeof tcfg.maxDistance === 'undefined' ? 40 : tcfg.maxDistance,
        { min: 0, step: 0.1 },
        lwgt.traffic_max_distance_help || ''
      );
      fields += _cfgField(
        'latitude',
        lwgt.traffic_latitude || 'Latitude',
        'text',
        tcfg.latitude,
        null,
        lwgt.traffic_location_help || ''
      );
      fields += _cfgField(
        'longitude',
        lwgt.traffic_longitude || 'Longitude',
        'text',
        tcfg.longitude,
        null,
        lwgt.traffic_location_help || ''
      );
      fields += '</div>';
      fields += _cfgField(
        'fontsize',
        _t('alarm_fontsize', 'Font size (px)'),
        'number',
        tcfg.fontsize || '',
        { min: 8, max: 60, step: 1 },
        _t(
          'alarm_fontsize_help',
          'Font size of the alerts in pixels (8-60). Leave empty for the default size.'
        )
      );
    } else if (item.id === 'alarmmeldingen') {
      var acfg = widgetConfigs.alarmmeldingen || {};
      fields +=
        '<div class="mb-3 we-cfg-field">' +
        '<label class="form-label we-field-label" for="we-cfg-alarm-rss">' +
        _t('rss_feed', 'RSS feed') +
        '</label>' +
        '<input type="url" class="form-control form-control-sm we-widget-field" id="we-cfg-alarm-rss" value="' +
        _esc(acfg.rss || '') +
        '"></div>';
      fields +=
        '<div class="mb-3 we-cfg-field">' +
        '<label class="form-label we-field-label" for="we-cfg-alarm-filter">' +
        _t('filter_optional', 'Filter (optional)') +
        '</label>' +
        '<input type="text" class="form-control form-control-sm we-widget-field" id="we-cfg-alarm-filter" value="' +
        _esc(acfg.filter || '') +
        '">' +
        '<div class="form-text">' +
        _t(
          'filter_help',
          'Comma-separated search terms, for example Amsterdam, Utrecht.'
        ) +
        '</div></div>';
      fields += _cfgField(
        'alarm_fontsize',
        _t('alarm_fontsize', 'Font size (px)'),
        'number',
        acfg.fontsize || '',
        { min: 8, max: 60, step: 1 },
        _t(
          'alarm_fontsize_help',
          'Font size of the alerts in pixels (8-60). Leave empty for the default size.'
        )
      );
    } else if (item.id === 'camera') {
      var camcfg = _cameraWidgetConfig();
      fields += '<div id="we-cfg-camera-list">';
      camcfg.cameras.forEach(function (camera, index) {
        fields += _cameraRowHtml(camera, index);
      });
      fields +=
        '</div>' +
        _addButtonHtml('we-camera-add', _t('camera_add', 'Add camera'));
    } else if (item.id === 'map') {
      var mcfg = widgetConfigs.map || {};
      fields += _cfgField(
        'gm_api',
        ll.gm_api || 'Google Maps API key',
        'text',
        mcfg.gm_api
      );
    } else if (item.id === 'longfonds') {
      var lcfg = widgetConfigs.longfonds || {};
      fields += _cfgField(
        'waqi_city',
        lw.waqi_city || 'WAQI city code',
        'text',
        lcfg.waqi_city,
        null,
        lw.waqi_city_help || 'Find your city code on aqicn.org.'
      );
      fields += _cfgField(
        'waqi_layout',
        lw.waqi_layout || 'Layout',
        'select',
        lcfg.waqi_layout || 'large',
        {
          xsmall: 'Extra small',
          small: 'Small',
          large: 'Large',
          xlarge: 'Extra large',
          xxl: 'XXL',
        }
      );
    } else if (item.id === 'news') {
      var ncfg = widgetConfigs.news || {};
      var lg2 = lng.general || {};
      fields += _cfgField(
        'default_news_url',
        lg2.default_news_url || 'News URL',
        'text',
        ncfg.default_news_url
      );
      fields += _cfgField(
        'news_scroll_after',
        lg2.news_scroll_after || 'Scroll after (seconds)',
        'number',
        ncfg.news_scroll_after,
        { min: 1, max: 3600, step: 1 }
      );
    } else if (item.id === 'iframe') {
      // Config fields for the iframe widget
      var icfg = widgetConfigs.iframe || {};
      var li = lng.widgeteditor || {};
      fields +=
        '<div class="mb-3 we-cfg-field">' +
        '<label class="form-label we-field-label" for="we-cfg-iframe-url">' +
        (li.iframe_url || 'URL') +
        ' <span class="text-danger" aria-hidden="true">*</span></label>' +
        '<input type="url" class="form-control form-control-sm we-widget-field" id="we-cfg-iframe-url" ' +
        'data-cfg-key="frameurl" placeholder="http://192.168.1.x:8080" value="' +
        _esc(String(icfg.frameurl || '')) +
        '">' +
        '<div class="form-text">' +
        (li.iframe_url_help ||
          'Full URL including http(s)://. The remote server must allow embedding (no X-Frame-Options: DENY).') +
        '</div></div>';
      fields += _cfgField(
        'iframe_height',
        li.iframe_height || 'Height (px)',
        'text',
        icfg.height,
        null,
        li.iframe_height_help ||
          'Optional legacy fixed height. Leave empty when using aspect ratio.'
      );
      fields += _cfgField(
        'iframe_scrollbars',
        li.iframe_scrollbars || 'Show scrollbars',
        'checkbox',
        icfg.scrollbars
      );
      fields += _cfgField(
        'iframe_scaletofit',
        li.iframe_scaletofit || 'Scale-to-fit width (px)',
        'number',
        icfg.scaletofit,
        { min: 1, max: 10000, step: 1 },
        li.iframe_scaletofit_help ||
          'Design width of the embedded page (e.g. 1024). The page will be scaled so it fits the tile width. Leave empty to disable scaling.'
      );
      fields += _cfgField(
        'iframe_aspectratio',
        li.iframe_aspectratio || 'Aspect ratio',
        'number',
        icfg.aspectratio,
        { min: 0.01, max: 10, step: 0.01 },
        li.iframe_aspectratio_help ||
          'Height divided by width (for example 0.9). When set, no fixed height is written.'
      );
      fields += _cfgField(
        'iframe_forcerefresh',
        li.iframe_forcerefresh || 'Force cache refresh',
        'checkbox',
        icfg.forcerefresh
      );
      fields += _cfgField(
        'iframe_refresh',
        li.iframe_refresh || 'Refresh interval (seconds)',
        'number',
        icfg.refresh,
        { min: 0, max: 86400, step: 1 },
        li.iframe_refresh_help ||
          'How often to reload the iframe. Default: 300 seconds.'
      );
    } else if (item.id === 'xmltvguide') {
      // Config fields for the XMLTV TV Guide widget
      var xcfg = widgetConfigs.xmltvguide || {};
      var lx = lng.widgeteditor || {};
      fields +=
        '<div class="mb-3 we-cfg-field">' +
        '<label class="form-label we-field-label" for="we-cfg-xmltv-url">' +
        (lx.xmltv_url || 'XMLTV URL') +
        ' <span class="text-danger" aria-hidden="true">*</span></label>' +
        '<input type="url" class="form-control form-control-sm we-widget-field" id="we-cfg-xmltv-url" ' +
        'data-cfg-key="xmltvurl" placeholder="http://my-epg-server/guide.xml" value="' +
        _esc(String(xcfg.xmltvurl || '')) +
        '">' +
        '<div class="form-text">' +
        (lx.xmltv_url_help ||
          'URL of an XMLTV-format XML file (e.g. from Jellyfin, Emby, WebGrab+).') +
        '</div></div>';
      fields += _cfgField(
        'xmltv_channels',
        lx.xmltv_channels || 'Channels (comma-separated)',
        'text',
        xcfg.channels,
        null,
        lx.xmltv_channels_help ||
          'Channel IDs or display-names to show, separated by commas. Leave empty to show all channels.'
      );
      fields += _cfgField(
        'xmltv_maxitems',
        lx.xmltv_maxitems || 'Max items',
        'number',
        xcfg.maxitems,
        { min: 1, max: 100, step: 1 },
        lx.xmltv_maxitems_help ||
          'Maximum number of programme rows to display (default: 10).'
      );
      fields += _cfgField(
        'xmltv_layout',
        lx.xmltv_layout || 'Layout',
        'select',
        xcfg.layout,
        {
          0: lx.xmltv_layout_with_channel || 'Time, channel and title',
          1: lx.xmltv_layout_compact || 'Time and title only',
        },
        lx.xmltv_layout_help || 'Choose whether the channel column is shown.'
      );
      fields += _cfgField(
        'xmltv_separator',
        lx.xmltv_separator || 'Separator',
        'text',
        xcfg.separator,
        null,
        lx.xmltv_separator_help || 'Character shown between the columns.'
      );
      fields += _cfgField(
        'xmltv_refresh',
        lx.xmltv_refresh || 'Refresh interval (seconds)',
        'number',
        xcfg.refresh,
        { min: 0, max: 86400, step: 1 },
        lx.xmltv_refresh_help ||
          'How often to refresh the widget from the cached XMLTV data.'
      );
    } else if (item.id === 'radio') {
      // Config fields for the Radio (Streamplayer) widget: a graphical builder
      // for the same tracks:[{name,file}] array _STREAMPLAYER_TRACKS already uses.
      // One Add station button below the list, like Calendar/Camera; every
      // row only keeps its own Remove button.
      var rcfg = _radioWidgetConfig();
      fields += '<div id="we-cfg-radio-list">';
      rcfg.tracks.forEach(function (station, index) {
        fields += _radioStationRowHtml(station, index);
      });
      fields += '</div>';
      fields += _addButtonHtml(
        'we-radio-add-btn',
        _t('radio_add', 'Add station')
      );
    } else if (item.id === 'log') {
      // Config fields for the Domoticz log widget. Field keys match
      // widgetConfigs.log's own property names 1:1, so the OK handler can
      // collect them generically the same way the simpler widgets do.
      var logcfg = widgetConfigs.log || {};
      var llog = lng.widgeteditor || {};
      fields += _cfgField(
        'scrolltimeout',
        llog.log_scrolltimeout || 'Auto-scroll resumes after (seconds)',
        'number',
        logcfg.scrolltimeout,
        { min: 0, max: 3600, step: 1 },
        llog.log_scrolltimeout_help ||
          'Delay after manual scrolling until auto-scroll is activated again. Default: 60.'
      );
      fields += _cfgField(
        'ascending',
        llog.log_ascending || 'Newest log lines at the bottom',
        'checkbox',
        logcfg.ascending
      );
      fields += _cfgField(
        'maxitems',
        llog.log_maxitems || 'Maximum lines',
        'number',
        logcfg.maxitems,
        { min: 1, max: 1000, step: 1 },
        llog.log_maxitems_help ||
          'Limit the number of log lines shown, so no scrollbar is needed. Leave empty for no limit.'
      );
      fields += _cfgField(
        'height',
        llog.log_height || 'Height (px)',
        'text',
        logcfg.height,
        null,
        llog.log_height_help ||
          'Optional fixed height. Leave empty to use the automatic height.'
      );
      fields += _cfgField(
        'aspectratio',
        llog.log_aspectratio || 'Aspect ratio',
        'number',
        logcfg.aspectratio,
        { min: 0.01, max: 10, step: 0.01 },
        llog.log_aspectratio_help ||
          'Height divided by width. Only used when Height above is left empty.'
      );
    } else if (item.id === 'owm') {
      // Config fields for the OWM (OpenWeatherMap) widget: apikey/city/country
      // stay optional so an empty field keeps using the global config['owm_*']
      // fallback that DT_owmwidget's own defaultCfg already provides.
      var owmcfg = widgetConfigs.owm || {};
      var lowm = lng.widgeteditor || {};
      var owmLayoutOpts = {};
      for (var layoutNr = 1; layoutNr <= 24; layoutNr++) {
        owmLayoutOpts[layoutNr] =
          (lowm.owm_layout_option || 'Layout') + ' ' + layoutNr;
      }
      fields += _cfgField(
        'apikey',
        lowm.owm_apikey || 'API key',
        'text',
        owmcfg.apikey,
        null,
        lowm.owm_apikey_help ||
          "Leave empty to use the global config['owm_api'] setting (configured on the Weather widget)."
      );
      fields += _cfgField(
        'layout',
        lowm.owm_layout || 'Layout',
        'select',
        owmcfg.layout || '11',
        owmLayoutOpts
      );
      fields += _cfgField(
        'city',
        lowm.owm_city_field || 'City',
        'text',
        owmcfg.city,
        null,
        lowm.owm_city_field_help ||
          "City name or OpenWeatherMap city id. Leave empty to use the global config['owm_city'] setting."
      );
      fields += _cfgField(
        'country',
        lowm.owm_country_field || 'Country',
        'text',
        owmcfg.country,
        null,
        lowm.owm_country_field_help ||
          "Country code, e.g. 'nl'. Leave empty to use the global config['owm_country'] setting."
      );
    } else if (item.id === 'timegraph') {
      // Config fields for the Timegraph widget: chart window/axis settings plus
      // a dynamic list of values, each optionally from its own device.
      var tgcfg = widgetConfigs.timegraph || {};
      var ltg = lng.widgeteditor || {};
      fields +=
        '<div class="mb-3 we-cfg-field">' +
        '<label class="form-label we-field-label" for="we-cfg-idx">' +
        (ltg.timegraph_idx || 'Main IDX') +
        '</label>' +
        '<input type="number" min="1" step="1" class="form-control form-control-sm we-widget-field" id="we-cfg-idx" ' +
        'data-cfg-key="idx" value="' +
        _esc(String(tgcfg.idx || '')) +
        '">' +
        '<div class="form-text">' +
        (ltg.timegraph_idx_help ||
          'Used by every value below that does not set its own IDX.') +
        '</div></div>';
      fields += _cfgField(
        'duration',
        ltg.timegraph_duration || 'Duration (seconds)',
        'number',
        tgcfg.duration,
        { min: 1, max: 86400, step: 1 },
        ltg.timegraph_duration_help ||
          'Duration of the moving chart window in seconds. Default: 300.'
      );
      fields += _cfgField(
        'height',
        ltg.timegraph_height || 'Height (px)',
        'text',
        tgcfg.height,
        null,
        ltg.timegraph_height_help ||
          'Optional fixed height, e.g. 300px. Leave empty to use the automatic height.'
      );
      fields += _cfgHeading(ltg.timegraph_axes || 'Axes');
      fields += _cfgField(
        'xTicks',
        ltg.timegraph_xticks || 'X-axis labels (count)',
        'number',
        tgcfg.xTicks,
        { min: 1, max: 100, step: 1 },
        ltg.timegraph_xticks_help ||
          'Number of labels on the time axis. Default: 10.'
      );
      fields += _cfgField(
        'yTicks',
        ltg.timegraph_yticks || 'Y-axis labels (count)',
        'number',
        tgcfg.yTicks,
        { min: 1, max: 100, step: 1 },
        ltg.timegraph_yticks_help ||
          'Number of labels on the vertical axis. Default: 5.'
      );
      fields += _cfgField(
        'xLabels',
        ltg.timegraph_xlabels || 'Show time-axis labels',
        'checkbox',
        tgcfg.xLabels
      );
      fields += _cfgHeading(ltg.timegraph_appearance || 'Appearance');
      fields += _cfgField(
        'animation',
        ltg.timegraph_animation || 'Animation (ms)',
        'number',
        tgcfg.animation,
        { min: 0, max: 10000, step: 1 },
        ltg.timegraph_animation_help ||
          'Duration of the animation effect in milliseconds. Default: 0.'
      );
      fields += _cfgField(
        'lineTension',
        ltg.timegraph_linetension || 'Line tension',
        'number',
        tgcfg.lineTension,
        { min: 0, max: 1, step: 0.1 },
        ltg.timegraph_linetension_help ||
          'Smooths the graph line. 0 = no smoothing, default 0.1.'
      );
      fields += _cfgField(
        'pointRadius',
        ltg.timegraph_pointradius || 'Point radius',
        'number',
        tgcfg.pointRadius,
        { min: 0, max: 20, step: 1 },
        ltg.timegraph_pointradius_help ||
          'Size of the dot for each data sample. Default: 1.'
      );
      fields += _cfgHeading(ltg.timegraph_values || 'Values');
      fields +=
        '<p class="form-text">' +
        _esc(
          ltg.timegraph_values_help ||
            'Add one value per device field to show. Set IDX per value to combine data from several devices in one graph.'
        ) +
        '</p>';
      fields += '<div id="we-cfg-timegraph-list">';
      (tgcfg.values && tgcfg.values.length
        ? tgcfg.values
        : [_defaultTimegraphValueRow()]
      ).forEach(function (row, index) {
        fields += _timegraphValueRowHtml(row, index);
      });
      fields += '</div>';
      fields += _addButtonHtml(
        'we-timegraph-add',
        _t('timegraph_add_value', 'Add value')
      );
    }

    // Point order for every widget: Display options, the widget's own
    // Settings in the shared two-column grid (css/creative.css
    // .we-settings-grid), then Custom fields last.
    fields =
      _widgetBlockOptionsHtml(item) +
      fontFieldHtml +
      (fields
        ? _cfgHeading(_t('settings', 'Settings')) +
          '<div class="we-settings-grid">' +
          fields +
          '</div>'
        : '') +
      _widgetCustomFieldsHtml(item);

    return (
      '<div class="modal fade" id="we-config-popup" tabindex="-1" aria-labelledby="we-cfg-title" aria-hidden="true" data-bs-backdrop="static">' +
      '<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg">' +
      '<div class="modal-content">' +
      '<div class="modal-header">' +
      '<h5 class="modal-title" id="we-cfg-title"><i class="fas fa-cog me-2" aria-hidden="true"></i>' +
      _t('widget_config', 'Widget Config') +
      ' — ' +
      _esc(_widgetConfigDisplayName(item)) +
      '</h5>' +
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _t('close', 'Close') +
      '"></button>' +
      '</div>' +
      '<div class="modal-body">' +
      fields +
      '<div class="we-cfg-message" role="status"></div>' +
      '</div>' +
      '<div class="modal-footer">' +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _t('cancel', 'Cancel') +
      '</button>' +
      '<button type="button" class="btn btn-primary btn-save" id="we-cfg-ok-btn">' +
      '<i class="fas fa-check me-1" aria-hidden="true"></i>' +
      _t('ok', 'OK') +
      '</button>' +
      '</div></div></div></div>'
    );
  }

  function _openConfigModal(widgetId, callbacks) {
    var item = null;
    for (var i = 0; i < catalog.length; i++) {
      if (catalog[i].id === widgetId) {
        item = catalog[i];
        break;
      }
    }
    if (!item) return;
    callbacks = callbacks || {};

    $('#we-config-popup').remove();
    $('body').append(_buildConfigModalHtml(item));

    var $cfgModal = $('#we-config-popup');

    function hideCfgModal() {
      _hideModal(document.getElementById('we-config-popup'));
    }

    function refreshCustomFieldButtons() {
      var removable = $cfgModal.find(
        '.we-custom-field-row:not(.we-system-field-row)'
      ).length;
      $cfgModal.find('.we-custom-field-remove').each(function () {
        var isSystem = $(this)
          .closest('.we-custom-field-row')
          .hasClass('we-system-field-row');
        $(this).prop('disabled', isSystem || removable <= 0);
      });
    }

    function refreshIconFieldVisibility() {
      var enabled = $cfgModal
        .find('[data-block-option="icon"]')
        .hasClass('active');
      $cfgModal.find('.we-icon-field-row').toggle(enabled);
    }

    function ensureIconFieldRow() {
      if ($cfgModal.find('.we-icon-field-row').length) return;
      var effectiveIcon = _effectiveWidgetConfigIcon(item, { iconValue: null });
      var rowHtml = _customFieldRowHtml({
        field: 'icon',
        setting: effectiveIcon,
        generated: true,
      });
      var $titleRow = $cfgModal.find('.we-custom-field-row').first();
      if ($titleRow.length) $titleRow.after(rowHtml);
      else $cfgModal.find('.we-custom-fields').prepend(rowHtml);
    }

    function closeCustomImagePickers() {
      $cfgModal.find('.dt-custom-image-picker').removeClass('show');
      $cfgModal
        .find('.we-icon-field-row')
        .removeClass('dt-custom-image-picker-open');
    }

    function openCustomImagePicker($row) {
      if ($row.find('.we-icon-source').val() !== 'image') {
        closeCustomImagePickers();
        return;
      }
      var $picker = $row.find('.dt-custom-image-picker');
      var selectedPath = String(
        $row.find('.we-custom-field-setting').val() || ''
      );
      closeCustomImagePickers();
      $row.addClass('dt-custom-image-picker-open');
      $picker.addClass('show');
      $picker
        .find('.dt-custom-image-status')
        .show()
        .text(_t('loading_images', 'Loading images…'));
      $picker.find('.dt-custom-image-grid').empty();
      _loadCustomImages()
        .done(function (images) {
          _renderCustomImageGrid($picker, images, selectedPath);
        })
        .fail(function () {
          $picker.find('.dt-custom-image-grid').empty();
          $picker
            .find('.dt-custom-image-status')
            .show()
            .text(_t('custom_images_error', 'Unable to load custom images.'));
        });
    }

    $cfgModal.on('click', '.we-iconbuttons .btn', function () {
      var $group = $(this).closest('.we-iconbuttons');
      $group
        .prev('input[data-cfg-key]')
        .val(String($(this).attr('data-we-value')));
      $group.find('.btn').removeClass('active').attr('aria-pressed', 'false');
      $(this).addClass('active').attr('aria-pressed', 'true');
    });

    $cfgModal.on('click', '.we-custom-field-add', function () {
      $(this).closest('.we-custom-field-row').after(_customFieldRowHtml());
      refreshCustomFieldButtons();
      refreshIconFieldVisibility();
    });

    $cfgModal.on('click', '.we-custom-field-remove', function () {
      if ($(this).prop('disabled')) return;
      var $row = $(this).closest('.we-custom-field-row');
      var removesIcon = $row.hasClass('we-icon-field-row');
      $row.remove();
      if (removesIcon) {
        $cfgModal
          .find('[data-block-option="icon"]')
          .removeClass('active')
          .attr('aria-pressed', 'false');
      }
      refreshCustomFieldButtons();
      refreshIconFieldVisibility();
    });
    $cfgModal.on('click', '.we-block-option', function () {
      if ($(this).prop('disabled')) return;
      var active = !$(this).hasClass('active');
      $(this)
        .toggleClass('active', active)
        .attr('aria-pressed', active ? 'true' : 'false');
      if (String($(this).attr('data-block-option')) === 'icon') {
        if (active) ensureIconFieldRow();
        refreshCustomFieldButtons();
        refreshIconFieldVisibility();
      }
    });
    $cfgModal.on('change', '.we-icon-source', function () {
      var $row = $(this).closest('.we-icon-field-row');
      var useImage = $(this).val() === 'image';
      var effectiveIcon = _effectiveWidgetConfigIcon(item, { iconValue: null });
      var $setting = $row.find('.we-custom-field-setting');
      $setting
        .val(useImage ? '' : effectiveIcon)
        .attr(
          'placeholder',
          useImage ? 'custom/icon.png' : _t('setting', 'Setting')
        );
      $row
        .attr('data-generated-icon', useImage ? 'false' : 'true')
        .attr('data-initial-setting', useImage ? '' : effectiveIcon);
      closeCustomImagePickers();
    });
    $cfgModal.on(
      'click focus',
      '.we-icon-field-row .we-custom-field-setting',
      function () {
        openCustomImagePicker($(this).closest('.we-icon-field-row'));
      }
    );
    $cfgModal.on('click', '.dt-custom-image-option', function () {
      var $row = $(this).closest('.we-icon-field-row');
      $row
        .find('.we-custom-field-setting')
        .val(String($(this).attr('data-image-path') || ''));
      closeCustomImagePickers();
    });
    $cfgModal.on('click', function (event) {
      if (
        $(event.target).closest(
          '.dt-custom-image-picker, .we-custom-field-setting'
        ).length
      )
        return;
      closeCustomImagePickers();
    });
    refreshCustomFieldButtons();
    refreshIconFieldVisibility();

    $cfgModal.on('change', '#we-cfg-filter', function () {
      var trafficFilter = $(this).val() === 'roads' ? 'roads' : 'distance';
      $cfgModal.find('.we-traffic-group').each(function () {
        $(this).toggle(
          String($(this).data('traffic-filter')) === trafficFilter
        );
      });
    });

    // Parcel Tracker: the transparencies do nothing without a background.
    var togglePostnlScene = function () {
      $cfgModal
        .find(
          '#we-cfg-postnl-scene-transparency, #we-cfg-postnl-van-transparency'
        )
        .closest('.we-cfg-field')
        .toggle($cfgModal.find('#we-cfg-postnl-scene').val() !== 'none');
    };
    $cfgModal.on('change', '#we-cfg-postnl-scene', togglePostnlScene);
    togglePostnlScene();

    // Garbage: the same, and only layout 2 has a background.
    var toggleGarbageScene = function () {
      var isCard = $cfgModal.find('#we-cfg-garbage-layout').val() === '2';
      var scene = $cfgModal.find('#we-cfg-garbage-scene').val();
      var show = function (key, visible) {
        $cfgModal
          .find('#we-cfg-garbage-' + key)
          .closest('.we-cfg-field')
          .toggle(visible);
      };
      show('scene', isCard);
      show('bgspeed', isCard && scene !== 'none');
      show('scene-transparency', isCard && /^(street|lift|line)$/.test(scene));
      show('truck-transparency', isCard && /^(street|lift|line)$/.test(scene));
    };
    $cfgModal.on(
      'change',
      '#we-cfg-garbage-layout, #we-cfg-garbage-scene',
      toggleGarbageScene
    );
    toggleGarbageScene();

    $cfgModal.on('change', '#we-cfg-clock-type', function () {
      var type = $(this).val() || 'basicclock';
      $cfgModal.find('.we-clock-group').each(function () {
        $(this).toggle(String($(this).data('clock-type')) === type);
      });
      $cfgModal.find('.we-clock-size-group').toggle(type !== 'miniclock');
      $cfgModal
        .find('#we-cfg-clock-preview')
        .attr('src', _clockPreviewSrc(type));
    });

    function hpiloIcons() {
      return _hpiloIconsMap($cfgModal.find('#we-cfg-hpilo-icons').val());
    }

    function hpiloSetRows(keys, icons) {
      icons = icons || hpiloIcons();
      // Only rows still on the tile keep their icon choice.
      var kept = {};
      keys.forEach(function (key) {
        if (icons[key]) kept[key] = icons[key];
      });
      var inner = _hpiloRowsInnerHtml(keys, kept);
      $cfgModal.find('#we-cfg-hpilo-icons').val(JSON.stringify(kept));
      $cfgModal.find('#we-cfg-hpilo-rows').val(keys.join(','));
      $cfgModal.find('#we-hpilo-select').html(inner.options);
      $cfgModal.find('#we-hpilo-list').html(inner.list);
    }

    function hpiloRows() {
      return _hpiloRowKeys($cfgModal.find('#we-cfg-hpilo-rows').val());
    }

    $cfgModal.on('click', '#we-hpilo-add', function () {
      var key = $cfgModal.find('#we-hpilo-select').val();
      if (!HPILO_ROWS[key]) return;
      hpiloSetRows(hpiloRows().concat([key]));
    });

    $cfgModal.on('click', '.we-hpilo-remove', function () {
      var key = String($(this).closest('.we-hpilo-item').data('key'));
      hpiloSetRows(
        hpiloRows().filter(function (row) {
          return row !== key;
        })
      );
    });

    $cfgModal.on('click', '.we-hpilo-icon-toggle', function () {
      var $panel = $(this).siblings('.we-hpilo-icon-panel');
      $cfgModal.find('.we-hpilo-icon-panel').not($panel).addClass('d-none');
      $panel.toggleClass('d-none');
    });

    $cfgModal.on('click', '.we-hpilo-icon-choice', function () {
      var key = String($(this).closest('.we-hpilo-item').data('key'));
      var icons = hpiloIcons();
      var icon = String($(this).attr('data-icon') || '');
      if (icon) icons[key] = icon;
      else delete icons[key];
      hpiloSetRows(hpiloRows(), icons);
    });

    $cfgModal.on('click', function (event) {
      if (
        !$(event.target).closest('.we-hpilo-icon-toggle, .we-hpilo-icon-panel')
          .length
      )
        $cfgModal.find('.we-hpilo-icon-panel').addClass('d-none');
    });

    // Drag-and-drop reordering, same behaviour as the Device Editor's list.
    var hpiloDragEl = null;
    var hpiloDragClasses = 'de-drag-over-top de-drag-over-bottom';

    $cfgModal.on('dragstart', '.we-hpilo-item', function (e) {
      hpiloDragEl = this;
      e.originalEvent.dataTransfer.effectAllowed = 'move';
      e.originalEvent.dataTransfer.setData(
        'text/plain',
        String($(this).attr('data-key'))
      );
      $(this).addClass('de-drag-dragging');
    });

    $cfgModal.on('dragend', '.we-hpilo-item', function () {
      hpiloDragEl = null;
      $(this).removeClass('de-drag-dragging');
      $cfgModal.find('.we-hpilo-item').removeClass(hpiloDragClasses);
    });

    $cfgModal.on('dragover', '.we-hpilo-item', function (e) {
      if (!hpiloDragEl) return;
      e.preventDefault();
      e.originalEvent.dataTransfer.dropEffect = 'move';
      if (this === hpiloDragEl) return;
      var rect = this.getBoundingClientRect();
      var above = e.originalEvent.clientY < rect.top + rect.height / 2;
      $(this)
        .toggleClass('de-drag-over-top', above)
        .toggleClass('de-drag-over-bottom', !above);
    });

    $cfgModal.on('dragleave', '.we-hpilo-item', function (e) {
      /* only clear when leaving the item itself, not a child */
      if (!this.contains(e.originalEvent.relatedTarget)) {
        $(this).removeClass(hpiloDragClasses);
      }
    });

    $cfgModal.on('drop', '.we-hpilo-item', function (e) {
      if (!hpiloDragEl) return;
      e.preventDefault();
      if (this === hpiloDragEl) return;
      var rect = this.getBoundingClientRect();
      var above = e.originalEvent.clientY < rect.top + rect.height / 2;
      if (above) {
        $(this).before(hpiloDragEl);
      } else {
        $(this).after(hpiloDragEl);
      }
      $(this).removeClass(hpiloDragClasses);
      var keys = [];
      $cfgModal.find('.we-hpilo-item').each(function () {
        keys.push(String($(this).attr('data-key')));
      });
      $cfgModal.find('#we-cfg-hpilo-rows').val(keys.join(','));
    });

    $cfgModal.on('click', '#we-calendar-add', function () {
      var index = $cfgModal.find('.we-calendar-row').length;
      $('#we-cfg-calendar-list').append(
        _calendarRowHtml(_defaultCalendarSource(index), index)
      );
      $cfgModal
        .find('.we-calendar-remove')
        .prop('disabled', $cfgModal.find('.we-calendar-row').length <= 1);
    });

    $cfgModal.on('input change', '.we-calendar-color', function () {
      $(this).attr('data-calendar-color-value', $(this).val());
    });

    $cfgModal.on('click', '.we-calendar-remove', function () {
      if ($cfgModal.find('.we-calendar-row').length <= 1) return;
      $(this).closest('.we-calendar-row').remove();
      $cfgModal.find('.we-calendar-row').each(function (index) {
        $(this).attr('data-calendar-index', index);
        $(this)
          .find('strong')
          .text(_t('calendar_source', 'Calendar') + ' ' + (index + 1));
      });
      $cfgModal
        .find('.we-calendar-remove')
        .prop('disabled', $cfgModal.find('.we-calendar-row').length <= 1);
    });

    $cfgModal
      .find('.we-calendar-remove')
      .prop('disabled', $cfgModal.find('.we-calendar-row').length <= 1);

    $cfgModal.on('click', '#we-camera-add', function () {
      var index = $cfgModal.find('.we-camera-row').length;
      $('#we-cfg-camera-list').append(
        _cameraRowHtml(_defaultCameraConfig(index), index)
      );
      $cfgModal
        .find('.we-camera-remove')
        .prop('disabled', $cfgModal.find('.we-camera-row').length <= 1);
    });

    $cfgModal.on('click', '.we-camera-remove', function () {
      if ($cfgModal.find('.we-camera-row').length <= 1) return;
      $(this).closest('.we-camera-row').remove();
      $cfgModal.find('.we-camera-row').each(function (index) {
        $(this).attr('data-camera-index', index);
        $(this)
          .find('strong')
          .text(_t('camera', 'Camera') + ' ' + (index + 1));
      });
      $cfgModal
        .find('.we-camera-remove')
        .prop('disabled', $cfgModal.find('.we-camera-row').length <= 1);
    });

    $cfgModal
      .find('.we-camera-remove')
      .prop('disabled', $cfgModal.find('.we-camera-row').length <= 1);

    function _renumberRadioRows() {
      $cfgModal.find('.we-radio-row').each(function (index) {
        $(this).attr('data-radio-index', index);
        $(this)
          .find('strong')
          .text(_t('radio_station', 'Station') + ' ' + (index + 1));
      });
      $cfgModal
        .find('.we-radio-remove')
        .prop('disabled', $cfgModal.find('.we-radio-row').length <= 1);
    }

    $cfgModal.on('click', '#we-radio-add-btn', function () {
      var index = $cfgModal.find('.we-radio-row').length;
      $('#we-cfg-radio-list').append(_radioStationRowHtml({}, index));
      _renumberRadioRows();
      $cfgModal
        .find('.we-radio-row')
        .last()
        .find('.we-radio-name')
        .trigger('focus');
    });

    $cfgModal.on('click', '.we-radio-remove', function () {
      if ($cfgModal.find('.we-radio-row').length <= 1) return;
      $(this).closest('.we-radio-row').remove();
      _renumberRadioRows();
    });

    _renumberRadioRows();

    function _renumberTimegraphValueRows() {
      $cfgModal.find('.we-timegraph-value-row').each(function (index) {
        $(this).attr('data-timegraph-index', index);
        $(this)
          .find('strong')
          .text(_t('timegraph_value', 'Value') + ' ' + (index + 1));
      });
      $cfgModal
        .find('.we-timegraph-value-remove')
        .prop(
          'disabled',
          $cfgModal.find('.we-timegraph-value-row').length <= 1
        );
    }

    $cfgModal.on('click', '#we-timegraph-add', function () {
      var index = $cfgModal.find('.we-timegraph-value-row').length;
      $('#we-cfg-timegraph-list').append(_timegraphValueRowHtml({}, index));
      _renumberTimegraphValueRows();
      $cfgModal
        .find('.we-timegraph-value-row')
        .eq(index)
        .find('.we-timegraph-value-value')
        .trigger('focus');
    });

    $cfgModal.on('click', '.we-timegraph-value-remove', function () {
      if ($cfgModal.find('.we-timegraph-value-row').length <= 1) return;
      $(this).closest('.we-timegraph-value-row').remove();
      _renumberTimegraphValueRows();
    });

    _renumberTimegraphValueRows();

    $cfgModal.on('click', '#we-cfg-ok-btn', function () {
      var valid = true;
      var existingBlockOptions =
        widgetBlockOptions[widgetId] || _defaultWidgetBlockOptions(item);
      var pendingTitle = '';
      var pendingIconValue = null;
      var hasIconField = false;
      var $hideDataButton = $cfgModal.find('[data-block-option="hide_data"]');
      var pendingBlockOptions = {
        icon: $cfgModal.find('[data-block-option="icon"]').hasClass('active'),
        iconValue: null,
        // Most catalog widgets do not expose a Data control (see
        // _widgetBlockOptionsHtml above) - preserve the value loaded from an
        // existing CONFIG.js for those so a different widget edit cannot
        // silently remove settings still supported elsewhere in Dashticz.
        // Sunrise does expose it: active means the sunrise/sunset time row
        // is visible, so the saved (inverse) hide_data is the button's
        // un-toggled state.
        hide_data: $hideDataButton.length
          ? !$hideDataButton.hasClass('active')
          : existingBlockOptions.hide_data === true,
        last_update: existingBlockOptions.last_update,
        show_title: $cfgModal
          .find('[data-block-option="show_title"]')
          .hasClass('active'),
        customFields: [],
        preservedFields: $.extend(
          {},
          existingBlockOptions.preservedFields || {}
        ),
      };
      // 112 Meldingen and Traffic information have an Update button.
      var $updateButton = $cfgModal.find('[data-block-option="last_update"]');
      if ($updateButton.length)
        pendingBlockOptions.last_update = $updateButton.hasClass('active');
      var customKeys = {};
      $cfgModal.find('.we-custom-field-row').each(function () {
        if (!valid) return;
        var rawField = (
          $(this).find('.we-custom-field-name').val() || ''
        ).trim();
        var rawSetting = (
          $(this).find('.we-custom-field-setting').val() || ''
        ).trim();
        if (!rawField && !rawSetting) return;
        var field = _normaliseCustomFieldName(rawField);
        if (!field || !/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(field)) {
          valid = false;
          $('.we-cfg-message')
            .addClass('text-danger')
            .text(_t('invalid_field', 'Enter a valid Field and Setting.'));
          $(this).find('.we-custom-field-name').trigger('focus');
          return;
        }
        var lowerField = field.toLowerCase();
        if (customKeys[lowerField]) {
          valid = false;
          $('.we-cfg-message')
            .addClass('text-danger')
            .text(
              _t('duplicate_field', 'This field is duplicated or reserved.')
            );
          $(this).find('.we-custom-field-name').trigger('focus');
          return;
        }
        customKeys[lowerField] = true;
        if (lowerField === 'title') {
          pendingTitle = rawSetting;
          return;
        }
        if (lowerField === 'icon' || lowerField === 'image') {
          if (!pendingBlockOptions.icon) {
            if ($(this).hasClass('we-icon-field-row')) return;
            valid = false;
            $('.we-cfg-message')
              .addClass('text-danger')
              .text(
                _t(
                  'icon_requires_checkbox',
                  'Enable Icon before using the icon field.'
                )
              );
            $(this).find('.we-custom-field-name').trigger('focus');
            return;
          }
          if (!rawSetting) {
            valid = false;
            $('.we-cfg-message')
              .addClass('text-danger')
              .text(_t('invalid_field', 'Enter a valid Field and Setting.'));
            $(this).find('.we-custom-field-setting').trigger('focus');
            return;
          }
          if (lowerField === 'image') {
            pendingBlockOptions.customFields.push({
              field: 'image',
              setting: rawSetting,
              value: rawSetting,
            });
            return;
          }
          var generatedIcon = $(this).attr('data-generated-icon') === 'true';
          var initialIcon = String($(this).attr('data-initial-setting') || '');
          if (
            generatedIcon &&
            rawSetting === initialIcon &&
            !existingBlockOptions.iconValue &&
            !_usesExplicitEditorDefaultIcon(item)
          )
            return;
          hasIconField = true;
          pendingIconValue = rawSetting;
          return;
        }
        if (!rawSetting || _isProtectedCustomWidgetProperty(lowerField)) {
          valid = false;
          $('.we-cfg-message')
            .addClass('text-danger')
            .text(
              _isProtectedCustomWidgetProperty(lowerField)
                ? _t('duplicate_field', 'This field is duplicated or reserved.')
                : _t('invalid_field', 'Enter a valid Field and Setting.')
            );
          $(this)
            .find(
              !rawSetting ? '.we-custom-field-setting' : '.we-custom-field-name'
            )
            .trigger('focus');
          return;
        }
        var parsedSetting = _parseCustomSetting(rawSetting);
        if (!parsedSetting.valid) {
          valid = false;
          $('.we-cfg-message')
            .addClass('text-danger')
            .text(_t('invalid_setting', 'Setting contains invalid JSON.'));
          $(this).find('.we-custom-field-setting').trigger('focus');
          return;
        }
        pendingBlockOptions.customFields.push({
          field: field,
          setting: rawSetting,
          value: parsedSetting.value,
        });
      });
      pendingBlockOptions.iconValue = hasIconField ? pendingIconValue : null;
      pendingBlockOptions.customFields.unshift({
        field: 'title',
        setting: pendingTitle,
        value: pendingTitle,
        system: true,
      });
      if (hasIconField) {
        pendingBlockOptions.customFields.splice(1, 0, {
          field: 'icon',
          setting: pendingIconValue,
          value: pendingIconValue,
        });
      }

      // Collect all generic config fields
      var collected = {};
      $cfgModal.find('[data-cfg-key]').each(function () {
        var key = String($(this).data('cfg-key'));
        if ($(this).attr('type') === 'checkbox') {
          collected[key] = $(this).is(':checked') ? 1 : 0;
        } else {
          collected[key] = $(this).val();
        }
      });

      if (widgetId === 'weather') {
        collected.provider = 'openweather';
        widgetConfigs.weather = collected;
      } else if (widgetId === 'calendar') {
        var calendarSources = [];
        var calendarNames = Object.create(null);
        $cfgModal.find('.we-calendar-row').each(function () {
          if (!valid) return;
          var $row = $(this);
          var name = ($row.find('.we-calendar-name').val() || '').trim();
          var url = ($row.find('.we-calendar-url').val() || '').trim();
          var color = String(
            $row.find('.we-calendar-color').attr('data-calendar-color-value') ||
              $row.find('.we-calendar-color').val() ||
              'white'
          );
          if (!name || /^(?:__proto__|prototype|constructor)$/i.test(name)) {
            $('.we-cfg-message')
              .addClass('text-danger')
              .text(
                _t('calendar_name_required', 'Enter a name for every calendar.')
              );
            $row.find('.we-calendar-name').trigger('focus');
            valid = false;
            return;
          }
          if (Object.prototype.hasOwnProperty.call(calendarNames, name)) {
            $('.we-cfg-message')
              .addClass('text-danger')
              .text(
                _t('calendar_duplicate_name', 'Calendar names must be unique.')
              );
            $row.find('.we-calendar-name').trigger('focus');
            valid = false;
            return;
          }
          if (!/^https?:\/\/\S+$/i.test(url)) {
            $('.we-cfg-message')
              .addClass('text-danger')
              .text(
                _t('invalid_calendar_url', 'Enter a valid HTTP(S) ICS URL.')
              );
            $row.find('.we-calendar-url').trigger('focus');
            valid = false;
            return;
          }
          calendarNames[name] = true;
          calendarSources.push({ name: name, ics: url, color: color });
        });
        if (valid && !calendarSources.length) {
          $('.we-cfg-message')
            .addClass('text-danger')
            .text(_t('calendar_needs_source', 'Add at least one calendar.'));
          valid = false;
        }
        if (valid) {
          collected.sources = calendarSources;
          widgetConfigs.calendar = collected;
        }
      } else if (widgetId === 'clock') {
        collected.clockType = $('#we-cfg-clock-type').val() || 'basicclock';
        widgetConfigs.clock = collected;
      } else if (widgetId === 'garbage') {
        widgetConfigs.garbage = collected;
      } else if (widgetId === 'postnl') {
        widgetConfigs.postnl = collected;
      } else if (widgetId === 'hpilo') {
        widgetConfigs.hpilo = collected;
      } else if (widgetId === 'sonarr') {
        widgetConfigs.sonarr = collected;
      } else if (widgetId === 'spotify') {
        widgetConfigs.spotify = collected;
      } else if (widgetId === 'secpanel') {
        widgetConfigs.secpanel = collected;
      } else if (widgetId === 'publictransport') {
        widgetConfigs.publictransport = {
          provider: $('#we-cfg-pt-provider').val() || 'treinen',
          station: ($('#we-cfg-pt-station').val() || '').trim() || 'UT',
        };
      } else if (widgetId === 'trafficinfo') {
        collected.showemptyroadsText =
          (widgetConfigs.trafficinfo || {}).showemptyroadsText || '';
        widgetConfigs.trafficinfo = collected;
      } else if (widgetId === 'alarmmeldingen') {
        var rss = ($('#we-cfg-alarm-rss').val() || '').trim();
        if (!rss || !/^https?:\/\/\S+$/i.test(rss)) {
          $('.we-cfg-message')
            .addClass('text-danger')
            .text(_t('invalid_rss_url', 'Enter a valid HTTP(S) RSS URL.'));
          valid = false;
        } else {
          var alarmSize = parseInt($('#we-cfg-alarm-fontsize').val(), 10);
          widgetConfigs.alarmmeldingen = {
            rss: rss,
            filter: ($('#we-cfg-alarm-filter').val() || '').trim(),
            fontsize:
              alarmSize >= 8 && alarmSize <= 60 ? String(alarmSize) : '',
          };
        }
      } else if (widgetId === 'camera') {
        var cameras = [];
        $cfgModal.find('.we-camera-row').each(function (index) {
          var imageUrl = ($(this).find('.we-camera-image').val() || '').trim();
          var videoUrl = ($(this).find('.we-camera-video').val() || '').trim();
          if (
            !imageUrl ||
            !/^https?:\/\/\S+$/i.test(imageUrl) ||
            (videoUrl && !/^https?:\/\/\S+$/i.test(videoUrl))
          ) {
            $('.we-cfg-message')
              .addClass('text-danger')
              .text(
                _t(
                  'invalid_camera_url_prefix',
                  'Enter valid HTTP(S) URL(s) for camera'
                ) +
                  ' ' +
                  (index + 1) +
                  '.'
              );
            valid = false;
            return false;
          }
          cameras.push({
            title:
              ($(this).find('.we-camera-title').val() || '').trim() ||
              _t('camera', 'Camera') + ' ' + (index + 1),
            imageUrl: imageUrl,
            videoUrl: videoUrl,
          });
        });
        if (valid) widgetConfigs.camera = { cameras: cameras };
      } else if (widgetId === 'map') {
        widgetConfigs.map = collected;
      } else if (widgetId === 'longfonds') {
        widgetConfigs.longfonds = collected;
      } else if (widgetId === 'moon') {
        widgetConfigs.moon = collected;
      } else if (widgetId === 'news') {
        widgetConfigs.news = collected;
      } else if (widgetId === 'iframe') {
        // Validate and store iframe-specific config
        var iframeUrl = ($('#we-cfg-iframe-url').val() || '').trim();
        if (!iframeUrl) {
          $('.we-cfg-message')
            .addClass('text-danger')
            .text(
              _t(
                'invalid_iframe_url',
                'Enter a valid URL for the iframe (e.g. http://192.168.1.x:8080).'
              )
            );
          $('#we-cfg-iframe-url').trigger('focus');
          valid = false;
        } else {
          widgetConfigs.iframe = {
            frameurl: iframeUrl,
            height: (
              $cfgModal.find('[data-cfg-key="iframe_height"]').val() || ''
            ).trim(),
            scrollbars: $cfgModal
              .find('[data-cfg-key="iframe_scrollbars"]')
              .is(':checked')
              ? 1
              : 0,
            scaletofit: (
              $cfgModal.find('[data-cfg-key="iframe_scaletofit"]').val() || ''
            ).trim(),
            aspectratio: (
              $cfgModal.find('[data-cfg-key="iframe_aspectratio"]').val() || ''
            ).trim(),
            forcerefresh: $cfgModal
              .find('[data-cfg-key="iframe_forcerefresh"]')
              .is(':checked')
              ? 1
              : 0,
            refresh:
              (
                $cfgModal.find('[data-cfg-key="iframe_refresh"]').val() || ''
              ).trim() || '300',
          };
        }
      } else if (widgetId === 'xmltvguide') {
        // Validate and store xmltvguide-specific config
        var xmltvUrl = ($('#we-cfg-xmltv-url').val() || '').trim();
        if (!xmltvUrl) {
          $('.we-cfg-message')
            .addClass('text-danger')
            .text(
              _t(
                'invalid_xmltv_url',
                'Enter a valid URL for the XMLTV TV Guide (e.g. http://my-epg-server/guide.xml).'
              )
            );
          $('#we-cfg-xmltv-url').trigger('focus');
          valid = false;
        } else {
          widgetConfigs.xmltvguide = {
            xmltvurl: xmltvUrl,
            channels: (
              $cfgModal.find('[data-cfg-key="xmltv_channels"]').val() || ''
            ).trim(),
            maxitems:
              (
                $cfgModal.find('[data-cfg-key="xmltv_maxitems"]').val() || ''
              ).trim() || '10',
            layout:
              (
                $cfgModal.find('[data-cfg-key="xmltv_layout"]').val() || ''
              ).trim() || '0',
            separator:
              (
                $cfgModal.find('[data-cfg-key="xmltv_separator"]').val() || ''
              ).trim() || '-',
            refresh:
              (
                $cfgModal.find('[data-cfg-key="xmltv_refresh"]').val() || ''
              ).trim() || '3600',
          };
        }
      } else if (widgetId === 'radio') {
        var tracks = [];
        $cfgModal.find('.we-radio-row').each(function (index) {
          var stationName = ($(this).find('.we-radio-name').val() || '').trim();
          var stationFile = ($(this).find('.we-radio-url').val() || '').trim();
          var stationLogo = ($(this).find('.we-radio-logo').val() || '').trim();
          if (!stationName && !stationFile && !stationLogo) return; // skip a fully empty row
          if (!stationFile || !/^https?:\/\/\S+$/i.test(stationFile)) {
            $('.we-cfg-message')
              .addClass('text-danger')
              .text(
                _t(
                  'invalid_radio_url_prefix',
                  'Enter a valid HTTP(S) stream URL for station'
                ) +
                  ' ' +
                  (index + 1) +
                  '.'
              );
            valid = false;
            return false;
          }
          tracks.push({
            track: tracks.length + 1,
            name:
              stationName || _t('radio_station', 'Station') + ' ' + (index + 1),
            file: stationFile,
            logo: stationLogo,
          });
        });
        if (valid && !tracks.length) {
          $('.we-cfg-message')
            .addClass('text-danger')
            .text(
              _t('invalid_radio_no_stations', 'Add at least one radio station.')
            );
          valid = false;
        }
        if (valid) widgetConfigs.radio = { tracks: tracks };
      } else if (widgetId === 'log') {
        widgetConfigs.log = collected;
      } else if (widgetId === 'owm') {
        collected.layout = collected.layout || '11';
        widgetConfigs.owm = collected;
      } else if (widgetId === 'timegraph') {
        var timegraphValues = [];
        $cfgModal.find('.we-timegraph-value-row').each(function (index) {
          if (!valid) return;
          var rowValue = (
            $(this).find('.we-timegraph-value-value').val() || ''
          ).trim();
          var rowIdx = (
            $(this).find('.we-timegraph-value-idx').val() || ''
          ).trim();
          var rowLabel = (
            $(this).find('.we-timegraph-value-label').val() || ''
          ).trim();
          if (!rowValue && !rowIdx && !rowLabel) return; // skip a fully empty row
          if (!rowValue) {
            $('.we-cfg-message')
              .addClass('text-danger')
              .text(
                _t(
                  'timegraph_value_required',
                  'Enter a value (e.g. Temp or NettUsage) for value'
                ) +
                  ' ' +
                  (index + 1) +
                  '.'
              );
            valid = false;
            return;
          }
          timegraphValues.push({
            idx: rowIdx,
            value: rowValue,
            label: rowLabel,
          });
        });
        if (valid) {
          collected.values = timegraphValues;
          widgetConfigs.timegraph = collected;
        }
      }

      if (valid) {
        widgetBlockOptions[widgetId] = pendingBlockOptions;
        selectedWidgets[widgetId] = true;
        _refreshCard(widgetId);
        var applyResult = null;
        if (typeof callbacks.onApply === 'function') {
          applyResult = callbacks.onApply({
            entry: _buildWidgetPayloadEntry(item),
            configSettings: _collectConfigSettings(),
            draft: _widgetEditorDraft(widgetId),
          });
        }
        if (applyResult && typeof applyResult.then === 'function') {
          var $ok = $cfgModal.find('#we-cfg-ok-btn').prop('disabled', true);
          $('.we-cfg-message')
            .removeClass('text-danger')
            .text(_t('saving', 'Saving…'));
          $.when(applyResult)
            .done(hideCfgModal)
            .fail(function (xhr) {
              var message =
                xhr && xhr.responseJSON && xhr.responseJSON.error
                  ? xhr.responseJSON.error
                  : _t('save_failed', 'The widgets could not be saved.');
              $('.we-cfg-message').addClass('text-danger').text(message);
              $ok.prop('disabled', false);
            });
          return;
        }
        hideCfgModal();
      }
    });

    $cfgModal.one('hidden.bs.modal', function () {
      $cfgModal.remove();
      if (typeof callbacks.onClose === 'function') callbacks.onClose();
    });

    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('we-config-popup')
    ).show();
  }

  function _clockOption(value, label, currentClockType) {
    return (
      '<option value="' +
      value +
      '"' +
      (currentClockType === value ? ' selected' : '') +
      '>' +
      label +
      '</option>'
    );
  }

  function _clockPreviewSrc(clockType) {
    var known = [
      'basicclock',
      'stationclock',
      'flipclock',
      'haymanclock',
      'glassclock',
      'miniclock',
    ];
    var type = known.indexOf(clockType) > -1 ? clockType : 'basicclock';
    return 'img/clock-' + type + '.jpg';
  }

  function _ptOption(value, label, currentProvider) {
    return (
      '<option value="' +
      value +
      '"' +
      (currentProvider === value ? ' selected' : '') +
      '>' +
      label +
      '</option>'
    );
  }

  function _attachHandlers() {
    var $modal = $('#widgeteditorpopup');

    $modal.on('click', '.we-config-btn', function (event) {
      event.stopPropagation();
      _openConfigModal(String($(this).data('widget-id')));
    });

    $modal.on('keydown', '.we-config-btn', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        _openConfigModal(String($(this).data('widget-id')));
      }
    });

    $modal.on('click', '.we-widget-card', function (event) {
      if ($(event.target).closest('.we-config-btn').length) return;
      if ($(this).data('special-widget') === 'lms') {
        _openLmsFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'iframe') {
        _openIframeFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'calendar') {
        _openCalendarFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'publictransport') {
        _openPublicTransportFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'timegraph') {
        _openTimegraphFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'xmltvguide') {
        _openXmltvguideFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'camera') {
        _openCameraFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'news') {
        _openNewsFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'graph') {
        _openGraphFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'f1') {
        _openF1FromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'tvgids') {
        _openTvgidsFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'fullykiosk') {
        _openFullykioskFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'carstatus') {
        _openCarstatusFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'weatherinfo') {
        _openWeatherinfoFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'car') {
        _openCarFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'mower') {
        _openMowerFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'toon') {
        _openToonFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'homeconnect') {
        _openHomeconnectFromWidgets();
        return;
      }
      _toggleWidget(String($(this).data('widget-id')));
    });

    $modal.on('keydown', '.we-widget-card', function (event) {
      if ($(event.target).closest('.we-config-btn').length) return;
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      if ($(this).data('special-widget') === 'lms') {
        _openLmsFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'iframe') {
        _openIframeFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'calendar') {
        _openCalendarFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'publictransport') {
        _openPublicTransportFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'timegraph') {
        _openTimegraphFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'xmltvguide') {
        _openXmltvguideFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'camera') {
        _openCameraFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'news') {
        _openNewsFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'graph') {
        _openGraphFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'f1') {
        _openF1FromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'tvgids') {
        _openTvgidsFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'fullykiosk') {
        _openFullykioskFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'carstatus') {
        _openCarstatusFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'weatherinfo') {
        _openWeatherinfoFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'car') {
        _openCarFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'mower') {
        _openMowerFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'toon') {
        _openToonFromWidgets();
        return;
      }
      if ($(this).data('special-widget') === 'homeconnect') {
        _openHomeconnectFromWidgets();
        return;
      }
      _toggleWidget(String($(this).data('widget-id')));
    });

    $modal.on('click', '#we-save-btn', _save);
    $modal.one('hidden.bs.modal', function () {
      $modal.remove();
    });
  }

  function _toggleWidget(id) {
    selectedWidgets[id] = !selectedWidgets[id];
    _refreshCard(id);
  }

  function _refreshCard(id) {
    var selected = !!selectedWidgets[id];
    var $card = $('.we-widget-card[data-widget-id="' + id + '"]');
    $card
      .toggleClass('we-selected', selected)
      .attr('aria-pressed', selected ? 'true' : 'false')
      .find('.we-widget-status')
      .text(
        selected ? _t('added', 'Added') : _t('click_to_add', 'Click to add')
      );
  }

  function _collectConfigSettings() {
    var configSettings = {};
    var configWidgets = {
      weather: [
        'owm_api',
        'owm_city',
        'owm_name',
        'owm_country',
        'owm_lang',
        'owm_days',
        'owm_cnt',
        'owm_min',
        'weather_show_rain',
        'weather_show_description',
        'weather_show_wind',
        'weather_show_gust',
        'weather_icons',
        'use_fahrenheit',
        'use_beaufort',
        'translate_windspeed',
      ],
      garbage: [
        'garbage_company',
        'garbage_icalurl',
        'google_api_key',
        'garbage_calendar_id',
        'garbage_zipcode',
        'garbage_street',
        'garbage_housenumber',
        'garbage_housenumberadd',
        'garbage_maxitems',
        'garbage_maxdays',
        'garbage_width',
        'garbage_row1_fontsize',
        'garbage_row1_color',
        'garbage_row2_fontsize',
        'garbage_row2_color',
        'garbage_use_cors_prefix',
      ],
      sonarr: ['sonarr_url', 'sonarr_apikey', 'sonarr_maxitems'],
      postnl: [
        'postnl_username',
        'postnl_password',
        'dhl_username',
        'dhl_password',
        'dpd_username',
        'dpd_password',
        'postnl_days',
        'postnl_pollminutes',
        'postnl_fontsize',
        'postnl_showdelivered',
        'postnl_iconstyle',
        'postnl_valign',
        'postnl_scene',
        'postnl_scene_transparency',
        'postnl_van_transparency',
        'postnl_date_color',
        'postnl_time_color',
        'postnl_text_color',
        'postnl_carrier_color',
        'postnl_status_color',
      ],
      hpilo: [
        'hpilo_host',
        'hpilo_port',
        'hpilo_username',
        'hpilo_password',
        'hpilo_pollseconds',
        'hpilo_fontsize',
        'hpilo_rows',
        'hpilo_icons',
      ],
      spotify: ['spot_clientid'],
      calendar: ['calendarformat', 'calendarlanguage', 'calendar_maxitems'],
      secpanel: ['security_button_icons'],
      // trafficinfo has no global settings of its own - everything (see
      // _buildWidgetPayloadEntry) is a per-block CONFIG.js property.
      map: ['gm_api', 'gm_zoomlevel', 'gm_latitude', 'gm_longitude'],
      longfonds: ['waqi_city', 'waqi_layout'],
      moon: ['idx_moonpicture'],
      news: ['default_news_url', 'news_scroll_after'],
    };
    Object.keys(configWidgets).forEach(function (id) {
      var cfg = widgetConfigs[id];
      if (!cfg) return;
      configWidgets[id].forEach(function (key) {
        if (typeof cfg[key] !== 'undefined') configSettings[key] = cfg[key];
      });
    });
    if (widgetConfigs.xmltvguide) {
      configSettings.xmltv_url = widgetConfigs.xmltvguide.xmltvurl || '';
      configSettings.xmltv_channels = widgetConfigs.xmltvguide.channels || '';
      configSettings.xmltv_maxitems = widgetConfigs.xmltvguide.maxitems || '10';
      configSettings.xmltv_layout = widgetConfigs.xmltvguide.layout || '0';
      configSettings.xmltv_separator =
        widgetConfigs.xmltvguide.separator || '-';
      configSettings.xmltv_refresh = widgetConfigs.xmltvguide.refresh || '3600';
    }
    return configSettings;
  }

  function _buildWidgetPayloadEntry(item) {
    var entry = {
      id: item.id,
      key: widgetBlockRefs[item.id] || item.blockKey,
    };
    var dimensions = widgetDimensions[item.id] || {};
    entry.width = dimensions.width || item.width;
    // Grid mode sizes a widget via its grid cell (x/y/w/h); writing a pixel
    // height into the block config fights that and breaks content that needs
    // to size itself (iframes, camera images, mobile stacking). Only keep a
    // height that was already explicitly set. Column mode still needs the
    // catalog default to pack columns.
    if (gridMode) {
      if (dimensions.height) entry.height = dimensions.height;
    } else if (dimensions.height || item.height) {
      entry.height = dimensions.height || item.height;
    }

    var blockOptions =
      widgetBlockOptions[item.id] || _defaultWidgetBlockOptions(item);
    if (blockOptions.icon === false) {
      entry.icon = '';
    } else if (blockOptions.iconValue) {
      entry.icon = blockOptions.iconValue;
    }
    entry.hide_data = blockOptions.hide_data === true;
    if (typeof blockOptions.last_update !== 'undefined') {
      entry.last_update = blockOptions.last_update === true;
    }
    if (blockOptions.show_title === false) entry.hide_title = true;
    entry.custom_fields = {};
    Object.keys(blockOptions.preservedFields || {}).forEach(function (field) {
      entry.custom_fields[field] = _encodeCustomSettingValue(
        blockOptions.preservedFields[field]
      );
    });
    var blockTitle = '';
    (blockOptions.customFields || []).forEach(function (row) {
      var field = _normaliseCustomFieldName(row.field);
      if (!field) return;
      if (field === 'title') {
        blockTitle = String(row.setting || '');
        return;
      }
      if (
        field === 'icon' ||
        field === 'c' ||
        _isProtectedCustomWidgetProperty(field)
      )
        return;
      var parsed =
        typeof row.value !== 'undefined'
          ? { valid: true, value: row.value }
          : _parseCustomSetting(row.setting);
      if (parsed.valid) {
        entry.custom_fields[field] = _encodeCustomSettingValue(parsed.value);
      }
    });

    if (item.id === 'garbage') {
      entry.displayTitle = _widgetTitle(item);
      entry.maxitems =
        parseInt(widgetConfigs.garbage.garbage_maxitems, 10) || 4;
      entry.maxdays = parseInt(widgetConfigs.garbage.garbage_maxdays, 10) || 32;
      Object.keys(garbageTileOptions).forEach(function (property) {
        var value = widgetConfigs.garbage[garbageTileOptions[property]];
        if (typeof value === 'undefined' || value === '') return;
        entry[property] = garbageTileSwitches[property]
          ? _garbageSwitch(value)
          : value;
      });
    }
    if (item.id === 'weather') entry.provider = widgetConfigs.weather.provider;
    if (item.id === 'weather' && widgetConfigs.weather) {
      var wcfg = widgetConfigs.weather;
      entry.showRain = Number(wcfg.weather_show_rain) ? 1 : 0;
      entry.showDescription = Number(wcfg.weather_show_description) ? 1 : 0;
      entry.showWind = Number(wcfg.weather_show_wind) ? 1 : 0;
      entry.showGust = Number(wcfg.weather_show_gust) ? 1 : 0;
      entry.icons = wcfg.weather_icons || 'line';
    }
    if (item.id === 'calendar') {
      entry.icalurl = _calendarSourcesObject(_calendarWidgetConfig().sources);
      entry.maxitems =
        parseInt(widgetConfigs.calendar.calendar_maxitems, 10) || 15;
    }
    if (item.id === 'clock') {
      var clockType = widgetConfigs.clock.clockType || 'basicclock';
      entry.clockType = clockType;
      var ccfg = widgetConfigs.clock || {};
      if (clockType !== 'miniclock') {
        if (
          ccfg.scale !== '' &&
          ccfg.scale !== null &&
          typeof ccfg.scale !== 'undefined'
        )
          entry.scale = ccfg.scale;
      }
      if (clockType === 'flipclock') {
        entry.showSeconds = Number(ccfg.showSeconds) ? 1 : 0;
        entry.clockFace = ccfg.clockFace || '24';
      }
      if (clockType === 'stationclock') {
        entry.body = ccfg.body || 'RoundBody';
        entry.dial = ccfg.dial || 'GermanStrokeDial';
        entry.hourhand = ccfg.hourhand || 'PointedHourHand';
        entry.minutehand = ccfg.minutehand || 'PointedMinuteHand';
        entry.secondhand = ccfg.secondhand || 'HoleShapedSecondHand';
        entry.boss = ccfg.boss || 'RedBoss';
        entry.minutehandbehavior =
          ccfg.minutehandbehavior || 'BouncingMinuteHand';
        entry.secondhandbehavior =
          ccfg.secondhandbehavior || 'OverhastySecondHand';
      }
    }
    if (item.id === 'publictransport') {
      entry.station = widgetConfigs.publictransport.station;
      entry.provider = widgetConfigs.publictransport.provider;
    }
    if (item.id === 'camera') {
      var cameras = _cameraWidgetConfig().cameras;
      if (cameras.length === 1) {
        entry.title = cameras[0].title;
        entry.imageUrl = cameras[0].imageUrl;
        if (cameras[0].videoUrl) entry.videoUrl = cameras[0].videoUrl;
      } else {
        entry.cameras = cameras;
      }
    }
    if (item.id === 'alarmmeldingen') {
      entry.rss = widgetConfigs.alarmmeldingen.rss;
      if (widgetConfigs.alarmmeldingen.filter)
        entry.filter = widgetConfigs.alarmmeldingen.filter;
      if (widgetConfigs.alarmmeldingen.fontsize)
        entry.fontsize = Number(widgetConfigs.alarmmeldingen.fontsize);
    }
    if (item.id === 'trafficinfo') {
      // Per-instance: different trafficinfo widgets on different screens
      // may want different distances/locations. maxDistance defaults to
      // 40km; latitude/longitude default to Domoticz's own configured
      // location when left blank.
      var trcfg = widgetConfigs.trafficinfo || {};
      entry.trafficJams = Number(
        typeof trcfg.trafficJams === 'undefined' ? 1 : trcfg.trafficJams
      )
        ? 1
        : 0;
      entry.roadWorks = Number(
        typeof trcfg.roadWorks === 'undefined' ? 1 : trcfg.roadWorks
      )
        ? 1
        : 0;
      entry.results = parseInt(trcfg.results, 10) || 5;
      entry.maxDistance = parseFloat(trcfg.maxDistance) || 40;
      if (trcfg.latitude !== '' && typeof trcfg.latitude !== 'undefined')
        entry.latitude = parseFloat(trcfg.latitude);
      if (trcfg.longitude !== '' && typeof trcfg.longitude !== 'undefined')
        entry.longitude = parseFloat(trcfg.longitude);
      var trSize = parseInt(trcfg.fontsize, 10);
      if (trSize >= 8 && trSize <= 60) entry.fontsize = trSize;
      entry.filter = trcfg.filter === 'roads' ? 'roads' : 'distance';
      entry.road = String(trcfg.road || '').trim();
      // A custom "no announcements" text from CONFIG.js is kept as long as
      // the option stays switched on.
      entry.showemptyroads = Number(trcfg.showemptyroads)
        ? trcfg.showemptyroadsText || true
        : false;
    }
    if (item.id === 'iframe') {
      var icfg = widgetConfigs.iframe || {};
      entry.frameurl = icfg.frameurl || '';
      entry.scrollbars = Number(icfg.scrollbars) === 1;
      if (icfg.height && icfg.height !== '')
        entry.iframeHeight = parseInt(icfg.height, 10) || 400;
      if (icfg.scaletofit && icfg.scaletofit !== '')
        entry.scaletofit = parseInt(icfg.scaletofit, 10) || 0;
      if (icfg.aspectratio && icfg.aspectratio !== '') {
        entry.aspectratio = parseFloat(icfg.aspectratio) || 0;
        delete entry.iframeHeight;
      }
      if (Number(icfg.forcerefresh)) entry.forcerefresh = true;
      if (icfg.refresh && icfg.refresh !== '')
        entry.refresh = parseInt(icfg.refresh, 10) || 300;
    }
    if (item.id === 'xmltvguide') {
      var xcfg = widgetConfigs.xmltvguide || {};
      entry.xmltvurl = xcfg.xmltvurl || '';
      entry.channels =
        xcfg.channels && xcfg.channels !== ''
          ? xcfg.channels
              .split(',')
              .map(function (value) {
                return value.trim();
              })
              .filter(Boolean)
          : [];
      entry.maxitems = parseInt(xcfg.maxitems, 10) || 10;
      entry.layout = parseInt(xcfg.layout, 10) === 1 ? 1 : 0;
      entry.separator = xcfg.separator || '-';
      entry.refresh = parseInt(xcfg.refresh, 10) || 3600;
    }
    if (item.id === 'radio') {
      // Same shape as a hand-written _STREAMPLAYER_TRACKS entry, written onto
      // the block itself as blocks['streamplayer'].tracks. getBlockConfig
      // (dashticz.js) merges the block over DT_streamplayer's defaultCfg, so
      // this take precedence over any legacy _STREAMPLAYER_TRACKS global.
      entry.tracks = (widgetConfigs.radio || {}).tracks || [];
    }
    if (item.id === 'log') {
      var lgcfg = widgetConfigs.log || {};
      if (
        typeof lgcfg.scrolltimeout !== 'undefined' &&
        lgcfg.scrolltimeout !== ''
      ) {
        entry.scrolltimeout = parseInt(lgcfg.scrolltimeout, 10);
      }
      entry.ascending = Number(lgcfg.ascending) !== 0;
      // maxitems stays unset unless explicitly configured, so an untouched
      // Domoticz log widget keeps showing every line (and its scrollbar).
      if (lgcfg.maxitems && lgcfg.maxitems !== '') {
        entry.maxitems = parseInt(lgcfg.maxitems, 10) || 0;
      }
      // logHeight/aspectratio stay unset unless explicitly configured, so an
      // untouched Domoticz log widget keeps Dashticz's automatic sizing.
      if (lgcfg.height && lgcfg.height !== '')
        entry.logHeight = parseInt(lgcfg.height, 10) || 0;
      if (lgcfg.aspectratio && lgcfg.aspectratio !== '') {
        entry.aspectratio = parseFloat(lgcfg.aspectratio) || 0;
        delete entry.logHeight;
      }
    }
    if (item.id === 'owm') {
      var owcfg = widgetConfigs.owm || {};
      // apikey/city/country are only added to the block when the user filled
      // them in, so an untouched widget keeps using DT_owmwidget's own
      // config['owm_api']/owm_city/owm_country fallback (js/components/owmwidget.js).
      if (owcfg.apikey && owcfg.apikey !== '') entry.apikey = owcfg.apikey;
      entry.layout = parseInt(owcfg.layout, 10) || 11;
      if (owcfg.city && owcfg.city !== '') entry.city = owcfg.city;
      if (owcfg.country && owcfg.country !== '') entry.country = owcfg.country;
    }
    if (item.id === 'timegraph') {
      var tgcfg2 = widgetConfigs.timegraph || {};
      if (tgcfg2.idx && tgcfg2.idx !== '') entry.idx = parseInt(tgcfg2.idx, 10);
      if (tgcfg2.duration && tgcfg2.duration !== '')
        entry.duration = parseInt(tgcfg2.duration, 10);
      if (tgcfg2.height && tgcfg2.height !== '')
        entry.timegraphHeight = String(tgcfg2.height);
      if (tgcfg2.xTicks && tgcfg2.xTicks !== '')
        entry.xTicks = parseInt(tgcfg2.xTicks, 10);
      if (tgcfg2.yTicks && tgcfg2.yTicks !== '')
        entry.yTicks = parseInt(tgcfg2.yTicks, 10);
      entry.xLabels = Number(tgcfg2.xLabels) !== 0;
      if (tgcfg2.animation && tgcfg2.animation !== '')
        entry.animation = parseInt(tgcfg2.animation, 10);
      if (
        tgcfg2.lineTension !== '' &&
        typeof tgcfg2.lineTension !== 'undefined'
      ) {
        entry.lineTension = parseFloat(tgcfg2.lineTension);
      }
      if (
        tgcfg2.pointRadius !== '' &&
        typeof tgcfg2.pointRadius !== 'undefined'
      ) {
        entry.pointRadius = parseInt(tgcfg2.pointRadius, 10);
      }
      // A values row without its own idx uses the block's main idx (see
      // DT_timegraph.run in js/components/timegraph.js). Rows are written as
      // plain strings when none of them use a custom idx/label, matching the
      // simplest documented syntax (values: ['NettUsage']); otherwise the
      // full {idx, value, label} object form is used so per-value overrides work.
      var tgValues = (tgcfg2.values || []).filter(function (row) {
        return row && row.value;
      });
      var needsObjectForm = tgValues.some(function (row) {
        return row.idx || row.label;
      });
      entry.values = tgValues.map(function (row) {
        if (!needsObjectForm) return row.value;
        var valueEntry = { value: row.value };
        if (row.idx) valueEntry.idx = parseInt(row.idx, 10);
        if (row.label) valueEntry.label = row.label;
        return valueEntry;
      });
    }
    if (String(blockTitle == null ? '' : blockTitle).trim())
      entry.title = String(blockTitle == null ? '' : blockTitle).trim();
    return entry;
  }

  function _widgetEditorDraft(widgetId) {
    return {
      widgetConfig: $.extend(true, {}, widgetConfigs[widgetId] || {}),
      blockOptions: $.extend(
        true,
        {},
        widgetBlockOptions[widgetId] || _defaultWidgetBlockOptions()
      ),
    };
  }

  // The page is not reloaded after a save from the Layout Editor. Without this,
  // a next save there would send the old options of the Garbage tile again.
  function _rememberGarbageTile(payload, result) {
    if (typeof blocks === 'undefined') return;
    payload.forEach(function (entry, index) {
      if (entry.id !== 'garbage') return;
      var key = (result && result.blockKeys && result.blockKeys[index]) || '';
      if (!key) return;
      var definition = $.extend({}, blocks[key] || blocks[entry.key]);
      Object.keys(garbageTileOptions)
        .concat('maxitems', 'maxdays')
        .forEach(function (property) {
          if (typeof entry[property] !== 'undefined') {
            definition[property] = entry[property];
          }
        });
      blocks[key] = definition;
    });
  }

  function _saveConfigOnly() {
    var payload = [];
    catalog.forEach(function (item) {
      if (!selectedWidgets[item.id]) return;
      payload.push(_buildWidgetPayloadEntry(item));
    });
    return $.getJSON(settings['dashticz_php_path'] + 'info.php?get=csrf').then(
      function (data) {
        return _postWidgetData(
          'js/savewidgets.php',
          {
            widgets: payload,
            settings: _collectConfigSettings(),
            screen: _activeScreenPayload(),
            blocksOnly: true,
            gridMode: gridMode,
          },
          data.token
        ).then(function (result) {
          _rememberGarbageTile(payload, result);
          return result;
        });
      }
    );
  }

  /* When this popup opened while the Layout Editor was already active, a
     Save that only checks NEW widgets (nothing existing deselected) is
     handed off to that editor's own in-memory session instead of
     persisting immediately - see DashticzLayoutEditor.addPendingItems().
     Returns true when handled: the popup is closed and the caller's
     normal save must not also run. Each newly added widget starts with
     catalog defaults rather than whatever was just typed into its config
     form here; the Layout Editor's own Save persists those defaults, and
     the widget's own gear-icon config (already working without closing
     the editor) is how its settings get filled in afterwards. */
  function _graftIntoLayoutEditor() {
    if (
      typeof DashticzLayoutEditor === 'undefined' ||
      !DashticzLayoutEditor.isActive ||
      !DashticzLayoutEditor.isActive() ||
      !DashticzLayoutEditor.addPendingItems
    ) {
      return false;
    }

    var stillSelected = layoutEditorBaseline.every(function (id) {
      return selectedWidgets[id];
    });
    if (!stillSelected) return false;

    var newWidgetIds = Object.keys(selectedWidgets).filter(function (id) {
      return selectedWidgets[id] && layoutEditorBaseline.indexOf(id) === -1;
    });
    if (!newWidgetIds.length) return false;

    var entries = newWidgetIds.map(function (id) {
      var catalogItem =
        catalog.filter(function (item) {
          return item.id === id;
        })[0] || {};
      return {
        kind: 'widget',
        widgetId: id,
        name: catalogItem.title || id,
        width: catalogItem.width || 3,
        gridDefaultSize: catalogItem.gridDefaultSize || DEFAULT_GRID_SIZE,
        icon: catalogItem.icon,
      };
    });

    DashticzLayoutEditor.addPendingItems(entries);
    _closeModalWithoutSaving();
    return true;
  }

  function _closeModalWithoutSaving() {
    _hideModal(document.getElementById('widgeteditorpopup'));
  }

  /* Close a popup after one of its own actions (OK, Save, Back, ...).
     Bootstrap's Modal.hide() is silently ignored while a modal is still
     opening (its fade-in), so an action handled right after a popup opened
     did its work but left the popup open, and anything waiting for its
     'hidden.bs.modal' (the parent editor, a child popup) never ran. Such a
     modal is now hidden as soon as it has finished opening; at any other
     moment this is exactly Modal.hide(). Bootstrap's own close paths
     (Cancel/X, Escape, backdrop) are left unchanged. Kept per file, like
     deviceeditor.js's copy, so no editor depends on another cached script. */
  function _hideModal(element) {
    var modal =
      element &&
      window.bootstrap &&
      window.bootstrap.Modal.getInstance(element);
    if (!modal) return;
    if (modal._isShown === true && modal._isTransitioning === true) {
      $(element).one('shown.bs.modal', function () {
        modal.hide();
      });
      return;
    }
    modal.hide();
  }

  function _save() {
    if (layoutEditorBaseline && _graftIntoLayoutEditor()) return;
    if (
      selectedWidgets.calendar &&
      widgetConfigs.calendar &&
      _calendarWidgetConfig().sources.some(function (source) {
        return !source.name || !/^https?:\/\/\S+$/i.test(source.ics || '');
      })
    ) {
      $('.we-message')
        .addClass('text-danger')
        .text(
          _t(
            'calendar_needs_url',
            'Enter a valid HTTP(S) ICS URL for Calendar.'
          )
        );
      return;
    }
    if (
      selectedWidgets.camera &&
      (!_cameraWidgetConfig().cameras.length ||
        _cameraWidgetConfig().cameras.some(function (camera) {
          return (
            !/^https?:\/\/\S+$/i.test(camera.imageUrl || '') ||
            (camera.videoUrl && !/^https?:\/\/\S+$/i.test(camera.videoUrl))
          );
        }))
    ) {
      $('.we-message')
        .addClass('text-danger')
        .text(
          _t(
            'camera_needs_url',
            'Enter a valid image URL for Cameras in its settings.'
          )
        );
      return;
    }
    // Validate that a URL has been configured for the iframe widget
    if (selectedWidgets.iframe && !widgetConfigs.iframe.frameurl) {
      $('.we-message')
        .addClass('text-danger')
        .text(
          _t(
            'iframe_needs_url',
            'Enter a URL for the iFrame widget in its settings.'
          )
        );
      return;
    }
    // Validate that a URL has been configured for the xmltvguide widget
    if (selectedWidgets.xmltvguide && !widgetConfigs.xmltvguide.xmltvurl) {
      $('.we-message')
        .addClass('text-danger')
        .text(
          _t(
            'xmltvguide_needs_url',
            'Enter an XMLTV URL for the TV Guide widget in its settings.'
          )
        );
      return;
    }

    var configSettings = _collectConfigSettings();

    var payload = [];
    catalog.forEach(function (item) {
      if (!selectedWidgets[item.id]) return;
      payload.push(_buildWidgetPayloadEntry(item));
    });

    var $save = $('#we-save-btn')
      .prop('disabled', true)
      .text(_t('saving', 'Saving…'));
    $('.we-message').removeClass('text-danger').text('');
    var screenNumber = _activeScreenPayload();

    $.getJSON(settings['dashticz_php_path'] + 'info.php?get=csrf')
      .then(function (data) {
        var token = data.token;
        return _postWidgetData(
          'js/savewidgets.php',
          {
            widgets: payload,
            settings: configSettings,
            screen: screenNumber,
            blocksOnly: gridMode,
            gridMode: gridMode,
          },
          token
        ).then(function (widgetResult) {
          var widgetRefs = {};
          var widgetWidths = {};
          payload.forEach(function (entry, index) {
            widgetRefs[entry.id] = widgetResult.blockKeys[index];
            widgetWidths[entry.id] = entry.width;
          });

          var includedWidgets = {};
          if (gridMode) {
            var occupied = layoutOrder.map(function (item) {
              return item.grid;
            });
            var gridItems = [];
            layoutOrder.forEach(function (item) {
              if (_isManagedLayoutItem(item)) {
                if (!selectedWidgets[item.widgetId]) return;
                includedWidgets[item.widgetId] = true;
                gridItems.push({
                  ref: widgetRefs[item.widgetId] || item.ref,
                  grid: $.extend({}, item.grid),
                });
                return;
              }
              gridItems.push({
                ref: item.ref,
                grid: $.extend({}, item.grid),
              });
            });
            payload.forEach(function (entry) {
              if (includedWidgets[entry.id]) return;
              var catalogItem =
                catalog.filter(function (c) {
                  return c.id === entry.id;
                })[0] || {};
              // Grid defaults are direct cell counts, independent of classic
              // 12-column widths and pixel heights. Individual widgets can
              // still override the shared 6x6 fallback (for example log 8x8).
              var gridDefault =
                catalogItem.gridDefaultSize || DEFAULT_GRID_SIZE;
              var width = Math.max(
                1,
                Math.min(gridConfig.gridColumns, gridDefault.width)
              );
              var height = Math.max(1, gridDefault.height);
              var position = _firstFreeGridPosition(occupied, width, height);
              occupied.push(position);
              gridItems.push({
                ref: widgetRefs[entry.id],
                grid: position,
              });
            });
            return _postWidgetData(
              'js/savegridlayout.php',
              {
                items: gridItems,
                screen: screenNumber,
                gridColumns: gridConfig.gridColumns,
                rowHeight: gridConfig.rowHeight,
                // Only pin these explicitly on the screen when they diverge
                // from the dashboard-wide default (see the matching comment
                // in layouteditor.js's _buildSavePayloads).
                pinGridColumns:
                  gridConfig.gridColumns !== _defaultGridColumns(),
                pinRowHeight: gridConfig.rowHeight !== _defaultRowHeight(),
                gap: gridConfig.gap,
                mobileLayout: gridConfig.mobileLayout,
              },
              token
            );
          }
          var layoutItems = [];
          layoutOrder.forEach(function (item) {
            if (_isManagedLayoutItem(item)) {
              if (!selectedWidgets[item.widgetId]) return;
              includedWidgets[item.widgetId] = true;
              var widgetEntry = {
                ref: widgetRefs[item.widgetId],
                width: widgetWidths[item.widgetId],
              };
              var widgetDims = widgetDimensions[item.widgetId] || {};
              if (widgetDims.height) widgetEntry.height = widgetDims.height;
              layoutItems.push(widgetEntry);
              return;
            }
            var deviceEntry = { ref: item.ref, width: item.width };
            if (item.height) deviceEntry.height = item.height;
            layoutItems.push(deviceEntry);
          });

          payload.forEach(function (entry) {
            if (includedWidgets[entry.id]) return;
            var newEntry = {
              ref: widgetRefs[entry.id],
              width: entry.width,
            };
            if (entry.height) newEntry.height = entry.height;
            layoutItems.push(newEntry);
          });

          return _postWidgetData(
            'js/savelayout.php',
            { items: layoutItems, screen: screenNumber },
            token
          );
        });
      })
      .done(function () {
        $save
          .removeClass('btn-primary')
          .addClass('btn-success')
          .text(_t('saved', 'Saved'));
        setTimeout(function () {
          window.location.reload();
        }, 700);
      })
      .fail(function (xhr) {
        var message =
          xhr.responseJSON && xhr.responseJSON.error
            ? xhr.responseJSON.error
            : _t('save_failed', 'The widgets could not be saved.');
        $('.we-message').addClass('text-danger').text(message);
        $save.prop('disabled', false).text(_t('save', 'Save'));
      });
  }

  function _postWidgetData(url, payload, token) {
    return $.ajax({
      url: configEditorUrl(url),
      method: 'POST',
      contentType: 'application/json',
      data: JSON.stringify(payload),
      dataType: 'json',
      headers: { 'X-Dashticz-CSRF': token },
    });
  }

  function _esc(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  return {
    open: open,
    openConfig: openConfig,
    openLayoutConfig: openLayoutConfig,
  };
})();

//# sourceURL=js/widgeteditor.js
