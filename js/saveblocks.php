<?php
require_once(__DIR__ . '/../vendor/dashticz/security.php');
require_once(__DIR__ . '/configwriter.php');

// Toon and Mower blocks: the source is 'domoticz' (the devices of Domoticz) or
// 'dashticz' (the widget asks the Toon or Husqvarna itself, with the settings
// of the block; vendor/dashticz/toon and vendor/dashticz/husqvarna).
function dashticz_validate_source_fields($customFields, $prefix)
{
    if (isset($customFields[$prefix . 'source'])
        && !in_array($customFields[$prefix . 'source'], array('domoticz', 'dashticz'), true)) {
        dashticz_json_error(400, 'Choose a valid data source.');
    }
    $numbers = $prefix === 'toon'
        ? array('port' => array(1, 65535), 'poll' => array(5, 600))
        : array('poll' => array(1, 60), 'start' => array(1, 1440));
    foreach ($numbers as $field => $range) {
        $key = $prefix . $field;
        if (isset($customFields[$key])
            && (!is_numeric($customFields[$key])
                || (float) $customFields[$key] < $range[0]
                || (float) $customFields[$key] > $range[1])) {
            dashticz_json_error(400, 'Enter a valid number for the ' . $prefix . ' settings.');
        }
    }
    if ($prefix === 'toon') {
        if (isset($customFields['toontype'])
            && !in_array($customFields['toontype'], array('toon', 'thermostat', 'pellet', 'heatit'), true)) {
            dashticz_json_error(400, 'Choose a valid type for the Toon widget.');
        }
        foreach (array('room', 'setpoint', 'humidity', 'boiler', 'modulation', 'power', 'status', 'level', 'exhaust', 'fuel', 'floor', 'climate', 'state', 'usage') as $field) {
            $key = 'toon' . $field;
            if (isset($customFields[$key])
                && $customFields[$key] !== ''
                && (!(is_string($customFields[$key]) || is_int($customFields[$key]))
                    || !preg_match('/^[0-9]{1,9}$/', (string) $customFields[$key]))) {
                dashticz_json_error(400, 'Enter a valid Domoticz idx for the devices of the widget.');
            }
        }
    }
    $texts = $prefix === 'toon'
        ? array('host' => '/^[A-Za-z0-9.\-_:\[\]]{1,253}$/')
        : array('clientid' => '/^[A-Za-z0-9._-]{1,100}$/', 'clientsecret' => '/^.{1,200}$/', 'name' => '/^.{1,100}$/');
    foreach ($texts as $field => $pattern) {
        $key = $prefix . $field;
        if (isset($customFields[$key])
            && $customFields[$key] !== ''
            && (!is_string($customFields[$key])
                || !preg_match($pattern, $field === 'host' ? dashticz_normalize_host_input($customFields[$key]) : $customFields[$key]))) {
            dashticz_json_error(400, 'Enter valid settings for the ' . $prefix . ' widget.');
        }
    }
}

function _validate_custom_device_value($value, $depth = 0)
{
    if ($depth > 4) {
        return false;
    }
    if (is_string($value)) {
        return strlen($value) <= 4096;
    }
    if (is_int($value) || is_float($value) || is_bool($value) || $value === null) {
        return true;
    }
    if (is_object($value)) {
        $value = get_object_vars($value);
    }
    if (!is_array($value) || count($value) > 100) {
        return false;
    }
    foreach ($value as $nestedKey => $nestedValue) {
        if (is_string($nestedKey)
            && (strlen($nestedKey) > 100 || preg_match('/[\x00-\x1F]/', $nestedKey))
        ) {
            return false;
        }
        if (!_validate_custom_device_value($nestedValue, $depth + 1)) {
            return false;
        }
    }
    return true;
}

/** Last update as sent by the editor: true/false, or null when the editor
 * left it out because the block has no last_update of its own and the user
 * did not change it - it then keeps following the global
 * settings['last_update'] (see configwriter.php). */
function _dashticz_editor_last_update($entry)
{
    return is_array($entry) && array_key_exists('last_update', $entry)
        ? !empty($entry['last_update'])
        : null;
}

/** The Device Editor's Dial checkbox is the only supported way to set a
 * block's type; 'type' itself stays a reserved/rejected custom field. */
function _dashticz_editor_block_type($entry)
{
    return (is_array($entry) && isset($entry['type']) && $entry['type'] === 'dial')
        ? 'dial'
        : null;
}

function _normalise_custom_device_fields($entry)
{
    if (!is_array($entry) || !isset($entry['custom_fields'])) {
        return [];
    }
    if (!is_array($entry['custom_fields']) || count($entry['custom_fields']) > 50) {
        dashticz_json_error(400, 'custom_fields must contain at most 50 fields.');
    }
    $protectedFields = [
        'type', 'id', 'key', 'kind', 'width', 'height', 'grid', 'idx', 'subidx',
        'title', 'icon', 'hide_data', 'last_update', 'switch', 'hide_title',
        'text_alignment', 'text_align', 'custom_fields',
        '__proto__', 'prototype', 'constructor',
    ];
    if (isset($entry['kind']) && $entry['kind'] === 'slidebutton') {
        // The target screen and the button key are validated for the block itself.
        $protectedFields = array_merge($protectedFields, ['slide', 'button_key']);
    }
    if (isset($entry['kind']) && $entry['kind'] === 'lms') {
        // These are validated for the LMS block itself.
        $protectedFields = array_merge(
            $protectedFields,
            ['server', 'port', 'username', 'password', 'player', 'refresh', 'layout', 'visualizer',
                'visualizer_speed', 'visualizer_brightness', 'visualizer_bars', 'visualizer_colors']
        );
    }
    $customFields = [];
    $seen = [];
    foreach ($entry['custom_fields'] as $field => $value) {
        $fieldKey = is_string($field) ? strtolower($field) : '';
        if (!is_string($field)
            || !preg_match('/^[A-Za-z_$][A-Za-z0-9_$]*$/D', $field)
            || in_array($fieldKey, $protectedFields, true)
            || stripos($field, '_dashticz') === 0
        ) {
            dashticz_json_error(400, 'Invalid or reserved custom device field.');
        }
        if (isset($seen[$fieldKey])) {
            dashticz_json_error(400, 'Duplicate custom device field.');
        }
        $value = configwriter_restore_editor_value($value);
        if (!_validate_custom_device_value($value)) {
            dashticz_json_error(400, 'Invalid custom device field value.');
        }
        $seen[$fieldKey] = true;
        $customFields[$field] = $value;
    }
    if (strlen(json_encode($customFields)) > 32768) {
        dashticz_json_error(400, 'Custom device fields are too large.');
    }
    return $customFields;
}

/* Special-block kinds recognized by the Device Editor's own quick-add
   popups (js/deviceeditor.js), centralized here instead of repeating the
   list at every call site below - adding another repeatable special
   (see the iframe/calendar/publictransport/timegraph/xmltvguide entries
   for the pattern) then only touches one array per list, and js/
   configwriter.php's matching per-kind $props branch. 'slidebutton' is
   checked separately below (its own key pattern differs from every
   other kind here). */
