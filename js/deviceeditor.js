/* global Domoticz settings columns columns_standby blocks blocktypes screens standby_screen DashticzScreenSwitcher standbyActive language getBlockTypesBlock DashticzLayoutEditor DashticzDeviceRules DT_function b64_to_utf8 DT_lms_api DT_simpleblock DashticzWidgetEditor _PHP_INSTALLED config configEditorUrl widgetEditorTranslations */
// eslint-disable-next-line no-unused-vars
var DashticzDeviceEditor = (function () {
  'use strict';

  /* ── state ──────────────────────────────────────────────────── */
  /* Composite keys: '493' for plain devices, '1298_1' for sub-devices */
  var managedDevices = []; // composite keys managed by the device editor
  var managedOrder = []; // device:<ck> and widget:<id> in screen order
  var managedWidgets = {}; // order key -> widget metadata
  var managedSpecials = {}; // order key -> dummy/title block metadata

  /* Special-block kind groupings shared by _specialFromReference(),
     _showConfigPopup() and _buildDevicePayload() below. Centralizing
     these here means adding another repeatable special (see the iFrame/
     Calendar/Public transport/Timegraph/TV Guide additions for the
     pattern - each is a `kind:'special'` entry in managedSpecials, same
     mechanism as Group/HTML Block/LMS) touches one array per grouping
     instead of a hand-duplicated `kind === 'x' || kind === 'y' || ...`
     chain repeated at every call site - less code to keep in sync, and
     far less likely to conflict with a concurrent branch adding a
     different kind to the same chain. */

  // No real Domoticz-device idx of their own (a plain numeric idx would
  // be meaningless for these). 'group' is handled separately just below
  // its own idx is optional-but-real; 'custom'/'dummy'/'timegraph' keep
  // their real parsed idx.
  var IDX_LESS_SPECIAL_KINDS = DT_function.widgetKinds('idxLess');

  // Title is optional (blank is fine) rather than required.
  var TITLE_OPTIONAL_SPECIAL_KINDS = DT_function.widgetKinds('titleOptional');

  // No Dial/Bar/Slider visual mode of their own, and only Icon/Last
  // update/Title among the Device Config display options (no Data/
  // Switch) - every special except a plain dummy/custom device.
  var NO_DIAL_SPECIAL_KINDS = DT_function.widgetKinds('noDial');
  var HEIGHT_EDITABLE_KINDS = ['camera', 'iframe', 'timegraph'];

  // _buildDevicePayload()'s shared "just Icon + Last update (+ Group's
  // own optional idx)" branch - a subset of NO_DIAL_SPECIAL_KINDS
  // excluding Timegraph/LMS, which need their own dedicated payload
  // branches (a required idx + explicit type for Timegraph, several
  // dedicated connection fields for LMS) despite sharing the same popup
  // option set. Graph fits here too - like html/iframe/calendar its
  // required data (the devices array, plus graph/legend/groupBy) rides
  // through custom_fields instead of a dedicated top-level property.
  var SIMPLE_ICON_PAYLOAD_KINDS = DT_function.widgetKinds('simpleIconPayload');
  var deviceNames = {}; // composite key -> device name
  var deviceWidths = {}; // composite key -> block width (1..12)
  var deviceHeights = {}; // composite key -> optional block height
  var deviceTitles = {}; // composite key -> optional title override
  var deviceOptions = {}; // composite key -> icon/hide_data/last_update/switch
  var deviceRefs = {}; // composite key -> exact block reference on the active screen
  var deviceTitleVisible = {}; // composite key -> title shown/hidden
  var deviceCustomFields = {}; // composite key -> editable extra CONFIG.js fields
  var devicePreservedFields = {}; // hidden CONFIG.js fields (for example c) that must survive saves
  var widgetWidths = {}; // widget order key -> block width (1..12)
  var widgetHeights = {}; // widget order key -> optional block height
  var widgetTitles = {}; // widget order key -> optional title override
  var widgetOptions = {}; // widget order key -> icon/hide_data/last_update
  var widgetTitleVisible = {}; // widget order key -> title shown/hidden
  var pendingWidgetSettings = {}; // full Widget Config settings edited from Device Editor
  var editorMode = 'devices'; // devices, dummy or title
  // Only true when open() (the Add items tile menu's "Add device" tile) is
  // the current opener - openConfig()/openSpecial() build the same modal
  // from a different entry point (a tile's own gear icon, no tile menu to
  // return to), so their Back button must stay off.
  var openedFromAddMenu = false;
  var gridMode = false;
  var gridConfig = null;
  var gridPositions = {}; // order key -> {x,y,w,h}
  var gridRefs = {}; // order key -> block reference
  var gridExtras = []; // non-device/widget blocks
  var columnExtras = []; // classic screens: blocks the editor does not manage
  var DEFAULT_GRID_WIDTH = 6;
  var DEFAULT_GRID_HEIGHT = 6;
  var TITLE_GRID_HEIGHT = 2;
  var SEPARATOR_DEFAULT_ICON = 'fas fa-divide';
  var customImageListPromise = null;
  // Snapshot of managedOrder taken when this popup opened, only while the
  // Layout Editor was already open underneath it. Used by _save() to graft
  // newly added devices/widgets/separators into that still-open editor
  // instead of persisting immediately and reloading (see
  // _graftIntoLayoutEditor). Null whenever the Layout Editor isn't active.
  var layoutEditorBaseline = null;
  var layoutEditorBaselineState = null; // _graftSignature() when the editor opened
  // Devices present on the screen when this popup opened (idx/subidx/
  // reference, from managedOrder/deviceRefs before the user made any
  // changes). _save() diffs this against the final managedOrder to find
  // devices actually removed in this session, so their saved Device
  // Rules can be deleted too - otherwise a device toggled off then back
  // on later (same idx) silently comes back with its old Automation
  // config, since this save flow only rewrites CONFIG.js, never the
  // separate DashticzDeviceRulesConfig store in custom.js.
  var openDeviceEntries = [];

  function _translations() {
    var configured =
      typeof language !== 'undefined' &&
      language.settings &&
      language.settings.deviceeditor
        ? language.settings.deviceeditor
        : {};
    return $.extend(
      {
        editor_title: 'Device Editor',
        configured_items: 'Devices and widgets in Dashticz',
        empty_items: 'No devices or widgets configured in Dashticz.',
        add_item: 'Add device or block',
        select_item: 'Select a device or block',
        dummy_device: 'Dummy device',
        title_block: 'Title',
        enter_idx: 'Enter IDX',
        enter_title: 'Enter title',
        invalid_idx: 'Enter a valid positive IDX.',
        invalid_title: 'Enter a title.',
        width: 'Width',
        title: 'Title',
        display_options: 'Display options',
        icon: 'Icon',
        image: 'Image',
        hide_data: 'Hide data',
        last_update: 'Last update',
        switch: 'Switch',
        reverseicon: 'Reverse',
        reverseicon_help:
          'Reverse the dimming: show the icon or image at full strength when Off and dimmed when On.',
        dial: 'Dial',
        dial_hint:
          'Dial type selected. Set the remaining dial options (color, min/max, subtype, values, etc.) manually via Custom fields below.',
        dial_hint_link: 'Dial documentation',
        dial_bar: 'Bar',
        dial_barsteps: 'Steps',
        dial_barsteps_help:
          'Number of segments the Bar is divided into (default 10).',
        invalid_barsteps: 'Enter a positive number of steps.',
        compact_selector: 'Compact',
        compact_icons: 'Icon per level',
        compact_icon_auto: 'Automatic',
        compact_icon_custom: 'Custom Font Awesome class...',
        compact_selector_help:
          'Show the title and the three level buttons (for example Open/Half/Closed) on one line, as small icon buttons. Only applies to selectors with exactly three levels.',
        text_style: 'Text',
        config_height: 'Height (px)',
        config_height_help:
          'Block height in pixels (50-2000). Leave empty for the default height. Not used on a grid screen: resize the block in the Layout Editor there.',
        text_fontsize_title: 'Title size',
        text_fontsize_value: 'Value size',
        text_align: 'Horizontal',
        text_valign: 'Vertical',
        text_valign_top: 'Top',
        text_valign_middle: 'Middle',
        text_valign_bottom: 'Bottom',
        text_align_default: 'Theme default',
        text_align_left: 'Left',
        text_align_center: 'Center',
        text_align_right: 'Right',
        text_style_help:
          'Font sizes in pixels. Empty fields and Theme default use the selected theme (or the base style); values set here override it for this block only.',
        show_title: 'Title',
        device_config: 'Device Config',
        widget_config: 'Widget Config',
        configure: 'Configure',
        custom_fields: 'Custom fields',
        custom_fields_help:
          'Field and Setting are written as typed block parameters in CONFIG.js.',
        custom_images: 'Custom images',
        loading_images: 'Loading images…',
        no_custom_images: 'No custom images found.',
        custom_images_error: 'Unable to load custom images.',
        custom_devices: 'Custom devices',
        slide_button: 'Slide button',
        slide_button_name: 'Button name',
        slide_button_name_help: 'Used as the blocks[...] key in CONFIG.js.',
        slide_button_key: 'Key',
        slide_button_title: 'Title',
        slide_button_screen: 'Screen',
        slide_button_icon: 'Icon',
        slide_button_full_image:
          'Full-width image (fills the block, e.g. a webcam or radar image)',
        invalid_slide_button_name: 'Enter a valid unique button name.',
        invalid_slide_target: 'Enter a valid positive screen number.',
        custom_device_name: 'Device name',
        custom_device_name_help: 'Used as the blocks[...] key in CONFIG.js.',
        custom_device_idx: 'IDX',
        custom_device_idx_help:
          "Domoticz device idx, 's<idx>' for a group or scene (e.g. s3), or 'v<idx>' for a Domoticz variable (e.g. v3).",
        custom_device_title: 'Title',
        custom_device_options: 'Device options',
        custom_device_values_help: 'For arrays or objects, enter valid JSON.',
        invalid_custom_device_name: 'Enter a valid unique device name.',
        multi_device: 'Multi Device',
        multi_device_name: 'Device name',
        multi_device_name_help: 'Used as the blocks[...] key in CONFIG.js.',
        multi_device_idx: 'Main IDX',
        multi_device_idx_help:
          'Used by every value row below that does not set its own IDX.',
        multi_device_title: 'Title',
        multi_device_values: 'Values',
        multi_device_values_help:
          'Combine values from the main device and/or other devices in one block.',
        multi_device_row_idx: 'IDX (optional)',
        multi_device_row_value: 'Value, e.g. <Usage>',
        add_value_row: 'Add value',
        remove_value_row: 'Remove value',
        invalid_multi_device_name: 'Enter a valid unique device name.',
        invalid_value_row:
          'Enter a value placeholder (e.g. <Usage>) for every row.',
        group_block: 'Group',
        group_name: 'Group name',
        group_name_help: 'Used as the blocks[...] key in CONFIG.js.',
        group_idx: 'Group/Scene IDX',
        group_idx_help:
          'Optional. Domoticz group or scene ID whose devices are grouped.',
        group_devices: 'Devices',
        group_devices_help:
          'Comma-separated Domoticz device IDs to group (used when IDX is empty).',
        group_title: 'Title',
        invalid_group_name: 'Enter a valid unique group name.',
        invalid_group_devices:
          'Enter a Group/Scene IDX or at least one valid device ID.',
        cluster_block: 'Cluster',
        cluster_name: 'Cluster name',
        cluster_name_help: 'Used as the blocks[...] key in CONFIG.js.',
        cluster_title: 'Title',
        cluster_devices: 'Devices',
        cluster_devices_help:
          'Pick a device and click + to add it to the cluster. Each device gets its own on/off toggle.',
        cluster_devices_help_temperature:
          'Pick a device and click + to add it to the cluster. Each device shows its own temperature reading.',
        cluster_devices_help_other:
          "Pick a device and click + to add it to the cluster. Only devices that are neither a switch nor a temperature sensor are listed; each row shows the device's own value.",
        cluster_no_devices: 'No devices added yet.',
        cluster_row_name:
          'Custom name for this row (leave empty to use the device name).',
        cluster_usage: 'Consumption',
        cluster_usage_none: '— No consumption —',
        cluster_mode: 'Row type',
        cluster_mode_switch: 'Switch',
        cluster_mode_temperature: 'Temperature',
        cluster_mode_other: 'Other',
        cluster_mode_locked_help:
          "Row type can't be changed after the cluster has been saved.",
        cluster_switch_scale: 'Switch size',
        cluster_switch_scale_help:
          'Scale factor for the on/off toggle (e.g. 1.5 for 150%). Leave empty for the default size.',
        cluster_font_size: 'Font size (px)',
        cluster_font_size_help:
          'Font size of the whole cluster in pixels (8-60). Leave empty for the default size.',
        cluster_icon: 'Icon for this row',
        cluster_icon_none: 'None',
        cluster_icon_auto: 'Automatic',
        invalid_cluster_name: 'Enter a valid unique cluster name.',
        invalid_cluster_devices: 'Add at least one device.',
        html_block: 'HTML Block',
        html_block_name: 'Block name',
        html_block_name_help: 'Used as the blocks[...] key in CONFIG.js.',
        html_block_file: 'HTML file',
        html_block_file_help:
          'Filename in the custom/ folder, e.g. widget.html.',
        html_block_title: 'Title',
        html_block_border: 'Margin',
        invalid_html_block_name: 'Enter a valid unique block name.',
        invalid_html_block_file:
          'Enter a valid html filename (relative to custom/).',
        lms_block: 'Lyrion Music Server',
        lms_title: 'Title',
        lms_server: 'Server / IP',
        lms_port: 'Port',
        lms_username: 'Username',
        lms_password: 'Password',
        lms_credentials_help:
          'Only needed when Lyrion Music Server authentication is enabled.',
        lms_test_connection: 'Test connection',
        lms_testing_connection: 'Connecting…',
        lms_connection_ok: 'Connected to Lyrion Music Server',
        lms_players_found: 'player(s) found',
        lms_connection_failed: 'Unable to connect to Lyrion Music Server',
        lms_auth_failed: 'Authentication failed',
        lms_no_players: 'No LMS players found',
        lms_player: 'Player',
        lms_player_placeholder: 'Test the connection to list players',
        lms_refresh_interval: 'Refresh interval',
        lms_hide_when_off: 'Hide block when player is off',
        lms_visualizer: 'Moving background',
        lms_visualizer_none: 'None',
        lms_visualizer_lines: 'Thin lines',
        lms_visualizer_led: 'LED equalizer',
        lms_visualizer_neon: 'Neon bars',
        lms_visualizer_mirror: 'Mirrored bars',
        lms_visualizer_dots: 'Dots',
        lms_visualizer_caps: 'Jumping dashes',
        lms_visualizer_curve: 'Spectrum line',
        lms_visualizer_center: 'Bass in the middle',
        lms_visualizer_waves: 'Waving lines',
        lms_visualizer_speed: 'Speed (%)',
        lms_visualizer_speed_help: '10-300. Default: 100. Lower is slower.',
        lms_visualizer_brightness: 'Brightness (%)',
        lms_visualizer_brightness_help: '10-100. Default: 35.',
        lms_visualizer_bars: 'Number of bars',
        lms_visualizer_bars_help: '12-48. Default: 28. More is finer.',
        lms_visualizer_colors: 'Green, yellow and red',
        lms_player_controls: 'Player controls',
        lms_layout: 'Layout',
        lms_layout_1: 'Layout 1 (now playing)',
        lms_layout_2: 'Layout 2 (switches and favorites)',
        invalid_lms_server: 'Enter the Lyrion Music Server address.',
        invalid_lms_port: 'Enter a valid port (1-65535).',
        invalid_lms_player: 'Test the connection and select a player.',
        seconds: 'seconds',
        separator: 'Separator',
        icon_requires_checkbox: 'Enable Icon before using the icon field.',
        field: 'Field',
        setting: 'Setting',
        add_field: 'Add field',
        remove_field: 'Remove field',
        invalid_field: 'Enter a valid Field and Setting.',
        duplicate_field: 'This field is duplicated or reserved.',
        invalid_setting: 'Setting contains invalid JSON.',
        cancel: 'Cancel',
        ok: 'OK',
        remove: 'Remove block',
        close: 'Close',
        save: 'Save',
        saving: 'Saving…',
        saved: 'Saved!',
        drag_to_reorder: 'Drag to reorder',
        widget: 'Widget',
        widget_prefix: 'Widget -',
        managed_widget: 'Remove this widget from the Widgets menu',
        select_aria: 'Select device to add',
        column_width: 'Column width (1-12)',
        add_device: 'Add device',
        save_failed: 'Devices could not be saved automatically.',
        error_prefix: 'Error:',
      },
      configured
    );
  }

  /* ── public API ─────────────────────────────────────────────── */
  function open() {
    editorMode = 'devices';
    openedFromAddMenu = true;
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _buildAndShowModal();
  }

  function openSpecial(kind) {
    editorMode = kind === 'title' ? 'title' : 'dummy';
    openedFromAddMenu = false;
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _buildAndShowModal();
  }

  /** Open Device Config directly for a rendered block while retaining the
   * normal Device Editor as the save parent shown after the config popup closes. */
  function openConfig(reference) {
    editorMode = 'devices';
    openedFromAddMenu = false;
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    // preserveDeviceState=true, matching openLayoutConfig() below: without
    // it, _init() wipes managedSpecials entirely on every call, so editing
    // the same special block (e.g. an LMS block's Text style fields) twice
    // in one session re-derived the second popup's fields from the stale
    // client-side blocks[] snapshot from page load - silently reverting to
    // whatever was saved before this session, not the first edit just made.
    _init(true);

    var prepared = _prepareManagedDeviceState();
    var orderKey = '';
    var special = _specialFromReference(reference);
    if (special && managedSpecials[special.orderKey]) {
      orderKey = special.orderKey;
    } else {
      var definition =
        typeof reference === 'string' &&
        typeof blocks !== 'undefined' &&
        blocks[reference]
          ? blocks[reference]
          : reference;
      var ck = _toCompositeKey(definition);
      if (ck && managedOrder.indexOf(_deviceOrderKey(ck)) > -1) {
        orderKey = _deviceOrderKey(ck);
      }
    }
    if (!orderKey) return false;

    $('#deviceeditorpopup').remove();
    $('body').append(_buildModalHtml(prepared.available, prepared.allDomoticz));
    _attachHandlers(prepared.available, prepared.allDomoticz);
    _showConfigPopup(orderKey, document.getElementById('deviceeditorpopup'));
    return true;
  }

  /** Open Device Config directly from the Layout Editor, for one rendered
   * grid tile. Unlike openConfig() above, this never builds/shows the full
   * Device Editor as a "parent" to return to - the Layout Editor stays open,
   * untouched, underneath this popup the whole time, and simply regains
   * focus once the popup closes. Confirmed changes are persisted right away
   * via _saveDeviceConfigOnly() (blocksOnly), so nothing depends on the
   * user later finding a Save button on a screen they never opened. Mirrors
   * DashticzWidgetEditor.openLayoutConfig(). */
  function openLayoutConfig(reference) {
    editorMode = 'devices';
    openedFromAddMenu = false;
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init(true);
    _prepareManagedDeviceState();

    var orderKey = '';
    var special = _specialFromReference(reference);
    if (special && managedSpecials[special.orderKey]) {
      orderKey = special.orderKey;
    } else {
      var definition =
        typeof reference === 'string' &&
        typeof blocks !== 'undefined' &&
        blocks[reference]
          ? blocks[reference]
          : reference;
      var ck = _toCompositeKey(definition);
      if (ck && managedOrder.indexOf(_deviceOrderKey(ck)) > -1) {
        orderKey = _deviceOrderKey(ck);
      }
    }
    if (!orderKey) return false;

    _showConfigPopup(orderKey, null, { persistOnly: true });
    return true;
  }

  /** Open the dedicated Custom devices popup used by the Screen Editor add menu. */
  function openCustom() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showCustomDevicePopup();
  }

  /** Open the dedicated Multi Device popup used by the Screen Editor add menu. */
  function openMultiDevice() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showMultiDevicePopup();
  }

  /** Open the dedicated Group block popup used by the Screen Editor add menu. */
  function openGroup() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showGroupPopup();
  }

  /** Open the dedicated Cluster block popup used by the Screen Editor add menu. */
  function openCluster() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showClusterPopup();
  }

  /** Open the dedicated HTML Block popup used by the Screen Editor add menu. */
  function openHtmlBlock() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showHtmlBlockPopup();
  }

  /** Open the dedicated iFrame popup used by the Screen Editor add menu. */
  function openIframe() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showIframePopup();
  }

  /** Open the dedicated Calendar popup used by the Screen Editor add menu. */
  function openCalendar() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showCalendarPopup();
  }

  /** Open the dedicated Public transport popup used by the Screen Editor
   * add menu. */
  function openPublicTransport() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showPublicTransportPopup();
  }

  /** Open the dedicated Timegraph popup used by the Screen Editor add menu. */
  function openTimegraph() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showTimegraphPopup();
  }

  /** Open the dedicated TV Guide popup used by the Screen Editor add menu. */
  function openXmltvguide() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showXmltvguidePopup();
  }

  /** Open the dedicated Camera popup used by the Screen Editor add menu. */
  function openCamera() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showCameraPopup();
  }

  /** Open the dedicated Graph popup used by the Screen Editor add menu. */
  function openGraph() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showGraphPopup();
  }

  /** Open the dedicated F1 popup used by the Screen Editor add menu. */
  function openF1() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showF1Popup();
  }

  /** Open the dedicated TVgids popup used by the Widgets menu. */
  function openTvgids() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showTvgidsPopup();
  }

  /** Open the dedicated Fully Kiosk popup used by the Widgets menu. */
  function openFullykiosk() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showFullykioskPopup();
  }

  /** Open the dedicated Car popup used by the Widgets menu. */
  function openCarstatus() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showCarstatusPopup();
  }

  /** Open the dedicated Weather Info popup used by the Widgets menu. */
  function openWeatherinfo() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showWeatherinfoPopup();
  }

  /** Open the dedicated Car info popup used by the Widgets menu. */
  function openCar() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showCarPopup();
  }

  /** Open the dedicated Toon popup used by the Widgets menu. */
  function openToon() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showToonPopup();
  }

  /** Open the dedicated Home Connect popup used by the Widgets menu. */
  function openHomeconnect() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showHomeconnectPopup();
  }

  /** Open the dedicated Mower popup used by the Widgets menu. */
  function openMower() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showMowerPopup();
  }

  /** Open the dedicated News popup used by the Screen Editor add menu. */
  function openNews() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showNewsPopup();
  }

  /** Open the dedicated Lyrion Music Server popup used by the Screen Editor
   * add menu. */
  function openLms() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showLmsPopup();
  }

  /** Open the dedicated Slide button popup used by the Screen Editor add menu. */
  function openSlideButton() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();
    _showSlideButtonPopup();
  }

  /** Add a full-width separator immediately, without opening the Device Editor. */
  function addSeparator() {
    editorMode = 'devices';
    gridMode = _activeScreenDom().hasClass('dt-grid-screen');
    _init();
    _prepareManagedDeviceState();

    var t = _translations();
    var reference = _nextSpecialReference('title');
    var orderKey = _specialOrderKey(reference);
    managedSpecials[orderKey] = {
      kind: 'special',
      specialType: 'title',
      orderKey: orderKey,
      reference: reference,
      definition: {},
      idx: null,
      title: t.separator,
      width: 12,
      height: 120,
      showTitle: true,
      options: {
        icon: true,
        iconValue: SEPARATOR_DEFAULT_ICON,
        hide_data: false,
        last_update: false,
        switch: false,
      },
      customFields: [
        {
          field: 'title',
          setting: t.separator,
          value: t.separator,
          system: true,
        },
      ],
      preservedFields: {},
    };
    managedOrder.push(orderKey);
    _save();
  }

  /* ── initialise managed-device list from ALL current Dashticz devices ── */
  /* preserveDeviceState (only passed by openLayoutConfig()) keeps
   * deviceTitles/deviceOptions/deviceTitleVisible/deviceCustomFields/
   * devicePreservedFields and any already-known managedSpecials entry
   * instead of wiping them. openLayoutConfig() reopens this popup once per
   * edited device without a page reload in between (an in-progress
   * drag/resize in the Layout Editor must survive it), so blocks[]/
   * columns[] on the client still reflect the *pre-edit* state of any
   * device/special already confirmed and persisted via
   * _saveDeviceConfigOnly() earlier in the same session. Re-deriving from
   * them here would silently revert that earlier edit the next time this
   * device/special's own entry gets resent as part of a later save (#?). */
  function _init(preserveDeviceState) {
    managedDevices = [];
    managedOrder = [];
    managedWidgets = {};
    if (!preserveDeviceState) managedSpecials = {};
    deviceNames = {};
    deviceWidths = {};
    deviceHeights = {};
    if (!preserveDeviceState) {
      deviceTitles = {};
      deviceOptions = {};
      deviceTitleVisible = {};
      deviceCustomFields = {};
      devicePreservedFields = {};
    }
    deviceRefs = {};
    widgetWidths = {};
    widgetHeights = {};
    widgetTitles = {};
    widgetOptions = {};
    widgetTitleVisible = {};
    pendingWidgetSettings = {};
    gridPositions = {};
    gridRefs = {};
    gridExtras = [];
    columnExtras = [];
    gridConfig = gridMode ? _readGridConfig() : null;

    (gridMode ? _getAllManagedGridItems() : _getAllManagedItems()).forEach(
      function (item) {
        managedOrder.push(item.orderKey);
        if (gridMode) {
          gridPositions[item.orderKey] = item.grid;
          gridRefs[item.orderKey] = item.reference;
        }
        if (item.kind === 'widget') {
          managedWidgets[item.orderKey] = item;
          widgetWidths[item.orderKey] = _parseWidth(item.definition.width);
          // Never read a saved height back in here on a grid screen: _widgetPayload
          // resends this on every Device Editor save (including a save that only
          // touches a different device), so a height read back from a widget with
          // no way to edit it here (e.g. camera) - or read once and then left
          // stale after the user clears it via its own Widget Config field
          // (iframe/log/timegraph) - got silently reinstated forever with no way
          // to remove it (#100 follow-up, this time in Device Editor's own
          // resubmission rather than Widget Editor's). Grid mode only keeps a
          // height a widget's own field explicitly (re)sets on this save; column
          // mode still needs the existing height to keep packing columns.
          widgetHeights[item.orderKey] = gridMode
            ? null
            : _parseHeight(item.definition.height);
          widgetTitles[item.orderKey] = String(
            item.definition.title || item.title || ''
          );
          // iframe has no sensible icon to guess, so a hand-written/legacy
          // iframe block without `icon` keeps its historical iconless
          // appearance here. Sunrise does have an obvious default
          // ('fas fa-sun' - see renderSunrise() in
          // js/components/simpleblock.js), so it's excluded from this legacy
          // quirk and shows the Icon checkbox on, same as any other widget.
          var legacyImplicitIcon =
            item.id === 'iframe' && typeof item.definition.icon === 'undefined';
          widgetOptions[item.orderKey] = {
            icon:
              (typeof item.definition.image === 'string' &&
                item.definition.image !== '') ||
              (!legacyImplicitIcon && item.definition.icon !== ''),
            iconValue:
              typeof item.definition.icon === 'string' &&
              item.definition.icon !== ''
                ? item.definition.icon
                : null,
            hide_data: item.definition.hide_data === true,
            last_update: item.definition.last_update === true,
          };
          widgetTitleVisible[item.orderKey] =
            item.definition.hide_title !== true;
        } else if (item.kind === 'special') {
          if (!preserveDeviceState || !managedSpecials[item.orderKey]) {
            managedSpecials[item.orderKey] = item;
          }
        } else {
          managedDevices.push(item.ck);
          deviceRefs[item.ck] = item.reference;
        }
      }
    );

    layoutEditorBaseline =
      typeof DashticzLayoutEditor !== 'undefined' &&
      DashticzLayoutEditor.isActive &&
      DashticzLayoutEditor.isActive()
        ? managedOrder.slice()
        : null;
    layoutEditorBaselineState = null;

    openDeviceEntries = managedOrder
      .filter(function (orderKey) {
        return orderKey.indexOf('device:') === 0;
      })
      .map(function (orderKey) {
        var ck = orderKey.slice(7);
        var parsed = _parseCk(ck);
        return {
          orderKey: orderKey,
          idx: parsed.idx,
          subidx: parsed.subidx,
          reference: deviceRefs[ck],
        };
      });
  }

  /* ── composite key helpers ──────────────────────────────────── */
  /* Build a composite key from a base idx and optional sub-index  */
  function _ck(idx, subidx) {
    return subidx ? idx + '_' + subidx : String(idx);
  }

  /* Parse a composite key back into {idx, subidx} */
  function _parseCk(ck) {
    /* group/scene key e.g. 's1' */
    if (/^s\d+$/.test(String(ck))) {
      return { idx: String(ck), subidx: 0 };
    }
    var parts = String(ck).split('_');
    return {
      idx: parseInt(parts[0], 10),
      subidx: parts.length === 2 ? parseInt(parts[1], 10) : 0,
    };
  }

  /* Return true when ck is a group/scene composite key (e.g. 's1') */
  function _isGroupCk(ck) {
    return /^s\d+$/.test(String(ck));
  }

  /* Sort rank for available-device list: Groups first, Scenes second, Devices last */
  function _typeOrder(type) {
    if (type === 'Group') return 0;
    if (type === 'Scene') return 1;
    return 2;
  }

  /* Sort available[] by category (Group < Scene < Device) then alphabetically */
  function _sortAvailable(list) {
    list.sort(function (a, b) {
      var diff = _typeOrder(a.type) - _typeOrder(b.type);
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name);
    });
  }

  /* Convert a block reference (number / string / object) to a composite key */
  function _toCompositeKey(b) {
    if (typeof b === 'number' && b > 0) return String(b);
    if (typeof b === 'string') {
      var n = parseInt(b, 10);
      /* pure numeric string e.g. '493' */
      if (n > 0 && String(n) === b) return b;
      /* group/scene key e.g. 's1' */
      if (/^s\d+$/.test(b)) return b;
      /* compound string e.g. '1298_1' */
      var parts = b.split('_');
      if (parts.length === 2) {
        var base = parseInt(parts[0], 10);
        var sub = parseInt(parts[1], 10);
        if (base > 0 && sub > 0) return b;
      }
      return null;
    }
    if (typeof b === 'object' && b !== null) {
      /* b.idx may be a compound string like '907_1' written by saveblocks.php */
      if (typeof b.idx === 'string') {
        var ckFromStr = _toCompositeKey(b.idx);
        if (ckFromStr) return ckFromStr;
      }
      var idx = parseInt(b.idx, 10);
      if (idx > 0) {
        var subidx =
          typeof b.subidx === 'number' && b.subidx > 0 ? b.subidx : 0;
        return _ck(idx, subidx);
      }
    }
    return null;
  }

  /* ── collect every managed device from all columns ─────────── */
  // Recognise both the historic Dial+subtype syntax and the shorthand
  // type:'bar'. The editor saves the historic form for server compatibility.
  function _isBarDefinition(definition) {
    if (!definition) return false;
    var type = String(definition.type || '').toLowerCase();
    var subtype = String(definition.subtype || '').toLowerCase();
    return type === 'bar' || (type === 'dial' && subtype === 'bar');
  }

  function _deviceOrderKey(ck) {
    return 'device:' + ck;
  }

  function _widgetOrderKey(id) {
    return 'widget:' + id;
  }

  function _specialOrderKey(reference) {
    return 'special:' + reference;
  }

  /* Build the same immutable reference that saveblocks.php uses. Supplying the
     reference in the initial request keeps a newly added device addressable
     throughout the complete blocks -> layout save chain. */
  // The key a device block has on the page, when that is a key the server
  // accepts; the stable device_<idx> key otherwise.
  function _existingDeviceReference(ck) {
    var reference = deviceRefs[ck];
    if (
      typeof reference === 'string' &&
      /^[A-Za-z_][A-Za-z0-9_]*$/.test(reference) &&
      typeof blocks !== 'undefined' &&
      blocks[reference] &&
      _toCompositeKey(blocks[reference]) === ck
    ) {
      return reference;
    }
    return _stableDeviceReference(ck);
  }

  function _stableDeviceReference(ck) {
    if (_isGroupCk(ck)) return String(ck);
    var parsed = _parseCk(ck);
    return 'device_' + parsed.idx + (parsed.subidx ? '_' + parsed.subidx : '');
  }

  /* A Custom device's idx is normally a plain positive Domoticz device id,
     but js/components/domoticzblock.js (via DT_function.getDomoticzIdx()) and
     js/domoticz-api.js's _setAllVariables() also resolve a 'v<idx>' string to
     a Domoticz user variable (documented in docs/blocks/domoticzblocks.rst).
     Recognising that shape here lets the Custom Device popup create/edit
     variable-backed blocks instead of only plain devices. */
  function _isCustomVariableIdx(idx) {
    return typeof idx === 'string' && /^[vV][1-9][0-9]*$/.test(idx);
  }
  function _normalizeCustomVariableIdx(idx) {
    return 'v' + idx.slice(1);
  }

  /* A block under a hand-picked key may also reference one sub-device of a
     multi-value Domoticz device as '<idx>_<subidx>' (e.g. '274_1' for the
     current usage of a P1 Smart Meter). savegridlayout.php writes exactly
     that shape when a sub-device from the Device Editor list is placed on a
     grid screen, under a key named after its "Power (1)" label, so it is
     classified as a Custom device below. Keep the full string: parseInt()
     would silently drop the sub-index on the next save and the tile would
     show every value of the base device instead (#1309). Live Domoticz
     lookups still need the base device, see _customSubdevice(). */
  function _isCustomSubdeviceIdx(idx) {
    return typeof idx === 'string' && /^[1-9][0-9]*_[1-9][0-9]*$/.test(idx);
  }
  function _customSubdevice(idx) {
    return _isCustomSubdeviceIdx(idx) ? _parseCk(idx) : null;
  }

  /* 's<idx>' references a Domoticz group/scene (docs/blocks/domoticzblocks.rst
     and docs/blocks/specials/group.rst). Keep it as written: a bare number
     means a device idx elsewhere (for example js/devicerules.js), so turning
     's12' into 12 would quietly point Automation at device 12. */
  function _isSceneIdx(idx) {
    return typeof idx === 'string' && /^[sS][1-9][0-9]*$/.test(idx);
  }
  function _normalizeSceneIdx(idx) {
    return 's' + idx.slice(1);
  }

  /* The idx a special block keeps while it is edited. Custom devices and
     Groups keep their documented string forms as written (see the helpers
     above): parseInt() would silently change what the block points at on
     the next save. */
  function _specialIdx(kind, idx) {
    if (IDX_LESS_SPECIAL_KINDS.indexOf(kind) > -1) return null;
    if (kind === 'group') {
      if (_isSceneIdx(idx)) return _normalizeSceneIdx(idx);
      return parseInt(idx, 10) > 0 ? parseInt(idx, 10) : null;
    }
    if (kind === 'custom') {
      if (_isCustomVariableIdx(idx)) return _normalizeCustomVariableIdx(idx);
      if (_isCustomSubdeviceIdx(idx)) return idx;
      if (_isSceneIdx(idx)) return _normalizeSceneIdx(idx);
    }
    return parseInt(idx, 10);
  }

  /* A block without a last_update property of its own follows the global
     settings['last_update'] (js/blocks.js showUpdateInformation()); a Dial
     shows it by default (js/components/dial.js defaultCfg). Such a block is
     read as inherited: its toggle shows what the tile really does, and it is
     saved without the property until the toggle is changed. Reading it as
     false wrote last_update:false on every save, which silently removed the
     last update time from tiles nobody had edited. */
  function _lastUpdateOptions(definition) {
    var inherited =
      !definition || typeof definition.last_update === 'undefined';
    var isDial =
      !!definition && String(definition.type || '').toLowerCase() === 'dial';
    return {
      last_update: inherited
        ? isDial || !!settings['last_update']
        : !!definition.last_update,
      last_update_inherited: inherited,
    };
  }

  /* F1 originally shipped as the two singleton catalog widgets
     widget_f1/type:'f1' and widget_f1events/type:'f1events', with their
     options stored globally in settings. Keep those blocks editable and
     migrate them to the repeatable per-block shape the next time the screen
     is saved. Without this bridge, adding a second F1 block silently omitted
     the existing legacy one from the rebuilt screen configuration. */
  function _normaliseLegacyF1Definition(definition) {
    var type = String((definition && definition.type) || '').toLowerCase();
    if (type !== 'f1' && type !== 'f1events') return definition;

    var normalised = $.extend({}, definition);
    if (!normalised.f1mode) {
      normalised.f1mode = type === 'f1events' ? 'all' : 'next';
    }
    var legacySettings = {
      f1language: 'f1_language',
      f1urlen: 'f1_url_en',
      f1urlnl: 'f1_url_nl',
      f1timezone: 'f1_timezone',
      f1utcoffset: 'f1_utcoffset',
      f1pollminutes: 'f1_pollminutes',
      f1sessions: 'f1_sessions',
      f1visibility: 'f1_visibility',
      f1emptytext: 'f1_emptytext',
      hideimageonempty: 'f1_hideimageonempty',
      f1fontsize: 'f1_fontsize',
    };
    Object.keys(legacySettings).forEach(function (blockField) {
      var settingField = legacySettings[blockField];
      if (
        typeof normalised[blockField] === 'undefined' &&
        typeof settings !== 'undefined' &&
        typeof settings[settingField] !== 'undefined'
      ) {
        normalised[blockField] = settings[settingField];
      }
    });
    return normalised;
  }

  /* Recognise editor-created dummy and title blocks without treating every
     hand-written block with hide_data as a dummy device. */
  function _specialFromReference(reference) {
    if (
      typeof reference !== 'string' ||
      typeof blocks === 'undefined' ||
      !blocks[reference]
    ) {
      return null;
    }
    var definition = blocks[reference];
    var kind = null;
    if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      String(definition.type || '').toLowerCase() === 'blocktitle'
    ) {
      kind = 'title';
    } else if (/^dummyblock_\d+$/.test(reference)) {
      kind = 'dummy';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      typeof definition.idx === 'undefined' &&
      parseInt(definition.slide, 10) > 0
    ) {
      // Keep slide-only helper buttons editable in Device/Layout Editor.
      kind = 'slidebutton';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      !/^device_\d+(?:_\d+)?$/.test(reference) &&
      (!definition.type ||
        definition.type === 'dial' ||
        definition.type === 'bar' ||
        definition.type === reference) &&
      (parseInt(definition.idx, 10) > 0 ||
        _isCustomVariableIdx(definition.idx) ||
        // A scene under a hand-picked key. A block stored under its own
        // scene key ('s5', which the runtime stamps with idx: 's5') stays
        // the plain scene device it has always been.
        (_isSceneIdx(definition.idx) && !_isSceneIdx(reference)))
    ) {
      // A device with a hand-picked block key is a Custom device. Recognising
      // it before the normal IDX path preserves that key on later editor saves.
      // A Custom device rendered with Dial or Bar still carries an explicit
      // type, so those display types must not be excluded like widget types.
      // Once rendered, blocks.js's convertBlock() stamps block.type with the
      // block's own storage key as a dispatch hint (see e.g. the 'sunrise'/'log'
      // key-as-type convention), and dashticz.js writes that back into blocks[key].
      // For a Custom/Multi Device that hint is never a real widget type, so
      // definition.type === reference must not be treated as one either -
      // otherwise the Settings button opens the wrong (shared-idx) device once
      // the tile has rendered at least once (#115).
      kind = 'custom';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      String(definition.type || '').toLowerCase() === 'group'
    ) {
      // Dashticz's own client-side group/scene aggregate block (js/components/group.js),
      // not the plain Domoticz Group/Scene device the normal Add device dropdown
      // already offers.
      kind = 'group';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      String(definition.type || '').toLowerCase() === 'cluster'
    ) {
      // Cluster (js/components/cluster.js): a fixed list of devices shown
      // as individually-switchable rows in one block, dispatched on
      // type: 'cluster' like Group's type: 'group' just above. Always has
      // a devices array (no optional idx like Group), validated by
      // saveblocks.php's own 'cluster' branch.
      kind = 'cluster';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      !definition.type &&
      typeof definition.htmlfile === 'string' &&
      definition.htmlfile !== ''
    ) {
      // Matches js/components/html.js's own canHandle(): dispatched purely on a
      // truthy htmlfile, with no `type` of its own.
      kind = 'html';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      reference !== 'widget_iframe' &&
      !definition.type &&
      typeof definition.frameurl === 'string' &&
      definition.frameurl !== ''
    ) {
      // Repeatable iFrame block, added via the Screen Editor's own "Add
      // items" -> iFrame quick-add popup (_showIframePopup() above) rather
      // than the Widgets catalog's singleton 'iframe' entry. Matches
      // js/components/frame.js's own canHandle(): dispatched purely on a
      // truthy frameurl, with no `type` of its own - same convention as
      // html above. The fixed 'widget_iframe' key is excluded so the
      // existing singleton catalog widget keeps going through
      // DashticzWidgetEditor's own (unrelated) config path unchanged.
      kind = 'iframe';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      reference !== 'widget_calendar' &&
      String(definition.type || '').toLowerCase() !== 'calendar' &&
      ((typeof definition.icalurl === 'string' && definition.icalurl !== '') ||
        (definition.icalurl &&
          typeof definition.icalurl === 'object' &&
          !Array.isArray(definition.icalurl) &&
          Object.keys(definition.icalurl).length > 0))
    ) {
      // Repeatable Calendar block, added via the Screen Editor's own "Add
      // items" -> Calendar quick-add popup (_showCalendarPopup() above)
      // rather than the Widgets catalog's singleton 'calendar' entry.
      // Matches js/components/calendar.js's own canHandle(): dispatched on
      // a truthy icalurl (this popup never writes an explicit type, same
      // convention as html/iframe above) - a single calendar keeps icalurl
      // as a plain string, and the popup's "+" button turns it into the
      // name -> {ics, color} object shape once a second calendar is added,
      // so both must be recognized here. The fixed 'widget_calendar' key,
      // and any block with an explicit type: 'calendar' (the Widgets
      // catalog's own singleton entry, which also stores icalurl as that
      // same object shape but always carries this type), are excluded so
      // those keep going through DashticzWidgetEditor's own (unrelated)
      // config path unchanged.
      kind = 'calendar';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      reference !== 'widget_publictransport' &&
      !definition.type &&
      ((typeof definition.station === 'string' && definition.station !== '') ||
        (typeof definition.tpc === 'string' && definition.tpc !== ''))
    ) {
      // Repeatable Public transport block, added via the Screen Editor's
      // own "Add items" -> Public transport quick-add popup
      // (_showPublicTransportPopup() above) rather than the Widgets
      // catalog's singleton 'publictransport' entry. Matches
      // js/components/publictransport.js's own canHandle(): dispatched on
      // a truthy station or tpc, no `type` of its own. The fixed
      // 'widget_publictransport' key is excluded so that singleton keeps
      // going through DashticzWidgetEditor's own (unrelated) config path
      // unchanged.
      kind = 'publictransport';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      reference !== 'widget_timegraph' &&
      String(definition.type || '').toLowerCase() === 'timegraph'
    ) {
      // Repeatable Timegraph block, added via the Screen Editor's own "Add
      // items" -> Timegraph quick-add popup (_showTimegraphPopup() above)
      // rather than the Widgets catalog's singleton 'timegraph' entry.
      // Unlike html/iframe/calendar/publictransport above,
      // js/components/timegraph.js dispatches purely on an explicit
      // type:'timegraph' (like Group's type:'group'), so this is a type
      // check rather than a field-shape one. The fixed 'widget_timegraph'
      // key is excluded so that singleton keeps going through
      // DashticzWidgetEditor's own (unrelated) config path unchanged.
      kind = 'timegraph';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      reference !== 'widget_xmltvguide' &&
      !definition.type &&
      typeof definition.xmltvurl === 'string' &&
      definition.xmltvurl !== ''
    ) {
      // Repeatable TV Guide (XMLTV) block, added via the Screen Editor's
      // own "Add items" -> TV Guide quick-add popup
      // (_showXmltvguidePopup() above) rather than the Widgets catalog's
      // singleton 'xmltvguide' entry. Matches
      // js/components/xmltvguide.js's own canHandle(): dispatched on a
      // truthy xmltvurl, no `type` of its own (this popup never writes
      // one, same convention as html/iframe/calendar/publictransport
      // above). The fixed 'widget_xmltvguide' key is excluded so that
      // singleton keeps going through DashticzWidgetEditor's own
      // (unrelated) config path unchanged.
      kind = 'xmltvguide';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      reference !== 'widget_cameras' &&
      String(definition.type || '').toLowerCase() === 'camera'
    ) {
      // Repeatable Camera block, added via the Screen Editor's own "Add
      // items" -> Camera quick-add popup (_showCameraPopup() above)
      // rather than the Widgets catalog's singleton 'camera' entry.
      // Unlike html/iframe/calendar/publictransport/xmltvguide above,
      // js/components/camera.js dispatches purely on an explicit
      // type:'camera' (like Timegraph's type:'timegraph'), so this is a
      // type check rather than a field-shape one. The fixed
      // 'widget_cameras' key is excluded so that singleton (also
      // type:'camera', but potentially multi-camera via its own
      // `cameras` array) keeps going through DashticzWidgetEditor's own
      // (unrelated) config path unchanged.
      kind = 'camera';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      ((typeof definition.f1mode === 'string' && definition.f1mode !== '') ||
        /^(?:f1|f1events)$/i.test(String(definition.type || '')))
    ) {
      // Repeatable F1 block, added via the Widgets menu's F1 card
      // (_showF1Popup()). Matches js/components/f1.js's own canHandle():
      // dispatched on a truthy f1mode ('next' or 'all'), no `type` of its
      // own, same convention as news/graph. The legacy type check keeps the
      // original singleton widgets in the managed list until this save
      // converts them to that new shape.
      kind = 'f1';
      definition = _normaliseLegacyF1Definition(definition);
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      definition.fullymode === 'charge'
    ) {
      // Repeatable Fully Kiosk block, added via the Widgets menu's Fully
      // Kiosk card (_showFullykioskPopup()). Matches
      // js/components/fullykiosk.js's own canHandle(): dispatched on
      // fullymode, no `type` of its own, same convention as F1.
      kind = 'fullykiosk';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      definition.csmode === 'status'
    ) {
      // Repeatable Car block, added via the Widgets menu's Car card
      // (_showCarstatusPopup()). Matches js/components/carstatus.js's own canHandle():
      // dispatched on csmode, no `type` of its own, same convention as F1.
      kind = 'carstatus';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      definition.wimode === 'forecast'
    ) {
      // Repeatable Weather Info block, added via the Widgets menu's Weather
      // info card (_showWeatherinfoPopup()). Matches
      // js/components/weatherinfo.js's own canHandle(): dispatched on wimode,
      // no `type` of its own, same convention as F1.
      kind = 'weatherinfo';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      definition.toonmode === 'info'
    ) {
      // Toon block, added via the Widgets menu's Toon card (_showToonPopup()).
      // Matches js/components/toon.js's own canHandle(): dispatched on
      // toonmode, no `type` of its own.
      kind = 'toon';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      definition.hcmode === 'appliances'
    ) {
      // Home Connect block, added via the Widgets menu's Home Connect card
      // (_showHomeconnectPopup()). Matches js/components/homeconnect.js's own
      // canHandle(): dispatched on hcmode, no `type` of its own.
      kind = 'homeconnect';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      definition.mowermode === 'info'
    ) {
      // Mower block, added via the Widgets menu's Mower card (_showMowerPopup()).
      // Matches js/components/mower.js's own canHandle(): dispatched on
      // mowermode, no `type` of its own.
      kind = 'mower';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      definition.carmode === 'info'
    ) {
      // Repeatable Car info block, added via the Widgets menu's Car info card
      // (_showCarPopup()). Matches js/components/car.js's own canHandle():
      // dispatched on carmode, no `type` of its own, same convention as
      // Weather Info.
      kind = 'car';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      typeof definition.tvgids === 'string' &&
      definition.tvgids !== ''
    ) {
      // Repeatable TVgids block, added via the Widgets menu's TVgids card
      // (_showTvgidsPopup()). Matches js/components/tvgids.js's own
      // canHandle(): dispatched on a truthy tvgids (the channel list), no
      // `type` of its own, same convention as F1.
      kind = 'tvgids';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      reference !== 'widget_news' &&
      String(definition.type || '').toLowerCase() !== 'news' &&
      typeof definition.feed === 'string' &&
      definition.feed !== ''
    ) {
      // Repeatable News block, added via the Screen Editor's own "Add
      // items" -> News quick-add popup (_showNewsPopup() above) rather
      // than the Widgets catalog's singleton 'news' entry. Matches
      // js/components/news.js's own canHandle(): dispatched on a truthy
      // feed (this popup never writes an explicit type, same convention
      // as html/iframe/calendar/publictransport/xmltvguide above). The
      // fixed 'widget_news' key, and any block with an explicit
      // type: 'news' (the shape the singleton widget itself writes), are
      // excluded so those keep going through DashticzWidgetEditor's own
      // (unrelated) config path unchanged.
      kind = 'news';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      (!definition.type || definition.type === reference) &&
      Array.isArray(definition.devices) &&
      definition.devices.length > 0
    ) {
      // Repeatable Graph block, added via the Screen Editor's own "Add
      // items" -> Widgets -> Graph quick-add popup (_showGraphPopup()
      // above). Matches js/components/graph.js's own canHandle():
      // dispatched on a truthy devices array (this popup never writes an
      // explicit type, same convention as html/iframe/calendar/
      // publictransport/xmltvguide/news above). convertBlock() stamps the
      // block's own reference into definition.type after rendering; that is
      // only a dispatch hint, not an explicit Graph type, so it is accepted
      // here too. devices/graph/legend/groupBy/... all ride through
      // custom_fields (see _deviceCustomFieldRows() below), same as every
      // other field-shape special. Excludes type:'group' blocks, which can
      // also carry a devices array (js/components/group.js) but always write
      // an explicit type of their own.
      kind = 'graph';
    } else if (
      /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference) &&
      String(definition.type || '').toLowerCase() === 'lms'
    ) {
      // Lyrion Music Server "Now Playing" block (js/components/lms.js),
      // dispatched on type: 'lms' like Group's type: 'group' above.
      kind = 'lms';
    }
    if (!kind) return null;
    var lastUpdate = _lastUpdateOptions(definition);
    var hasConfiguredImage =
      typeof definition.image === 'string' && definition.image !== '';
    var barMode = _isBarDefinition(definition);

    return {
      kind: 'special',
      specialType: kind,
      orderKey: _specialOrderKey(reference),
      reference: reference,
      definition: definition,
      idx: _specialIdx(kind, definition.idx),
      title:
        TITLE_OPTIONAL_SPECIAL_KINDS.indexOf(kind) > -1
          ? String(definition.title || '')
          : String(
              definition.title || (kind === 'title' ? 'Title' : reference)
            ),
      width: _parseWidth(
        definition.width || DT_function.widgetDefaultWidth(kind)
      ),

      height: _parseHeight(definition.height),
      // Lyrion Music Server connection/player fields - kept as their own
      // properties (like slideTarget/buttonKey below) rather than routed
      // through custom_fields/options, since they need their own dedicated
      // Server/Port/.../Player UI in _showConfigPopup, not the generic
      // custom-fields grid (see protectedCustomDeviceProperties).
      lmsServer: kind === 'lms' ? String(definition.server || '') : '',
      lmsPort: kind === 'lms' ? parseInt(definition.port, 10) || 9000 : 9000,
      lmsUsername: kind === 'lms' ? String(definition.username || '') : '',
      lmsPassword: kind === 'lms' ? String(definition.password || '') : '',
      lmsPlayer: kind === 'lms' ? String(definition.player || '') : '',
      lmsPlayerLabel: '',
      lmsRefresh: kind === 'lms' ? parseInt(definition.refresh, 10) || 5 : 5,
      lmsHideWhenOff:
        kind === 'lms' ? definition.hide_when_off === true : false,
      lmsLayout: kind === 'lms' && Number(definition.layout) === 2 ? 2 : 1,
      lmsVisualizer:
        kind === 'lms' ? _lmsVisualizer(definition.visualizer) : 'none',
      lmsVisualizerOptions: _lmsVisualizerOptions(
        kind === 'lms' ? definition : {}
      ),
      // Title/Artist/Station text style (size/color) - optional per-block
      // overrides for css/creative.css's .lms-title/.lms-artist/.lms-station
      // rules (js/components/lms.js applies them as inline CSS custom
      // properties). Undefined here when never saved so _lmsFieldsHtml()'s
      // own placeholder defaults show instead of a stale 0/empty value.
      lmsTitleSize:
        kind === 'lms' && definition.title_size
          ? parseInt(definition.title_size, 10)
          : undefined,
      lmsTitleColor:
        kind === 'lms' && definition.title_color
          ? String(definition.title_color)
          : undefined,
      lmsArtistSize:
        kind === 'lms' && definition.artist_size
          ? parseInt(definition.artist_size, 10)
          : undefined,
      lmsArtistColor:
        kind === 'lms' && definition.artist_color
          ? String(definition.artist_color)
          : undefined,
      lmsStationSize:
        kind === 'lms' && definition.station_size
          ? parseInt(definition.station_size, 10)
          : undefined,
      lmsStationColor:
        kind === 'lms' && definition.station_color
          ? String(definition.station_color)
          : undefined,
      // hide_data/last_update/switch are unused for a title/separator block,
      // but icon applies to every special kind.
      options: {
        // A separator without an icon property renders without an icon
        // (#169, js/components/blocktitle.js), so show its Icon option as
        // off: reading it as on added fas fa-divide on the next save.
        // A slide button without an icon property renders without one (the
        // writer leaves an empty icon out), so it reads as off as well.
        icon:
          hasConfiguredImage ||
          (kind === 'title' || kind === 'slidebutton'
            ? typeof definition.icon === 'string' && definition.icon !== ''
            : typeof definition.icon === 'undefined' || definition.icon !== ''),
        // Icon and Image are one source selector in the editor. Prefer the
        // configured image when an older block still contains both so an
        // unrelated Device Editor save also cleans up the stale icon.
        iconValue: hasConfiguredImage
          ? null
          : typeof definition.icon === 'string' && definition.icon !== ''
            ? definition.icon
            : null,
        hide_data: definition.hide_data === true,
        last_update: lastUpdate.last_update,
        last_update_inherited: lastUpdate.last_update_inherited,
        switch: definition.switch === true,
        dial: definition.type === 'dial' && !barMode,
        bar: barMode,
        needle: definition.needle === true,
        // Selector Switch "Compact" layout (js/blocks.js getSelectorSwitch()).
        compactSelector: definition.compactSelector === true,
        compactLayout: _compactLayout(definition.compactLayout),
        // Reverse icon dimming (js/blocks.js applyBlockIconStyle()).
        reverseicon: definition.reverseicon === true,
        fontsizeTitle: _parseTextFontSize(definition.fontsize_title, true),
        fontsizeValue: _parseTextFontSize(definition.fontsize_value, true),
        textalign: _parseTextAlign(definition.textalign),
        textvalign: _parseTextVAlign(definition.textvalign),
        compactIcons:
          definition.compactIcons && typeof definition.compactIcons === 'object'
            ? $.extend({}, definition.compactIcons)
            : {},
        // Preserved as a real tri-state (true/false/undefined), not coerced
        // to a boolean: undefined means "not explicitly set yet", so the
        // popup can fall back to auto-detecting from the live device's
        // SwitchType instead of defaulting to false.
        inverse: definition.inverse,
        barsteps:
          parseInt(definition.barsteps, 10) > 0
            ? parseInt(definition.barsteps, 10)
            : 10,
      },
      buttonKey: String(definition.key || ''),
      slideTarget:
        parseInt(definition.slide, 10) > 0 ? parseInt(definition.slide, 10) : 1,
      showTitle: definition.hide_title !== true,
      customFields: _deviceCustomFieldRows(definition, definition.title, kind),
      preservedFields: _devicePreservedFieldValues(definition),
    };
  }

  function _widgetFromReference(reference) {
    // Use translations from the active language file (widgetEditorTranslations is defined
    // in settings.js and populated from /lang/<locale>.json settings.widgeteditor section).
    // Fall back to English when the key is missing or the variable is not yet available.
    var t =
      typeof widgetEditorTranslations !== 'undefined'
        ? widgetEditorTranslations
        : {};

    // Translated display titles keyed by widget type id.
    // This map is used both for named catalog entries (widget_xxx) and for
    // type-mapped blocks so that language changes always take effect immediately,
    // regardless of any hardcoded title stored in CONFIG.js.
    var translatedTitles = {
      weather: t.weather_title || 'Weather',
      garbage: t.garbage_title || 'Garbage',
      postnl: t.postnl_title || 'Parcel Tracker',
      hpilo: t.hpilo_title || 'HP iLO',
      spotify: t.spotify_title || 'Spotify',
      sonarr: t.sonarr_title || 'Sonarr',
      clock: t.clock_title || 'Clock',
      calendar: t.calendar_title || 'Calendar (ICS)',
      secpanel: t.secpanel_title || 'Security panel',
      publictransport: t.publictransport_title || 'Public transport',
      trafficinfo: t.trafficinfo_title || 'Traffic information',
      alarmmeldingen: t.alarmmeldingen_title || '112',
      camera: t.camera_title || 'Cameras',
      map: t.map_title || 'Google Maps',
      longfonds: t.longfonds_title || 'Air quality',
      moon: t.moon_title || 'Moon',
      news: t.news_title || 'News',
      iframe: t.iframe_title || 'iFrame',
      xmltvguide: t.xmltvguide_title || 'TV Guide',
      radio: t.radio_title || 'Radio',
      log: t.log_title || 'Domoticz log',
      sunrise: t.sunrise_title || 'Sunrise / Sunset',
      owm: t.owm_title || 'OpenWeatherMap',
      timegraph: t.timegraph_title || 'Timegraph',
    };

    var catalog = {
      widget_weather: { id: 'weather', title: translatedTitles.weather },
      widget_garbage: { id: 'garbage', title: translatedTitles.garbage },
      widget_postnl: { id: 'postnl', title: translatedTitles.postnl },
      widget_hpilo: { id: 'hpilo', title: translatedTitles.hpilo },
      widget_spotify: { id: 'spotify', title: translatedTitles.spotify },
      widget_sonarr: { id: 'sonarr', title: translatedTitles.sonarr },
      widget_clock: { id: 'clock', title: translatedTitles.clock },
      widget_calendar: { id: 'calendar', title: translatedTitles.calendar },
      widget_secpanel: { id: 'secpanel', title: translatedTitles.secpanel },
      widget_publictransport: {
        id: 'publictransport',
        title: translatedTitles.publictransport,
      },
      widget_trafficinfo: {
        id: 'trafficinfo',
        title: translatedTitles.trafficinfo,
      },
      widget_alarmmeldingen: {
        id: 'alarmmeldingen',
        title: translatedTitles.alarmmeldingen,
      },
      widget_cameras: { id: 'camera', title: translatedTitles.camera },
      widget_map: { id: 'map', title: translatedTitles.map },
      widget_longfonds: { id: 'longfonds', title: translatedTitles.longfonds },
      widget_moon: { id: 'moon', title: translatedTitles.moon },
      widget_news: { id: 'news', title: translatedTitles.news },
      widget_iframe: { id: 'iframe', title: translatedTitles.iframe },
      widget_xmltvguide: {
        id: 'xmltvguide',
        title: translatedTitles.xmltvguide,
      },
      // Streamplayer/Radio is dispatched by its component name directly, so
      // it is always keyed 'streamplayer' rather than a 'widget_' prefix.
      streamplayer: { id: 'radio', title: translatedTitles.radio },
      widget_owmwidget: { id: 'owm', title: translatedTitles.owm },
      widget_timegraph: { id: 'timegraph', title: translatedTitles.timegraph },
      // DT_log and 'sunrise' (via DT_simpleblock) are also dispatched by their
      // plain block key, exactly like streamplayer above.
      log: { id: 'log', title: translatedTitles.log },
      sunrise: { id: 'sunrise', title: translatedTitles.sunrise },
    };
    if (typeof blocks === 'undefined' || !blocks[reference]) {
      return null;
    }
    var definition = blocks[reference];
    var catalogItem = catalog[String(reference)];
    if (!catalogItem && Array.isArray(definition.tracks)) {
      catalogItem = { id: 'radio', title: translatedTitles.radio };
    }
    if (!catalogItem) {
      var type = String(definition.type || '').toLowerCase();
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
        frame: 'iframe',
        iframe: 'iframe',
        xmltvguide: 'xmltvguide',
        basicclock: 'clock',
        stationclock: 'clock',
        flipclock: 'clock',
        haymanclock: 'clock',
        glassclock: 'clock',
        miniclock: 'clock',
        log: 'log',
        sunrise: 'sunrise',
        owmwidget: 'owm',
        timegraph: 'timegraph',
      };
      var id = typeMap[type];
      if (!id) return null;
      // Keep widget list labels language-based. User-defined block titles remain
      // editable separately and are applied only on the rendered screen block.
      catalogItem = { id: id, title: translatedTitles[id] || id };
    }
    return {
      kind: 'widget',
      id: catalogItem.id,
      orderKey: _widgetOrderKey(catalogItem.id),
      reference: String(reference),
      // Always prefer the translated catalog title so that language changes in
      // Settings are immediately reflected, regardless of any title hardcoded
      // in CONFIG.js (e.g. title:'Afval' written in a previous language).
      title: catalogItem.title,
      definition: definition,
    };
  }

  function _copyDefinedWidgetProperties(entry, definition, properties) {
    properties.forEach(function (property) {
      if (typeof definition[property] !== 'undefined') {
        entry[property] = definition[property];
      }
    });
  }

  function _widgetCustomFields(definition) {
    var protectedFields = {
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
      title: true,
    };
    var custom = {};
    Object.keys(definition || {}).forEach(function (property) {
      var value = definition[property];
      if (protectedFields[property] || /^_dashticz/.test(property)) return;
      if (typeof value === 'undefined' || typeof value === 'function') return;
      custom[property] = value;
    });
    return custom;
  }

  var protectedCustomDeviceProperties = {
    type: true,
    id: true,
    key: true,
    kind: true,
    width: true,
    height: true,
    grid: true,
    idx: true,
    subidx: true,
    title: true,
    icon: true,
    image: true,
    hide_data: true,
    last_update: true,
    switch: true,
    hide_title: true,
    text_alignment: true,
    text_align: true,
    custom_fields: true,
    c: true,
    // Bar's number-of-segments field - managed by the dedicated Steps input
    // in the visual mode selector below (see _showConfigPopup), not the
    // generic custom-fields grid. Has no meaning outside subtype: 'bar'.
    barsteps: true,
    // Per-device text style - managed by the dedicated Text section of
    // Device Config (see _applyTextStyleFields()).
    fontsize_title: true,
    fontsize_value: true,
    textalign: true,
    textvalign: true,
    // Reverse icon dimming - the Reverse toggle in Display options.
    reverseicon: true,
    __proto__: true,
    prototype: true,
    constructor: true,
  };

  // Lyrion Music Server (LMS) block fields - managed by the dedicated
  // sections of the LMS popup, not the generic custom-fields grid. They are
  // only reserved on an LMS block (saveblocks.php does the same): on an
  // iframe, camera or XMLTV block a field like refresh is an ordinary one.
  var lmsOnlyCustomProperties = {
    server: true,
    port: true,
    username: true,
    password: true,
    player: true,
    refresh: true,
    hide_when_off: true,
    layout: true,
    visualizer: true,
    visualizer_speed: true,
    visualizer_brightness: true,
    visualizer_bars: true,
    visualizer_colors: true,
    title_size: true,
    title_color: true,
    artist_size: true,
    artist_color: true,
    station_size: true,
    station_color: true,
  };

  function _isProtectedCustomProperty(lowerProperty, kind) {
    return !!(
      protectedCustomDeviceProperties[lowerProperty] ||
      (kind === 'lms' && lmsOnlyCustomProperties[lowerProperty])
    );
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

  // Byte length of a string once saved as UTF-8 (saveblocks.php limits bytes).
  function _utf8Length(text) {
    return unescape(encodeURIComponent(String(text))).length;
  }

  // Cuts text to at most `max` bytes without splitting a character, like
  // configwriter_cut_bytes() on the server.
  function _cutUtf8(text, max) {
    var out = '';
    var used = 0;
    var chars = Array.from(String(text));
    for (var i = 0; i < chars.length; i++) {
      var size = _utf8Length(chars[i]);
      if (used + size > max) break;
      out += chars[i];
      used += size;
    }
    return out;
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
        /* a translated validation message is shown by the popup */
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

  function _deviceCustomFieldRows(definition, titleValue, kind) {
    var rows = [
      {
        field: 'title',
        setting:
          typeof titleValue === 'undefined'
            ? String((definition || {}).title || '')
            : String(titleValue || ''),
        value:
          typeof titleValue === 'undefined'
            ? String((definition || {}).title || '')
            : String(titleValue || ''),
        system: true,
      },
    ];
    if (
      definition &&
      typeof definition.image === 'string' &&
      definition.image !== ''
    ) {
      rows.push({
        field: 'image',
        setting: definition.image,
        value: definition.image,
      });
    } else if (
      definition &&
      typeof definition.icon === 'string' &&
      definition.icon !== ''
    ) {
      rows.push({
        field: 'icon',
        setting: definition.icon,
        value: definition.icon,
      });
    }
    Object.keys(definition || {}).forEach(function (property) {
      var lowerProperty = property.toLowerCase();
      if (
        lowerProperty === 'image' ||
        _isProtectedCustomProperty(lowerProperty, kind) ||
        /^_dashticz/i.test(property)
      )
        return;
      var value = definition[property];
      if (typeof value === 'undefined' || typeof value === 'function') return;
      rows.push({
        field: property,
        setting: _settingToText(value),
        value: value,
      });
    });
    return rows;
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

  function _renderedIconForReference(reference) {
    if (!reference) return '';
    var referenceText = String(reference);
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
    return _fontIconClass(
      $mount.find('.col-icon em, .sunrise-header em').first()
    );
  }

  function _defaultDomoticzIcon(device, subidx, idx) {
    if (!device || typeof getBlockTypesBlock !== 'function')
      return 'fas fa-question';
    try {
      var proto =
        getBlockTypesBlock({
          idx: device.idx || device.ID || device.Idx || idx,
          subidx: subidx || 0,
          device: device,
        }) || {};
      if (subidx && Array.isArray(proto.values) && proto.values[subidx - 1]) {
        proto = proto.values[subidx - 1];
      }
      var icon = proto.icon || proto.iconOn || proto.iconOff;
      if (typeof icon === 'function') icon = icon(device);
      if (typeof icon === 'string' && icon) return icon;
    } catch (ignore) {
      /* fall through to the neutral editable fallback */
    }
    return 'fas fa-question';
  }

  function _effectiveDeviceConfigIcon(ck, special, options) {
    if (options && options.iconValue) return options.iconValue;
    var reference = special ? special.reference : deviceRefs[ck];
    var renderedIcon = _renderedIconForReference(reference);
    if (renderedIcon) return renderedIcon;

    var parsed = special ? _customSubdevice(special.idx) : _parseCk(ck);
    var idx = parsed ? parsed.idx : special.idx;
    var subidx = parsed ? parsed.subidx : 0;
    var devices = Domoticz.getAllDevices();
    var device = devices && (devices[String(idx)] || devices[idx]);
    if (device) return _defaultDomoticzIcon(device, subidx, idx);
    if (special) {
      if (special.specialType === 'title') return SEPARATOR_DEFAULT_ICON;
      if (special.specialType === 'slidebutton') return 'fas fa-home';
      if (special.specialType === 'custom') return 'fas fa-cube';
      if (special.specialType === 'group') return 'fas fa-object-group';
      if (special.specialType === 'cluster') return 'fas fa-list-check';
      if (special.specialType === 'html') return 'fas fa-code';
      if (special.specialType === 'iframe') return 'fas fa-window-maximize';
      if (special.specialType === 'calendar') return 'fas fa-calendar-alt';
      if (special.specialType === 'publictransport') return 'fas fa-train';
      if (special.specialType === 'timegraph') return 'fas fa-chart-line';
      if (special.specialType === 'xmltvguide') return 'fas fa-tv';
      if (special.specialType === 'lms') return 'fas fa-music';
      if (special.specialType === 'f1') return 'fas fa-flag-checkered';
      if (special.specialType === 'tvgids') return 'fas fa-tv';
      if (special.specialType === 'fullykiosk')
        return 'fas fa-tablet-screen-button';
      if (special.specialType === 'carstatus') return 'fas fa-car';
      if (special.specialType === 'weatherinfo') return 'fas fa-cloud-sun-rain';
      if (special.specialType === 'car') return 'fas fa-car';
      if (special.specialType === 'homeconnect') return 'fas fa-home';
      if (special.specialType === 'mower') return 'fas fa-robot';
      if (special.specialType === 'toon') return 'fas fa-temperature-half';
    }
    return 'fas fa-question';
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

  function _renderCustomImageGrid($picker, images, selectedPath, emptyText) {
    var $grid = $picker.find('.dt-custom-image-grid').empty();
    $picker
      .find('.dt-custom-image-status')
      .toggle(!images.length)
      .text(images.length ? '' : emptyText);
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

  // How a compact Selector Switch shows two to four levels (js/blocks.js
  // getSelectorSwitch()): 1 to 4, or 0 for separate buttons.
  var COMPACT_LAYOUTS = [1, 2, 3, 4, 0];
  function _compactLayout(value) {
    var layout = parseInt(value, 10);
    return COMPACT_LAYOUTS.indexOf(layout) > -1 ? layout : 0;
  }

  // Per-device text style (Device Config -> Text): title/value font size in
  // px and text alignment, applied at runtime by js/blocks.js
  // applyBlockTextStyle(). Stored as fontsize_title/fontsize_value/textalign
  // custom fields, like compactSelector.
  var TEXT_ALIGN_VALUES = ['left', 'center', 'right'];
  var TEXT_VALIGN_VALUES = ['top', 'middle', 'bottom'];

  // keepOutOfRange: a stored size outside 6-100 (the components accept any
  // positive size) is passed on as it is until the user changes the field.
  function _parseTextFontSize(value, keepOutOfRange) {
    var size = parseInt(value, 10);
    if (!(size > 0)) return null;
    return keepOutOfRange ? size : Math.min(100, Math.max(6, size));
  }

  function _parseTextAlign(value) {
    value = String(value || '').toLowerCase();
    return TEXT_ALIGN_VALUES.indexOf(value) > -1 ? value : '';
  }

  function _parseTextVAlign(value) {
    value = String(value || '').toLowerCase();
    return TEXT_VALIGN_VALUES.indexOf(value) > -1 ? value : '';
  }

  function _applyReverseIconField(customFields, options) {
    delete customFields.reverseicon;
    if (options.reverseicon === true) customFields.reverseicon = true;
  }

  function _applyTextStyleFields(customFields, options) {
    delete customFields.fontsize_title;
    delete customFields.fontsize_value;
    delete customFields.textalign;
    delete customFields.textvalign;
    if (options.fontsizeTitle)
      customFields.fontsize_title = options.fontsizeTitle;
    if (options.fontsizeValue)
      customFields.fontsize_value = options.fontsizeValue;
    if (options.textalign) customFields.textalign = options.textalign;
    if (options.textvalign) customFields.textvalign = options.textvalign;
  }

  function _devicePreservedFieldValues(definition) {
    var preserved = {};
    if (definition && Object.prototype.hasOwnProperty.call(definition, 'c')) {
      preserved.c = definition.c;
    }
    return preserved;
  }

  function _deviceCustomFieldsObject(rows, preserved) {
    var customFields = $.extend({}, preserved || {});
    (rows || []).forEach(function (row) {
      if (!row || !row.field) return;
      var field = _normaliseCustomFieldName(row.field);
      if (!field || field === 'title' || field === 'icon' || field === 'c')
        return;
      customFields[field] = _encodeCustomSettingValue(row.value);
    });
    Object.keys(customFields).forEach(function (field) {
      customFields[field] = _encodeCustomSettingValue(customFields[field]);
    });
    return customFields;
  }

  function _widgetPayload(orderKey) {
    var widget = managedWidgets[orderKey];
    var definition = widget.definition || {};
    if (widget.pendingPayload) {
      var pendingEntry = $.extend(true, {}, widget.pendingPayload);
      pendingEntry.id = widget.id;
      pendingEntry.width = _parseWidth(widgetWidths[orderKey]);
      if (widgetHeights[orderKey])
        pendingEntry.height = widgetHeights[orderKey];
      if (widget.pendingTitleEdited) {
        var pendingTitle = String(widgetTitles[orderKey] || '').trim();
        if (pendingTitle) pendingEntry.title = pendingTitle;
        else delete pendingEntry.title;
      } else if (widget.id !== 'camera') {
        // Opening full Widget Config from Device Editor must not drop the title
        // that Device Editor already preserved for regular widget blocks.
        var preservedTitle = String(widgetTitles[orderKey] || '').trim();
        if (preservedTitle) pendingEntry.title = preservedTitle;
      }
      return pendingEntry;
    }
    var entry = {
      id: widget.id,
      width: _parseWidth(widgetWidths[orderKey]),
    };
    var title = String(widgetTitles[orderKey] || '').trim();
    if (title) entry.title = title;
    if (widgetHeights[orderKey]) entry.height = widgetHeights[orderKey];
    var displayOptions = widgetOptions[orderKey] || {};
    if (displayOptions.icon === false) {
      entry.icon = '';
    } else if (displayOptions.iconValue) {
      // Preserve a hand-written custom icon while the visible Icon option stays on.
      entry.icon = displayOptions.iconValue;
    }
    entry.hide_data = displayOptions.hide_data === true;
    entry.last_update = displayOptions.last_update === true;
    if (widgetTitleVisible[orderKey] === false) entry.hide_title = true;
    if (widget.id === 'garbage') {
      entry.displayTitle = widget.title;
      _copyDefinedWidgetProperties(entry, definition, [
        'maxitems',
        'maxdays',
        'glayout',
        'switchtime',
        'daysahead',
        'pickuptime',
        'background',
        'bgspeed',
        'scene',
        'scene_transparency',
        'truck_transparency',
        'hideicon',
        'icon_use_colors',
        'use_colors',
        'use_names',
      ]);
    }

    if (widget.id === 'weather') {
      // Weather Underground blocks are saved as OpenWeather.
      entry.provider = 'openweather';
      _copyDefinedWidgetProperties(entry, definition, [
        'showRain',
        'showDescription',
        'showWind',
        'showGust',
        'icons',
      ]);
    } else if (widget.id === 'calendar') {
      entry.icalurl = definition.icalurl || _legacyCalendarIcalurl(definition);
      _copyDefinedWidgetProperties(entry, definition, ['maxitems']);
    } else if (widget.id === 'clock') {
      entry.clockType = definition.type || 'basicclock';
      _copyDefinedWidgetProperties(entry, definition, [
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
      ]);
    } else if (widget.id === 'publictransport') {
      entry.station = definition.station || 'UT';
      entry.provider = definition.provider || 'treinen';
    } else if (widget.id === 'camera') {
      // Multi-camera blocks use a cameras array instead of the legacy URL fields.
      // Preserve that shape so opening Device Config cannot invalidate the block.
      if (Array.isArray(definition.cameras)) {
        entry.cameras = definition.cameras;
      } else {
        entry.imageUrl = definition.imageUrl || '';
        if (definition.videoUrl) entry.videoUrl = definition.videoUrl;
      }
    } else if (widget.id === 'alarmmeldingen') {
      entry.rss = definition.rss || 'https://www.alarmeringen.nl/feeds/all.rss';
      if (definition.filter) entry.filter = definition.filter;
    } else if (widget.id === 'xmltvguide') {
      // savewidgets.php rejects the whole save when a resubmitted xmltvguide
      // block has no xmltvurl, so it must be carried over explicitly here.
      // The URL normally lives in the global xmltv_url setting rather than on
      // the block itself; only a hand-added block-level override takes
      // precedence over that.
      entry.xmltvurl =
        definition.xmltvurl ||
        (typeof settings !== 'undefined' && settings.xmltv_url) ||
        '';
      _copyDefinedWidgetProperties(entry, definition, [
        'channels',
        'maxitems',
        'layout',
        'separator',
        'refresh',
      ]);
    } else if (widget.id === 'iframe') {
      // Same requirement as xmltvguide above: frameurl is mandatory server-side.
      entry.frameurl = definition.frameurl || '';
      _copyDefinedWidgetProperties(entry, definition, [
        'scrollbars',
        'iframeHeight',
        'scaletofit',
        'aspectratio',
        'forcerefresh',
        'refresh',
      ]);
    } else if (widget.id === 'radio') {
      // Same requirement as xmltvguide/iframe above: savewidgets.php rejects
      // the whole save when a resubmitted radio block has no tracks, so the
      // station list must be carried over explicitly (it lives on the block
      // itself, not in custom_fields, which savewidgets.php never reads for
      // it). A block that only sets other properties (e.g. blocks['streamplayer']
      // = {image: 'radio.png'}, per the documented syntax) relies on the
      // legacy _STREAMPLAYER_TRACKS global instead, so fall back to that.
      entry.tracks = Array.isArray(definition.tracks)
        ? definition.tracks
        : typeof window !== 'undefined' &&
            Array.isArray(window._STREAMPLAYER_TRACKS)
          ? window._STREAMPLAYER_TRACKS
          : [];
    } else if (widget.id === 'log') {
      if (typeof definition.scrolltimeout !== 'undefined')
        entry.scrolltimeout = definition.scrolltimeout;
      entry.ascending = definition.ascending !== false;
      _copyDefinedWidgetProperties(entry, definition, [
        'aspectratio',
        'maxitems',
      ]);
      if (typeof definition.height !== 'undefined')
        entry.logHeight = definition.height;
    } else if (widget.id === 'owm') {
      _copyDefinedWidgetProperties(entry, definition, [
        'apikey',
        'layout',
        'city',
        'country',
      ]);
    } else if (widget.id === 'timegraph') {
      // idx is a protected/common property (see protectedCustomDeviceProperties
      // below), so it never survives the generic custom_fields fallback and
      // must be copied explicitly or a resize-only Device Editor save would
      // silently drop the block's main Domoticz device.
      _copyDefinedWidgetProperties(entry, definition, [
        'idx',
        'duration',
        'xTicks',
        'yTicks',
        'xLabels',
        'animation',
        'lineTension',
        'pointRadius',
        'values',
      ]);
      if (typeof definition.height !== 'undefined')
        entry.timegraphHeight = definition.height;
    }

    // savewidgets.php rebuilds the managed block section. Re-submit every safe
    // existing property so a Device Editor save cannot erase custom widget
    // parameters created in Widget Config or added by hand.
    entry.custom_fields = _widgetCustomFields(definition);

    return entry;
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
    var $active = $(
      '.dt-container .screen.swiper-slide-active[data-screenindex]'
    );
    if (!$active.length) {
      $active = $('.dt-container .screen[data-screenindex]:visible').first();
    }
    if ($('.screenstandby:visible').length) return 'standby';
    var fromDom = parseInt($active.attr('data-screenindex'), 10);
    return fromDom > 0 ? fromDom : 1;
  }

  /** Numeric screen for PHP endpoints; standby is sent as the string "standby". */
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

  // widget_* catalog keys always name a widget, also when the block has an idx.
  function _catalogWidgetFromReference(reference) {
    return typeof reference === 'string' && /^widget_/.test(reference)
      ? _widgetFromReference(reference)
      : null;
  }

  // The old calendars: [{calendar: {icalurl}, color}] form of a Calendar
  // widget, as js/components/calendar.js converts it, so that saving the
  // screen does not fail on a widget without icalurl.
  function _legacyCalendarIcalurl(definition) {
    var result = {};
    var count = 0;
    var legacy = definition && definition.calendars;
    if (!Array.isArray(legacy)) return '';
    legacy.forEach(function (item, index) {
      var ics = item && item.calendar && item.calendar.icalurl;
      if (typeof ics !== 'string' || !ics) return;
      result['calendar' + index] = {
        ics: ics,
        color: (item && item.color) || 'white',
      };
      count++;
    });
    return count ? result : '';
  }

  function _getAllManagedGridItems() {
    var ordered = [];
    var seen = {};
    _activeScreenDom()
      .children('.dt-grid-layout')
      .children('.dt-grid-item')
      .each(function (index) {
        var reference = String($(this).attr('data-grid-block') || '');
        var definition =
          typeof blocks !== 'undefined' && blocks[reference]
            ? blocks[reference]
            : null;
        var grid = {
          x: _gridValue(this, '--dt-grid-x', 1),
          y: _gridValue(this, '--dt-grid-y', index + 1),
          w: _gridValue(this, '--dt-grid-w', 1),
          h: _gridValue(this, '--dt-grid-h', 1),
        };
        if (!definition) {
          // A tile without a blocks[] definition stays on the grid as it is.
          if (reference) gridExtras.push({ ref: reference, grid: grid });
          return;
        }
        var special = _specialFromReference(reference);
        if (special) {
          if (!seen[special.orderKey]) {
            seen[special.orderKey] = true;
            special.grid = grid;
            ordered.push(special);
          }
          return;
        }
        var catalogWidget = _catalogWidgetFromReference(reference);
        if (catalogWidget) {
          if (!seen[catalogWidget.orderKey]) {
            seen[catalogWidget.orderKey] = true;
            catalogWidget.reference = reference;
            catalogWidget.grid = grid;
            ordered.push(catalogWidget);
          }
          return;
        }
        var ck = _toCompositeKey(definition);
        if (ck) {
          var deviceKey = _deviceOrderKey(ck);
          if (!seen[deviceKey]) {
            seen[deviceKey] = true;
            ordered.push({
              kind: 'device',
              ck: ck,
              orderKey: deviceKey,
              reference: reference,
              grid: grid,
            });
          }
          return;
        }
        var widget = _widgetFromReference(reference);
        if (widget && !seen[widget.orderKey]) {
          seen[widget.orderKey] = true;
          widget.reference = reference;
          widget.grid = grid;
          ordered.push(widget);
          return;
        }
        gridExtras.push({ ref: reference, grid: grid });
      });
    return ordered;
  }

  function _gridValue(element, property, fallback) {
    var value = parseInt(element.style.getPropertyValue(property), 10);
    return value > 0 ? value : fallback;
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

  function _getAllManagedItems() {
    var seen = {};
    var ordered = [];
    if (typeof columns === 'undefined') return ordered;

    var columnKeys = [];
    var $activeScreen = _activeScreenDom();
    var standbyScreen = _activeScreenTarget() === 'standby';
    function addColumnKey(rawKey) {
      var columnKey = String(rawKey);
      // The topbar column is not managed by the editor.
      if (columnKey === 'bar') return;
      // The standby DOM prefixes its columns with 'standby'; columns_standby
      // does not, so strip it before looking for duplicates.
      if (standbyScreen) columnKey = columnKey.replace(/^standby/, '');
      if (columnKeys.indexOf(columnKey) < 0) {
        columnKeys.push(columnKey);
      }
    }
    $activeScreen.find('[data-colindex]').each(function () {
      addColumnKey($(this).attr('data-colindex'));
    });

    // Standby uses columns_standby, not screens[].
    if (_activeScreenTarget() === 'standby') {
      if (typeof columns_standby !== 'undefined' && columns_standby) {
        Object.keys(columns_standby).forEach(addColumnKey);
      }
    }

    columnKeys.forEach(function (colKey) {
      var lookupKey = String(colKey);
      var col =
        standbyScreen &&
        typeof columns_standby !== 'undefined' &&
        columns_standby[lookupKey]
          ? columns_standby[lookupKey]
          : columns[standbyScreen ? 'standby' + lookupKey : lookupKey];
      if (col && Array.isArray(col.blocks)) {
        col.blocks.forEach(function (b) {
          var special = _specialFromReference(b);
          if (special) {
            if (!seen[special.orderKey]) {
              seen[special.orderKey] = true;
              ordered.push(special);
            }
            return;
          }
          // A catalog widget (widget_timegraph carries an idx) is a widget,
          // not a device.
          var catalogWidget = _catalogWidgetFromReference(b);
          if (catalogWidget) {
            if (!seen[catalogWidget.orderKey]) {
              seen[catalogWidget.orderKey] = true;
              ordered.push(catalogWidget);
            }
            return;
          }
          var ck = _toCompositeKey(b);
          if (
            !ck &&
            typeof b === 'string' &&
            typeof blocks !== 'undefined' &&
            blocks[b]
          ) {
            ck = _toCompositeKey(blocks[b]);
          }
          if (ck) {
            var deviceKey = _deviceOrderKey(ck);
            if (!seen[deviceKey]) {
              seen[deviceKey] = true;
              ordered.push({
                kind: 'device',
                ck: ck,
                orderKey: deviceKey,
                reference:
                  typeof b === 'string' ? b : _stableDeviceReference(ck),
              });
            }
            return;
          }

          var widget = _widgetFromReference(b);
          if (widget && !seen[widget.orderKey]) {
            seen[widget.orderKey] = true;
            ordered.push(widget);
            return;
          }
          // Anything else that is declared in blocks[] (a second clock, a
          // component of its own) is carried along unchanged. The standby
          // screen has its own path (_preserveStandbyExtraBlocks).
          if (
            !standbyScreen &&
            typeof b === 'string' &&
            typeof blocks !== 'undefined' &&
            blocks[b] &&
            !seen['extra:' + b]
          ) {
            seen['extra:' + b] = true;
            columnExtras.push({
              ref: b,
              width: _parseWidth(blocks[b].width),
            });
          }
        });
      }
    });
    return ordered;
  }

  /* ── count how many sub-values a device type has (0/1 = single) ── */
  function _getSubValueCount(device) {
    if (typeof blocktypes === 'undefined') return 0;
    var bt = blocktypes[device.Type];
    if (!bt) return 0;
    /* check sub-type first */
    var proto = bt;
    if (bt.SubType && device.SubType && bt.SubType[device.SubType]) {
      proto = bt.SubType[device.SubType];
    }
    if (Array.isArray(proto.values)) return proto.values.length;
    if (Array.isArray(bt.values)) return bt.values.length;
    return 0;
  }

  /* ── build available device list (Domoticz minus Dashticz) ─── */
  function _getAvailableDevices(managedKeys) {
    var all = Domoticz.getAllDevices();

    /* build fast lookup sets */
    var managedSet = {}; /* all composite keys currently managed */
    var managedFullIdx = {}; /* base idx that is managed WITHOUT a sub-index */
    managedKeys.forEach(function (ck) {
      managedSet[ck] = true;
      var p = _parseCk(ck);
      if (!p.subidx) managedFullIdx[p.idx] = true;
    });

    var available = [];
    Object.keys(all).forEach(function (key) {
      if (!key || key[0] === '_') return; /* internal entries */

      /* group/scene key e.g. 's1' */
      if (_isGroupCk(key)) {
        if (managedSet[key]) return;
        var d = all[key];
        var type = d.Type || 'Group';
        var prefix = type === 'Scene' ? 'Scene_' : 'Group_';
        var plainName = d.Name || key;
        available.push({
          key: key,
          idx: key,
          subidx: 0,
          name: prefix + plainName,
          plainName: plainName,
          type: type,
        });
        return;
      }

      var idx = parseInt(key, 10);
      if (!(idx > 0 && String(idx) === String(key))) return;
      if (managedFullIdx[idx])
        return; /* whole base device is already managed */

      var d = all[key];
      var name = d.Name || 'Device ' + key;
      var type = d.Type || '';
      var subCount = _getSubValueCount(d);

      if (subCount > 1) {
        /* expand into individual sub-device entries */
        for (var s = 1; s <= subCount; s++) {
          var ck = _ck(idx, s);
          if (!managedSet[ck]) {
            available.push({
              key: ck,
              idx: idx,
              subidx: s,
              name: name + '\u00a0(' + s + ')',
              plainName: null,
              type: type,
            });
          }
        }
      } else {
        var ck = _ck(idx, 0);
        if (!managedSet[ck]) {
          available.push({
            key: ck,
            idx: idx,
            subidx: 0,
            name: name,
            plainName: null,
            type: type,
          });
        }
      }
    });

    _sortAvailable(available);
    return available;
  }

  /* ── build and display the modal ───────────────────────────── */
  function _prepareManagedDeviceState() {
    var managedKeys = managedDevices.slice();
    var allDomoticz = Domoticz.getAllDevices();
    var available = _getAvailableDevices(managedKeys);

    /* Populate the regular-device state even when a direct Screen Editor action
       saves without opening the full Device Editor modal. */
    managedKeys.forEach(function (ck) {
      var p = _parseCk(ck);
      var d = allDomoticz[String(p.idx)] || allDomoticz[p.idx];
      deviceNames[ck] = d ? d.Name || 'Device ' + p.idx : 'Device ' + p.idx;
      deviceWidths[ck] = _getConfiguredWidthForCk(ck);
      deviceHeights[ck] = _getConfiguredHeightForCk(ck);
      if (typeof deviceOptions[ck] !== 'undefined') {
        // Already known from a prior openLayoutConfig() round in this same
        // session (_init()'s preserveDeviceState left it in place) - keep
        // it instead of re-deriving from blocks[], which an earlier
        // _saveDeviceConfigOnly() call already made stale for this device.
        return;
      }
      var configured = _getConfiguredBlockForCk(ck) || {};
      var configuredLastUpdate = _lastUpdateOptions(configured);
      var barMode = _isBarDefinition(configured);
      deviceTitles[ck] = configured._dashticzAutoTitle
        ? ''
        : typeof configured.title === 'string'
          ? configured.title
          : '';
      deviceOptions[ck] = {
        icon:
          (typeof configured.image === 'string' && configured.image !== '') ||
          typeof configured.icon === 'undefined' ||
          configured.icon !== '',
        iconValue:
          typeof configured.icon === 'string' && configured.icon !== ''
            ? configured.icon
            : null,
        hide_data: configured.hide_data === true,
        last_update: configuredLastUpdate.last_update,
        last_update_inherited: configuredLastUpdate.last_update_inherited,
        switch: configured.switch === true,
        dial: configured.type === 'dial' && !barMode,
        bar: barMode,
        needle: configured.needle === true,
        // Selector Switch "Compact" layout (js/blocks.js getSelectorSwitch()).
        compactSelector: configured.compactSelector === true,
        compactLayout: _compactLayout(configured.compactLayout),
        reverseicon: configured.reverseicon === true,
        fontsizeTitle: _parseTextFontSize(configured.fontsize_title, true),
        fontsizeValue: _parseTextFontSize(configured.fontsize_value, true),
        textalign: _parseTextAlign(configured.textalign),
        textvalign: _parseTextVAlign(configured.textvalign),
        compactIcons:
          configured.compactIcons && typeof configured.compactIcons === 'object'
            ? $.extend({}, configured.compactIcons)
            : {},
        // See the analogous comment in _specialFromReference() - kept as a
        // tri-state, not coerced to a boolean.
        inverse: configured.inverse,
        barsteps:
          parseInt(configured.barsteps, 10) > 0
            ? parseInt(configured.barsteps, 10)
            : 10,
      };
      deviceTitleVisible[ck] = configured.hide_title !== true;
      deviceCustomFields[ck] = _deviceCustomFieldRows(
        configured,
        deviceTitles[ck]
      );
      devicePreservedFields[ck] = _devicePreservedFieldValues(configured);
    });

    if (layoutEditorBaseline && layoutEditorBaselineState === null) {
      layoutEditorBaselineState = _graftSignature(layoutEditorBaseline);
    }
    return { available: available, allDomoticz: allDomoticz };
  }

  // Everything the editor holds for these items (width, height, title,
  // options, custom fields...), to see whether an existing item was edited.
  function _graftSignature(orderKeys) {
    try {
      return JSON.stringify(
        orderKeys.map(function (orderKey) {
          if (orderKey.indexOf('device:') === 0) {
            var ck = orderKey.slice(7);
            return [
              deviceWidths[ck],
              deviceHeights[ck],
              deviceTitles[ck],
              deviceOptions[ck],
              deviceCustomFields[ck],
              deviceTitleVisible[ck],
              devicePreservedFields[ck],
            ];
          }
          if (orderKey.indexOf('widget:') === 0) {
            return [
              widgetWidths[orderKey],
              widgetHeights[orderKey],
              widgetTitles[orderKey],
              widgetOptions[orderKey],
              widgetTitleVisible[orderKey],
              managedWidgets[orderKey] &&
                managedWidgets[orderKey].pendingPayload,
            ];
          }
          var special = managedSpecials[orderKey];
          return special
            ? [
                special.width,
                special.height,
                special.title,
                special.options,
                special.customFields,
                special.showTitle,
              ]
            : null;
        })
      );
    } catch (ignore) {
      return 'unreadable:' + Math.random();
    }
  }

  function _buildAndShowModal() {
    $('#deviceeditorpopup').remove();

    var prepared = _prepareManagedDeviceState();
    var available = prepared.available;
    var allDomoticz = prepared.allDomoticz;

    $('body').append(_buildModalHtml(available, allDomoticz));
    _attachHandlers(available, allDomoticz);
    _wireBackButton('deviceeditorpopup');

    var el = document.getElementById('deviceeditorpopup');
    if (window.bootstrap && window.bootstrap.Modal) {
      window.bootstrap.Modal.getOrCreateInstance(el).show();
    }
  }

  /* ── build the full modal HTML string ──────────────────────── */
  function _buildModalHtml(available, allDomoticz) {
    var t = _translations();
    var html = '';
    html += '<div class="modal fade" id="deviceeditorpopup" tabindex="-1"';
    html += ' aria-labelledby="de-title" aria-hidden="true">';
    html += '<div class="modal-dialog modal-xl modal-dialog-scrollable">';
    html += '<div class="modal-content">';

    /* header */
    html += '<div class="modal-header">';
    html += '<h5 class="modal-title" id="de-title">';
    var modalTitle =
      editorMode === 'dummy'
        ? t.custom_devices
        : editorMode === 'title'
          ? t.separator
          : t.editor_title;
    html +=
      '<i class="fas fa-pencil-alt me-2" aria-hidden="true"></i>' +
      _esc(modalTitle);
    html += '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button>';
    html += '</div>';

    /* body */
    html += '<div class="modal-body">';

    /* section 1 – current devices */
    html +=
      '<h6 class="de-section-title">' + _esc(t.configured_items) + '</h6>';
    html +=
      '<div class="de-device-head" aria-hidden="true"><span class="de-head-width">' +
      _esc(t.width) +
      '</span><span class="de-head-title">' +
      _esc(t.title) +
      '</span><span class="de-head-remove"></span></div>';
    html += '<div id="de-device-list" class="de-device-list">';
    if (managedOrder.length === 0) {
      html += '<div class="de-empty">' + _esc(t.empty_items) + '</div>';
    } else {
      managedOrder.forEach(function (orderKey) {
        if (orderKey.indexOf('widget:') === 0) {
          html += _widgetItemHtml(orderKey);
        } else if (orderKey.indexOf('special:') === 0) {
          html += _specialItemHtml(orderKey);
        } else {
          html += _deviceItemHtml(orderKey.slice(7), allDomoticz, false);
        }
      });
    }
    html += '</div>';

    /* section 2 – the selected add workflow. Dummy/title helper blocks were
       removed from the normal device dropdown and now have their own entry point. */
    var addHeading =
      editorMode === 'dummy'
        ? t.custom_devices
        : editorMode === 'title'
          ? t.separator
          : t.add_device;
    html += '<h6 class="de-section-title mt-3">' + _esc(addHeading) + '</h6>';
    html += '<div id="de-add-rows">';
    html +=
      editorMode === 'devices'
        ? _addRowHtml(available)
        : _specialAddRowHtml(editorMode);
    html += '</div>';

    html += '</div>'; /* modal-body */

    /* footer */
    html += '<div class="modal-footer">';
    if (typeof _PHP_INSTALLED !== 'undefined' && !_PHP_INSTALLED) {
      html += '<span class="text-danger me-auto de-nophp">';
      html +=
        '<i class="fas fa-exclamation-triangle me-1" aria-hidden="true"></i>';
      html += 'PHP not available — saving is disabled.';
      html += '</span>';
    }
    if (openedFromAddMenu) html += _backButtonHtml();
    html +=
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.close) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="de-save-btn"';
    if (typeof _PHP_INSTALLED !== 'undefined' && !_PHP_INSTALLED) {
      html += ' disabled';
    }
    html +=
      '><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div>';

    html += '</div></div></div>'; /* content, dialog, modal */
    return html;
  }

  function _configButtonHtml(orderKey, label) {
    var t = _translations();
    return (
      '<button type="button" class="btn btn-outline-secondary btn-sm de-config-btn" ' +
      'data-order-key="' +
      _esc(orderKey) +
      '" title="' +
      _esc(label || t.configure) +
      '" aria-label="' +
      _esc(label || t.configure) +
      '">' +
      '<i class="fas fa-cog" aria-hidden="true"></i></button>'
    );
  }

  /* opts.hideButtons: renders the icon/image row without the add/remove
     controls, for a popup with exactly one fixed icon field rather than a
     repeatable custom-fields list (see _quickOptionsHtml() below). Every
     icon/image row also carries data-icon-default, the value to restore if
     the source is switched from Image back to Icon - single-field callers
     rely on this; the full custom-fields grid's own wiring (_showConfigPopup)
     tracks its own effective/default icon instead and ignores it. */
  function _customFieldRowHtml(row, opts) {
    var t = _translations();
    row = row || { field: '', setting: '' };
    var isSystem = row.system === true;
    var field = String(row.field || '');
    var lowerField = field.toLowerCase();
    var isIconSource = lowerField === 'icon' || lowerField === 'image';
    var hideButtons = !!(opts && opts.hideButtons);
    var rowClass = 'de-custom-field-row input-group input-group-sm mb-2';
    if (isIconSource) rowClass += ' de-icon-field-row';
    if (isSystem) rowClass += ' de-system-field-row';
    return (
      '<div class="' +
      rowClass +
      '"' +
      (row.generated === true
        ? ' data-generated-icon="true" data-initial-setting="' +
          _esc(row.setting || '') +
          '"'
        : '') +
      (isIconSource
        ? ' data-icon-default="' +
          _esc(lowerField === 'icon' ? row.setting || '' : '') +
          '"'
        : '') +
      '>' +
      (isIconSource
        ? '<select class="form-select de-custom-field-name de-icon-source" aria-label="' +
          _esc(t.field) +
          '"><option value="icon"' +
          (lowerField === 'icon' ? ' selected' : '') +
          '>' +
          _esc(t.icon) +
          '</option><option value="image"' +
          (lowerField === 'image' ? ' selected' : '') +
          '>' +
          _esc(t.image) +
          '</option></select>'
        : '<input type="text" class="form-control de-custom-field-name" placeholder="' +
          _esc(t.field) +
          '" value="' +
          _esc(field) +
          '"' +
          (isSystem ? ' readonly aria-readonly="true"' : '') +
          '>') +
      '<input type="text" class="form-control de-custom-field-setting" placeholder="' +
      _esc(lowerField === 'image' ? 'custom/icon.png' : t.setting) +
      '" value="' +
      _esc(row.setting || '') +
      '">' +
      (isIconSource
        ? '<div class="dropdown-menu dt-custom-image-picker" role="dialog" aria-label="' +
          _esc(t.custom_images) +
          '"><div class="dt-custom-image-status"></div>' +
          '<div class="dt-custom-image-grid"></div></div>'
        : '') +
      (hideButtons
        ? ''
        : '<button type="button" class="btn btn-outline-success de-custom-field-add" title="' +
          _esc(t.add_field) +
          '"><i class="fas fa-plus" aria-hidden="true"></i></button>' +
          '<button type="button" class="btn btn-outline-danger de-custom-field-remove" title="' +
          _esc(t.remove_field) +
          '"' +
          (isSystem ? ' disabled' : '') +
          '><i class="fas fa-minus" aria-hidden="true"></i></button>') +
      '</div>'
    );
  }

  function _customDeviceFieldRowHtml(row) {
    var t = _translations();
    row = row || { field: '', setting: '' };
    return (
      '<div class="cd-custom-field-row input-group input-group-sm mb-2">' +
      '<input type="text" class="form-control cd-custom-field-name" placeholder="' +
      _esc(t.field) +
      '" value="' +
      _esc(row.field || '') +
      '">' +
      '<input type="text" class="form-control cd-custom-field-setting" placeholder="' +
      _esc(t.setting) +
      '" value="' +
      _esc(row.setting || '') +
      '">' +
      '<button type="button" class="btn btn-outline-success cd-custom-field-add" title="' +
      _esc(t.add_field) +
      '"><i class="fas fa-plus" aria-hidden="true"></i></button>' +
      '<button type="button" class="btn btn-outline-danger cd-custom-field-remove" title="' +
      _esc(t.remove_field) +
      '"><i class="fas fa-minus" aria-hidden="true"></i></button>' +
      '</div>'
    );
  }

  function _showCustomDevicePopup() {
    var t = _translations();
    $('#customdevicepopup').remove();

    var html =
      '<div class="modal fade" id="customdevicepopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-cube me-2" aria-hidden="true"></i>' +
      _esc(t.custom_devices) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    // Icon/Update/Title come first, matching the Device Config popup's own
    // top section (see _quickOptionsHtml()). Last update checked by default:
    // without this the created device silently saved last_update: false with
    // no checkbox anywhere to change it until the user separately discovered
    // the gear-icon Device Config popup - it looked like the Custom Device
    // block simply had no last-update support.
    html += _quickOptionsHtml('cd', {
      icon: false,
      iconValue: 'fas fa-cube',
      lastUpdate: true,
      showTitle: true,
    });
    html +=
      '<div class="mb-3"><label class="form-label" for="cd-device-name">' +
      _esc(t.custom_device_name) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="cd-device-name" autocomplete="off">';
    html +=
      '<div class="form-text">' +
      _esc(t.custom_device_name_help) +
      '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="cd-device-idx">' +
      _esc(t.custom_device_idx) +
      '</label>';
    html +=
      '<input type="text" inputmode="numeric" class="form-control" ' +
      'id="cd-device-idx" placeholder="123, s3 or v3">';
    html +=
      '<div class="form-text">' +
      _esc(t.custom_device_idx_help) +
      '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="cd-device-title">' +
      _esc(t.custom_device_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="cd-device-title" autocomplete="off"></div>';
    html +=
      '<div class="cd-custom-fields-section"><h6>' +
      _esc(t.custom_device_options) +
      '</h6>';
    html +=
      '<div class="form-text mb-2">' +
      _esc(t.custom_device_values_help) +
      '</div>';
    html += '<div class="cd-custom-fields">';
    html += _customDeviceFieldRowHtml({ field: 'values', setting: '' });
    html += '</div></div>';
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="cd-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#customdevicepopup');
    _wireQuickOptions('cd', $popup);
    _wireBackButton('customdevicepopup');

    function refreshButtons() {
      var $rows = $popup.find('.cd-custom-field-row');
      $rows.find('.cd-custom-field-add').addClass('d-none');
      $rows.last().find('.cd-custom-field-add').removeClass('d-none');
      $rows.find('.cd-custom-field-remove').prop('disabled', $rows.length <= 1);
    }
    $popup.on('click', '.cd-custom-field-add', function () {
      $popup.find('.cd-custom-fields').append(_customDeviceFieldRowHtml());
      refreshButtons();
      $popup
        .find('.cd-custom-field-row')
        .last()
        .find('.cd-custom-field-name')
        .trigger('focus');
    });
    $popup.on('click', '.cd-custom-field-remove', function () {
      if ($(this).prop('disabled')) return;
      $(this).closest('.cd-custom-field-row').remove();
      refreshButtons();
    });
    refreshButtons();

    $('#cd-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var reference = String($('#cd-device-name').val() || '').trim();
      var rawIdx = String($('#cd-device-idx').val() || '').trim();
      var isVariableIdx = _isCustomVariableIdx(rawIdx);
      // docs/wizard/specialblocks.rst documents 's<idx>' (a group or scene)
      // for this field too; the rest of the editor already keeps that form.
      var isSceneIdx = _isSceneIdx(rawIdx);
      var idx = isVariableIdx
        ? _normalizeCustomVariableIdx(rawIdx)
        : isSceneIdx
          ? _normalizeSceneIdx(rawIdx)
          : parseInt(rawIdx, 10);
      if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference)) {
        $message.addClass('text-danger').text(t.invalid_custom_device_name);
        $('#cd-device-name').trigger('focus');
        return;
      }
      if (
        (typeof blocks !== 'undefined' && blocks[reference]) ||
        managedSpecials[_specialOrderKey(reference)]
      ) {
        $message.addClass('text-danger').text(t.invalid_custom_device_name);
        $('#cd-device-name').trigger('focus');
        return;
      }
      if (
        !isVariableIdx &&
        !isSceneIdx &&
        !(idx > 0 && String(idx) === rawIdx)
      ) {
        $message.addClass('text-danger').text(t.invalid_idx);
        $('#cd-device-idx').trigger('focus');
        return;
      }

      var title = _cutUtf8(
        String($('#cd-device-title').val() || '').trim(),
        100
      );
      var customRows = [];
      var seen = {};
      var valid = true;
      $popup.find('.cd-custom-field-row').each(function () {
        if (!valid) return;
        var rawField = String(
          $(this).find('.cd-custom-field-name').val() || ''
        ).trim();
        var rawSetting = String(
          $(this).find('.cd-custom-field-setting').val() || ''
        ).trim();
        if (!rawField && !rawSetting) return;
        // An empty predefined 'values' row is ignored until given a value.
        if (rawField && !rawSetting && rawField.toLowerCase() === 'values')
          return;
        var field = _normaliseCustomFieldName(rawField);
        var lowerField = field.toLowerCase();
        if (
          !field ||
          !/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(field) ||
          !rawSetting
        ) {
          valid = false;
          $message.addClass('text-danger').text(t.invalid_field);
          $(this)
            .find(!field ? '.cd-custom-field-name' : '.cd-custom-field-setting')
            .trigger('focus');
          return;
        }
        if (seen[lowerField]) {
          valid = false;
          $message.addClass('text-danger').text(t.duplicate_field);
          $(this).find('.cd-custom-field-name').trigger('focus');
          return;
        }
        seen[lowerField] = true;
        // title/icon are now the dedicated fields above, so a hand-typed
        // 'title' or 'icon' row here is rejected as reserved, same as every
        // other protected field name.
        if (protectedCustomDeviceProperties[lowerField]) {
          valid = false;
          $message.addClass('text-danger').text(t.duplicate_field);
          $(this).find('.cd-custom-field-name').trigger('focus');
          return;
        }
        var parsed = _parseCustomSetting(rawSetting);
        if (!parsed.valid) {
          valid = false;
          $message.addClass('text-danger').text(t.invalid_setting);
          $(this).find('.cd-custom-field-setting').trigger('focus');
          return;
        }
        customRows.push({
          field: field,
          setting: rawSetting,
          value: parsed.value,
        });
      });
      if (!valid) return;

      var quickOptions = _readQuickOptions('cd');
      // A custom image path is a regular custom field ('image'), not the
      // dedicated icon slot - matches how Device/Widget Config's own
      // icon/image row saves the two differently (see _showConfigPopup).
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';
      if (iconIsImage && quickOptions.iconValue) {
        customRows.unshift({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      if (title)
        customRows.unshift({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });

      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'custom',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: idx,
        title: title,
        width: 3,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          hide_data: false,
          last_update: quickOptions.lastUpdate,
          switch: false,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('customdevicepopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('customdevicepopup')
    ).show();
  }

  /* Multi Device: a graphical builder for the Custom Device engine's existing
   * blocks[key] = {idx, values:[{idx?, value}, ...]} shape. Each value row
   * without its own idx falls back to the main idx (see formatBlockValues in
   * blocks.js), so no rendering/parsing logic is duplicated here — this popup
   * only produces the same custom_fields.values JSON the Custom Device popup
   * already accepts by hand, and the saved device is a specialType 'custom'
   * device like any other (editable later via the normal device config). */
  function _multiDeviceRowHtml(row) {
    var t = _translations();
    row = row || { idx: '', value: '' };
    // A hand-written row can hold more than idx and value (title, unit...);
    // the whole row is kept so a save writes it back.
    var original = '';
    try {
      original = JSON.stringify(row);
    } catch (ignore) {
      original = '';
    }
    return (
      '<div class="md-value-row input-group input-group-sm mb-2" data-md-original="' +
      _esc(original) +
      '">' +
      '<input type="text" class="form-control md-value-idx" ' +
      'style="max-width:110px" placeholder="' +
      _esc(t.multi_device_row_idx) +
      '" value="' +
      _esc(row.idx === undefined || row.idx === null ? '' : row.idx) +
      '">' +
      '<input type="text" class="form-control md-value-value" placeholder="' +
      _esc(t.multi_device_row_value) +
      '" value="' +
      _esc(row.value === undefined || row.value === null ? '' : row.value) +
      '">' +
      '<button type="button" class="btn btn-outline-success md-value-add" title="' +
      _esc(t.add_value_row) +
      '"><i class="fas fa-plus" aria-hidden="true"></i></button>' +
      '<button type="button" class="btn btn-outline-danger md-value-remove" title="' +
      _esc(t.remove_value_row) +
      '"><i class="fas fa-minus" aria-hidden="true"></i></button>' +
      '</div>'
    );
  }

  /* Shared Icon/Last update/Title checkbox row used by the Multi Device,
     Group and HTML Block quick-add popups below. It mirrors the same three
     options (minus Data/Dial, which don't apply to a quick-add block) the
     full Device Config popup already exposes for an already-placed block,
     so a block created here is just as configurable from the start. The
     Icon field itself reuses the Device/Widget Config custom-fields grid's
     own icon/image row (_customFieldRowHtml with hideButtons: true) instead
     of a plain text input, so a quick-add block can point at a custom image
     the same way an already-placed block can. */
  function _quickOptionsHtml(prefix, defaults) {
    var t = _translations();
    var html =
      '<h6 class="de-section-title">' + _esc(t.display_options) + '</h6>';
    // Icon/Updated/Title as icon buttons, same look as Device Config's own
    // .de-config-option row (#195) - kept on unique per-popup ids (not
    // data-option) since several of these quick-add popups can coexist and
    // _readQuickOptions() below already looked them up that way.
    html +=
      '<div class="d-flex flex-wrap gap-2 mb-3 de-config-options-icons" role="group" aria-label="' +
      _esc(t.display_options) +
      '">';
    [
      {
        id: 'opt-icon',
        icon: 'fas fa-image',
        label: t.icon,
        active: defaults.icon,
      },
      {
        id: 'opt-update',
        icon: 'fas fa-clock',
        label: t.last_update,
        active: defaults.lastUpdate,
      },
      {
        id: 'opt-title',
        icon: 'fas fa-heading',
        label: t.show_title,
        active: defaults.showTitle,
      },
    ].forEach(function (item) {
      html +=
        '<button type="button" class="btn btn-outline-secondary de-config-option' +
        (item.active ? ' active' : '') +
        '" id="' +
        prefix +
        '-' +
        item.id +
        '" aria-pressed="' +
        (item.active ? 'true' : 'false') +
        '" title="' +
        _esc(item.label) +
        '" style="min-width:72px;">' +
        '<i class="' +
        item.icon +
        '" aria-hidden="true"></i>' +
        '<span class="d-block small">' +
        _esc(item.label) +
        '</span></button>';
    });
    html += '</div>';
    html +=
      '<div class="mb-3 ' +
      prefix +
      '-opt-icon-field' +
      (defaults.icon ? '' : ' d-none') +
      '">';
    html += '<label class="form-label">' + _esc(t.icon) + '</label>';
    html += _customFieldRowHtml(
      {
        field: defaults.iconField || 'icon',
        setting: defaults.iconValue || '',
      },
      { hideButtons: true }
    );
    html += '</div>';
    return html;
  }

  /* Call once after appending markup built with _quickOptionsHtml() above,
     with the popup's own jQuery element (for correctly-scoped, leak-free
     event delegation - see _wireIconImagePicker()). */
  function _wireQuickOptions(prefix, $popup) {
    $popup.on('click', '.de-config-option', function () {
      if ($(this).prop('disabled')) return;
      var active = !$(this).hasClass('active');
      $(this)
        .toggleClass('active', active)
        .attr('aria-pressed', active ? 'true' : 'false');
      if ($(this).attr('id') === prefix + '-opt-icon') {
        $('.' + prefix + '-opt-icon-field').toggleClass('d-none', !active);
      }
    });
    _wireIconImagePicker($popup);
  }

  function _readQuickOptions(prefix) {
    var iconChecked = $('#' + prefix + '-opt-icon').hasClass('active');
    var $iconRow = $('.' + prefix + '-opt-icon-field .de-icon-field-row');
    var iconSource =
      $iconRow.find('.de-icon-source').val() === 'image' ? 'image' : 'icon';
    var rawValue = String(
      $iconRow.find('.de-custom-field-setting').val() || ''
    ).trim();
    return {
      icon: iconChecked,
      iconSource: iconSource,
      iconValue: iconChecked ? rawValue || null : null,
      lastUpdate: $('#' + prefix + '-opt-update').hasClass('active'),
      showTitle: $('#' + prefix + '-opt-title').hasClass('active'),
    };
  }

  /* Wire the Icon/Image source toggle and custom-image picker for every
     .de-icon-field-row within $popup - i.e. the single, non-removable icon
     field _quickOptionsHtml() renders for the Screen Editor's quick-add
     popups. Delegated on the popup's own element (removed from the DOM,
     handlers and all, once the popup closes) rather than document, so
     repeatedly opening/closing a popup never accumulates stale listeners.
     The full custom-fields grid's own icon row (Device/Widget Config) wires
     itself instead, since it also has to react to add/remove-field
     bookkeeping this simpler, single-field case doesn't have. */
  function _wireIconImagePicker($popup) {
    if (!$popup || !$popup.length) return;
    var t = _translations();
    function closeCustomImagePickers() {
      $popup.find('.dt-custom-image-picker').removeClass('show');
      $popup
        .find('.de-icon-field-row')
        .removeClass('dt-custom-image-picker-open');
    }
    function openCustomImagePicker($row) {
      if ($row.find('.de-icon-source').val() !== 'image') {
        closeCustomImagePickers();
        return;
      }
      var $picker = $row.find('.dt-custom-image-picker');
      var selectedPath = String(
        $row.find('.de-custom-field-setting').val() || ''
      );
      closeCustomImagePickers();
      $row.addClass('dt-custom-image-picker-open');
      $picker.addClass('show');
      $picker.find('.dt-custom-image-status').show().text(t.loading_images);
      $picker.find('.dt-custom-image-grid').empty();
      _loadCustomImages()
        .done(function (images) {
          _renderCustomImageGrid(
            $picker,
            images,
            selectedPath,
            t.no_custom_images
          );
        })
        .fail(function () {
          $picker.find('.dt-custom-image-grid').empty();
          $picker
            .find('.dt-custom-image-status')
            .show()
            .text(t.custom_images_error);
        });
    }
    $popup.on('change', '.de-icon-source', function () {
      var $row = $(this).closest('.de-icon-field-row');
      var useImage = $(this).val() === 'image';
      $row
        .find('.de-custom-field-setting')
        .val(useImage ? '' : String($row.attr('data-icon-default') || ''))
        .attr('placeholder', useImage ? 'custom/icon.png' : t.setting);
      closeCustomImagePickers();
    });
    $popup.on(
      'click focus',
      '.de-icon-field-row .de-custom-field-setting',
      function () {
        openCustomImagePicker($(this).closest('.de-icon-field-row'));
      }
    );
    $popup.on('click', '.dt-custom-image-option', function () {
      var $row = $(this).closest('.de-icon-field-row');
      $row
        .find('.de-custom-field-setting')
        .val(String($(this).attr('data-image-path') || ''));
      closeCustomImagePickers();
    });
    $popup.on('click', function (event) {
      if (
        $(event.target).closest(
          '.dt-custom-image-picker, .de-custom-field-setting'
        ).length
      )
        return;
      closeCustomImagePickers();
    });
  }

  /* Shared "Back" button for every popup reachable from the Screen Editor's
     Add items tile menu (js/components/simpleblock.js). Placed left of
     Cancel/Close in the footer, matching the Settings popup's own back
     button (js/settings.js). Reuses the existing settings.back translation
     instead of duplicating it under deviceeditor. */
  function _backButtonHtml() {
    var backLabel =
      (typeof language !== 'undefined' &&
        language.settings &&
        language.settings.back) ||
      'Back';
    return (
      '<button type="button" class="btn btn-secondary de-back-btn">' +
      '<i class="fas fa-arrow-left me-1" aria-hidden="true"></i>' +
      _esc(backLabel) +
      '</button>'
    );
  }

  /* Call once after appending markup built with _backButtonHtml() above.
     Tracks the click in a closure variable rather than $popup.data(), since
     deviceeditorpopup's own cleanup handler (_attachHandlers() below) calls
     $(this).remove() on hide - which jQuery documents as also clearing any
     data stored on the element - and can run before this handler depending
     on registration order. */
  function _wireBackButton(popupId) {
    var popup = document.getElementById(popupId);
    var $popup = $(popup);
    var backRequested = false;
    $popup.on('click', '.de-back-btn', function () {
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

  function _showMultiDevicePopup() {
    var t = _translations();
    $('#multidevicepopup').remove();

    var html =
      '<div class="modal fade" id="multidevicepopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-layer-group me-2" aria-hidden="true"></i>' +
      _esc(t.multi_device) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    // Icon and Last update default on (Last update was previously a lone
    // always-checked checkbox with no way to turn it off; Icon had no
    // checkbox at all and always saved the fixed 'fas fa-layer-group' value
    // below) so an unedited save keeps behaving exactly as before. Placed
    // first, matching the Device Config popup's own top section.
    html += _quickOptionsHtml('md', {
      icon: true,
      iconValue: 'fas fa-layer-group',
      lastUpdate: true,
      showTitle: true,
    });
    html +=
      '<div class="mb-3"><label class="form-label" for="md-device-name">' +
      _esc(t.multi_device_name) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="md-device-name" autocomplete="off">';
    html +=
      '<div class="form-text">' +
      _esc(t.multi_device_name_help) +
      '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="md-device-idx">' +
      _esc(t.multi_device_idx) +
      '</label>';
    html +=
      '<input type="number" min="1" step="1" class="form-control" id="md-device-idx">';
    html +=
      '<div class="form-text">' +
      _esc(t.multi_device_idx_help) +
      '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="md-device-title">' +
      _esc(t.multi_device_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="md-device-title" autocomplete="off"></div>';
    html +=
      '<div class="md-values-section"><h6>' +
      _esc(t.multi_device_values) +
      '</h6>';
    html +=
      '<div class="form-text mb-2">' +
      _esc(t.multi_device_values_help) +
      '</div>';
    html += '<div class="md-value-rows">';
    html += _multiDeviceRowHtml({ idx: '', value: '' });
    html += '</div></div>';
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="md-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#multidevicepopup');
    _wireQuickOptions('md', $popup);
    _wireBackButton('multidevicepopup');

    function refreshButtons() {
      var $rows = $popup.find('.md-value-row');
      $rows.find('.md-value-add').addClass('d-none');
      $rows.last().find('.md-value-add').removeClass('d-none');
      $rows.find('.md-value-remove').prop('disabled', $rows.length <= 1);
    }
    $popup.on('click', '.md-value-add', function () {
      $popup.find('.md-value-rows').append(_multiDeviceRowHtml());
      refreshButtons();
      $popup
        .find('.md-value-row')
        .last()
        .find('.md-value-value')
        .trigger('focus');
    });
    $popup.on('click', '.md-value-remove', function () {
      if ($(this).prop('disabled')) return;
      $(this).closest('.md-value-row').remove();
      refreshButtons();
    });
    refreshButtons();

    $('#md-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var reference = String($('#md-device-name').val() || '').trim();
      var rawIdx = String($('#md-device-idx').val() || '').trim();
      var idx = parseInt(rawIdx, 10);
      var title = _cutUtf8(
        String($('#md-device-title').val() || '').trim(),
        100
      );
      if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference)) {
        $message.addClass('text-danger').text(t.invalid_multi_device_name);
        $('#md-device-name').trigger('focus');
        return;
      }
      if (
        (typeof blocks !== 'undefined' && blocks[reference]) ||
        managedSpecials[_specialOrderKey(reference)]
      ) {
        $message.addClass('text-danger').text(t.invalid_multi_device_name);
        $('#md-device-name').trigger('focus');
        return;
      }
      if (!(idx > 0 && String(idx) === rawIdx)) {
        $message.addClass('text-danger').text(t.invalid_idx);
        $('#md-device-idx').trigger('focus');
        return;
      }

      var values = [];
      var valid = true;
      $popup.find('.md-value-row').each(function () {
        if (!valid) return;
        var rawRowIdx = String(
          $(this).find('.md-value-idx').val() || ''
        ).trim();
        var rawValue = String(
          $(this).find('.md-value-value').val() || ''
        ).trim();
        if (!rawRowIdx && !rawValue) return; // silently skip a fully empty row
        if (!rawValue) {
          valid = false;
          $message.addClass('text-danger').text(t.invalid_value_row);
          $(this).find('.md-value-value').trigger('focus');
          return;
        }
        var rowEntry = { value: rawValue };
        if (rawRowIdx) {
          var rowIdx = parseInt(rawRowIdx, 10);
          if (!(rowIdx > 0 && String(rowIdx) === rawRowIdx)) {
            valid = false;
            $message.addClass('text-danger').text(t.invalid_idx);
            $(this).find('.md-value-idx').trigger('focus');
            return;
          }
          rowEntry.idx = rowIdx;
        }
        values.push(rowEntry);
      });
      if (!valid) return;
      if (!values.length) {
        $message.addClass('text-danger').text(t.invalid_value_row);
        return;
      }

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      // Stored the same way a hand-written blocks[key].values JSON field would be:
      // one 'values' custom field whose value is the array itself.
      customRows.push({
        field: 'values',
        setting: JSON.stringify(values),
        value: values,
      });

      var quickOptions = _readQuickOptions('md');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';
      if (iconIsImage && quickOptions.iconValue) {
        customRows.unshift({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'custom',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: idx,
        title: title,
        width: 3,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          hide_data: false,
          last_update: quickOptions.lastUpdate,
          switch: false,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('multidevicepopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('multidevicepopup')
    ).show();
  }

  /* Group: Dashticz's own client-side group/scene aggregate block (not to be
   * confused with a plain Domoticz Group/Scene device already offered by the
   * normal Add device dropdown). See docs/blocks/specials/group.rst. Saved
   * as its own specialType 'group' - idx (optional) and devices/longpress/
   * mixed (optional, editable afterwards as custom fields like any Custom
   * device) are the only parameters unique to it; width/title/icon/last
   * update/title-visibility all reuse the same shared options every other
   * quick-add popup on this screen uses. */
  function _showGroupPopup() {
    var t = _translations();
    $('#groupblockpopup').remove();

    var html =
      '<div class="modal fade" id="groupblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-object-group me-2" aria-hidden="true"></i>' +
      _esc(t.group_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    html += _quickOptionsHtml('gb', {
      icon: true,
      iconValue: 'fas fa-object-group',
      lastUpdate: false,
      showTitle: true,
    });
    html +=
      '<div class="mb-3"><label class="form-label" for="gb-device-name">' +
      _esc(t.group_name) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="gb-device-name" autocomplete="off">';
    html +=
      '<div class="form-text">' + _esc(t.group_name_help) + '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="gb-device-idx">' +
      _esc(t.group_idx) +
      '</label>';
    html +=
      '<input type="number" min="1" step="1" class="form-control" id="gb-device-idx">';
    html += '<div class="form-text">' + _esc(t.group_idx_help) + '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="gb-device-devices">' +
      _esc(t.group_devices) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="gb-device-devices" placeholder="1, 3, 5">';
    html +=
      '<div class="form-text">' + _esc(t.group_devices_help) + '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="gb-device-title">' +
      _esc(t.group_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="gb-device-title" autocomplete="off"></div>';
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="gb-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#groupblockpopup');
    _wireQuickOptions('gb', $popup);
    _wireBackButton('groupblockpopup');

    $('#gb-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var reference = String($('#gb-device-name').val() || '').trim();
      var title = _cutUtf8(
        String($('#gb-device-title').val() || '').trim(),
        100
      );
      if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference)) {
        $message.addClass('text-danger').text(t.invalid_group_name);
        $('#gb-device-name').trigger('focus');
        return;
      }
      if (
        (typeof blocks !== 'undefined' && blocks[reference]) ||
        managedSpecials[_specialOrderKey(reference)]
      ) {
        $message.addClass('text-danger').text(t.invalid_group_name);
        $('#gb-device-name').trigger('focus');
        return;
      }

      var rawIdx = String($('#gb-device-idx').val() || '').trim();
      var idx = null;
      if (rawIdx) {
        var parsedIdx = parseInt(rawIdx, 10);
        if (!(parsedIdx > 0 && String(parsedIdx) === rawIdx)) {
          $message.addClass('text-danger').text(t.invalid_idx);
          $('#gb-device-idx').trigger('focus');
          return;
        }
        idx = parsedIdx;
      }

      var rawDevices = String($('#gb-device-devices').val() || '').trim();
      var devices = [];
      if (rawDevices) {
        var invalidDevices = false;
        devices = rawDevices
          .split(/[\s,]+/)
          .filter(function (part) {
            return part !== '';
          })
          .map(function (part) {
            var n = parseInt(part, 10);
            if (!(n > 0 && String(n) === part)) invalidDevices = true;
            return n;
          });
        if (invalidDevices) {
          $message.addClass('text-danger').text(t.invalid_group_devices);
          $('#gb-device-devices').trigger('focus');
          return;
        }
      }
      if (!idx && !devices.length) {
        $message.addClass('text-danger').text(t.invalid_group_devices);
        $('#gb-device-devices').trigger('focus');
        return;
      }

      var quickOptions = _readQuickOptions('gb');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';
      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      if (devices.length) {
        customRows.push({
          field: 'devices',
          setting: JSON.stringify(devices),
          value: devices,
        });
      }

      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'group',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: idx,
        title: title,
        width: 3,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('groupblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('groupblockpopup')
    ).show();
  }

  // Cluster device picker markup, shared between the quick-add popup
  // (_showClusterPopup) and the generic Device Config popup's own Cluster
  // section (_showConfigPopup's isClusterBlock branch), so adding/removing
  // rows looks and behaves identically whether creating or editing.
  function _clusterDeviceOptionsHtml(t, deviceList, pendingDevices) {
    var picked = {};
    pendingDevices.forEach(function (d) {
      picked[d.idx] = true;
    });
    var html = '<option value="">— ' + _esc(t.select_item) + ' —</option>';
    deviceList.forEach(function (d) {
      if (picked[d.idx]) return;
      html +=
        '<option value="' +
        _esc(d.idx) +
        '" data-name="' +
        _esc(d.plainName || d.name) +
        '">' +
        _esc(d.name) +
        ' (IDX ' +
        _esc(d.idx) +
        ')</option>';
    });
    return html;
  }

  // Icons a Cluster row can show in front of its name (Font Awesome, free
  // set) - the same look as the HP iLO widget's rows. A row's icon setting
  // is '' (none, the default for existing clusters), 'auto' (chosen by
  // js/components/cluster.js from the device's own type) or one of these.
  var CLUSTER_ICON_PRESETS = [
    ['fas fa-lightbulb', 'Light'],
    ['fas fa-plug', 'Plug'],
    ['fas fa-power-off', 'Power'],
    ['fas fa-toggle-on', 'Toggle'],
    ['fas fa-thermometer-half', 'Temperature'],
    ['fas fa-droplet', 'Humidity'],
    ['fas fa-wind', 'Wind'],
    ['fas fa-cloud-rain', 'Rain'],
    ['fas fa-sun', 'Sun / lux'],
    ['fas fa-bolt', 'Energy'],
    ['fas fa-gauge-high', 'Gauge'],
    ['fas fa-fan', 'Fan'],
    ['fas fa-fire', 'Heating'],
    ['fas fa-snowflake', 'Cooling'],
    ['fas fa-clock', 'Clock'],
    ['fas fa-heart-pulse', 'Health'],
    ['fas fa-server', 'Server'],
    ['fas fa-hard-drive', 'Storage'],
    ['fas fa-microchip', 'Chip'],
    ['fas fa-wifi', 'Network'],
    ['fas fa-battery-full', 'Battery'],
    ['fas fa-door-open', 'Door'],
    ['fas fa-lock', 'Lock'],
    ['fas fa-bell', 'Bell'],
    ['fas fa-person-walking', 'Motion'],
    ['fas fa-car', 'Car'],
    ['fas fa-house', 'House'],
    ['fas fa-circle-info', 'Info'],
  ];

  // The icon pull-down of one pending row: a button with the current icon
  // and a panel of icon-only choices (names as tooltip), like the compact
  // selector's per-level icon picker.
  function _clusterIconPickerHtml(t, d) {
    var current = String(d.icon || '');
    var button =
      current === ''
        ? _esc(t.cluster_icon_none)
        : current === 'auto'
          ? _esc(t.cluster_icon_auto)
          : '<i class="' + _esc(current) + '" aria-hidden="true"></i>';
    var html =
      '<span class="cl-icon-wrap" style="position:relative;flex:0 0 auto;">' +
      '<button type="button" class="btn btn-outline-secondary btn-sm cl-icon-toggle" data-idx="' +
      _esc(d.idx) +
      '" aria-haspopup="true" title="' +
      _esc(t.cluster_icon) +
      '" style="min-width:3.5em;">' +
      button +
      ' <span aria-hidden="true">&#9662;</span></button>' +
      '<span class="cl-icon-panel d-none" style="position:absolute;top:100%;right:0;z-index:1060;width:max-content;min-width:4em;max-height:260px;overflow-x:hidden;overflow-y:auto;padding:4px;margin-top:2px;border:1px solid rgba(128,128,128,.5);border-radius:6px;background:var(--bs-body-bg,#fff);box-shadow:0 4px 12px rgba(0,0,0,.35);">';
    [
      ['', t.cluster_icon_none],
      ['auto', t.cluster_icon_auto],
    ].forEach(function (choice) {
      html +=
        '<button type="button" class="btn btn-sm d-block w-100 text-center cl-icon-choice' +
        (current === choice[0] ? ' active' : '') +
        '" data-idx="' +
        _esc(d.idx) +
        '" data-icon="' +
        choice[0] +
        '">' +
        _esc(choice[1]) +
        '</button>';
    });
    CLUSTER_ICON_PRESETS.forEach(function (p) {
      html +=
        '<button type="button" class="btn btn-sm d-block w-100 text-center cl-icon-choice' +
        (current === p[0] ? ' active' : '') +
        '" data-idx="' +
        _esc(d.idx) +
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

  // Drag the rows of a vertical list into another order with the pointer
  // (mouse, touch or pen), from the handle of a row. $list is the element
  // that holds the rows, options.items the selector of a row, options.handle
  // the selector of its drag handle and options.update is called after a drag
  // that changed the order. Calling this again for the same list does
  // nothing. A row only moves within its own list.
  function _makeSortable($list, options) {
    var list = $list[0];
    if (!list || list._dtSortable) return;
    list._dtSortable = true;
    var dragged = null;
    var startOrder = '';

    function rows() {
      return Array.prototype.slice.call(list.querySelectorAll(options.items));
    }

    function order() {
      return rows()
        .map(function (row) {
          return row.getAttribute('data-idx') || row.getAttribute('data-part');
        })
        .join(',');
    }

    function moveTo(y) {
      var rowsNow = rows();
      var position = rowsNow.indexOf(dragged);
      for (var i = 0; i < rowsNow.length; i++) {
        var row = rowsNow[i];
        if (row === dragged) continue;
        var box = row.getBoundingClientRect();
        var middle = box.top + box.height / 2;
        if (i < position && y < middle) {
          list.insertBefore(dragged, row);
          return;
        }
        if (i > position && y > middle) {
          list.insertBefore(dragged, row.nextSibling);
          return;
        }
      }
    }

    function finish(event) {
      if (!dragged) return;
      var row = dragged;
      dragged = null;
      row.classList.remove('dt-sorting');
      list.classList.remove('dt-sorting-list');
      list.removeEventListener('pointermove', onMove);
      list.removeEventListener('pointerup', finish);
      list.removeEventListener('pointercancel', finish);
      if (
        event &&
        event.pointerId !== undefined &&
        list.releasePointerCapture
      ) {
        try {
          list.releasePointerCapture(event.pointerId);
        } catch (e) {
          // The capture was already released.
        }
      }
      if (order() !== startOrder && options.update) options.update();
    }

    function onMove(event) {
      if (dragged) moveTo(event.clientY);
    }

    list.addEventListener('pointerdown', function (event) {
      if (event.button !== undefined && event.button !== 0) return;
      var handle = event.target.closest(options.handle);
      if (!handle || !list.contains(handle)) return;
      var row = handle.closest(options.items);
      if (!row || row.parentNode !== list) return;
      event.preventDefault();
      dragged = row;
      startOrder = order();
      row.classList.add('dt-sorting');
      list.classList.add('dt-sorting-list');
      if (list.setPointerCapture) {
        try {
          list.setPointerCapture(event.pointerId);
        } catch (e) {
          // Without capture the drag still follows the pointer over the list.
        }
      }
      list.addEventListener('pointermove', onMove);
      list.addEventListener('pointerup', finish);
      list.addEventListener('pointercancel', finish);
    });
  }

  // Drag the device rows into the order they are shown in. The list element
  // itself is kept when the rows are re-rendered, so this is wired once;
  // getList/setList give access to the (re-assignable) pending device array.
  function _wireClusterSort($list, getList, setList) {
    _makeSortable($list, {
      items: '.cl-pending-item',
      handle: '.cl-pending-handle',
      update: function () {
        var current = getList();
        var sorted = [];
        $list.find('.cl-pending-item').each(function () {
          var idx = parseInt($(this).attr('data-idx'), 10);
          var found = current.find(function (d) {
            return d.idx === idx;
          });
          if (found) sorted.push(found);
        });
        if (sorted.length === current.length) setList(sorted);
      },
    });
  }

  function _clusterPendingListHtml(t, pendingDevices, usageList) {
    if (!pendingDevices.length) {
      return '<div class="de-empty">' + _esc(t.cluster_no_devices) + '</div>';
    }
    return pendingDevices
      .map(function (d) {
        var usageSelect =
          usageList && usageList.length
            ? '<select class="form-select form-select-sm cl-usage-select" data-idx="' +
              _esc(d.idx) +
              '" title="' +
              _esc(t.cluster_usage) +
              '">' +
              _clusterUsageOptionsHtml(
                t,
                usageList,
                d.name,
                d.usageIdx || null
              ) +
              '</select>'
            : '';
        return (
          '<div class="de-device-item cl-pending-item" data-idx="' +
          _esc(d.idx) +
          '">' +
          '<span class="cl-pending-handle de-parts-handle" aria-hidden="true"><i class="fas fa-grip-vertical"></i></span>' +
          '<span class="cl-pending-name-group">' +
          '<input type="text" class="form-control form-control-sm cl-name-input" data-idx="' +
          _esc(d.idx) +
          '" value="' +
          _esc(d.title || '') +
          '" placeholder="' +
          _esc(d.name) +
          '" title="' +
          _esc(t.cluster_row_name) +
          '">' +
          '<span class="cl-pending-idx">IDX ' +
          _esc(d.idx) +
          '</span>' +
          '</span>' +
          _clusterIconPickerHtml(t, d) +
          usageSelect +
          '<button type="button" class="btn btn-danger btn-sm cl-remove-btn ms-auto" data-idx="' +
          _esc(d.idx) +
          '" title="' +
          _esc(t.remove) +
          '"><i class="fas fa-minus" aria-hidden="true"></i></button>' +
          '</div>'
        );
      })
      .join('');
  }

  // Excludes Groups/Scenes (idx-less devices, not a plain integer idx a
  // cluster row can switch) and sub-devices (e.g. a TempHumBar's 3 separate
  // data channels, which all share their parent's numeric idx - offering
  // each as a separately "addable" option would let two rows end up
  // pointing at the exact same device, and a sub-device isn't independently
  // switchable in the first place). Otherwise restricted to Domoticz
  // SwitchTypes with a genuine binary on/off state: plain 'On/Off'
  // switches, and Dimmers - a cluster row only ever exposes the toggle
  // (js/components/cluster.js's switchRowHtml() never renders a brightness
  // slider), so a Dimmer here behaves exactly like a plain switch, same as
  // clicking its icon (not its slider) on a normal device tile. SwitchType
  // Blinds/Selectors/etc. are still excluded - those don't have a plain
  // on/off semantic (Blinds is Open/Close/Stop, Selectors are named
  // levels), so offering them as "addable" wouldn't actually behave like a
  // toggle the way Dimmer does.
  function _clusterAvailableDeviceList() {
    var allDevices = Domoticz.getAllDevices();
    return _getAvailableDevices(managedDevices).filter(function (d) {
      if (_isGroupCk(d.key) || d.subidx) return false;
      var live = allDevices[d.idx];
      return (
        !!live && (live.SwitchType === 'On/Off' || live.SwitchType === 'Dimmer')
      );
    });
  }

  // Candidate list for a row's optional companion "consumption" device.
  // Many switches (Shelly/Zigbee2MQTT/Sonoff plugs, etc.) report their
  // wattage through a SEPARATE Domoticz device rather than a field on the
  // switch itself - Domoticz's own Type: 'Usage', or Type: 'General' with
  // SubType: 'kWh' (a combined current-usage + cumulative-energy meter,
  // js/blocktypes.js's SubType.kWh). There is no reliable idx relationship
  // between a switch and its companion device (some gateways happen to
  // create it at switch idx + 1, but that's a gateway convention, not a
  // Domoticz guarantee), so this is picked per row, not auto-detected.
  function _clusterUsageDeviceList() {
    var allDevices = Domoticz.getAllDevices();
    var list = [];
    Object.keys(allDevices).forEach(function (key) {
      if (!key || key[0] === '_') return;
      var idx = parseInt(key, 10);
      if (!(idx > 0 && String(idx) === key)) return;
      var d = allDevices[key];
      var isUsage =
        d.Type === 'Usage' || (d.Type === 'General' && d.SubType === 'kWh');
      if (!isUsage) return;
      list.push({ idx: idx, name: d.Name || 'Device ' + idx });
    });
    return list;
  }

  // Sorts usage-device candidates so ones whose name shares the longest
  // prefix with the switch's own name come first (e.g. "Shelly -
  // shellyswitch-55C83E-1" -> "Shelly - shellyswitch-55C83E-energy") - most
  // gateways name a switch and its companion energy device with a shared
  // prefix, so this is a helpful default ordering, not a strict filter.
  function _clusterSortUsageCandidates(candidates, switchName) {
    var name = String(switchName || '').toLowerCase();
    function commonPrefixLength(otherName) {
      var other = String(otherName || '').toLowerCase();
      var max = Math.min(name.length, other.length);
      var i = 0;
      while (i < max && name[i] === other[i]) i++;
      return i;
    }
    return candidates
      .map(function (c) {
        return { device: c, score: commonPrefixLength(c.name) };
      })
      .sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return a.device.name.localeCompare(b.device.name);
      })
      .map(function (c) {
        return c.device;
      });
  }

  // <option> list for one row's companion-device <select>, sorted by name
  // match to that row's own switch (see _clusterSortUsageCandidates above).
  function _clusterUsageOptionsHtml(t, usageList, switchName, selectedIdx) {
    var sorted = _clusterSortUsageCandidates(usageList, switchName);
    var html = '<option value="">' + _esc(t.cluster_usage_none) + '</option>';
    sorted.forEach(function (d) {
      html +=
        '<option value="' +
        _esc(d.idx) +
        '"' +
        (selectedIdx === d.idx ? ' selected' : '') +
        '>' +
        _esc(d.name) +
        ' (IDX ' +
        _esc(d.idx) +
        ')</option>';
    });
    return html;
  }

  // Candidate list for Temperature mode: plain temperature-reporting
  // devices (Domoticz Type 'Temp', or one of the Temp+Humidity/Baro combo
  // types js/blocktypes.js groups under the same THB display shape),
  // picked directly by their own idx - unlike the switch picker, this does
  // NOT go through _getAvailableDevices()'s sub-value expansion (a
  // Temp+Humidity+Baro device has 3 Dashticz "sub-values", which would
  // otherwise hide the whole device behind three un-offerable idx_1/2/3
  // entries): a Cluster row here reads a device's own .Temp field directly
  // off its single base idx. Like _clusterUsageDeviceList(), does not
  // exclude devices already used elsewhere on the current screen.
  function _clusterTemperatureDeviceList() {
    var TEMP_TYPES = {
      Temp: true,
      'Temp + Humidity': true,
      'Temp + Baro': true,
      'Temp + Humidity + Baro': true,
    };
    var allDevices = Domoticz.getAllDevices();
    var list = [];
    Object.keys(allDevices).forEach(function (key) {
      if (!key || key[0] === '_') return;
      var idx = parseInt(key, 10);
      if (!(idx > 0 && String(idx) === key)) return;
      var d = allDevices[key];
      var isSetpoint =
        String(d.SubType || '').toLowerCase() === 'setpoint' ||
        (/^(setpoint|thermostat)$/i.test(String(d.Type || '')) &&
          d.SetPoint !== undefined);
      if (!TEMP_TYPES[d.Type] && !isSetpoint) return;
      list.push({ idx: idx, name: d.Name || 'Device ' + idx });
    });
    return list;
  }

  // Candidate list for Other ("Overige") mode: every device that is neither
  // a switch (Domoticz reports a SwitchType for all of those: On/Off,
  // Dimmer, Blinds, Selector, Security, ...) nor a temperature reading
  // (see _clusterTemperatureDeviceList()) - humidity, wind, rain, lux,
  // energy meters, text/alert devices, thermostat setpoints, and so on.
  // Each row shows the device's own Data value. Like the temperature list
  // it is picked by base idx, without _getAvailableDevices()'s sub-value
  // expansion.
  function _clusterOtherDeviceList() {
    var allDevices = Domoticz.getAllDevices();
    var temperatureIdx = {};
    _clusterTemperatureDeviceList().forEach(function (d) {
      temperatureIdx[d.idx] = true;
    });
    var list = [];
    Object.keys(allDevices).forEach(function (key) {
      if (!key || key[0] === '_') return;
      var idx = parseInt(key, 10);
      if (!(idx > 0 && String(idx) === key)) return;
      var d = allDevices[key];
      if (d.SwitchType || temperatureIdx[idx]) return;
      list.push({ idx: idx, name: d.Name || 'Device ' + idx });
    });
    return list;
  }

  // Row type -> candidate device list / help text. Switch is the default
  // (mode '' or absent); Temperature and Other are the two sensor-style
  // rows without a toggle.
  function _clusterHelpTextForMode(t, mode) {
    return mode === 'temperature'
      ? t.cluster_devices_help_temperature
      : mode === 'other'
        ? t.cluster_devices_help_other
        : t.cluster_devices_help;
  }

  // Only Switch rows have a toggle (and with it a consumption companion
  // device and a switch size).
  function _clusterUsesSwitchRows(mode) {
    return mode !== 'temperature' && mode !== 'other';
  }

  // Switch vs Temperature vs Other mode buttons, shared between the quick-add popup
  // and the Device Config popup's own Cluster section, plus (Switch mode
  // only) the switch-size field inline next to them - see
  // _clusterSwitchScaleFieldHtml. A Cluster's rows are either all switches
  // (with an optional consumption companion) or all temperature readings,
  // never mixed - see cluster.js. mode is '' (falsy) or 'temperature';
  // anything else, including absent, means the default switch mode.
  // locked disables both buttons: the Device Config popup only ever edits
  // an already-saved cluster (a pending, not-yet-saved block never gets a
  // cog - see openLayoutConfig()), whose devices were picked for one
  // specific mode, so switching there would silently orphan them instead
  // of clearing a pending pick the way the quick-add popup (never locked)
  // does.
  function _clusterModeButtonsHtml(
    idPrefix,
    t,
    mode,
    locked,
    switchScaleValue,
    fontSizeValue
  ) {
    var html =
      '<div class="mb-3"><label class="form-label">' +
      _esc(t.cluster_mode) +
      '</label><div>';
    html += '<div class="d-flex align-items-center gap-3 flex-wrap">';
    html +=
      '<div class="btn-group" role="group" aria-label="' +
      _esc(t.cluster_mode) +
      '">';
    [
      {
        mode: '',
        label: t.cluster_mode_switch,
        icon: 'fas fa-toggle-on',
      },
      {
        mode: 'temperature',
        label: t.cluster_mode_temperature,
        icon: 'fas fa-thermometer-half',
      },
      {
        mode: 'other',
        label: t.cluster_mode_other,
        icon: 'fas fa-ellipsis',
      },
    ].forEach(function (item) {
      var active = (mode || '') === item.mode;
      html +=
        '<button type="button" class="btn btn-outline-secondary cl-mode-button' +
        (active ? ' active' : '') +
        '" data-cluster-mode="' +
        item.mode +
        '"' +
        (locked ? ' disabled' : '') +
        ' aria-pressed="' +
        (active ? 'true' : 'false') +
        '" title="' +
        _esc(locked ? t.cluster_mode_locked_help : item.label) +
        '" style="min-width:96px;">' +
        '<i class="' +
        item.icon +
        '" aria-hidden="true"></i>' +
        '<span class="d-block small">' +
        _esc(item.label) +
        '</span></button>';
    });
    html += '</div>';
    html +=
      '<span id="' +
      _esc(idPrefix) +
      '-switch-scale-slot">' +
      _clusterSwitchScaleFieldHtml(idPrefix, t, mode, switchScaleValue) +
      '</span>';
    html += _clusterFontSizeFieldHtml(idPrefix, t, fontSizeValue);
    html += '</div>';
    if (locked) {
      html +=
        '<div class="form-text">' + _esc(t.cluster_mode_locked_help) + '</div>';
    }
    html += '</div></div>';
    return html;
  }

  // Cluster's switch-size field: only meaningful in Switch mode (Temperature
  // rows have no toggle), so callers re-render this via idPrefix + '-switch-
  // scale-wrap' whenever mode changes instead of always showing it. Stored
  // as the block's optional switchScale custom field (js/components/
  // cluster.js reads it into --cluster-switch-scale, css/creative.css's
  // .cluster-row-switch scales itself with it) - value is the field's
  // current text (empty string means "use the default size").
  function _clusterSwitchScaleFieldHtml(idPrefix, t, mode, value) {
    if (!_clusterUsesSwitchRows(mode)) return '';
    // Compact inline label+input (not a stacked mb-3 block like most
    // fields here) meant to sit right next to the Switch/Temperature
    // buttons this sizes - see _clusterModeButtonsHtml. 10 characters wide
    // per request; the help text moves to a title tooltip instead of a
    // permanent form-text line to keep the pair visually small.
    return (
      '<span class="d-flex align-items-center gap-2" id="' +
      _esc(idPrefix) +
      '-switch-scale-wrap">' +
      '<label class="form-label mb-0 small" for="' +
      _esc(idPrefix) +
      '-switch-scale">' +
      _esc(t.cluster_switch_scale) +
      '</label>' +
      '<input type="number" class="form-control form-control-sm" id="' +
      _esc(idPrefix) +
      '-switch-scale" style="width:10ch;flex:0 0 auto;" min="0.3" max="3" step="0.1" placeholder="1" value="' +
      _esc(value || '') +
      '" title="' +
      _esc(t.cluster_switch_scale_help) +
      '" autocomplete="off">' +
      '</span>'
    );
  }

  // Cluster's font-size field (like HP iLO's font size, but per block):
  // applies to every mode, so unlike the switch size it is never re-rendered
  // on a mode change. Stored as the block's optional fontSize custom field
  // (js/components/cluster.js sets --font-device-title from it).
  function _clusterFontSizeFieldHtml(idPrefix, t, value) {
    return (
      '<span class="d-flex align-items-center gap-2">' +
      '<label class="form-label mb-0 small" for="' +
      _esc(idPrefix) +
      '-font-size">' +
      _esc(t.cluster_font_size) +
      '</label>' +
      '<input type="number" class="form-control form-control-sm" id="' +
      _esc(idPrefix) +
      '-font-size" style="width:10ch;flex:0 0 auto;" min="8" max="60" step="1" placeholder="18" value="' +
      _esc(value || '') +
      '" title="' +
      _esc(t.cluster_font_size_help) +
      '" autocomplete="off">' +
      '</span>'
    );
  }

  // Parses/clamps the font-size field's raw text into a whole number of
  // pixels saveblocks.php will accept (8-60), or null when it should be
  // left unset (empty or non-numeric - meaning "use the default size").
  function _readClusterFontSize(rawValue) {
    var num = parseInt(String(rawValue || '').trim(), 10);
    if (!(num > 0)) return null;
    return Math.min(60, Math.max(8, num));
  }

  // Parses/clamps the switch-size field's raw text into a number saveblocks
  // .php will accept (0.3-3), or null when it should be left unset (empty,
  // non-numeric, or <= 0 - meaning "use the default size").
  function _readClusterSwitchScale(rawValue) {
    var text = String(rawValue || '').trim();
    if (!text) return null;
    var num = parseFloat(text);
    if (!(num > 0)) return null;
    return Math.round(Math.min(3, Math.max(0.3, num)) * 100) / 100;
  }

  /* Cluster: a fixed list of Domoticz devices shown as individually-
   * switchable rows in one block (js/components/cluster.js), rather than
   * Group's single combined toggle. Saved as its own specialType
   * 'cluster' - devices (required, at least one) is its only parameter
   * unique to it; width/title/icon/last update/title-visibility all reuse
   * the same shared options every other quick-add popup on this screen
   * uses. See docs/blocks/specials/cluster.rst. */
  function _showClusterPopup() {
    var t = _translations();
    $('#clusterblockpopup').remove();

    var clusterMode = '';
    var clusterSwitchScaleValue = '';
    var clusterFontSizeValue = '';
    var deviceList = _clusterAvailableDeviceList();
    var usageList = _clusterUsageDeviceList();
    var pendingDevices = [];

    function deviceOptionsHtml() {
      return _clusterDeviceOptionsHtml(t, deviceList, pendingDevices);
    }

    function pendingListHtml() {
      return _clusterPendingListHtml(
        t,
        pendingDevices,
        _clusterUsesSwitchRows(clusterMode) ? usageList : null
      );
    }

    function devicesHelpText() {
      return _clusterHelpTextForMode(t, clusterMode);
    }

    var html =
      '<div class="modal fade" id="clusterblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-list-check me-2" aria-hidden="true"></i>' +
      _esc(t.cluster_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    html += _quickOptionsHtml('cl', {
      icon: true,
      iconValue: 'fas fa-list-check',
      lastUpdate: false,
      showTitle: true,
    });
    html +=
      '<div class="mb-3"><label class="form-label" for="cl-device-name">' +
      _esc(t.cluster_name) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="cl-device-name" autocomplete="off">';
    html +=
      '<div class="form-text">' + _esc(t.cluster_name_help) + '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="cl-device-title">' +
      _esc(t.cluster_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="cl-device-title" autocomplete="off"></div>';
    html += _clusterModeButtonsHtml(
      'cl',
      t,
      clusterMode,
      false,
      clusterSwitchScaleValue,
      clusterFontSizeValue
    );
    html +=
      '<div class="mb-3"><label class="form-label" for="cl-device-select">' +
      _esc(t.cluster_devices) +
      '</label>';
    html += '<div class="d-flex gap-2">';
    html +=
      '<select class="form-select" id="cl-device-select">' +
      deviceOptionsHtml() +
      '</select>';
    html +=
      '<button type="button" class="btn btn-success btn-sm" id="cl-add-device-btn">' +
      '<i class="fas fa-plus" aria-hidden="true"></i></button>';
    html += '</div>';
    html +=
      '<div class="form-text" id="cl-device-help">' +
      _esc(devicesHelpText()) +
      '</div>';
    html +=
      '<div id="cl-device-pending" class="mt-2">' +
      pendingListHtml() +
      '</div>';
    html += '</div>';
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="cl-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#clusterblockpopup');
    _wireQuickOptions('cl', $popup);
    _wireBackButton('clusterblockpopup');

    _wireClusterSort(
      $('#cl-device-pending'),
      function () {
        return pendingDevices;
      },
      function (list) {
        pendingDevices = list;
      }
    );

    $('#cl-add-device-btn').on('click', function () {
      var $select = $('#cl-device-select');
      var idx = parseInt($select.val(), 10);
      if (!(idx > 0)) return;
      var selectedOption = $select.find('option:selected');
      var name = selectedOption.attr('data-name') || String(idx);
      pendingDevices.push({ idx: idx, name: name, icon: 'auto' });
      $select.html(deviceOptionsHtml());
      $('#cl-device-pending').html(pendingListHtml());
    });

    $('#cl-device-pending').on('click', '.cl-icon-toggle', function () {
      var $panel = $(this).siblings('.cl-icon-panel');
      $popup.find('.cl-icon-panel').not($panel).addClass('d-none');
      $panel.toggleClass('d-none');
    });

    $('#cl-device-pending').on('click', '.cl-icon-choice', function () {
      var idx = parseInt($(this).attr('data-idx'), 10);
      var target = pendingDevices.find(function (d) {
        return d.idx === idx;
      });
      if (target) target.icon = String($(this).attr('data-icon') || '');
      $('#cl-device-pending').html(pendingListHtml());
    });

    $popup.on('click', function (event) {
      if (!$(event.target).closest('.cl-icon-toggle, .cl-icon-panel').length)
        $popup.find('.cl-icon-panel').addClass('d-none');
    });

    $('#cl-device-pending').on('click', '.cl-remove-btn', function () {
      var idx = parseInt($(this).attr('data-idx'), 10);
      pendingDevices = pendingDevices.filter(function (d) {
        return d.idx !== idx;
      });
      $('#cl-device-select').html(deviceOptionsHtml());
      $('#cl-device-pending').html(pendingListHtml());
    });

    $('#cl-device-pending').on('change', '.cl-usage-select', function () {
      var idx = parseInt($(this).attr('data-idx'), 10);
      var usageIdx = parseInt($(this).val(), 10) || null;
      var target = pendingDevices.find(function (d) {
        return d.idx === idx;
      });
      if (target) target.usageIdx = usageIdx;
    });

    $('#cl-device-pending').on('input', '.cl-name-input', function () {
      var idx = parseInt($(this).attr('data-idx'), 10);
      var title = _cutUtf8(String($(this).val() || '').trim(), 100);
      var target = pendingDevices.find(function (d) {
        return d.idx === idx;
      });
      if (target) target.title = title;
    });

    $popup.on('input', '#cl-switch-scale', function () {
      clusterSwitchScaleValue = String($(this).val() || '');
    });

    $popup.on('input', '#cl-font-size', function () {
      clusterFontSizeValue = String($(this).val() || '');
    });

    $popup.on('click', '.cl-mode-button', function () {
      var mode = String($(this).attr('data-cluster-mode') || '');
      if (mode === clusterMode) return;
      clusterMode = mode;
      $popup.find('.cl-mode-button').each(function () {
        var active = String($(this).attr('data-cluster-mode') || '') === mode;
        $(this)
          .toggleClass('active', active)
          .attr('aria-pressed', active ? 'true' : 'false');
      });
      // Switch and temperature device sets don't overlap - a pick made
      // under the previous mode would no longer make sense, so clear it
      // rather than leave a stale, now-invalid mix.
      pendingDevices = [];
      deviceList =
        clusterMode === 'temperature'
          ? _clusterTemperatureDeviceList()
          : clusterMode === 'other'
            ? _clusterOtherDeviceList()
            : _clusterAvailableDeviceList();
      $('#cl-device-select').html(deviceOptionsHtml());
      $('#cl-device-pending').html(pendingListHtml());
      $('#cl-device-help').text(devicesHelpText());
      $('#cl-switch-scale-slot').html(
        _clusterSwitchScaleFieldHtml(
          'cl',
          t,
          clusterMode,
          clusterSwitchScaleValue
        )
      );
    });

    $('#cl-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var reference = String($('#cl-device-name').val() || '').trim();
      var title = _cutUtf8(
        String($('#cl-device-title').val() || '').trim(),
        100
      );
      if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference)) {
        $message.addClass('text-danger').text(t.invalid_cluster_name);
        $('#cl-device-name').trigger('focus');
        return;
      }
      if (
        (typeof blocks !== 'undefined' && blocks[reference]) ||
        managedSpecials[_specialOrderKey(reference)]
      ) {
        $message.addClass('text-danger').text(t.invalid_cluster_name);
        $('#cl-device-name').trigger('focus');
        return;
      }
      if (!pendingDevices.length) {
        $message.addClass('text-danger').text(t.invalid_cluster_devices);
        return;
      }

      var quickOptions = _readQuickOptions('cl');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';
      var deviceIdxList = pendingDevices.map(function (d) {
        return d.idx;
      });
      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows.push({
        field: 'devices',
        setting: JSON.stringify(deviceIdxList),
        value: deviceIdxList,
      });
      var titlesMap = {};
      pendingDevices.forEach(function (d) {
        if (d.title) titlesMap[d.idx] = d.title;
      });
      if (Object.keys(titlesMap).length) {
        customRows.push({
          field: 'titles',
          setting: JSON.stringify(titlesMap),
          value: titlesMap,
        });
      }
      var iconsMap = {};
      pendingDevices.forEach(function (d) {
        if (d.icon) iconsMap[d.idx] = d.icon;
      });
      if (Object.keys(iconsMap).length) {
        customRows.push({
          field: 'icons',
          setting: JSON.stringify(iconsMap),
          value: iconsMap,
        });
      }
      var fontSize = _readClusterFontSize($('#cl-font-size').val());
      if (fontSize !== null) {
        customRows.push({
          field: 'fontSize',
          setting: String(fontSize),
          value: fontSize,
        });
      }
      if (_clusterUsesSwitchRows(clusterMode)) {
        var switchScale = _readClusterSwitchScale($('#cl-switch-scale').val());
        if (switchScale !== null) {
          customRows.push({
            field: 'switchScale',
            setting: String(switchScale),
            value: switchScale,
          });
        }
      }
      if (clusterMode === 'temperature') {
        customRows.push({
          field: 'mode',
          setting: 'temperature',
          value: 'temperature',
        });
      } else if (clusterMode === 'other') {
        customRows.push({ field: 'mode', setting: 'other', value: 'other' });
      } else {
        var usageMap = {};
        pendingDevices.forEach(function (d) {
          if (d.usageIdx) usageMap[d.idx] = d.usageIdx;
        });
        if (Object.keys(usageMap).length) {
          customRows.push({
            field: 'usage',
            setting: JSON.stringify(usageMap),
            value: usageMap,
          });
        }
      }

      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'cluster',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 4,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('clusterblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('clusterblockpopup')
    ).show();
  }

  var LMS_REFRESH_OPTIONS = [2, 5, 10, 20, 30, 60];

  // The choices of the moving background, none first (the styles of
  // js/components/lms.js).
  var LMS_VISUALIZERS =
    'none lines led neon mirror dots caps curve center waves'.split(' ');

  // The stored visualizer -> a choice; true is the first version of the
  // option, which had one style only.
  function _lmsVisualizer(value) {
    if (value === true) return 'lines';
    return LMS_VISUALIZERS.indexOf(value) > 0 ? value : 'none';
  }

  // The numbers of the moving background: field, block property,
  // range and default (js/components/lms.js, saveblocks.php).
  var LMS_VISUALIZER_NUMBERS = [
    { key: 'speed', min: 10, max: 300, step: 10, def: 100 },
    { key: 'brightness', min: 10, max: 100, step: 5, def: 35 },
    { key: 'bars', min: 12, max: 48, step: 1, def: 28 },
  ];

  // The stored block (or {}) -> the options of the moving background.
  function _lmsVisualizerOptions(definition) {
    var options = { colors: definition.visualizer_colors === true };
    LMS_VISUALIZER_NUMBERS.forEach(function (number) {
      var value = parseInt(definition['visualizer_' + number.key], 10);
      options[number.key] =
        value >= number.min && value <= number.max ? value : number.def;
    });
    return options;
  }

  /* Server/Port/Username/Password/Test connection/Player/Refresh interval -
   * shared between the Lyrion Music Server quick-add popup (_showLmsPopup)
   * and the normal Device Config popup's own edit view for an already-saved
   * LMS block (_showConfigPopup), so player discovery ("Test connection")
   * only has one implementation. currentPlayer/currentPlayerLabel let the
   * edit view show the configured player's last-known friendly name before
   * the user re-tests the connection (see docs/blocks/specials/lms.rst). */
  /* Mirrors vendor/dashticz/security.php's dashticz_normalize_host_input():
   * strips a pasted scheme ("http://"/"https://"), any trailing path/query/
   * fragment, and an accidentally-included ":port" from the "Server / IP"
   * field, so e.g. "http://192.168.1.6/" resolves instead of producing a
   * malformed double-scheme URL server-side. Applied both before "Test
   * connection" and before save, so the field always reflects what gets
   * persisted. */
  function _normalizeLmsServer(value) {
    var host = String(value || '').trim();
    host = host.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
    host = host.replace(/[/?#].*$/, '');
    host = String(host == null ? '' : host).trim();
    if (host.indexOf('[') === -1 && (host.match(/:/g) || []).length === 1) {
      host = host.slice(0, host.indexOf(':'));
    }
    return host.replace(/\.+$/, '');
  }

  // The ":port" that _normalizeLmsServer() cuts off a pasted address.
  function _lmsPortFromServer(value) {
    var host = String(value || '')
      .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
      .replace(/[/?#].*$/, '');
    if (host.indexOf('[') === -1 && (host.match(/:/g) || []).length === 1) {
      var port = parseInt(host.slice(host.indexOf(':') + 1), 10);
      return port > 0 && port <= 65535 ? port : 0;
    }
    return 0;
  }

  // Cleans the Server field and moves a pasted ":port" to the Port field
  // while that still holds the default.
  function _cleanLmsServerInput($popup, prefix) {
    var $serverInput = $popup.find('#' + prefix + '-lms-server');
    var $portInput = $popup.find('#' + prefix + '-lms-port');
    var pastedPort = _lmsPortFromServer($serverInput.val());
    var server = _normalizeLmsServer($serverInput.val());
    $serverInput.val(server);
    var currentPort = parseInt($portInput.val(), 10);
    if (pastedPort && (!currentPort || currentPort === 9000)) {
      $portInput.val(pastedPort);
    }
    return server;
  }

  function _lmsFieldsHtml(prefix, values) {
    var t = _translations();
    values = values || {};
    // Server/IP + Port and Username + Password each share one row.
    var html =
      '<div class="de-lms-pair mb-3"><div><label class="form-label" for="' +
      prefix +
      '-lms-server">' +
      _esc(t.lms_server) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="' +
      prefix +
      '-lms-server" autocomplete="off" value="' +
      _esc(values.server || '') +
      '"></div>';
    html +=
      '<div><label class="form-label" for="' +
      prefix +
      '-lms-port">' +
      _esc(t.lms_port) +
      '</label>';
    html +=
      '<input type="number" min="1" max="65535" class="form-control" id="' +
      prefix +
      '-lms-port" value="' +
      _esc(values.port || 9000) +
      '"></div></div>';
    html +=
      '<div class="mb-3"><div class="de-lms-pair"><div><label class="form-label" for="' +
      prefix +
      '-lms-username">' +
      _esc(t.lms_username) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="' +
      prefix +
      '-lms-username" autocomplete="off" value="' +
      _esc(values.username || '') +
      '"></div>';
    html +=
      '<div><label class="form-label" for="' +
      prefix +
      '-lms-password">' +
      _esc(t.lms_password) +
      '</label>';
    html +=
      '<input type="password" class="form-control" id="' +
      prefix +
      '-lms-password" autocomplete="off" value="' +
      _esc(values.password || '') +
      '"></div></div>';
    html +=
      '<div class="form-text">' + _esc(t.lms_credentials_help) + '</div></div>';
    html += '<div class="mb-3">';
    html +=
      '<button type="button" class="btn btn-sm dt-btn-green de-lms-test" id="' +
      prefix +
      '-lms-test"><i class="fas fa-plug me-1" aria-hidden="true"></i>' +
      _esc(t.lms_test_connection) +
      '</button>';
    html += '<span class="de-lms-test-status ms-2"></span></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="' +
      prefix +
      '-lms-player">' +
      _esc(t.lms_player) +
      '</label>';
    html +=
      '<select class="form-select de-lms-player" id="' +
      prefix +
      '-lms-player"' +
      (values.player ? '' : ' disabled') +
      '>';
    if (values.player) {
      html +=
        '<option value="' +
        _esc(values.player) +
        '" selected>' +
        _esc(values.playerLabel || values.player) +
        '</option>';
    } else {
      html +=
        '<option value="">' + _esc(t.lms_player_placeholder) + '</option>';
    }
    html += '</select></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="' +
      prefix +
      '-lms-refresh">' +
      _esc(t.lms_refresh_interval) +
      '</label>';
    html += '<select class="form-select" id="' + prefix + '-lms-refresh">';
    // A hand-written interval (15, 120...) stays selectable instead of the
    // browser silently picking the first option.
    var refreshOptions = LMS_REFRESH_OPTIONS.slice();
    var currentRefresh = parseInt(values.refresh, 10);
    if (currentRefresh > 0 && refreshOptions.indexOf(currentRefresh) < 0) {
      refreshOptions.push(currentRefresh);
      refreshOptions.sort(function (a, b) {
        return a - b;
      });
    }
    refreshOptions.forEach(function (seconds) {
      html +=
        '<option value="' +
        seconds +
        '"' +
        (Number(values.refresh || 5) === seconds ? ' selected' : '') +
        '>' +
        seconds +
        ' ' +
        _esc(t.seconds || 'seconds') +
        '</option>';
    });
    html += '</select></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="' +
      prefix +
      '-lms-layout">' +
      _esc(t.lms_layout) +
      '</label><select class="form-select" id="' +
      prefix +
      '-lms-layout"><option value="1"' +
      (Number(values.layout) === 2 ? '' : ' selected') +
      '>' +
      _esc(t.lms_layout_1) +
      '</option><option value="2"' +
      (Number(values.layout) === 2 ? ' selected' : '') +
      '>' +
      _esc(t.lms_layout_2) +
      '</option></select></div>';
    // js/lmsconfig.js adds its Player controls switch right after this one,
    // inside the same .de-lms-switches row, so the two sit side by side.
    html +=
      '<div class="de-lms-switches mb-3">' +
      '<label class="form-check form-switch"><input class="form-check-input de-lms-switch" type="checkbox" id="' +
      prefix +
      '-lms-hide-when-off"' +
      (values.hideWhenOff ? ' checked' : '') +
      '>' +
      '<span class="form-check-label">' +
      _esc(t.lms_hide_when_off) +
      '</span></label></div>';
    html += _lmsVisualizerHtml(prefix, values, t);
    html += '<h6 class="de-section-title">' + _esc(t.lms_text_style) + '</h6>';
    html += '<div class="row g-2 mb-3">';
    [
      {
        key: 'title',
        label: t.lms_title_line,
        size: values.titleSize,
        color: values.titleColor,
        defaultSize: 16,
        defaultColor: '#ffffff',
      },
      {
        key: 'artist',
        label: t.lms_artist_line,
        size: values.artistSize,
        color: values.artistColor,
        defaultSize: 14,
        defaultColor: '#cccccc',
      },
      {
        key: 'station',
        label: t.lms_station_line,
        size: values.stationSize,
        color: values.stationColor,
        defaultSize: 14,
        defaultColor: '#999999',
      },
    ].forEach(function (line) {
      html += '<div class="col-12 col-md-4">';
      html +=
        '<div class="small fw-semibold mb-1">' + _esc(line.label) + '</div>';
      html += '<div class="d-flex gap-2 align-items-end">';
      html +=
        '<div class="flex-grow-1"><label class="form-label small mb-1" for="' +
        prefix +
        '-lms-' +
        line.key +
        '-size">' +
        _esc(t.lms_font_size) +
        '</label>';
      html +=
        '<input type="number" min="8" max="60" class="form-control form-control-sm" id="' +
        prefix +
        '-lms-' +
        line.key +
        '-size" value="' +
        _esc(line.size || '') +
        '" placeholder="' +
        _esc(line.defaultSize) +
        '"></div>';
      html +=
        '<div><label class="form-label small mb-1" for="' +
        prefix +
        '-lms-' +
        line.key +
        '-color">' +
        _esc(t.lms_font_color) +
        '</label>';
      html +=
        '<input type="color" class="form-control form-control-color" id="' +
        prefix +
        '-lms-' +
        line.key +
        '-color" value="' +
        _esc(line.color || line.defaultColor) +
        '"' +
        // A colour input cannot be empty: until it is touched the block has
        // no colour of its own and the theme keeps deciding.
        (line.color ? '' : ' data-lms-unset="1"') +
        ' title="' +
        _esc(t.lms_font_color) +
        '"></div>';
      html += '</div></div>';
    });
    html += '</div>';
    return html;
  }

  // The moving background: the choice, and the options that belong to it.
  function _lmsVisualizerHtml(prefix, values, t) {
    var options = values.visualizerOptions || _lmsVisualizerOptions({});
    var html =
      '<div class="mb-3"><label class="form-label" for="' +
      prefix +
      '-lms-visualizer">' +
      _esc(t.lms_visualizer) +
      '</label><select class="form-select" id="' +
      prefix +
      '-lms-visualizer">';
    LMS_VISUALIZERS.forEach(function (key) {
      html +=
        '<option value="' +
        key +
        '"' +
        (key === _lmsVisualizer(values.visualizer) ? ' selected' : '') +
        '>' +
        _esc(t['lms_visualizer_' + key]) +
        '</option>';
    });
    html +=
      '</select></div><div class="de-lms-visualizer-options">' +
      '<div class="de-lms-pair mb-3">';
    LMS_VISUALIZER_NUMBERS.forEach(function (number) {
      var id = prefix + '-lms-visualizer-' + number.key;
      html +=
        '<div><label class="form-label" for="' +
        id +
        '">' +
        _esc(t['lms_visualizer_' + number.key]) +
        '</label><input type="number" class="form-control" id="' +
        id +
        '" min="' +
        number.min +
        '" max="' +
        number.max +
        '" step="' +
        number.step +
        '" value="' +
        _esc(options[number.key]) +
        '"><div class="form-text">' +
        _esc(t['lms_visualizer_' + number.key + '_help']) +
        '</div></div>';
    });
    return (
      html +
      '</div><div class="de-lms-switches mb-3"><label class="form-check form-switch">' +
      '<input class="form-check-input de-lms-switch" type="checkbox" id="' +
      prefix +
      '-lms-visualizer-colors"' +
      (options.colors ? ' checked' : '') +
      '><span class="form-check-label">' +
      _esc(t.lms_visualizer_colors) +
      '</span></label></div></div>'
    );
  }

  // The options only matter with a background, the number of bars not for the
  // waving lines. Hidden fields keep their value.
  function _toggleLmsVisualizer(prefix, $popup) {
    var style = $popup.find('#' + prefix + '-lms-visualizer').val();
    $popup
      .find('.de-lms-visualizer-options')
      .toggleClass('d-none', style === 'none');
    $popup
      .find('#' + prefix + '-lms-visualizer-bars')
      .parent()
      .toggleClass('d-none', style === 'waves');
  }

  // An empty number is the default, one out of range the nearest allowed.
  function _readLmsVisualizerOptions(prefix, $popup) {
    var id = '#' + prefix + '-lms-visualizer-';
    var options = { colors: $popup.find(id + 'colors').is(':checked') };
    LMS_VISUALIZER_NUMBERS.forEach(function (number) {
      var value = parseInt($popup.find(id + number.key).val(), 10);
      options[number.key] = isNaN(value)
        ? number.def
        : Math.max(number.min, Math.min(number.max, value));
    });
    return options;
  }

  /* Call once after appending markup built with _lmsFieldsHtml() above. */
  function _wireLmsFields(prefix, $popup) {
    var t = _translations();
    $popup.on('change', '#' + prefix + '-lms-visualizer', function () {
      _toggleLmsVisualizer(prefix, $popup);
    });
    _toggleLmsVisualizer(prefix, $popup);
    $popup.on('input change', 'input[data-lms-unset]', function () {
      $(this).removeAttr('data-lms-unset');
    });
    $popup.on('click', '#' + prefix + '-lms-test', function () {
      var $btn = $(this);
      var $status = $popup.find('.de-lms-test-status');
      var $player = $popup.find('#' + prefix + '-lms-player');
      var $serverInput = $popup.find('#' + prefix + '-lms-server');
      var server = _cleanLmsServerInput($popup, prefix);
      var port =
        parseInt($popup.find('#' + prefix + '-lms-port').val(), 10) || 9000;
      if (!server) {
        $status
          .removeClass('text-success')
          .addClass('text-danger')
          .text(t.invalid_lms_server);
        $serverInput.trigger('focus');
        return;
      }
      var previousPlayer = $player.val();
      var block = {
        server: server,
        port: port,
        username: String(
          $popup.find('#' + prefix + '-lms-username').val() || ''
        ).trim(),
        password: String(
          $popup.find('#' + prefix + '-lms-password').val() || ''
        ),
      };
      $btn.prop('disabled', true);
      $status
        .removeClass('text-success text-danger')
        .text(t.lms_testing_connection);
      DT_lms_api.request(block, ['serverstatus', 0, 999], '')
        .then(function (result) {
          var players = (result && result.players_loop) || [];
          $player.empty();
          if (!players.length) {
            $player
              .append(
                '<option value="">' + _esc(t.lms_no_players) + '</option>'
              )
              .prop('disabled', true);
            $status
              .removeClass('text-success')
              .addClass('text-danger')
              .text(t.lms_no_players);
            return;
          }
          players.forEach(function (p) {
            var id = String((p && p.playerid) || '');
            if (!id) return;
            var name = String((p && p.name) || id);
            $player.append(
              '<option value="' + _esc(id) + '">' + _esc(name) + '</option>'
            );
          });
          $player.prop('disabled', false);
          if (
            previousPlayer &&
            $player.find(
              'option[value="' +
                previousPlayer.replace(/\\/g, '\\\\').replace(/"/g, '\\"') +
                '"]'
            ).length
          ) {
            $player.val(previousPlayer);
          }
          $status
            .removeClass('text-danger')
            .addClass('text-success')
            .text(
              t.lms_connection_ok +
                ' — ' +
                players.length +
                ' ' +
                t.lms_players_found
            );
        })
        .catch(function (xhr) {
          var message =
            (xhr && xhr.responseJSON && xhr.responseJSON.error) ||
            t.lms_connection_failed;
          $status
            .removeClass('text-success')
            .addClass('text-danger')
            .text(message);
        })
        .always(function () {
          $btn.prop('disabled', false);
        });
    });
  }

  // An empty size or an untouched colour means "not set": undefined keeps the
  // property out of CONFIG.js so the stylesheet defaults stay in charge.
  function _readLmsSize($popup, id) {
    var size = parseInt($popup.find('#' + id).val(), 10);
    return size > 0 ? size : undefined;
  }

  function _readLmsColor($popup, id) {
    var $input = $popup.find('#' + id);
    return $input.is('[data-lms-unset]')
      ? undefined
      : String($input.val() || '');
  }

  function _readLmsFields(prefix, $popup) {
    return {
      server: _cleanLmsServerInput($popup, prefix),
      port: parseInt($popup.find('#' + prefix + '-lms-port').val(), 10) || 9000,
      username: String(
        $popup.find('#' + prefix + '-lms-username').val() || ''
      ).trim(),
      password: String($popup.find('#' + prefix + '-lms-password').val() || ''),
      player: String($popup.find('#' + prefix + '-lms-player').val() || ''),
      playerLabel: String(
        $popup.find('#' + prefix + '-lms-player option:selected').text() || ''
      ),
      refresh:
        parseInt($popup.find('#' + prefix + '-lms-refresh').val(), 10) || 5,
      layout:
        parseInt($popup.find('#' + prefix + '-lms-layout').val(), 10) === 2
          ? 2
          : 1,
      visualizer: _lmsVisualizer(
        $popup.find('#' + prefix + '-lms-visualizer').val()
      ),
      visualizerOptions: _readLmsVisualizerOptions(prefix, $popup),
      hideWhenOff: $popup
        .find('#' + prefix + '-lms-hide-when-off')
        .is(':checked'),
      titleSize: _readLmsSize($popup, prefix + '-lms-title-size'),
      titleColor: _readLmsColor($popup, prefix + '-lms-title-color'),
      artistSize: _readLmsSize($popup, prefix + '-lms-artist-size'),
      artistColor: _readLmsColor($popup, prefix + '-lms-artist-color'),
      stationSize: _readLmsSize($popup, prefix + '-lms-station-size'),
      stationColor: _readLmsColor($popup, prefix + '-lms-station-color'),
    };
  }

  /* Lyrion Music Server: a read-only "Now Playing" block for one LMS player
   * (js/components/lms.js), configured via player discovery instead of a
   * hand-typed MAC address - see docs/blocks/specials/lms.rst. Like Group/
   * HTML Block, it has no Domoticz idx of its own. */
  function _showLmsPopup() {
    var t = _translations();
    $('#lmsblockpopup').remove();

    var html =
      '<div class="modal fade" id="lmsblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-music me-2" aria-hidden="true"></i>' +
      _esc(t.lms_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    // Icon defaults off, like HTML Block: the cover artwork is this block's
    // own visual, so a leading icon would be redundant unless the user wants one.
    html += _quickOptionsHtml('lm', {
      icon: false,
      iconValue: 'fas fa-music',
      lastUpdate: false,
      showTitle: true,
    });
    html +=
      '<div class="mb-3"><label class="form-label" for="lm-device-title">' +
      _esc(t.lms_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="lm-device-title" autocomplete="off"></div>';
    html += _lmsFieldsHtml('lm', { port: 9000, refresh: 5 });
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="lm-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#lmsblockpopup');
    _wireQuickOptions('lm', $popup);
    _wireLmsFields('lm', $popup);
    _wireBackButton('lmsblockpopup');

    $('#lm-save-btn').on('click', function () {
      if ($(this).prop('disabled')) return;
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var title = _cutUtf8(
        String($('#lm-device-title').val() || '').trim(),
        100
      );
      var lms = _readLmsFields('lm', $popup);
      if (!lms.server) {
        $message.addClass('text-danger').text(t.invalid_lms_server);
        $('#lm-lms-server').trigger('focus');
        return;
      }
      if (!(lms.port > 0 && lms.port <= 65535)) {
        $message.addClass('text-danger').text(t.invalid_lms_port);
        $('#lm-lms-port').trigger('focus');
        return;
      }
      if (!lms.player) {
        $message.addClass('text-danger').text(t.invalid_lms_player);
        $('#lm-lms-player').trigger('focus');
        return;
      }

      var quickOptions = _readQuickOptions('lm');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';
      var reference = _nextSpecialReference('lms');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'lms',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title || lms.playerLabel || '',
        // width/height are classic-layout values. Grid placement uses its own
        // cell counts so 5x8 is not rescaled by gridColumns or treated as px.
        width: 6,
        height: null,
        gridWidth: 5,
        gridHeight: 8,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: false,
        },
        customFields:
          title || lms.playerLabel
            ? [
                {
                  field: 'title',
                  setting: title || lms.playerLabel,
                  value: title || lms.playerLabel,
                  system: true,
                },
              ]
            : [],
        preservedFields: {},
        lmsServer: lms.server,
        lmsPort: lms.port,
        lmsUsername: lms.username,
        lmsPassword: lms.password,
        lmsPlayer: lms.player,
        lmsPlayerLabel: lms.playerLabel,
        lmsRefresh: lms.refresh,
        lmsHideWhenOff: lms.hideWhenOff,
        lmsLayout: lms.layout,
        lmsVisualizer: lms.visualizer,
        lmsVisualizerOptions: lms.visualizerOptions,
        lmsTitleSize: lms.titleSize,
        lmsTitleColor: lms.titleColor,
        lmsArtistSize: lms.artistSize,
        lmsArtistColor: lms.artistColor,
        lmsStationSize: lms.stationSize,
        lmsStationColor: lms.stationColor,
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('lmsblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('lmsblockpopup')
    ).show();
  }

  /* HTML Block: renders a static custom/<file>.html snippet (e.g. an
   * embedded third-party widget) via DT_html (js/components/html.js), which
   * dispatches purely on the presence of a truthy `htmlfile` property - no
   * `type` is written for this block. See docs/blocks/specials/html.rst. */
  function _showHtmlBlockPopup() {
    var t = _translations();
    $('#htmlblockpopup').remove();

    var html =
      '<div class="modal fade" id="htmlblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-code me-2" aria-hidden="true"></i>' +
      _esc(t.html_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    // Icon defaults off ("Default no icon" per docs/blocks/specials/html.rst);
    // an arbitrary HTML snippet has no Domoticz device to derive one from.
    html += _quickOptionsHtml('hb', {
      icon: false,
      iconValue: 'fas fa-code',
      lastUpdate: false,
      showTitle: true,
    });
    html +=
      '<div class="mb-3"><label class="form-label" for="hb-device-name">' +
      _esc(t.html_block_name) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="hb-device-name" autocomplete="off">';
    html +=
      '<div class="form-text">' + _esc(t.html_block_name_help) + '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="hb-device-file">' +
      _esc(t.html_block_file) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="hb-device-file" placeholder="widget.html" autocomplete="off">';
    html +=
      '<div class="form-text">' + _esc(t.html_block_file_help) + '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="hb-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="hb-device-title" autocomplete="off"></div>';
    html +=
      '<div class="mb-3 form-check form-switch"><input class="form-check-input" type="checkbox" id="hb-device-border">';
    html +=
      '<label class="form-check-label" for="hb-device-border">' +
      _esc(t.html_block_border) +
      '</label></div>';
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="hb-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#htmlblockpopup');
    _wireQuickOptions('hb', $popup);
    _wireBackButton('htmlblockpopup');

    $('#hb-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var reference = String($('#hb-device-name').val() || '').trim();
      var title = _cutUtf8(
        String($('#hb-device-title').val() || '').trim(),
        100
      );
      // Same pattern as saveblocks.php, without the names that the editors
      // read as a dummy or device block.
      if (
        !/^[A-Za-z_][A-Za-z0-9_]*$/.test(reference) ||
        /^(?:dummyblock|device)_\d+$/.test(reference)
      ) {
        $message.addClass('text-danger').text(t.invalid_html_block_name);
        $('#hb-device-name').trigger('focus');
        return;
      }
      if (
        (typeof blocks !== 'undefined' && blocks[reference]) ||
        managedSpecials[_specialOrderKey(reference)]
      ) {
        $message.addClass('text-danger').text(t.invalid_html_block_name);
        $('#hb-device-name').trigger('focus');
        return;
      }

      var htmlfile = String($('#hb-device-file').val() || '').trim();
      if (
        !/^[A-Za-z0-9_\-./ ]+\.html?$/i.test(htmlfile) ||
        htmlfile.indexOf('..') > -1
      ) {
        $message.addClass('text-danger').text(t.invalid_html_block_file);
        $('#hb-device-file').trigger('focus');
        return;
      }

      var quickOptions = _readQuickOptions('hb');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';
      var border = $('#hb-device-border').is(':checked');
      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows.push({
        field: 'htmlfile',
        setting: htmlfile,
        value: htmlfile,
      });
      if (border)
        customRows.push({ field: 'border', setting: 'true', value: true });

      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'html',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 3,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('htmlblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('htmlblockpopup')
    ).show();
  }

  /* Repeatable iFrame block - same managedSpecials mechanism as HTML Block
     above (kind:'special', specialType:'iframe'), so any number of
     independently-configured iframes can be placed, unlike the Widgets
     catalog's singleton 'iframe' entry (always the fixed 'widget_iframe'
     key). js/components/frame.js dispatches on a truthy frameurl alone, no
     `type` of its own - see _specialFromReference()'s matching 'iframe'
     branch, which excludes the legacy 'widget_iframe' key so that singleton
     stays on its own Widget Editor path unchanged. */
  function _showIframePopup() {
    var t = _translations();
    $('#iframeblockpopup').remove();

    var html =
      '<div class="modal fade" id="iframeblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-window-maximize me-2" aria-hidden="true"></i>' +
      _esc(t.iframe_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    // Icon defaults on, using the catalog's own iframe icon - unlike HTML
    // Block/Calendar, iframe already has a well-known default icon
    // (js/widgeteditor.js's _usesExplicitEditorDefaultIcon() persists this
    // exact icon for the singleton catalog widget too, to avoid a
    // historical no-icon regression - see its comment for context).
    html += _quickOptionsHtml('if', {
      icon: true,
      iconValue: 'fas fa-window-maximize',
      lastUpdate: false,
      showTitle: true,
    });
    html +=
      '<div class="mb-3"><label class="form-label" for="if-device-url">' +
      _esc(t.iframe_block_url) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="if-device-url" placeholder="https://..." autocomplete="off">';
    html +=
      '<div class="form-text">' +
      _esc(t.iframe_block_url_help) +
      '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="if-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="if-device-title" autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="if-device-height">' +
      _esc(t.iframe_block_height) +
      '</label>';
    html +=
      '<input type="number" class="form-control" id="if-device-height" min="0" autocomplete="off"></div>';
    html +=
      '<div class="mb-3 form-check form-switch"><input class="form-check-input de-switch" type="checkbox" id="if-device-scrollbars" checked>';
    html +=
      '<label class="form-check-label" for="if-device-scrollbars">' +
      _esc(t.iframe_block_scrollbars) +
      '</label></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="if-device-scaletofit">' +
      _esc(t.iframe_block_scaletofit) +
      '</label>';
    html +=
      '<input type="number" class="form-control" id="if-device-scaletofit" min="0" autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="if-device-aspectratio">' +
      _esc(t.iframe_block_aspectratio) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="if-device-aspectratio" autocomplete="off"></div>';
    html +=
      '<div class="mb-3 form-check form-switch"><input class="form-check-input de-switch" type="checkbox" id="if-device-forcerefresh">';
    html +=
      '<label class="form-check-label" for="if-device-forcerefresh">' +
      _esc(t.iframe_block_forcerefresh) +
      '</label></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="if-device-refresh">' +
      _esc(t.iframe_block_refresh) +
      '</label>';
    html +=
      '<input type="number" class="form-control" id="if-device-refresh" min="0" autocomplete="off"></div>';
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="if-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#iframeblockpopup');
    _wireQuickOptions('if', $popup);
    _wireBackButton('iframeblockpopup');

    $('#if-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var title = _cutUtf8(
        String($('#if-device-title').val() || '').trim(),
        100
      );
      var frameurl = String($('#if-device-url').val() || '').trim();
      if (!frameurl || frameurl.length > 2048) {
        $message.addClass('text-danger').text(t.invalid_iframe_block_url);
        $('#if-device-url').trigger('focus');
        return;
      }

      var quickOptions = _readQuickOptions('if');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';
      var height = String($('#if-device-height').val() || '').trim();
      var scrollbars = $('#if-device-scrollbars').is(':checked');
      var scaletofit = String($('#if-device-scaletofit').val() || '').trim();
      var aspectratio = String($('#if-device-aspectratio').val() || '').trim();
      var forcerefresh = $('#if-device-forcerefresh').is(':checked');
      var refresh = String($('#if-device-refresh').val() || '').trim();

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows.push({
        field: 'frameurl',
        setting: frameurl,
        value: frameurl,
      });
      var blockHeight = height ? _parseHeight(height) : null;
      // The scrollbars show unless the block says scrollbars: false.
      if (!scrollbars) {
        customRows.push({
          field: 'scrollbars',
          setting: 'false',
          value: false,
        });
      }
      if (scaletofit) {
        var scaletofitInt = parseInt(scaletofit, 10) || 0;
        if (scaletofitInt > 0) {
          customRows.push({
            field: 'scaletofit',
            setting: String(scaletofitInt),
            value: scaletofitInt,
          });
        }
      }
      if (aspectratio) {
        customRows.push({
          field: 'aspectratio',
          setting: aspectratio,
          value: aspectratio,
        });
      }
      if (forcerefresh) {
        customRows.push({
          field: 'forcerefresh',
          setting: 'true',
          value: true,
        });
      }
      if (refresh) {
        var refreshInt = parseInt(refresh, 10) || 0;
        if (refreshInt > 0) {
          customRows.push({
            field: 'refresh',
            setting: String(refreshInt),
            value: refreshInt,
          });
        }
      }

      var reference = _nextSpecialReference('iframe');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'iframe',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 6,
        height: blockHeight,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('iframeblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('iframeblockpopup')
    ).show();
  }

  /* Calendar's icalurl field, shared by the quick-add popup
     (_showCalendarPopup) and the generic Device Config popup
     (_showConfigPopup's isCalendarBlock branch), same reasoning as
     _graphFieldsHtml/_clusterFieldsHtml above: one row builder used from
     both places via a `prefix`-scoped id/class so the two popups never
     collide. Starts as a single plain-string icalurl (unchanged from
     before); once a second row is added, icalurl becomes the
     name -> {ics, color} object shape js/components/calendar.js already
     accepts for any block regardless of key (see the Widgets catalog's
     own multi-source editor, js/widgeteditor.js's #we-calendar-add, for
     the same shape). */
  function _calendarSourcesFromIcalurl(icalurl) {
    if (typeof icalurl === 'string') {
      return [{ name: '', ics: icalurl, color: 'white' }];
    }
    if (icalurl && typeof icalurl === 'object' && !Array.isArray(icalurl)) {
      var out = [];
      Object.keys(icalurl).forEach(function (name) {
        var source = icalurl[name] || {};
        out.push({
          name: name,
          ics: typeof source.ics === 'string' ? source.ics : '',
          color: typeof source.color === 'string' ? source.color : 'blue',
        });
      });
      if (out.length) {
        // A saved name -> {ics, color} object stays an object, also with one
        // source, so its name and colour survive a save.
        out.keepObject = true;
        return out;
      }
    }
    return [{ name: '', ics: '', color: 'white' }];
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

  function _calendarDefaultSource(index, t) {
    return {
      name: (t.calendar_default_name || 'Calendar') + ' ' + (index + 1),
      ics: '',
      color: index === 0 ? 'white' : 'blue',
    };
  }

  function _calendarSourceRowHtml(prefix, source, index, multi, t) {
    if (!multi) {
      return (
        '<div class="mb-2 de-calendar-row" data-calendar-index="0">' +
        '<label class="form-label" for="' +
        _esc(prefix) +
        '-calendar-url-0">' +
        _esc(t.calendar_block_icalurl) +
        '</label>' +
        '<input type="text" class="form-control de-calendar-url" id="' +
        _esc(prefix) +
        '-calendar-url-0" placeholder="https://..." autocomplete="off" value="' +
        _esc(source.ics || '') +
        '">' +
        '<div class="form-text">' +
        _esc(t.calendar_block_icalurl_help) +
        '</div></div>'
      );
    }
    var color = source.color || 'blue';
    return (
      '<div class="border rounded p-2 mb-2 de-calendar-row" data-calendar-index="' +
      index +
      '">' +
      '<div class="d-flex align-items-center justify-content-between mb-2">' +
      '<strong>' +
      _esc(t.calendar_source || 'Calendar') +
      ' ' +
      (index + 1) +
      '</strong>' +
      '<button type="button" class="btn btn-sm btn-outline-danger de-calendar-remove" aria-label="' +
      _esc(t.calendar_remove || 'Remove calendar') +
      '"><i class="fas fa-minus" aria-hidden="true"></i></button></div>' +
      '<div class="mb-2"><label class="form-label">' +
      _esc(t.calendar_name || 'Name') +
      '</label>' +
      '<input type="text" class="form-control form-control-sm de-calendar-name" maxlength="100" value="' +
      _esc(source.name || '') +
      '"></div>' +
      '<div class="mb-2"><label class="form-label">' +
      _esc(t.ics_url || 'ICS URL') +
      '</label>' +
      '<input type="url" class="form-control form-control-sm de-calendar-url" maxlength="2048" placeholder="https://…/calendar.ics" value="' +
      _esc(source.ics || '') +
      '"></div>' +
      '<div><label class="form-label">' +
      _esc(t.calendar_color || 'Color') +
      '</label>' +
      '<input type="color" class="form-control form-control-color de-calendar-color" value="' +
      _calendarPickerColor(color) +
      '" data-calendar-color-value="' +
      _esc(color) +
      '"></div></div>'
    );
  }

  function _calendarIsMulti(sources) {
    return sources.length > 1 || sources.keepObject === true;
  }

  function _calendarFieldsHtml(prefix, sources, t) {
    var multi = _calendarIsMulti(sources);
    var html =
      '<div class="de-calendar-fields" data-calendar-prefix="' +
      _esc(prefix) +
      '">';
    html += '<div id="' + _esc(prefix) + '-calendar-list">';
    sources.forEach(function (source, index) {
      html += _calendarSourceRowHtml(prefix, source, index, multi, t);
    });
    html += '</div>';
    html +=
      '<button type="button" class="btn btn-sm btn-outline-success mb-3" id="' +
      _esc(prefix) +
      '-calendar-add"><i class="fas fa-plus me-1" aria-hidden="true"></i>' +
      _esc(t.calendar_add || 'Add calendar') +
      '</button>';
    html += '</div>';
    return html;
  }

  /* Reads every row's current input values back into `sources` (a mutable
     array shared with the caller, same pattern as clusterPendingDevices
     above) so a value typed but not yet blurred is never lost on
     add/remove/Save. */
  function _captureCalendarFields(prefix, $popup, sources) {
    var multi = _calendarIsMulti(sources);
    $popup
      .find('[data-calendar-prefix="' + prefix + '"] .de-calendar-row')
      .each(function () {
        var index = parseInt($(this).attr('data-calendar-index'), 10);
        if (!sources[index]) return;
        sources[index].ics = String(
          $(this).find('.de-calendar-url').val() || ''
        ).trim();
        if (multi) {
          sources[index].name = String(
            $(this).find('.de-calendar-name').val() || ''
          ).trim();
          sources[index].color =
            $(this)
              .find('.de-calendar-color')
              .attr('data-calendar-color-value') ||
            $(this).find('.de-calendar-color').val() ||
            'blue';
        }
      });
  }

  function _wireCalendarFields(prefix, $popup, sources, t) {
    function render() {
      $popup.find('#' + prefix + '-calendar-list').html(
        sources
          .map(function (source, index) {
            return _calendarSourceRowHtml(
              prefix,
              source,
              index,
              _calendarIsMulti(sources),
              t
            );
          })
          .join('')
      );
    }
    $popup.on('click', '#' + prefix + '-calendar-add', function () {
      _captureCalendarFields(prefix, $popup, sources);
      sources.push(_calendarDefaultSource(sources.length, t));
      render();
    });
    $popup.on(
      'click',
      '[data-calendar-prefix="' + prefix + '"] .de-calendar-remove',
      function () {
        _captureCalendarFields(prefix, $popup, sources);
        var index = parseInt(
          $(this).closest('.de-calendar-row').attr('data-calendar-index'),
          10
        );
        sources.splice(index, 1);
        if (!sources.length) sources.push(_calendarDefaultSource(0, t));
        render();
      }
    );
    $popup.on(
      'input change',
      '[data-calendar-prefix="' + prefix + '"] .de-calendar-color',
      function () {
        $(this).attr('data-calendar-color-value', $(this).val());
      }
    );
  }

  /* Validates and reads back the final icalurl value: a single row stays a
     plain string (unchanged save shape), two or more rows become the
     name -> {ics, color} object js/components/calendar.js accepts. */
  function _readCalendarFields(prefix, $popup, sources, t) {
    _captureCalendarFields(prefix, $popup, sources);
    if (!_calendarIsMulti(sources)) {
      var single = ((sources[0] && sources[0].ics) || '').trim();
      if (!single || single.length > 2048) {
        return { valid: false, reason: 'url' };
      }
      return { valid: true, icalurl: single };
    }
    // Same limits as saveblocks.php: 20 sources, names of at most 100 bytes,
    // http(s) or webcal sources. The maps have no prototype so a name like
    // __proto__ or toString is an ordinary key.
    if (sources.length > 20) return { valid: false, reason: 'toomany' };
    var names = Object.create(null);
    var result = Object.create(null);
    for (var i = 0; i < sources.length; i++) {
      var name = (sources[i].name || '').trim();
      var ics = (sources[i].ics || '').trim();
      if (!name || _utf8Length(name) > 100) {
        return { valid: false, reason: 'name' };
      }
      if (names[name]) return { valid: false, reason: 'duplicate' };
      if (
        !ics ||
        ics.length > 2048 ||
        !/^(?:https?|webcal):\/\/[^\s]+$/i.test(ics)
      ) {
        return { valid: false, reason: 'url' };
      }
      names[name] = true;
      result[name] = { ics: ics, color: sources[i].color || 'blue' };
    }
    return { valid: true, icalurl: result };
  }

  /* Managed-items list subtitle for a Calendar block (see _specialItemHtml
     below) - a single-source block still shows its ICS URL like before;
     a multi-source block shows its calendar names instead of the raw
     saved JSON string. */
  function _calendarBlockDetailText(icalurlRow, fallback, t) {
    var value = icalurlRow && icalurlRow.value;
    if (typeof value === 'string' && value) return value;
    if (value && typeof value === 'object') {
      var names = Object.keys(value);
      if (names.length) {
        return (
          names.length +
          ' ' +
          (t.calendar_source_plural || 'calendars') +
          ': ' +
          names.join(', ')
        );
      }
    }
    return fallback;
  }

  function _calendarFieldsErrorText(t, reason) {
    if (reason === 'name')
      return t.calendar_name_required || 'Enter a name for every calendar.';
    if (reason === 'duplicate')
      return t.calendar_duplicate_name || 'Calendar names must be unique.';
    if (reason === 'toomany')
      return t.calendar_too_many || 'At most 20 calendars are allowed.';
    return t.invalid_calendar_block_icalurl;
  }

  /* Repeatable Calendar block - same managedSpecials mechanism as iFrame/
     HTML Block above (kind:'special', specialType:'calendar'), so any
     number of independently-configured calendars can be placed, unlike
     the Widgets catalog's singleton 'calendar' entry (always the fixed
     'widget_calendar' key). js/components/calendar.js dispatches on a
     truthy icalurl (or an explicit type:'calendar'/legacy calendars
     array) - see _specialFromReference()'s matching 'calendar' branch,
     which excludes the legacy 'widget_calendar' key so that singleton
     stays on its own Widget Editor path unchanged. Starts as a single
     ICS URL field, same as before; the "+" button (_calendarFieldsHtml)
     appends further calendars and Save converts to the multi-source
     icalurl object once two or more rows exist - see the helpers above. */
  function _showCalendarPopup() {
    var t = _translations();
    $('#calendarblockpopup').remove();

    var layoutOptions = [
      ['0', t.calendar_block_layout_0],
      ['1', t.calendar_block_layout_1],
      ['2', t.calendar_block_layout_2],
      ['3', t.calendar_block_layout_3],
      ['4', t.calendar_block_layout_4],
    ];

    var html =
      '<div class="modal fade" id="calendarblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-calendar-alt me-2" aria-hidden="true"></i>' +
      _esc(t.calendar_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    html += _quickOptionsHtml('cal', {
      icon: false,
      iconValue: 'fas fa-calendar-alt',
      lastUpdate: false,
      showTitle: true,
    });
    var calendarSources = [_calendarDefaultSource(0, t)];
    calendarSources[0].name = '';
    html += _calendarFieldsHtml('cal-device', calendarSources, t);
    html +=
      '<div class="mb-3"><label class="form-label" for="cal-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="cal-device-title" autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="cal-device-holidayurl">' +
      _esc(t.calendar_block_holidayurl) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="cal-device-holidayurl" placeholder="https://..." autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="cal-device-layout">' +
      _esc(t.calendar_block_layout) +
      '</label>';
    html += '<select class="form-select" id="cal-device-layout">';
    layoutOptions.forEach(function (option) {
      html +=
        '<option value="' +
        _esc(option[0]) +
        '">' +
        _esc(option[1]) +
        '</option>';
    });
    html += '</select></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="cal-device-maxitems">' +
      _esc(t.calendar_block_maxitems) +
      '</label>';
    html +=
      '<input type="number" class="form-control" id="cal-device-maxitems" min="0" autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="cal-device-weeks">' +
      _esc(t.calendar_block_weeks) +
      '</label>';
    html +=
      '<input type="number" class="form-control" id="cal-device-weeks" min="0" autocomplete="off"></div>';
    html +=
      '<div class="mb-3 form-check form-switch"><input class="form-check-input de-switch" type="checkbox" id="cal-device-lastweek">';
    html +=
      '<label class="form-check-label" for="cal-device-lastweek">' +
      _esc(t.calendar_block_lastweek) +
      '</label></div>';
    html +=
      '<div class="mb-3 form-check form-switch"><input class="form-check-input de-switch" type="checkbox" id="cal-device-isoweek">';
    html +=
      '<label class="form-check-label" for="cal-device-isoweek">' +
      _esc(t.calendar_block_isoweek) +
      '</label></div>';
    html +=
      '<div class="mb-3 form-check form-switch"><input class="form-check-input de-switch" type="checkbox" id="cal-device-startonly">';
    html +=
      '<label class="form-check-label" for="cal-device-startonly">' +
      _esc(t.calendar_block_startonly) +
      '</label></div>';
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="cal-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#calendarblockpopup');
    _wireQuickOptions('cal', $popup);
    _wireBackButton('calendarblockpopup');
    _wireCalendarFields('cal-device', $popup, calendarSources, t);

    $('#cal-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var title = _cutUtf8(
        String($('#cal-device-title').val() || '').trim(),
        100
      );
      var calendarResult = _readCalendarFields(
        'cal-device',
        $popup,
        calendarSources,
        t
      );
      if (!calendarResult.valid) {
        $message
          .addClass('text-danger')
          .text(_calendarFieldsErrorText(t, calendarResult.reason));
        return;
      }
      var icalurl = calendarResult.icalurl;

      var quickOptions = _readQuickOptions('cal');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';
      var holidayurl = String($('#cal-device-holidayurl').val() || '').trim();
      var layout = String($('#cal-device-layout').val() || '0');
      var maxitems = String($('#cal-device-maxitems').val() || '').trim();
      var weeks = String($('#cal-device-weeks').val() || '').trim();
      var lastweek = $('#cal-device-lastweek').is(':checked');
      var isoweek = $('#cal-device-isoweek').is(':checked');
      var startonly = $('#cal-device-startonly').is(':checked');

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows.push({
        field: 'icalurl',
        setting:
          typeof icalurl === 'string' ? icalurl : JSON.stringify(icalurl),
        value: icalurl,
      });
      if (holidayurl) {
        customRows.push({
          field: 'holidayurl',
          setting: holidayurl,
          value: holidayurl,
        });
      }
      if (layout !== '0') {
        customRows.push({
          field: 'layout',
          setting: layout,
          value: parseInt(layout, 10),
        });
      }
      if (maxitems) {
        var maxitemsInt = parseInt(maxitems, 10) || 0;
        if (maxitemsInt > 0) {
          customRows.push({
            field: 'maxitems',
            setting: String(maxitemsInt),
            value: maxitemsInt,
          });
        }
      }
      if (weeks) {
        var weeksInt = parseInt(weeks, 10) || 0;
        if (weeksInt > 0) {
          customRows.push({
            field: 'weeks',
            setting: String(weeksInt),
            value: weeksInt,
          });
        }
      }
      if (lastweek) {
        customRows.push({ field: 'lastweek', setting: 'true', value: true });
      }
      if (isoweek) {
        customRows.push({ field: 'isoweek', setting: 'true', value: true });
      }
      if (startonly) {
        customRows.push({ field: 'startonly', setting: 'true', value: true });
      }

      var reference = _nextSpecialReference('calendar');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'calendar',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 6,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // Like Dashticz 3: write the calendar format and language to the config
      // when they are not configured yet, so they can be edited there and in
      // the Settings menu.
      ['calendarformat', 'calendarlanguage'].forEach(function (name) {
        var configured =
          typeof config !== 'undefined' && typeof config[name] !== 'undefined';
        if (!configured && typeof settings[name] !== 'undefined')
          pendingWidgetSettings[name] = String(settings[name]);
      });
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('calendarblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('calendarblockpopup')
    ).show();
  }

  /* Repeatable Public transport block - same managedSpecials mechanism as
     iFrame/Calendar/HTML Block above (kind:'special',
     specialType:'publictransport'), so any number of independently-
     configured departure boards can be placed, unlike the Widgets
     catalog's singleton 'publictransport' entry (always the fixed
     'widget_publictransport' key). js/components/publictransport.js
     dispatches on a truthy station or tpc - see
     _specialFromReference()'s matching branch, which excludes the legacy
     'widget_publictransport' key. Provider list/labels match the existing
     singleton widget's own Wizard config (js/widgeteditor.js's
     '_ptOption()' calls) for consistency. */
  function _showPublicTransportPopup() {
    var t = _translations();
    $('#publictransportblockpopup').remove();

    var providerOptions = [
      ['treinen', t.publictransport_block_provider_treinen],
      ['ovapi', t.publictransport_block_provider_ovapi],
      ['drgl', t.publictransport_block_provider_drgl],
      ['irailbe', t.publictransport_block_provider_irailbe],
      ['delijnbe', t.publictransport_block_provider_delijnbe],
    ];

    var html =
      '<div class="modal fade" id="publictransportblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-train me-2" aria-hidden="true"></i>' +
      _esc(t.publictransport_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    html += _quickOptionsHtml('pt', {
      icon: true,
      iconValue: 'fas fa-train',
      lastUpdate: false,
      showTitle: true,
    });
    html +=
      '<div class="mb-3"><label class="form-label" for="pt-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="pt-device-title" autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="pt-device-provider">' +
      _esc(t.publictransport_block_provider) +
      '</label>';
    html += '<select class="form-select" id="pt-device-provider">';
    providerOptions.forEach(function (option) {
      html +=
        '<option value="' +
        _esc(option[0]) +
        '">' +
        _esc(option[1]) +
        '</option>';
    });
    html += '</select></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="pt-device-station">' +
      _esc(t.publictransport_block_station) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="pt-device-station" autocomplete="off">';
    html +=
      '<div class="form-text">' +
      _esc(t.publictransport_block_station_help) +
      '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="pt-device-tpc">' +
      _esc(t.publictransport_block_tpc) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="pt-device-tpc" autocomplete="off">';
    html +=
      '<div class="form-text">' +
      _esc(t.publictransport_block_tpc_help) +
      '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="pt-device-direction">' +
      _esc(t.publictransport_block_direction) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="pt-device-direction" autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="pt-device-results">' +
      _esc(t.publictransport_block_results) +
      '</label>';
    html +=
      '<input type="number" class="form-control" id="pt-device-results" min="0" autocomplete="off"></div>';
    html +=
      '<div class="mb-3 form-check form-switch"><input class="form-check-input de-switch" type="checkbox" id="pt-device-showvia" checked>';
    html +=
      '<label class="form-check-label" for="pt-device-showvia">' +
      _esc(t.publictransport_block_showvia) +
      '</label></div>';
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="pt-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#publictransportblockpopup');
    _wireQuickOptions('pt', $popup);
    _wireBackButton('publictransportblockpopup');

    $('#pt-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var title = _cutUtf8(
        String($('#pt-device-title').val() || '').trim(),
        100
      );
      var station = String($('#pt-device-station').val() || '').trim();
      var tpc = String($('#pt-device-tpc').val() || '').trim();
      if (!station && !tpc) {
        $message
          .addClass('text-danger')
          .text(t.invalid_publictransport_block_station);
        $('#pt-device-station').trigger('focus');
        return;
      }

      var quickOptions = _readQuickOptions('pt');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';
      var provider = String($('#pt-device-provider').val() || 'treinen');
      var direction = String($('#pt-device-direction').val() || '').trim();
      var results = String($('#pt-device-results').val() || '').trim();
      var showVia = $('#pt-device-showvia').is(':checked');

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows.push({
        field: 'provider',
        setting: provider,
        value: provider,
      });
      if (station) {
        customRows.push({ field: 'station', setting: station, value: station });
      }
      if (tpc) {
        customRows.push({ field: 'tpc', setting: tpc, value: tpc });
      }
      if (direction) {
        customRows.push({
          field: 'direction',
          setting: direction,
          value: direction,
        });
      }
      if (results) {
        var resultsInt = parseInt(results, 10) || 0;
        if (resultsInt > 0) {
          customRows.push({
            field: 'results',
            setting: String(resultsInt),
            value: resultsInt,
          });
        }
      }
      customRows.push({
        field: 'show_via',
        setting: showVia ? 'true' : 'false',
        value: showVia,
      });

      var reference = _nextSpecialReference('publictransport');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'publictransport',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 3,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('publictransportblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('publictransportblockpopup')
    ).show();
  }

  /* Repeatable Timegraph block - same managedSpecials mechanism as
     Public transport/Calendar/iFrame/HTML Block above (kind:'special',
     specialType:'timegraph'), so any number of independently-configured
     graphs can be placed, unlike the Widgets catalog's singleton
     'timegraph' entry (always the fixed 'widget_timegraph' key). Unlike
     html/iframe/calendar/publictransport above, js/components/timegraph.js
     dispatches on an explicit type:'timegraph' only (no shape-based
     fallback), the same as Group/LMS - see _specialFromReference()'s
     matching branch and configwriter.php's 'timegraph' kind, which both
     write/read that type unconditionally. Scoped to a single graphed
     device per block (idx/duration/height/xTicks/yTicks/xLabels) - the
     existing singleton widget's richer repeatable multi-value-row editor
     (several series in one graph) stays available there for anyone who
     needs it, same as hand-editing custom/CONFIG.js already supports
     every timegraph.js field regardless. */
  function _showTimegraphPopup() {
    var t = _translations();
    $('#timegraphblockpopup').remove();

    var html =
      '<div class="modal fade" id="timegraphblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-chart-line me-2" aria-hidden="true"></i>' +
      _esc(t.timegraph_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    html += _quickOptionsHtml('tg', {
      icon: true,
      iconValue: 'fas fa-chart-line',
      lastUpdate: false,
      showTitle: true,
    });
    html +=
      '<div class="mb-3"><label class="form-label" for="tg-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="tg-device-title" autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="tg-device-idx">' +
      _esc(t.timegraph_block_idx) +
      '</label>';
    html +=
      '<input type="number" class="form-control" id="tg-device-idx" min="1" autocomplete="off">';
    html +=
      '<div class="form-text">' +
      _esc(t.timegraph_block_idx_help) +
      '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="tg-device-duration">' +
      _esc(t.timegraph_block_duration) +
      '</label>';
    html +=
      '<input type="number" class="form-control" id="tg-device-duration" min="0" autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="tg-device-height">' +
      _esc(t.timegraph_block_height) +
      '</label>';
    html +=
      '<input type="number" class="form-control" id="tg-device-height" min="0" autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="tg-device-xticks">' +
      _esc(t.timegraph_block_xticks) +
      '</label>';
    html +=
      '<input type="number" class="form-control" id="tg-device-xticks" min="0" autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="tg-device-yticks">' +
      _esc(t.timegraph_block_yticks) +
      '</label>';
    html +=
      '<input type="number" class="form-control" id="tg-device-yticks" min="0" autocomplete="off"></div>';
    html +=
      '<div class="mb-3 form-check form-switch"><input class="form-check-input de-switch" type="checkbox" id="tg-device-xlabels" checked>';
    html +=
      '<label class="form-check-label" for="tg-device-xlabels">' +
      _esc(t.timegraph_block_xlabels) +
      '</label></div>';
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="tg-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#timegraphblockpopup');
    _wireQuickOptions('tg', $popup);
    _wireBackButton('timegraphblockpopup');

    $('#tg-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var title = _cutUtf8(
        String($('#tg-device-title').val() || '').trim(),
        100
      );
      var idx = parseInt($('#tg-device-idx').val(), 10) || 0;
      if (idx < 1) {
        $message.addClass('text-danger').text(t.invalid_timegraph_block_idx);
        $('#tg-device-idx').trigger('focus');
        return;
      }

      var quickOptions = _readQuickOptions('tg');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';
      var duration = String($('#tg-device-duration').val() || '').trim();
      var height = String($('#tg-device-height').val() || '').trim();
      var xTicks = String($('#tg-device-xticks').val() || '').trim();
      var yTicks = String($('#tg-device-yticks').val() || '').trim();
      var xLabels = $('#tg-device-xlabels').is(':checked');

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      if (duration) {
        var durationInt = parseInt(duration, 10) || 0;
        if (durationInt > 0) {
          customRows.push({
            field: 'duration',
            setting: String(durationInt),
            value: durationInt,
          });
        }
      }
      var blockHeight = height ? _parseHeight(height) : null;
      if (xTicks) {
        var xTicksInt = parseInt(xTicks, 10) || 0;
        if (xTicksInt > 0) {
          customRows.push({
            field: 'xTicks',
            setting: String(xTicksInt),
            value: xTicksInt,
          });
        }
      }
      if (yTicks) {
        var yTicksInt = parseInt(yTicks, 10) || 0;
        if (yTicksInt > 0) {
          customRows.push({
            field: 'yTicks',
            setting: String(yTicksInt),
            value: yTicksInt,
          });
        }
      }
      if (!xLabels) {
        customRows.push({ field: 'xLabels', setting: 'false', value: false });
      }

      var reference = _nextSpecialReference('timegraph');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'timegraph',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: idx,
        title: title,
        width: 6,
        height: blockHeight,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('timegraphblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('timegraphblockpopup')
    ).show();
  }

  /* Repeatable TV Guide (XMLTV) block - same managedSpecials mechanism as
     Timegraph/Public transport/Calendar/iFrame/HTML Block above
     (kind:'special', specialType:'xmltvguide'), so any number of
     independently-configured guides can be placed, unlike the Widgets
     catalog's singleton 'xmltvguide' entry (always the fixed
     'widget_xmltvguide' key, and whose settings additionally fall back to
     global settings['xmltv_*'] when a block leaves a field unset -
     js/components/xmltvguide.js's defaultCfg). Layout and channels are
     always written onto the new block; a left-empty maximum or refresh
     still follows those globals. js/components/xmltvguide.js
     dispatches on a truthy xmltvurl (or an explicit type:'xmltvguide') -
     see _specialFromReference()'s matching 'xmltvguide' branch, which
     excludes the legacy 'widget_xmltvguide' key. */
  function _showXmltvguidePopup() {
    var t = _translations();
    $('#xmltvguideblockpopup').remove();

    var layoutOptions = [
      ['0', t.xmltvguide_block_layout_0],
      ['1', t.xmltvguide_block_layout_1],
    ];

    var html =
      '<div class="modal fade" id="xmltvguideblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-tv me-2" aria-hidden="true"></i>' +
      _esc(t.xmltvguide_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    html += _quickOptionsHtml('xtv', {
      icon: true,
      iconValue: 'fas fa-tv',
      lastUpdate: false,
      showTitle: true,
    });
    html +=
      '<div class="mb-3"><label class="form-label" for="xtv-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="xtv-device-title" autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="xtv-device-url">' +
      _esc(t.xmltvguide_block_url) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="xtv-device-url" placeholder="http://..." autocomplete="off">';
    html +=
      '<div class="form-text">' +
      _esc(t.xmltvguide_block_url_help) +
      '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="xtv-device-channels">' +
      _esc(t.xmltvguide_block_channels) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="xtv-device-channels" placeholder="BBC One, ITV, Channel 4" autocomplete="off">';
    html +=
      '<div class="form-text">' +
      _esc(t.xmltvguide_block_channels_help) +
      '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="xtv-device-maxitems">' +
      _esc(t.xmltvguide_block_maxitems) +
      '</label>';
    html +=
      '<input type="number" class="form-control" id="xtv-device-maxitems" min="0" autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="xtv-device-layout">' +
      _esc(t.xmltvguide_block_layout) +
      '</label>';
    html += '<select class="form-select" id="xtv-device-layout">';
    layoutOptions.forEach(function (option) {
      html +=
        '<option value="' +
        _esc(option[0]) +
        '">' +
        _esc(option[1]) +
        '</option>';
    });
    html += '</select></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="xtv-device-refresh">' +
      _esc(t.xmltvguide_block_refresh) +
      '</label>';
    html +=
      '<input type="number" class="form-control" id="xtv-device-refresh" min="0" autocomplete="off"></div>';
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="xtv-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#xmltvguideblockpopup');
    _wireQuickOptions('xtv', $popup);
    _wireBackButton('xmltvguideblockpopup');

    $('#xtv-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var title = _cutUtf8(
        String($('#xtv-device-title').val() || '').trim(),
        100
      );
      var xmltvurl = String($('#xtv-device-url').val() || '').trim();
      if (!xmltvurl || xmltvurl.length > 2048) {
        $message.addClass('text-danger').text(t.invalid_xmltvguide_block_url);
        $('#xtv-device-url').trigger('focus');
        return;
      }

      var quickOptions = _readQuickOptions('xtv');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';
      var channelsRaw = String($('#xtv-device-channels').val() || '').trim();
      var channels = channelsRaw
        ? channelsRaw
            .split(',')
            .map(function (value) {
              return value.trim();
            })
            .filter(Boolean)
        : [];
      var maxitems = String($('#xtv-device-maxitems').val() || '').trim();
      var layout = String($('#xtv-device-layout').val() || '0');
      var refresh = String($('#xtv-device-refresh').val() || '').trim();

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows.push({
        field: 'xmltvurl',
        setting: xmltvurl,
        value: xmltvurl,
      });
      // Layout and channels are always written, also when 0 / empty: an
      // omitted value falls back to the global xmltv_* settings of the
      // Widget Editor. An empty channels list shows every channel.
      customRows.push({
        field: 'channels',
        setting: channels.length ? channels.join(', ') : '[]',
        value: channels,
      });
      if (maxitems) {
        var maxitemsInt = parseInt(maxitems, 10) || 0;
        if (maxitemsInt > 0) {
          customRows.push({
            field: 'maxitems',
            setting: String(maxitemsInt),
            value: maxitemsInt,
          });
        }
      }
      customRows.push({
        field: 'layout',
        setting: layout,
        value: parseInt(layout, 10) || 0,
      });
      if (refresh) {
        var refreshInt = parseInt(refresh, 10) || 0;
        if (refreshInt > 0) {
          customRows.push({
            field: 'refresh',
            setting: String(refreshInt),
            value: refreshInt,
          });
        }
      }

      var reference = _nextSpecialReference('xmltvguide');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'xmltvguide',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 6,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('xmltvguideblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('xmltvguideblockpopup')
    ).show();
  }

  /* Repeatable Camera block - same managedSpecials mechanism as iFrame/
     Calendar/Public transport/Timegraph/TV Guide above (kind:'special',
     specialType:'camera'), so any number of independently-configured
     single cameras can be placed, unlike the Widgets catalog's singleton
     'camera' entry (always the fixed 'widget_cameras' key, which also
     supports a multi-camera tray/carousel via its own `cameras` array -
     that richer config stays available there unchanged). Unlike html/
     iframe/calendar/publictransport/xmltvguide above,
     js/components/camera.js dispatches purely on an explicit
     type:'camera' (like Group/LMS/Timegraph's own type), so this popup
     always writes it - see _specialFromReference()'s matching 'camera'
     branch, which excludes the legacy 'widget_cameras' key so that
     singleton keeps going through DashticzWidgetEditor's own (unrelated)
     config path unchanged. Scoped to a single image/video URL per block -
     the existing singleton widget's richer multi-camera tray config stays
     available there for anyone who needs it. */
  function _showCameraPopup() {
    var t = _translations();
    $('#camerablockpopup').remove();

    var html =
      '<div class="modal fade" id="camerablockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-video me-2" aria-hidden="true"></i>' +
      _esc(t.camera_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    // Icon defaults off, same as HTML Block/Calendar - the camera image is
    // this block's own visual, with no Domoticz device to derive an icon
    // from.
    html += _quickOptionsHtml('cam', {
      icon: false,
      iconValue: 'fas fa-video',
      lastUpdate: false,
      showTitle: true,
    });
    html +=
      '<div class="mb-3"><label class="form-label" for="cam-device-imageurl">' +
      _esc(t.camera_block_imageurl) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="cam-device-imageurl" placeholder="https://..." autocomplete="off">';
    html +=
      '<div class="form-text">' +
      _esc(t.camera_block_imageurl_help) +
      '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="cam-device-videourl">' +
      _esc(t.camera_block_videourl) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="cam-device-videourl" placeholder="https://..." autocomplete="off">';
    html +=
      '<div class="form-text">' +
      _esc(t.camera_block_videourl_help) +
      '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="cam-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="cam-device-title" autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="cam-device-height">' +
      _esc(t.camera_block_height) +
      '</label>';
    html +=
      '<input type="number" class="form-control" id="cam-device-height" min="0" autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="cam-device-refresh">' +
      _esc(t.camera_block_refresh) +
      '</label>';
    html +=
      '<input type="number" class="form-control" id="cam-device-refresh" min="0" autocomplete="off"></div>';
    html +=
      '<div class="mb-3 form-check form-switch"><input class="form-check-input de-switch" type="checkbox" id="cam-device-forcerefresh" checked>';
    html +=
      '<label class="form-check-label" for="cam-device-forcerefresh">' +
      _esc(t.camera_block_forcerefresh) +
      '</label></div>';
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="cam-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#camerablockpopup');
    _wireQuickOptions('cam', $popup);
    _wireBackButton('camerablockpopup');

    $('#cam-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var title = _cutUtf8(
        String($('#cam-device-title').val() || '').trim(),
        100
      );
      var imageUrl = String($('#cam-device-imageurl').val() || '').trim();
      if (!imageUrl || imageUrl.length > 2048) {
        $message.addClass('text-danger').text(t.invalid_camera_block_imageurl);
        $('#cam-device-imageurl').trigger('focus');
        return;
      }

      var quickOptions = _readQuickOptions('cam');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';
      var videoUrl = String($('#cam-device-videourl').val() || '').trim();
      var height = String($('#cam-device-height').val() || '').trim();
      var refresh = String($('#cam-device-refresh').val() || '').trim();
      var forcerefresh = $('#cam-device-forcerefresh').is(':checked');

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows.push({
        field: 'imageUrl',
        setting: imageUrl,
        value: imageUrl,
      });
      if (videoUrl) {
        customRows.push({
          field: 'videoUrl',
          setting: videoUrl,
          value: videoUrl,
        });
      }
      var blockHeight = height ? _parseHeight(height) : null;
      if (refresh) {
        var refreshInt = parseInt(refresh, 10) || 0;
        if (refreshInt > 0) {
          customRows.push({
            field: 'refresh',
            setting: String(refreshInt),
            value: refreshInt,
          });
        }
      }
      // The camera adds a cache buster unless the block says forcerefresh: 0.
      if (!forcerefresh) {
        customRows.push({
          field: 'forcerefresh',
          setting: '0',
          value: 0,
        });
      }

      var reference = _nextSpecialReference('camera');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'camera',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 3,
        height: blockHeight,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('camerablockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('camerablockpopup')
    ).show();
  }

  /* Repeatable News block - same managedSpecials mechanism as iFrame/
     Calendar/Public transport/Timegraph/TV Guide/Camera above
     (kind:'special', specialType:'news'), so any number of independently-
     configured RSS tickers can be placed, unlike the Widgets catalog's
     singleton 'news' entry (always the fixed 'widget_news' key, whose own
     config only edits the *global* default_news_url/news_scroll_after
     settings - that richer/global config stays available there
     unchanged). js/components/news.js dispatches on a truthy feed alone
     (or a legacy explicit type:'news', the shape the singleton widget
     itself writes) - see _specialFromReference()'s matching 'news'
     branch, which excludes both the fixed 'widget_news' key and any
     type:'news' block so that singleton keeps going through
     DashticzWidgetEditor's own (unrelated) config path unchanged. */
  function _showNewsPopup() {
    var t = _translations();
    $('#newsblockpopup').remove();

    var html =
      '<div class="modal fade" id="newsblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-newspaper me-2" aria-hidden="true"></i>' +
      _esc(t.news_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    html += _quickOptionsHtml('nw', {
      icon: true,
      iconValue: 'fas fa-newspaper',
      lastUpdate: false,
      showTitle: true,
    });
    html +=
      '<div class="mb-3"><label class="form-label" for="nw-device-feed">' +
      _esc(t.news_block_feed) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="nw-device-feed" placeholder="https://..." autocomplete="off">';
    html +=
      '<div class="form-text">' + _esc(t.news_block_feed_help) + '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="nw-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="nw-device-title" autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="nw-device-maxheight">' +
      _esc(t.news_block_maxheight) +
      '</label>';
    html +=
      '<input type="number" class="form-control" id="nw-device-maxheight" min="0" autocomplete="off"></div>';
    html +=
      '<div class="mb-3 form-check form-switch"><input class="form-check-input de-switch" type="checkbox" id="nw-device-showimages" checked>';
    html +=
      '<label class="form-check-label" for="nw-device-showimages">' +
      _esc(t.news_block_showimages) +
      '</label></div>';
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="nw-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#newsblockpopup');
    _wireQuickOptions('nw', $popup);
    _wireBackButton('newsblockpopup');

    $('#nw-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var title = _cutUtf8(
        String($('#nw-device-title').val() || '').trim(),
        100
      );
      var feed = String($('#nw-device-feed').val() || '').trim();
      if (!feed || feed.length > 2048) {
        $message.addClass('text-danger').text(t.invalid_news_block_feed);
        $('#nw-device-feed').trigger('focus');
        return;
      }

      var quickOptions = _readQuickOptions('nw');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';
      var maxheight = String($('#nw-device-maxheight').val() || '').trim();
      var showimages = $('#nw-device-showimages').is(':checked');

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows.push({ field: 'feed', setting: feed, value: feed });
      if (maxheight) {
        var maxheightInt = parseInt(maxheight, 10) || 0;
        if (maxheightInt > 0) {
          customRows.push({
            field: 'maxheight',
            setting: String(maxheightInt),
            value: maxheightInt,
          });
        }
      }
      if (!showimages) {
        customRows.push({
          field: 'showimages',
          setting: 'false',
          value: false,
        });
      }

      var reference = _nextSpecialReference('news');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'news',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 3,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('newsblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('newsblockpopup')
    ).show();
  }

  /* Repeatable Graph block - same managedSpecials mechanism as Timegraph/
     Public transport/Calendar/iFrame/News above (kind:'special',
     specialType:'graph'), so any number of independently-configured
     historical graphs (see docs/blocks/graphs.rst) can be placed on one
     screen, unlike a hand-written single blocks['my_graph'] = {...}.
     js/components/graph.js dispatches on a truthy devices array alone, no
     type of its own (see _specialFromReference()'s matching 'graph'
     branch above), so devices/graph/legend/groupBy all ride through
     custom_fields exactly like html/iframe/calendar/publictransport/
     xmltvguide/news do for their own required field. Advanced graph
     parameters not covered by this quick popup (custom formulas, zoom,
     per-button styling, ...) remain reachable via the Custom fields
     section of the Device Editor's own config popup for this instance. */
  // Legend names are edited as one 'key=name' line per dataset, e.g.
  // 'v_399=Setpoint' (value key + '_' + device idx), and stored as the
  // legend object that js/components/graph.js expects.
  function _legendNamesToText(names) {
    if (!names || typeof names !== 'object' || Array.isArray(names)) return '';
    return Object.keys(names)
      .map(function (key) {
        return key + '=' + names[key];
      })
      .join('\n');
  }

  function _legendNamesFromText(text) {
    var names = {};
    var valid = true;
    String(text || '')
      .split(/\r?\n/)
      .forEach(function (line) {
        line = String(line == null ? '' : line).trim();
        if (!line) return;
        var pos = line.indexOf('=');
        var key = (pos > 0 ? line.slice(0, pos) : '').trim();
        var name = (pos > 0 ? line.slice(pos + 1) : '').trim();
        if (!key || !name) {
          valid = false;
          return;
        }
        names[key] = name;
      });
    return { names: names, valid: valid };
  }

  function _graphTypesFromText(text) {
    var types = String(text || '')
      .split(/[\s,]+/)
      .filter(function (part) {
        return part !== '';
      })
      .map(function (part) {
        return part.toLowerCase();
      });
    var valid =
      types.length > 0 &&
      types.every(function (type) {
        return type === 'line' || type === 'bar';
      });
    return { types: types, valid: valid };
  }

  function _graphFieldsHtml(prefix, values) {
    var t = _translations();
    values = values || {};
    var graphType = String(values.graphType || 'line');
    var graphTypes = Array.isArray(values.graphTypes)
      ? values.graphTypes.join(', ')
      : '';
    var legendNames = _legendNamesToText(values.legendNames);
    var groupBy = String(values.groupBy || '');
    var devices = Array.isArray(values.devices)
      ? values.devices.join(', ')
      : String(values.devices || '');
    var html =
      '<div class="de-graph-fields" data-graph-prefix="' + _esc(prefix) + '">';
    html += '<h6 class="de-section-title">' + _esc(t.graph_block) + '</h6>';
    html +=
      '<div class="mb-3"><label class="form-label" for="' +
      _esc(prefix) +
      '-graph-devices">' +
      _esc(t.graph_block_devices) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="' +
      _esc(prefix) +
      '-graph-devices" value="' +
      _esc(devices) +
      '" placeholder="691, 692">';
    html +=
      '<div class="form-text">' +
      _esc(t.graph_block_devices_help) +
      '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="' +
      _esc(prefix) +
      '-graph-type">' +
      _esc(t.graph_block_type) +
      '</label>';
    html += '<select class="form-select" id="' + _esc(prefix) + '-graph-type">';
    html +=
      '<option value="line"' +
      (graphType === 'bar' || graphType === 'mixed' ? '' : ' selected') +
      '>' +
      _esc(t.graph_block_type_line) +
      '</option>';
    html +=
      '<option value="bar"' +
      (graphType === 'bar' ? ' selected' : '') +
      '>' +
      _esc(t.graph_block_type_bar) +
      '</option>';
    html +=
      '<option value="mixed"' +
      (graphType === 'mixed' ? ' selected' : '') +
      '>' +
      _esc(t.graph_block_type_mixed) +
      '</option></select>';
    html +=
      '<input type="text" class="form-control mt-2" id="' +
      _esc(prefix) +
      '-graph-types" placeholder="bar, line" value="' +
      _esc(graphTypes) +
      '" autocomplete="off">';
    html +=
      '<div class="form-text">' +
      _esc(t.graph_block_types_help) +
      '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="' +
      _esc(prefix) +
      '-graph-groupby">' +
      _esc(t.graph_block_groupby) +
      '</label>';
    html +=
      '<select class="form-select" id="' + _esc(prefix) + '-graph-groupby">';
    [
      ['', t.graph_block_groupby_none],
      ['hour', t.graph_block_groupby_hour],
      ['day', t.graph_block_groupby_day],
      ['week', t.graph_block_groupby_week],
      ['month', t.graph_block_groupby_month],
    ].forEach(function (option) {
      html +=
        '<option value="' +
        option[0] +
        '"' +
        (groupBy === option[0] ? ' selected' : '') +
        '>' +
        _esc(option[1]) +
        '</option>';
    });
    html += '</select></div>';
    html +=
      '<div class="mb-3 form-check form-switch"><input class="form-check-input de-switch" type="checkbox" id="' +
      _esc(prefix) +
      '-graph-legend"' +
      (values.legend === true ? ' checked' : '') +
      '>';
    html +=
      '<label class="form-check-label" for="' +
      _esc(prefix) +
      '-graph-legend">' +
      _esc(t.graph_block_legend) +
      '</label></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="' +
      _esc(prefix) +
      '-graph-legend-names">' +
      _esc(t.graph_block_legend_names) +
      '</label>';
    html +=
      '<textarea class="form-control" rows="3" id="' +
      _esc(prefix) +
      '-graph-legend-names" placeholder="v_399=Setpoint" autocomplete="off">' +
      _esc(legendNames) +
      '</textarea>';
    html +=
      '<div class="form-text">' +
      _esc(t.graph_block_legend_names_help) +
      '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="' +
      _esc(prefix) +
      '-graph-height">' +
      _esc(t.graph_block_height) +
      '</label>';
    html +=
      '<input type="number" class="form-control" id="' +
      _esc(prefix) +
      '-graph-height" min="0" value="' +
      _esc(values.height || '') +
      '" autocomplete="off"></div></div>';
    return html;
  }

  // Cluster's own devices section for the generic Device Config popup
  // (_showConfigPopup), reusing the same add/remove picker markup as the
  // quick-add popup (_showClusterPopup) via _clusterDeviceOptionsHtml/
  // _clusterPendingListHtml. Add/remove clicks are wired inline in
  // _showConfigPopup itself (see isClusterBlock there), which mutates the
  // same clusterPendingDevices array the Save handler reads back.
  function _clusterFieldsHtml(
    prefix,
    t,
    deviceList,
    pendingDevices,
    usageList,
    mode
  ) {
    var html =
      '<div class="de-cluster-fields" data-cluster-prefix="' +
      _esc(prefix) +
      '">';
    html += '<h6 class="de-section-title">' + _esc(t.cluster_devices) + '</h6>';
    html += '<div class="d-flex gap-2">';
    html +=
      '<select class="form-select" id="' +
      _esc(prefix) +
      '-cluster-select">' +
      _clusterDeviceOptionsHtml(t, deviceList, pendingDevices) +
      '</select>';
    html +=
      '<button type="button" class="btn btn-success btn-sm" id="' +
      _esc(prefix) +
      '-cluster-add-btn"><i class="fas fa-plus" aria-hidden="true"></i></button>';
    html += '</div>';
    html +=
      '<div class="form-text" id="' +
      _esc(prefix) +
      '-cluster-help">' +
      _esc(_clusterHelpTextForMode(t, mode)) +
      '</div>';
    html +=
      '<div id="' +
      _esc(prefix) +
      '-cluster-pending" class="mt-2">' +
      _clusterPendingListHtml(t, pendingDevices, usageList) +
      '</div></div>';
    return html;
  }

  function _readGraphFields(prefix) {
    var rawDevices = String(
      $('#' + prefix + '-graph-devices').val() || ''
    ).trim();
    var invalidDevices = false;
    var devices = rawDevices
      .split(/[\s,]+/)
      .filter(function (part) {
        return part !== '';
      })
      .map(function (part) {
        var value = parseInt(part, 10);
        if (!(value > 0 && String(value) === part)) invalidDevices = true;
        return value;
      });
    var rawHeight = String(
      $('#' + prefix + '-graph-height').val() || ''
    ).trim();
    var parsedHeight = parseInt(rawHeight, 10);
    var graphType = String($('#' + prefix + '-graph-type').val() || 'line');
    var typesParsed = _graphTypesFromText(
      $('#' + prefix + '-graph-types').val()
    );
    var legendParsed = _legendNamesFromText(
      $('#' + prefix + '-graph-legend-names').val()
    );
    var legendOn = $('#' + prefix + '-graph-legend').is(':checked');
    return {
      devices: devices,
      validDevices: devices.length > 0 && !invalidDevices,
      graphType: graphType,
      graphTypes: typesParsed.types,
      validTypes: graphType !== 'mixed' || typesParsed.valid,
      groupBy: String($('#' + prefix + '-graph-groupby').val() || ''),
      legend: legendOn,
      legendNames: legendOn ? legendParsed.names : {},
      validLegendNames: !legendOn || legendParsed.valid,
      height: parsedHeight > 0 ? parsedHeight : null,
    };
  }

  function _showGraphPopup() {
    var t = _translations();
    $('#graphblockpopup').remove();

    var html =
      '<div class="modal fade" id="graphblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-chart-area me-2" aria-hidden="true"></i>' +
      _esc(t.graph_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    html += _quickOptionsHtml('gr', {
      icon: true,
      iconValue: 'fas fa-chart-area',
      lastUpdate: false,
      showTitle: true,
    });
    html +=
      '<div class="mb-3"><label class="form-label" for="gr-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="gr-device-title" autocomplete="off"></div>';
    html += _graphFieldsHtml('gr', {});
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="gr-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#graphblockpopup');
    _wireQuickOptions('gr', $popup);
    _wireBackButton('graphblockpopup');

    $('#gr-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var title = _cutUtf8(
        String($('#gr-device-title').val() || '').trim(),
        100
      );

      var graphFields = _readGraphFields('gr');
      if (!graphFields.validDevices) {
        $message.addClass('text-danger').text(t.invalid_graph_devices);
        $('#gr-graph-devices').trigger('focus');
        return;
      }
      if (!graphFields.validTypes) {
        $message.addClass('text-danger').text(t.invalid_graph_types);
        $('#gr-graph-types').trigger('focus');
        return;
      }
      if (!graphFields.validLegendNames) {
        $message.addClass('text-danger').text(t.invalid_graph_legend_names);
        $('#gr-graph-legend-names').trigger('focus');
        return;
      }

      var quickOptions = _readQuickOptions('gr');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows.push({
        field: 'devices',
        setting: JSON.stringify(graphFields.devices),
        value: graphFields.devices,
      });
      if (graphFields.graphType === 'mixed') {
        customRows.push({
          field: 'graph',
          setting: JSON.stringify(graphFields.graphTypes),
          value: graphFields.graphTypes,
        });
      } else if (graphFields.graphType === 'bar') {
        customRows.push({ field: 'graph', setting: 'bar', value: 'bar' });
      }
      if (graphFields.legend) {
        if (Object.keys(graphFields.legendNames).length) {
          customRows.push({
            field: 'legend',
            setting: JSON.stringify(graphFields.legendNames),
            value: graphFields.legendNames,
          });
        } else {
          customRows.push({ field: 'legend', setting: 'true', value: true });
        }
      }
      if (graphFields.groupBy) {
        customRows.push({
          field: 'groupBy',
          setting: graphFields.groupBy,
          value: graphFields.groupBy,
        });
      }

      var reference = _nextSpecialReference('graph');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'graph',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 6,
        height: graphFields.height,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('graphblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('graphblockpopup')
    ).show();
  }

  /* Repeatable F1 block (js/components/f1.js, docs/blocks/specials/f1.rst) -
     same managedSpecials mechanism as Graph/News above (kind:'special',
     specialType:'f1'), so any number of independently-configured F1 tiles can
     be placed on one screen. The tile itself chooses what it shows: the next
     session ('next') or every session of the next race weekend ('all'), via
     the icon buttons of _f1FieldsHtml(). Like Graph, it has no `type` of its
     own: js/components/f1.js dispatches on a truthy f1mode, and every F1
     setting rides through custom_fields (see _f1CustomRows()). */
  var F1_URL_EN =
    'https://files-f1.motorsportcalendars.com/f1-calendar_p1_p2_p3_qualifying_sprint_gp.ics';
  var F1_URL_NL =
    'https://files-f1.motorsportcalendars.com/nl/f1-calendar_p1_p2_p3_qualifying_sprint_gp.ics';
  /* The settings of the F1 and TVgids blocks are tables (F1_SECTION,
     TVGIDS_SECTION). The fields, reading them back and saving them are all
     derived from the table by the _setting*() functions below:
       key     - element id <idPart>-<key>, custom field fieldPrefix + key
                 (unless `field`), label labelPrefix + key (unless `label`),
                 help text label + '_help' when that translation exists (or
                 the `help` key)
       type    - select | number | text | url | switch | image | color
       def     - default, as applied by the widget (js/components/f1.js,
                 js/components/tvgids.js); a default value is left out of the
                 saved block. null = optional number, empty means the default
       range   - [min, max, step] of a number field
       options - select: function (t) -> [[value, label], ...]
       full    - the field spans both columns */
  var F1_SECTION = {
    fieldPrefix: 'f1',
    idPart: 'f1',
    labelPrefix: 'f1_block_',
    fieldClass: 'de-f1-field',
    // Order of the settings in a saved block, after f1mode.
    saveOrder:
      'language urlen urlnl timezone utcoffset pollminutes sessions visibility emptytext hideimage fontsize image',
    settings: [
      {
        key: 'language',
        type: 'select',
        def: 'en',
        options: function () {
          return [
            ['en', 'English'],
            ['nl', 'Nederlands'],
          ];
        },
      },
      {
        key: 'timezone',
        type: 'select',
        def: 'browser',
        options: function (t) {
          return [
            ['browser', t.f1_block_timezone_browser],
            ['domoticz', t.f1_block_timezone_domoticz],
          ];
        },
      },
      // Optional number: empty = use the time zone setting above.
      { key: 'utcoffset', type: 'number', def: null, range: [-24, 24, 0.25] },
      { key: 'pollminutes', type: 'number', def: 60, range: [5, 1440, 5] },
      {
        key: 'sessions',
        type: 'select',
        def: 'all',
        options: function (t) {
          return [
            ['all', t.f1_block_sessions_all],
            ['sprint_race', t.f1_block_sessions_sprint_race],
            ['race', t.f1_block_sessions_race],
          ];
        },
      },
      { key: 'visibility', type: 'number', def: 3, range: [0, 365, 1] },
      { key: 'emptytext', type: 'text', def: '', max: 200 },
      { key: 'fontsize', type: 'number', def: null, range: [8, 60, 1] },
      {
        key: 'hideimage',
        type: 'switch',
        def: false,
        field: 'hideimageonempty',
      },
      { key: 'image', type: 'image', def: '', full: 1 },
      {
        key: 'urlen',
        type: 'url',
        def: F1_URL_EN,
        full: 1,
        label: 'url_en',
        help: 'url',
      },
      { key: 'urlnl', type: 'url', def: F1_URL_NL, full: 1, label: 'url_nl' },
    ],
  };
  var F1_SETTINGS = F1_SECTION.settings;

  function _settingField(section, setting) {
    return setting.field || section.fieldPrefix + setting.key;
  }

  // Custom field name (lower case) -> true: the fields a section owns, left
  // out of the generic Custom fields list.
  function _settingFieldNames(section, firstField) {
    var names = {};
    names[firstField] = true;
    section.settings.forEach(function (setting) {
      names[_settingField(section, setting)] = true;
    });
    return names;
  }
  var F1_FIELDS = _settingFieldNames(F1_SECTION, 'f1mode');

  // A select value if it is one of its options, else the default.
  function _settingOption(setting, value) {
    // A list that is downloaded (the weather stations) keeps any saved name.
    if (setting.dynamic) {
      var name = typeof value === 'string' ? value.trim().slice(0, 80) : '';
      return name !== '' ? name : setting.def;
    }
    var allowed = setting.options({}).map(function (option) {
      return option[0];
    });
    return allowed.indexOf(value) > -1 ? value : setting.def;
  }

  // An ordered list of parts ('status,temp,wind'): only known parts, each
  // once, in the given order; an empty or missing list -> the default.
  function _settingParts(setting, value) {
    var allowed = setting.options({}).map(function (option) {
      return option[0];
    });
    var parts = String(value === undefined || value === null ? '' : value)
      .split(',')
      .map(function (part) {
        return String(part == null ? '' : part).trim();
      })
      .filter(function (part, index, list) {
        return allowed.indexOf(part) > -1 && list.indexOf(part) === index;
      });
    return parts.length ? parts.join(',') : setting.def;
  }

  // '#rrggbb' or 'transparent'; anything else -> the default.
  function _settingColor(value, def) {
    var text = String(
      value === undefined || value === null ? '' : value
    ).trim();
    if (text.toLowerCase() === 'transparent') return 'transparent';
    return /^#[0-9a-f]{6}$/i.test(text) ? text.toLowerCase() : def;
  }

  // A switch the components read as on: true, 1, 'true', '1' or 'on'
  // (js/components/f1.js and tvgids.js accept the same forms).
  function _settingIsOn(raw) {
    if (raw === true || raw === 1) return true;
    var text = String(raw).toLowerCase();
    return text === 'true' || text === '1' || text === 'on';
  }

  // Rounds to the step of the setting: whole numbers unless the step is
  // fractional (a time zone offset such as 5.5 or 5.75 stays as it is).
  function _settingRound(number, range) {
    var step = range[2] > 0 && range[2] < 1 ? range[2] : 1;
    var rounded = Math.round(number / step) * step;
    return Math.min(range[1], Math.max(range[0], rounded));
  }

  // Stored custom-field rows -> {key: value} of every setting of a section.
  function _settingsFromRows(section, rows, ownFields) {
    var stored = {};
    (rows || []).forEach(function (row) {
      var field = _normaliseCustomFieldName(row && row.field).toLowerCase();
      if (ownFields[field]) stored[field] = row.value;
    });
    var values = { _stored: stored };
    section.settings.forEach(function (setting) {
      var raw = stored[_settingField(section, setting)];
      if (setting.type === 'select' || setting.type === 'buttons') {
        values[setting.key] = _settingOption(setting, raw);
      } else if (setting.type === 'parts') {
        values[setting.key] = _settingParts(setting, raw);
      } else if (setting.type === 'number') {
        values[setting.key] =
          raw !== undefined && raw !== null
            ? raw
            : setting.def === null
              ? ''
              : setting.def;
      } else if (setting.type === 'switch') {
        values[setting.key] =
          raw === undefined ? !!setting.def : _settingIsOn(raw);
      } else if (setting.type === 'color') {
        values[setting.key] = _settingColor(raw, setting.def);
      } else {
        // An empty URL shows its default feed (see _settingHtml).
        values[setting.key] = String(raw || '');
      }
    });
    return values;
  }

  function _settingControlHtml(id, setting, value, t) {
    if (setting.type === 'parts') {
      // A list of parts to show or hide, in the order of the block; the
      // enabled parts come first. Dragged by the handle (_wireSettingParts).
      var enabled = _settingParts(setting, value).split(',');
      var options = setting.options(t);
      var ordered = enabled
        .map(function (key) {
          return options.filter(function (option) {
            return option[0] === key;
          })[0];
        })
        .concat(
          options.filter(function (option) {
            return enabled.indexOf(option[0]) < 0;
          })
        );
      return (
        '<ul class="de-parts-list list-unstyled mb-0" id="' +
        id +
        '">' +
        ordered
          .map(function (option) {
            return (
              '<li class="de-parts-item" data-part="' +
              _esc(option[0]) +
              '"><span class="de-parts-handle" aria-hidden="true"><i class="fas fa-grip-vertical"></i></span>' +
              '<div class="form-check mb-0"><input class="form-check-input de-parts-check" type="checkbox" id="' +
              id +
              '-' +
              _esc(option[0]) +
              '"' +
              (enabled.indexOf(option[0]) > -1 ? ' checked' : '') +
              '><label class="form-check-label" for="' +
              id +
              '-' +
              _esc(option[0]) +
              '">' +
              _esc(option[1]) +
              '</label></div></li>'
            );
          })
          .join('') +
        '</ul>'
      );
    }
    if (setting.type === 'buttons') {
      // Push buttons: one choice, kept in data-value (see _wireSourceFields).
      // An option with a third item is an icon button (as in Device Config
      // -> Text): option[2] is the Font Awesome class, option[1] the tooltip.
      var iconOnly = setting.options(t).some(function (option) {
        return !!option[2];
      });
      return (
        '<div class="btn-group de-seg' +
        (iconOnly ? ' de-text-align-group' : ' d-flex') +
        '" role="group" id="' +
        id +
        '" data-value="' +
        _esc(value) +
        '">' +
        setting
          .options(t)
          .map(function (option) {
            var active = String(value) === option[0];
            return (
              '<button type="button" class="btn ' +
              (option[2]
                ? 'btn-outline-secondary btn-sm'
                : 'btn-outline-primary flex-fill') +
              ' de-seg-btn' +
              (active ? ' active' : '') +
              '" data-value="' +
              _esc(option[0]) +
              '" aria-pressed="' +
              active +
              '"' +
              (option[2]
                ? ' title="' +
                  _esc(option[1]) +
                  '" aria-label="' +
                  _esc(option[1]) +
                  '"><i class="fas ' +
                  option[2] +
                  '"></i>'
                : '>' + _esc(option[1])) +
              '</button>'
            );
          })
          .join('') +
        '</div>'
      );
    }
    if (setting.type === 'select') {
      return (
        '<select class="form-select" id="' +
        id +
        '">' +
        setting
          .options(t)
          .map(function (option) {
            return (
              '<option value="' +
              _esc(option[0]) +
              '"' +
              (String(value) === option[0] ? ' selected' : '') +
              '>' +
              _esc(option[1]) +
              '</option>'
            );
          })
          .join('') +
        '</select>'
      );
    }
    if (setting.type === 'switch') {
      return (
        '<div class="form-check form-switch"><input class="form-check-input de-switch" type="checkbox" id="' +
        id +
        '"' +
        (value ? ' checked' : '') +
        '></div>'
      );
    }
    if (setting.type === 'color') {
      var transparent = value === 'transparent';
      return (
        '<div class="d-flex align-items-center gap-3"><input type="color" class="form-control form-control-color" id="' +
        id +
        '" value="' +
        (transparent ? setting.def : _esc(value)) +
        '"><div class="form-check form-switch mb-0"><input class="form-check-input de-switch" type="checkbox" id="' +
        id +
        '-transparent"' +
        (transparent ? ' checked' : '') +
        '><label class="form-check-label" for="' +
        id +
        '-transparent">' +
        _esc(t.tvgids_block_transparent) +
        '</label></div></div>'
      );
    }
    if (setting.type === 'image') {
      // Own image picker (_wireF1Fields): the image is shown next to the
      // text of a Next event tile, in addition to the tile icon.
      return (
        '<div class="input-group input-group-sm de-f1-image-row" style="position:relative;">' +
        '<input type="text" class="form-control de-f1-image-input" id="' +
        id +
        '" placeholder="custom/icon.png" value="' +
        _esc(value) +
        '" autocomplete="off">' +
        '<button type="button" class="btn btn-outline-danger de-f1-image-clear" title="' +
        _esc(t.remove_field) +
        '"><i class="fas fa-xmark" aria-hidden="true"></i></button>' +
        '<div class="dropdown-menu dt-custom-image-picker" role="dialog" aria-label="' +
        _esc(t.custom_images) +
        '"><div class="dt-custom-image-status"></div>' +
        '<div class="dt-custom-image-grid"></div></div></div>'
      );
    }
    if (setting.type === 'password') {
      return (
        '<input type="password" class="form-control" id="' +
        id +
        '" value="' +
        _esc(String(value)) +
        '" autocomplete="new-password">'
      );
    }
    if (setting.type === 'device') {
      // A Domoticz on/off switch, picked from the devices of this dashboard;
      // a number field when the device list is not available.
      var switches = setting.anydevice
        ? _settingAllDevices()
        : _settingSwitchDevices();
      if (!switches.length) {
        return (
          '<input type="number" class="form-control" id="' +
          id +
          '" min="0" step="1" value="' +
          _esc(String(value)) +
          '" autocomplete="off">'
        );
      }
      if (
        value &&
        !switches.some(function (item) {
          return item[0] === String(value);
        })
      ) {
        switches.unshift([String(value), String(value)]);
      }
      return (
        '<select class="form-select" id="' +
        id +
        '"><option value="">-</option>' +
        switches
          .map(function (item) {
            return (
              '<option value="' +
              _esc(item[0]) +
              '"' +
              (String(value) === item[0] ? ' selected' : '') +
              '>' +
              _esc(item[1]) +
              '</option>'
            );
          })
          .join('') +
        '</select>'
      );
    }
    var range = setting.range
      ? ' min="' +
        setting.range[0] +
        '" max="' +
        setting.range[1] +
        '" step="' +
        setting.range[2] +
        '"'
      : '';
    return (
      '<input type="' +
      (setting.range ? 'number' : 'text') +
      '" class="form-control" id="' +
      id +
      '" value="' +
      _esc(String(value)) +
      '"' +
      range +
      ' autocomplete="off">'
    );
  }

  // [[idx, 'Name (idx)'], ...] of every device of Domoticz, by name.
  function _settingAllDevices() {
    var devices = {};
    try {
      devices = Domoticz.getAllDevices() || {};
    } catch (e) {
      devices = {};
    }
    return Object.keys(devices)
      .filter(function (idx) {
        return /^\d+$/.test(idx) && devices[idx] && devices[idx].Name;
      })
      .map(function (idx) {
        return [idx, devices[idx].Name + ' (' + idx + ')'];
      })
      .sort(function (a, b) {
        return a[1].localeCompare(b[1]);
      });
  }

  // [[idx, 'Name (idx)'], ...] of the on/off switches of Domoticz, by name.
  function _settingSwitchDevices() {
    var devices = {};
    try {
      devices = Domoticz.getAllDevices() || {};
    } catch (e) {
      devices = {};
    }
    return Object.keys(devices)
      .filter(function (idx) {
        return (
          /^\d+$/.test(idx) &&
          devices[idx] &&
          devices[idx].SwitchType === 'On/Off'
        );
      })
      .map(function (idx) {
        return [idx, (devices[idx].Name || idx) + ' (' + idx + ')'];
      })
      .sort(function (a, b) {
        return a[1].localeCompare(b[1]);
      });
  }

  // The label, control and help text of one setting of a section.
  function _settingHtml(section, prefix, setting, value, t) {
    var id = _esc(prefix) + '-' + section.idPart + '-' + setting.key;
    var label = section.labelPrefix + (setting.label || setting.key);
    var helpKey =
      section.labelPrefix +
      (setting.help || setting.label || setting.key) +
      '_help';
    if (setting.type === 'url') value = value || setting.def;
    return (
      '<div class="' +
      section.fieldClass +
      (setting.full ? ' ' + section.fieldClass + '-full' : '') +
      (setting.rowstart ? ' ' + section.fieldClass + '-rowstart' : '') +
      (setting.type === 'switch' ? ' de-setting-switch' : '') +
      '"' +
      (setting.types
        ? ' data-types="' + _esc(setting.types.join(' ')) + '"'
        : '') +
      '><div class="mb-3"><label class="form-label" for="' +
      id +
      '">' +
      _esc(t[label]) +
      '</label>' +
      _settingControlHtml(id, setting, value, t) +
      (t[helpKey]
        ? '<div class="form-text">' + _esc(t[helpKey]) + '</div>'
        : '') +
      '</div></div>'
    );
  }

  // One setting's field -> its value. Numbers are clamped to their range;
  // anything invalid falls back to the default.
  function _settingValue(section, prefix, setting) {
    var $field = $('#' + prefix + '-' + section.idPart + '-' + setting.key);
    var raw = String($field.val() || '').trim();
    var range = setting.range || [];
    if (setting.type === 'buttons')
      return _settingOption(setting, String($field.attr('data-value') || ''));
    if (setting.type === 'select') return _settingOption(setting, raw);
    if (setting.type === 'parts') {
      return _settingParts(
        setting,
        $field
          .find('.de-parts-item')
          .filter(function () {
            return $(this).find('.de-parts-check').is(':checked');
          })
          .map(function () {
            return $(this).data('part');
          })
          .get()
          .join(',')
      );
    }
    if (setting.type === 'switch') return $field.is(':checked');
    if (setting.type === 'color') {
      return $('#' + $field.attr('id') + '-transparent').is(':checked')
        ? 'transparent'
        : _settingColor(raw, setting.def);
    }
    if (setting.type === 'image') {
      // A relative path only, no parent directory.
      return /^[A-Za-z0-9 _.\/-]{0,100}$/.test(raw) && raw.indexOf('..') < 0
        ? raw
        : '';
    }
    if (setting.type === 'url') return raw || setting.def;
    if (setting.type === 'device') return /^\d{1,9}$/.test(raw) ? raw : '';
    if (setting.type === 'number') {
      var number = parseFloat(raw);
      if (setting.def === null) {
        // Optional number: empty (or 0 when 0 is out of range) = the default.
        return !isNaN(number) && (number > 0 || range[0] < 0)
          ? _settingRound(number, range)
          : null;
      }
      return isNaN(number) ? setting.def : _settingRound(number, range);
    }
    return raw.slice(0, setting.max);
  }

  // Values -> custom_fields rows, without the default values (the saved block
  // stays short; the widget applies the same defaults).
  function _settingRows(section, values) {
    var rows = [];
    section.saveOrder.split(' ').forEach(function (key) {
      var setting = section.settings.filter(function (item) {
        return item.key === key;
      })[0];
      if (values[key] === setting.def) return;
      rows.push({
        field: _settingField(section, setting),
        setting: String(values[key]),
        value: values[key],
      });
    });
    return rows;
  }

  // Stored custom-field rows -> the F1 values (mode + every setting key).
  function _f1ValuesFromRows(rows) {
    var values = _settingsFromRows(F1_SECTION, rows, F1_FIELDS);
    values.mode = values._stored.f1mode === 'all' ? 'all' : 'next';
    delete values._stored;
    return values;
  }

  /* The F1 section shared by the quick-add popup and the config popup. Two
     columns (one on a narrow screen); the mode is picked with the two icon
     buttons at the top. */
  function _f1FieldsHtml(prefix, values) {
    var t = _translations();
    var v = $.extend(_f1ValuesFromRows([]), values || {});
    var html =
      '<div class="de-f1-fields" data-f1-prefix="' + _esc(prefix) + '">';
    html += '<h6 class="de-section-title">' + _esc(t.f1_block) + '</h6>';
    html +=
      '<div class="mb-3"><label class="form-label">' +
      _esc(t.f1_block_mode) +
      '</label><div class="btn-group d-flex de-f1-modes" role="group" id="' +
      _esc(prefix) +
      '-f1-mode" data-value="' +
      _esc(v.mode) +
      '">';
    [
      ['next', 'fas fa-flag-checkered', t.f1_block_mode_next],
      ['all', 'fas fa-list-ul', t.f1_block_mode_all],
    ].forEach(function (mode) {
      html +=
        '<button type="button" class="btn btn-outline-primary flex-fill de-f1-mode' +
        (v.mode === mode[0] ? ' active' : '') +
        '" data-mode="' +
        mode[0] +
        '" aria-pressed="' +
        (v.mode === mode[0] ? 'true' : 'false') +
        '"><i class="' +
        mode[1] +
        ' me-1" aria-hidden="true"></i>' +
        _esc(mode[2]) +
        '</button>';
    });
    html += '</div></div><div class="de-f1-grid">';
    F1_SETTINGS.forEach(function (setting) {
      if (setting.key === 'fontsize') return;
      html += _settingHtml(F1_SECTION, prefix, setting, v[setting.key], t);
    });
    return html + '</div></div>';
  }

  /* Call once after appending markup built with _f1FieldsHtml() above. */
  function _wireF1Fields(prefix, $popup) {
    $popup.on('click', '#' + prefix + '-f1-mode .de-f1-mode', function () {
      var $group = $(this).closest('.de-f1-modes');
      $group.attr('data-value', String($(this).attr('data-mode')));
      $group
        .find('.de-f1-mode')
        .removeClass('active')
        .attr('aria-pressed', 'false');
      $(this).addClass('active').attr('aria-pressed', 'true');
    });

    // Own image picker (same custom-image grid as the Icon/Image field). The
    // image is shown next to the text of the Next event tile, in addition to
    // the tile icon, so it is not the block's own icon/image field. Handlers
    // stop propagation: the config popup closes every picker on a click
    // outside its own icon rows.
    var t = _translations();
    function closePicker() {
      $popup
        .find('.de-f1-image-row .dt-custom-image-picker')
        .removeClass('show');
    }
    $popup.on('click focus', '.de-f1-image-input', function (event) {
      event.stopImmediatePropagation();
      var $picker = $(this)
        .closest('.de-f1-image-row')
        .find('.dt-custom-image-picker');
      var selected = String($(this).val() || '');
      closePicker();
      $picker.addClass('show');
      $picker.find('.dt-custom-image-status').show().text(t.loading_images);
      $picker.find('.dt-custom-image-grid').empty();
      _loadCustomImages()
        .done(function (images) {
          _renderCustomImageGrid($picker, images, selected, t.no_custom_images);
        })
        .fail(function () {
          $picker.find('.dt-custom-image-grid').empty();
          $picker
            .find('.dt-custom-image-status')
            .show()
            .text(t.custom_images_error);
        });
    });
    $popup.on(
      'click',
      '.de-f1-image-row .dt-custom-image-option',
      function (event) {
        event.stopImmediatePropagation();
        $(this)
          .closest('.de-f1-image-row')
          .find('.de-f1-image-input')
          .val(String($(this).attr('data-image-path') || ''));
        closePicker();
      }
    );
    $popup.on('click', '.de-f1-image-clear', function (event) {
      event.stopImmediatePropagation();
      $(this).closest('.de-f1-image-row').find('.de-f1-image-input').val('');
      closePicker();
    });
    $popup.on('click', function (event) {
      if (!$(event.target).closest('.de-f1-image-row').length) closePicker();
    });
  }

  // The F1 section's fields -> F1 values plus validUrls. Numbers are
  // clamped to their range; anything invalid falls back to the default.
  function _readF1Fields(prefix) {
    function $field(key) {
      return $('#' + prefix + '-f1-' + key);
    }
    var f1 = {
      mode: $field('mode').attr('data-value') === 'all' ? 'all' : 'next',
    };
    F1_SETTINGS.forEach(function (setting) {
      f1[setting.key] = _settingValue(F1_SECTION, prefix, setting);
    });
    f1.validUrls =
      /^https:\/\/\S+$/i.test(f1.urlen) && /^https:\/\/\S+$/i.test(f1.urlnl);
    return f1;
  }

  // F1 values -> custom_fields rows, without the default values (the saved
  // block stays short; js/components/f1.js applies the same defaults).
  function _f1CustomRows(f1) {
    return [{ field: 'f1mode', setting: f1.mode, value: f1.mode }].concat(
      _settingRows(F1_SECTION, f1)
    );
  }

  function _showF1Popup() {
    var t = _translations();
    $('#f1blockpopup').remove();

    var html =
      '<div class="modal fade" id="f1blockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered modal-lg"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-flag-checkered me-2" aria-hidden="true"></i>' +
      _esc(t.f1_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    html += _quickOptionsHtml('f1', {
      icon: true,
      iconValue: 'fas fa-flag-checkered',
      lastUpdate: false,
      showTitle: true,
    });
    html += _f1FontsizeHtml('f1', {});
    html +=
      '<div class="mb-3"><label class="form-label" for="f1-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="f1-device-title" autocomplete="off"></div>';
    html += _f1FieldsHtml('f1', {});
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="f1-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#f1blockpopup');
    _wireQuickOptions('f1', $popup);
    _wireF1Fields('f1', $popup);
    _wireBackButton('f1blockpopup');

    $('#f1-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var title = String($('#f1-device-title').val() || '').trim();
      var f1 = _readF1Fields('f1');
      if (!f1.validUrls) {
        $message.addClass('text-danger').text(t.invalid_f1_block_url);
        $('#f1-f1-urlen').trigger('focus');
        return;
      }

      var quickOptions = _readQuickOptions('f1');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows = customRows.concat(_f1CustomRows(f1));

      var reference = _nextSpecialReference('f1');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'f1',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 4,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      _hideModal(document.getElementById('f1blockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('f1blockpopup')
    ).show();
  }

  /* TVgids (js/components/tvgids.js, docs/blocks/specials/tvgids.rst): the
     channels are picked from their logos, per channel group, in the order
     they are clicked. Every other setting is derived from this table, as
     for F1 above:
       key   - element id <prefix>-tvgids-<key>, custom field 'tvgids' + key,
               label 'tvgids_block_' + key, help text label + '_help'
       def   - default, as applied by js/components/tvgids.js; a default
               value is left out of the saved block
       range - [min, max, step] of a number field */
  var TVGIDS_SECTION = {
    fieldPrefix: 'tvgids',
    idPart: 'tvgids',
    labelPrefix: 'tvgids_block_',
    fieldClass: 'de-tvgids-field',
    saveOrder:
      'maxitems columnwidth fontsize pollminutes showpast hidelogo logobg',
    settings: [
      { key: 'maxitems', type: 'number', def: 10, range: [0, 200, 1] },
      { key: 'columnwidth', type: 'number', def: 250, range: [120, 1000, 10] },
      { key: 'fontsize', type: 'number', def: null, range: [8, 60, 1] },
      { key: 'pollminutes', type: 'number', def: 60, range: [15, 1440, 5] },
      { key: 'showpast', type: 'switch', def: false },
      { key: 'hidelogo', type: 'switch', def: false },
      // '#rrggbb' or 'transparent': the frame behind each channel logo.
      { key: 'logobg', type: 'color', def: '#ffffff' },
    ],
  };
  var TVGIDS_SETTINGS = TVGIDS_SECTION.settings;
  var TVGIDS_FIELDS = _settingFieldNames(TVGIDS_SECTION, 'tvgids');

  var tvgidsChannelsPromise = null;

  // vendor/dashticz/tvgids/channels.json: [{group, channels: [{id, name}]}].
  function _loadTvgidsChannels() {
    if (tvgidsChannelsPromise) return tvgidsChannelsPromise;
    tvgidsChannelsPromise = $.getJSON(
      settings['dashticz_php_path'] + 'tvgids/channels.json'
    ).then(function (groups) {
      return Array.isArray(groups) ? groups : [];
    });
    tvgidsChannelsPromise.fail(function () {
      tvgidsChannelsPromise = null;
    });
    return tvgidsChannelsPromise;
  }

  function _tvgidsChannelList(value) {
    var seen = {};
    return String(value || '')
      .split(',')
      .map(function (id) {
        return String(id == null ? '' : id).trim();
      })
      .filter(function (id) {
        if (!/^[a-z0-9_]{1,40}$/.test(id) || seen[id]) return false;
        seen[id] = true;
        return true;
      });
  }

  // Stored custom-field rows -> the TVgids values (channels + every key).
  function _tvgidsValuesFromRows(rows) {
    var values = _settingsFromRows(TVGIDS_SECTION, rows, TVGIDS_FIELDS);
    values.channels = _tvgidsChannelList(values._stored.tvgids).join(',');
    delete values._stored;
    return values;
  }

  /* The TVgids section shared by the quick-add popup and the config popup.
     The tiles are filled by _wireTvgidsFields() once channels.json is in. */
  function _tvgidsFieldsHtml(prefix, values) {
    var t = _translations();
    var v = $.extend(_tvgidsValuesFromRows([]), values || {});
    var html =
      '<div class="de-tvgids-fields" data-tvgids-prefix="' +
      _esc(prefix) +
      '">';
    html += '<h6 class="de-section-title">' + _esc(t.tvgids_block) + '</h6>';
    html +=
      '<div class="mb-3"><label class="form-label">' +
      _esc(t.tvgids_block_channels) +
      '</label><div class="form-text mt-0 mb-2">' +
      _esc(t.tvgids_block_channels_help) +
      '</div><input type="hidden" id="' +
      _esc(prefix) +
      '-tvgids-channels" value="' +
      _esc(v.channels) +
      '"><div class="de-tvgids-picker" id="' +
      _esc(prefix) +
      '-tvgids-picker"><div class="form-text">' +
      _esc(t.loading_images) +
      '</div></div></div>';
    html += '<div class="de-tvgids-grid">';
    TVGIDS_SETTINGS.forEach(function (setting) {
      if (setting.key === 'fontsize') return;
      html += _settingHtml(TVGIDS_SECTION, prefix, setting, v[setting.key], t);
    });
    return html + '</div></div>';
  }

  /* Call once after appending markup built with _tvgidsFieldsHtml() above:
     shows the channel tiles and keeps the hidden channel list (in click
     order) and the order badges in step with them. */
  function _wireTvgidsFields(prefix, $popup) {
    var t = _translations();
    var $input = $popup.find('#' + prefix + '-tvgids-channels');
    var $picker = $popup.find('#' + prefix + '-tvgids-picker');

    function showOrder() {
      var chosen = _tvgidsChannelList($input.val());
      $picker.find('.de-tvgids-tile').each(function () {
        var position = chosen.indexOf(String($(this).attr('data-channel')));
        $(this)
          .toggleClass('active', position > -1)
          .attr('aria-pressed', position > -1 ? 'true' : 'false')
          .find('.de-tvgids-order')
          .text(position > -1 ? String(position + 1) : '');
      });
    }

    _loadTvgidsChannels()
      .done(function (groups) {
        var html = '';
        groups.forEach(function (group) {
          var channels = Array.isArray(group.channels) ? group.channels : [];
          if (!channels.length) return;
          html +=
            '<div class="de-tvgids-group"><div class="de-tvgids-group-title">' +
            _esc(t['tvgids_group_' + group.group] || group.group) +
            '</div><div class="de-tvgids-tiles">';
          channels.forEach(function (channel) {
            html +=
              '<button type="button" class="de-tvgids-tile" data-channel="' +
              _esc(channel.id) +
              '" title="' +
              _esc(channel.name) +
              '" aria-pressed="false"><img src="img/custom/tvgids/' +
              _esc(channel.id) +
              '.png" alt="" loading="lazy"><span class="de-tvgids-tile-name">' +
              _esc(channel.name) +
              '</span><span class="de-tvgids-order"></span></button>';
          });
          html += '</div></div>';
        });
        $picker.html(html);
        showOrder();
      })
      .fail(function () {
        $picker.html(
          '<div class="form-text text-danger">' +
            _esc(t.tvgids_block_channels_error) +
            '</div>'
        );
      });

    // Live preview of the logo frame colour on the channel tiles.
    function showLogoBg() {
      var color = $popup.find('#' + prefix + '-tvgids-logobg').val();
      var transparent = $popup
        .find('#' + prefix + '-tvgids-logobg-transparent')
        .is(':checked');
      $picker.css('--tvgids-logo-bg', transparent ? 'transparent' : color);
    }
    $popup.on(
      'input change',
      '#' +
        prefix +
        '-tvgids-logobg, #' +
        prefix +
        '-tvgids-logobg-transparent',
      showLogoBg
    );
    showLogoBg();

    $picker.on('click', '.de-tvgids-tile', function () {
      var id = String($(this).attr('data-channel'));
      var chosen = _tvgidsChannelList($input.val());
      var position = chosen.indexOf(id);
      if (position > -1) chosen.splice(position, 1);
      else if (chosen.length < 50) chosen.push(id); // saveblocks.php allows 50
      $input.val(chosen.join(','));
      showOrder();
    });
  }

  // The TVgids section's fields -> TVgids values. Numbers are clamped to
  // their range; anything invalid falls back to the default.
  function _readTvgidsFields(prefix) {
    function $field(key) {
      return $('#' + prefix + '-tvgids-' + key);
    }
    var channelList = _tvgidsChannelList($field('channels').val());
    var values = {
      // More than the 50 saveblocks.php accepts counts as no valid choice.
      channels: channelList.length > 50 ? '' : channelList.join(','),
    };
    TVGIDS_SETTINGS.forEach(function (setting) {
      values[setting.key] = _settingValue(TVGIDS_SECTION, prefix, setting);
    });
    return values;
  }

  // TVgids values -> custom_fields rows, without the default values.
  function _tvgidsCustomRows(values) {
    return [
      { field: 'tvgids', setting: values.channels, value: values.channels },
    ].concat(_settingRows(TVGIDS_SECTION, values));
  }

  function _showTvgidsPopup() {
    var t = _translations();
    $('#tvgidsblockpopup').remove();

    var html =
      '<div class="modal fade" id="tvgidsblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered modal-lg"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-tv me-2" aria-hidden="true"></i>' +
      _esc(t.tvgids_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    html += _quickOptionsHtml('tvgids', {
      icon: true,
      iconValue: 'fas fa-tv',
      lastUpdate: false,
      showTitle: true,
    });
    html += _tvgidsFontsizeHtml('tvgids', {});
    html +=
      '<div class="mb-3"><label class="form-label" for="tvgids-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="tvgids-device-title" autocomplete="off" value="' +
      _esc(t.tvgids_block) +
      '"></div>';
    html += _tvgidsFieldsHtml('tvgids', {});
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="tvgids-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#tvgidsblockpopup');
    _wireQuickOptions('tvgids', $popup);
    _wireTvgidsFields('tvgids', $popup);
    _wireBackButton('tvgidsblockpopup');

    $('#tvgids-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var title = _cutUtf8(
        String($('#tvgids-device-title').val() || '').trim(),
        100
      );
      var tvgids = _readTvgidsFields('tvgids');
      if (!tvgids.channels) {
        $message.addClass('text-danger').text(t.invalid_tvgids_block_channels);
        return;
      }

      var quickOptions = _readQuickOptions('tvgids');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows = customRows.concat(_tvgidsCustomRows(tvgids));

      var reference = _nextSpecialReference('tvgids');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'tvgids',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 12,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('tvgidsblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('tvgidsblockpopup')
    ).show();
  }

  /* Fully Kiosk (js/components/fullykiosk.js, docs/blocks/specials/
     fullykiosk.rst): the connection to the tablet, the charger switch and the
     charge percentages, all from one settings table like F1 and TVgids above.
     The block is dispatched on fullymode ('charge'), kept apart from the
     table, like f1mode. */
  var FULLY_SECTION = {
    fieldPrefix: 'fully',
    idPart: 'fully',
    labelPrefix: 'fully_block_',
    fieldClass: 'de-fully-field',
    saveOrder:
      'host port password https switch auto startmin startmax stopmin stopmax hardmin hardmax showbattery showcharging showscreen showscreensaver showmotion showbrightness showloadurl fontsize',
    settings: [
      { key: 'host', type: 'text', def: '', max: 100 },
      { key: 'port', type: 'number', def: 2323, range: [1, 65535, 1] },
      { key: 'password', type: 'password', def: '', max: 100 },
      { key: 'https', type: 'switch', def: false },
      { key: 'switch', type: 'device', def: '' },
      { key: 'auto', type: 'switch', def: true, full: 1 },
      { key: 'startmin', type: 'number', def: 25, range: [1, 100, 1] },
      { key: 'startmax', type: 'number', def: 30, range: [1, 100, 1] },
      { key: 'stopmin', type: 'number', def: 80, range: [1, 100, 1] },
      { key: 'stopmax', type: 'number', def: 90, range: [1, 100, 1] },
      { key: 'hardmin', type: 'number', def: 15, range: [0, 100, 1] },
      { key: 'hardmax', type: 'number', def: 95, range: [1, 100, 1] },
      // The other devices of the plugin, as extra rows of the block.
      { key: 'showbattery', type: 'switch', def: true },
      { key: 'showcharging', type: 'switch', def: false },
      { key: 'showscreen', type: 'switch', def: false },
      { key: 'showscreensaver', type: 'switch', def: false },
      { key: 'showmotion', type: 'switch', def: false },
      { key: 'showbrightness', type: 'switch', def: false },
      { key: 'showloadurl', type: 'switch', def: false },
      { key: 'fontsize', type: 'number', def: null, range: [8, 60, 1] },
    ],
  };
  var FULLY_SETTINGS = FULLY_SECTION.settings;
  var FULLY_FIELDS = _settingFieldNames(FULLY_SECTION, 'fullymode');

  // Stored custom-field rows -> the Fully Kiosk values (every setting key).
  function _fullyValuesFromRows(rows) {
    return _settingsFromRows(FULLY_SECTION, rows, FULLY_FIELDS);
  }

  /* The Fully Kiosk section shared by the quick-add popup and the config
     popup. */
  function _fullyFieldsHtml(prefix, values) {
    var t = _translations();
    var v = $.extend(_fullyValuesFromRows([]), values || {});
    var html =
      '<div class="de-fully-fields" data-fully-prefix="' + _esc(prefix) + '">';
    html += '<h6 class="de-section-title">' + _esc(t.fully_block) + '</h6>';
    html += '<div class="de-fully-grid">';
    FULLY_SETTINGS.forEach(function (setting) {
      // The charger switch and the font size share one row, half the width
      // each.
      if (setting.key === 'fontsize') return;
      if (setting.key === 'switch') {
        html += '<div class="de-fully-pair">';
        html += _settingHtml(FULLY_SECTION, prefix, setting, v.switch, t);
        html += _settingHtml(
          FULLY_SECTION,
          prefix,
          FULLY_SETTINGS.filter(function (item) {
            return item.key === 'fontsize';
          })[0],
          v.fontsize,
          t
        );
        html += '</div>';
        return;
      }
      html += _settingHtml(FULLY_SECTION, prefix, setting, v[setting.key], t);
    });
    html += '</div></div>';
    return html;
  }

  // The font size field of a section, shown in the Display options below the
  // icons instead of in the widget's own section (same field id, so the
  // section's reader finds it as before).
  function _sectionFontsizeHtml(section, prefix, value) {
    var setting = section.settings.filter(function (item) {
      return item.key === 'fontsize';
    })[0];
    return (
      '<div class="de-section-fontsize">' +
      _settingHtml(section, prefix, setting, value, _translations()) +
      '</div>'
    );
  }

  function _f1FontsizeHtml(prefix, values) {
    var v = $.extend(_f1ValuesFromRows([]), values || {});
    return _sectionFontsizeHtml(F1_SECTION, prefix, v.fontsize);
  }

  function _tvgidsFontsizeHtml(prefix, values) {
    var v = $.extend(_tvgidsValuesFromRows([]), values || {});
    return _sectionFontsizeHtml(TVGIDS_SECTION, prefix, v.fontsize);
  }

  function _weatherinfoFontsizeHtml(prefix, values) {
    var v = $.extend(_weatherinfoValuesFromRows([]), values || {});
    return _sectionFontsizeHtml(WEATHERINFO_SECTION, prefix, v.fontsize);
  }

  // The Fully Kiosk section's fields -> values. Numbers are clamped to their
  // range; the minimum percentages are kept at or below the maximum ones.
  function _readFullyFields(prefix) {
    var values = {};
    FULLY_SETTINGS.forEach(function (setting) {
      values[setting.key] = _settingValue(FULLY_SECTION, prefix, setting);
    });
    [
      ['startmin', 'startmax'],
      ['stopmin', 'stopmax'],
    ].forEach(function (pair) {
      if (values[pair[0]] > values[pair[1]]) {
        var low = values[pair[1]];
        values[pair[1]] = values[pair[0]];
        values[pair[0]] = low;
      }
    });
    // saveblocks.php accepts these host characters only; anything else
    // counts as no host, so the popup says so before it closes.
    var plainHost = String(values.host || '')
      .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
      .replace(/[/?#].*$/, '');
    if (!/^[A-Za-z0-9.\-_:[\]]{1,253}$/.test(plainHost)) {
      values.host = '';
    }
    return values;
  }

  // Fully Kiosk values -> custom_fields rows, without the default values.
  function _fullyCustomRows(values) {
    return [{ field: 'fullymode', setting: 'charge', value: 'charge' }].concat(
      _settingRows(FULLY_SECTION, values)
    );
  }

  function _showFullykioskPopup() {
    var t = _translations();
    $('#fullykioskblockpopup').remove();

    var html =
      '<div class="modal fade" id="fullykioskblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered modal-lg"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-tablet-screen-button me-2" aria-hidden="true"></i>' +
      _esc(t.fully_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    html += _quickOptionsHtml('fullykiosk', {
      icon: true,
      iconValue: 'fas fa-tablet-screen-button',
      lastUpdate: false,
      showTitle: true,
    });
    html +=
      '<div class="mb-3"><label class="form-label" for="fullykiosk-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="fullykiosk-device-title" autocomplete="off" value="' +
      _esc(t.fully_block) +
      '"></div>';
    html += _fullyFieldsHtml('fullykiosk', {});
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="fullykiosk-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#fullykioskblockpopup');
    _wireQuickOptions('fullykiosk', $popup);
    _wireBackButton('fullykioskblockpopup');

    $('#fullykiosk-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var title = _cutUtf8(
        String($('#fullykiosk-device-title').val() || '').trim(),
        100
      );
      var fully = _readFullyFields('fullykiosk');
      if (!fully.host) {
        $message.addClass('text-danger').text(t.invalid_fully_block_host);
        $('#fullykiosk-fully-host').trigger('focus');
        return;
      }

      var quickOptions = _readQuickOptions('fullykiosk');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows = customRows.concat(_fullyCustomRows(fully));

      var reference = _nextSpecialReference('fullykiosk');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'fullykiosk',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 4,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('fullykioskblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('fullykioskblockpopup')
    ).show();
  }

  /* Car (js/components/carstatus.js, docs/blocks/specials/carstatus.rst): the status of
     one car, read from the Domoticz devices that hold its data. Every option
     is the idx of a device, picked from the devices of this dashboard. The
     block is dispatched on csmode ('status'), kept apart from the table,
     like f1mode. */
  var CARSTATUS_SECTION = {
    fieldPrefix: 'cs',
    idPart: 'carstatus',
    labelPrefix: 'carstatus_block_',
    fieldClass: 'de-carstatus-field',
    saveOrder:
      'door windows mileage charging chargetime battery driving home critical low mid iconwidth iconheight iconoffset linegap debug fontsize',
    settings: [
      { key: 'battery', type: 'device', anydevice: true, def: '' },
      { key: 'mileage', type: 'device', anydevice: true, def: '' },
      { key: 'driving', type: 'device', anydevice: true, def: '' },
      { key: 'home', type: 'device', anydevice: true, def: '' },
      { key: 'charging', type: 'device', anydevice: true, def: '' },
      { key: 'chargetime', type: 'device', anydevice: true, def: '' },
      { key: 'door', type: 'device', anydevice: true, def: '' },
      { key: 'windows', type: 'device', anydevice: true, def: '' },
      // The levels (%) below which the battery turns blinking red, red and
      // orange.
      {
        key: 'critical',
        type: 'number',
        def: 15,
        range: [0, 100, 1],
        rowstart: 1,
      },
      { key: 'low', type: 'number', def: 30, range: [0, 100, 1] },
      { key: 'mid', type: 'number', def: 50, range: [0, 100, 1] },
      // The size (px) of the logo / image of the car; empty = the theme's.
      {
        key: 'iconwidth',
        type: 'number',
        def: null,
        range: [8, 400, 1],
        rowstart: 1,
      },
      { key: 'iconheight', type: 'number', def: null, range: [8, 400, 1] },
      // Moves the logo up (negative) or down (positive), in px.
      { key: 'iconoffset', type: 'number', def: 0, range: [-100, 100, 1] },
      // The distance (px) between the battery line and the line below it.
      { key: 'linegap', type: 'number', def: 25, range: [0, 200, 1] },
      // A test view: the raw state of every device, below the status.
      { key: 'debug', type: 'switch', def: false, full: 1 },
      { key: 'fontsize', type: 'number', def: null, range: [8, 60, 1] },
    ],
  };
  var CARSTATUS_SETTINGS = CARSTATUS_SECTION.settings;
  var CARSTATUS_FIELDS = _settingFieldNames(CARSTATUS_SECTION, 'csmode');

  // Stored custom-field rows -> the Car values (every setting key).
  function _carstatusValuesFromRows(rows) {
    return _settingsFromRows(CARSTATUS_SECTION, rows, CARSTATUS_FIELDS);
  }

  /* The Car section shared by the quick-add popup and the config popup. */
  function _carstatusFieldsHtml(prefix, values) {
    var t = _translations();
    var v = $.extend(_carstatusValuesFromRows([]), values || {});
    var html =
      '<div class="de-carstatus-fields" data-carstatus-prefix="' +
      _esc(prefix) +
      '">';
    html += '<h6 class="de-section-title">' + _esc(t.carstatus_block) + '</h6>';
    html += '<div class="de-carstatus-grid">';
    CARSTATUS_SETTINGS.forEach(function (setting) {
      if (setting.key === 'fontsize') return;
      html += _settingHtml(
        CARSTATUS_SECTION,
        prefix,
        setting,
        v[setting.key],
        t
      );
    });
    html += '</div></div>';
    return html;
  }

  function _carstatusFontsizeHtml(prefix, values) {
    var v = $.extend(_carstatusValuesFromRows([]), values || {});
    return _sectionFontsizeHtml(CARSTATUS_SECTION, prefix, v.fontsize);
  }

  // The Car section's fields -> values.
  function _readCarstatusFields(prefix) {
    var values = {};
    CARSTATUS_SETTINGS.forEach(function (setting) {
      values[setting.key] = _settingValue(CARSTATUS_SECTION, prefix, setting);
    });
    return values;
  }

  // A car block without any device would stay empty.
  function _carstatusHasDevice(values) {
    return CARSTATUS_SETTINGS.some(function (setting) {
      return setting.type === 'device' && !!values[setting.key];
    });
  }

  // Car values -> custom_fields rows, without the default values.
  function _carstatusCustomRows(values) {
    return [{ field: 'csmode', setting: 'status', value: 'status' }].concat(
      _settingRows(CARSTATUS_SECTION, values)
    );
  }

  /* Home Connect (js/components/homeconnect.js): the only setting is the font
     size; the appliances are found by their device names. Dispatched on
     hcmode ('appliances'). */
  var HOMECONNECT_SECTION = {
    fieldPrefix: 'hc',
    idPart: 'homeconnect',
    labelPrefix: 'homeconnect_block_',
    fieldClass: 'de-homeconnect-field',
    saveOrder: 'hardware ip port fontsize valign',
    settings: [
      // The exact name of the Domoticz hardware of the plugin (empty: automatic).
      { key: 'hardware', type: 'text', def: '', max: 100 },
      // Another Domoticz to read the devices from (for testing).
      { key: 'ip', type: 'text', def: '', max: 100 },
      { key: 'port', type: 'number', def: null, range: [1, 65535, 1] },
      { key: 'fontsize', type: 'number', def: null, range: [8, 60, 1] },
      // Vertical alignment of the rows in the tile.
      {
        key: 'valign',
        type: 'buttons',
        def: 'top',
        options: function (t) {
          return [
            ['top', t.homeconnect_block_valign_top, 'fa-arrow-up'],
            ['middle', t.homeconnect_block_valign_middle, 'fa-arrows-v'],
            ['bottom', t.homeconnect_block_valign_bottom, 'fa-arrow-down'],
          ];
        },
      },
    ],
  };
  var HOMECONNECT_FIELDS = _settingFieldNames(HOMECONNECT_SECTION, 'hcmode');

  function _homeconnectValuesFromRows(rows) {
    return _settingsFromRows(HOMECONNECT_SECTION, rows, HOMECONNECT_FIELDS);
  }

  // The hardware name, the IP address and port of another Domoticz, and the
  // font size field of the Home Connect block.
  function _homeconnectFontsizeHtml(prefix, values) {
    var t = _translations();
    var v = $.extend(_homeconnectValuesFromRows([]), values || {});
    // Default Domoticz (as in config.js) unless another server is filled in.
    var custom = !!v.ip;
    function field(key) {
      var setting = HOMECONNECT_SECTION.settings.filter(function (item) {
        return item.key === key;
      })[0];
      return _settingHtml(HOMECONNECT_SECTION, prefix, setting, v[key], t);
    }
    return (
      '<div class="mb-3 de-homeconnect-hardware">' +
      field('hardware') +
      '</div><div class="mb-3"><label class="form-label" for="' +
      _esc(prefix) +
      '-homeconnect-server">' +
      _esc(t.homeconnect_block_server) +
      '</label><select class="form-select de-homeconnect-serverselect" id="' +
      _esc(prefix) +
      '-homeconnect-server"><option value="default"' +
      (custom ? '' : ' selected') +
      '>' +
      _esc(t.homeconnect_block_server_default) +
      '</option><option value="custom"' +
      (custom ? ' selected' : '') +
      '>' +
      _esc(t.homeconnect_block_server_custom) +
      '</option></select></div><div class="mb-3 de-homeconnect-server"' +
      (custom ? '' : ' style="display:none"') +
      '>' +
      field('ip') +
      field('port') +
      '</div>' +
      _sectionFontsizeHtml(HOMECONNECT_SECTION, prefix, v.fontsize) +
      field('valign')
    );
  }

  // The IP address and port only count when 'Custom' is selected.
  $(document).on('change', '.de-homeconnect-serverselect', function () {
    $(this)
      .closest('.mb-3')
      .next('.de-homeconnect-server')
      .toggle($(this).val() === 'custom');
  });

  function _readHomeconnectFields(prefix) {
    var values = {};
    HOMECONNECT_SECTION.settings.forEach(function (setting) {
      values[setting.key] = _settingValue(HOMECONNECT_SECTION, prefix, setting);
    });
    if ($('#' + prefix + '-homeconnect-server').val() !== 'custom') {
      values.ip = '';
      values.port = null;
    }
    return values;
  }

  // Home Connect values -> custom_fields rows, without the default values.
  function _homeconnectCustomRows(values) {
    return [
      { field: 'hcmode', setting: 'appliances', value: 'appliances' },
    ].concat(_settingRows(HOMECONNECT_SECTION, values));
  }

  /* The logo width and height of the Car widget only apply to an image: they
     show directly below the icon row while its source is Image, and are
     hidden otherwise (the rows and the Icon option can change at any time, so
     the state is re-read on every click or change in the popup). */
  function _wireCarstatusIconSize($popup, iconOptionId) {
    var $fields = $popup
      .find(
        'input[id$="-carstatus-iconwidth"], input[id$="-carstatus-iconheight"], input[id$="-carstatus-iconoffset"]'
      )
      .closest('.de-carstatus-field')
      .removeClass('de-carstatus-field-rowstart');
    if (!$fields.length) return;
    $fields.first().before('<div class="de-carstatus-iconsize d-none"></div>');
    var $box = $popup.find('.de-carstatus-iconsize');
    $box.append($fields);
    function refresh() {
      var $row = $popup
        .find('.de-icon-field-row')
        .filter(function () {
          return $(this).find('.de-icon-source').val() === 'image';
        })
        .first();
      var show =
        $row.length > 0 &&
        $row.css('display') !== 'none' &&
        (!iconOptionId || $('#' + iconOptionId).hasClass('active'));
      if (show && !$row.next().is($box)) $box.insertAfter($row);
      $box.toggleClass('d-none', !show);
    }
    $popup.on('click change input', function () {
      setTimeout(refresh, 0);
    });
    refresh();
  }

  function _showCarstatusPopup() {
    var t = _translations();
    $('#carstatusblockpopup').remove();

    var html =
      '<div class="modal fade" id="carstatusblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered modal-lg"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-car me-2" aria-hidden="true"></i>' +
      _esc(t.carstatus_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    html += _quickOptionsHtml('carstatus', {
      icon: true,
      iconValue: 'fas fa-car',
      lastUpdate: false,
      showTitle: true,
    });
    html += _carstatusFontsizeHtml('carstatus', {});
    html +=
      '<div class="mb-3"><label class="form-label" for="carstatus-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="carstatus-device-title" autocomplete="off" value="' +
      _esc(t.carstatus_block_default_title) +
      '"></div>';
    html += _carstatusFieldsHtml('carstatus', {});
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="carstatus-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#carstatusblockpopup');
    _wireQuickOptions('carstatus', $popup);
    _wireBackButton('carstatusblockpopup');
    _wireCarstatusIconSize($popup, 'carstatus-opt-icon');

    $('#carstatus-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var title = _cutUtf8(
        String($('#carstatus-device-title').val() || '').trim(),
        100
      );
      var car = _readCarstatusFields('carstatus');
      if (!_carstatusHasDevice(car)) {
        $message
          .addClass('text-danger')
          .text(t.invalid_carstatus_block_devices);
        $('#carstatus-carstatus-battery').trigger('focus');
        return;
      }

      var quickOptions = _readQuickOptions('carstatus');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows = customRows.concat(_carstatusCustomRows(car));

      var reference = _nextSpecialReference('carstatus');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'carstatus',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 4,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('carstatusblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('carstatusblockpopup')
    ).show();
  }

  /* Weather Info (js/components/weatherinfo.js, docs/blocks/specials/
     weatherinfo.rst): the options of the domoticz_weatherinfo plugin - the
     location, the poll interval, the language and the content of the text -
     from one settings table like F1 and Fully Kiosk. The block is dispatched
     on wimode ('forecast'), kept apart from the table, like f1mode. */
  var WEATHERINFO_SECTION = {
    fieldPrefix: 'wi',
    idPart: 'weatherinfo',
    labelPrefix: 'weatherinfo_block_',
    fieldClass: 'de-weatherinfo-field',
    saveOrder:
      'lat lon station language layout parts showicon icons showrainfall background sun speed pollminutes fontsize',
    // The settings in groups (section = the heading), in the order shown.
    settings: [
      { key: 'lat', type: 'text', def: '', max: 12, section: 'location' },
      { key: 'lon', type: 'text', def: '', max: 12 },
      // The weather station for the temperature, wind, description and icon;
      // the list is downloaded for the location (_loadWeatherinfoStations).
      {
        key: 'station',
        type: 'select',
        def: '',
        dynamic: true,
        full: 1,
        options: function (t) {
          return [['', (t && t.weatherinfo_block_station_auto) || '']].concat(
            _weatherinfoStations
          );
        },
      },
      {
        key: 'language',
        type: 'select',
        def: 'nl',
        section: 'text',
        options: function () {
          return [
            ['nl', 'Nederlands'],
            ['en', 'English'],
          ];
        },
      },
      {
        key: 'layout',
        type: 'select',
        def: 'card',
        options: function (t) {
          return [
            ['card', t.weatherinfo_block_layout_card],
            ['classic', t.weatherinfo_block_layout_classic],
          ];
        },
      },
      // The parts of the text, shown in this order: the rain status on a row
      // of its own, the other parts after each other (plugin: Text device).
      {
        key: 'parts',
        type: 'parts',
        def: 'status,temp,desc,wind,logo',
        full: 1,
        options: function (t) {
          return [
            ['status', t.weatherinfo_block_part_status],
            ['temp', t.weatherinfo_block_part_temp],
            ['desc', t.weatherinfo_block_part_desc],
            ['wind', t.weatherinfo_block_part_wind],
            ['logo', t.weatherinfo_block_part_logo],
          ];
        },
      },
      // Each switch starts a row, with the setting that belongs to it at its
      // right.
      {
        key: 'showicon',
        type: 'switch',
        def: true,
        rowstart: 1,
        section: 'display',
      },
      {
        key: 'icons',
        type: 'select',
        def: 'animated',
        options: function (t) {
          return [
            ['animated', t.weatherinfo_block_icons_animated],
            ['glass', t.weatherinfo_block_icons_glass],
            ['emoji', t.weatherinfo_block_icons_emoji],
          ];
        },
      },
      { key: 'showrainfall', type: 'switch', def: false, rowstart: 1 },
      // Layout card only: a moving background per weather type, with the rain
      // forecast as a wave.
      {
        key: 'background',
        type: 'switch',
        def: false,
        rowstart: 1,
        full: 1,
        section: 'background',
      },
      // The sun of the background (a tile without the weather icon).
      {
        key: 'sun',
        type: 'select',
        def: '',
        options: function (t) {
          return [
            ['', t.weatherinfo_block_sun_classic],
            ['sparks', t.weatherinfo_block_sun_sparks],
            ['crown', t.weatherinfo_block_sun_crown],
            ['beams', t.weatherinfo_block_sun_beams],
          ];
        },
      },
      // Speed of that background in percent.
      { key: 'speed', type: 'number', def: 100, range: [10, 300, 10] },
      {
        key: 'pollminutes',
        type: 'number',
        def: 5,
        range: [1, 60, 1],
        section: 'update',
      },
      { key: 'fontsize', type: 'number', def: null, range: [8, 60, 1] },
    ],
  };
  var WEATHERINFO_SETTINGS = WEATHERINFO_SECTION.settings;
  // The stations of the station list: [name, 'name (12 km)'], nearest first.
  var _weatherinfoStations = [];
  var WEATHERINFO_FIELDS = _settingFieldNames(WEATHERINFO_SECTION, 'wimode');

  // Stored custom-field rows -> the Weather Info values (every setting key).
  function _weatherinfoValuesFromRows(rows) {
    var values = _settingsFromRows(
      WEATHERINFO_SECTION,
      rows,
      WEATHERINFO_FIELDS
    );
    delete values._stored;
    return values;
  }

  /* The Weather Info section shared by the quick-add popup and the config
     popup. */
  function _weatherinfoFieldsHtml(prefix, values) {
    var t = _translations();
    var v = $.extend(_weatherinfoValuesFromRows([]), values || {});
    // The saved station stays selectable until the list has been downloaded.
    if (
      v.station &&
      !_weatherinfoStations.some(function (item) {
        return item[0] === v.station;
      })
    ) {
      _weatherinfoStations = _weatherinfoStations.concat([
        [v.station, v.station],
      ]);
    }
    var html =
      '<div class="de-weatherinfo-fields" data-weatherinfo-prefix="' +
      _esc(prefix) +
      '">';
    html +=
      '<h6 class="de-section-title">' + _esc(t.weatherinfo_block) + '</h6>';
    html += '<div class="de-weatherinfo-grid">';
    WEATHERINFO_SETTINGS.forEach(function (setting) {
      if (setting.key === 'fontsize') return;
      if (setting.section) {
        html +=
          '<h6 class="de-section-title de-weatherinfo-section" data-section="' +
          setting.section +
          '">' +
          _esc(t['weatherinfo_block_section_' + setting.section]) +
          '</h6>';
      }
      html += _settingHtml(
        WEATHERINFO_SECTION,
        prefix,
        setting,
        v[setting.key],
        t
      );
    });
    html += '</div></div>';
    return html;
  }

  // Only show the settings that do something with the chosen layout; a hidden
  // setting keeps its value.
  function _toggleWeatherinfoFields($popup) {
    var $fields = $popup.find('.de-weatherinfo-fields');
    function control(key) {
      return $fields.find('[id$="-weatherinfo-' + key + '"]');
    }
    var card = control('layout').val() !== 'classic';
    var show = {
      parts: !card,
      showicon: card,
      icons: !card || control('showicon').is(':checked'),
      background: card,
      sun:
        card &&
        control('background').is(':checked') &&
        !control('showicon').is(':checked'),
      speed: card && control('background').is(':checked'),
    };
    $fields
      .find('.de-weatherinfo-section[data-section="background"]')
      .toggleClass('d-none', !card);
    Object.keys(show).forEach(function (key) {
      control(key)
        .closest('.de-weatherinfo-field')
        .toggleClass('d-none', !show[key]);
    });
  }

  // The location of the fields, else the one of Domoticz: {lat, lon} or null.
  function _weatherinfoFieldLocation($popup) {
    var lat = parseFloat(
      String($popup.find('[id$="-weatherinfo-lat"]').val() || '').replace(
        ',',
        '.'
      )
    );
    var lon = parseFloat(
      String($popup.find('[id$="-weatherinfo-lon"]').val() || '').replace(
        ',',
        '.'
      )
    );
    if (isFinite(lat) && isFinite(lon)) return { lat: lat, lon: lon };
    try {
      var where = Domoticz.getAllDevices()['_settings'].Location || {};
      lat = parseFloat(where.Latitude);
      lon = parseFloat(where.Longitude);
      if (isFinite(lat) && isFinite(lon)) return { lat: lat, lon: lon };
    } catch (e) {
      // No location known.
    }
    return null;
  }

  // The station list of the fields: the stations within range of the
  // location, nearest first; the chosen station stays in the list when it is
  // out of range or the download fails.
  function _loadWeatherinfoStations($popup) {
    var $select = $popup.find('[id$="-weatherinfo-station"]');
    if (!$select.length) return;
    var where = _weatherinfoFieldLocation($popup);
    var t = _translations();
    function fill(list) {
      var chosen = String($select.val() || '');
      _weatherinfoStations = list;
      if (
        chosen &&
        !list.some(function (item) {
          return item[0] === chosen;
        })
      ) {
        _weatherinfoStations = list.concat([[chosen, chosen]]);
      }
      var html =
        '<option value="">' +
        _esc(t.weatherinfo_block_station_auto) +
        '</option>';
      _weatherinfoStations.forEach(function (item) {
        html +=
          '<option value="' +
          _esc(item[0]) +
          '">' +
          _esc(item[1]) +
          '</option>';
      });
      $select.html(html);
      $select.val(chosen);
    }
    if (!where) {
      fill(_weatherinfoStations);
      return;
    }
    DT_function.bridge('weatherinfo/index.php', {
      lat: where.lat,
      lon: where.lon,
      stations: true,
    }).then(
      function (res) {
        fill(
          ((res && res.stations) || []).map(function (station) {
            return [
              String(station.name),
              station.name + ' (' + station.distance + ' km)',
            ];
          })
        );
      },
      function () {
        fill(_weatherinfoStations);
      }
    );
  }

  // Drag the parts of the text into the order they are shown in.
  function _wireWeatherinfoFields($popup) {
    $popup
      .find('[id$="-weatherinfo-lat"], [id$="-weatherinfo-lon"]')
      .on('change', function () {
        _loadWeatherinfoStations($popup);
      });
    _loadWeatherinfoStations($popup);
    $popup.find('.de-weatherinfo-fields').on('change', function () {
      _toggleWeatherinfoFields($popup);
    });
    _toggleWeatherinfoFields($popup);
    _makeSortable($popup.find('.de-parts-list'), {
      items: '.de-parts-item',
      handle: '.de-parts-handle',
    });
  }

  function _readWeatherinfoFields(prefix) {
    var values = {};
    WEATHERINFO_SETTINGS.forEach(function (setting) {
      values[setting.key] = _settingValue(WEATHERINFO_SECTION, prefix, setting);
    });
    return values;
  }

  // The latitude and longitude are both empty (the location of Domoticz) or
  // both a number within range; returns the message, or '' when valid.
  function _weatherinfoLocationError(values, t) {
    var lat = String(values.lat || '').replace(',', '.');
    var lon = String(values.lon || '').replace(',', '.');
    if (lat === '' && lon === '') return '';
    var latNumber = parseFloat(lat);
    var lonNumber = parseFloat(lon);
    return lat !== '' &&
      lon !== '' &&
      isFinite(lat) &&
      isFinite(lon) &&
      Math.abs(latNumber) <= 90 &&
      Math.abs(lonNumber) <= 180
      ? ''
      : t.invalid_weatherinfo_block_location;
  }

  // Weather Info values -> custom_fields rows, without the default values.
  function _weatherinfoCustomRows(values) {
    // A comma is accepted for the decimal point, the block stores a point.
    values = $.extend({}, values, {
      lat: String(values.lat || '').replace(',', '.'),
      lon: String(values.lon || '').replace(',', '.'),
    });
    return [{ field: 'wimode', setting: 'forecast', value: 'forecast' }].concat(
      _settingRows(WEATHERINFO_SECTION, values)
    );
  }

  function _showWeatherinfoPopup() {
    var t = _translations();
    $('#weatherinfoblockpopup').remove();

    var html =
      '<div class="modal fade" id="weatherinfoblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered modal-lg"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-cloud-sun-rain me-2" aria-hidden="true"></i>' +
      _esc(t.weatherinfo_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    html += _quickOptionsHtml('weatherinfo', {
      icon: true,
      iconValue: 'fas fa-cloud-sun-rain',
      lastUpdate: false,
      showTitle: true,
    });
    html += _weatherinfoFontsizeHtml('weatherinfo', {});
    html +=
      '<div class="mb-3"><label class="form-label" for="weatherinfo-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="weatherinfo-device-title" autocomplete="off" value="' +
      _esc(t.weatherinfo_block) +
      '"></div>';
    html += _weatherinfoFieldsHtml('weatherinfo', {});
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="weatherinfo-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#weatherinfoblockpopup');
    _wireQuickOptions('weatherinfo', $popup);
    _wireWeatherinfoFields($popup);
    _wireBackButton('weatherinfoblockpopup');

    $('#weatherinfo-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var title = _cutUtf8(
        String($('#weatherinfo-device-title').val() || '').trim(),
        100
      );
      var weatherinfo = _readWeatherinfoFields('weatherinfo');
      var locationError = _weatherinfoLocationError(weatherinfo, t);
      if (locationError) {
        $message.addClass('text-danger').text(locationError);
        $('#weatherinfo-weatherinfo-lat').trigger('focus');
        return;
      }

      var quickOptions = _readQuickOptions('weatherinfo');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows = customRows.concat(_weatherinfoCustomRows(weatherinfo));

      var reference = _nextSpecialReference('weatherinfo');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'weatherinfo',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 4,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('weatherinfoblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('weatherinfoblockpopup')
    ).show();
  }

  /* Car info (js/components/car.js, docs/blocks/specials/car.rst): one tile
     per car. Every setting is a Domoticz device picked from a list; a device
     that is not chosen is not shown. The block is dispatched on carmode. */
  var CAR_SECTION = {
    fieldPrefix: 'car',
    idPart: 'car',
    labelPrefix: 'car_block_',
    fieldClass: 'de-car-field',
    saveOrder: 'fl fr rl rr soc range charging lock doors windows image',
    settings: [
      'fl',
      'fr',
      'rl',
      'rr',
      'soc',
      'range',
      'charging',
      'lock',
      'doors',
      'windows',
    ]
      .map(function (key) {
        return { key: key, type: 'device', anydevice: true, def: '' };
      })
      .concat([{ key: 'image', type: 'image', def: '', full: 1 }]),
  };
  var CAR_SETTINGS = CAR_SECTION.settings;
  var CAR_FIELDS = _settingFieldNames(CAR_SECTION, 'carmode');

  // Stored custom-field rows -> the Car info values (every setting key).
  function _carValuesFromRows(rows) {
    var values = _settingsFromRows(CAR_SECTION, rows, CAR_FIELDS);
    delete values._stored;
    return values;
  }

  /* The Car info section shared by the quick-add popup and the config popup:
     the tyres, the battery and the doors, each under its own heading. */
  function _carFieldsHtml(prefix, values) {
    var t = _translations();
    var v = $.extend(_carValuesFromRows([]), values || {});
    var groups = [
      ['car_block_tyres', ['fl', 'fr', 'rl', 'rr']],
      ['car_block_battery', ['soc', 'range', 'charging']],
      ['car_block_body', ['lock', 'doors', 'windows']],
      ['car_block_picture', ['image']],
    ];
    var html =
      '<div class="de-car-fields" data-car-prefix="' + _esc(prefix) + '">';
    groups.forEach(function (group) {
      html += '<h6 class="de-section-title">' + _esc(t[group[0]]) + '</h6>';
      html += '<div class="de-car-grid">';
      group[1].forEach(function (key) {
        var setting = CAR_SETTINGS.filter(function (item) {
          return item.key === key;
        })[0];
        html += _settingHtml(CAR_SECTION, prefix, setting, v[key], t);
      });
      html += '</div>';
    });
    return html + '</div>';
  }

  function _readCarFields(prefix) {
    var values = {};
    CAR_SETTINGS.forEach(function (setting) {
      values[setting.key] = _settingValue(CAR_SECTION, prefix, setting);
    });
    return values;
  }

  // Car info values -> custom_fields rows, without the empty devices.
  function _carCustomRows(values) {
    return [{ field: 'carmode', setting: 'info', value: 'info' }].concat(
      _settingRows(CAR_SECTION, values)
    );
  }

  /* Toon and Mower (js/components/toon.js, mower.js): the devices are found in
     Domoticz automatically (source 'domoticz'), or they are chosen here
     (source 'dashticz'): one Domoticz device per part of the tile. */
  var TOON_OWN = [
    { key: 'host', type: 'text', def: '', max: 100 },
    { key: 'port', type: 'number', def: 80, range: [1, 65535, 1] },
    { key: 'poll', type: 'number', def: 30, range: [5, 600, 1] },
  ];
  // The Toon widget is a Toon, a thermostat or a pellet stove (toontype). A
  // thermostat or pellet tile uses the devices chosen here (Domoticz idx); the
  // types field tells for which type a device field is shown.
  var TOON_TYPES = ['toon', 'thermostat', 'pellet', 'heatit'];
  var TOON_DEVICES = [
    { key: 'room', types: ['thermostat', 'pellet', 'heatit'] },
    { key: 'setpoint', types: ['thermostat', 'pellet', 'heatit'] },
    { key: 'humidity', types: ['thermostat'] },
    { key: 'boiler', types: ['thermostat'] },
    { key: 'modulation', types: ['thermostat'] },
    { key: 'power', types: ['pellet'] },
    { key: 'status', types: ['thermostat', 'pellet'] },
    { key: 'level', types: ['thermostat', 'pellet'] },
    { key: 'exhaust', types: ['pellet'] },
    { key: 'fuel', types: ['pellet'] },
    { key: 'floor', types: ['heatit'] },
    { key: 'climate', types: ['heatit'] },
    { key: 'state', types: ['heatit'] },
    { key: 'usage', types: ['heatit'] },
  ].map(function (device) {
    return $.extend({ type: 'text', def: '', max: 9 }, device);
  });
  var MOWER_OWN = [
    { key: 'clientid', type: 'text', def: '', max: 100 },
    { key: 'clientsecret', type: 'password', def: '', max: 200 },
    { key: 'name', type: 'text', def: '', max: 100 },
    { key: 'poll', type: 'number', def: 5, range: [1, 60, 1] },
    { key: 'start', type: 'number', def: 120, range: [1, 1440, 1] },
  ];

  // A setting that is not tied to the source or the type (toondim).
  var TOON_EXTRA = [{ key: 'dim', type: 'switch', def: false, full: 1 }];

  function _sourceDef(prefix, own, devices, extra) {
    devices = devices || [];
    extra = extra || [];
    var keys = own.map(function (setting) {
      return setting.key;
    });
    var deviceKeys = devices.map(function (setting) {
      return setting.key;
    });
    var first = [];
    if (devices.length) {
      first.push({
        key: 'type',
        type: 'buttons',
        def: 'toon',
        full: 1,
        options: function (t) {
          return TOON_TYPES.map(function (type) {
            return [type, t['toon_block_type_' + type]];
          });
        },
      });
    }
    var section = {
      fieldPrefix: prefix,
      idPart: prefix,
      labelPrefix: prefix + '_block_',
      fieldClass: 'de-car-field',
      saveOrder: ['type', 'source'].concat(keys, deviceKeys).join(' '),
      settings: first
        .concat([
          {
            key: 'source',
            type: 'select',
            def: 'domoticz',
            full: 1,
            options: function (t) {
              return [
                ['domoticz', t.source_domoticz],
                ['dashticz', t.source_dashticz],
              ];
            },
          },
        ])
        .concat(own, devices, extra),
    };
    var extraKeys = extra.map(function (setting) {
      return setting.key;
    });
    if (!devices.length) {
      section.saveOrder = ['source'].concat(keys, extraKeys).join(' ');
    } else {
      section.saveOrder += (extraKeys.length ? ' ' : '') + extraKeys.join(' ');
    }
    return {
      prefix: prefix,
      mode: prefix + 'mode',
      section: section,
      keys: keys,
      deviceKeys: deviceKeys,
      extraKeys: extraKeys,
      fields: _settingFieldNames(section, prefix + 'mode'),
    };
  }
  var TOON_SRC = _sourceDef('toon', TOON_OWN, TOON_DEVICES, TOON_EXTRA);
  var MOWER_SRC = _sourceDef('mower', MOWER_OWN);

  // Stored custom-field rows -> the source and device values of a block.
  function _sourceValuesFromRows(src, rows) {
    var values = _settingsFromRows(src.section, rows, src.fields);
    delete values._stored;
    return values;
  }

  function _sourceSetting(src, key) {
    return src.section.settings.filter(function (item) {
      return item.key === key;
    })[0];
  }

  // The type choice (Toon widget), the source choice, with the device lists
  // when the devices are chosen here.
  function _sourceFieldsHtml(src, prefix, values) {
    var t = _translations();
    var v = $.extend(_sourceValuesFromRows(src, []), values || {});
    var typed = src.deviceKeys.length > 0;
    var html = '<div class="de-source-fields">';
    if (typed)
      html += _settingHtml(
        src.section,
        prefix,
        _sourceSetting(src, 'type'),
        v.type,
        t
      );
    html += '<div class="de-type-toon">';
    html += _settingHtml(
      src.section,
      prefix,
      _sourceSetting(src, 'source'),
      v.source,
      t
    );
    html +=
      '<p class="form-text de-source-domoticz">' +
      _esc(t[src.prefix + '_source']) +
      '</p>';
    html +=
      '<div class="de-source-devices"><p class="form-text">' +
      _esc(t[src.prefix + '_source_dashticz']) +
      '</p><div class="de-car-grid">';
    src.keys.forEach(function (key) {
      html += _settingHtml(
        src.section,
        prefix,
        _sourceSetting(src, key),
        v[key],
        t
      );
    });
    html += '</div></div></div>';
    if (typed) {
      html +=
        '<div class="de-type-devices"><p class="form-text">' +
        _esc(t[src.prefix + '_source_devices']) +
        '</p><div class="de-car-grid">';
      src.deviceKeys.forEach(function (key) {
        html += _settingHtml(
          src.section,
          prefix,
          _sourceSetting(src, key),
          v[key],
          t
        );
      });
      html += '</div></div>';
    }
    src.extraKeys.forEach(function (key) {
      html += _settingHtml(
        src.section,
        prefix,
        _sourceSetting(src, key),
        v[key],
        t
      );
    });
    return html + '</div>';
  }

  // Shows the fields of the chosen type, and the device lists of the Toon
  // only for the source Dashticz.
  function _wireSourceFields($popup) {
    function apply() {
      $popup.find('.de-source-fields').each(function () {
        var $fields = $(this);
        var $type = $fields.find('.de-seg').first();
        var type = $type.length ? String($type.attr('data-value')) : 'toon';
        var own = $fields.find('select').first().val() === 'dashticz';
        $fields.find('.de-type-toon').toggle(type === 'toon');
        $fields.find('.de-type-devices').toggle(type !== 'toon');
        $fields.find('.de-type-devices [data-types]').each(function () {
          $(this).toggle(
            String($(this).attr('data-types')).split(' ').indexOf(type) > -1
          );
        });
        $fields.find('.de-source-devices').toggle(own);
        $fields.find('.de-source-domoticz').toggle(!own);
      });
    }
    $popup.on('change', '.de-source-fields select', apply);
    $popup.on('click', '.de-seg-btn', function () {
      var $group = $(this).closest('.de-seg');
      $group.attr('data-value', String($(this).attr('data-value')));
      $group
        .find('.de-seg-btn')
        .removeClass('active')
        .attr('aria-pressed', 'false');
      $(this).addClass('active').attr('aria-pressed', 'true');
      apply();
    });
    apply();
  }

  function _readSourceFields(src, prefix) {
    var values = {};
    src.section.settings.forEach(function (setting) {
      values[setting.key] = _settingValue(src.section, prefix, setting);
    });
    return values;
  }

  // Block values -> custom_fields rows: the devices only for the source
  // Dashticz.
  function _sourceCustomRows(src, values) {
    var rows = [{ field: src.mode, setting: 'info', value: 'info' }];
    var type = values.type || 'toon';
    // The type, and the settings of that type only: the source and the Toon
    // settings for a Toon (source Dashticz: all), the chosen devices of a
    // thermostat or pellet tile.
    var keys = ['type'];
    if (type === 'toon')
      keys = keys.concat(
        values.source === 'dashticz' ? ['source'].concat(src.keys) : []
      );
    else
      keys = keys.concat(
        src.deviceKeys.filter(function (key) {
          return _sourceSetting(src, key).types.indexOf(type) > -1;
        })
      );
    keys = keys.concat(src.extraKeys).filter(function (key) {
      return key !== 'type' || src.deviceKeys.length;
    });
    var section = $.extend({}, src.section, { saveOrder: keys.join(' ') });
    return rows.concat(_settingRows(section, values));
  }

  function _showToonPopup() {
    var t = _translations();
    $('#toonblockpopup').remove();

    var html =
      '<div class="modal fade" id="toonblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered modal-lg"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-temperature-half me-2" aria-hidden="true"></i>' +
      _esc(t.toon_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    html += _sourceFieldsHtml(TOON_SRC, 'toon', {});
    html += _quickOptionsHtml('toon', {
      icon: true,
      iconField: 'image',
      iconValue: 'custom/thermostat.png',
      lastUpdate: false,
      showTitle: true,
    });
    html +=
      '<div class="mb-3"><label class="form-label" for="toon-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="toon-device-title" autocomplete="off" value="' +
      _esc(t.toon_block) +
      '"></div>';
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="toon-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#toonblockpopup');
    _wireQuickOptions('toon', $popup);
    _wireSourceFields($popup);
    _wireBackButton('toonblockpopup');

    $('#toon-save-btn').on('click', function () {
      var title = _cutUtf8(
        String($('#toon-device-title').val() || '').trim(),
        100
      );
      var quickOptions = _readQuickOptions('toon');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows = customRows.concat(
        _sourceCustomRows(TOON_SRC, _readSourceFields(TOON_SRC, 'toon'))
      );

      var reference = _nextSpecialReference('toon');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'toon',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 4,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('toonblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('toonblockpopup')
    ).show();
  }

  function _showMowerPopup() {
    var t = _translations();
    $('#mowerblockpopup').remove();

    var html =
      '<div class="modal fade" id="mowerblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered modal-lg"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-robot me-2" aria-hidden="true"></i>' +
      _esc(t.mower_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    html += _sourceFieldsHtml(MOWER_SRC, 'mower', {});
    html += _quickOptionsHtml('mower', {
      icon: true,
      iconValue: 'fas fa-robot',
      lastUpdate: false,
      showTitle: true,
    });
    html +=
      '<div class="mb-3"><label class="form-label" for="mower-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="mower-device-title" autocomplete="off" value="' +
      _esc(t.mower_block) +
      '"></div>';
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="mower-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#mowerblockpopup');
    _wireQuickOptions('mower', $popup);
    _wireSourceFields($popup);
    _wireBackButton('mowerblockpopup');

    $('#mower-save-btn').on('click', function () {
      var title = _cutUtf8(
        String($('#mower-device-title').val() || '').trim(),
        100
      );
      var quickOptions = _readQuickOptions('mower');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows = customRows.concat(
        _sourceCustomRows(MOWER_SRC, _readSourceFields(MOWER_SRC, 'mower'))
      );

      var reference = _nextSpecialReference('mower');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'mower',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 4,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('mowerblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('mowerblockpopup')
    ).show();
  }

  function _showHomeconnectPopup() {
    var t = _translations();
    $('#homeconnectblockpopup').remove();

    var html =
      '<div class="modal fade" id="homeconnectblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered modal-lg"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-home me-2" aria-hidden="true"></i>' +
      _esc(t.homeconnect_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    html += _quickOptionsHtml('homeconnect', {
      icon: true,
      iconValue: 'fas fa-home',
      lastUpdate: false,
      showTitle: true,
    });
    html += _homeconnectFontsizeHtml('homeconnect', {});
    html +=
      '<div class="mb-3"><label class="form-label" for="homeconnect-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="homeconnect-device-title" autocomplete="off" value="' +
      _esc(t.homeconnect_block) +
      '"></div>';
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="homeconnect-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#homeconnectblockpopup');
    _wireQuickOptions('homeconnect', $popup);
    // The alignment buttons keep their choice in data-value.
    $popup.on('click', '.de-seg-btn', function () {
      var $group = $(this).closest('.de-seg');
      $group.attr('data-value', String($(this).attr('data-value')));
      $group
        .find('.de-seg-btn')
        .removeClass('active')
        .attr('aria-pressed', 'false');
      $(this).addClass('active').attr('aria-pressed', 'true');
    });
    _wireBackButton('homeconnectblockpopup');

    $('#homeconnect-save-btn').on('click', function () {
      var title = _cutUtf8(
        String($('#homeconnect-device-title').val() || '').trim(),
        100
      );
      var quickOptions = _readQuickOptions('homeconnect');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows = customRows.concat(
        _homeconnectCustomRows(_readHomeconnectFields('homeconnect'))
      );

      var reference = _nextSpecialReference('homeconnect');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'homeconnect',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 4,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('homeconnectblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('homeconnectblockpopup')
    ).show();
  }

  function _showCarPopup() {
    var t = _translations();
    $('#carblockpopup').remove();

    var html =
      '<div class="modal fade" id="carblockpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered modal-lg"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-car me-2" aria-hidden="true"></i>' +
      _esc(t.car_block) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    html += _quickOptionsHtml('car', {
      icon: true,
      iconValue: 'fas fa-car',
      lastUpdate: false,
      showTitle: true,
    });
    html +=
      '<div class="mb-3"><label class="form-label" for="car-device-title">' +
      _esc(t.html_block_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="car-device-title" autocomplete="off" value="' +
      _esc(t.car_block) +
      '"></div>';
    html += _carFieldsHtml('car', {});
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="car-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#carblockpopup');
    _wireQuickOptions('car', $popup);
    _wireF1Fields('car', $popup);
    _wireBackButton('carblockpopup');

    $('#car-save-btn').on('click', function () {
      var title = _cutUtf8(
        String($('#car-device-title').val() || '').trim(),
        100
      );
      var car = _readCarFields('car');
      var quickOptions = _readQuickOptions('car');
      var iconIsImage =
        quickOptions.icon && quickOptions.iconSource === 'image';

      var customRows = [];
      if (title)
        customRows.push({
          field: 'title',
          setting: title,
          value: title,
          system: true,
        });
      if (iconIsImage && quickOptions.iconValue) {
        customRows.push({
          field: 'image',
          setting: quickOptions.iconValue,
          value: quickOptions.iconValue,
        });
      }
      customRows = customRows.concat(_carCustomRows(car));

      var reference = _nextSpecialReference('car');
      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'car',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: title,
        width: 4,
        height: null,
        showTitle: quickOptions.showTitle,
        options: {
          icon: quickOptions.icon,
          iconValue: iconIsImage ? null : quickOptions.iconValue,
          last_update: quickOptions.lastUpdate,
        },
        customFields: customRows,
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('carblockpopup'));
      _save();
    });

    $popup.one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('carblockpopup')
    ).show();
  }

  function _showSlideButtonPopup() {
    var t = _translations();
    $('#slidebuttonpopup').remove();

    var html =
      '<div class="modal fade" id="slidebuttonpopup" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-sliders-h me-2" aria-hidden="true"></i>' +
      _esc(t.slide_button) +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    // Display options: an Icon toggle button (#195, same look/behavior as
    // every other quick-add popup's _quickOptionsHtml() row, and in the
    // same top-of-body position - id="sb-opt-icon" and class
    // "sb-opt-icon-field" match that shared function's own naming so
    // _wireQuickOptions('sb', $popup) below can wire it unchanged).
    // button.js's injectButtonEditor() appends a matching Background button
    // into this same row.
    html += '<h6 class="de-section-title">' + _esc(t.display_options) + '</h6>';
    html +=
      '<div class="d-flex flex-wrap gap-2 mb-3 de-config-options-icons" role="group" aria-label="' +
      _esc(t.display_options) +
      '">';
    html +=
      '<button type="button" class="btn btn-outline-secondary de-config-option active" id="sb-opt-icon" aria-pressed="true" title="' +
      _esc(t.icon) +
      '" style="min-width:72px;">' +
      '<i class="fas fa-image" aria-hidden="true"></i>' +
      '<span class="d-block small">' +
      _esc(t.icon) +
      '</span></button>';
    html += '</div>';
    html += '<div class="mb-3 sb-opt-icon-field">';
    html += _customFieldRowHtml(
      { field: 'icon', setting: 'fas fa-home' },
      { hideButtons: true }
    );
    // Only meaningful once a custom image is picked (not a font icon) -
    // toggled by refreshFullImageOption() below, mirroring how the image
    // picker itself only opens for the 'image' source (#171).
    html +=
      '<label class="form-check form-switch mt-2 sb-full-image-option d-none">' +
      '<input class="form-check-input" type="checkbox" id="sb-button-full-image">' +
      '<span class="form-check-label">' +
      _esc(t.slide_button_full_image) +
      '</span></label>';
    html += '</div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="sb-button-name">' +
      _esc(t.slide_button_name) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="sb-button-name" value="slidehome" autocomplete="off">';
    html +=
      '<div class="form-text">' +
      _esc(t.slide_button_name_help) +
      '</div></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="sb-button-key">' +
      _esc(t.slide_button_key) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="sb-button-key" value="Home" autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="sb-button-title">' +
      _esc(t.slide_button_title) +
      '</label>';
    html +=
      '<input type="text" class="form-control" id="sb-button-title" value="Home Screen" autocomplete="off"></div>';
    html +=
      '<div class="mb-3"><label class="form-label" for="sb-button-screen">' +
      _esc(t.slide_button_screen) +
      '</label>';
    html +=
      '<input type="number" min="1" step="1" class="form-control" id="sb-button-screen" value="1"></div>';
    html += '<div class="cd-custom-message mt-2" role="status"></div></div>';
    html +=
      '<div class="modal-footer">' +
      _backButtonHtml() +
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="sb-save-btn"><i class="fas fa-floppy-disk me-1" aria-hidden="true"></i>' +
      _esc(t.save) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);
    var $popup = $('#slidebuttonpopup');
    _wireQuickOptions('sb', $popup);
    _wireBackButton('slidebuttonpopup');

    function refreshFullImageOption() {
      var isImage = $popup.find('.de-icon-source').val() === 'image';
      $popup.find('.sb-full-image-option').toggleClass('d-none', !isImage);
      if (!isImage) $('#sb-button-full-image').prop('checked', false);
    }
    $popup.on('change', '.de-icon-source', refreshFullImageOption);
    refreshFullImageOption();

    $('#sb-save-btn').on('click', function () {
      var $message = $popup
        .find('.cd-custom-message')
        .removeClass('text-danger')
        .text('');
      var reference = String($('#sb-button-name').val() || '').trim();
      var buttonKey = String($('#sb-button-key').val() || '').trim();
      var buttonTitle = String($('#sb-button-title').val() || '').trim();
      var rawSlide = String($('#sb-button-screen').val() || '').trim();
      var slideTarget = parseInt(rawSlide, 10);
      var iconChecked = $('#sb-opt-icon').hasClass('active');
      var iconSource =
        $popup.find('.de-icon-source').val() === 'image' ? 'image' : 'icon';
      var iconValue = iconChecked
        ? String(
            $popup.find('.de-icon-field-row .de-custom-field-setting').val() ||
              ''
          ).trim()
        : '';
      if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(reference)) {
        $message.addClass('text-danger').text(t.invalid_slide_button_name);
        $('#sb-button-name').trigger('focus');
        return;
      }
      if (
        (typeof blocks !== 'undefined' && blocks[reference]) ||
        managedSpecials[_specialOrderKey(reference)]
      ) {
        $message.addClass('text-danger').text(t.invalid_slide_button_name);
        $('#sb-button-name').trigger('focus');
        return;
      }
      if (!(slideTarget > 0 && String(slideTarget) === rawSlide)) {
        $message.addClass('text-danger').text(t.invalid_slide_target);
        $('#sb-button-screen').trigger('focus');
        return;
      }
      if (!buttonKey) buttonKey = reference;
      if (!buttonTitle) buttonTitle = buttonKey;

      // A custom image path is a regular custom field ('image'), not the
      // dedicated icon slot - matches how every other quick-add popup and
      // Device/Widget Config itself save the two differently. "Full-width
      // image" instead saves the same picked image as `btnimage`, the
      // dedicated field js/components/button.js renders at the block's
      // full width/scales with it (e.g. a webcam or radar image), rather
      // than the fixed-size .col-icon `image` slot (#171).
      var fullImage =
        iconSource === 'image' &&
        iconValue !== '' &&
        $('#sb-button-full-image').is(':checked');
      var iconIsImage =
        iconSource === 'image' && iconValue !== '' && !fullImage;
      var slideButtonDefinition = {
        title: _cutUtf8(buttonTitle, 100),
        slide: slideTarget,
      };
      if (iconIsImage) slideButtonDefinition.image = iconValue.slice(0, 100);
      if (fullImage) slideButtonDefinition.btnimage = iconValue.slice(0, 100);

      var orderKey = _specialOrderKey(reference);
      managedSpecials[orderKey] = {
        kind: 'special',
        specialType: 'slidebutton',
        orderKey: orderKey,
        reference: reference,
        definition: {},
        idx: null,
        title: _cutUtf8(buttonTitle, 100),
        width: 12,
        height: null,
        showTitle: true,
        options: {
          icon: !fullImage && iconValue !== '',
          iconValue: fullImage || iconIsImage ? '' : iconValue.slice(0, 100),
          hide_data: false,
          last_update: false,
          switch: false,
        },
        buttonKey: buttonKey.slice(0, 100),
        slideTarget: slideTarget,
        customFields: _deviceCustomFieldRows(
          slideButtonDefinition,
          _cutUtf8(buttonTitle, 100)
        ),
        preservedFields: {},
      };
      managedOrder.push(orderKey);
      // The modal fades out; a second click must not add a second block.
      $(this).prop('disabled', true);
      _hideModal(document.getElementById('slidebuttonpopup'));
      _save();
    });

    $('#slidebuttonpopup').one('hidden.bs.modal', function () {
      $(this).remove();
    });
    window.bootstrap.Modal.getOrCreateInstance(
      document.getElementById('slidebuttonpopup')
    ).show();
  }

  function _showParentEditor(editor) {
    if (editor && document.body.contains(editor)) {
      $(editor).removeData('de-config-transition');
      window.bootstrap.Modal.getOrCreateInstance(editor).show();
    }
  }

  /* Hide the Device Editor before opening a child configuration modal. Bootstrap
     otherwise keeps the child behind the editor's modal/backdrop stacking context. */
  function _openConfigPopup(orderKey) {
    if (orderKey.indexOf('widget:') === 0) {
      _openWidgetConfigPopup(orderKey);
      return;
    }
    var editor = document.getElementById('deviceeditorpopup');
    // A second click while the editor is still fading out must not open the
    // popup twice.
    if (editor && $(editor).data('de-config-transition')) return;
    var editorModal =
      editor && window.bootstrap && window.bootstrap.Modal
        ? window.bootstrap.Modal.getInstance(editor)
        : null;

    function showChild() {
      _showConfigPopup(orderKey, editor);
    }
    if (editor && editorModal && $(editor).hasClass('show')) {
      $(editor).data('de-config-transition', true);
      $(editor).one('hidden.bs.modal', showChild);
      _hideModal(editor);
      return;
    }
    showChild();
  }

  function _openWidgetConfigPopup(orderKey) {
    var editor = document.getElementById('deviceeditorpopup');
    if (editor && $(editor).data('de-config-transition')) return;
    var editorModal =
      editor && window.bootstrap && window.bootstrap.Modal
        ? window.bootstrap.Modal.getInstance(editor)
        : null;
    var widget = managedWidgets[orderKey];
    if (!widget) return;

    function openFullWidgetConfig() {
      DT_function.loadDTScript('js/widgeteditor.js').then(
        function () {
          if (
            typeof DashticzWidgetEditor === 'undefined' ||
            !DashticzWidgetEditor ||
            typeof DashticzWidgetEditor.openConfig !== 'function'
          ) {
            _showParentEditor(editor);
            return;
          }
          DashticzWidgetEditor.openConfig(widget.id, {
            draft: widget.editorDraft || null,
            onApply: function (result) {
              if (!result || !result.entry) return;
              widget.pendingPayload = result.entry;
              widget.editorDraft = result.draft || null;
              var draftRows =
                widget.editorDraft &&
                widget.editorDraft.blockOptions &&
                widget.editorDraft.blockOptions.customFields
                  ? widget.editorDraft.blockOptions.customFields
                  : [];
              draftRows.some(function (row) {
                if (_normaliseCustomFieldName(row && row.field) !== 'title')
                  return false;
                widgetTitles[orderKey] = String(row.setting || '');
                widget.pendingTitleEdited = true;
                return true;
              });
              pendingWidgetSettings = $.extend(
                {},
                pendingWidgetSettings,
                result.configSettings || {}
              );
              var entry = result.entry;
              widgetOptions[orderKey] = $.extend({}, widgetOptions[orderKey], {
                icon: typeof entry.icon === 'undefined' || entry.icon !== '',
                iconValue:
                  typeof entry.icon === 'string' && entry.icon !== ''
                    ? entry.icon
                    : null,
                hide_data: entry.hide_data === true,
                last_update: entry.last_update === true,
              });
              widgetTitleVisible[orderKey] = entry.hide_title !== true;
            },
            onClose: function () {
              _showParentEditor(editor);
            },
          });
        },
        function () {
          // widgeteditor.js did not load: bring the Device Editor back instead
          // of leaving the page without a dialog.
          _showParentEditor(editor);
        }
      );
    }

    if (editor && editorModal && $(editor).hasClass('show')) {
      $(editor).data('de-config-transition', true);
      $(editor).one('hidden.bs.modal', openFullWidgetConfig);
      _hideModal(editor);
      return;
    }
    openFullWidgetConfig();
  }

  /* Build the Device Config popup. Switch visibility is not exposed as a
     checkbox here; title text remains available as a typed field, and its
     visibility is exposed via the Title checkbox below. */
  function _textStyleHtml(options, t, titleOnly) {
    var fontSizeInput = function (id, label, value) {
      return (
        '<span class="d-flex align-items-center gap-2">' +
        '<label class="mb-0" for="' +
        id +
        '">' +
        _esc(label) +
        '</label>' +
        '<input type="number" class="form-control form-control-sm" id="' +
        id +
        '" style="width:10ch;flex:0 0 auto;" min="6" max="100" step="1" value="' +
        _esc(value || '') +
        '"><span>px</span></span>'
      );
    };
    var alignButtonRow = function (name, current, buttons) {
      return buttons
        .map(function (button) {
          var id = name + '-' + (button.value || 'default');
          return (
            '<input type="radio" class="btn-check" name="' +
            name +
            '" id="' +
            id +
            '" value="' +
            button.value +
            '" autocomplete="off"' +
            (current === button.value ? ' checked' : '') +
            '><label class="btn btn-outline-secondary btn-sm" for="' +
            id +
            '" title="' +
            _esc(button.label) +
            '" aria-label="' +
            _esc(button.label) +
            '"><i class="fas ' +
            button.icon +
            '"></i></label>'
          );
        })
        .join('');
    };
    var alignButtons = alignButtonRow(
      'de-config-textalign',
      _parseTextAlign(options.textalign),
      [
        { value: '', icon: 'fa-ban', label: t.text_align_default },
        { value: 'left', icon: 'fa-align-left', label: t.text_align_left },
        {
          value: 'center',
          icon: 'fa-align-center',
          label: t.text_align_center,
        },
        { value: 'right', icon: 'fa-align-right', label: t.text_align_right },
      ]
    );
    var valignButtons = alignButtonRow(
      'de-config-textvalign',
      _parseTextVAlign(options.textvalign),
      [
        { value: '', icon: 'fa-ban', label: t.text_align_default },
        { value: 'top', icon: 'fa-arrow-up', label: t.text_valign_top },
        { value: 'middle', icon: 'fa-arrows-v', label: t.text_valign_middle },
        { value: 'bottom', icon: 'fa-arrow-down', label: t.text_valign_bottom },
      ]
    );
    return (
      '<div class="mb-3 de-text-style-row">' +
      '<div class="form-label">' +
      _esc(t.text_style) +
      '</div>' +
      '<div class="d-flex align-items-center gap-3 flex-wrap">' +
      fontSizeInput(
        'de-config-fontsize-title',
        t.text_fontsize_title,
        options.fontsizeTitle
      ) +
      (titleOnly
        ? ''
        : fontSizeInput(
            'de-config-fontsize-value',
            t.text_fontsize_value,
            options.fontsizeValue
          )) +
      '<span class="d-flex align-items-center gap-2"><span>' +
      _esc(t.text_align) +
      '</span><span class="btn-group de-text-align-group" role="group">' +
      alignButtons +
      '</span></span>' +
      (titleOnly
        ? ''
        : '<span class="d-flex align-items-center gap-2"><span>' +
          _esc(t.text_valign) +
          '</span><span class="btn-group de-text-align-group" role="group">' +
          valignButtons +
          '</span></span>') +
      '</div>' +
      '<div class="form-text">' +
      _esc(t.text_style_help) +
      '</div></div>'
    );
  }

  function _showConfigPopup(orderKey, editor, opts) {
    var t = _translations();
    var persistOnly = !!(opts && opts.persistOnly);
    var isSpecial = orderKey.indexOf('special:') === 0;
    var ck = orderKey.indexOf('device:') === 0 ? orderKey.slice(7) : '';
    var special = isSpecial ? managedSpecials[orderKey] : null;
    var isTitle = special && special.specialType === 'title';
    var isSlideButtonConfig = special && special.specialType === 'slidebutton';
    var isCustom = special && special.specialType === 'custom';
    var isGroupBlock = special && special.specialType === 'group';
    var isClusterBlock = special && special.specialType === 'cluster';
    var isLmsBlock = special && special.specialType === 'lms';
    var isGraphBlock = special && special.specialType === 'graph';
    var isF1Block = special && special.specialType === 'f1';
    var isTvgidsBlock = special && special.specialType === 'tvgids';
    var isFullyBlock = special && special.specialType === 'fullykiosk';
    var isCarstatusBlock = special && special.specialType === 'carstatus';
    var isHomeconnectBlock = special && special.specialType === 'homeconnect';
    var isWeatherinfoBlock = special && special.specialType === 'weatherinfo';
    var isCarBlock = special && special.specialType === 'car';
    var sourceDef =
      special && special.specialType === 'toon'
        ? TOON_SRC
        : special && special.specialType === 'mower'
          ? MOWER_SRC
          : null;
    var isCalendarBlock = special && special.specialType === 'calendar';
    // No Dial/Bar/Slider mode, and a restricted display-options set (see
    // hasDial/configOptions below) - every special except dummy/custom.
    var isNoDialSpecial = !!(
      special && NO_DIAL_SPECIAL_KINDS.indexOf(special.specialType) > -1
    );
    var options = isSpecial ? special.options || {} : deviceOptions[ck] || {};
    var customRows = isSpecial ? special.customFields : deviceCustomFields[ck];
    if (!customRows || !customRows.length) {
      customRows = [{ field: 'title', setting: '', value: '', system: true }];
    }
    customRows = customRows.map(function (row) {
      return $.extend({}, row);
    });
    var currentTitle = isSpecial
      ? String(special.title || '')
      : String(deviceTitles[ck] || '');
    var displayName =
      currentTitle ||
      (isSpecial
        ? String((special && (special.title || special.reference)) || orderKey)
        : String(deviceNames[ck] || ck));
    var titleRow = customRows.find(function (row) {
      return String(row.field || '').toLowerCase() === 'title';
    });
    if (titleRow) {
      titleRow.setting = currentTitle;
      titleRow.value = currentTitle;
      titleRow.system = true;
    } else {
      customRows.unshift({
        field: 'title',
        setting: currentTitle,
        value: currentTitle,
        system: true,
      });
    }
    var iconRow = customRows.find(function (row) {
      var field = String(row.field || '').toLowerCase();
      return field === 'icon' || field === 'image';
    });
    var effectiveIcon = _effectiveDeviceConfigIcon(ck, special, options);
    if (!iconRow) {
      customRows.splice(1, 0, {
        field: 'icon',
        setting: effectiveIcon,
        value: effectiveIcon,
        generated: true,
      });
    }

    // Graph's commonly-used fields get the same dedicated controls as the
    // Widget Config -> Graph flow. Keep every advanced Graph option in the
    // generic Custom fields list, but remove the five fields managed by the
    // shared Graph section so they are never shown or saved twice.
    var f1Values = null;
    if (isF1Block) {
      // The F1 section owns these fields, so keep them out of the generic
      // Custom fields list (they would otherwise be shown and saved twice).
      f1Values = _f1ValuesFromRows(customRows);
      customRows = customRows.filter(function (row) {
        return !F1_FIELDS[
          _normaliseCustomFieldName(row && row.field).toLowerCase()
        ];
      });
    }
    var tvgidsValues = null;
    if (isTvgidsBlock) {
      // Same as F1: the TVgids section owns these fields.
      tvgidsValues = _tvgidsValuesFromRows(customRows);
      customRows = customRows.filter(function (row) {
        return !TVGIDS_FIELDS[
          _normaliseCustomFieldName(row && row.field).toLowerCase()
        ];
      });
    }
    var weatherinfoValues = null;
    if (isWeatherinfoBlock) {
      // Same as F1: the Weather Info section owns these fields.
      weatherinfoValues = _weatherinfoValuesFromRows(customRows);
      customRows = customRows.filter(function (row) {
        return !WEATHERINFO_FIELDS[
          _normaliseCustomFieldName(row && row.field).toLowerCase()
        ];
      });
    }
    var carstatusValues = null;
    if (isCarstatusBlock) {
      // Same as Fully Kiosk: the Car status section owns these fields.
      carstatusValues = _carstatusValuesFromRows(customRows);
      customRows = customRows.filter(function (row) {
        return !CARSTATUS_FIELDS[
          _normaliseCustomFieldName(row && row.field).toLowerCase()
        ];
      });
    }
    var homeconnectValues = null;
    if (isHomeconnectBlock) {
      // The Home Connect section owns these fields.
      homeconnectValues = _homeconnectValuesFromRows(customRows);
      customRows = customRows.filter(function (row) {
        return !HOMECONNECT_FIELDS[
          _normaliseCustomFieldName(row && row.field).toLowerCase()
        ];
      });
    }
    var carValues = null;
    if (isCarBlock) {
      // Same as Weather Info: the Car info section owns these fields.
      carValues = _carValuesFromRows(customRows);
      customRows = customRows.filter(function (row) {
        return !CAR_FIELDS[
          _normaliseCustomFieldName(row && row.field).toLowerCase()
        ];
      });
    }
    var sourceValues = null;
    if (sourceDef) {
      // Same as Car info: the source section owns these fields.
      sourceValues = _sourceValuesFromRows(sourceDef, customRows);
      customRows = customRows.filter(function (row) {
        return !sourceDef.fields[
          _normaliseCustomFieldName(row && row.field).toLowerCase()
        ];
      });
    }
    var fullyValues = null;
    if (isFullyBlock) {
      // Same as F1: the Fully Kiosk section owns these fields.
      fullyValues = _fullyValuesFromRows(customRows);
      customRows = customRows.filter(function (row) {
        return !FULLY_FIELDS[
          _normaliseCustomFieldName(row && row.field).toLowerCase()
        ];
      });
    }
    // Calendar's icalurl gets the same dedicated add/remove row builder as
    // the quick-add popup (_showCalendarPopup), instead of showing the raw
    // string-or-object value as a generic custom field - besides being a
    // poor editing experience, the object shape doesn't round-trip through
    // the generic field's plain text input. See _calendarFieldsHtml above.
    var calendarSources = null;
    if (isCalendarBlock) {
      var icalurlValue = '';
      customRows.forEach(function (row) {
        if (
          _normaliseCustomFieldName(row && row.field).toLowerCase() ===
          'icalurl'
        )
          icalurlValue = row.value;
      });
      calendarSources = _calendarSourcesFromIcalurl(icalurlValue);
      customRows = customRows.filter(function (row) {
        return (
          _normaliseCustomFieldName(row && row.field).toLowerCase() !==
          'icalurl'
        );
      });
    }
    var graphFields = null;
    // What the popup shows for graph/legend/groupBy, and what CONFIG.js had:
    // a value the popup cannot represent (legend as an array, an unknown
    // groupBy or graph type) is written back unless the user changes it.
    var graphInitial = null;
    var graphOriginal = {};
    if (isGraphBlock) {
      var graphValues = {};
      customRows.forEach(function (row) {
        var field = _normaliseCustomFieldName(row && row.field).toLowerCase();
        if (field) graphValues[field] = row.value;
      });
      graphFields = {
        devices: Array.isArray(graphValues.devices) ? graphValues.devices : [],
        graphType: Array.isArray(graphValues.graph)
          ? 'mixed'
          : String(graphValues.graph || '').toLowerCase() === 'bar'
            ? 'bar'
            : 'line',
        graphTypes: Array.isArray(graphValues.graph) ? graphValues.graph : [],
        groupBy: String(graphValues.groupby || ''),
        legend:
          graphValues.legend === true ||
          (!!graphValues.legend &&
            typeof graphValues.legend === 'object' &&
            !Array.isArray(graphValues.legend)),
        legendNames: graphValues.legend,
        height: special.height,
      };
      graphOriginal = {
        graph: graphValues.graph,
        legend: graphValues.legend,
        groupby: graphValues.groupby,
      };
      graphInitial = {
        graphType: graphFields.graphType,
        legend: graphFields.legend,
        groupBy:
          ['hour', 'day', 'week', 'month'].indexOf(graphFields.groupBy) < 0
            ? ''
            : graphFields.groupBy,
      };
      customRows = customRows.filter(function (row) {
        var field = _normaliseCustomFieldName(row && row.field).toLowerCase();
        return !{
          devices: true,
          graph: true,
          legend: true,
          groupby: true,
        }[field];
      });
    }

    // Cluster's 'devices' (and optional 'usage') fields get the same
    // add/remove device picker as the quick-add popup (_showClusterPopup),
    // rather than showing the raw idx array/map as editable generic custom
    // fields - which, besides being a poor editing experience, collided
    // with 'devices' being reserved below (customKeys.devices) and made
    // every save fail with "duplicate field", leaving a saved Cluster
    // block impossible to edit.
    var clusterDeviceList = null;
    var clusterUsageList = null;
    var clusterPendingDevices = [];
    var clusterMode = '';
    var clusterSwitchScaleValue = '';
    var clusterFontSizeValue = '';
    if (isClusterBlock) {
      var clusterValues = {};
      customRows.forEach(function (row) {
        var field = _normaliseCustomFieldName(row && row.field).toLowerCase();
        if (field) clusterValues[field] = row.value;
      });
      clusterMode =
        clusterValues.mode === 'temperature' || clusterValues.mode === 'other'
          ? clusterValues.mode
          : '';
      clusterSwitchScaleValue =
        typeof clusterValues.switchscale === 'number'
          ? String(clusterValues.switchscale)
          : '';
      clusterFontSizeValue =
        typeof clusterValues.fontsize === 'number'
          ? String(clusterValues.fontsize)
          : '';
      var clusterDeviceIdxList = Array.isArray(clusterValues.devices)
        ? clusterValues.devices
        : [];
      var clusterUsageMap =
        clusterValues.usage && typeof clusterValues.usage === 'object'
          ? clusterValues.usage
          : {};
      var clusterTitlesMap =
        clusterValues.titles && typeof clusterValues.titles === 'object'
          ? clusterValues.titles
          : {};
      var clusterIconsMap =
        clusterValues.icons && typeof clusterValues.icons === 'object'
          ? clusterValues.icons
          : {};
      var allDevicesForCluster = Domoticz.getAllDevices();
      // Hand-written lists may hold '12' as text: use whole numbers only.
      clusterDeviceIdxList = clusterDeviceIdxList
        .map(function (idx) {
          var number = parseInt(idx, 10);
          return String(number) === String(idx).trim() ? number : 0;
        })
        .filter(function (idx) {
          return idx > 0;
        });
      clusterPendingDevices = clusterDeviceIdxList.map(function (idx) {
        var live = allDevicesForCluster ? allDevicesForCluster[idx] : null;
        var usageIdx = parseInt(clusterUsageMap[idx], 10) || null;
        var customTitle = String(clusterTitlesMap[idx] || '');
        return {
          idx: idx,
          name: (live && live.Name) || String(idx),
          usageIdx: usageIdx,
          title: customTitle,
          icon: String(clusterIconsMap[idx] || ''),
        };
      });
      clusterDeviceList =
        clusterMode === 'temperature'
          ? _clusterTemperatureDeviceList()
          : clusterMode === 'other'
            ? _clusterOtherDeviceList()
            : _clusterAvailableDeviceList();
      clusterUsageList = _clusterUsageDeviceList();
      customRows = customRows.filter(function (row) {
        var field = _normaliseCustomFieldName(row && row.field).toLowerCase();
        return (
          field !== 'devices' &&
          field !== 'usage' &&
          field !== 'mode' &&
          field !== 'titles' &&
          field !== 'switchscale' &&
          field !== 'fontsize' &&
          field !== 'icons'
        );
      });
    }

    // A Multi Device's 'values' custom field is JSON produced by the Multi
    // Device popup (or hand-written in the same shape). Editing that as raw
    // JSON text made this popup look like a plain device editor instead of
    // the Multi Device it actually is, so give it back the same friendly
    // idx/value row builder the create popup uses, instead of listing it
    // among the generic custom fields.
    var valuesRowIndex = customRows.findIndex(function (row) {
      return String(row.field || '').toLowerCase() === 'values';
    });
    var multiDeviceValues =
      isCustom &&
      valuesRowIndex > -1 &&
      Array.isArray(customRows[valuesRowIndex].value) &&
      customRows[valuesRowIndex].value.length
        ? customRows[valuesRowIndex].value
        : null;
    if (multiDeviceValues) customRows.splice(valuesRowIndex, 1);

    // Shown after the title so a device can be identified unambiguously
    // even when several rows share the same (possibly hand-edited) title -
    // omitted for specials with no meaningful IDX of their own (Separator,
    // HTML Block, Slide button).
    var idxLabel = '';
    if (!isSpecial && ck) {
      if (_isGroupCk(ck)) {
        idxLabel = ck;
      } else {
        var ckParts = _parseCk(ck);
        idxLabel = ckParts.subidx
          ? ckParts.idx + '_' + ckParts.subidx
          : String(ckParts.idx);
      }
    } else if (isSpecial && (isCustom || isGroupBlock) && special.idx) {
      idxLabel = String(special.idx);
    }

    // A Custom/Multi Device or Group special still wraps a real, live
    // Domoticz idx (see idxLabel above) and can trigger an Automation rule
    // just like a plain device - only the genuinely idx-less specials
    // (Title, Separator, HTML Block, iFrame, ...) cannot.
    var hasLiveDevice =
      !isSpecial || ((isCustom || isGroupBlock) && special.idx);

    $('#de-config-popup').remove();
    var html =
      '<div class="modal fade de-config-popup" id="de-config-popup" data-block-kind="' +
      (hasLiveDevice ? 'device' : 'special') +
      '" tabindex="-1" aria-hidden="true">';
    html +=
      '<div class="modal-dialog modal-dialog-centered de-config-dialog' +
      (isF1Block ||
      isTvgidsBlock ||
      isFullyBlock ||
      isWeatherinfoBlock ||
      isCarBlock ||
      isCarstatusBlock ||
      sourceDef
        ? ' modal-lg'
        : '') +
      '"><div class="modal-content">';
    html +=
      '<div class="modal-header"><h5 class="modal-title"><i class="fas fa-cog me-2" aria-hidden="true"></i>' +
      _esc(t.device_config) +
      ' — ' +
      _esc(displayName) +
      (idxLabel
        ? ' <span class="de-config-idx-label">[' + _esc(idxLabel) + ']</span>'
        : '') +
      '</h5>';
    html +=
      '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="' +
      _esc(t.close) +
      '"></button></div>';
    html += '<div class="modal-body">';
    // A separator/title bar has no data value or last-update timestamp of its
    // own, but it can still show a leading icon like any other block.
    // No NO_DIAL_SPECIAL_KINDS special (Group/HTML/iFrame/Calendar/Public
    // transport/Timegraph/TV Guide/LMS) has a Dial/Bar display mode of
    // its own either.
    var hasDial = !isTitle && !isNoDialSpecial;
    var barDeviceIdx = null;
    if (hasDial) {
      if (!isSpecial && ck) {
        barDeviceIdx = _parseCk(ck).idx;
      } else if (isSpecial && isCustom && special.idx) {
        var customSubdevice = _customSubdevice(special.idx);
        barDeviceIdx = customSubdevice ? customSubdevice.idx : special.idx;
      }
    }
    var barLiveDevice = barDeviceIdx
      ? Domoticz.getAllDevices(barDeviceIdx)
      : null;
    var isBlindsPercentage = !!(
      barLiveDevice &&
      typeof barLiveDevice.SwitchType === 'string' &&
      barLiveDevice.SwitchType.indexOf('Blinds') === 0 &&
      barLiveDevice.SwitchType.indexOf('Percentage') !== -1
    );
    var isDimmer = !!(barLiveDevice && barLiveDevice.SwitchType === 'Dimmer');
    // Keep an existing Bar selectable even if the live device is temporarily
    // unavailable. For new choices Bar is limited to Dimmer and percentage blinds.
    var supportsBar =
      hasDial && (isDimmer || isBlindsPercentage || options.bar === true);
    // Needle (js/switches.js renderBlindsSliderBlock(), block.needle) is a
    // continuous vertical slider - it works for percentage blinds and
    // Dimmers, the same two device types Bar supports.
    var supportsNeedle =
      hasDial && (isDimmer || isBlindsPercentage || options.needle === true);
    // The Steps field also governs Needle mode's scale (js/switches.js
    // addSlider()), which reads the same block.barsteps as the Bar subtype.
    function barStepsApplies(mode) {
      return mode === 'bar' || mode === 'needle';
    }
    // Unlike Steps, Inverse is Needle-only, and only meaningful for Blinds -
    // a Dimmer's Slider always runs 0% Off to 100% On, so there is nothing
    // to invert. The separate Dial widget's own Bar subtype
    // (js/components/dial.js) handles inversion on its own and is not
    // affected by this switch either.
    function inverseApplies(mode) {
      return mode === 'needle' && !isDimmer;
    }

    // subtype:'bar' and needle:true both belong to the visual mode selector,
    // not Custom fields (barsteps, also read by both modes, is left visible
    // there - unlike subtype/needle it has a value a user may actually want
    // to see/edit directly). Other subtype values (for example 'updown')
    // remain ordinary custom fields.
    var subtypeRowIndex = customRows.findIndex(function (row) {
      return (
        String(row.field || '').toLowerCase() === 'subtype' &&
        String(row.value || '').toLowerCase() === 'bar'
      );
    });
    if (subtypeRowIndex > -1) customRows.splice(subtypeRowIndex, 1);
    var needleRowIndex = customRows.findIndex(function (row) {
      return String(row.field || '').toLowerCase() === 'needle';
    });
    if (needleRowIndex > -1) customRows.splice(needleRowIndex, 1);
    var inverseRowIndex = customRows.findIndex(function (row) {
      return String(row.field || '').toLowerCase() === 'inverse';
    });
    if (inverseRowIndex > -1) customRows.splice(inverseRowIndex, 1);

    // Compact layout is a plain per-device switch for Selector Switches that
    // render as buttons (SelectorStyle 0), stored as the compactSelector
    // custom field. Like needle above it is shown here instead of in Custom
    // fields. An already-saved value stays editable even when the live device
    // is temporarily unavailable.
    // Text size/alignment (Device Config -> Text) - only for blocks that
    // render through js/blocks.js deviceUpdateHandler(): plain Domoticz
    // devices and idx-backed Custom devices. The three fields are protected
    // custom-field names, so they never show up in Custom fields as well.
    var supportsTextStyle = !isSpecial || (isCustom && !!special.idx);
    // Block kinds whose quick-add popup asks for a height (px): the height can
    // be changed afterwards here. Ignored on a grid screen (the grid row span
    // sets the height there).
    var supportsHeight =
      !!special && HEIGHT_EDITABLE_KINDS.indexOf(special.specialType) > -1;
    var supportsCompactSelector =
      (!isSpecial || (isCustom && !!special.idx)) &&
      hasDial &&
      ((!!barLiveDevice &&
        barLiveDevice.SwitchType === 'Selector' &&
        barLiveDevice.SelectorStyle != 1) ||
        options.compactSelector === true);
    if (supportsCompactSelector) {
      var compactRowIndex = customRows.findIndex(function (row) {
        return String(row.field || '').toLowerCase() === 'compactselector';
      });
      if (compactRowIndex > -1) customRows.splice(compactRowIndex, 1);
      var compactIconsRowIndex = customRows.findIndex(function (row) {
        return String(row.field || '').toLowerCase() === 'compacticons';
      });
      if (compactIconsRowIndex > -1) customRows.splice(compactIconsRowIndex, 1);
      customRows = customRows.filter(function (row) {
        return String(row.field || '').toLowerCase() !== 'compactlayout';
      });
    }

    var visualMode =
      options.needle === true
        ? 'needle'
        : options.bar === true
          ? 'bar'
          : options.dial === true
            ? 'dial'
            : '';
    // Icon is no longer part of the Dial/Bar/Slider mutually-exclusive mode -
    // it's now an independent toggle living in .de-config-options-icons
    // below (#195), same as Data/Updated/Title/Background, so every device
    // gets it (previously only Group/HTML/LMS/Separator specials did).
    // A slide button and an LMS block never write last_update (see
    // _buildDevicePayload), so the Updated toggle is not offered for them.
    var writesNoLastUpdate = !!(
      special &&
      (special.specialType === 'slidebutton' || special.specialType === 'lms')
    );
    var configOptions = isTitle
      ? ['icon', 'show_title']
      : writesNoLastUpdate
        ? ['icon', 'show_title']
        : isNoDialSpecial
          ? ['icon', 'last_update', 'show_title']
          : ['icon', 'hide_data', 'last_update', 'show_title'];
    // Reverse swaps which state dims the icon/image. Same block kinds as the
    // Text section: only blocks rendered by js/blocks.js (plain devices and
    // idx-backed Custom devices) have an On/Off state to dim.
    if (supportsTextStyle) configOptions.push('reverseicon');
    html += '<h6 class="de-section-title">' + _esc(t.display_options) + '</h6>';

    // Icon/Data/Updated/Title/Background: independent toggle buttons, never
    // mutually exclusive with each other or with Dial/Bar/Slider below -
    // .de-config-option shares the same selected look
    // (.de-visual-mode-button.active, css/creative.css) without sharing its
    // exclusive-select click handler.
    var OPTION_ICONS = {
      icon: 'fas fa-image',
      hide_data: 'fas fa-align-left',
      last_update: 'fas fa-clock',
      show_title: 'fas fa-heading',
      reverseicon: 'fas fa-adjust',
    };
    var optionsHtml = '';
    configOptions.forEach(function (option) {
      var hiddenForDial = hasDial && option === 'show_title';
      // The Data button is user-facing: active means data is visible.
      // CONFIG.js keeps the backwards-compatible inverse hide_data property.
      // Title visibility is stored separately from the other display options.
      var checked;
      if (option === 'hide_data') {
        checked = options.hide_data !== true;
      } else if (option === 'show_title') {
        checked = isSpecial
          ? special.showTitle !== false
          : deviceTitleVisible[ck] !== false;
      } else {
        checked = options[option] === true;
      }
      optionsHtml +=
        '<button type="button" class="btn btn-outline-secondary de-config-option' +
        (checked ? ' active' : '') +
        (hiddenForDial ? ' de-hide-for-dial' : '') +
        '" data-option="' +
        option +
        '" aria-pressed="' +
        (checked ? 'true' : 'false') +
        '" title="' +
        _esc(t[option + '_help'] || t[option]) +
        '" style="min-width:72px;">' +
        '<i class="' +
        OPTION_ICONS[option] +
        '" aria-hidden="true"></i>' +
        '<span class="d-block small">' +
        _esc(t[option]) +
        '</span></button>';
    });
    html +=
      '<div class="d-flex flex-wrap justify-content-between gap-4 mb-3 de-config-options-row">';
    html +=
      '<div class="d-flex flex-wrap gap-2 de-config-options-icons" role="group" aria-label="' +
      _esc(t.display_options) +
      '">' +
      optionsHtml +
      '</div>';

    if (hasDial) {
      // Dial, Bar and Slider are one mutually-exclusive visual mode.
      // Bootstrap's btn-group provides the shared rounded border without
      // extra theme CSS.
      html +=
        '<div class="btn-group" role="group" aria-label="' +
        _esc(t.display_options) +
        '">';
      [
        {
          mode: 'dial',
          label: t.dial,
          icon: 'fas fa-tachometer-alt',
          enabled: true,
        },
        {
          mode: 'bar',
          label: t.dial_bar,
          icon: 'fas fa-bars',
          enabled: supportsBar,
        },
        {
          mode: 'needle',
          label: t.dial_needle,
          icon: 'fas fa-sliders',
          enabled: supportsNeedle,
        },
      ].forEach(function (item) {
        var active = visualMode === item.mode;
        html +=
          '<button type="button" class="btn btn-outline-secondary de-visual-mode-button' +
          (active ? ' active' : '') +
          '" data-visual-mode="' +
          item.mode +
          '"' +
          (item.enabled ? '' : ' disabled') +
          ' aria-pressed="' +
          (active ? 'true' : 'false') +
          '"' +
          ' title="' +
          _esc(item.label) +
          '" style="min-width:72px;">' +
          '<i class="' +
          item.icon +
          '" aria-hidden="true"></i>' +
          '<span class="d-block small">' +
          _esc(item.label) +
          '</span></button>';
      });
      html += '</div>';
    }
    html += '</div>';
    if (isCarstatusBlock)
      html += _carstatusFontsizeHtml('de-config', carstatusValues);
    if (isHomeconnectBlock)
      html += _homeconnectFontsizeHtml('de-config', homeconnectValues);
    if (isF1Block) html += _f1FontsizeHtml('de-config', f1Values);
    if (isTvgidsBlock) html += _tvgidsFontsizeHtml('de-config', tvgidsValues);
    if (isWeatherinfoBlock)
      html += _weatherinfoFontsizeHtml('de-config', weatherinfoValues);

    // The text options come straight under the display options, before the
    // layout settings of the block (same place in every Device Config).
    if (supportsTextStyle) {
      html += _textStyleHtml(options, t);
    } else if (isTitle || isSlideButtonConfig) {
      // Separator and Slide button: title size and horizontal alignment only.
      html += _textStyleHtml(options, t, true);
    }

    if (hasDial) {
      var currentBarSteps =
        parseInt(options.barsteps, 10) > 0
          ? parseInt(options.barsteps, 10)
          : 10;
      // The Bar dial subtype's segment count and the Icon-mode Blinds
      // Percentage slider's scale tick count are the same barsteps config
      // field, shown for either visual mode on a percentage blinds device.
      html +=
        '<div class="mb-3 de-bar-steps-row' +
        (barStepsApplies(visualMode) ? '' : ' d-none') +
        '">';
      html +=
        '<label class="form-label" for="de-config-barsteps">' +
        _esc(t.dial_barsteps) +
        '</label>';
      html +=
        '<input type="number" min="1" step="1" class="form-control" id="de-config-barsteps" value="' +
        _esc(currentBarSteps) +
        '">';
      html +=
        '<div class="form-text">' + _esc(t.dial_barsteps_help) + '</div></div>';
      // Domoticz already reports when a blind's percentage scale runs the
      // other way round (0% is fully open instead of 100%) via SwitchType
      // containing "Inverted" - the same check js/switches.js's
      // getBlindsBlock() uses. Default the switch to that; an explicitly
      // saved options.inverse (tri-state, see _specialFromReference()
      // above) overrides it once the user has touched this switch, for the
      // rare device that doesn't expose this correctly.
      var autoInverted = !!(
        barLiveDevice &&
        typeof barLiveDevice.SwitchType === 'string' &&
        barLiveDevice.SwitchType.toLowerCase().indexOf('inverted') >= 0
      );
      var inverseChecked =
        typeof options.inverse === 'boolean' ? options.inverse : autoInverted;
      html +=
        '<div class="mb-3 de-inverse-row' +
        (inverseApplies(visualMode) ? '' : ' d-none') +
        '">';
      // de-switch: standard size/color for a standalone Device Config
      // switch (css/creative.css) - any future one-off switch here should
      // use it too, instead of a new per-switch CSS rule.
      html +=
        '<label class="form-check form-switch"><input class="form-check-input de-switch" type="checkbox" id="de-config-inverse"' +
        (inverseChecked ? ' checked' : '') +
        '>' +
        '<span class="form-check-label">' +
        _esc(t.dial_inverse) +
        '</span></label>';
      html +=
        '<div class="form-text">' + _esc(t.dial_inverse_help) + '</div></div>';
    }

    if (supportsCompactSelector) {
      html += '<div class="mb-3 de-compact-selector-row">';
      html +=
        '<label class="form-check form-switch"><input class="form-check-input de-switch" type="checkbox" id="de-config-compact-selector"' +
        (options.compactSelector === true ? ' checked' : '') +
        '>' +
        '<span class="form-check-label">' +
        _esc(t.compact_selector) +
        '</span></label>';
      html +=
        '<div class="form-text">' + _esc(t.compact_selector_help) + '</div>';
      var compactLevels = _selectorLevels(barLiveDevice);
      // The styles are for two to four levels; keep a saved one editable when
      // the live device is not available.
      if (
        (compactLevels.length >= 2 && compactLevels.length <= 4) ||
        (!compactLevels.length && options.compactLayout)
      ) {
        html +=
          '<div class="mt-2 de-compact-layout' +
          (options.compactSelector === true ? '' : ' d-none') +
          '"><label class="form-label small" for="de-config-compact-layout">' +
          _esc(t.compact_layout) +
          '</label><select class="form-select" id="de-config-compact-layout">' +
          COMPACT_LAYOUTS.map(function (layout) {
            return (
              '<option value="' +
              layout +
              '"' +
              (layout === _compactLayout(options.compactLayout)
                ? ' selected'
                : '') +
              '>' +
              _esc(t['compact_layout_' + layout]) +
              '</option>'
            );
          }).join('') +
          '</select></div>';
      }
      if (compactLevels.length) {
        // The shutter pictures take the place of the icons.
        html +=
          '<div class="mt-2 de-compact-icons' +
          (options.compactSelector === true &&
          _compactLayout(options.compactLayout) !== 1
            ? ''
            : ' d-none') +
          '"><div class="form-label small">' +
          _esc(t.compact_icons) +
          '</div>' +
          _compactIconRowsHtml(compactLevels, options.compactIcons, t) +
          '</div>';
      }
      html += '</div>';
    }

    if (supportsHeight) {
      html +=
        '<div class="mb-3"><label class="form-label" for="de-config-height">' +
        _esc(t.config_height) +
        '</label>' +
        '<input type="number" class="form-control" id="de-config-height" min="0" autocomplete="off" value="' +
        _esc(special.height || '') +
        '">' +
        '<div class="form-text">' +
        _esc(t.config_height_help) +
        '</div></div>';
    }

    if (!isTitle) {
      html += '<div class="alert alert-info de-dial-hint d-none" role="note">';
      html += _esc(t.dial_hint) + ' ';
      html +=
        '<a href="' +
        DT_function.docsUrl('blocks/specials/dial.html') +
        '" target="_blank" rel="noopener">' +
        _esc(t.dial_hint_link) +
        '</a>';
      html += '</div>';
    }
    if (isCustom) {
      // A Custom/Multi device's main idx was previously only settable at
      // creation time (idx is a protected/reserved custom field name, see
      // protectedCustomDeviceProperties), leaving no way to correct it
      // afterwards - e.g. after the underlying Domoticz device was recreated
      // with a new idx. The tile then keeps showing the "Getting device N"
      // placeholder forever, since the device data subscription for the old
      // idx never resolves, which also means the icon/title never render
      // (both are only painted once real device data arrives).
      // Only a real Multi Device (with value rows) has a "main" IDX that
      // other rows fall back to; any other custom-keyed block - including a
      // plain device the grid Device Editor stored under a named key - just
      // has the IDX of its own Domoticz device (or variable).
      html +=
        '<div class="mb-3"><label class="form-label" for="de-config-idx">' +
        _esc(multiDeviceValues ? t.multi_device_idx : t.custom_device_idx) +
        '</label>';
      html +=
        '<input type="text" inputmode="numeric" class="form-control" ' +
        'id="de-config-idx" placeholder="123, s3 or v3" value="' +
        _esc(special.idx || '') +
        '">';
      html +=
        '<div class="form-text">' +
        _esc(
          multiDeviceValues ? t.multi_device_idx_help : t.custom_device_idx_help
        ) +
        '</div></div>';
    } else if (isGroupBlock) {
      html +=
        '<div class="mb-3"><label class="form-label" for="de-config-idx">' +
        _esc(t.group_idx) +
        '</label>';
      // A text input, not type="number": it must also show and keep the
      // documented 's12' group/scene form (see _isSceneIdx()).
      html +=
        '<input type="text" inputmode="numeric" class="form-control" ' +
        'id="de-config-idx" placeholder="12, or s12" value="' +
        _esc(special.idx || '') +
        '">';
      html +=
        '<div class="form-text">' + _esc(t.group_idx_help) + '</div></div>';
    } else if (isLmsBlock) {
      // Same Server/Port/.../Player/Refresh section as the quick-add popup
      // (_showLmsPopup), so editing an already-saved LMS block re-tests the
      // connection and re-populates the Player dropdown the same way -
      // rather than exposing the raw player id as a generic custom field.
      html += _lmsFieldsHtml('de-config', {
        server: special.lmsServer,
        port: special.lmsPort,
        username: special.lmsUsername,
        password: special.lmsPassword,
        player: special.lmsPlayer,
        playerLabel: special.lmsPlayerLabel,
        refresh: special.lmsRefresh,
        hideWhenOff: special.lmsHideWhenOff,
        layout: special.lmsLayout,
        visualizer: special.lmsVisualizer,
        visualizerOptions: special.lmsVisualizerOptions,
        titleSize: special.lmsTitleSize,
        titleColor: special.lmsTitleColor,
        artistSize: special.lmsArtistSize,
        artistColor: special.lmsArtistColor,
        stationSize: special.lmsStationSize,
        stationColor: special.lmsStationColor,
      });
    } else if (isGraphBlock) {
      html += _graphFieldsHtml('de-config', graphFields);
    } else if (isCalendarBlock) {
      html += _calendarFieldsHtml('de-config', calendarSources, t);
    } else if (isClusterBlock) {
      // Unlike the quick-add popup, mode is locked here (see the 'locked'
      // arg below) and never changes, so the switch-size field it embeds
      // (see _clusterModeButtonsHtml) never needs the create popup's
      // re-render-on-toggle handling.
      html += _clusterModeButtonsHtml(
        'de-config',
        t,
        clusterMode,
        true,
        clusterSwitchScaleValue,
        clusterFontSizeValue
      );
      html += _clusterFieldsHtml(
        'de-config',
        t,
        clusterDeviceList,
        clusterPendingDevices,
        _clusterUsesSwitchRows(clusterMode) ? clusterUsageList : null,
        clusterMode
      );
    }
    html +=
      '<div class="de-custom-fields-section"><h6 class="de-section-title mt-3">' +
      _esc(t.custom_fields) +
      '</h6>';
    html += '<p class="form-text">' + _esc(t.custom_fields_help) + '</p>';
    var originalFieldNames = {};
    customRows.forEach(function (row) {
      originalFieldNames[String((row && row.field) || '')] = true;
    });
    html += '<div class="de-custom-fields">';
    customRows.forEach(function (row) {
      html += _customFieldRowHtml(row);
    });
    html += '</div>';
    if (multiDeviceValues) {
      html +=
        '<div class="de-multidevice-values mt-3"><label class="form-label">' +
        _esc(t.multi_device_values) +
        '</label>';
      html +=
        '<div class="form-text mb-2">' +
        _esc(t.multi_device_values_help) +
        '</div>';
      html += '<div class="md-value-rows">';
      multiDeviceValues.forEach(function (row) {
        html += _multiDeviceRowHtml(row);
      });
      html += '</div></div>';
    }
    html += '</div>';
    // After the (Title/Icon/Image) custom fields, so those stay at the top.
    if (isF1Block) html += _f1FieldsHtml('de-config', f1Values);
    if (isTvgidsBlock) html += _tvgidsFieldsHtml('de-config', tvgidsValues);
    if (isFullyBlock) html += _fullyFieldsHtml('de-config', fullyValues);
    if (isCarstatusBlock)
      html += _carstatusFieldsHtml('de-config', carstatusValues);
    if (isWeatherinfoBlock)
      html += _weatherinfoFieldsHtml('de-config', weatherinfoValues);
    if (isCarBlock) html += _carFieldsHtml('de-config', carValues);
    if (sourceDef)
      html += _sourceFieldsHtml(sourceDef, 'de-config', sourceValues);
    html +=
      '<div class="de-config-message" role="status"></div></div><div class="modal-footer">';
    html +=
      '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">' +
      '<i class="fas fa-xmark me-1" aria-hidden="true"></i>' +
      _esc(t.cancel) +
      '</button>';
    html +=
      '<button type="button" class="btn btn-primary btn-save" id="de-config-ok">' +
      '<i class="fas fa-check me-1" aria-hidden="true"></i>' +
      _esc(t.ok) +
      '</button>';
    html += '</div></div></div></div>';
    $('body').append(html);

    var $popup = $('#de-config-popup');
    if (isCarstatusBlock) _wireCarstatusIconSize($popup);
    // Whether the user actually interacted with the icon controls this time
    // the popup is open - see the generatedIcon skip-check in the save
    // handler below, which relies on this to tell "the pre-filled Icon
    // field still shows its untouched suggestion" (never persist, so
    // opening/saving any *other* field on a block without an icon does not
    // silently give it one) apart from "the user enabled Icon or typed a
    // value that happens to match the suggestion" (persist - a deliberate
    // choice, even one that matches the suggestion by coincidence).
    var iconFieldTouched = false;
    if (isLmsBlock) _wireLmsFields('de-config', $popup);
    if (isF1Block || isCarBlock) _wireF1Fields('de-config', $popup);
    if (sourceDef) _wireSourceFields($popup);
    if (isTvgidsBlock) _wireTvgidsFields('de-config', $popup);
    if (isWeatherinfoBlock) _wireWeatherinfoFields($popup);
    if (isCalendarBlock)
      _wireCalendarFields('de-config', $popup, calendarSources, t);
    if (isClusterBlock) {
      function clusterEditPendingListHtml() {
        return _clusterPendingListHtml(
          t,
          clusterPendingDevices,
          _clusterUsesSwitchRows(clusterMode) ? clusterUsageList : null
        );
      }
      _wireClusterSort(
        $popup.find('#de-config-cluster-pending'),
        function () {
          return clusterPendingDevices;
        },
        function (list) {
          clusterPendingDevices = list;
        }
      );
      $popup.on('click', '#de-config-cluster-add-btn', function () {
        var $select = $popup.find('#de-config-cluster-select');
        var idx = parseInt($select.val(), 10);
        if (!(idx > 0)) return;
        var selectedOption = $select.find('option:selected');
        var name = selectedOption.attr('data-name') || String(idx);
        clusterPendingDevices.push({ idx: idx, name: name, icon: 'auto' });
        $select.html(
          _clusterDeviceOptionsHtml(t, clusterDeviceList, clusterPendingDevices)
        );
        $popup
          .find('#de-config-cluster-pending')
          .html(clusterEditPendingListHtml());
      });
      $popup.on(
        'click',
        '#de-config-cluster-pending .cl-icon-toggle',
        function () {
          var $panel = $(this).siblings('.cl-icon-panel');
          $popup.find('.cl-icon-panel').not($panel).addClass('d-none');
          $panel.toggleClass('d-none');
        }
      );
      $popup.on(
        'click',
        '#de-config-cluster-pending .cl-icon-choice',
        function () {
          var idx = parseInt($(this).attr('data-idx'), 10);
          var target = clusterPendingDevices.find(function (d) {
            return d.idx === idx;
          });
          if (target) target.icon = String($(this).attr('data-icon') || '');
          $popup
            .find('#de-config-cluster-pending')
            .html(clusterEditPendingListHtml());
        }
      );
      $popup.on('click', function (event) {
        if (!$(event.target).closest('.cl-icon-toggle, .cl-icon-panel').length)
          $popup.find('.cl-icon-panel').addClass('d-none');
      });
      $popup.on(
        'click',
        '#de-config-cluster-pending .cl-remove-btn',
        function () {
          var idx = parseInt($(this).attr('data-idx'), 10);
          clusterPendingDevices = clusterPendingDevices.filter(function (d) {
            return d.idx !== idx;
          });
          $popup
            .find('#de-config-cluster-select')
            .html(
              _clusterDeviceOptionsHtml(
                t,
                clusterDeviceList,
                clusterPendingDevices
              )
            );
          $popup
            .find('#de-config-cluster-pending')
            .html(clusterEditPendingListHtml());
        }
      );
      $popup.on(
        'change',
        '#de-config-cluster-pending .cl-usage-select',
        function () {
          var idx = parseInt($(this).attr('data-idx'), 10);
          var usageIdx = parseInt($(this).val(), 10) || null;
          var target = clusterPendingDevices.find(function (d) {
            return d.idx === idx;
          });
          if (target) target.usageIdx = usageIdx;
        }
      );
      $popup.on(
        'input',
        '#de-config-cluster-pending .cl-name-input',
        function () {
          var idx = parseInt($(this).attr('data-idx'), 10);
          var title = _cutUtf8(String($(this).val() || '').trim(), 100);
          var target = clusterPendingDevices.find(function (d) {
            return d.idx === idx;
          });
          if (target) target.title = title;
        }
      );
      $popup.on('click', '.cl-mode-button', function () {
        // Always disabled here (see _clusterModeButtonsHtml's locked
        // param) - this popup only ever edits an already-saved cluster.
        if ($(this).prop('disabled')) return;
        var mode = String($(this).attr('data-cluster-mode') || '');
        if (mode === clusterMode) return;
        clusterMode = mode;
        $popup.find('.cl-mode-button').each(function () {
          var active = String($(this).attr('data-cluster-mode') || '') === mode;
          $(this)
            .toggleClass('active', active)
            .attr('aria-pressed', active ? 'true' : 'false');
        });
        // Switch and temperature device sets don't overlap - a pick made
        // under the previous mode would no longer make sense, so clear it
        // rather than leave a stale, now-invalid mix.
        clusterPendingDevices = [];
        clusterDeviceList =
          clusterMode === 'temperature'
            ? _clusterTemperatureDeviceList()
            : clusterMode === 'other'
              ? _clusterOtherDeviceList()
              : _clusterAvailableDeviceList();
        $popup
          .find('#de-config-cluster-select')
          .html(
            _clusterDeviceOptionsHtml(
              t,
              clusterDeviceList,
              clusterPendingDevices
            )
          );
        $popup
          .find('#de-config-cluster-pending')
          .html(clusterEditPendingListHtml());
        $popup
          .find('#de-config-cluster-help')
          .text(_clusterHelpTextForMode(t, clusterMode));
      });
    }
    function refreshCustomFieldButtons() {
      var removable = $popup.find(
        '.de-custom-field-row:not(.de-system-field-row)'
      ).length;
      $popup.find('.de-custom-field-remove').each(function () {
        var isSystem = $(this)
          .closest('.de-custom-field-row')
          .hasClass('de-system-field-row');
        $(this).prop('disabled', isSystem || removable <= 0);
      });
    }
    function selectedVisualMode() {
      return String(
        $popup
          .find('.de-visual-mode-button.active')
          .first()
          .attr('data-visual-mode') || ''
      );
    }
    function setVisualMode(mode) {
      $popup.find('.de-visual-mode-button').each(function () {
        var active = String($(this).attr('data-visual-mode')) === mode;
        $(this)
          .toggleClass('active', active)
          .attr('aria-pressed', active ? 'true' : 'false');
      });
    }
    function refreshIconFieldVisibility() {
      var enabled = $popup
        .find('.de-config-option[data-option="icon"]')
        .hasClass('active');
      $popup.find('.de-icon-field-row').toggle(enabled);
    }
    function ensureIconFieldRow() {
      if ($popup.find('.de-icon-field-row').length) return;
      var rowHtml = _customFieldRowHtml({
        field: 'icon',
        setting: effectiveIcon,
        value: effectiveIcon,
        generated: true,
      });
      var $titleRow = $popup.find('.de-custom-field-row').first();
      if ($titleRow.length) $titleRow.after(rowHtml);
      else $popup.find('.de-custom-fields').prepend(rowHtml);
    }
    function closeCustomImagePickers() {
      $popup.find('.dt-custom-image-picker').removeClass('show');
      $popup
        .find('.de-icon-field-row')
        .removeClass('dt-custom-image-picker-open');
    }
    function openCustomImagePicker($row) {
      if ($row.find('.de-icon-source').val() !== 'image') {
        closeCustomImagePickers();
        return;
      }
      var $picker = $row.find('.dt-custom-image-picker');
      var selectedPath = String(
        $row.find('.de-custom-field-setting').val() || ''
      );
      closeCustomImagePickers();
      $row.addClass('dt-custom-image-picker-open');
      $picker.addClass('show');
      $picker.find('.dt-custom-image-status').show().text(t.loading_images);
      $picker.find('.dt-custom-image-grid').empty();
      _loadCustomImages()
        .done(function (images) {
          _renderCustomImageGrid(
            $picker,
            images,
            selectedPath,
            t.no_custom_images
          );
        })
        .fail(function () {
          $picker.find('.dt-custom-image-grid').empty();
          $picker
            .find('.dt-custom-image-status')
            .show()
            .text(t.custom_images_error);
        });
    }
    function refreshDialHint() {
      var enabled = hasDial && selectedVisualMode() === 'dial';
      $popup.find('.de-dial-hint').toggleClass('d-none', !enabled);
    }
    function refreshBarStepsField() {
      $popup
        .find('.de-bar-steps-row')
        .toggleClass('d-none', !barStepsApplies(selectedVisualMode()));
    }
    function refreshInverseField() {
      $popup
        .find('.de-inverse-row')
        .toggleClass('d-none', !inverseApplies(selectedVisualMode()));
    }
    function refreshDialOptions() {
      var mode = hasDial ? selectedVisualMode() : '';
      var dialLike = mode === 'dial' || mode === 'bar';
      $popup.find('.de-hide-for-dial').toggleClass('d-none', dialLike);
      refreshIconFieldVisibility();
      refreshDialHint();
      refreshBarStepsField();
      refreshInverseField();
    }
    $popup.on('click', '.de-custom-field-add', function () {
      $(this).closest('.de-custom-field-row').after(_customFieldRowHtml());
      refreshCustomFieldButtons();
      refreshIconFieldVisibility();
    });
    $popup.on('click', '.de-custom-field-remove', function () {
      if ($(this).prop('disabled')) return;
      var $row = $(this).closest('.de-custom-field-row');
      var removesIcon = $row.hasClass('de-icon-field-row');
      $row.remove();
      if (removesIcon) {
        $popup
          .find('.de-config-option[data-option="icon"]')
          .removeClass('active')
          .attr('aria-pressed', 'false');
      }
      refreshCustomFieldButtons();
      refreshIconFieldVisibility();
    });
    $popup.on('click', '.de-config-option', function () {
      if ($(this).prop('disabled')) return;
      var active = !$(this).hasClass('active');
      $(this)
        .toggleClass('active', active)
        .attr('aria-pressed', active ? 'true' : 'false');
      if (String($(this).attr('data-option')) === 'icon') {
        iconFieldTouched = true;
        if (active) ensureIconFieldRow();
        refreshCustomFieldButtons();
        refreshIconFieldVisibility();
      }
    });
    $popup.on('change', '.de-icon-source', function () {
      iconFieldTouched = true;
      var $row = $(this).closest('.de-icon-field-row');
      var useImage = $(this).val() === 'image';
      var $setting = $row.find('.de-custom-field-setting');
      $setting
        .val(useImage ? '' : effectiveIcon)
        .attr('placeholder', useImage ? 'custom/icon.png' : t.setting);
      $row
        .attr('data-generated-icon', useImage ? 'false' : 'true')
        .attr('data-initial-setting', useImage ? '' : effectiveIcon);
      closeCustomImagePickers();
    });
    $popup.on(
      'input change',
      '.de-icon-field-row .de-custom-field-setting',
      function () {
        iconFieldTouched = true;
      }
    );
    $popup.on(
      'click focus',
      '.de-icon-field-row .de-custom-field-setting',
      function () {
        openCustomImagePicker($(this).closest('.de-icon-field-row'));
      }
    );
    $popup.on('click', '.dt-custom-image-option', function () {
      iconFieldTouched = true;
      var $row = $(this).closest('.de-icon-field-row');
      $row
        .find('.de-custom-field-setting')
        .val(String($(this).attr('data-image-path') || ''));
      closeCustomImagePickers();
    });
    $popup.on('click', function (event) {
      if (
        $(event.target).closest(
          '.dt-custom-image-picker, .de-custom-field-setting'
        ).length
      )
        return;
      closeCustomImagePickers();
    });
    $popup.on(
      'change',
      '#de-config-compact-selector, #de-config-compact-layout',
      function () {
        var on = $('#de-config-compact-selector').prop('checked');
        $popup.find('.de-compact-layout').toggleClass('d-none', !on);
        $popup
          .find('.de-compact-icons')
          .toggleClass(
            'd-none',
            !on || $('#de-config-compact-layout').val() === '1'
          );
      }
    );
    // Layout 1 shows the shutter in the buttons, so its icon is off by default;
    // the other layouts have it on. The Icon option can still be changed after.
    var hadCompactPictures = _compactLayout(options.compactLayout) === 1;
    $popup.on('change', '#de-config-compact-layout', function () {
      var pictures = $(this).val() === '1';
      if (pictures === hadCompactPictures) return;
      hadCompactPictures = pictures;
      var $icon = $popup.find('.de-config-option[data-option="icon"]');
      if ($icon.hasClass('active') === pictures) $icon.trigger('click');
    });
    $popup.on('click', '.de-compact-icon-toggle', function () {
      var $panel = $(this)
        .closest('.de-compact-icon-row')
        .find('.de-compact-icon-panel');
      $popup.find('.de-compact-icon-panel').not($panel).addClass('d-none');
      $panel.toggleClass('d-none');
    });
    $popup.on('click', function (event) {
      if (
        !$(event.target).closest(
          '.de-compact-icon-toggle, .de-compact-icon-panel'
        ).length
      )
        $popup.find('.de-compact-icon-panel').addClass('d-none');
    });
    $popup.on('click', '.de-compact-icon-choice', function () {
      var $row = $(this).closest('.de-compact-icon-row');
      var icon = String($(this).attr('data-icon') || '');
      $row.find('.de-compact-icon-value').val(icon);
      $row.find('.de-compact-icon-choice').removeClass('active');
      $(this).addClass('active');
      _refreshCompactIconRow($row, t);
      // A custom class still needs typing; every other choice is final.
      if (icon === '__custom__')
        $row.find('.de-compact-icon-custom').trigger('focus');
      else $row.find('.de-compact-icon-panel').addClass('d-none');
    });
    $popup.on('input', '.de-compact-icon-custom', function () {
      _refreshCompactIconRow($(this).closest('.de-compact-icon-row'), t);
    });
    $popup.on('click', '.de-visual-mode-button', function () {
      if ($(this).prop('disabled')) return;
      var mode = String($(this).attr('data-visual-mode') || '');
      // Clicking the selected mode again restores the historic all-off state.
      setVisualMode(selectedVisualMode() === mode ? '' : mode);
      refreshCustomFieldButtons();
      refreshDialOptions();
    });
    function refreshMdValueButtons() {
      var $rows = $popup.find('.md-value-row');
      $rows.find('.md-value-add').addClass('d-none');
      $rows.last().find('.md-value-add').removeClass('d-none');
      $rows.find('.md-value-remove').prop('disabled', $rows.length <= 1);
    }
    $popup.on('click', '.md-value-add', function () {
      $(this).closest('.md-value-row').after(_multiDeviceRowHtml());
      refreshMdValueButtons();
      $popup
        .find('.md-value-row')
        .last()
        .find('.md-value-value')
        .trigger('focus');
    });
    $popup.on('click', '.md-value-remove', function () {
      if ($(this).prop('disabled')) return;
      $(this).closest('.md-value-row').remove();
      refreshMdValueButtons();
    });
    refreshCustomFieldButtons();
    refreshDialOptions();
    if (multiDeviceValues) refreshMdValueButtons();

    $('#de-config-ok').on('click', function () {
      var updated = {};
      var pendingCustomFields = [];
      var pendingVisualMode = hasDial ? selectedVisualMode() : '';
      // 'values' is rendered as the dedicated row builder below, not as a
      // generic custom field, so a hand-typed 'values' field name in the
      // generic list must still be rejected as a duplicate.
      var customKeys = multiDeviceValues ? { values: true } : {};
      if (isGraphBlock || isClusterBlock) {
        customKeys.devices = true;
      }
      if (isClusterBlock) {
        customKeys.usage = true;
        customKeys.mode = true;
        customKeys.titles = true;
        customKeys.icons = true;
        customKeys.switchscale = true;
        customKeys.fontsize = true;
      }
      if (isF1Block) {
        Object.keys(F1_FIELDS).forEach(function (key) {
          customKeys[key] = true;
        });
      }
      if (isTvgidsBlock) {
        Object.keys(TVGIDS_FIELDS).forEach(function (key) {
          customKeys[key] = true;
        });
      }
      if (isFullyBlock) {
        Object.keys(FULLY_FIELDS).forEach(function (key) {
          customKeys[key] = true;
        });
      }
      if (isCarstatusBlock) {
        Object.keys(CARSTATUS_FIELDS).forEach(function (key) {
          customKeys[key] = true;
        });
      }
      if (isHomeconnectBlock) {
        Object.keys(HOMECONNECT_FIELDS).forEach(function (key) {
          customKeys[key] = true;
        });
      }
      if (isWeatherinfoBlock) {
        Object.keys(WEATHERINFO_FIELDS).forEach(function (key) {
          customKeys[key] = true;
        });
      }
      if (isCarBlock) {
        Object.keys(CAR_FIELDS).forEach(function (key) {
          customKeys[key] = true;
        });
      }
      if (sourceDef) {
        Object.keys(sourceDef.fields).forEach(function (key) {
          customKeys[key] = true;
        });
      }
      if (isGraphBlock) {
        customKeys.graph = true;
        customKeys.legend = true;
        customKeys.groupby = true;
      }
      if (isCalendarBlock) {
        customKeys.icalurl = true;
      }
      var pendingTitle = isSpecial
        ? String(special.title || '')
        : String(deviceTitles[ck] || '');
      var pendingIconValue = null;
      var hasIconField = false;
      var valid = true;
      var pendingIdx = isCustom || isGroupBlock ? special.idx : null;
      if (isCustom) {
        var rawIdx = String($('#de-config-idx').val() || '').trim();
        if (_isCustomVariableIdx(rawIdx)) {
          pendingIdx = _normalizeCustomVariableIdx(rawIdx);
        } else if (_isCustomSubdeviceIdx(rawIdx)) {
          pendingIdx = rawIdx;
        } else if (_isSceneIdx(rawIdx)) {
          pendingIdx = _normalizeSceneIdx(rawIdx);
        } else {
          var parsedIdx = parseInt(rawIdx, 10);
          if (!(parsedIdx > 0 && String(parsedIdx) === rawIdx)) {
            valid = false;
            $popup
              .find('.de-config-message')
              .addClass('text-danger')
              .text(t.invalid_idx);
            $('#de-config-idx').trigger('focus');
          } else {
            pendingIdx = parsedIdx;
          }
        }
      } else if (isGroupBlock) {
        // Unlike Custom/Multi Device, a Group's idx is optional - it can
        // group plain device ids via its 'devices' custom field instead.
        var rawGroupIdx = String($('#de-config-idx').val() || '').trim();
        if (!rawGroupIdx) {
          pendingIdx = null;
        } else if (_isSceneIdx(rawGroupIdx)) {
          pendingIdx = _normalizeSceneIdx(rawGroupIdx);
        } else {
          var parsedGroupIdx = parseInt(rawGroupIdx, 10);
          if (!(parsedGroupIdx > 0 && String(parsedGroupIdx) === rawGroupIdx)) {
            valid = false;
            $popup
              .find('.de-config-message')
              .addClass('text-danger')
              .text(t.invalid_idx);
            $('#de-config-idx').trigger('focus');
          } else {
            pendingIdx = parsedGroupIdx;
          }
        }
      }
      var pendingLms = null;
      if (isLmsBlock) {
        pendingLms = _readLmsFields('de-config', $popup);
        if (!pendingLms.server) {
          valid = false;
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(t.invalid_lms_server);
          $('#de-config-lms-server').trigger('focus');
        } else if (!(pendingLms.port > 0 && pendingLms.port <= 65535)) {
          valid = false;
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(t.invalid_lms_port);
          $('#de-config-lms-port').trigger('focus');
        } else if (!pendingLms.player) {
          valid = false;
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(t.invalid_lms_player);
          $('#de-config-lms-player').trigger('focus');
        }
      }
      var pendingF1 = null;
      if (isF1Block) {
        pendingF1 = _readF1Fields('de-config');
        if (!pendingF1.validUrls) {
          valid = false;
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(t.invalid_f1_block_url);
          $('#de-config-f1-urlen').trigger('focus');
        }
      }
      var pendingTvgids = null;
      if (isTvgidsBlock) {
        pendingTvgids = _readTvgidsFields('de-config');
        if (!pendingTvgids.channels) {
          valid = false;
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(t.invalid_tvgids_block_channels);
        }
      }
      var pendingFully = null;
      if (isFullyBlock) {
        pendingFully = _readFullyFields('de-config');
        if (!pendingFully.host) {
          valid = false;
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(t.invalid_fully_block_host);
          $('#de-config-fully-host').trigger('focus');
        }
      }
      var pendingCarstatus = null;
      if (isCarstatusBlock) {
        pendingCarstatus = _readCarstatusFields('de-config');
        if (!_carstatusHasDevice(pendingCarstatus)) {
          valid = false;
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(t.invalid_carstatus_block_devices);
          $('#de-config-carstatus-battery').trigger('focus');
        }
      }
      var pendingHomeconnect = isHomeconnectBlock
        ? _readHomeconnectFields('de-config')
        : null;
      var pendingWeatherinfo = null;
      if (isWeatherinfoBlock) {
        pendingWeatherinfo = _readWeatherinfoFields('de-config');
        var weatherinfoError = _weatherinfoLocationError(pendingWeatherinfo, t);
        if (weatherinfoError) {
          valid = false;
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(weatherinfoError);
        }
      }
      var pendingCar = isCarBlock ? _readCarFields('de-config') : null;
      var pendingSource = sourceDef
        ? _readSourceFields(sourceDef, 'de-config')
        : null;
      var pendingGraph = null;
      if (isGraphBlock) {
        pendingGraph = _readGraphFields('de-config');
        if (!pendingGraph.validDevices) {
          valid = false;
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(t.invalid_graph_devices);
          $('#de-config-graph-devices').trigger('focus');
        } else if (!pendingGraph.validTypes) {
          valid = false;
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(t.invalid_graph_types);
          $('#de-config-graph-types').trigger('focus');
        } else if (!pendingGraph.validLegendNames) {
          valid = false;
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(t.invalid_graph_legend_names);
          $('#de-config-graph-legend-names').trigger('focus');
        }
      }
      if (isClusterBlock && !clusterPendingDevices.length) {
        valid = false;
        $popup
          .find('.de-config-message')
          .addClass('text-danger')
          .text(t.invalid_cluster_devices);
      }
      var pendingCalendar = null;
      if (isCalendarBlock) {
        pendingCalendar = _readCalendarFields(
          'de-config',
          $popup,
          calendarSources,
          t
        );
        if (!pendingCalendar.valid) {
          valid = false;
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(_calendarFieldsErrorText(t, pendingCalendar.reason));
        }
      }
      // [data-option]: excludes button.js's injected Background toggle,
      // which reuses .de-config-option purely for its click-to-toggle
      // .active styling/behavior and reads its own state independently via
      // its own custom-fields (no_background) save handler.
      $('#de-config-popup .de-config-option[data-option]').each(function () {
        var option = String($(this).attr('data-option'));
        var checked = $(this).hasClass('active');
        updated[option] = option === 'hide_data' ? !checked : checked;
      });
      // An inherited Last update (see _lastUpdateOptions()) stays inherited
      // unless its toggle was actually changed in this popup.
      if (
        options.last_update_inherited === true &&
        typeof updated.last_update === 'boolean'
      ) {
        updated.last_update_inherited =
          updated.last_update === options.last_update;
      }
      if (supportsTextStyle) {
        updated.fontsizeTitle = _parseTextFontSize(
          $('#de-config-fontsize-title').val(),
          String(options.fontsizeTitle) ===
            String(parseInt($('#de-config-fontsize-title').val(), 10))
        );
        updated.fontsizeValue = _parseTextFontSize(
          $('#de-config-fontsize-value').val(),
          String(options.fontsizeValue) ===
            String(parseInt($('#de-config-fontsize-value').val(), 10))
        );
        updated.textalign = _parseTextAlign(
          $popup.find('input[name="de-config-textalign"]:checked').val()
        );
        updated.textvalign = _parseTextVAlign(
          $popup.find('input[name="de-config-textvalign"]:checked').val()
        );
      }
      if (supportsCompactSelector) {
        updated.compactSelector = $('#de-config-compact-selector').prop(
          'checked'
        );
        if ($('#de-config-compact-layout').length)
          updated.compactLayout = _compactLayout(
            $('#de-config-compact-layout').val()
          );
        if ($popup.find('.de-compact-icon-row').length) {
          var pendingCompactIcons = {};
          $popup.find('.de-compact-icon-row').each(function () {
            var icon = _compactIconValue($(this));
            if (icon) pendingCompactIcons[$(this).attr('data-level')] = icon;
          });
          updated.compactIcons = pendingCompactIcons;
        }
      }
      if (isTitle || isSlideButtonConfig) {
        updated.fontsizeTitle = _parseTextFontSize(
          $('#de-config-fontsize-title').val(),
          String(options.fontsizeTitle) ===
            String(parseInt($('#de-config-fontsize-title').val(), 10))
        );
        updated.textalign = _parseTextAlign(
          $popup.find('input[name="de-config-textalign"]:checked').val()
        );
      }
      if (hasDial) {
        updated.dial = pendingVisualMode === 'dial';
        updated.bar = pendingVisualMode === 'bar';
        updated.needle = pendingVisualMode === 'needle';
        var rawBarSteps = String($('#de-config-barsteps').val() || '').trim();
        var parsedBarSteps = parseInt(rawBarSteps, 10);
        if (barStepsApplies(pendingVisualMode)) {
          if (!(parsedBarSteps > 0 && String(parsedBarSteps) === rawBarSteps)) {
            valid = false;
            $popup
              .find('.de-config-message')
              .addClass('text-danger')
              .text(t.invalid_barsteps);
            $('#de-config-barsteps').trigger('focus');
          } else {
            updated.barsteps = parsedBarSteps;
          }
        } else {
          // Field hidden in this mode: don't block saving on it - keep
          // whatever value was already stored (falling back to the input's
          // own value, then the default) for if the user switches back to a
          // mode where it applies later without reopening this popup.
          updated.barsteps =
            parsedBarSteps > 0 ? parsedBarSteps : options.barsteps || 10;
        }
        // Same preserve-when-hidden reasoning as barsteps above; unlike
        // barsteps this is a plain tri-state (see _specialFromReference()),
        // so "hidden" simply keeps whatever was already stored, including
        // still-undefined (auto-detect from the device's own SwitchType).
        // An untouched switch leaves the tri-state alone, so the automatic
        // detection from the device's SwitchType keeps working.
        var inverseNow = $('#de-config-inverse').prop('checked');
        updated.inverse =
          inverseApplies(pendingVisualMode) && inverseNow !== inverseChecked
            ? inverseNow
            : options.inverse;
        // Dial and Bar default to showing the update time, other displays
        // follow the global setting. Changing between the two groups changes
        // what "inherited" means, so keep the state the toggle shows.
        var wasDialLike = options.dial === true || options.bar === true;
        var isDialLike =
          pendingVisualMode === 'dial' || pendingVisualMode === 'bar';
        if (
          wasDialLike !== isDialLike &&
          options.last_update_inherited === true &&
          typeof updated.last_update === 'boolean'
        ) {
          updated.last_update_inherited = false;
        }
      }

      $popup.find('.de-custom-field-row').each(function () {
        if (!valid) return;
        var rawField = (
          $(this).find('.de-custom-field-name').val() || ''
        ).trim();
        var rawSetting = (
          $(this).find('.de-custom-field-setting').val() || ''
        ).trim();
        if (!rawField && !rawSetting) return;
        // A stored property keeps its spelling (Naam stays Naam) as long as
        // the server accepts it; only new or invalid names are normalised.
        var field =
          originalFieldNames[rawField] &&
          /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(rawField)
            ? rawField
            : _normaliseCustomFieldName(rawField);
        var lowerField = field.toLowerCase();
        if (!field || !/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(field)) {
          valid = false;
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(t.invalid_field);
          $(this).find('.de-custom-field-name').trigger('focus');
          return;
        }
        if (customKeys[lowerField]) {
          valid = false;
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(t.duplicate_field);
          $(this).find('.de-custom-field-name').trigger('focus');
          return;
        }
        customKeys[lowerField] = true;

        if (
          lowerField === 'subtype' &&
          pendingVisualMode === 'bar' &&
          String(rawSetting).toLowerCase() === 'bar'
        ) {
          // Bar owns its legacy subtype marker; do not duplicate it as a
          // user-editable custom row. The save payload adds it canonically.
          return;
        }
        if (lowerField === 'title') {
          pendingTitle = rawSetting;
          return;
        }
        if (lowerField === 'icon' || lowerField === 'image') {
          // An existing icon row is hidden/inactive while Icon is off. A newly
          // entered visible icon/image row gets an explicit validation message instead.
          if (updated.icon !== true) {
            if ($(this).hasClass('de-icon-field-row')) return;
            valid = false;
            $popup
              .find('.de-config-message')
              .addClass('text-danger')
              .text(t.icon_requires_checkbox);
            $(this).find('.de-custom-field-name').trigger('focus');
            return;
          }
          if (!rawSetting) {
            valid = false;
            $popup
              .find('.de-config-message')
              .addClass('text-danger')
              .text(t.invalid_field);
            $(this).find('.de-custom-field-setting').trigger('focus');
            return;
          }
          if (lowerField === 'image') {
            pendingCustomFields.push({
              field: 'image',
              setting: rawSetting,
              value: rawSetting,
            });
            return;
          }
          var generatedIcon = $(this).attr('data-generated-icon') === 'true';
          var initialIcon = String($(this).attr('data-initial-setting') || '');
          // Only skip an unchanged, still-generated suggestion when the user
          // never actually interacted with the icon controls this time the
          // popup was open (iconFieldTouched) - otherwise deliberately
          // enabling Icon or typing a value that happens to match the
          // suggested default (e.g. Cluster's 'fas fa-list-check') silently
          // saved nothing at all, even though picking Image instead always
          // worked.
          if (
            generatedIcon &&
            rawSetting === initialIcon &&
            !options.iconValue &&
            !iconFieldTouched
          )
            return;
          hasIconField = true;
          pendingIconValue = rawSetting;
          return;
        }
        var fieldProtected = _isProtectedCustomProperty(
          lowerField,
          isLmsBlock ? 'lms' : ''
        );
        if (!rawSetting || fieldProtected) {
          valid = false;
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(fieldProtected ? t.duplicate_field : t.invalid_field);
          $(this).find('.de-custom-field-name').trigger('focus');
          return;
        }
        var parsedSetting = _parseCustomSetting(rawSetting);
        if (!parsedSetting.valid) {
          valid = false;
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(t.invalid_setting);
          $(this).find('.de-custom-field-setting').trigger('focus');
          return;
        }
        // The target screen of a slide button: a whole number from 1.
        if (
          special &&
          special.specialType === 'slidebutton' &&
          lowerField === 'slide' &&
          !(
            typeof parsedSetting.value === 'number' &&
            parsedSetting.value >= 1 &&
            Math.floor(parsedSetting.value) === parsedSetting.value
          )
        ) {
          valid = false;
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(t.invalid_setting);
          $(this).find('.de-custom-field-setting').trigger('focus');
          return;
        }
        pendingCustomFields.push({
          field: field,
          setting: rawSetting,
          value: parsedSetting.value,
        });
      });
      if (!valid) return;

      var pendingValues = null;
      if (multiDeviceValues) {
        pendingValues = [];
        $popup.find('.md-value-row').each(function () {
          if (!valid) return;
          var rawRowIdx = String(
            $(this).find('.md-value-idx').val() || ''
          ).trim();
          var rawValue = String(
            $(this).find('.md-value-value').val() || ''
          ).trim();
          if (!rawRowIdx && !rawValue) return; // silently skip a fully empty row
          if (!rawValue) {
            valid = false;
            $popup
              .find('.de-config-message')
              .addClass('text-danger')
              .text(t.invalid_value_row);
            $(this).find('.md-value-value').trigger('focus');
            return;
          }
          var originalRow = {};
          try {
            originalRow = JSON.parse($(this).attr('data-md-original') || '{}');
          } catch (ignore) {
            originalRow = {};
          }
          if (!originalRow || typeof originalRow !== 'object') originalRow = {};
          var rowEntry = $.extend({}, originalRow);
          // An untouched value keeps its type (0, false, a number).
          rowEntry.value =
            typeof originalRow.value !== 'undefined' &&
            String(originalRow.value) === rawValue
              ? originalRow.value
              : rawValue;
          delete rowEntry.idx;
          if (rawRowIdx) {
            // The forms the Custom device accepts: 12, v3, s3 and 12_1.
            if (
              !/^(?:v\d+|s[1-9]\d*|[1-9]\d*_[1-9]\d*|[1-9]\d*)$/.test(rawRowIdx)
            ) {
              valid = false;
              $popup
                .find('.de-config-message')
                .addClass('text-danger')
                .text(t.invalid_idx);
              $(this).find('.md-value-idx').trigger('focus');
              return;
            }
            rowEntry.idx = /^\d+$/.test(rawRowIdx)
              ? parseInt(rawRowIdx, 10)
              : rawRowIdx;
          }
          pendingValues.push(rowEntry);
        });
        if (!valid) return;
        if (!pendingValues.length) {
          $popup
            .find('.de-config-message')
            .addClass('text-danger')
            .text(t.invalid_value_row);
          return;
        }
      }

      // Title visibility isn't part of `options` (see the checkbox render
      // above), so pull it out before the rest of `updated` gets merged in.
      var pendingShowTitle = updated.show_title !== false;
      delete updated.show_title;

      var storedRows = [
        {
          field: 'title',
          setting: pendingTitle,
          value: pendingTitle,
          system: true,
        },
      ];
      if (hasIconField) {
        storedRows.push({
          field: 'icon',
          setting: pendingIconValue,
          value: pendingIconValue,
        });
      }
      storedRows = storedRows.concat(pendingCustomFields);
      if (pendingF1) storedRows = storedRows.concat(_f1CustomRows(pendingF1));
      if (pendingTvgids)
        storedRows = storedRows.concat(_tvgidsCustomRows(pendingTvgids));
      if (pendingFully)
        storedRows = storedRows.concat(_fullyCustomRows(pendingFully));
      if (pendingCarstatus)
        storedRows = storedRows.concat(_carstatusCustomRows(pendingCarstatus));
      if (pendingHomeconnect)
        storedRows = storedRows.concat(
          _homeconnectCustomRows(pendingHomeconnect)
        );
      if (pendingWeatherinfo)
        storedRows = storedRows.concat(
          _weatherinfoCustomRows(pendingWeatherinfo)
        );
      if (pendingCar)
        storedRows = storedRows.concat(_carCustomRows(pendingCar));
      if (pendingSource)
        storedRows = storedRows.concat(
          _sourceCustomRows(sourceDef, pendingSource)
        );
      if (pendingGraph) {
        storedRows.push({
          field: 'devices',
          setting: JSON.stringify(pendingGraph.devices),
          value: pendingGraph.devices,
        });
        var keepOriginal = function (field, key, pendingValue, initialValue) {
          if (
            typeof graphOriginal[key] === 'undefined' ||
            pendingValue !== initialValue
          )
            return false;
          storedRows.push({
            field: field,
            setting: _settingToText(graphOriginal[key]),
            value: graphOriginal[key],
          });
          return true;
        };
        if (pendingGraph.graphType === 'mixed') {
          storedRows.push({
            field: 'graph',
            setting: JSON.stringify(pendingGraph.graphTypes),
            value: pendingGraph.graphTypes,
          });
        } else if (
          !keepOriginal(
            'graph',
            'graph',
            pendingGraph.graphType,
            graphInitial.graphType
          ) &&
          pendingGraph.graphType === 'bar'
        ) {
          storedRows.push({ field: 'graph', setting: 'bar', value: 'bar' });
        }
        if (pendingGraph.legend) {
          if (Object.keys(pendingGraph.legendNames).length) {
            storedRows.push({
              field: 'legend',
              setting: JSON.stringify(pendingGraph.legendNames),
              value: pendingGraph.legendNames,
            });
          } else {
            storedRows.push({ field: 'legend', setting: 'true', value: true });
          }
        } else {
          // a legend value the popup cannot represent (e.g. an array) is
          // written back unless the user changed it
          keepOriginal(
            'legend',
            'legend',
            pendingGraph.legend,
            graphInitial.legend
          );
        }
        if (
          keepOriginal(
            'groupBy',
            'groupby',
            pendingGraph.groupBy,
            graphInitial.groupBy
          )
        ) {
          // unchanged: the original groupBy is written above
        } else if (pendingGraph.groupBy) {
          storedRows.push({
            field: 'groupBy',
            setting: pendingGraph.groupBy,
            value: pendingGraph.groupBy,
          });
        }
      }
      if (pendingCalendar) {
        storedRows.push({
          field: 'icalurl',
          setting:
            typeof pendingCalendar.icalurl === 'string'
              ? pendingCalendar.icalurl
              : JSON.stringify(pendingCalendar.icalurl),
          value: pendingCalendar.icalurl,
        });
      }
      if (isClusterBlock) {
        var clusterDeviceIdxOut = clusterPendingDevices.map(function (d) {
          return d.idx;
        });
        storedRows.push({
          field: 'devices',
          setting: JSON.stringify(clusterDeviceIdxOut),
          value: clusterDeviceIdxOut,
        });
        var clusterTitlesOut = {};
        clusterPendingDevices.forEach(function (d) {
          if (d.title) clusterTitlesOut[d.idx] = d.title;
        });
        if (Object.keys(clusterTitlesOut).length) {
          storedRows.push({
            field: 'titles',
            setting: JSON.stringify(clusterTitlesOut),
            value: clusterTitlesOut,
          });
        }
        var clusterIconsOut = {};
        clusterPendingDevices.forEach(function (d) {
          if (d.icon) clusterIconsOut[d.idx] = d.icon;
        });
        if (Object.keys(clusterIconsOut).length) {
          storedRows.push({
            field: 'icons',
            setting: JSON.stringify(clusterIconsOut),
            value: clusterIconsOut,
          });
        }
        var editFontSize = _readClusterFontSize(
          $('#de-config-font-size').val()
        );
        if (editFontSize !== null) {
          storedRows.push({
            field: 'fontSize',
            setting: String(editFontSize),
            value: editFontSize,
          });
        }
        if (_clusterUsesSwitchRows(clusterMode)) {
          var editSwitchScale = _readClusterSwitchScale(
            $('#de-config-switch-scale').val()
          );
          if (editSwitchScale !== null) {
            storedRows.push({
              field: 'switchScale',
              setting: String(editSwitchScale),
              value: editSwitchScale,
            });
          }
        }
        if (clusterMode === 'temperature') {
          storedRows.push({
            field: 'mode',
            setting: 'temperature',
            value: 'temperature',
          });
        } else if (clusterMode === 'other') {
          storedRows.push({ field: 'mode', setting: 'other', value: 'other' });
        } else {
          var clusterUsageOut = {};
          clusterPendingDevices.forEach(function (d) {
            if (d.usageIdx) clusterUsageOut[d.idx] = d.usageIdx;
          });
          if (Object.keys(clusterUsageOut).length) {
            storedRows.push({
              field: 'usage',
              setting: JSON.stringify(clusterUsageOut),
              value: clusterUsageOut,
            });
          }
        }
      }
      if (pendingValues) {
        storedRows.push({
          field: 'values',
          setting: JSON.stringify(pendingValues),
          value: pendingValues,
        });
      }

      // Layout Editor route: the change is only kept when the server accepts
      // it, so remember what to put back.
      var rollbackConfig = null;
      if (persistOnly) {
        rollbackConfig = isSpecial
          ? { special: $.extend(true, {}, special) }
          : {
              title: deviceTitles[ck],
              customFields: $.extend(true, [], deviceCustomFields[ck] || []),
              titleVisible: deviceTitleVisible[ck],
              options: $.extend(true, {}, deviceOptions[ck] || {}),
              hadOptions: Object.prototype.hasOwnProperty.call(
                deviceOptions,
                ck
              ),
            };
      }
      if (isSpecial) {
        special.title = pendingTitle;
        special.customFields = storedRows;
        special.showTitle = pendingShowTitle;
        if (isCustom || isGroupBlock) special.idx = pendingIdx;
        if (isGraphBlock && pendingGraph) {
          special.height = pendingGraph.height;
        }
        if (supportsHeight) {
          special.height = _parseHeight($('#de-config-height').val());
        }
        if (isLmsBlock && pendingLms) {
          special.lmsServer = pendingLms.server;
          special.lmsPort = pendingLms.port;
          special.lmsUsername = pendingLms.username;
          special.lmsPassword = pendingLms.password;
          special.lmsPlayer = pendingLms.player;
          special.lmsPlayerLabel = pendingLms.playerLabel;
          special.lmsRefresh = pendingLms.refresh;
          special.lmsHideWhenOff = pendingLms.hideWhenOff;
          special.lmsLayout = pendingLms.layout;
          special.lmsVisualizer = pendingLms.visualizer;
          special.lmsVisualizerOptions = pendingLms.visualizerOptions;
          special.lmsTitleSize = pendingLms.titleSize;
          special.lmsTitleColor = pendingLms.titleColor;
          special.lmsArtistSize = pendingLms.artistSize;
          special.lmsArtistColor = pendingLms.artistColor;
          special.lmsStationSize = pendingLms.stationSize;
          special.lmsStationColor = pendingLms.stationColor;
        }
        if (special.specialType === 'slidebutton') {
          storedRows.forEach(function (row) {
            if (_normaliseCustomFieldName(row.field) === 'slide') {
              var parsedSlide = parseInt(row.value, 10);
              if (parsedSlide > 0) special.slideTarget = parsedSlide;
            }
          });
        }
        special.options = $.extend({}, special.options, updated);
        special.options.iconValue = hasIconField ? pendingIconValue : null;
      } else {
        deviceTitles[ck] = pendingTitle;
        deviceCustomFields[ck] = storedRows;
        deviceTitleVisible[ck] = pendingShowTitle;
        deviceOptions[ck] = $.extend({}, deviceOptions[ck], updated);
        deviceOptions[ck].iconValue = hasIconField ? pendingIconValue : null;
      }
      $(
        '#de-device-list .de-device-title[data-order-key="' + orderKey + '"]'
      ).val(pendingTitle);
      $('#de-device-list .de-device-title[data-ck="' + ck + '"]').val(
        pendingTitle
      );

      if (persistOnly) {
        // Reached via openLayoutConfig(): there is no Device Editor Save
        // button anywhere in this flow, so persist this confirmed change
        // immediately instead of leaving it stranded in memory.
        var $ok = $popup.find('#de-config-ok').prop('disabled', true);
        $popup
          .find('.de-config-message')
          .removeClass('text-danger')
          .text(t.saving);
        _saveDeviceConfigOnly()
          .done(function () {
            _hideModal(document.getElementById('de-config-popup'));
          })
          .fail(function (xhr) {
            if (rollbackConfig) {
              if (rollbackConfig.special) {
                // In place: the popup keeps working on the same object.
                Object.keys(special).forEach(function (key) {
                  delete special[key];
                });
                $.extend(special, rollbackConfig.special);
              } else {
                deviceTitles[ck] = rollbackConfig.title;
                deviceCustomFields[ck] = rollbackConfig.customFields;
                deviceTitleVisible[ck] = rollbackConfig.titleVisible;
                if (rollbackConfig.hadOptions) {
                  deviceOptions[ck] = rollbackConfig.options;
                } else {
                  delete deviceOptions[ck];
                }
              }
            }
            var msg =
              xhr.responseJSON && xhr.responseJSON.error
                ? xhr.responseJSON.error
                : t.save_failed;
            $popup
              .find('.de-config-message')
              .addClass('text-danger')
              .text(t.error_prefix + ' ' + msg);
            $ok.prop('disabled', false);
          });
        return;
      }
      _hideModal(document.getElementById('de-config-popup'));
    });

    var popup = document.getElementById('de-config-popup');
    popup.addEventListener('hidden.bs.modal', function () {
      $(popup).remove();
      _showParentEditor(editor);
    });
    window.bootstrap.Modal.getOrCreateInstance(popup).show();
  }

  /* ── HTML for a single device-list row ─────────────────────── */
  function _deviceItemHtml(ck, allDomoticz, isNew) {
    var t = _translations();
    var p = _parseCk(ck);
    var isGroup = _isGroupCk(ck);
    var device = isGroup
      ? allDomoticz[ck]
      : allDomoticz[String(p.idx)] || allDomoticz[p.idx];
    var rawName = device ? device.Name : isGroup ? ck : 'Device ' + p.idx;
    var type = device ? _esc(device.Type) : isGroup ? 'Group' : '';
    var prefix = isGroup ? (type === 'Scene' ? 'Scene_' : 'Group_') : '';
    var name = _esc(prefix + rawName);
    var dispIdx = isGroup
      ? ck
      : p.subidx
        ? p.idx + '_' + p.subidx
        : String(p.idx);
    var cls = 'de-device-item' + (isNew ? ' de-device-item-new' : '');
    var orderKey = _deviceOrderKey(ck);
    var html =
      '<div class="' +
      cls +
      '" data-ck="' +
      _esc(ck) +
      '" data-order-key="' +
      _esc(orderKey) +
      '" draggable="true">';
    html +=
      '<span class="de-drag-handle" title="' +
      _esc(t.drag_to_reorder) +
      '"><i class="fas fa-grip-vertical" aria-hidden="true"></i></span>';
    html += '<span class="de-device-idx">IDX\u00a0' + _esc(dispIdx) + '</span>';
    html +=
      '<span class="de-device-identity"><span class="de-device-name">' +
      name +
      (!isGroup && p.subidx ? '\u00a0(' + p.subidx + ')' : '') +
      '</span>';
    if (type) html += '<span class="de-device-type">' + type + '</span>';
    html += '</span>';
    html += _configButtonHtml(orderKey, t.device_config);
    html += '<span class="de-device-field de-width-wrap">';
    html +=
      '<input type="number" id="de-width-' +
      _esc(ck) +
      '" class="form-control form-control-sm de-device-width" aria-label="' +
      _esc(t.width) +
      '" ';
    html +=
      'data-ck="' +
      _esc(ck) +
      '" data-order-key="' +
      _esc(orderKey) +
      '" min="1" max="12" size="2" value="' +
      _parseWidth(deviceWidths[ck]) +
      '">';
    html += '</span>';
    html += '<span class="de-device-field de-title-field">';
    html +=
      '<input type="text" id="de-title-' +
      _esc(ck) +
      '" class="form-control form-control-sm de-device-title" aria-label="' +
      _esc(t.title) +
      '" ';
    html +=
      'data-ck="' +
      _esc(ck) +
      '" value="' +
      _esc(deviceTitles[ck] || '') +
      '">';
    html += '</span>';
    html +=
      '<button type="button" class="btn btn-danger btn-sm de-remove-btn ms-auto" data-ck="' +
      _esc(ck) +
      '" title="' +
      _esc(t.remove) +
      '">';
    html += '<i class="fas fa-minus" aria-hidden="true"></i>';
    html += '</button>';
    html += '</div>';
    return html;
  }

  function _widgetItemHtml(orderKey) {
    var widget = managedWidgets[orderKey];
    if (!widget) return '';
    var t = _translations();
    var html =
      '<div class="de-device-item de-widget-item" data-order-key="' +
      _esc(orderKey) +
      '" draggable="true">';
    html +=
      '<span class="de-drag-handle" title="' +
      _esc(t.drag_to_reorder) +
      '"><i class="fas fa-grip-vertical" aria-hidden="true"></i></span>';
    html +=
      '<span class="de-device-idx"><i class="fas fa-puzzle-piece me-1" aria-hidden="true"></i>' +
      _esc(t.widget) +
      '</span>';
    html +=
      '<span class="de-device-identity"><span class="de-device-name">' +
      _esc(t.widget_prefix) +
      ' ' +
      _esc(widget.title) +
      '</span>';
    html +=
      '<span class="de-device-type">' +
      _esc(widget.definition.type || widget.id) +
      '</span>';
    html += '</span>';
    html += _configButtonHtml(orderKey, t.widget_config);
    html += '<span class="de-device-field de-width-wrap">';
    html +=
      '<input type="number" id="de-width-' +
      _esc(widget.id) +
      '" class="form-control form-control-sm de-device-width" aria-label="' +
      _esc(t.width) +
      '" data-order-key="' +
      _esc(orderKey) +
      '" min="1" max="12" size="2" value="' +
      _parseWidth(widgetWidths[orderKey]) +
      '">';
    html += '</span>';
    html += '<span class="de-device-field de-title-field">';
    html +=
      '<input type="text" id="de-title-' +
      _esc(widget.id) +
      '" class="form-control form-control-sm de-device-title" aria-label="' +
      _esc(t.title) +
      '" maxlength="100" data-order-key="' +
      _esc(orderKey) +
      '" value="' +
      _esc(widgetTitles[orderKey] || '') +
      '">';
    html += '</span>';
    html +=
      '<span class="de-widget-managed" title="' +
      _esc(t.managed_widget) +
      '"><i class="fas fa-lock" aria-hidden="true"></i></span>';
    html += '</div>';
    return html;
  }

  function _specialItemHtml(orderKey) {
    var special = managedSpecials[orderKey];
    if (!special) return '';
    var t = _translations();
    var isTitle = special.specialType === 'title';
    var isCustom = special.specialType === 'custom';
    var isSlideButton = special.specialType === 'slidebutton';
    var isGroupBlock = special.specialType === 'group';
    var isClusterBlock = special.specialType === 'cluster';
    var isHtmlBlock = special.specialType === 'html';
    var isIframeBlock = special.specialType === 'iframe';
    var isCalendarBlock = special.specialType === 'calendar';
    var isPublicTransportBlock = special.specialType === 'publictransport';
    var isTimegraphBlock = special.specialType === 'timegraph';
    var isXmltvguideBlock = special.specialType === 'xmltvguide';
    var isLmsBlock = special.specialType === 'lms';
    // A Multi Device is a Custom device whose 'values' custom field was filled
    // in via the dedicated Multi Device popup (see openMultiDevice() above);
    // label it accordingly instead of the generic "Custom devices" so it's not
    // confused with a plain single-value Custom device in this list.
    var isMultiDevice =
      isCustom &&
      special.definition &&
      Array.isArray(special.definition.values) &&
      special.definition.values.length > 0;
    var label = isTitle
      ? t.title_block
      : isMultiDevice
        ? t.multi_device
        : isCustom
          ? t.custom_devices
          : isSlideButton
            ? t.slide_button
            : t.dummy_device;
    if (isGroupBlock) label = t.group_block;
    else if (isClusterBlock) label = t.cluster_block;
    else if (isHtmlBlock) label = t.html_block;
    else if (isIframeBlock) label = t.iframe_block;
    else if (isCalendarBlock) label = t.calendar_block;
    else if (isPublicTransportBlock) label = t.publictransport_block;
    else if (isTimegraphBlock) label = t.timegraph_block;
    else if (isXmltvguideBlock) label = t.xmltvguide_block;
    else if (isLmsBlock) label = t.lms_block;
    else if (special.specialType === 'f1') label = t.f1_block;
    else if (special.specialType === 'tvgids') label = t.tvgids_block;
    else if (special.specialType === 'fullykiosk') label = t.fully_block;
    else if (special.specialType === 'carstatus') label = t.carstatus_block;
    else if (special.specialType === 'weatherinfo') label = t.weatherinfo_block;
    else if (special.specialType === 'car') label = t.car_block;
    else if (special.specialType === 'homeconnect') label = t.homeconnect_block;
    else if (special.specialType === 'mower') label = t.mower_block;
    else if (special.specialType === 'toon') label = t.toon_block;
    var htmlFileRow =
      isHtmlBlock && special.customFields
        ? special.customFields.find(function (row) {
            return (
              String((row && row.field) || '').toLowerCase() === 'htmlfile'
            );
          })
        : null;
    var frameurlRow =
      isIframeBlock && special.customFields
        ? special.customFields.find(function (row) {
            return (
              String((row && row.field) || '').toLowerCase() === 'frameurl'
            );
          })
        : null;
    var icalurlRow =
      isCalendarBlock && special.customFields
        ? special.customFields.find(function (row) {
            return String((row && row.field) || '').toLowerCase() === 'icalurl';
          })
        : null;
    var stationRow =
      isPublicTransportBlock && special.customFields
        ? special.customFields.find(function (row) {
            var field = String((row && row.field) || '').toLowerCase();
            return field === 'station' || field === 'tpc';
          })
        : null;
    var xmltvurlRow =
      isXmltvguideBlock && special.customFields
        ? special.customFields.find(function (row) {
            return (
              String((row && row.field) || '').toLowerCase() === 'xmltvurl'
            );
          })
        : null;
    var detail = isTitle
      ? special.title
      : isSlideButton
        ? special.reference +
          ' · ' +
          t.slide_button_screen +
          '\u00a0' +
          String(special.slideTarget || 1)
        : isGroupBlock
          ? special.idx
            ? 'IDX\u00a0' + special.idx
            : special.reference
          : isClusterBlock
            ? special.reference
            : isHtmlBlock
              ? (htmlFileRow && htmlFileRow.setting) || special.reference
              : isIframeBlock
                ? (frameurlRow && frameurlRow.setting) || special.reference
                : isCalendarBlock
                  ? _calendarBlockDetailText(icalurlRow, special.reference, t)
                  : isPublicTransportBlock
                    ? (stationRow && stationRow.setting) || special.reference
                    : isTimegraphBlock
                      ? 'IDX ' + special.idx
                      : isXmltvguideBlock
                        ? (xmltvurlRow && xmltvurlRow.setting) ||
                          special.reference
                        : isLmsBlock
                          ? special.lmsPlayerLabel ||
                            special.lmsPlayer ||
                            special.reference
                          : isCustom
                            ? special.reference + ' · IDX\u00a0' + special.idx
                            : 'IDX\u00a0' + special.idx;
    var specialIconClass = isTitle
      ? 'fa-divide'
      : isSlideButton
        ? 'fa-sliders-h'
        : isMultiDevice
          ? 'fa-layer-group'
          : 'fa-cube';
    if (isGroupBlock) specialIconClass = 'fa-object-group';
    else if (isClusterBlock) specialIconClass = 'fa-list-check';
    else if (isHtmlBlock) specialIconClass = 'fa-code';
    else if (isIframeBlock) specialIconClass = 'fa-window-maximize';
    else if (isCalendarBlock) specialIconClass = 'fa-calendar-alt';
    else if (isPublicTransportBlock) specialIconClass = 'fa-train';
    else if (isTimegraphBlock) specialIconClass = 'fa-chart-line';
    else if (isXmltvguideBlock) specialIconClass = 'fa-tv';
    else if (isLmsBlock) specialIconClass = 'fa-music';
    else if (special.specialType === 'f1')
      specialIconClass = 'fa-flag-checkered';
    else if (special.specialType === 'tvgids') specialIconClass = 'fa-tv';
    else if (special.specialType === 'fullykiosk')
      specialIconClass = 'fa-tablet-screen-button';
    else if (special.specialType === 'carstatus') specialIconClass = 'fa-car';
    else if (special.specialType === 'weatherinfo')
      specialIconClass = 'fa-cloud-sun-rain';
    else if (special.specialType === 'car') specialIconClass = 'fa-car';
    else if (special.specialType === 'homeconnect')
      specialIconClass = 'fa-home';
    else if (special.specialType === 'mower') specialIconClass = 'fa-robot';
    else if (special.specialType === 'toon')
      specialIconClass = 'fa-temperature-half';
    var html =
      '<div class="de-device-item de-special-item" data-special-key="' +
      _esc(special.reference) +
      '" data-order-key="' +
      _esc(orderKey) +
      '" draggable="true">';
    html +=
      '<span class="de-drag-handle" title="' +
      _esc(t.drag_to_reorder) +
      '"><i class="fas fa-grip-vertical" aria-hidden="true"></i></span>';
    html +=
      '<span class="de-device-idx"><i class="fas ' +
      specialIconClass +
      ' me-1" aria-hidden="true"></i>' +
      _esc(label) +
      '</span>';
    html += '<span class="de-device-identity de-special-identity">';
    html += '<span class="de-device-name">' + _esc(detail) + '</span></span>';
    html += _configButtonHtml(orderKey, t.device_config);
    html += '<span class="de-device-field de-width-wrap">';
    html +=
      '<input type="number" id="de-width-' +
      _esc(special.reference) +
      '" class="form-control form-control-sm de-device-width" aria-label="' +
      _esc(t.width) +
      '" data-order-key="' +
      _esc(orderKey) +
      '" min="1" max="12" size="2" value="' +
      special.width +
      '">';
    html += '</span>';
    html += '<span class="de-device-field de-title-field">';
    html +=
      '<input type="text" id="de-title-' +
      _esc(special.reference) +
      '" class="form-control form-control-sm de-device-title" aria-label="' +
      _esc(t.title) +
      '" maxlength="100" data-order-key="' +
      _esc(orderKey) +
      '" value="' +
      _esc(special.title || '') +
      '">';
    html += '</span>';
    html +=
      '<button type="button" class="btn btn-danger btn-sm de-remove-btn ms-auto" data-special-key="' +
      _esc(special.reference) +
      '" title="' +
      _esc(t.remove) +
      '">';
    html += '<i class="fas fa-minus" aria-hidden="true"></i></button></div>';
    return html;
  }

  /* ── HTML for one add-row (select + button) ─────────────────── */
  function _addRowHtml(deviceList) {
    var t = _translations();
    var html = '<div class="de-add-row">';
    html +=
      '<select class="form-select de-device-select" aria-label="' +
      _esc(t.select_aria) +
      '">';
    html += '<option value="">— ' + _esc(t.select_item) + ' —</option>';
    deviceList.forEach(function (d) {
      var dispIdx = d.subidx ? d.idx + '_' + d.subidx : String(d.idx);
      html +=
        '<option value="' +
        _esc(d.key) +
        '" data-type-order="' +
        _esc(_typeOrder(d.type)) +
        '">' +
        _esc(d.name) +
        ' (IDX\u00a0' +
        _esc(dispIdx) +
        ')</option>';
    });
    html += '</select>';
    html +=
      '<input type="number" class="form-control form-control-sm de-width-input" min="1" max="12" size="2" value="3" title="' +
      _esc(t.column_width) +
      '" aria-label="' +
      _esc(t.width) +
      '">';
    html +=
      '<input type="text" class="form-control form-control-sm de-special-value d-none" aria-label="">';
    html +=
      '<button type="button" class="btn btn-success btn-sm de-add-btn ms-2" title="' +
      _esc(t.add_device) +
      '">';
    html += '<i class="fas fa-plus" aria-hidden="true"></i>';
    html += '</button>';
    html += '</div>';
    return html;
  }

  function _specialAddRowHtml(kind) {
    var t = _translations();
    var isTitle = kind === 'title';
    var html = '<div class="de-add-row de-special-add-row">';
    html +=
      '<select class="de-device-select d-none" aria-hidden="true" tabindex="-1">';
    html +=
      '<option value="' +
      (isTitle ? '__title__' : '__dummy__') +
      '" selected></option></select>';
    html +=
      '<input ' +
      (isTitle ? 'type="text"' : 'type="number" min="1"') +
      ' class="form-control form-control-sm de-special-value" placeholder="' +
      _esc(isTitle ? t.enter_title : t.enter_idx) +
      '" aria-label="' +
      _esc(isTitle ? t.enter_title : t.enter_idx) +
      '">';
    html +=
      '<input type="number" class="form-control form-control-sm de-width-input" min="1" max="12" size="2" value="' +
      (isTitle ? '12' : '3') +
      '" title="' +
      _esc(t.column_width) +
      '" aria-label="' +
      _esc(t.width) +
      '">';
    html +=
      '<button type="button" class="btn btn-success btn-sm de-add-btn ms-2" title="' +
      _esc(isTitle ? t.separator : t.custom_devices) +
      '"><i class="fas fa-plus" aria-hidden="true"></i></button>';
    html += '</div>';
    return html;
  }

  // Auto-generated reference prefixes for the repeatable "Widgets catalog"
  // specials (iFrame/Calendar/Public transport/Timegraph/TV Guide/LMS and
  // any added after them) - each gets no manual name input of its own,
  // just a silently incrementing kind_1, kind_2, ... reference, same as
  // LMS has always used. 'title' keeps its own legacy 'Title_' prefix;
  // anything else (dummy/custom device rows) falls back to 'dummyblock_'.
  var SPECIAL_REFERENCE_PREFIXES = {
    title: 'Title_',
    lms: 'lms_',
    iframe: 'iframe_',
    calendar: 'calendar_',
    publictransport: 'publictransport_',
    timegraph: 'timegraph_',
    xmltvguide: 'xmltvguide_',
    camera: 'camera_',
    news: 'news_',
    f1: 'f1_',
    tvgids: 'tvgids_',
    fullykiosk: 'fullykiosk_',
    carstatus: 'carstatus_',
    weatherinfo: 'weatherinfo_',
    car: 'car_',
    mower: 'mower_',
    homeconnect: 'homeconnect_',
    toon: 'toon_',
    // Matches the legacy hand-written 'graph_<idx>' convention (see
    // docs/blocks/graphs.rst and js/components/graph.js's own canHandle()
    // key-prefix check), so a repeatable instance's auto-generated key
    // reads the same as one a user would have typed by hand.
    graph: 'graph_',
  };

  function _nextSpecialReference(type) {
    var prefix = SPECIAL_REFERENCE_PREFIXES[type] || 'dummyblock_';
    var used = {};
    if (typeof blocks !== 'undefined') {
      Object.keys(blocks).forEach(function (key) {
        used[key] = true;
      });
    }
    Object.keys(managedSpecials).forEach(function (orderKey) {
      used[managedSpecials[orderKey].reference] = true;
    });
    var number = 1;
    while (used[prefix + number]) number++;
    return prefix + number;
  }

  /* ── wire up event handlers ─────────────────────────────────── */
  function _attachHandlers(available, allDomoticz) {
    $('#de-device-list').on('click', '.de-config-btn', function () {
      _openConfigPopup(String($(this).attr('data-order-key') || ''));
    });

    /* - (remove) button */
    $('#de-device-list').on('click', '.de-remove-btn', function () {
      var specialKey = String($(this).attr('data-special-key') || '');
      if (specialKey) {
        var specialOrderKey = _specialOrderKey(specialKey);
        delete managedSpecials[specialOrderKey];
        delete gridPositions[specialOrderKey];
        delete gridRefs[specialOrderKey];
        var specialPos = managedOrder.indexOf(specialOrderKey);
        if (specialPos > -1) managedOrder.splice(specialPos, 1);
        $(this).closest('.de-device-item').remove();
        if ($('#de-device-list .de-device-item').length === 0) {
          $('#de-device-list').html(
            '<div class="de-empty">' +
              _esc(_translations().empty_items) +
              '</div>'
          );
        }
        return;
      }
      var ck = String($(this).attr('data-ck'));
      var pos = managedDevices.indexOf(ck);
      if (pos > -1) managedDevices.splice(pos, 1);
      var orderPos = managedOrder.indexOf(_deviceOrderKey(ck));
      if (orderPos > -1) managedOrder.splice(orderPos, 1);
      delete deviceNames[ck];
      delete deviceWidths[ck];
      delete deviceHeights[ck];
      delete deviceTitles[ck];
      delete deviceOptions[ck];
      delete deviceRefs[ck];
      delete deviceTitleVisible[ck];
      delete deviceCustomFields[ck];
      delete devicePreservedFields[ck];
      delete gridPositions[_deviceOrderKey(ck)];
      delete gridRefs[_deviceOrderKey(ck)];

      /* remove item from device-list */
      $(this).closest('.de-device-item').remove();
      if ($('#de-device-list .de-device-item').length === 0) {
        $('#de-device-list').html(
          '<div class="de-empty">' +
            _esc(_translations().empty_items) +
            '</div>'
        );
      }

      /* restore device in add-row dropdown and in available[] */
      var p = _parseCk(ck);
      var isGroup = _isGroupCk(ck);
      var device = isGroup
        ? allDomoticz[ck]
        : allDomoticz[String(p.idx)] || allDomoticz[p.idx];
      var rawName = device ? device.Name : isGroup ? ck : 'Device ' + p.idx;
      var type = device ? device.Type || '' : isGroup ? 'Group' : '';
      var groupPrefix = isGroup ? (type === 'Scene' ? 'Scene_' : 'Group_') : '';
      var displayName =
        groupPrefix +
        rawName +
        (!isGroup && p.subidx ? '\u00a0(' + p.subidx + ')' : '');
      var dispIdx = isGroup
        ? ck
        : p.subidx
          ? p.idx + '_' + p.subidx
          : String(p.idx);

      /* keep available[] in sync so subsequent + rows include this device */
      if (
        !available.some(function (d) {
          return d.key === ck;
        })
      ) {
        available.push({
          key: ck,
          idx: p.idx,
          subidx: p.subidx,
          name: displayName,
          plainName: isGroup ? rawName : null,
          type: type,
        });
        _sortAvailable(available);
      }
      if (editorMode !== 'devices') return;

      var newTypeOrder = _typeOrder(type);
      var newText = displayName + ' (IDX\u00a0' + dispIdx + ')';
      var optHtml =
        '<option value="' +
        _esc(ck) +
        '" data-type-order="' +
        _esc(newTypeOrder) +
        '">' +
        _esc(displayName) +
        ' (IDX\u00a0' +
        _esc(dispIdx) +
        ')</option>';

      var $select = $('#de-add-rows .de-device-select');
      if ($select.length) {
        /* insert in category + alphabetical order */
        var inserted = false;
        $select.find('option').each(function () {
          if (!$(this).val() || /^__/.test(String($(this).val()))) return;
          var optTypeOrder = parseInt(
            $(this).attr('data-type-order') || '2',
            10
          );
          var cmp =
            newTypeOrder !== optTypeOrder
              ? newTypeOrder - optTypeOrder
              : newText.localeCompare($(this).text());
          if (cmp < 0) {
            $(this).before(optHtml);
            inserted = true;
            return false;
          }
        });
        if (!inserted) $select.append(optHtml);
        /* remove "all devices added" message if present */
        $('#de-add-rows .de-empty').remove();
      } else {
        /* no add-row exists yet — create one with this single device */
        $('#de-add-rows').html(
          _addRowHtml([
            {
              key: ck,
              idx: p.idx,
              subidx: p.subidx,
              name: displayName,
              plainName: isGroup ? rawName : null,
              type: type,
            },
          ])
        );
      }
    });

    $('#de-device-list').on('input change', '.de-device-width', function () {
      var orderKey = String($(this).attr('data-order-key') || '');
      if (!orderKey) return;
      var width = _parseWidth($(this).val());
      if (orderKey.indexOf('widget:') === 0) {
        widgetWidths[orderKey] = width;
      } else if (orderKey.indexOf('special:') === 0) {
        managedSpecials[orderKey].width = width;
      } else {
        deviceWidths[orderKey.slice(7)] = width;
      }
      $(this).val(width);
    });

    /* Keep the editable title and display options in state for saving. */
    $('#de-device-list').on('input change', '.de-device-title', function () {
      var orderKey = String($(this).attr('data-order-key') || '');
      var value = String($(this).val() || '').trim();
      if (orderKey.indexOf('widget:') === 0) {
        widgetTitles[orderKey] = value;
        if (managedWidgets[orderKey])
          managedWidgets[orderKey].pendingTitleEdited = true;
      } else if (orderKey.indexOf('special:') === 0) {
        if (managedSpecials[orderKey]) managedSpecials[orderKey].title = value;
      } else {
        deviceTitles[String($(this).attr('data-ck') || '')] = value;
      }
    });
    $('#de-add-rows').on('change', '.de-device-select', function () {
      var $row = $(this).closest('.de-add-row');
      var $value = $row.find('.de-special-value');
      var selected = String($(this).val() || '');
      var t = _translations();
      if (selected === '__dummy__') {
        $value
          .attr({
            type: 'number',
            min: '1',
            placeholder: t.enter_idx,
            'aria-label': t.enter_idx,
          })
          .val('')
          .removeClass('d-none');
        $row.find('.de-width-input').val(3);
      } else if (selected === '__title__') {
        $value
          .removeAttr('min')
          .attr({
            type: 'text',
            placeholder: t.enter_title,
            'aria-label': t.enter_title,
          })
          .val('')
          .removeClass('d-none');
        $row.find('.de-width-input').val(12);
      } else {
        $value.val('').addClass('d-none');
        $row.find('.de-width-input').val(3);
      }
    });

    /* + button */
    $('#de-add-rows').on('click', '.de-add-btn', function () {
      var $row = $(this).closest('.de-add-row');
      var $select = $row.find('.de-device-select');
      var ck = $select.val();
      if (!ck) return;

      if (ck === '__dummy__' || ck === '__title__') {
        var specialType = ck === '__title__' ? 'title' : 'dummy';
        var rawValue = String(
          $row.find('.de-special-value').val() || ''
        ).trim();
        var t = _translations();
        var idx = specialType === 'dummy' ? parseInt(rawValue, 10) : null;
        if (specialType === 'dummy' && !(idx > 0 && String(idx) === rawValue)) {
          alert(t.invalid_idx);
          return;
        }
        if (specialType === 'title' && !rawValue) {
          alert(t.invalid_title);
          return;
        }
        var reference = _nextSpecialReference(specialType);
        var specialOrderKey = _specialOrderKey(reference);
        var numberMatch = reference.match(/(\d+)$/);
        var special = {
          kind: 'special',
          specialType: specialType,
          orderKey: specialOrderKey,
          reference: reference,
          definition: {},
          idx: idx,
          title:
            specialType === 'title'
              ? rawValue.slice(0, 100)
              : 'Dummy_' + (numberMatch ? numberMatch[1] : '1'),
          width: _parseWidth($row.find('.de-width-input').val()),
          height: specialType === 'title' ? 120 : null,
          showTitle: true,
          options:
            specialType === 'dummy'
              ? {
                  icon: true,
                  iconValue: null,
                  hide_data: true,
                  last_update: false,
                  switch: false,
                }
              : {
                  icon: true,
                  iconValue: SEPARATOR_DEFAULT_ICON,
                  hide_data: false,
                  last_update: false,
                  switch: false,
                },
          customFields: [
            {
              field: 'title',
              setting:
                specialType === 'title'
                  ? rawValue.slice(0, 100)
                  : 'Dummy_' + (numberMatch ? numberMatch[1] : '1'),
              value:
                specialType === 'title'
                  ? rawValue.slice(0, 100)
                  : 'Dummy_' + (numberMatch ? numberMatch[1] : '1'),
              system: true,
            },
          ],
          preservedFields: {},
        };
        managedSpecials[specialOrderKey] = special;
        managedOrder.push(specialOrderKey);
        $('#de-device-list .de-empty').remove();
        $('#de-device-list').append(_specialItemHtml(specialOrderKey));
        if (editorMode === 'devices') {
          $select.val('').trigger('change');
        } else {
          $row.find('.de-special-value').val('');
        }
        return;
      }

      if (managedDevices.indexOf(ck) < 0) managedDevices.push(ck);
      if (managedOrder.indexOf(_deviceOrderKey(ck)) < 0) {
        managedOrder.push(_deviceOrderKey(ck));
      }
      deviceWidths[ck] = _parseWidth($row.find('.de-width-input').val());
      deviceTitles[ck] = '';
      deviceRefs[ck] = _stableDeviceReference(ck);
      deviceOptions[ck] = {
        icon: true,
        iconValue: null,
        hide_data: false,
        last_update: false,
        switch: false,
        dial: false,
        bar: false,
        needle: false,
      };
      deviceTitleVisible[ck] = true;
      deviceCustomFields[ck] = [
        { field: 'title', setting: '', value: '', system: true },
      ];
      devicePreservedFields[ck] = {};

      /* record the device name for this composite key */
      /* for groups, use plainName (without Group_/Scene_ prefix) so the block title is clean */
      var addedName = _isGroupCk(ck) ? ck : 'Device ' + _parseCk(ck).idx;
      for (var di = 0; di < available.length; di++) {
        if (available[di].key === ck) {
          addedName = available[di].plainName || available[di].name;
          break;
        }
      }
      deviceNames[ck] = addedName;

      /* update device-list section */
      $('#de-device-list .de-empty').remove();
      $('#de-device-list').append(_deviceItemHtml(ck, allDomoticz, true));

      /* remove the completed row */
      $row.remove();

      /* remove added device from every remaining select */
      $('#de-add-rows .de-device-select option[value="' + ck + '"]').remove();

      /* Always add a fresh normal-device row for the next selection. */
      var remaining = available.filter(function (d) {
        return managedDevices.indexOf(d.key) < 0;
      });
      $('#de-add-rows .de-empty').remove();
      var $newRow = $(_addRowHtml(remaining));
      /* remove already-managed keys from the new select */
      managedDevices.forEach(function (mck) {
        $newRow.find('option[value="' + mck + '"]').remove();
      });
      $('#de-add-rows').append($newRow);
    });

    /* drag-and-drop reordering */
    var $list = $('#de-device-list');
    var dragSrcEl = null;

    $list.on('dragstart', '.de-device-item', function (e) {
      dragSrcEl = this;
      e.originalEvent.dataTransfer.effectAllowed = 'move';
      e.originalEvent.dataTransfer.setData(
        'text/plain',
        String($(this).attr('data-order-key'))
      );
      $(this).addClass('de-drag-dragging');
    });

    $list.on('dragend', '.de-device-item', function () {
      dragSrcEl = null;
      $(this).removeClass('de-drag-dragging');
      $list
        .find('.de-drag-over-top, .de-drag-over-bottom')
        .removeClass('de-drag-over-top de-drag-over-bottom');
    });

    $list.on('dragover', '.de-device-item', function (e) {
      e.preventDefault();
      e.originalEvent.dataTransfer.dropEffect = 'move';
      if (this === dragSrcEl) return;
      var rect = this.getBoundingClientRect();
      var above = e.originalEvent.clientY < rect.top + rect.height / 2;
      $(this)
        .toggleClass('de-drag-over-top', above)
        .toggleClass('de-drag-over-bottom', !above);
    });

    $list.on('dragleave', '.de-device-item', function (e) {
      /* only clear when leaving the item itself, not a child */
      if (!this.contains(e.originalEvent.relatedTarget)) {
        $(this).removeClass('de-drag-over-top de-drag-over-bottom');
      }
    });

    $list.on('drop', '.de-device-item', function (e) {
      e.preventDefault();
      // Only a row dragged from this list moves: text, links or files
      // dropped from elsewhere carry other data.
      var dropped = e.originalEvent.dataTransfer
        ? e.originalEvent.dataTransfer.getData('text/plain')
        : '';
      if (
        !dragSrcEl ||
        this === dragSrcEl ||
        dropped !== String($(dragSrcEl).attr('data-order-key'))
      ) {
        return;
      }
      var rect = this.getBoundingClientRect();
      var above = e.originalEvent.clientY < rect.top + rect.height / 2;
      if (above) {
        $(this).before(dragSrcEl);
      } else {
        $(this).after(dragSrcEl);
      }
      $(this).removeClass('de-drag-over-top de-drag-over-bottom');
      /* sync the combined device/widget order from the DOM */
      managedOrder = [];
      $list.find('.de-device-item').each(function () {
        managedOrder.push(String($(this).attr('data-order-key')));
      });
    });

    /* save button */
    $('#deviceeditorpopup').on('click', '#de-save-btn', _save);

    /* cleanup on hide */
    $('#deviceeditorpopup').on('hidden.bs.modal', function () {
      if ($(this).data('de-config-transition')) return;
      $(this).remove();
    });
  }

  function _widthForOrderKey(orderKey) {
    if (orderKey.indexOf('widget:') === 0) {
      return _parseWidth(widgetWidths[orderKey]);
    }
    if (orderKey.indexOf('special:') === 0) {
      return _parseWidth(managedSpecials[orderKey].width);
    }
    return _parseWidth(deviceWidths[orderKey.slice(7)]);
  }

  function _heightForOrderKey(orderKey) {
    if (orderKey.indexOf('widget:') === 0) return widgetHeights[orderKey];
    if (orderKey.indexOf('special:') === 0) {
      return managedSpecials[orderKey].height;
    }
    return deviceHeights[orderKey.slice(7)];
  }

  /* ── save to CONFIG.js via PHP ──────────────────────────────── */
  /* Build the full devices[] payload for saveblocks.php from the current
     in-memory state. Shared by _save() (the full Device Editor save) and
     _saveDeviceConfigOnly() (the Layout Editor's blocksOnly-only save) -
     saveblocks.php replaces the whole device section for the screen, so
     both callers must submit every currently managed device, not just the
     one that changed. */
  function _buildDevicePayload(keepRefs) {
    var orderedBlockKeys = managedOrder.filter(function (orderKey) {
      return orderKey.indexOf('widget:') !== 0;
    });
    return orderedBlockKeys.map(function (orderKey) {
      if (orderKey.indexOf('special:') === 0) {
        var special = managedSpecials[orderKey];
        var specialEntry = {
          kind: special.specialType,
          key: special.reference,
          width: _parseWidth(special.width),
        };
        var titleOptionalKind =
          TITLE_OPTIONAL_SPECIAL_KINDS.indexOf(special.specialType) > -1;
        if (!titleOptionalKind || String(special.title || '').trim()) {
          specialEntry.title = special.title;
        }
        if (special.showTitle === false) specialEntry.hide_title = true;
        var specialCustomFields = _deviceCustomFieldsObject(
          special.customFields,
          special.preservedFields
        );
        if (Object.keys(specialCustomFields).length) {
          specialEntry.custom_fields = specialCustomFields;
        }
        if (
          special.specialType === 'dummy' ||
          special.specialType === 'custom'
        ) {
          specialEntry.idx = special.idx;
          var specialOptions = special.options || {};
          if (specialOptions.icon === false) {
            specialEntry.icon = '';
          } else if (specialOptions.iconValue) {
            specialEntry.icon = specialOptions.iconValue;
          }
          specialEntry.hide_data = specialOptions.hide_data === true;
          // Left out while inherited, see _lastUpdateOptions().
          if (specialOptions.last_update_inherited !== true) {
            specialEntry.last_update = specialOptions.last_update === true;
          }
          specialEntry.switch = specialOptions.switch === true;
          if (specialOptions.bar === true) {
            // saveblocks.php intentionally accepts only type:'dial'; keep its
            // canonical form while the runtime also accepts type:'bar'.
            specialEntry.type = 'dial';
            specialCustomFields.subtype = 'bar';
            // Only written when it differs from js/components/dial.js's own
            // default (10), keeping CONFIG.js lean for the common case.
            if (specialOptions.barsteps && specialOptions.barsteps !== 10) {
              specialCustomFields.barsteps = specialOptions.barsteps;
            }
            specialEntry.custom_fields = specialCustomFields;
          } else if (specialOptions.dial === true) {
            specialEntry.type = 'dial';
          } else if (specialOptions.needle === true) {
            // Needle stays on the classic (non-dial) rendering path -
            // js/switches.js getBlindsBlock() reads block.needle directly,
            // not block.type - saveblocks.php only recognizes a fixed set
            // of top-level props (unlike Dial/Bar's existing type:'dial'),
            // so this rides through custom_fields like barsteps already
            // does, rather than as a top-level entry property that would
            // be silently dropped on save.
            specialCustomFields.needle = true;
            if (specialOptions.barsteps && specialOptions.barsteps !== 10) {
              specialCustomFields.barsteps = specialOptions.barsteps;
            }
            if (typeof specialOptions.inverse === 'boolean') {
              specialCustomFields.inverse = specialOptions.inverse;
            }
            specialEntry.custom_fields = specialCustomFields;
          }
          // Selector Switch Compact layout, same as for a plain device below.
          delete specialCustomFields.compactSelector;
          delete specialCustomFields.compactIcons;
          delete specialCustomFields.compactLayout;
          if (specialOptions.compactSelector === true) {
            specialCustomFields.compactSelector = true;
            if (specialOptions.compactLayout)
              specialCustomFields.compactLayout = specialOptions.compactLayout;
            if (
              specialOptions.compactIcons &&
              Object.keys(specialOptions.compactIcons).length
            )
              specialCustomFields.compactIcons = specialOptions.compactIcons;
          }
          _applyTextStyleFields(specialCustomFields, specialOptions);
          _applyReverseIconField(specialCustomFields, specialOptions);
          if (Object.keys(specialCustomFields).length)
            specialEntry.custom_fields = specialCustomFields;
          else delete specialEntry.custom_fields;
        } else if (
          SIMPLE_ICON_PAYLOAD_KINDS.indexOf(special.specialType) > -1
        ) {
          // Only Icon and Last update apply here (no Data/Switch/Dial - see
          // _quickOptionsHtml()); idx is optional and only meaningful for a
          // Group block (js/components/group.js can use 'devices' instead,
          // carried through specialCustomFields above like any other extra
          // field). configwriter.php writes type: 'group' unconditionally
          // for that kind only - html/iframe/calendar/xmltvguide have no
          // `type` of their own (dispatched on htmlfile/frameurl/icalurl/
          // xmltvurl instead), so it is not set here.
          var quickSaveOptions = special.options || {};
          if (quickSaveOptions.icon === false) {
            specialEntry.icon = '';
          } else if (quickSaveOptions.iconValue) {
            specialEntry.icon = quickSaveOptions.iconValue;
          }
          if (quickSaveOptions.last_update_inherited !== true) {
            specialEntry.last_update = quickSaveOptions.last_update === true;
          }
          if (special.specialType === 'group' && special.idx) {
            specialEntry.idx = special.idx;
          }
        } else if (special.specialType === 'timegraph') {
          // js/components/timegraph.js dispatches on an explicit
          // type:'timegraph' alone (like Group's own type:'group') -
          // configwriter.php writes it unconditionally for this kind, so
          // it is not set here. Unlike Group/HTML/iFrame/Calendar/Public
          // transport above, the graphed device idx is a required,
          // always-present top-level property here, not optional.
          var tgOptions = special.options || {};
          if (tgOptions.icon === false) {
            specialEntry.icon = '';
          } else if (tgOptions.iconValue) {
            specialEntry.icon = tgOptions.iconValue;
          }
          if (tgOptions.last_update_inherited !== true) {
            specialEntry.last_update = tgOptions.last_update === true;
          }
          specialEntry.idx = special.idx;
        } else if (special.specialType === 'slidebutton') {
          var slideOptions = special.options || {};
          specialEntry.slide = parseInt(special.slideTarget, 10) || 1;
          specialEntry.button_key = String(
            special.buttonKey ||
              (special.definition && special.definition.key) ||
              special.title ||
              special.reference
          ).slice(0, 100);
          specialEntry.icon = slideOptions.iconValue || '';
          _applyTextStyleFields(specialCustomFields, {
            fontsizeTitle: slideOptions.fontsizeTitle,
            textalign: slideOptions.textalign,
          });
          if (Object.keys(specialCustomFields).length)
            specialEntry.custom_fields = specialCustomFields;
          // slide and button_key are sent above, validated; saveblocks.php
          // refuses them as custom fields.
          if (specialEntry.custom_fields) {
            delete specialEntry.custom_fields.slide;
            delete specialEntry.custom_fields.button_key;
            if (!Object.keys(specialEntry.custom_fields).length) {
              delete specialEntry.custom_fields;
            }
          }
        } else if (special.specialType === 'title') {
          var titleOptions = special.options || {};
          if (titleOptions.icon === false) {
            specialEntry.icon = '';
          } else if (titleOptions.iconValue) {
            specialEntry.icon = titleOptions.iconValue;
          } else if (!specialCustomFields.image) {
            // Separators have no Domoticz device type from which the renderer
            // can derive an icon. Give the enabled Icon option a real default
            // when nothing else supplies a leading visual - but not when the
            // user picked a custom image instead, or the renderer draws both
            // side by side (getColIcon() in dashticz.js renders an icon and
            // an image independently rather than one replacing the other).
            specialEntry.icon = SEPARATOR_DEFAULT_ICON;
          }
          _applyTextStyleFields(specialCustomFields, titleOptions);
          if (Object.keys(specialCustomFields).length)
            specialEntry.custom_fields = specialCustomFields;
          else delete specialEntry.custom_fields;
        } else if (special.specialType === 'lms') {
          // js/components/lms.js dispatches on type: 'lms' - configwriter.php
          // writes it unconditionally for this kind, like Group's own
          // type: 'group', so it is not set here either. Icon defaults off
          // (the cover artwork is this block's own visual), unlike Group/
          // HTML's icon defaulting from a Domoticz device/none respectively.
          var lmsOptions = special.options || {};
          if (lmsOptions.icon === false) {
            specialEntry.icon = '';
          } else if (lmsOptions.iconValue) {
            specialEntry.icon = lmsOptions.iconValue;
          }
          specialEntry.server = special.lmsServer;
          specialEntry.port = special.lmsPort;
          specialEntry.username = special.lmsUsername;
          specialEntry.password = special.lmsPassword;
          specialEntry.player = special.lmsPlayer;
          specialEntry.refresh = special.lmsRefresh;
          specialEntry.hide_when_off = special.lmsHideWhenOff === true;
          specialEntry.layout = special.lmsLayout === 2 ? 2 : 1;
          specialEntry.visualizer = _lmsVisualizer(special.lmsVisualizer);
          var visualizerOptions = special.lmsVisualizerOptions || {};
          specialEntry.visualizer_speed = visualizerOptions.speed;
          specialEntry.visualizer_brightness = visualizerOptions.brightness;
          specialEntry.visualizer_bars = visualizerOptions.bars;
          specialEntry.visualizer_colors = visualizerOptions.colors === true;
          specialEntry.title_size = special.lmsTitleSize;
          specialEntry.title_color = special.lmsTitleColor;
          specialEntry.artist_size = special.lmsArtistSize;
          specialEntry.artist_color = special.lmsArtistColor;
          specialEntry.station_size = special.lmsStationSize;
          specialEntry.station_color = special.lmsStationColor;
        }
        if (special.height) specialEntry.height = special.height;
        return specialEntry;
      }
      var ck = orderKey.slice(7);
      var p = _parseCk(ck);
      var entry = {
        idx: p.idx,
        name: deviceNames[ck] || 'Device ' + p.idx,
        width: _parseWidth(deviceWidths[ck]),
        key: _stableDeviceReference(ck),
      };
      if (keepRefs) entry.key = _existingDeviceReference(ck);
      var title = String(deviceTitles[ck] || '').trim();
      var options = deviceOptions[ck] || {};
      if (title) entry.title = title;
      if (options.icon === false) {
        entry.icon = '';
      } else if (options.iconValue) {
        // A custom icon entered in Device Config takes precedence while Icon is enabled.
        entry.icon = options.iconValue;
      }
      entry.hide_data = options.hide_data === true;
      // Left out while inherited, see _lastUpdateOptions().
      if (options.last_update_inherited !== true) {
        entry.last_update = options.last_update === true;
      }
      entry.switch = options.switch === true;
      if (options.bar === true || options.dial === true) {
        // Dial and Bar both need the full Domoticz device. A sub-value idx
        // such as "12_1" cannot resolve that device, so save the base idx.
        // Bar uses the existing server-compatible Dial+subtype representation.
        entry.type = 'dial';
      } else if (p.subidx) {
        entry.subidx = p.subidx;
      }
      if (deviceTitleVisible[ck] === false) entry.hide_title = true;
      var customFields = _deviceCustomFieldsObject(
        deviceCustomFields[ck],
        devicePreservedFields[ck]
      );
      if (options.bar === true) {
        customFields.subtype = 'bar';
        // Only written when it differs from js/components/dial.js's own
        // default (10), keeping CONFIG.js lean for the common case.
        if (options.barsteps && options.barsteps !== 10) {
          customFields.barsteps = options.barsteps;
        }
      } else if (options.needle === true) {
        // Needle stays on the classic (non-dial) rendering path -
        // js/switches.js getBlindsBlock()/getDimmerBlock() read block.needle
        // directly, not block.type - saveblocks.php/configwriter.php only
        // recognize a
        // fixed set of top-level device props (unlike Dial/Bar's existing
        // type:'dial'), so this rides through custom_fields like barsteps
        // already does, rather than as a top-level entry property that
        // would be silently dropped on save.
        customFields.needle = true;
        // Only written when it differs from addSlider()'s own default (10).
        if (options.barsteps && options.barsteps !== 10) {
          customFields.barsteps = options.barsteps;
        }
        // Only written once explicitly set (true or false) - leaving it out
        // keeps getBlindsBlock() auto-detecting from the device's own
        // SwitchType, same reasoning as the tri-state hydration above.
        // Dimmers ignore this field entirely (getDimmerBlock() has no
        // inverted concept), inverseApplies() above hides it from them.
        if (typeof options.inverse === 'boolean') {
          customFields.inverse = options.inverse;
        }
      }
      // Selector Switch Compact layout: rides through custom_fields like
      // needle above (saveblocks.php only knows a fixed set of top-level
      // props). Written only when on; unchecking removes it.
      delete customFields.compactSelector;
      delete customFields.compactIcons;
      delete customFields.compactLayout;
      if (options.compactSelector === true) {
        customFields.compactSelector = true;
        if (options.compactLayout)
          customFields.compactLayout = options.compactLayout;
        if (options.compactIcons && Object.keys(options.compactIcons).length)
          customFields.compactIcons = options.compactIcons;
      }
      _applyTextStyleFields(customFields, options);
      _applyReverseIconField(customFields, options);
      if (Object.keys(customFields).length) entry.custom_fields = customFields;
      if (deviceHeights[ck]) entry.height = deviceHeights[ck];
      // Never retain a legacy name-based reference: Domoticz names may change.
      return entry;
    });
  }

  /* Persist only device block definitions (icon/title/custom fields) via
     saveblocks.php's blocksOnly mode, without touching widgets or the
     layout/grid position sections. Used when a device's config is edited
     from inside the Layout Editor (openLayoutConfig below), so an
     in-progress drag/resize there is never overwritten by a stale layout
     snapshot - mirrors DashticzWidgetEditor's _saveConfigOnly(). */
  function _saveDeviceConfigOnly() {
    return $.getJSON(settings['dashticz_php_path'] + 'info.php?get=csrf').then(
      function (data) {
        return _postEditorData(
          'js/saveblocks.php',
          {
            // keepRefs: the Layout Editor keeps pointing at the key a block
            // already has, so the change must be written under that key.
            devices: _buildDevicePayload(true),
            screen: _activeScreenPayload(),
            blocksOnly: true,
          },
          data.token
        );
      }
    );
  }

  /* When this popup opened while the Layout Editor was already active, a
     Save that only ADDS devices/widgets/separators (nothing reordered,
     removed, or edited on existing entries) is handed off to that
     editor's own in-memory session instead of persisting immediately -
     see DashticzLayoutEditor.addPendingItems(). Returns true when
     handled: the popup is closed and the caller's normal save must not
     also run. Anything else (an existing entry touched, or a kind the
     Layout Editor's item model can't represent yet - custom/multi-
     device/group/HTML block/slide button) falls through to the normal
     persist-and-reload save, unchanged. */
  function _graftIntoLayoutEditor() {
    if (
      typeof DashticzLayoutEditor === 'undefined' ||
      !DashticzLayoutEditor.isActive ||
      !DashticzLayoutEditor.isActive() ||
      !DashticzLayoutEditor.addPendingItems
    ) {
      return false;
    }

    var unchangedExisting = managedOrder.filter(function (orderKey) {
      return layoutEditorBaseline.indexOf(orderKey) !== -1;
    });
    var existingUntouched =
      unchangedExisting.length === layoutEditorBaseline.length &&
      unchangedExisting.every(function (orderKey, index) {
        return orderKey === layoutEditorBaseline[index];
      });
    if (!existingUntouched) return false;
    // An edit of an existing item (width, title, Device Config...) does not
    // change the order, but must not be lost: use the normal save.
    if (
      layoutEditorBaselineState === null ||
      _graftSignature(layoutEditorBaseline) !== layoutEditorBaselineState
    ) {
      return false;
    }

    var newOrderKeys = managedOrder.filter(function (orderKey) {
      return layoutEditorBaseline.indexOf(orderKey) === -1;
    });
    if (!newOrderKeys.length) return false;

    var entries = [];
    var allGraftable = newOrderKeys.every(function (orderKey) {
      if (orderKey.indexOf('device:') === 0) {
        var ck = orderKey.slice(7);
        var p = _parseCk(ck);
        // A title, option or custom field typed for the new device would be
        // dropped by the Layout Editor, so that goes through the normal save.
        if (
          String(deviceTitles[ck] || '').trim() ||
          (deviceCustomFields[ck] || []).some(function (row) {
            return !row.system;
          })
        ) {
          return false;
        }
        entries.push({
          kind: 'device',
          idx: p.idx,
          subidx: p.subidx,
          name: deviceNames[ck] || 'Device ' + p.idx,
          width: _parseWidth(deviceWidths[ck]),
        });
        return true;
      }
      if (orderKey.indexOf('widget:') === 0) {
        var widget = managedWidgets[orderKey];
        if (!widget) return false;
        entries.push({
          kind: 'widget',
          widgetId: widget.id,
          name: widgetTitles[orderKey] || widget.title || widget.id,
          width: _parseWidth(widgetWidths[orderKey]),
        });
        return true;
      }
      if (
        orderKey.indexOf('special:') === 0 &&
        managedSpecials[orderKey] &&
        managedSpecials[orderKey].specialType === 'title'
      ) {
        var special = managedSpecials[orderKey];
        entries.push({
          kind: 'separator',
          name: special.title || _translations().separator,
          width: _parseWidth(special.width),
        });
        return true;
      }
      return false;
    });

    if (!allGraftable) return false;

    DashticzLayoutEditor.addPendingItems(entries);
    _closeModalWithoutSaving();
    return true;
  }

  function _closeModalWithoutSaving() {
    _hideModal(document.getElementById('deviceeditorpopup'));
  }

  /* Close a popup after one of its own actions (OK, Save, Back, ...).
     Bootstrap's Modal.hide() is silently ignored while a modal is still
     opening (its fade-in), so an action handled right after a popup opened
     did its work but left the popup open, and anything waiting for its
     'hidden.bs.modal' (the parent editor, a child popup) never ran. Such a
     modal is now hidden as soon as it has finished opening; at any other
     moment this is exactly Modal.hide(). Bootstrap's own close paths
     (Cancel/X, Escape, backdrop) are left unchanged. Kept per file, like
     widgeteditor.js's copy, so no editor depends on another cached script. */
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

  // Devices in openDeviceEntries no longer in managedOrder were toggled off
  // in this editing session - collect the saved Device Rules sources (if
  // any) that should be deleted along with them. See openDeviceEntries.
  function _removedDeviceRuleSources() {
    if (
      !openDeviceEntries.length ||
      typeof DashticzDeviceRules === 'undefined'
    ) {
      return [];
    }
    var sources = [];
    var removed = openDeviceEntries.filter(function (entry) {
      return managedOrder.indexOf(entry.orderKey) === -1;
    });
    var removedCounts = {};
    removed.forEach(function (entry) {
      var key = String(entry.idx) + '_' + (entry.subidx || 0);
      removedCounts[key] = (removedCounts[key] || 0) + 1;
    });
    removed.forEach(function (entry) {
      var key = String(entry.idx) + '_' + (entry.subidx || 0);
      if (
        DashticzDeviceRules.dashboardDeviceOccurrenceCount(
          entry.idx,
          entry.subidx
        ) > removedCounts[key]
      ) {
        return;
      }
      DashticzDeviceRules.sourceCandidatesForRemoval(
        entry.idx,
        entry.subidx,
        entry.reference
      ).forEach(function (candidate) {
        var config = DashticzDeviceRules.configForSource(candidate);
        if (!config.rules.length && !config.customJsHandler) return;
        if (sources.indexOf(candidate) === -1) sources.push(candidate);
      });
    });
    return sources;
  }

  var saveInFlight = false;

  function _save() {
    if (layoutEditorBaseline && _graftIntoLayoutEditor()) return;
    // One save chain at a time: a double click must not start a second one.
    if (saveInFlight) return;
    // Set once saveblocks.php has written; a later step can still fail.
    var blocksWritten = false;

    var t = _translations();
    var $btn = $('#de-save-btn').prop('disabled', true).text(t.saving);

    // Keep this list in _save() as well as _buildDevicePayload(): after the
    // device/widget requests complete it is needed to map the returned block
    // keys back onto managedOrder.  When payload construction was extracted
    // into _buildDevicePayload(), orderedBlockKeys accidentally became local
    // to that helper; the later mapping then threw a ReferenceError and the
    // otherwise successful save surfaced as the generic save-failed alert.
    var orderedBlockKeys = managedOrder.filter(function (orderKey) {
      return orderKey.indexOf('widget:') !== 0;
    });
    var devicePayload = _buildDevicePayload();

    var orderedWidgetKeys = managedOrder.filter(function (orderKey) {
      return orderKey.indexOf('widget:') === 0;
    });
    var widgetPayload = orderedWidgetKeys.map(function (orderKey) {
      var entry = _widgetPayload(orderKey);
      if (gridMode && gridRefs[orderKey]) entry.key = gridRefs[orderKey];
      return entry;
    });

    var deviceRuleSourcesToDelete = _removedDeviceRuleSources();

    saveInFlight = true;
    $.getJSON(settings['dashticz_php_path'] + 'info.php?get=csrf')
      .then(function (data) {
        var token = data.token;
        return _postEditorData(
          'js/saveblocks.php',
          {
            devices: devicePayload,
            screen: _activeScreenPayload(),
            blocksOnly: gridMode,
          },
          token
        ).then(function (deviceResult) {
          blocksWritten = true;
          // Widget display options must also be persisted on grid screens.
          // Passing the stable grid key lets savewidgets.php rebuild only the
          // editor-owned widget blocks before savegridlayout.php rewrites order.
          var widgetSave = _postEditorData(
            'js/savewidgets.php',
            {
              widgets: widgetPayload,
              settings: pendingWidgetSettings,
              screen: _activeScreenPayload(),
              blocksOnly: gridMode,
              // Without this, savewidgets.php's $gridMode reads false and
              // falls back to each widget's classic-mode catalog height
              // (e.g. iframe 400px, camera 320px) even on a grid screen,
              // silently reintroducing a fixed height on every widget that
              // never had one - on every Device Editor save, since editing
              // any device re-submits every currently placed widget too (#100).
              gridMode: gridMode,
            },
            token
          );
          return widgetSave.then(function (widgetResult) {
            var blockRefs = {};
            var widgetRefs = {};
            orderedBlockKeys.forEach(function (orderKey, index) {
              blockRefs[orderKey] = deviceResult.blockKeys[index];
            });
            orderedWidgetKeys.forEach(function (orderKey, index) {
              widgetRefs[orderKey] = widgetResult.blockKeys[index];
            });
            // Device Editor does not modify custom.css; theme and hand-written
            // CSS remain outside this save flow.
            if (gridMode) {
              var occupied = gridExtras
                .map(function (item) {
                  return item.grid;
                })
                .concat(
                  Object.keys(gridPositions).map(function (orderKey) {
                    return gridPositions[orderKey];
                  })
                );
              var gridItems = managedOrder.map(function (orderKey) {
                var isWidget = orderKey.indexOf('widget:') === 0;
                var ref = isWidget ? widgetRefs[orderKey] : blockRefs[orderKey];
                var position = gridPositions[orderKey];
                if (!position) {
                  var width12 = _widthForOrderKey(orderKey);
                  var pixelHeight = _heightForOrderKey(orderKey);
                  var pendingSpecial =
                    orderKey.indexOf('special:') === 0
                      ? managedSpecials[orderKey]
                      : null;
                  var requestedGridWidth = parseInt(
                    pendingSpecial && pendingSpecial.gridWidth,
                    10
                  );
                  var requestedGridHeight = parseInt(
                    pendingSpecial && pendingSpecial.gridHeight,
                    10
                  );
                  var isTitleBlock =
                    pendingSpecial && pendingSpecial.specialType === 'title';
                  var width =
                    requestedGridWidth > 0
                      ? Math.max(
                          1,
                          Math.min(gridConfig.gridColumns, requestedGridWidth)
                        )
                      : isTitleBlock
                        ? gridConfig.gridColumns
                        : pendingSpecial
                          ? Math.min(gridConfig.gridColumns, DEFAULT_GRID_WIDTH)
                          : Math.max(
                              1,
                              Math.min(
                                gridConfig.gridColumns,
                                Math.round(
                                  (width12 * gridConfig.gridColumns) / 12
                                )
                              )
                            );
                  var height =
                    requestedGridHeight > 0
                      ? requestedGridHeight
                      : isTitleBlock
                        ? TITLE_GRID_HEIGHT
                        : pendingSpecial
                          ? DEFAULT_GRID_HEIGHT
                          : Math.max(
                              1,
                              Math.ceil(
                                ((pixelHeight || 120) + gridConfig.gap) /
                                  (gridConfig.rowHeight + gridConfig.gap)
                              )
                            );
                  position = _firstFreeGridPosition(occupied, width, height);
                  occupied.push(position);
                }
                return { ref: ref, grid: $.extend({}, position) };
              });
              gridItems = gridItems.concat(gridExtras);
              return _postEditorData(
                'js/savegridlayout.php',
                {
                  items: gridItems,
                  screen: _activeScreenPayload(),
                  gridColumns: gridConfig.gridColumns,
                  rowHeight: gridConfig.rowHeight,
                  // Only pin these explicitly on the screen when they
                  // diverge from the dashboard-wide default (see the
                  // matching comment in layouteditor.js's _buildSavePayloads).
                  pinGridColumns:
                    gridConfig.gridColumns !== _defaultGridColumns(),
                  pinRowHeight: gridConfig.rowHeight !== _defaultRowHeight(),
                  gap: gridConfig.gap,
                  mobileLayout: gridConfig.mobileLayout,
                },
                token
              );
            }
            var layoutItems = managedOrder.map(function (orderKey) {
              var isWidget = orderKey.indexOf('widget:') === 0;
              var entry = {
                ref: isWidget ? widgetRefs[orderKey] : blockRefs[orderKey],
                width: _widthForOrderKey(orderKey),
              };
              var height = _heightForOrderKey(orderKey);
              if (height) entry.height = height;
              return entry;
            });
            if (_activeScreenTarget() === 'standby') {
              layoutItems = _preserveStandbyExtraBlocks(layoutItems);
            } else {
              layoutItems = layoutItems.concat(columnExtras);
            }
            return _postEditorData(
              'js/savelayout.php',
              { items: layoutItems, screen: _activeScreenPayload() },
              token
            );
          });
        });
      })
      .then(function () {
        // Best-effort cleanup: the layout save above is what actually
        // matters, so a Device Rules deletion failure here must not block
        // it or surface as a save error - it only leaves a harmless stale
        // entry to retry on the next toggle-off+save.
        var cleanup = $.Deferred().resolve().promise();
        deviceRuleSourcesToDelete.forEach(function (source) {
          cleanup = cleanup.then(function () {
            return DashticzDeviceRules.deleteSourceRules(source).catch(
              function () {}
            );
          });
        });
        return cleanup;
      })
      .done(function () {
        $btn.removeClass('btn-primary').addClass('btn-success').text(t.saved);
        setTimeout(function () {
          _hideModal(document.getElementById('deviceeditorpopup'));
          // eslint-disable-next-line no-self-assign
          window.location.href = window.location.href;
        }, 900);
      })
      .fail(function (xhr) {
        var msg =
          xhr.responseJSON && xhr.responseJSON.error
            ? xhr.responseJSON.error
            : t.save_failed;
        saveInFlight = false;
        $btn.prop('disabled', false).text(t.save);
        alert(
          t.error_prefix +
            ' ' +
            msg +
            (blocksWritten
              ? '\n\n' +
                (t.partial_save_hint ||
                  'The blocks were saved, but the layout was not. Press Save again before you leave this screen.')
              : '')
        );
      });
  }

  function _preserveStandbyExtraBlocks(layoutItems) {
    var known = {};
    layoutItems.forEach(function (item) {
      if (item && item.ref) known[item.ref] = true;
    });
    var preserved = [];
    if (typeof columns_standby !== 'undefined' && columns_standby) {
      Object.keys(columns_standby).forEach(function (colKey) {
        var col = columns_standby[colKey];
        if (!col || !Array.isArray(col.blocks)) return;
        col.blocks.forEach(function (ref) {
          if (typeof ref !== 'string' || known[ref]) return;
          // Keep simple/hand-written standby blocks (clock, weather, ...).
          // A reference that points at a device, special or widget block is
          // managed by the editor and comes back through layoutItems under
          // its own key, so it is not preserved a second time.
          var definition =
            typeof blocks !== 'undefined' && blocks[ref] ? blocks[ref] : null;
          if (
            _specialFromReference(ref) ||
            _toCompositeKey(ref) ||
            (definition && _toCompositeKey(definition)) ||
            _widgetFromReference(ref)
          ) {
            return;
          }
          preserved.push({ ref: ref, width: 12 });
          known[ref] = true;
        });
      });
    }
    return layoutItems.concat(preserved);
  }

  // Device names for the log (saveblocks.php writes "Woonkamer Blok" instead
  // of device_492 in the log line of a save).
  function _logNames() {
    var names = {};
    Object.keys(deviceNames)
      .slice(0, 500)
      .forEach(function (ck) {
        names[ck] = String(deviceNames[ck] || '').slice(0, 80);
      });
    return names;
  }

  function _postEditorData(url, payload, token) {
    if (payload && typeof payload === 'object' && !payload.logNames) {
      payload.logNames = _logNames();
    }
    return $.ajax({
      url: configEditorUrl(url),
      method: 'POST',
      contentType: 'application/json',
      data: JSON.stringify(payload),
      dataType: 'json',
      headers: { 'X-Dashticz-CSRF': token },
    });
  }

  /* ── HTML-escape helper ─────────────────────────────────────── */
  // Icons offered per level for a compact Selector Switch (Font Awesome
  // classes, all in the free set). '' = automatic, '__custom__' = own class.
  var COMPACT_ICON_PRESETS = [
    ['fas fa-chevron-up', 'Chevron up'],
    ['fas fa-chevron-down', 'Chevron down'],
    ['fas fa-minus', 'Minus'],
    ['fas fa-arrow-up', 'Arrow up'],
    ['fas fa-arrow-down', 'Arrow down'],
    ['fas fa-power-off', 'Power'],
    ['fas fa-toggle-on', 'Toggle on'],
    ['fas fa-toggle-off', 'Toggle off'],
    ['fas fa-lightbulb', 'Light on'],
    ['far fa-lightbulb', 'Light off'],
    ['fas fa-check', 'Check'],
    ['fas fa-xmark', 'Cross'],
    ['fas fa-sun', 'Sun'],
    ['fas fa-moon', 'Moon'],
    ['fas fa-lock', 'Locked'],
    ['fas fa-lock-open', 'Unlocked'],
    ['fas fa-play', 'Play'],
    ['fas fa-pause', 'Pause'],
    ['fas fa-stop', 'Stop'],
  ];

  // The levels a Selector Switch shows as buttons, same rules as
  // js/blocks.js getSelectorSwitch(): [{value: level index, name}].
  function _selectorLevels(device) {
    if (!device || typeof device.LevelNames !== 'string' || !device.LevelNames)
      return [];
    var names = device.LevelNames;
    if (
      typeof Domoticz !== 'undefined' &&
      Domoticz.info &&
      Domoticz.info.levelNamesEncoded &&
      typeof b64_to_utf8 === 'function'
    )
      names = b64_to_utf8(names);
    return names
      .split('|')
      .map(function (name, index) {
        return { value: index, name: name };
      })
      .filter(function (level) {
        return (
          level.value > 0 ||
          typeof device.LevelOffHidden === 'undefined' ||
          device.LevelOffHidden === false
        );
      });
  }

  // Toggle button content: the chosen icon (or "Automatic") plus a caret.
  function _compactIconLabel(icon, t) {
    return (
      (icon
        ? '<i class="' + _esc(icon) + '" aria-hidden="true"></i>'
        : _esc(t.compact_icon_auto)) +
      ' <span aria-hidden="true">&#9662;</span>'
    );
  }

  // One row per level: the level name and a pull-down whose entries are the
  // icons themselves (names only as tooltip).
  function _compactIconRowsHtml(levels, saved, t) {
    var html = '';
    levels.forEach(function (level) {
      var current = String((saved && saved[level.value]) || '');
      var preset = COMPACT_ICON_PRESETS.some(function (p) {
        return p[0] === current;
      });
      var selected = !current ? '' : preset ? current : '__custom__';
      html +=
        '<div class="mb-2 de-compact-icon-row" data-level="' +
        level.value +
        '"><div class="d-flex align-items-center gap-2" style="position:relative;">' +
        '<span class="flex-grow-1">' +
        _esc(level.name) +
        '</span><button type="button" class="btn btn-outline-secondary btn-sm de-compact-icon-toggle" aria-haspopup="true" style="min-width:4em;">' +
        _compactIconLabel(current, t) +
        '</button>' +
        '<div class="de-compact-icon-panel d-none" style="position:absolute;top:100%;right:0;z-index:1060;min-width:4em;width:max-content;max-height:260px;overflow-x:hidden;overflow-y:auto;padding:4px;margin-top:2px;border:1px solid rgba(128,128,128,.5);border-radius:6px;background:var(--bs-body-bg,#fff);box-shadow:0 4px 12px rgba(0,0,0,.35);">' +
        '<button type="button" class="btn btn-sm d-block w-100 text-center de-compact-icon-choice' +
        (selected === '' ? ' active' : '') +
        '" data-icon="">' +
        _esc(t.compact_icon_auto) +
        '</button>';
      COMPACT_ICON_PRESETS.forEach(function (p) {
        html +=
          '<button type="button" class="btn btn-sm d-block w-100 text-center de-compact-icon-choice' +
          (selected === p[0] ? ' active' : '') +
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
      html +=
        '<button type="button" class="btn btn-sm d-block w-100 text-center de-compact-icon-choice' +
        (selected === '__custom__' ? ' active' : '') +
        '" data-icon="__custom__" title="' +
        _esc(t.compact_icon_custom) +
        '" aria-label="' +
        _esc(t.compact_icon_custom) +
        '">&hellip;</button></div></div>' +
        '<input type="text" class="form-control form-control-sm mt-1 de-compact-icon-custom' +
        (selected === '__custom__' ? '' : ' d-none') +
        '" placeholder="fas fa-star" aria-label="' +
        _esc(t.compact_icon_custom) +
        '" value="' +
        (selected === '__custom__' ? _esc(current) : '') +
        '"><input type="hidden" class="de-compact-icon-value" value="' +
        _esc(selected) +
        '"></div>';
    });
    return html;
  }

  // Value chosen in one level row: a safe Font Awesome class string or ''.
  function _compactIconValue($row) {
    var value = String($row.find('.de-compact-icon-value').val() || '');
    if (value === '__custom__')
      value = String($row.find('.de-compact-icon-custom').val() || '').trim();
    return /^[A-Za-z0-9 _-]+$/.test(value) ? value : '';
  }

  // Sync the toggle button and the custom input of one level row.
  function _refreshCompactIconRow($row, t) {
    $row
      .find('.de-compact-icon-toggle')
      .html(_compactIconLabel(_compactIconValue($row), t));
    $row
      .find('.de-compact-icon-custom')
      .toggleClass(
        'd-none',
        String($row.find('.de-compact-icon-value').val()) !== '__custom__'
      );
  }

  function _esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function _parseWidth(value) {
    var width = parseInt(value, 10);
    if (!width) width = 3;
    return Math.max(1, Math.min(12, width));
  }

  /* Find the CONFIG.js block definition associated with a composite IDX. */
  function _getConfiguredBlockForCk(ck) {
    if (typeof blocks === 'undefined') return null;
    // The same Domoticz IDX may legitimately appear on several screens with
    // different presentation settings (for example Dial on one screen and a
    // normal block on another). Prefer the exact active-screen reference;
    // falling back to the first matching IDX would reapply another block's
    // stale Dial/Icon settings during an unrelated Device Editor save.
    var reference = deviceRefs[ck];
    if (
      reference &&
      blocks[reference] &&
      _toCompositeKey(blocks[reference]) === ck
    ) {
      return blocks[reference];
    }
    // A bare reference has no block of its own. Take the block of this
    // screen, never a Custom block or a block of another screen that merely
    // shares the idx.
    var screenBlock = _getConfiguredScreenBlockForCk(ck);
    if (screenBlock) return screenBlock;
    var keys = Object.keys(blocks);
    for (var i = 0; i < keys.length; i++) {
      if (
        _toCompositeKey(blocks[keys[i]]) === ck &&
        !_specialFromReference(keys[i]) &&
        !/^(?:screen\d+_)/.test(keys[i])
      ) {
        return blocks[keys[i]];
      }
    }
    return null;
  }

  // The column objects of the screen that is being edited (standby included).
  function _activeColumnObjects() {
    var result = [];
    if (typeof columns === 'undefined') return result;
    var standby = _activeScreenTarget() === 'standby';
    var seenKeys = {};
    function add(rawKey) {
      var key = String(rawKey);
      if (key === 'bar') return;
      if (standby) key = key.replace(/^standby/, '');
      if (seenKeys[key]) return;
      seenKeys[key] = true;
      var col =
        standby &&
        typeof columns_standby !== 'undefined' &&
        columns_standby[key]
          ? columns_standby[key]
          : columns[standby ? 'standby' + key : key];
      if (col && Array.isArray(col.blocks)) result.push(col);
    }
    _activeScreenDom()
      .find('[data-colindex]')
      .each(function () {
        add($(this).attr('data-colindex'));
      });
    if (standby && typeof columns_standby !== 'undefined' && columns_standby) {
      Object.keys(columns_standby).forEach(add);
    }
    return result;
  }

  // The configured block of a managed device on the active screen: the exact
  // reference first, then the columns of this screen only (the same device
  // may sit on other screens with another width or height).
  function _getConfiguredScreenBlockForCk(ck) {
    var reference = deviceRefs[ck];
    if (
      reference &&
      typeof blocks !== 'undefined' &&
      blocks[reference] &&
      _toCompositeKey(blocks[reference]) === ck
    ) {
      return blocks[reference];
    }
    var cols = _activeColumnObjects();
    for (var i = 0; i < cols.length; i++) {
      for (var j = 0; j < cols[i].blocks.length; j++) {
        var ref = cols[i].blocks[j];
        var block = null;
        var refCk = _toCompositeKey(ref);
        if (
          typeof ref === 'string' &&
          typeof blocks !== 'undefined' &&
          blocks[ref]
        ) {
          block = blocks[ref];
          if (!refCk) refCk = _toCompositeKey(block);
        } else if (typeof ref === 'object' && ref !== null) {
          block = ref;
        }
        if (refCk === ck && block) return block;
      }
    }
    return null;
  }

  function _getConfiguredWidthForCk(ck) {
    var block = _getConfiguredScreenBlockForCk(ck);
    return block && typeof block.width !== 'undefined'
      ? _parseWidth(block.width)
      : 3;
  }

  function _getConfiguredHeightForCk(ck) {
    var block = _getConfiguredScreenBlockForCk(ck);
    return block && typeof block.height !== 'undefined'
      ? _parseHeight(block.height)
      : null;
  }

  function _parseHeight(value) {
    var height = parseInt(value, 10);
    if (!(height > 0)) return null;
    return Math.max(50, Math.min(2000, Math.round(height / 10) * 10));
  }

  return {
    open: open,
    openConfig: openConfig,
    openLayoutConfig: openLayoutConfig,
    openSpecial: openSpecial,
    openCustom: openCustom,
    openMultiDevice: openMultiDevice,
    openGroup: openGroup,
    openCluster: openCluster,
    openHtmlBlock: openHtmlBlock,
    openIframe: openIframe,
    openCalendar: openCalendar,
    openPublicTransport: openPublicTransport,
    openTimegraph: openTimegraph,
    openXmltvguide: openXmltvguide,
    openCamera: openCamera,
    openNews: openNews,
    openF1: openF1,
    openTvgids: openTvgids,
    openFullykiosk: openFullykiosk,
    openCarstatus: openCarstatus,
    openWeatherinfo: openWeatherinfo,
    openCar: openCar,
    openMower: openMower,
    openHomeconnect: openHomeconnect,
    openToon: openToon,
    openGraph: openGraph,
    openLms: openLms,
    openSlideButton: openSlideButton,
    addSeparator: addSeparator,
  };
})();

//# sourceURL=js/deviceeditor.js
