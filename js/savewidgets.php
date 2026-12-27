<?php
require_once(__DIR__ . '/../vendor/dashticz/security.php');
require_once(__DIR__ . '/configwriter.php');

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
if (json_last_error() !== JSON_ERROR_NONE
    || !is_array($data)
    || !isset($data['widgets'])
    || !is_array($data['widgets'])
) {
    dashticz_json_error(400, 'Invalid widgets list.');
}

// Grid-mode screens size widgets via their grid cell (x/y/w/h); a block-level
// pixel height only makes sense as a legacy fallback for column layouts,
// which need a height estimate to pack columns.
$gridMode = !empty($data['gridMode']);

// Allowed widget config settings and their types
$allowedSettings = [
    // weather
    'owm_api'                => 'string',
    'owm_city'               => 'string',
    'owm_name'               => 'string',
    'owm_country'            => 'string',
    'owm_lang'               => 'string',
    'owm_days'               => 'bool',
    'owm_cnt'                => 'number',
    'owm_min'                => 'bool',
    'use_fahrenheit'         => 'bool',
    'use_beaufort'           => 'bool',
    'translate_windspeed'    => 'bool',
    'static_weathericons'    => 'bool',
    'weather_show_rain'      => 'bool',
    'weather_show_description' => 'bool',
    'weather_show_wind'      => 'bool',
    'weather_show_gust'      => 'bool',
    'weather_icons'          => 'weather_icons',
    // clock
    'boss_stationclock'      => 'string',
    'hide_seconds'           => 'bool',
    'hide_seconds_stationclock' => 'bool',
    'clock_scale'            => 'number',
    // garbage
    'garbage_company'        => 'garbage_company',
    'garbage_icalurl'        => 'string',
    'google_api_key'         => 'string',
    'garbage_calendar_id'    => 'string',
    'garbage_zipcode'        => 'string',
    'garbage_street'         => 'string',
    'garbage_housenumber'    => 'string',
    'garbage_housenumberadd' => 'string',
    'garbage_maxitems'       => 'number',
    'garbage_maxdays'        => 'number',
    'garbage_width'          => 'number',
    'garbage_hideicon'       => 'bool',
    'garbage_icon_use_colors'=> 'bool',
    'garbage_use_colors'     => 'bool',
    'garbage_row1_fontsize'  => 'number',
    'garbage_row1_color'     => 'hex_color',
    'garbage_row2_fontsize'  => 'number',
    'garbage_row2_color'     => 'hex_color',
    'garbage_use_names'      => 'bool',
    'garbage_use_cors_prefix'=> 'bool',
    'garbage_layout'         => 'number',
    'garbage_switchtime'     => 'string',
    'garbage_daysahead'      => 'number',
    'garbage_pickuptime'     => 'string',
    'garbage_background'     => 'bool',
    'garbage_bgspeed'        => 'number',
    // sonarr
    'sonarr_url'             => 'string',
    'sonarr_apikey'          => 'string',
    'sonarr_maxitems'        => 'number',
    // postnl
    'postnl_username'        => 'string',
    'postnl_password'        => 'string',
    'dhl_username'           => 'string',
    'dhl_password'           => 'string',
    'dpd_username'           => 'string',
    'dpd_password'           => 'string',
    'postnl_days'            => 'number',
    'postnl_pollminutes'     => 'number',
    'postnl_fontsize'        => 'number',
    'postnl_showdelivered'   => 'bool',
    'postnl_iconstyle'       => 'string',
    'postnl_valign'          => 'string',
    'postnl_scene'           => 'string',
    'postnl_scene_transparency' => 'number',
    'postnl_van_transparency' => 'number',
    'postnl_date_color'      => 'hex_color',
    'postnl_time_color'      => 'hex_color',
    'postnl_text_color'      => 'hex_color',
    'postnl_carrier_color'   => 'hex_color',
    'postnl_status_color'    => 'hex_color',
    // hp ilo
    'hpilo_host'             => 'string',
    'hpilo_port'             => 'number',
    'hpilo_username'         => 'string',
    'hpilo_password'         => 'string',
    'hpilo_pollseconds'      => 'number',
    'hpilo_fontsize'         => 'number',
    'hpilo_rows'             => 'hpilo_rows',
    'hpilo_icons'            => 'hpilo_icons',
    // spotify
    'spot_clientid'          => 'string',
    // calendar
    'calendarformat'         => 'string',
    'calendarlanguage'       => 'calendar_language',
    'calendar_maxitems'      => 'number',
    // security panel
    'security_button_icons'  => 'bool',
    'security_panel_lock'    => 'security_panel_lock',
    // google maps
    'gm_api'                 => 'string',
    'gm_zoomlevel'           => 'number',
    'gm_latitude'            => 'string',
    'gm_longitude'           => 'string',
    // air quality (WAQI)
    'waqi_city'              => 'string',
    'waqi_layout'            => 'waqi_layout',
    // moon
    'idx_moonpicture'        => 'string',
    // news
    'default_news_url'       => 'string',
    'news_scroll_after'      => 'number',
    // xmltvguide
    'xmltv_url'              => 'string',
    'xmltv_channels'         => 'string',
    'xmltv_maxitems'         => 'number',
    'xmltv_layout'           => 'number',
    'xmltv_separator'        => 'string',
    'xmltv_refresh'          => 'number',
];
// Note: the OWM widget's apikey/layout/city/country are block-specific (see
// $catalog and _widgetBlockProps() below), not global settings. It falls
// back to the existing owm_api/owm_city/owm_country settings above (shared
// with the Weather widget) when a block leaves them unset.

$allowedGarbageCompanies = [
    'afvalinfo','afvalalert','afvalstoffendienst','almere','alphenaandenrijn','area',
    'avalex','avri','barafvalbeheer','best','blink','circulusberkel','cure','cyclusnv',
    'dar','deafvalapp','edg','gad','gemeenteberkelland','goes','googlecalendar',
    'groningen','hvc','ical','katwijk','maashorst','meerlanden','mijnafvalwijzer',
    'omrin','purmerend','rd4','recycleapp','reinis','rmn','rova','sudwestfryslan','suez',
    'twentemilieu','uden','veldhoven','venlo','venray','vianen','waalre','waardlanden',
];

$allowedCalendarLanguages = [
    'zh_CN','da_DK','de_DE','en_US','es_ES','fi_FI','fr_FR','hu_HU','it_IT',
    'ja_JP','lt_LT','nl_NL','nb_NO','pl_PL','pt_PT','ro_RO','ru_RU','sk_SK',
    'sl_SI','sv_SE','uk_UA',
];

$allowedWeatherIcons = ['line', 'linestatic', 'fill', 'static', 'meteo'];

$allowedWaqiLayouts = ['xsmall', 'small', 'large', 'xlarge', 'xxl'];

$allowedHpiloRows = [
    'name', 'model', 'power', 'health', 'uptime', 'fanspeed',
    'cputemp', 'inlettemp', 'watts', 'storage', 'ssdlife', 'firmware', 'network',
    'serial', 'minfan', 'thermalconfig', 'powerregulator',
];

