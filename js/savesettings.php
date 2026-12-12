<?php
require_once(__DIR__ . '/../vendor/dashticz/security.php');
require_once(__DIR__ . '/configwriter.php');

dashticz_require_same_origin();
dashticz_require_csrf();

if (!isset($_SERVER['REQUEST_METHOD']) || $_SERVER['REQUEST_METHOD'] !== 'POST') {
    dashticz_json_error(405, 'Only POST requests are allowed.');
}

$customDir = __DIR__ . '/../custom';
list($configPath, $cfgFile) = configwriter_resolve_config_path($customDir);
$submittedSettings = [];
foreach ($_POST as $name => $serializedValue) {
    if (!preg_match('/^[A-Za-z0-9_]+$/', $name)) {
        dashticz_json_error(400, 'Invalid setting name.');
    }

    if (!is_string($serializedValue)) {
        dashticz_json_error(400, 'Invalid value for setting ' . $name . '.');
    }

    $value = json_decode($serializedValue, true);
    if (
        json_last_error() !== JSON_ERROR_NONE
        || is_array($value)
        || is_object($value)
        || (is_float($value) && !is_finite($value))
    ) {
        dashticz_json_error(400, 'Invalid value for setting ' . $name . '.');
    }

    $submittedSettings[$name] = $value;
}

list($config, $readError) = configwriter_read_config($configPath);
if ($readError !== null) {
    dashticz_json_error(500, $readError);
}
if (strpos($config, 'var config = {}') === false) {
    dashticz_json_error(409, $cfgFile . ' does not contain the expected config marker.');
}
// Changing the dashboard-wide gridColumns/rowHeight default is a deliberate
// signal that every grid screen should follow it - clear any per-screen
// override for that same property so the new default actually reaches
// screens that already had their own value pinned (see
// configwriter_remove_grid_default_overrides()).
foreach (['gridColumns', 'rowHeight'] as $gridDefaultProperty) {
    if (array_key_exists($gridDefaultProperty, $submittedSettings)) {
        $config = configwriter_remove_grid_default_overrides(
            $config,
            $gridDefaultProperty
        );
    }
}
$config = configwriter_upsert_root_config_settings(
    $config,
    $submittedSettings,
    false
);
$writeError = configwriter_write_config($configPath, $customDir, $config);
if ($writeError !== null) {
    dashticz_json_error(500, $writeError);
}

header('Content-Type: application/json');
echo json_encode(array('success' => true));