$specialBlockKinds = dashticz_widget_kinds('saved');
// Kinds whose title is optional (blank is fine) rather than required.
$titleOptionalBlockKinds = array_merge(dashticz_widget_kinds('titleOptional'), ['slidebutton']);

dashticz_require_same_origin();
dashticz_require_csrf();

if (!isset($_SERVER['REQUEST_METHOD']) || $_SERVER['REQUEST_METHOD'] !== 'POST') {
    dashticz_json_error(405, 'Only POST requests are allowed.');
}

$rawBody = dashticz_read_request_body();
if ($rawBody === false) {
    dashticz_json_error(400, 'Unable to read request body.');
}

$data = json_decode($rawBody, true);
if (json_last_error() !== JSON_ERROR_NONE || !is_array($data) || !array_key_exists('devices', $data)) {
    dashticz_json_error(400, 'Invalid request body.');
}

configwriter_set_log_names(isset($data['logNames']) ? $data['logNames'] : null);

if (!is_array($data['devices'])) {
    dashticz_json_error(400, 'Invalid devices list.');
}

$devices = [];
foreach ($data['devices'] as $entry) {
    if (is_array($entry)
        && isset($entry['ref'])
        && !isset($entry['kind'])
        && !isset($entry['idx'])
    ) {
        /* Reference only: the classic Layout Editor moves or resizes a block
         * that is already defined in CONFIG.js. Its definition stays exactly
         * as it is; only its place in the layout changes. */
        if (!is_string($entry['ref'])
            || !preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/D', $entry['ref'])
        ) {
            dashticz_json_error(400, 'Invalid block reference.');
        }
        $refWidth = isset($entry['width']) ? (int)$entry['width'] : 3;
        $refHeight = null;
        if (array_key_exists('height', $entry) && $entry['height'] !== null && $entry['height'] !== '') {
            $refHeight = max(50, min(2000, (int)(round((int)$entry['height'] / 10) * 10)));
        }
        $devices[] = [
            'isRef' => true,
            'key' => $entry['ref'],
            'width' => max(1, min(12, $refWidth)),
            'height' => $refHeight,
        ];
        continue;
    }
    $customFields = _normalise_custom_device_fields($entry);
    if (is_array($entry)
        && isset($entry['kind'])
        && (
            in_array($entry['kind'], $specialBlockKinds, true)
            || $entry['kind'] === 'slidebutton'
        )
    ) {
        /* Helper/custom entries are managed by the Device Editor but are not
         selected from the normal Domoticz device list. Keep their explicit key. */
        $kind = $entry['kind'];
        if ($kind === 'dummy') {
            $keyPattern = '/^dummyblock_\d+$/D';
        } elseif ($kind === 'title') {
            // Existing hand-written blocktitle keys remain editable; new
            // separators still use the editor-generated Title_N convention.
            // Same pattern as savelayout.php and savegridlayout.php: a key they
            // would refuse must fail here, before anything is written.
            $keyPattern = '/^[A-Za-z_][A-Za-z0-9_]*$/D';
        } else {
            // Same pattern as savelayout.php and savegridlayout.php: a key they
            // would refuse must fail here, before anything is written.
            $keyPattern = '/^[A-Za-z_][A-Za-z0-9_]*$/D';
        }
        if (!isset($entry['key'])
            || !is_string($entry['key'])
            || !preg_match($keyPattern, $entry['key'])
        ) {
            dashticz_json_error(400, 'Invalid special block key.');
        }
        $title = isset($entry['title']) && is_string($entry['title'])
            ? configwriter_cut_bytes(trim($entry['title']), 100)
            : '';
        if ($title === '' && !in_array($kind, $titleOptionalBlockKinds, true)) {
            dashticz_json_error(400, 'A special block title is required.');
        }
        // The default width of a kind is in js/widgets.json.
        $defaultWidth = dashticz_widget_default_width($kind);
        $width = isset($entry['width']) ? (int)$entry['width'] : $defaultWidth;
        $width = max(1, min(12, $width));
        $height = $kind === 'title' ? 120 : null;
        if (array_key_exists('height', $entry) && $entry['height'] !== null && $entry['height'] !== '') {
            $height = max(50, min(2000, (int)(round((int)$entry['height'] / 10) * 10)));
        }
        $idx = null;
        $icon = null;
        $hideData = false;
        $lastUpdate = false;
        $switch = false;
        $type = null;
        if ($kind === 'dummy' || $kind === 'custom') {
            // A Custom device may also reference a Domoticz user variable via
            // a 'v<idx>' string (see js/domoticz-api.js's _setAllVariables()
            // and docs/blocks/domoticzblocks.rst), one sub-device of a
            // multi-value device via '<idx>_<subidx>' (e.g. '274_1', #1309)
            // or a Domoticz group/scene via 's<idx>' - a Dummy device has no
            // Domoticz backing, so it stays a plain positive integer.
            $isStringIdx = $kind === 'custom'
                && isset($entry['idx'])
                && is_string($entry['idx'])
                && preg_match('/^(?:v\d+|s[1-9]\d*|[1-9]\d*_[1-9]\d*)$/', $entry['idx']);
            if (
                !$isStringIdx
                && (!isset($entry['idx']) || !is_int($entry['idx']) || $entry['idx'] < 1)
            ) {
                dashticz_json_error(
                    400,
                    $kind === 'dummy'
                        ? 'A dummy block requires a positive integer idx.'
                        : 'A custom device requires a positive integer idx, a v<idx> variable, an s<idx> group/scene or an <idx>_<subidx> sub-device reference.'
                );
            }
            $idx = $entry['idx'];
            $icon = array_key_exists('icon', $entry) && is_string($entry['icon'])
                ? configwriter_cut_bytes($entry['icon'], 100)
                : null;
            $hideData = !empty($entry['hide_data']);
            $lastUpdate = _dashticz_editor_last_update($entry);
            $switch = !empty($entry['switch']);
            $type = _dashticz_editor_block_type($entry);
        } elseif ($kind === 'title') {
            // A separator/title bar has no data value or idx, but it can still
            // show a leading icon like any other block.
            $icon = array_key_exists('icon', $entry) && is_string($entry['icon'])
                ? configwriter_cut_bytes($entry['icon'], 100)
                : null;
        } elseif (in_array($kind, dashticz_widget_kinds('simpleIconPayload'), true)) {
            // Only Icon and Last update apply to these twelve (no Data/Switch/
            // Dial - see js/deviceeditor.js's _quickOptionsHtml()).
            $icon = array_key_exists('icon', $entry) && is_string($entry['icon'])
                ? configwriter_cut_bytes($entry['icon'], 100)
                : null;
            $lastUpdate = _dashticz_editor_last_update($entry);
            if ($kind === 'group') {
                // A Group's idx (the Domoticz group/scene whose devices are
                // grouped) is optional - custom_fields.devices below can list
                // plain device ids instead. When given it must be a positive
                // integer or the documented 's<idx>' form (docs/blocks/specials/
                // group.rst), which is kept as written: elsewhere a bare number
                // means a device idx.
                if (isset($entry['idx']) && $entry['idx'] !== null && $entry['idx'] !== '') {
                    $isSceneIdx = is_string($entry['idx'])
                        && preg_match('/^s[1-9]\d*$/', $entry['idx']);
                    if (!$isSceneIdx && (!is_int($entry['idx']) || $entry['idx'] < 1)) {
                        dashticz_json_error(400, 'A group idx must be a positive integer or s<idx>.');
                    }
                    $idx = $entry['idx'];
                }
                $hasDevices = isset($customFields['devices'])
                    && is_array($customFields['devices'])
                    && count($customFields['devices']) > 0;
                if ($idx === null && !$hasDevices) {
                    dashticz_json_error(400, 'A group block requires an idx or at least one device.');
                }
            } elseif ($kind === 'html') {
                // htmlfile is otherwise just another custom field (see
                // _normalise_custom_device_fields() above), but this block
                // renders nothing at all without one, so it is required here.
                if (
                    !isset($customFields['htmlfile'])
                    || !is_string($customFields['htmlfile'])
                    || strpos($customFields['htmlfile'], '..') !== false
                    || !preg_match('/^[A-Za-z0-9_\-.\/ ]+\.html?$/i', $customFields['htmlfile'])
                ) {
                    dashticz_json_error(400, 'Enter a valid html filename (relative to custom/).');
                }
            } elseif ($kind === 'iframe') {
                // frameurl is otherwise just another custom field (see
                // _normalise_custom_device_fields() above), but this block
                // renders nothing at all without one, so it is required here -
                // same reasoning as html's htmlfile requirement above.
                if (
                    !isset($customFields['frameurl'])
                    || !is_string($customFields['frameurl'])
                    || trim($customFields['frameurl']) === ''
                    || strlen($customFields['frameurl']) > 2048
                ) {
                    dashticz_json_error(400, 'Enter a valid iFrame URL.');
                }
            } elseif ($kind === 'calendar') {
                // icalurl is otherwise just another custom field (see
                // _normalise_custom_device_fields() above), but this block
                // renders nothing at all without one, so it is required here -
                // same reasoning as html's htmlfile requirement above. A
                // single calendar keeps icalurl as a plain URL string
                // (unchanged); the quick-add popup's "+" button
                // (js/deviceeditor.js) turns it into a name -> {ics, color}
                // object once a second calendar is added - same shape and
                // validation as the Widgets catalog's own multi-source
                // 'calendar' widget (js/savewidgets.php), reused here.
                $icalurl = isset($customFields['icalurl']) ? $customFields['icalurl'] : null;
                if (is_string($icalurl)) {
                    if (trim($icalurl) === '' || strlen($icalurl) > 2048) {
                        dashticz_json_error(400, 'Enter a valid calendar (ICS) URL.');
                    }
                } elseif (is_array($icalurl) && count($icalurl) > 0 && count($icalurl) <= 20) {
                    foreach ($icalurl as $calName => $source) {
                        // json_decode() turns a name like "1" into an integer key.
                        $calName = (string)$calName;
                        if ($calName === '' || strlen($calName) > 100 ||
                            preg_match('/[\x00-\x1F]/', $calName) ||
                            in_array(strtolower($calName), ['__proto__', 'prototype', 'constructor'], true)) {
                            dashticz_json_error(400, 'Each calendar requires a valid unique name.');
                        }
                        if (!is_array($source)) {
                            dashticz_json_error(400, 'Each calendar requires valid settings.');
                        }
                        $ics = isset($source['ics']) && is_string($source['ics'])
                            ? trim($source['ics'])
                            : '';
                        if ($ics === '' || strlen($ics) > 2048 || !preg_match('#^(?:https?|webcal)://[^\s]+$#i', $ics)) {
                            dashticz_json_error(400, 'Calendar ' . $calName . ' requires a valid http(s) ICS URL.');
                        }
                        $color = isset($source['color']) && is_string($source['color'])
                            ? trim($source['color'])
                            : 'white';
                        if ($color === '' || strlen($color) > 64 ||
                            !preg_match('/^(?:#[0-9A-Fa-f]{3,8}|[A-Za-z][A-Za-z0-9-]{0,31}|rgba?\([0-9.,%\s]+\)|hsla?\([0-9.,%\s]+\))$/', $color)) {
                            dashticz_json_error(400, 'Calendar ' . $calName . ' requires a valid color.');
                        }
                    }
                } else {
                    dashticz_json_error(400, 'Enter a valid calendar (ICS) URL.');
                }
            } elseif ($kind === 'publictransport') {
                // station/tpc are otherwise just other custom fields (see
                // _normalise_custom_device_fields() above), but this block
                // renders nothing at all without at least one of them, so
                // at least one is required here - same reasoning as html's
                // htmlfile requirement above.
                $hasStation = isset($customFields['station'])
                    && is_string($customFields['station'])
                    && trim($customFields['station']) !== '';
                $hasTpc = isset($customFields['tpc'])
                    && is_string($customFields['tpc'])
                    && trim($customFields['tpc']) !== '';
                if (!$hasStation && !$hasTpc) {
                    dashticz_json_error(400, 'Enter a station or a tpc code.');
                }
            } elseif ($kind === 'xmltvguide') {
                // xmltvurl is otherwise just another custom field (see
                // _normalise_custom_device_fields() above), but this block
                // renders nothing at all without one, so it is required here -
                // same reasoning as html's htmlfile requirement above.
                if (
                    !isset($customFields['xmltvurl'])
                    || !is_string($customFields['xmltvurl'])
                    || trim($customFields['xmltvurl']) === ''
                    || strlen($customFields['xmltvurl']) > 2048
                ) {
                    dashticz_json_error(400, 'Enter a valid TV Guide (XMLTV) URL.');
                }
            } elseif ($kind === 'camera') {
                // imageUrl is otherwise just another custom field (see
                // _normalise_custom_device_fields() above), but this block
                // renders nothing at all without one, so it is required here -
                // same reasoning as html's htmlfile requirement above.
                // videoUrl (MJPEG) is optional, same as the Widgets catalog's
                // own singleton camera config.
                if (
                    !isset($customFields['imageUrl'])
                    || !is_string($customFields['imageUrl'])
                    || trim($customFields['imageUrl']) === ''
                    || strlen($customFields['imageUrl']) > 2048
                ) {
                    dashticz_json_error(400, 'Enter a valid camera image URL.');
                }
            } elseif ($kind === 'news') {
                // feed is otherwise just another custom field (see
                // _normalise_custom_device_fields() above), but this block
                // renders nothing at all without one, so it is required here -
                // same reasoning as html's htmlfile requirement above.
                if (
                    !isset($customFields['feed'])
                    || !is_string($customFields['feed'])
                    || trim($customFields['feed']) === ''
                    || strlen($customFields['feed']) > 2048
                ) {
                    dashticz_json_error(400, 'Enter a valid news feed URL.');
                }
            } elseif ($kind === 'f1') {
                // f1mode is otherwise just another custom field (see
                // _normalise_custom_device_fields() above), but
                // js/components/f1.js dispatches on it, so it is required
                // here. The URLs are fetched server-side by
                // vendor/dashticz/f1/index.php, which only accepts public
                // https addresses; reject anything else already here.
                if (!isset($customFields['f1mode']) || !in_array($customFields['f1mode'], ['next', 'all'], true)) {
                    dashticz_json_error(400, 'An F1 block requires a mode.');
                }
                foreach (['f1urlen', 'f1urlnl'] as $f1UrlField) {
                    if (isset($customFields[$f1UrlField])
                        && (!is_string($customFields[$f1UrlField])
                            || !preg_match('#^https://\S+$#i', $customFields[$f1UrlField])
                            || strlen($customFields[$f1UrlField]) > 2048)) {
                        dashticz_json_error(400, 'Enter a valid F1 calendar URL.');
                    }
                }
            } elseif ($kind === 'fullykiosk') {
                // fullymode is otherwise just another custom field, but
                // js/components/fullykiosk.js dispatches on it, so it is
                // required here. The host is only used by
                // vendor/dashticz/fullykiosk/index.php; reject anything that
                // is not a plain host name or address already here.
                if (!isset($customFields['fullymode']) || $customFields['fullymode'] !== 'charge') {
                    dashticz_json_error(400, 'A Fully Kiosk block requires a mode.');
                }
                if (isset($customFields['fullyhost'])
                    && (!is_string($customFields['fullyhost'])
                        || ($customFields['fullyhost'] !== ''
                            && !preg_match('/^[A-Za-z0-9.\-_:\[\]]{1,253}$/', dashticz_normalize_host_input($customFields['fullyhost']))))) {
                    dashticz_json_error(400, 'Enter a valid host for the Fully Kiosk tablet.');
                }
                if (isset($customFields['fullyswitch'])
                    && !preg_match('/^\d{1,9}$/', (string) $customFields['fullyswitch'])) {
                    dashticz_json_error(400, 'Choose a valid Domoticz switch for the Fully Kiosk charger.');
                }
            } elseif ($kind === 'carstatus') {
                // csmode is otherwise just another custom field, but
                // js/components/carstatus.js dispatches on it, so it is required
                // here. Every device option is a Domoticz idx.
                if (!isset($customFields['csmode']) || $customFields['csmode'] !== 'status') {
                    dashticz_json_error(400, 'A Car block requires a mode.');
                }
                foreach (['door', 'windows', 'mileage', 'charging', 'chargetime', 'battery', 'driving', 'home'] as $csField) {
                    if (isset($customFields['cs' . $csField])
                        && !preg_match('/^\d{1,9}$/', (string) $customFields['cs' . $csField])) {
                        dashticz_json_error(400, 'Choose a valid Domoticz device for the Car block.');
                    }
                }
            } elseif ($kind === 'weatherinfo') {
                // wimode is otherwise just another custom field, but
                // js/components/weatherinfo.js dispatches on it, so it is
                // required here. The location is only used for Buienradar, by
                // vendor/dashticz/weatherinfo/index.php, so it
                // must be empty or a number within range.
                if (!isset($customFields['wimode']) || $customFields['wimode'] !== 'forecast') {
                    dashticz_json_error(400, 'A Weather Info block requires a mode.');
                }
                foreach (array('wilat' => 90, 'wilon' => 180) as $wiField => $wiLimit) {
                    if (isset($customFields[$wiField])
                        && $customFields[$wiField] !== ''
                        && (!is_numeric($customFields[$wiField]) || abs((float) $customFields[$wiField]) > $wiLimit)) {
                        dashticz_json_error(400, 'Enter a valid latitude and longitude for the Weather Info block.');
                    }
                }
            } elseif ($kind === 'toon') {
                // toonmode is otherwise just another custom field, but
                // js/components/toon.js dispatches on it, so it is required.
                if (!isset($customFields['toonmode']) || $customFields['toonmode'] !== 'info') {
                    dashticz_json_error(400, 'A Toon block requires a mode.');
                }
                dashticz_validate_source_fields($customFields, 'toon');
            } elseif ($kind === 'homeconnect') {
                // hcmode is otherwise just another custom field, but
                // js/components/homeconnect.js dispatches on it, so it is required.
                if (!isset($customFields['hcmode']) || $customFields['hcmode'] !== 'appliances') {
                    dashticz_json_error(400, 'A Home Connect block requires a mode.');
                }
                if (isset($customFields['hchardware'])
                    && (!is_string($customFields['hchardware']) || strlen($customFields['hchardware']) > 100)) {
                    dashticz_json_error(400, 'Enter a valid hardware name for the Home Connect block.');
                }
                if (isset($customFields['hcip'])
                    && $customFields['hcip'] !== ''
                    && (!is_string($customFields['hcip'])
                        || strlen($customFields['hcip']) > 100
                        || !preg_match('/^(https?:\/\/)?[A-Za-z0-9.\-_]+(:\d{1,5})?\/?$/', $customFields['hcip']))) {
                    dashticz_json_error(400, 'Enter a valid IP address or host for the Home Connect block.');
                }
                if (isset($customFields['hcport'])
                    && $customFields['hcport'] !== ''
                    && (!is_numeric($customFields['hcport'])
                        || (float) $customFields['hcport'] < 1
                        || (float) $customFields['hcport'] > 65535)) {
                    dashticz_json_error(400, 'Enter a valid port for the Home Connect block.');
                }
                if (isset($customFields['hcfontsize'])
                    && $customFields['hcfontsize'] !== ''
                    && (!is_numeric($customFields['hcfontsize'])
                        || (float) $customFields['hcfontsize'] < 8
                        || (float) $customFields['hcfontsize'] > 60)) {
                    dashticz_json_error(400, 'Enter a font size between 8 and 60 for the Home Connect block.');
                }
                if (isset($customFields['hcvalign'])
                    && !in_array($customFields['hcvalign'], ['top', 'middle', 'bottom'], true)) {
                    dashticz_json_error(400, 'Choose top, middle or bottom for the Home Connect block alignment.');
                }
            } elseif ($kind === 'mower') {
                // mowermode is otherwise just another custom field, but
                // js/components/mower.js dispatches on it, so it is required.
                if (!isset($customFields['mowermode']) || $customFields['mowermode'] !== 'info') {
                    dashticz_json_error(400, 'A Mower block requires a mode.');
                }
                dashticz_validate_source_fields($customFields, 'mower');
            } elseif ($kind === 'car') {
                // carmode is otherwise just another custom field, but
                // js/components/car.js dispatches on it, so it is required
                // here. The car fields are Domoticz idx numbers.
                if (!isset($customFields['carmode']) || $customFields['carmode'] !== 'info') {
                    dashticz_json_error(400, 'A Car info block requires a mode.');
                }
                if (isset($customFields['carimage'])
                    && (!is_string($customFields['carimage'])
                        || !preg_match('/^[A-Za-z0-9 _.\/-]{1,100}$/', $customFields['carimage'])
                        || strpos($customFields['carimage'], '..') !== false)) {
                    dashticz_json_error(400, 'Choose a valid car image.');
                }
                foreach (['fl', 'fr', 'rl', 'rr', 'soc', 'range', 'charging', 'lock', 'doors', 'windows'] as $carField) {
                    if (isset($customFields['car' . $carField])
                        && !preg_match('/^\d{1,9}$/', (string) $customFields['car' . $carField])) {
                        dashticz_json_error(400, 'Choose a valid Domoticz device for the Car info block.');
                    }
                }
            } elseif ($kind === 'tvgids') {
                // tvgids (the channel list) is otherwise just another custom
                // field, but js/components/tvgids.js dispatches on it, so it
                // is required here: channel ids as in
                // vendor/dashticz/tvgids/channels.json, comma separated.
                if (!isset($customFields['tvgids'])
                    || !is_string($customFields['tvgids'])
                    || !preg_match('/^[a-z0-9_]{1,40}(,[a-z0-9_]{1,40}){0,49}$/', $customFields['tvgids'])
                ) {
                    dashticz_json_error(400, 'Choose the TV channels of the TVgids block.');
                }
            } elseif ($kind === 'graph') {
                // devices is otherwise just another custom field (see
                // _normalise_custom_device_fields() above), but this block
                // (js/components/graph.js) renders nothing at all without a
                // non-empty devices array - same reasoning as html's
                // htmlfile requirement above. Every entry must be a
                // positive integer Domoticz device idx.
                $graphDevices = isset($customFields['devices']) ? $customFields['devices'] : null;
                if (!is_array($graphDevices) || count($graphDevices) === 0) {
                    dashticz_json_error(400, 'A graph block requires at least one device.');
                }
                foreach ($graphDevices as $graphDeviceIdx) {
                    if (!is_int($graphDeviceIdx) || $graphDeviceIdx < 1) {
                        dashticz_json_error(400, 'A graph block requires positive integer device idx values.');
                    }
                }
            } elseif ($kind === 'cluster') {
                // devices is otherwise just another custom field (see
                // _normalise_custom_device_fields() above), but this block
                // (js/components/cluster.js) renders nothing at all without
                // a non-empty devices array - same requirement as graph's
                // above, and the same reasoning as html's htmlfile
                // requirement further up. Every entry must be a positive
                // integer Domoticz device idx.
                $clusterDevices = isset($customFields['devices']) ? $customFields['devices'] : null;
                if (!is_array($clusterDevices) || count($clusterDevices) === 0) {
                    dashticz_json_error(400, 'A cluster block requires at least one device.');
                }
                foreach ($clusterDevices as $clusterDeviceIdx) {
                    if (!is_int($clusterDeviceIdx) || $clusterDeviceIdx < 1) {
                        dashticz_json_error(400, 'A cluster block requires positive integer device idx values.');
                    }
                }
                // usage (optional): maps a switch's own idx to a companion
                // consumption device's idx (js/components/cluster.js reads
                // it to show that device's wattage next to the row). Each
                // key must be one of this block's own devices, and each
                // value a positive integer idx.
                if (isset($customFields['usage'])) {
                    $clusterUsage = $customFields['usage'];
                    if (is_object($clusterUsage)) {
                        $clusterUsage = get_object_vars($clusterUsage);
                    }
                    if (!is_array($clusterUsage)) {
                        dashticz_json_error(400, 'A cluster block\'s usage map must be an object.');
                    }
                    $clusterDeviceIdxSet = array_flip(array_map('strval', $clusterDevices));
                    foreach ($clusterUsage as $clusterUsageKey => $clusterUsageIdx) {
                        if (!isset($clusterDeviceIdxSet[(string)$clusterUsageKey])) {
                            dashticz_json_error(400, 'A cluster block\'s usage map key must be one of its own devices.');
                        }
                        if (!is_int($clusterUsageIdx) || $clusterUsageIdx < 1) {
                            dashticz_json_error(400, 'A cluster block\'s usage map values must be positive integer device idx values.');
                        }
                    }
                }
                // mode (optional): 'temperature' switches every row from a
                // toggle to a plain .Temp reading, 'other' to the device's
                // own Data value (js/components/cluster.js); absent means
                // the default switch rows. The only values
                // js/deviceeditor.js's Cluster popups ever send.
                if (isset($customFields['mode']) && $customFields['mode'] !== 'temperature' && $customFields['mode'] !== 'other') {
                    dashticz_json_error(400, 'A cluster block\'s mode must be \'temperature\' or \'other\' if set.');
                }
                // titles (optional): overrides a row's displayed name
                // (js/components/cluster.js falls back to the device's own
                // Name when absent). Same shape/reasoning as usage above -
                // each key must be one of this block's own devices, each
                // value a non-empty string.
                if (isset($customFields['titles'])) {
                    $clusterTitles = $customFields['titles'];
                    if (is_object($clusterTitles)) {
                        $clusterTitles = get_object_vars($clusterTitles);
                    }
                    if (!is_array($clusterTitles)) {
                        dashticz_json_error(400, 'A cluster block\'s titles map must be an object.');
                    }
                    $clusterDeviceIdxSet = array_flip(array_map('strval', $clusterDevices));
                    foreach ($clusterTitles as $clusterTitleKey => $clusterTitleValue) {
                        if (!isset($clusterDeviceIdxSet[(string)$clusterTitleKey])) {
                            dashticz_json_error(400, 'A cluster block\'s titles map key must be one of its own devices.');
                        }
                        if (!is_string($clusterTitleValue) || $clusterTitleValue === '') {
                            dashticz_json_error(400, 'A cluster block\'s titles map values must be non-empty strings.');
                        }
                    }
                }
                // switchScale (optional): resizes the switch toggle
                // (js/components/cluster.js sets --cluster-switch-scale
                // from it, read by css/creative.css's .cluster-row-switch).
                // Absent means the default size; js/deviceeditor.js's own
                // input already clamps to this same 0.3-3 range, but that's
                // client-side only.
                if (isset($customFields['switchScale'])) {
                    $clusterSwitchScale = $customFields['switchScale'];
                    if (!is_int($clusterSwitchScale) && !is_float($clusterSwitchScale)) {
                        dashticz_json_error(400, 'A cluster block\'s switchScale must be a number.');
                    }
                    if ($clusterSwitchScale < 0.3 || $clusterSwitchScale > 3) {
                        dashticz_json_error(400, 'A cluster block\'s switchScale must be between 0.3 and 3.');
                    }
                }
                // icons (optional): per-row icon shown in front of the name
                // (js/components/cluster.js). Same shape as titles: a map
                // from one of the cluster's own device idx values to 'auto'
                // or a Font Awesome class string.
                if (isset($customFields['icons'])) {
                    $clusterIcons = $customFields['icons'];
                    if (is_object($clusterIcons)) {
                        $clusterIcons = get_object_vars($clusterIcons);
                    }
                    if (!is_array($clusterIcons)) {
                        dashticz_json_error(400, 'A cluster block\'s icons map must be an object.');
                    }
                    $clusterDeviceIdxSet = array_flip(array_map('strval', $clusterDevices));
                    foreach ($clusterIcons as $clusterIconKey => $clusterIconValue) {
                        if (!isset($clusterDeviceIdxSet[(string)$clusterIconKey])) {
                            dashticz_json_error(400, 'A cluster block\'s icons map key must be one of its own devices.');
                        }
                        if (!is_string($clusterIconValue) || !preg_match('/^[A-Za-z0-9 _-]{1,60}$/', $clusterIconValue)) {
                            dashticz_json_error(400, 'A cluster block\'s icons map values must be Font Awesome class names.');
                        }
                    }
                }
                // fontSize (optional): font size of the whole cluster in pixels
                // (js/components/cluster.js sets --font-device-title from it).
                // Absent means the default size.
                if (isset($customFields['fontSize'])) {
                    $clusterFontSize = $customFields['fontSize'];
                    if (!is_int($clusterFontSize)) {
                        dashticz_json_error(400, 'A cluster block\'s fontSize must be a whole number.');
                    }
                    if ($clusterFontSize < 8 || $clusterFontSize > 60) {
                        dashticz_json_error(400, 'A cluster block\'s fontSize must be between 8 and 60.');
                    }
                }
            }
        } elseif ($kind === 'timegraph') {
            // Only Icon and Last update apply (no Data/Switch/Dial - see
            // js/deviceeditor.js's _quickOptionsHtml()), but unlike
            // Group/HTML/iFrame/Calendar/Public transport above, the
            // graphed device idx is required (js/components/timegraph.js
            // has no useful default without one).
            if (!isset($entry['idx']) || !is_int($entry['idx']) || $entry['idx'] < 1) {
                dashticz_json_error(400, 'A timegraph block requires a positive integer idx.');
            }
            $idx = $entry['idx'];
            $icon = array_key_exists('icon', $entry) && is_string($entry['icon'])
                ? configwriter_cut_bytes($entry['icon'], 100)
                : null;
            $lastUpdate = _dashticz_editor_last_update($entry);
        } elseif ($kind === 'lms') {
            // Icon defaults off (js/deviceeditor.js's Lyrion Music Server popup
            // uses the cover artwork as its visual, like an HTML Block), but is
            // still available like every other special block.
            $icon = array_key_exists('icon', $entry) && is_string($entry['icon'])
                ? configwriter_cut_bytes($entry['icon'], 100)
                : null;
        }
        $lmsServer = null;
        $lmsPort = null;
        $lmsUsername = null;
        $lmsPassword = null;
        $lmsPlayer = null;
        $lmsRefresh = null;
        $lmsHideWhenOff = false;
        $lmsLayout = 1;
        $lmsVisualizer = null;
        $lmsVisualizerOptions = [];
        $lmsTitleSize = null;
        $lmsTitleColor = null;
        $lmsArtistSize = null;
        $lmsArtistColor = null;
        $lmsStationSize = null;
        $lmsStationColor = null;
        if ($kind === 'lms') {
            $lmsServer = isset($entry['server']) && is_string($entry['server'])
                ? dashticz_normalize_host_input($entry['server'])
                : '';
            if ($lmsServer === '' || strlen($lmsServer) > 255) {
                dashticz_json_error(400, 'Enter the Lyrion Music Server address.');
            }
            $lmsPort = isset($entry['port']) ? (int)$entry['port'] : 9000;
            if ($lmsPort < 1 || $lmsPort > 65535) {
                dashticz_json_error(400, 'Enter a valid Lyrion Music Server port.');
            }
            $lmsUsername = isset($entry['username']) && is_string($entry['username'])
                ? configwriter_cut_bytes($entry['username'], 100)
                : '';
            $lmsPassword = isset($entry['password']) && is_string($entry['password'])
                ? configwriter_cut_bytes($entry['password'], 200)
                : '';
            $lmsPlayer = isset($entry['player']) && is_string($entry['player'])
                ? trim($entry['player'])
                : '';
            if ($lmsPlayer === '' || strlen($lmsPlayer) > 100) {
                dashticz_json_error(400, 'Select a Lyrion Music Server player.');
            }
            $lmsRefresh = isset($entry['refresh']) ? (int)$entry['refresh'] : 5;
            if ($lmsRefresh < 2 || $lmsRefresh > 3600) {
                dashticz_json_error(400, 'Enter a valid refresh interval.');
            }
            $lmsHideWhenOff = !empty($entry['hide_when_off']);
            $lmsLayout = isset($entry['layout']) && (int)$entry['layout'] === 2 ? 2 : 1;
            // The moving background: one of the styles of js/components/lms.js,
            // anything else ('none') is no background.
            if (isset($entry['visualizer']) && in_array(
                $entry['visualizer'],
                ['lines', 'led', 'neon', 'mirror', 'dots', 'caps', 'curve', 'center', 'waves'],
                true
            )) {
                $lmsVisualizer = $entry['visualizer'];
            }
            // The options of the moving background: a default or an invalid
            // value is left out, js/components/lms.js has the same defaults.
            foreach (
                [
                    'visualizer_speed' => [10, 300, 100],
                    'visualizer_brightness' => [10, 100, 35],
                    'visualizer_bars' => [12, 48, 28],
                ] as $option => $range
            ) {
                $number = isset($entry[$option]) && is_numeric($entry[$option])
                    ? (int)$entry[$option]
                    : $range[2];
                if ($number >= $range[0] && $number <= $range[1] && $number !== $range[2]) {
                    $lmsVisualizerOptions[$option] = $number;
                }
            }
            if (!empty($entry['visualizer_colors'])) {
                $lmsVisualizerOptions['visualizer_colors'] = true;
            }
            // Title/Artist/Station text style: optional per-block overrides
            // for css/creative.css's .lms-title/.lms-artist/.lms-station
            // (js/components/lms.js applies them as inline CSS custom
            // properties) - a size outside a sane range or a non hex-color
            // value is dropped rather than rejecting the whole save, so a
            // malformed value never blocks saving the rest of the block.
            $lmsSizeField = function ($value) {
                $size = is_numeric($value) ? (int)$value : null;
                return ($size !== null && $size >= 8 && $size <= 60) ? $size : null;
            };
            $lmsColorField = function ($value) {
                return (is_string($value) && preg_match('/^#[0-9a-fA-F]{6}$/', $value))
                    ? strtolower($value)
                    : null;
            };
            $lmsTitleSize = $lmsSizeField(isset($entry['title_size']) ? $entry['title_size'] : null);
            $lmsTitleColor = $lmsColorField(isset($entry['title_color']) ? $entry['title_color'] : null);
            $lmsArtistSize = $lmsSizeField(isset($entry['artist_size']) ? $entry['artist_size'] : null);
            $lmsArtistColor = $lmsColorField(isset($entry['artist_color']) ? $entry['artist_color'] : null);
            $lmsStationSize = $lmsSizeField(isset($entry['station_size']) ? $entry['station_size'] : null);
            $lmsStationColor = $lmsColorField(isset($entry['station_color']) ? $entry['station_color'] : null);
        }
        $slide = null;
        $buttonKey = null;
        if ($kind === 'slidebutton') {
            $slide = isset($entry['slide']) ? (int)$entry['slide'] : 0;
            if ($slide < 1) {
                dashticz_json_error(400, 'A slide button requires a positive target screen number.');
            }
            $buttonKey = isset($entry['button_key']) && is_string($entry['button_key'])
                ? configwriter_cut_bytes(trim($entry['button_key']), 100)
                : '';
            if ($buttonKey === '') {
                $buttonKey = $title !== '' ? $title : $entry['key'];
            }
            $icon = array_key_exists('icon', $entry) && is_string($entry['icon'])
                ? configwriter_cut_bytes(trim($entry['icon']), 100)
                : null;
        }
        $devices[] = [
            'kind' => $kind,
            'idx' => $idx,
            'isGroup' => false,
            'subidx' => 0,
            'name' => $title,
            'width' => $width,
            'height' => $height,
            'icon' => $icon,
            'slide' => $slide,
            'button_key' => $buttonKey,
            'hide_data' => $hideData,
            'last_update' => $lastUpdate,
            'switch' => $switch,
            'type' => $type,
            'hide_title' => !empty($entry['hide_title']),
            'custom_fields' => $customFields,
            'key' => $entry['key'],
            'lms_server' => $lmsServer,
            'lms_port' => $lmsPort,
            'lms_username' => $lmsUsername,
            'lms_password' => $lmsPassword,
            'lms_player' => $lmsPlayer,
            'lms_refresh' => $lmsRefresh,
            'lms_hide_when_off' => $lmsHideWhenOff,
            'lms_layout' => $lmsLayout,
            'lms_visualizer' => $lmsVisualizer,
            'lms_visualizer_options' => $lmsVisualizerOptions,
            'lms_title_size' => $lmsTitleSize,
            'lms_title_color' => $lmsTitleColor,
            'lms_artist_size' => $lmsArtistSize,
            'lms_artist_color' => $lmsArtistColor,
            'lms_station_size' => $lmsStationSize,
            'lms_station_color' => $lmsStationColor,
        ];
    } elseif (is_int($entry) && $entry > 0) {
        $devices[] = [
            'idx' => $entry,
            'isGroup' => false,
            'subidx' => 0,
            'name' => 'Device ' . $entry,
            'width' => 3,
            'height' => null,
            'custom_fields' => [],
            'key' => null,
        ];
    } elseif (is_array($entry)
        && isset($entry['idx']) && is_int($entry['idx']) && $entry['idx'] > 0
    ) {
        $name = (isset($entry['name']) && is_string($entry['name']))
            ? configwriter_cut_bytes(trim($entry['name']), 100)
            : 'Device ' . $entry['idx'];
        if ($name === '') {
            $name = 'Device ' . $entry['idx'];
        }
        $width = 3;
        if (isset($entry['width'])) {
            $width = (int)$entry['width'];
        }
        if ($width < 1) {
            $width = 1;
        } elseif ($width > 12) {
            $width = 12;
        }
        $subidx = 0;
        if (isset($entry['subidx'])) {
            $subidx = (int)$entry['subidx'];
            if ($subidx < 0) {
                $subidx = 0;
            }
        }
        $height = null;
        if (array_key_exists('height', $entry) && $entry['height'] !== null && $entry['height'] !== '') {
            $height = (int)$entry['height'];
            $height = (int)(round($height / 10) * 10);
            if ($height < 50) {
                $height = 50;
            } elseif ($height > 2000) {
                $height = 2000;
            }
        }
        $title = isset($entry['title']) && is_string($entry['title'])
            ? configwriter_cut_bytes(trim($entry['title']), 100) : '';
        $icon = array_key_exists('icon', $entry) && is_string($entry['icon'])
            ? configwriter_cut_bytes($entry['icon'], 100) : null;
        $devices[] = [
            'idx' => $entry['idx'],
            'isGroup' => false,
            'subidx' => $subidx,
            'name' => $name,
            'width' => $width,
            'height' => $height,
            'title' => $title,
            'icon' => $icon,
            'hide_data' => !empty($entry['hide_data']),
            'last_update' => _dashticz_editor_last_update($entry),
            'switch' => !empty($entry['switch']),
            'type' => _dashticz_editor_block_type($entry),
            'hide_title' => !empty($entry['hide_title']),
            'custom_fields' => $customFields,
            'key' => isset($entry['key'])
                && is_string($entry['key'])
                && preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/D', $entry['key'])
                    ? $entry['key']
                    : null,
        ];
    } elseif (is_array($entry)
        && isset($entry['idx'])
        && is_string($entry['idx'])
        && preg_match('/^s\d+$/', $entry['idx'])
    ) {
        /* Domoticz group/scene — the idx is the scene key e.g. 's1' */
        $groupKey = $entry['idx'];
        $name = (isset($entry['name']) && is_string($entry['name']))
            ? configwriter_cut_bytes(trim($entry['name']), 100)
            : $groupKey;
        if ($name === '') {
            $name = $groupKey;
        }
        $width = 3;
        if (isset($entry['width'])) {
            $width = (int)$entry['width'];
        }
        if ($width < 1) {
            $width = 1;
        } elseif ($width > 12) {
            $width = 12;
        }
        $height = null;
        if (array_key_exists('height', $entry) && $entry['height'] !== null && $entry['height'] !== '') {
            $height = (int)$entry['height'];
            $height = (int)(round($height / 10) * 10);
            if ($height < 50) {
                $height = 50;
            } elseif ($height > 2000) {
                $height = 2000;
            }
        }
        $title = isset($entry['title']) && is_string($entry['title'])
            ? configwriter_cut_bytes(trim($entry['title']), 100) : '';
        $icon = array_key_exists('icon', $entry) && is_string($entry['icon'])
            ? configwriter_cut_bytes($entry['icon'], 100) : null;
        $devices[] = [
            'idx' => $groupKey,
            'isGroup' => true,
            'subidx' => 0,
            'name' => $name,
            'width' => $width,
            'height' => $height,
            'title' => $title,
            'icon' => $icon,
            'hide_data' => !empty($entry['hide_data']),
            'last_update' => _dashticz_editor_last_update($entry),
            'switch' => !empty($entry['switch']),
            'type' => _dashticz_editor_block_type($entry),
            'hide_title' => !empty($entry['hide_title']),
            'custom_fields' => $customFields,
            'key' => $groupKey,  /* block key IS the group reference */
        ];
    } else {
        dashticz_json_error(400, 'Each device entry must be a positive integer or an object with an integer idx.');
    }
}