// Process optional config settings
$configSettings = [];
// Number settings sent empty: no value (so no 0 in CONFIG.js, which would pin
// e.g. a map zoom of 0); any value saved earlier is removed.
$clearedSettings = [];
if (isset($data['settings']) && is_array($data['settings'])) {
    foreach ($data['settings'] as $key => $value) {
        if (!preg_match('/^[A-Za-z0-9_]+$/', $key) || !isset($allowedSettings[$key])) {
            continue; // silently skip unknown keys
        }
        $type = $allowedSettings[$key];
        if ($type === 'bool') {
            $configSettings[$key] = (int)(bool)$value;
        } elseif ($type === 'number') {
            if ($value === null || (is_string($value) && trim($value) === '')) {
                $clearedSettings[$key] = true;
                continue;
            }
            if (is_numeric($value) && !is_finite((float)$value)) {
                $clearedSettings[$key] = true;
                continue;
            }
            $configSettings[$key] = is_numeric($value) ? (float)$value : 0;
            if ($configSettings[$key] == (int)$configSettings[$key]) {
                $configSettings[$key] = (int)$configSettings[$key];
            }
        } elseif ($type === 'garbage_company') {
            if (in_array((string)$value, $allowedGarbageCompanies, true)) {
                $configSettings[$key] = (string)$value;
            }
        } elseif ($type === 'calendar_language') {
            if (in_array((string)$value, $allowedCalendarLanguages, true)) {
                $configSettings[$key] = (string)$value;
            }
        } elseif ($type === 'weather_icons') {
            if (in_array((string)$value, $allowedWeatherIcons, true)) {
                $configSettings[$key] = (string)$value;
            }
        } elseif ($type === 'waqi_layout') {
            if (in_array((string)$value, $allowedWaqiLayouts, true)) {
                $configSettings[$key] = (string)$value;
            }
        } elseif ($type === 'hpilo_rows') {
            // Ordered, comma-separated list of known HP iLO row keys.
            $rows = [];
            foreach (explode(',', (string)$value) as $row) {
                $row = trim($row);
                if (in_array($row, $allowedHpiloRows, true) && !in_array($row, $rows, true)) {
                    $rows[] = $row;
                }
            }
            $configSettings[$key] = implode(',', $rows);
        } elseif ($type === 'hpilo_icons') {
            // JSON map of known HP iLO row keys to a Font Awesome class
            // string ('none' hides the icon); anything else is dropped.
            $decodedIcons = json_decode((string)$value, true);
            $icons = [];
            if (is_array($decodedIcons)) {
                foreach ($decodedIcons as $iconRow => $iconClass) {
                    if (in_array($iconRow, $allowedHpiloRows, true)
                        && is_string($iconClass)
                        && preg_match('/^[A-Za-z0-9 _-]{1,60}$/', $iconClass)
                    ) {
                        $icons[$iconRow] = $iconClass;
                    }
                }
            }
            $configSettings[$key] = json_encode((object)$icons);
        } elseif ($type === 'security_panel_lock') {
            if (in_array($value, [0, 1, 2, '0', '1', '2'], true)) {
                $configSettings[$key] = (int)$value;
            }
        } elseif ($type === 'hex_color') {
            $str = (string)$value;
            if ($str === '' || preg_match('/^#[0-9a-fA-F]{3,8}$/', $str)) {
                $configSettings[$key] = $str;
            }
        } else {
            // string: sanitize
            $str = (string)$value;
            if (strlen($str) <= 2048) {
                $configSettings[$key] = $str;
            }
        }
    }
}

$catalog = [
    'weather' => ['key' => 'widget_weather', 'width' => 4, 'height' => 120],
    'garbage' => ['key' => 'widget_garbage', 'width' => 5, 'height' => 160],
    'postnl' => ['key' => 'widget_postnl', 'width' => 6, 'height' => 160],
    'hpilo' => ['key' => 'widget_hpilo', 'width' => 4, 'height' => 200],
    'spotify' => ['key' => 'widget_spotify', 'width' => 4, 'height' => 120],
    'sonarr' => ['key' => 'widget_sonarr', 'width' => 4, 'height' => 120],
    'clock' => ['key' => 'widget_clock', 'width' => 4],
    'calendar' => ['key' => 'widget_calendar', 'width' => 4, 'height' => 120],
    'secpanel' => ['key' => 'widget_secpanel', 'width' => 12],
    'publictransport' => ['key' => 'widget_publictransport', 'width' => 4, 'height' => 260],
    'trafficinfo' => ['key' => 'widget_trafficinfo', 'width' => 4, 'height' => 260],
    'alarmmeldingen' => ['key' => 'widget_alarmmeldingen', 'width' => 4, 'height' => 160],
    'camera' => ['key' => 'widget_cameras', 'width' => 4, 'height' => 320],
    'map' => ['key' => 'widget_map', 'width' => 4, 'height' => 500],
    'longfonds' => ['key' => 'widget_longfonds', 'width' => 4, 'height' => 400],
    'moon' => ['key' => 'widget_moon', 'width' => 3],
    'news' => ['key' => 'widget_news', 'width' => 4, 'height' => 240],
    // iframe widget: embeds any URL in an inline frame
    'iframe' => ['key' => 'widget_iframe', 'width' => 6, 'height' => 400],
    // xmltvguide widget: TV programme guide from an XMLTV-format URL
    'xmltvguide' => ['key' => 'widget_xmltvguide', 'width' => 6, 'height' => 300],
    // radio widget: DT_streamplayer is matched by its registered component
    // name (see Dashticz._mount in dashticz.js), so its key must stay
    // 'streamplayer' to remain compatible with hand-written CONFIG.js.
    'radio' => ['key' => 'streamplayer', 'width' => 3, 'height' => 120],
    // Domoticz log: DT_log is matched by its registered component name too
    // (see js/components/log.js), so its key stays the bare 'log', matching
    // the documented columns[n] = {blocks: ['log']} shorthand.
    'log' => ['key' => 'log', 'width' => 12],
    // Sunrise/sunset: DT_simpleblock dispatches 'sunrise' by block type, which
    // blocks.js's convertBlock() derives from the bare 'sunrise' key
    // automatically (see docs: columns[1]['blocks'] = ['sunrise']).
    'sunrise' => ['key' => 'sunrise', 'width' => 2],
    // OWM (OpenWeatherMap) widget with 24 selectable layouts.
    'owm' => ['key' => 'widget_owmwidget', 'width' => 6, 'height' => 240],
    // Timegraph: moving time chart of one or more Domoticz device values.
    'timegraph' => ['key' => 'widget_timegraph', 'width' => 6, 'height' => 300],
];

function _validate_custom_widget_value($value, $depth = 0)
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
        if (is_string($nestedKey) &&
            (strlen($nestedKey) > 100 || preg_match('/[\x00-\x1F]/', $nestedKey))) {
            return false;
        }
        if (!_validate_custom_widget_value($nestedValue, $depth + 1)) {
            return false;
        }
    }
    return true;
}

