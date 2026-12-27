<?php

/* Server-side log of Dashticz (custom/logs/dashticz.log).
   One JSON object per line: {"t": ISO time, "l": level, "s": source, "m": message}.
   Levels: error, warning, action, debug. Sources: js (written by js/log.php for the
   browser) and php (the PHP bridges themselves).
   The log rotates at 1 MB and keeps 3 older files. The folder is never served
   (.htaccess for Apache, docker/default.conf for nginx). Every message is
   masked (passwords, tokens, keys) and cut to a safe length before it is
   written, so a log never holds secrets. */

const DASHTICZ_LOG_LEVELS = array('error', 'warning', 'action', 'debug');
const DASHTICZ_LOG_MAX_BYTES = 1048576;
const DASHTICZ_LOG_KEEP = 3;
const DASHTICZ_LOG_MAX_MESSAGE = 1000;
const DASHTICZ_LOG_MAX_PER_MINUTE = 200;

function dashticz_log_dir()
{
    $root = dirname(__DIR__, 2) . '/custom/logs';
    if (!is_dir($root)) {
        @mkdir($root, 0775, true);
    }
    if (!is_dir($root) || !is_writable($root)) {
        return null;
    }
    if (function_exists('dashticz_protect_cache_root')) {
        dashticz_protect_cache_root($root);
    }
    return $root;
}

function dashticz_log_file()
{
    $dir = dashticz_log_dir();
    return $dir === null ? null : $dir . '/dashticz.log';
}

/* Hides the value of passwords, tokens, keys and similar names, user:password
   in URLs and Bearer tokens. */
function dashticz_log_mask($text)
{
    $text = (string) $text;
    $text = preg_replace('#//[^/@\s:]+:[^/@\s]+@#', '//***@', $text);
    $text = preg_replace('/Bearer\s+[A-Za-z0-9._~+\/=-]+/i', 'Bearer ***', $text);
    $text = preg_replace(
        '/((?:pass(?:word|wd)?|pwd|pw|token|secret|api[_-]?key|apikey|authorization|auth|key|pin(?:code)?)["\']?\]?\s*[:=]\s*["\']?)[^&\s"\',}]+/i',
        '$1***',
        $text
    );
    return $text;
}

function dashticz_log_clean_message($message)
{
    $message = dashticz_log_mask(preg_replace('/[\x00-\x08\x0B-\x1F\x7F]/', ' ', (string) $message));
    if (function_exists('mb_substr')) {
        return mb_substr($message, 0, DASHTICZ_LOG_MAX_MESSAGE, 'UTF-8');
    }
    return substr($message, 0, DASHTICZ_LOG_MAX_MESSAGE);
}

function dashticz_log_rotate($file)
{
    clearstatcache(true, $file);
    if (!is_file($file) || filesize($file) < DASHTICZ_LOG_MAX_BYTES) {
        return;
    }
    @unlink($file . '.' . DASHTICZ_LOG_KEEP);
    for ($i = DASHTICZ_LOG_KEEP - 1; $i >= 1; $i--) {
        if (is_file($file . '.' . $i)) {
            @rename($file . '.' . $i, $file . '.' . ($i + 1));
        }
    }
    @rename($file, $file . '.1');
}

/* Appends one line. Returns false when the level is unknown or the log can't
   be written. Never throws: logging must not break a request. */