$customDir = __DIR__ . '/../custom';
list($configPath, $cfgFile) = configwriter_resolve_config_path($customDir);
list($config, $readError) = configwriter_read_config($configPath);
if ($readError !== null) {
    dashticz_json_error(500, $readError);
}

$screenNumber = configwriter_parse_screen_number($data, 1);
list($startMarker, $endMarker) = configwriter_editor_markers('device', $screenNumber);

/* A reference-only entry keeps its block as it is. The block must exist, and
 * when it sits in this screen's device section (which is replaced below) its
 * definition is written back unchanged. */
$declaredBlocks = configwriter_extract_block_lines($config);
$ownSectionBlocks = configwriter_extract_block_lines(
    configwriter_extract_wrapped_section($config, $startMarker, $endMarker)
);
foreach ($devices as $device) {
    if (!empty($device['isRef']) && !isset($declaredBlocks[$device['key']])) {
        dashticz_json_error(400, 'Unknown block reference.');
    }
}
$config = configwriter_remove_section($config, $startMarker, $endMarker);
$config = rtrim($config);

$blockKeys = [];
$blocksOnly = !empty($data['blocksOnly']);
if (!empty($devices)) {
    /* The active screen's editor sections are replaced by this request and
     * by savelayout.php/savegridlayout.php right after it. Ignore their keys
     * for collision detection, so device_1498 is reused instead of becoming
     * device_1498_2, and so a special block (title, dummy, custom, slide
     * button) that the editor saved before is written again with the edits
     * of this request instead of being kept as if it were hand-written.
     * Hand-written blocks outside these sections still reserve their keys. */
    $keyCollisionConfig = configwriter_remove_editor_sections(
        $config,
        $screenNumber
    );
    list($gridStartMarker, $gridEndMarker) = configwriter_editor_markers(
        'grid-layout',
        $screenNumber
    );
    $keyCollisionConfig = configwriter_remove_section(
        $keyCollisionConfig,
        $gridStartMarker,
        $gridEndMarker
    );
    if ($screenNumber === 0) {
        $keyCollisionConfig = configwriter_remove_section(
            $keyCollisionConfig,
            '// [standby-editor-start]',
            '// [standby-editor-end]'
        );
    }
    $usedKeys = array_keys(
        configwriter_extract_declared_block_refs($keyCollisionConfig)
    );
    // TAAK1: never let a device/custom device/separator ('tussenbalk') or
    // slide button silently take over a block key that a different screen
    // already owns; clone it (screen-prefixed) instead.
    $owners = configwriter_extract_screen_block_owners(
        $keyCollisionConfig,
        $screenNumber
    );
    $requestKeys = [];
    foreach ($devices as &$device) {
        if (!empty($device['isRef'])) {
            if (isset($requestKeys[$device['key']])) {
                dashticz_json_error(409, 'Block reference used twice.');
            }
            $requestKeys[$device['key']] = true;
        } elseif (isset($device['kind']) && (in_array($device['kind'], ['dummy', 'title', 'custom'], true) || $device['kind'] === 'slidebutton')) {
            /* The browser generates stable numbered keys for special blocks. */
            if (isset($requestKeys[$device['key']])) {
                dashticz_json_error(409, 'Special block key already exists.');
            }
            $ownedByOtherScreen = isset($owners[$device['key']])
                && (int)$owners[$device['key']] !== (int)$screenNumber;
            if ($ownedByOtherScreen) {
                $device['key'] = configwriter_ensure_screen_owned_key(
                    $device['key'],
                    $screenNumber,
                    $owners,
                    $usedKeys
                );
                $device['preserveExisting'] = false;
            } else {
                /* Reuse an equivalent hand-written CONFIG.js block without
                 * overwriting or duplicating its additional custom properties. */
                $device['preserveExisting'] = in_array($device['key'], $usedKeys, true);
            }
            $requestKeys[$device['key']] = true;
        } elseif (!empty($device['isGroup'])) {
            /* group/scene: the key is fixed to the group reference (e.g. 's1') */
            $requestKeys[$device['key']] = true;
        } elseif ($device['key'] !== null && !isset($requestKeys[$device['key']])) {
            $device['key'] = configwriter_ensure_screen_owned_key(
                $device['key'],
                $screenNumber,
                $owners,
                $usedKeys
            );
            $requestKeys[$device['key']] = true;
        } else {
            /* Domoticz names are mutable (for example event devices). Use the
             * immutable IDX for editor-generated keys so references stay clear
             * and predictable when a device is renamed. */
            $device['key'] = configwriter_make_device_block_key(
                $device['idx'],
                $device['subidx'],
                $usedKeys
            );
            $requestKeys[$device['key']] = true;
        }
        $blockKeys[] = $device['key'];
    }
    unset($device);

    $section = configwriter_section_header('BLOCKS') . "\n";
    $section .= "if (typeof blocks === 'undefined') var blocks = {}\n";
    foreach ($devices as $device) {
        if (!empty($device['isRef'])) {
            if (isset($ownSectionBlocks[$device['key']])) {
                $section .= "blocks['" . configwriter_js_string_escape($device['key'])
                    . "'] = " . $ownSectionBlocks[$device['key']] . "\n";
            }
            continue;
        }
        if (!empty($device['preserveExisting'])) {
            continue;
        }
        $props = isset($device['kind'])
            ? configwriter_special_block_props($device)
            : configwriter_device_block_props($device);
        // Custom and multi-device entries are emitted as complete replacement
        // block definitions. Preserve an explicitly unchecked Last update
        // option as last_update:false instead of omitting the property and
        // falling back to the global config['last_update'] after reload (#172).
        // null (not set on the block, not changed in the editor) stays out
        // so the tile keeps following the global setting.
        if (isset($device['kind']) && $device['kind'] === 'custom'
            && $device['last_update'] !== null
        ) {
            $props['last_update'] = !empty($device['last_update']);
        }
        $section .= configwriter_emit_block_line($device['key'], $props);
    }

    if (!$blocksOnly) {
        $section .= "\n" . configwriter_section_header('COLUMNS') . "\n";
        $section .= "if (typeof columns === 'undefined') var columns = {}\n";
        $layoutItems = array_map(function ($device) {
            $item = [
                'ref' => $device['key'],
                'width' => $device['width'],
            ];
            if (isset($device['height']) && is_int($device['height'])) {
                $item['height'] = $device['height'];
            }
            return $item;
        }, $devices);
        $columnKeys = [];
        $prefix = configwriter_column_prefix('de', $screenNumber);
        foreach (configwriter_pack_columns_by_height($layoutItems, 12, $prefix) as $column) {
            $columnKeys[] = $column['key'];
            $section .= configwriter_emit_column_line(
                $column['key'],
                $column['blocks'],
                $column['width']
            );
        }

        if ($screenNumber > 0) {
            $section .= "\n" . configwriter_section_header('SCREENS') . "\n";
            $section .= configwriter_emit_screen_columns($screenNumber, $columnKeys, 'merge');
        }
    }

    $wrapped = configwriter_wrap_section($startMarker, $endMarker, $section);

    list($widgetStartMarker) = configwriter_editor_markers('widget', $screenNumber);
    $widgetStartPos = strpos($config, $widgetStartMarker);
    if ($widgetStartPos !== false) {
        $beforeWidgets = rtrim(substr($config, 0, $widgetStartPos));
        $widgetSection = ltrim(substr($config, $widgetStartPos));
        $config = $beforeWidgets . $wrapped . "\n\n" . $widgetSection;
    } else {
        $config .= $wrapped;
    }
}

$writeError = configwriter_write_config($configPath, $customDir, $config);
if ($writeError !== null) {
    dashticz_json_error(500, $writeError);
}

header('Content-Type: application/json');
echo json_encode([
    'success' => true,
    'blockKeys' => $blockKeys,
]);