$widgets = [];
$seen = [];
foreach ($data['widgets'] as $entry) {
    if (!is_array($entry) || !isset($entry['id']) || !is_string($entry['id'])) {
        dashticz_json_error(400, 'Each widget must contain a valid id.');
    }

    $id = $entry['id'];
    if (!isset($catalog[$id])) {
        dashticz_json_error(400, 'Unknown widget id.');
    }
    if (isset($seen[$id])) {
        continue;
    }
    $seen[$id] = true;

    $widget = [
        'id' => $id,
        'key' => isset($entry['key'])
            && is_string($entry['key'])
            && preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/D', $entry['key'])
                ? $entry['key']
                : $catalog[$id]['key'],
        'width' => isset($entry['width'])
            ? max(1, min(12, (int)$entry['width']))
            : $catalog[$id]['width'],
        'height' => (!$gridMode && isset($catalog[$id]['height']))
            ? $catalog[$id]['height']
            : null,
        'hide_title' => !empty($entry['hide_title']),
        'icon' => null,
        'hide_data' => !empty($entry['hide_data']),
        // null = the block has no last_update of its own and follows the
        // global setting; an explicit false must survive a save.
        'last_update' => array_key_exists('last_update', $entry)
            && $entry['last_update'] !== null
            ? !empty($entry['last_update'])
            : null,
    ];
    if (isset($entry['icon']) && is_string($entry['icon'])) {
        $icon = trim($entry['icon']);
        if (strlen($icon) <= 100) {
            // Empty hides the icon; non-empty values preserve legacy custom icons.
            $widget['icon'] = $icon;
        }
    }
    if (isset($entry['title']) && is_string($entry['title'])) {
        $title = trim($entry['title']);
        if ($title !== '' && strlen($title) <= 100) {
            $widget['title'] = $title;
        }
    }
    if (isset($entry['custom_fields'])) {
        if (!is_array($entry['custom_fields']) || count($entry['custom_fields']) > 50) {
            dashticz_json_error(400, 'custom_fields must contain at most 50 fields.');
        }
        // These properties are controlled by the normal widget payload. Older
        // editor state can still contain duplicate copies in custom_fields
        // (especially the Icon/Data/Update/Title checkbox properties). Ignore
        // those stale copies instead of rejecting the complete widget save.
        $managedCustomFields = [
            'type', 'id', 'key', 'width', 'height', 'grid', 'idx', 'subidx',
            'icon', 'hide_data', 'last_update', 'hide_title',
            'text_alignment', 'text_align', 'custom_fields',
        ];
        $dangerousCustomFields = ['__proto__', 'prototype', 'constructor'];
        $widget['custom_fields'] = [];
        $seenCustomFields = [];
        foreach ($entry['custom_fields'] as $field => $value) {
            if (!is_string($field) ||
                !preg_match('/^[A-Za-z_$][A-Za-z0-9_$]*$/D', $field)) {
                dashticz_json_error(400, 'Invalid custom widget field.');
            }
            $fieldKey = strtolower($field);
            if (in_array($fieldKey, $dangerousCustomFields, true)) {
                dashticz_json_error(400, 'Invalid or reserved custom widget field.');
            }
            if (in_array($fieldKey, $managedCustomFields, true)) {
                continue;
            }
            if (isset($seenCustomFields[$fieldKey])) {
                dashticz_json_error(400, 'Duplicate custom widget field.');
            }
            $value = configwriter_restore_editor_value($value);
            if (!_validate_custom_widget_value($value)) {
                dashticz_json_error(400, 'Invalid custom widget field value.');
            }
            $seenCustomFields[$fieldKey] = true;
            $widget['custom_fields'][$field] = $value;
        }
        if (strlen(json_encode($widget['custom_fields'])) > 32768) {
            dashticz_json_error(400, 'Custom widget fields are too large.');
        }
    }
    if ($id === 'garbage' && isset($entry['displayTitle']) && is_string($entry['displayTitle'])) {
        $displayTitle = trim($entry['displayTitle']);
        if ($displayTitle !== '' && strlen($displayTitle) <= 100) {
            $widget['displayTitle'] = $displayTitle;
        }
    }
    if ($id === 'garbage') {
        $maxitems = isset($entry['maxitems']) && is_numeric($entry['maxitems'])
            ? (int)$entry['maxitems']
            : 4;
        $maxdays = isset($entry['maxdays']) && is_numeric($entry['maxdays'])
            ? (int)$entry['maxdays']
            : 32;
        $widget['maxitems'] = max(1, min(500, $maxitems));
        $widget['maxdays'] = max(1, min(3660, $maxdays));

        // Options of this tile only. An option that is left out follows the
        // global garbage_* setting.
        $tile = [];
        if (isset($entry['glayout']) && is_numeric($entry['glayout'])) {
            $tile['glayout'] = max(1, min(3, (int)$entry['glayout']));
        }
        foreach (['switchtime', 'pickuptime'] as $option) {
            if (isset($entry[$option]) && is_string($entry[$option])
                && preg_match('/^([01]?\d|2[0-3]):[0-5]\d$/D', $entry[$option])) {
                $tile[$option] = $entry[$option];
            }
        }
        if (isset($entry['daysahead']) && is_numeric($entry['daysahead'])) {
            $tile['daysahead'] = max(1, min(14, (int)$entry['daysahead']));
        }
        if (isset($entry['bgspeed']) && is_numeric($entry['bgspeed'])) {
            $tile['bgspeed'] = max(20, min(300, (int)$entry['bgspeed']));
        }
        if (isset($entry['scene'])
            && in_array($entry['scene'], ['none', 'truck', 'street', 'lift', 'line'], true)) {
            $tile['scene'] = $entry['scene'];
        }
        foreach (['scene_transparency', 'truck_transparency'] as $option) {
            if (isset($entry[$option]) && is_numeric($entry[$option])) {
                $tile[$option] = max(0, min(100, (int)$entry[$option]));
            }
        }
        foreach (['background', 'hideicon', 'icon_use_colors', 'use_colors', 'use_names'] as $option) {
            if (isset($entry[$option]) && is_scalar($entry[$option])) {
                $tile[$option] = (int)(bool)$entry[$option];
            }
        }
        $widget['garbageTile'] = $tile;
    }
    if (array_key_exists('height', $entry) && $entry['height'] !== null && $entry['height'] !== '') {
        $height = (int)(round(((int)$entry['height']) / 10) * 10);
        $widget['height'] = max(50, min(2000, $height));
    }

    if ($id === 'weather') {
        $provider = isset($entry['provider']) && is_string($entry['provider'])
            ? $entry['provider']
            : 'openweather';
        if ($provider !== 'openweather' && $provider !== 'wunderground') {
            dashticz_json_error(400, 'Unknown weather provider.');
        }
        // Weather Underground is no longer available; such blocks are saved
        // as OpenWeather.
        $widget['provider'] = 'openweather';

        $widget['showRain'] = array_key_exists('showRain', $entry)
            ? (int)(bool)$entry['showRain']
            : 1;
        $widget['showDescription'] = array_key_exists('showDescription', $entry)
            ? (int)(bool)$entry['showDescription']
            : 1;
        $widget['showWind'] = array_key_exists('showWind', $entry)
            ? (int)(bool)$entry['showWind']
            : 0;
        $widget['showGust'] = array_key_exists('showGust', $entry)
            ? (int)(bool)$entry['showGust']
            : 0;
        $icons = isset($entry['icons']) && is_string($entry['icons'])
            ? $entry['icons']
            : 'line';
        if (!in_array($icons, $allowedWeatherIcons, true)) {
            $icons = 'line';
        }
        $widget['icons'] = $icons;
    }

    if ($id === 'calendar') {
        $icalurl = isset($entry['icalurl']) ? $entry['icalurl'] : null;
        if (is_string($icalurl)) {
            $icalurl = trim($icalurl);
            if (strlen($icalurl) > 2048 || !preg_match('#^https?://[^\s]+$#i', $icalurl)) {
                dashticz_json_error(400, 'Calendar requires a valid http(s) ICS URL.');
            }
            $widget['icalurl'] = $icalurl;
        } elseif (is_array($icalurl) && count($icalurl) > 0 && count($icalurl) <= 20) {
            $widget['icalurl'] = [];
            foreach ($icalurl as $name => $source) {
                // json_decode turns a name such as "1" into an integer key.
                $name = (string)$name;
                if ($name === '' || strlen($name) > 100 ||
                    preg_match('/[\x00-\x1F]/', $name) ||
                    in_array(strtolower($name), ['__proto__', 'prototype', 'constructor'], true)) {
                    dashticz_json_error(400, 'Each calendar requires a valid unique name.');
                }
                if (!is_array($source)) {
                    dashticz_json_error(400, 'Each calendar requires valid settings.');
                }
                $ics = isset($source['ics']) && is_string($source['ics'])
                    ? trim($source['ics'])
                    : '';
                if ($ics === '' || strlen($ics) > 2048 || !preg_match('#^(?:https?|webcal)://[^\s]+$#i', $ics)) {
                    dashticz_json_error(400, 'Calendar ' . $name . ' requires a valid http(s) ICS URL.');
                }
                $color = isset($source['color']) && is_string($source['color'])
                    ? trim($source['color'])
                    : 'white';
                if ($color === '' || strlen($color) > 64 ||
                    !preg_match('/^(?:#[0-9A-Fa-f]{3,8}|[A-Za-z][A-Za-z0-9-]{0,31}|rgba?\([0-9.,%\s]+\)|hsla?\([0-9.,%\s]+\))$/', $color)) {
                    dashticz_json_error(400, 'Calendar ' . $name . ' requires a valid color.');
                }
                $widget['icalurl'][$name] = [
                    'ics' => $ics,
                    'color' => $color,
                ];
            }
        } else {
            dashticz_json_error(400, 'Calendar requires one to twenty calendar sources.');
        }
        $maxitems = isset($entry['maxitems']) && is_numeric($entry['maxitems'])
            ? (int)$entry['maxitems']
            : 15;
        $widget['maxitems'] = max(1, min(500, $maxitems));
    }

    if ($id === 'clock') {
        $clockType = isset($entry['clockType']) && is_string($entry['clockType'])
            ? $entry['clockType']
            : 'basicclock';
        $allowedClockTypes = ['basicclock', 'stationclock', 'flipclock', 'haymanclock', 'glassclock', 'miniclock'];
        if (!in_array($clockType, $allowedClockTypes, true)) {
            dashticz_json_error(400, 'Unknown clock type.');
        }
        $widget['clockType'] = $clockType;

        if ($clockType !== 'miniclock') {
            if (isset($entry['scale']) && $entry['scale'] !== '' && is_numeric($entry['scale'])) {
                $scale = (float)$entry['scale'];
                if ($scale > 0 && $scale <= 5) {
                    $widget['scale'] = $scale == (int)$scale ? (int)$scale : $scale;
                }
            }
        }

        if ($clockType === 'flipclock') {
            $widget['showSeconds'] = array_key_exists('showSeconds', $entry)
                ? (int)(bool)$entry['showSeconds']
                : 1;
            $clockFace = isset($entry['clockFace']) ? (string)$entry['clockFace'] : '24';
            $widget['clockFace'] = ($clockFace === '12') ? 12 : 24;
        }

        if ($clockType === 'stationclock') {
            $stationEnums = [
                'body' => ['NoBody', 'SmallWhiteBody', 'RoundBody', 'RoundGreenBody', 'SquareBody', 'ViennaBody'],
                'dial' => ['NoDial', 'GermanHourStrokeDial', 'GermanStrokeDial', 'AustriaStrokeDial', 'SwissStrokeDial', 'ViennaStrokeDial'],
                'hourhand' => ['PointedHourHand', 'BarHourHand', 'SwissHourHand', 'ViennaHourHand'],
                'minutehand' => ['PointedMinuteHand', 'BarMinuteHand', 'SwissMinuteHand', 'ViennaMinuteHand'],
                'secondhand' => ['NoSecondHand', 'BarSecondHand', 'HoleShapedSecondHand', 'NewHoleShapedSecondHand', 'SwissSecondHand'],
                'boss' => ['NoBoss', 'BlackBoss', 'RedBoss', 'ViennaBoss'],
                'minutehandbehavior' => ['CreepingMinuteHand', 'BouncingMinuteHand', 'ElasticBouncingMinuteHand'],
                'secondhandbehavior' => ['CreepingSecondHand', 'BouncingSecondHand', 'ElasticBouncingSecondHand', 'OverhastySecondHand'],
            ];
            foreach ($stationEnums as $prop => $allowed) {
                if (!isset($entry[$prop])) {
                    continue;
                }
                $val = $entry[$prop];
                if (is_string($val) && in_array($val, $allowed, true)) {
                    $widget[$prop] = $val;
                } elseif (is_numeric($val)) {
                    $widget[$prop] = (int)$val;
                }
            }
        }
    }

    if ($id === 'publictransport') {
        $station = isset($entry['station']) && is_string($entry['station'])
            ? trim($entry['station'])
            : 'UT';
        if ($station === '' || strlen($station) > 64 || !preg_match('/^[A-Za-z0-9_\-]+$/', $station)) {
            dashticz_json_error(400, 'Invalid public transport station id.');
        }
        $provider = isset($entry['provider']) && is_string($entry['provider'])
            ? $entry['provider']
            : 'treinen';
        $allowedProviders = ['treinen', 'ovapi', 'drgl', 'irailbe', 'delijnbe'];
        if (!in_array($provider, $allowedProviders, true)) {
            dashticz_json_error(400, 'Unknown public transport provider.');
        }
        $widget['station'] = $station;
        $widget['provider'] = $provider;
    }

    if ($id === 'trafficinfo') {
        // Previously _widgetBlockProps() below hardcoded these instead of
        // reading them here, so nothing the client sent (Provider, the
        // trafficJams/roadWorks toggles, results, maxDistance/latitude/
        // longitude) ever actually got saved - every save silently
        // rewrote the widget back to its old defaults.
        $widget['trafficJams'] = !array_key_exists('trafficJams', $entry)
            || (bool)$entry['trafficJams'];
        $widget['roadWorks'] = !array_key_exists('roadWorks', $entry)
            || (bool)$entry['roadWorks'];
        $results = isset($entry['results']) && is_numeric($entry['results'])
            ? (int)$entry['results']
            : 5;
        $widget['results'] = max(1, min(500, $results));
        $maxDistance = isset($entry['maxDistance']) && is_numeric($entry['maxDistance'])
            ? (float)$entry['maxDistance']
            : 40;
        $widget['maxDistance'] = $maxDistance;
        if (isset($entry['latitude']) && is_numeric($entry['latitude'])) {
            $widget['latitude'] = (float)$entry['latitude'];
        }
        if (isset($entry['longitude']) && is_numeric($entry['longitude'])) {
            $widget['longitude'] = (float)$entry['longitude'];
        }
        // Distance (everything within maxDistance) or Roads (only the
        // road numbers in `road`, e.g. "A4, A17").
        $widget['filter'] = isset($entry['filter']) && $entry['filter'] === 'roads'
            ? 'roads'
            : 'distance';
        $road = isset($entry['road']) && is_string($entry['road'])
            ? $entry['road']
            : '';
        $road = trim(preg_replace('/[^A-Za-z0-9 ,;\-]/', '', $road));
        if (strlen($road) > 200) {
            dashticz_json_error(400, 'The road list is too long.');
        }
        $widget['road'] = $road;
        if (isset($entry['fontsize']) && is_numeric($entry['fontsize'])
            && (int)$entry['fontsize'] >= 8 && (int)$entry['fontsize'] <= 60) {
            $widget['fontsize'] = (int)$entry['fontsize'];
        }
        // true/false, or a custom "no announcements" text kept from
        // CONFIG.js.
        $showEmptyRoads = isset($entry['showemptyroads'])
            ? $entry['showemptyroads']
            : false;
        if (is_string($showEmptyRoads) && $showEmptyRoads !== ''
            && !in_array(strtolower($showEmptyRoads), ['0', '1', 'true', 'false'], true)
        ) {
            $widget['showemptyroads'] = configwriter_cut_bytes(strip_tags($showEmptyRoads), 100);
        } else {
            $widget['showemptyroads'] = filter_var(
                $showEmptyRoads,
                FILTER_VALIDATE_BOOLEAN
            );
        }
    }

    if ($id === 'camera') {
        $cameraList = isset($entry['cameras']) && is_array($entry['cameras'])
            ? $entry['cameras']
            : [];
        if (count($cameraList) > 12) {
            dashticz_json_error(400, 'A camera widget supports up to 12 cameras.');
        }
        if (!empty($cameraList)) {
            $widget['cameras'] = [];
            foreach ($cameraList as $index => $camera) {
                if (!is_array($camera)) {
                    dashticz_json_error(400, 'Each camera requires valid settings.');
                }
                $imageUrl = isset($camera['imageUrl']) && is_string($camera['imageUrl'])
                    ? trim($camera['imageUrl'])
                    : '';
                if ($imageUrl === '' || strlen($imageUrl) > 2048 || !preg_match('#^https?://[^\s]+$#i', $imageUrl)) {
                    dashticz_json_error(400, 'Camera ' . ($index + 1) . ' requires a valid http(s) image URL.');
                }
                $cameraEntry = [
                    'title' => isset($camera['title']) && is_string($camera['title'])
                        ? trim($camera['title'])
                        : 'Camera ' . ($index + 1),
                    'imageUrl' => $imageUrl,
                ];
                if ($cameraEntry['title'] === '' || strlen($cameraEntry['title']) > 100) {
                    $cameraEntry['title'] = 'Camera ' . ($index + 1);
                }
                if (isset($camera['videoUrl']) && is_string($camera['videoUrl'])) {
                    $videoUrl = trim($camera['videoUrl']);
                    if ($videoUrl !== '' && (strlen($videoUrl) > 2048 || !preg_match('#^https?://[^\s]+$#i', $videoUrl))) {
                        dashticz_json_error(400, 'Camera ' . ($index + 1) . ' requires a valid http(s) video URL.');
                    }
                    if ($videoUrl !== '') {
                        $cameraEntry['videoUrl'] = $videoUrl;
                    }
                }
                $widget['cameras'][] = $cameraEntry;
            }
        } else {
            $imageUrl = isset($entry['imageUrl']) && is_string($entry['imageUrl'])
                ? trim($entry['imageUrl'])
                : '';
            if ($imageUrl === '' || strlen($imageUrl) > 2048 || !preg_match('#^https?://[^\s]+$#i', $imageUrl)) {
                dashticz_json_error(400, 'Camera requires a valid http(s) image URL.');
            }
            $widget['imageUrl'] = $imageUrl;
            if (isset($entry['title']) && is_string($entry['title'])) {
                $title = trim($entry['title']);
                if ($title !== '' && strlen($title) <= 100) {
                    $widget['cameraTitle'] = $title;
                }
            }
            if (isset($entry['videoUrl']) && is_string($entry['videoUrl'])) {
                $videoUrl = trim($entry['videoUrl']);
                if ($videoUrl !== '' && strlen($videoUrl) <= 2048 && preg_match('#^https?://[^\s]+$#i', $videoUrl)) {
                    $widget['videoUrl'] = $videoUrl;
                }
            }
        }
    }

    if ($id === 'alarmmeldingen') {
        $rss = isset($entry['rss']) && is_string($entry['rss'])
            ? trim($entry['rss'])
            : 'https://www.alarmeringen.nl/feeds/all.rss';
        if (strlen($rss) > 2048 || !preg_match('#^https?://[^\s]+$#i', $rss)) {
            dashticz_json_error(400, '112 requires a valid http(s) RSS URL.');
        }
        $widget['rss'] = $rss;
        if (isset($entry['filter']) && is_string($entry['filter']) && strlen($entry['filter']) <= 256) {
            $widget['filter'] = $entry['filter'];
        }
        if (isset($entry['fontsize']) && is_numeric($entry['fontsize'])
            && (int)$entry['fontsize'] >= 8 && (int)$entry['fontsize'] <= 60) {
            $widget['fontsize'] = (int)$entry['fontsize'];
        }
    }

    // Validate and store iframe-specific block properties
    if ($id === 'iframe') {
        $frameurl = isset($entry['frameurl']) && is_string($entry['frameurl'])
            ? trim($entry['frameurl'])
            : '';
        if ($frameurl === '' || strlen($frameurl) > 2048) {
            dashticz_json_error(400, 'iFrame requires a non-empty URL (max 2048 characters).');
        }
        $widget['frameurl'] = $frameurl;

        // Optional: scrollbars (boolean, default true)
        $widget['scrollbars'] = !isset($entry['scrollbars']) || (bool)$entry['scrollbars'];

        // Optional: height in pixels
        if (isset($entry['iframeHeight']) && is_numeric($entry['iframeHeight'])) {
            $h = (int)$entry['iframeHeight'];
            if ($h > 0 && $h <= 5000) {
                $widget['iframeHeight'] = $h;
            }
        }

        // Optional: scale-to-fit width
        if (isset($entry['scaletofit']) && is_numeric($entry['scaletofit'])) {
            $s = (int)$entry['scaletofit'];
            if ($s > 0 && $s <= 10000) {
                $widget['scaletofit'] = $s;
            }
        }

        // Optional: responsive iframe height expressed as height / width.
        if (isset($entry['aspectratio']) && is_numeric($entry['aspectratio'])) {
            $ratio = (float)$entry['aspectratio'];
            if ($ratio > 0 && $ratio <= 10) {
                $widget['aspectratio'] = $ratio;
                unset($widget['iframeHeight']);
            }
        }

        // Optional: force cache refresh
        if (!empty($entry['forcerefresh'])) {
            $widget['forcerefresh'] = true;
        }

        // Optional: refresh interval in seconds
        if (isset($entry['refresh']) && is_numeric($entry['refresh'])) {
            $r = (int)$entry['refresh'];
            if ($r > 0 && $r <= 86400) {
                $widget['refresh'] = $r;
            }
        }
    }

    // Validate and store xmltvguide-specific block properties
    if ($id === 'xmltvguide') {
        $xmltvurl = isset($entry['xmltvurl']) && is_string($entry['xmltvurl'])
            ? trim($entry['xmltvurl'])
            : '';
        if ($xmltvurl === '' || strlen($xmltvurl) > 2048) {
            dashticz_json_error(400, 'XMLTV TV Guide requires a non-empty XMLTV URL (max 2048 characters).');
        }
        $widget['xmltvurl'] = $xmltvurl;

        // Optional: channel filter (array of channel IDs or display-names)
        if (isset($entry['channels']) && is_array($entry['channels'])) {
            $channels = [];
            foreach ($entry['channels'] as $ch) {
                if (is_string($ch) && strlen($ch) > 0 && strlen($ch) <= 256) {
                    $channels[] = $ch;
                }
            }
            if (count($channels) > 100) {
                dashticz_json_error(400, 'XMLTV TV Guide supports up to 100 channels.');
            }
            $widget['channels'] = $channels;
        }

        // Optional: max items
        if (isset($entry['maxitems']) && is_numeric($entry['maxitems'])) {
            $m = (int)$entry['maxitems'];
            if ($m > 0 && $m <= 500) {
                $widget['maxitems'] = $m;
            }
        }
        if (isset($entry['layout']) && is_numeric($entry['layout'])) {
            $widget['layout'] = ((int)$entry['layout'] === 1) ? 1 : 0;
        }
        if (isset($entry['separator']) && is_string($entry['separator'])) {
            $separator = trim($entry['separator']);
            if ($separator !== '' && strlen($separator) <= 10) {
                $widget['separator'] = $separator;
            }
        }
        if (isset($entry['refresh']) && is_numeric($entry['refresh'])) {
            $r = (int)$entry['refresh'];
            if ($r > 0 && $r <= 86400) {
                $widget['refresh'] = $r;
            }
        }
    }

    // Validate and store Radio (Streamplayer) stations. Written as
    // blocks['streamplayer'].tracks, the same shape a hand-written
    // _STREAMPLAYER_TRACKS entry uses, so DT_streamplayer needs no changes.
    if ($id === 'radio') {
        $trackList = isset($entry['tracks']) && is_array($entry['tracks'])
            ? $entry['tracks']
            : [];
        if (count($trackList) < 1 || count($trackList) > 50) {
            dashticz_json_error(400, 'Radio requires one to fifty stations.');
        }
        $widget['tracks'] = [];
        foreach ($trackList as $index => $track) {
            if (!is_array($track)) {
                dashticz_json_error(400, 'Each radio station requires valid settings.');
            }
            $file = isset($track['file']) && is_string($track['file'])
                ? trim($track['file'])
                : '';
            if ($file === '' || strlen($file) > 2048 || !preg_match('#^https?://[^\s]+$#i', $file)) {
                dashticz_json_error(400, 'Radio station ' . ($index + 1) . ' requires a valid http(s) stream URL.');
            }
            $name = isset($track['name']) && is_string($track['name'])
                ? trim($track['name'])
                : '';
            if ($name === '' || strlen($name) > 100) {
                $name = 'Station ' . ($index + 1);
            }
            $widget['tracks'][] = [
                'track' => $index + 1,
                'name' => $name,
                'file' => $file,
            ];
            if (isset($track['logo']) && is_string($track['logo'])) {
                $logo = trim($track['logo']);
                if ($logo !== '') {
                    if (strlen($logo) <= 2048 && preg_match('#^https?://[^\s]+$#i', $logo)) {
                        // Remote logo: stored as-is
                        $widget['tracks'][count($widget['tracks']) - 1]['logo'] = $logo;
                    } elseif (strlen($logo) <= 255 &&
                        preg_match('#^[^/\\\\\x00-\x1F]+\.(png|jpe?g|svg|gif|webp)$#i', $logo)) {
                        // Local logo: only a bare filename allowed (no slashes, no ..),
                        // Resolved to img/custom/radio/<file> at render time by DT_streamplayer.
                        $widget['tracks'][count($widget['tracks']) - 1]['logo'] = $logo;
                    }
                }
            }
        }
    }

    // Validate and store Domoticz log block properties. Every field is
    // optional: an untouched log widget keeps Dashticz's own defaults
    // (js/components/log.js: scrolltimeout 60, ascending true, auto height).
    if ($id === 'log') {
        if (isset($entry['scrolltimeout']) && is_numeric($entry['scrolltimeout'])) {
            $scrolltimeout = (int)$entry['scrolltimeout'];
            if ($scrolltimeout >= 0 && $scrolltimeout <= 3600) {
                $widget['scrolltimeout'] = $scrolltimeout;
            }
        }
        $widget['ascending'] = !isset($entry['ascending']) || (bool)$entry['ascending'];
        if (isset($entry['maxitems']) && is_numeric($entry['maxitems'])) {
            $maxitems = (int)$entry['maxitems'];
            if ($maxitems > 0 && $maxitems <= 500) {
                $widget['maxitems'] = $maxitems;
            }
        }
        if (isset($entry['logHeight']) && is_numeric($entry['logHeight'])) {
            $logHeight = (int)$entry['logHeight'];
            if ($logHeight > 0 && $logHeight <= 5000) {
                $widget['logHeight'] = $logHeight;
            }
        }
        if (isset($entry['aspectratio']) && is_numeric($entry['aspectratio'])) {
            $ratio = (float)$entry['aspectratio'];
            if ($ratio > 0 && $ratio <= 10) {
                $widget['aspectratio'] = $ratio;
                unset($widget['logHeight']);
            }
        }
    }

    // Validate and store OWM widget block properties. apikey/city/country stay
    // unset unless the user filled them in, so DT_owmwidget's own defaultCfg
    // (js/components/owmwidget.js) keeps falling back to the global
    // config['owm_api']/owm_city/owm_country settings.
    if ($id === 'owm') {
        if (isset($entry['apikey']) && is_string($entry['apikey'])) {
            $apikey = trim($entry['apikey']);
            if ($apikey !== '' && strlen($apikey) <= 100) {
                $widget['apikey'] = $apikey;
            }
        }
        $layout = isset($entry['layout']) && is_numeric($entry['layout']) ? (int)$entry['layout'] : 11;
        $widget['layout'] = ($layout >= 1 && $layout <= 24) ? $layout : 11;
        if (isset($entry['city']) && is_string($entry['city'])) {
            $city = trim($entry['city']);
            if ($city !== '' && strlen($city) <= 100) {
                $widget['city'] = $city;
            }
        }
        if (isset($entry['country']) && is_string($entry['country'])) {
            $country = trim($entry['country']);
            if ($country !== '' && strlen($country) <= 10) {
                $widget['country'] = $country;
            }
        }
    }

    // Validate and store Timegraph block properties.
    if ($id === 'timegraph') {
        if (isset($entry['idx']) && is_numeric($entry['idx'])) {
            $tgIdx = (int)$entry['idx'];
            if ($tgIdx > 0) {
                $widget['idx'] = $tgIdx;
            }
        }
        $numericRanges = [
            'duration' => [1, 86400],
            'xTicks' => [1, 100],
            'yTicks' => [1, 100],
            'animation' => [0, 10000],
            'pointRadius' => [0, 50],
        ];
        foreach ($numericRanges as $prop => $range) {
            if (isset($entry[$prop]) && is_numeric($entry[$prop])) {
                $val = (int)$entry[$prop];
                if ($val >= $range[0] && $val <= $range[1]) {
                    $widget[$prop] = $val;
                }
            }
        }
        if (isset($entry['lineTension']) && is_numeric($entry['lineTension'])) {
            $lineTension = (float)$entry['lineTension'];
            if ($lineTension >= 0 && $lineTension <= 1) {
                $widget['lineTension'] = $lineTension;
            }
        }
        if (array_key_exists('xLabels', $entry)) {
            $widget['xLabels'] = (bool)$entry['xLabels'];
        }
        if (isset($entry['timegraphHeight']) && is_string($entry['timegraphHeight'])) {
            $tgHeight = trim($entry['timegraphHeight']);
            if ($tgHeight !== '' && preg_match('/^\d{1,5}(px|%)?$/', $tgHeight)) {
                $widget['timegraphHeight'] = $tgHeight;
            }
        }
        $tgValues = isset($entry['values']) && is_array($entry['values']) ? $entry['values'] : [];
        if (count($tgValues) > 50) {
            dashticz_json_error(400, 'Timegraph supports up to 50 values.');
        }
        $widget['values'] = [];
        foreach ($tgValues as $tgValue) {
            if (is_string($tgValue)) {
                if ($tgValue === '' || strlen($tgValue) > 100) {
                    continue;
                }
                $widget['values'][] = $tgValue;
            } elseif (is_array($tgValue)) {
                $rowValue = isset($tgValue['value']) && is_string($tgValue['value'])
                    ? trim($tgValue['value'])
                    : '';
                if ($rowValue === '' || strlen($rowValue) > 100) {
                    continue;
                }
                $row = ['value' => $rowValue];
                if (isset($tgValue['idx']) && is_numeric($tgValue['idx'])) {
                    $rowIdx = (int)$tgValue['idx'];
                    if ($rowIdx > 0) {
                        $row['idx'] = $rowIdx;
                    }
                }
                if (isset($tgValue['label']) && is_string($tgValue['label'])) {
                    $rowLabel = trim($tgValue['label']);
                    if ($rowLabel !== '' && strlen($rowLabel) <= 100) {
                        $row['label'] = $rowLabel;
                    }
                }
                $widget['values'][] = $row;
            }
        }
    }

    $widgets[] = $widget;
}