function dashticz_log_write($level, $source, $message, $time = null)
{
    if (!in_array($level, DASHTICZ_LOG_LEVELS, true) || !in_array($source, array('js', 'php'), true)) {
        return false;
    }
    $file = dashticz_log_file();
    if ($file === null) {
        return false;
    }
    $line = json_encode(array(
        't' => $time !== null ? $time : gmdate('Y-m-d\TH:i:s\Z'),
        'l' => $level,
        's' => $source,
        'm' => dashticz_log_clean_message($message),
    ), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($line === false) {
        return false;
    }
    $lock = @fopen($file . '.lock', 'c');
    if (!$lock) {
        return false;
    }
    $ok = false;
    if (flock($lock, LOCK_EX)) {
        dashticz_log_rotate($file);
        $ok = @file_put_contents($file, $line . "\n", FILE_APPEND) !== false;
        flock($lock, LOCK_UN);
    }
    fclose($lock);
    return $ok;
}

/* Allows at most DASHTICZ_LOG_MAX_PER_MINUTE lines per minute from the
   browser, so a broken or abusive client can't fill the disk. Returns how
   many of $count lines may be written. */
function dashticz_log_allowance($count)
{
    $dir = dashticz_log_dir();
    if ($dir === null) {
        return 0;
    }
    $handle = @fopen($dir . '/.rate', 'c+');
    if (!$handle) {
        return 0;
    }
    $allowed = 0;
    if (flock($handle, LOCK_EX)) {
        $minute = (int) floor(time() / 60);
        $parts = explode(' ', trim((string) stream_get_contents($handle)));
        $used = (count($parts) === 2 && (int) $parts[0] === $minute) ? (int) $parts[1] : 0;
        $allowed = max(0, min($count, DASHTICZ_LOG_MAX_PER_MINUTE - $used));
        ftruncate($handle, 0);
        rewind($handle);
        fwrite($handle, $minute . ' ' . ($used + $allowed));
        flock($handle, LOCK_UN);
    }
    fclose($handle);
    return $allowed;
}

/* The newest $limit entries (newest last), optionally of one level. */
function dashticz_log_read($limit = 300, $level = '')
{
    $file = dashticz_log_file();
    $entries = array();
    if ($file === null) {
        return $entries;
    }
    // Oldest file first: dashticz.log.3 ... dashticz.log.
    $files = array();
    for ($i = DASHTICZ_LOG_KEEP; $i >= 1; $i--) {
        $files[] = $file . '.' . $i;
    }
    $files[] = $file;
    foreach ($files as $path) {
        if (!is_file($path) || is_link($path)) {
            continue;
        }
        $lines = @file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        foreach ($lines ?: array() as $line) {
            $entry = json_decode($line, true);
            if (!is_array($entry) || !isset($entry['l'], $entry['m'])) {
                continue;
            }
            if ($level !== '' && $entry['l'] !== $level) {
                continue;
            }
            $entries[] = $entry;
        }
        if (count($entries) > $limit * 2) {
            $entries = array_slice($entries, -$limit);
        }
    }
    return array_slice($entries, -$limit);
}

function dashticz_log_clear()
{
    $file = dashticz_log_file();
    if ($file === null) {
        return;
    }
    @unlink($file);
    for ($i = 1; $i <= DASHTICZ_LOG_KEEP; $i++) {
        @unlink($file . '.' . $i);
    }
}

/* Splits "a:1, b:'x,y', c:[1,2]" on the commas outside quotes and brackets. */
function dashticz_log_split_props($body)
{
    $parts = array();
    $depth = 0;
    $quote = '';
    $start = 0;
    $length = strlen($body);
    for ($i = 0; $i < $length; $i++) {
        $c = $body[$i];
        if ($quote !== '') {
            if ($c === '\\') {
                $i++;
            } elseif ($c === $quote) {
                $quote = '';
            }
        } elseif ($c === '"' || $c === "'") {
            $quote = $c;
        } elseif ($c === '{' || $c === '[' || $c === '(') {
            $depth++;
        } elseif ($c === '}' || $c === ']' || $c === ')') {
            $depth--;
        } elseif ($c === ',' && $depth === 0) {
            $parts[] = substr($body, $start, $i - $start);
            $start = $i + 1;
        }
    }
    $parts[] = substr($body, $start);
    $props = array();
    foreach ($parts as $part) {
        if (preg_match('/^\s*["\']?([A-Za-z0-9_.-]+)["\']?\s*:\s*(.*?)\s*$/s', $part, $m)) {
            $props[$m[1]] = $m[2];
        }
    }
    return $props;
}

/* Settings and blocks of a config file by name: config["x"] = 1; and
   blocks['b'] = {a:1}; (the last one wins). Other lines are returned apart. */
function dashticz_log_parse_config($text)
{
    $keyed = array();
    $other = array();
    foreach (preg_split('/\R/', (string) $text) as $line) {
        $line = trim($line);
        if ($line === '') {
            continue;
        }
        if (strpos($line, '//') === 0) {
            continue; // a comment, such as the device-editor markers
        }
        if (preg_match('/^([A-Za-z_]+(?:\[[^\]]+\])+)\s*=\s*(.*?);?$/s', $line, $m)) {
            $keyed[str_replace('"', "'", $m[1])] = $m[2];
        } else {
            $other[] = $line;
        }
    }
    return array($keyed, $other);
}

/* config['logLevel'] -> "setting logLevel", blocks['device_492'] -> "block device_492". */
function dashticz_log_item_name($name)
{
    $kinds = array('config' => 'setting', 'blocks' => 'block', 'screens' => 'screen', 'standby_screen' => 'standby screen');
    if (preg_match("/^([A-Za-z_]+)\['([^']+)'\]$/", $name, $m) && isset($kinds[$m[1]])) {
        $label = $kinds[$m[1]] . ' ' . $m[2];
        $names = isset($GLOBALS['dashticz_log_names']) ? $GLOBALS['dashticz_log_names'] : array();
        if ($m[1] === 'blocks' && strpos($m[2], 'device_') === 0 && isset($names[substr($m[2], 7)]) && $names[substr($m[2], 7)] !== '') {
            $label = 'device "' . $names[substr($m[2], 7)] . '" [' . substr($m[2], 7) . ']';
        }
        return $label;
    }
    return $name;
}

/* The screen that wrote the file. */
function dashticz_log_screen_name($script)
{
    $names = array(
        'savesettings.php' => 'Settings',
        'saveblocks.php' => 'Device Config',
        'savewidgets.php' => 'Widget Config',
        'savegridlayout.php' => 'Layout Editor',
        'savelayout.php' => 'Layout Editor',
        'savescreens.php' => 'Screens',
        'savecustomcss.php' => 'Theme / custom CSS',
        'savedevicerules.php' => 'Device Rules',
        'saveconfigmode.php' => 'Config mode',
    );
    return isset($names[$script]) ? $names[$script] : $script;
}

/* How a block property is called on the screen. */
function dashticz_log_prop_label($prop)
{
    $labels = array(
        'width' => 'Width', 'title' => 'Title', 'icon' => 'Icon', 'compactLayout' => 'Layout',
        'compactIcons' => 'Icons per level', 'hide_data' => 'Hide data', 'last_update' => 'Last update',
        'hide_title' => 'Hide title', 'switch' => 'Switch',
    );
    return isset($labels[$prop]) ? $labels[$prop] : $prop;
}

function dashticz_log_short_value($value)
{
    $value = (string) $value;
    return strlen($value) > 60 ? substr($value, 0, 57) . '...' : $value;
}

function dashticz_log_sensitive_name($name)
{
    return (bool) preg_match('/pass|pwd|token|secret|key|auth|pin/i', $name);
}

/* Logs what changed in a saved file ("action" level, written always: the
   browser log level only filters browser messages). $label names the file,
   for example CONFIG.js. A setting or block is listed by name with the
   properties that changed (old -> new); the value of a password, token or
   key is never shown. At most 10 items. Everything is masked like every log
   message. */
function dashticz_log_file_change($label, $old, $new)
{
    list($oldKeyed, $oldOther) = dashticz_log_parse_config($old);
    list($newKeyed, $newOther) = dashticz_log_parse_config($new);
    $items = array();
    foreach ($newKeyed as $name => $value) {
        if (!array_key_exists($name, $oldKeyed)) {
            $items[] = dashticz_log_item_name($name) . ' added';
            continue;
        }
        $before = $oldKeyed[$name];
        if ($before === $value) {
            continue;
        }
        $isObject = $value !== '' && $value[0] === '{' && $before !== '' && $before[0] === '{';
        if (!$isObject) {
            $hidden = dashticz_log_sensitive_name($name);
            $items[] = dashticz_log_item_name($name) . ': ' . ($hidden ? 'changed (value hidden)' : 'was ' . dashticz_log_short_value($before) . ', now ' . dashticz_log_short_value($value));
            continue;
        }
        $oldProps = dashticz_log_split_props(substr($before, 1, -1));
        $newProps = dashticz_log_split_props(substr($value, 1, -1));
        $changes = array();
        foreach ($newProps as $prop => $propValue) {
            if (!array_key_exists($prop, $oldProps)) {
                $changes[] = dashticz_log_prop_label($prop) . ' added' . (dashticz_log_sensitive_name($prop) ? '' : ' (' . dashticz_log_short_value($propValue) . ')');
            } elseif ($oldProps[$prop] !== $propValue) {
                $changes[] = dashticz_log_sensitive_name($prop)
                    ? dashticz_log_prop_label($prop) . ' changed (value hidden)'
                    : dashticz_log_prop_label($prop) . ' was ' . dashticz_log_short_value($oldProps[$prop]) . ', now ' . dashticz_log_short_value($propValue);
            }
        }
        foreach ($oldProps as $prop => $propValue) {
            if (!array_key_exists($prop, $newProps)) {
                $changes[] = dashticz_log_prop_label($prop) . ' removed';
            }
        }
        $items[] = dashticz_log_item_name($name) . ': ' . ($changes ? implode('; ', $changes) : 'reformatted');
    }
    foreach ($oldKeyed as $name => $value) {
        if (!array_key_exists($name, $newKeyed)) {
            $items[] = dashticz_log_item_name($name) . ' removed';
        }
    }
    // Lines that are not a setting (CSS, comments, rules): the changed lines.
    $removed = array_values(array_diff($oldOther, $newOther));
    $added = array_values(array_diff($newOther, $oldOther));
    foreach (array_slice($removed, 0, 3) as $line) {
        $items[] = 'line removed: ' . dashticz_log_short_value($line);
    }
    foreach (array_slice($added, 0, 3) as $line) {
        $items[] = 'line added: ' . dashticz_log_short_value($line);
    }
    // A pure reformat (the same settings, other layout) is not a change.
    $items = array_values(array_filter($items, function ($item) {
        return !preg_match('/: reformatted$/', $item);
    }));
    $script = basename((string) ($_SERVER['SCRIPT_NAME'] ?? ''));
    if (!$items) {
        // savegridlayout.php follows every block save and only moves blocks.
        if ($script === 'savegridlayout.php') {
            return true;
        }
        return dashticz_log_write('action', 'php', 'Saved ' . dashticz_log_screen_name($script) . ' (' . $label . '): nothing changed');
    }
    $more = count($items) - 10;
    $message = 'Saved ' . dashticz_log_screen_name($script) . ' (' . $label . ') - ' . implode(' | ', array_slice($items, 0, 10)) . ($more > 0 ? ' | ... +' . $more . ' more' : '');
    return dashticz_log_write('action', 'php', $message);
}