$customDir = __DIR__ . '/../custom';
list($configPath, $cfgFile) = configwriter_resolve_config_path($customDir);
list($config, $readError) = configwriter_read_config($configPath);
if ($readError !== null) {
    dashticz_json_error(500, $readError);
}

$screenNumber = configwriter_parse_screen_number($data, 1);
list($startMarker, $endMarker) = configwriter_editor_markers('widget', $screenNumber);

/*
 * Device/layout editors call this endpoint without a settings payload.
 * Keep previously saved widget config settings unless new ones are provided.
 * Settings are global, so also fall back to the screen-1 widget section.
 */
$existingSettings = configwriter_extract_section_config_settings(
    $config,
    $startMarker,
    $endMarker
);
if (empty($existingSettings) && $screenNumber !== 1) {
    list($s1Start, $s1End) = configwriter_editor_markers('widget', 1);
    $existingSettings = configwriter_extract_section_config_settings(
        $config,
        $s1Start,
        $s1End
    );
}

$config = configwriter_remove_section($config, $startMarker, $endMarker);
$config = rtrim($config);
$blocksOnly = !empty($data['blocksOnly']);

if (!empty($widgets) || !empty($configSettings) || !empty($clearedSettings)) {
    // TAAK1: never let a widget silently take over a block key that a
    // different screen already owns; clone it (screen-prefixed) instead.
    // configwriter_ensure_screen_owned_key() exempts radio/log/sunrise from
    // this, since those are dispatched by their literal block key matching a
    // registered component name, not by a 'type' property or catalog id.
    $owners = configwriter_extract_screen_block_owners($config, $screenNumber);
    $usedKeys = array_keys(configwriter_extract_declared_block_refs($config));
    foreach ($widgets as &$widget) {
        $sharedKey = $widget['key'];
        $widget['key'] = configwriter_ensure_screen_owned_key(
            $widget['key'],
            $screenNumber,
            $owners,
            $usedKeys
        );
        if ($gridMode && $widget['key'] !== $sharedKey) {
            // The grid of this screen has to show the copy, or the saved
            // options would never be seen.
            $config = configwriter_rename_grid_ref(
                $config,
                $screenNumber,
                $sharedKey,
                $widget['key']
            );
        }
    }
    unset($widget);

    $section = '';
    if (!empty($widgets)) {
        $section = configwriter_section_header('BLOCKS') . "\n";
        $section .= "if (typeof blocks === 'undefined') var blocks = {}\n";

        foreach ($widgets as $widget) {
            $props = _widgetBlockProps($widget);
            $section .= configwriter_emit_block_line($widget['key'], $props);
        }

        if (!$blocksOnly) {
            $section .= "\n" . configwriter_section_header('COLUMNS') . "\n";
            $section .= "if (typeof columns === 'undefined') var columns = {}\n";
            $layoutItems = array_map(function ($widget) {
                $item = [
                    'ref' => $widget['key'],
                    'width' => $widget['width'],
                ];
                if ($widget['height'] !== null) {
                    $item['height'] = $widget['height'];
                }
                return $item;
            }, $widgets);
            $columnKeys = [];
            $prefix = configwriter_column_prefix('we', $screenNumber);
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
    }

    if (!empty($configSettings) || !empty($clearedSettings)) {
        // Keep the previously saved settings this save does not touch.
        $merged = array_diff_key($existingSettings, $configSettings, $clearedSettings);
        foreach ($configSettings as $key => $value) {
            $merged[$key] = json_encode($value, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        }
        $section .= configwriter_emit_config_settings($merged, true);
    } elseif (!empty($existingSettings)) {
        $section .= configwriter_emit_config_settings($existingSettings, true);
    }

    $config .= configwriter_wrap_section($startMarker, $endMarker, $section);
}

$writeError = configwriter_write_config($configPath, $customDir, $config);
if ($writeError !== null) {
    dashticz_json_error(500, $writeError);
}

header('Content-Type: application/json');
echo json_encode([
    'success' => true,
    'blockKeys' => array_map(function ($widget) {
        return $widget['key'];
    }, $widgets),
]);

function _widgetBlockProps($widget)
{
    $props = [
        'width' => $widget['width'],
        'title' => 'Widget',
    ];
    if ($widget['height'] !== null) {
        $props['height'] = $widget['height'];
    }

    switch ($widget['id']) {
        case 'weather':
            $props['type'] = 'weather';
            $props['widget_provider'] = 'openweather';
            $props['title'] = 'Weer';
            $props['showRain'] = !empty($widget['showRain']);
            $props['showDescription'] = !empty($widget['showDescription']);
            $props['showWind'] = !empty($widget['showWind']);
            $props['showGust'] = !empty($widget['showGust']);
            $props['icons'] = $widget['icons'];
            break;
        case 'garbage':
            $props['type'] = 'garbage';
            $props['title'] = isset($widget['displayTitle']) ? $widget['displayTitle'] : 'Afval';
            $props['maxitems'] = $widget['maxitems'];
            $props['maxdays'] = $widget['maxdays'];
            $props = array_merge($props, $widget['garbageTile']);
            break;
        case 'postnl':
            $props['type'] = 'postnl';
            $props['title'] = 'Parcel Tracker';
            break;
        case 'hpilo':
            $props['type'] = 'hpilo';
            $props['title'] = 'HP iLO';
            break;
        case 'spotify':
            $props['type'] = 'spotify';
            $props['title'] = 'Spotify';
            break;
        case 'sonarr':
            $props['type'] = 'sonarr';
            $props['title'] = 'Sonarr';
            $props['title_position'] = 'left';
            $props['view'] = 'banner';
            break;
        case 'clock':
            $props['type'] = $widget['clockType'];
            $props['title'] = 'Klok';
            if (isset($widget['scale'])) {
                $props['scale'] = $widget['scale'];
            }
            if ($widget['clockType'] === 'flipclock') {
                $props['showSeconds'] = !empty($widget['showSeconds']);
                $props['clockFace'] = $widget['clockFace'];
            }
            if ($widget['clockType'] === 'stationclock') {
                foreach ([
                    'body',
                    'dial',
                    'hourhand',
                    'minutehand',
                    'secondhand',
                    'boss',
                    'minutehandbehavior',
                    'secondhandbehavior',
                ] as $prop) {
                    if (isset($widget[$prop])) {
                        $props[$prop] = $widget[$prop];
                    }
                }
            }
            break;
        case 'calendar':
            $props['type'] = 'calendar';
            $props['title'] = 'Kalender';
            $props['icalurl'] = $widget['icalurl'];
            $props['maxitems'] = $widget['maxitems'];
            break;
        case 'secpanel':
            $props['type'] = 'secpanel';
            $props['title'] = 'Security Panel';
            break;
        case 'publictransport':
            $props['type'] = 'publictransport';
            $props['title'] = 'OV';
            $props['provider'] = $widget['provider'];
            $props['station'] = $widget['station'];
            $props['results'] = 5;
            $props['show_via'] = true;
            break;
        case 'trafficinfo':
            $props['title'] = 'Traffic';
            $props['trafficJams'] = $widget['trafficJams'];
            $props['roadWorks'] = $widget['roadWorks'];
            $props['results'] = $widget['results'];
            $props['maxDistance'] = $widget['maxDistance'];
            if (isset($widget['latitude'])) {
                $props['latitude'] = $widget['latitude'];
            }
            if (isset($widget['longitude'])) {
                $props['longitude'] = $widget['longitude'];
            }
            $props['filter'] = $widget['filter'];
            if ($widget['road'] !== '') {
                $props['road'] = $widget['road'];
            }
            if (isset($widget['fontsize'])) {
                $props['fontsize'] = $widget['fontsize'];
            }
            if ($widget['showemptyroads'] !== false) {
                $props['showemptyroads'] = $widget['showemptyroads'];
            }
            break;
        case 'alarmmeldingen':
            $props['type'] = 'alarmmeldingen';
            $props['title'] = '112';
            $props['rss'] = $widget['rss'];
            $props['results'] = 5;
            if (!empty($widget['filter'])) {
                $props['filter'] = $widget['filter'];
            }
            if (isset($widget['fontsize'])) {
                $props['fontsize'] = $widget['fontsize'];
            }
            break;
        case 'camera':
            $props['type'] = 'camera';
            $props['title'] = isset($widget['cameraTitle'])
                ? $widget['cameraTitle']
                : 'Camera';
            if (!empty($widget['cameras'])) {
                $props['cameras'] = $widget['cameras'];
            } else {
                $props['imageUrl'] = $widget['imageUrl'];
                if (!empty($widget['videoUrl'])) {
                    $props['videoUrl'] = $widget['videoUrl'];
                }
            }
            break;
        case 'map':
            $props['type'] = 'map';
            $props['title'] = 'Google Maps';
            $props['showtraffic'] = true;
            break;
        case 'longfonds':
            // Widget id/key stay 'longfonds' for backward compatibility; the
            // block itself now renders through the WAQI (World Air Quality
            // Index) component, configured via the global waqi_city/
            // waqi_layout settings.
            $props['type'] = 'waqi';
            $props['title'] = 'Air Quality';
            break;
        case 'moon':
            $props['type'] = 'moon';
            $props['title'] = 'Moon';
            break;
        case 'news':
            $props['type'] = 'news';
            $props['title'] = 'News';
            break;
        case 'iframe':
            // iframe widget: generates a block with frameurl for the DT_frame component
            $props['title'] = 'iFrame';
            $props['frameurl'] = $widget['frameurl'];
            $props['scrollbars'] = !empty($widget['scrollbars']);
            if (!empty($widget['iframeHeight'])) {
                // Override the column height with the configured iframe height
                $props['height'] = $widget['iframeHeight'];
            }
            if (!empty($widget['scaletofit'])) {
                $props['scaletofit'] = $widget['scaletofit'];
            }
            if (!empty($widget['aspectratio'])) {
                // Responsive sizing takes precedence over the legacy fixed height.
                unset($props['height']);
                $props['aspectratio'] = $widget['aspectratio'];
            }
            if (!empty($widget['forcerefresh'])) {
                $props['forcerefresh'] = true;
            }
            if (!empty($widget['refresh'])) {
                $props['refresh'] = $widget['refresh'];
            }
            break;
        case 'xmltvguide':
            $props['type'] = 'xmltvguide';
            // xmltvguide widget: TV programme guide from an XMLTV-format URL
            $props['title'] = 'TV Guide';
            break;
        case 'radio':
            // No 'type' here: DT_streamplayer is dispatched by its block key
            // ('streamplayer') matching the component name directly, exactly
            // like a hand-written blocks['streamplayer'] = {tracks: [...]}.
            $props['title'] = 'Radio';
            $props['tracks'] = $widget['tracks'];
            break;
        case 'log':
            // Unlike radio/streamplayer, a log widget's block key is no
            // longer always the literal 'log' (see
            // configwriter_is_component_dispatched_key()): a second screen's
            // log widget gets a screen-prefixed key so screens stop sharing
            // one config. Dashticz._mount only matches components['log'] by
            // exact key, so an explicit type:'log' is required for the
            // cloned key to still dispatch to DT_log (same convention as a
            // hand-written blocks['weather'] = {type: 'weather'}).
            $props['type'] = 'log';
            $props['title'] = 'Domoticz log';
            if (isset($widget['scrolltimeout'])) {
                $props['scrolltimeout'] = $widget['scrolltimeout'];
            }
            $props['ascending'] = !empty($widget['ascending']);
            if (isset($widget['maxitems'])) {
                $props['maxitems'] = $widget['maxitems'];
            }
            if (isset($widget['logHeight'])) {
                // Override the generic column-packing height with the
                // block's own literal pixel height (same pattern as iframe).
                $props['height'] = $widget['logHeight'];
            }
            if (isset($widget['aspectratio'])) {
                // Responsive sizing takes precedence over a fixed height.
                unset($props['height']);
                $props['aspectratio'] = $widget['aspectratio'];
            }
            break;
        case 'sunrise':
            // No 'type' here: blocks.js's convertBlock() derives block.type
            // from the bare 'sunrise' key automatically when it's used
            // directly in a columns[]/screens[] blocks array.
            $props['title'] = 'Sunrise';
            break;
        case 'owm':
            $props['type'] = 'owmwidget';
            $props['title'] = 'Weather';
            $props['layout'] = $widget['layout'];
            if (isset($widget['apikey'])) {
                $props['apikey'] = $widget['apikey'];
            }
            if (isset($widget['city'])) {
                $props['city'] = $widget['city'];
            }
            if (isset($widget['country'])) {
                $props['country'] = $widget['country'];
            }
            break;
        case 'timegraph':
            $props['type'] = 'timegraph';
            $props['title'] = 'Timegraph';
            if (isset($widget['idx'])) {
                $props['idx'] = $widget['idx'];
            }
            foreach (['duration', 'xTicks', 'yTicks', 'animation', 'lineTension', 'pointRadius'] as $tgProp) {
                if (isset($widget[$tgProp])) {
                    $props[$tgProp] = $widget[$tgProp];
                }
            }
            if (array_key_exists('xLabels', $widget)) {
                $props['xLabels'] = $widget['xLabels'];
            }
            if (!empty($widget['values'])) {
                $props['values'] = $widget['values'];
            }
            if (isset($widget['timegraphHeight'])) {
                // Override the generic column-packing height with the
                // block's own literal CSS height (same pattern as iframe/log).
                $props['height'] = $widget['timegraphHeight'];
            }
            break;
    }

    if (isset($widget['title']) && is_string($widget['title'])) {
        $title = trim($widget['title']);
        if ($title !== '' && strlen($title) <= 100) {
            $props['title'] = $title;
        }
    }
    if (!empty($widget['hide_title'])) {
        $props['hide_title'] = true;
    }
    if ($widget['icon'] !== null) {
        $props['icon'] = $widget['icon'];
    }
    if (!empty($widget['hide_data'])) {
        $props['hide_data'] = true;
    }
    if (isset($widget['last_update'])) {
        $props['last_update'] = $widget['last_update'] === true;
    }
    if (!empty($widget['custom_fields'])) {
        // Custom fields are merged last so users can intentionally override a
        // normal widget option such as layout, maxitems or title. Core identity
        // and editor-management properties are rejected during validation.
        foreach ($widget['custom_fields'] as $field => $value) {
            $props[$field] = $value;
        }
    }

    return $props;
}
