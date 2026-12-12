<?php
require_once(__DIR__ . '/security.php');

dashticz_require_same_origin();
header("Cache-Control: no-store, no-cache, must-revalidate, max-age=0");
header("Cache-Control: post-check=0, pre-check=0", false);
header("Pragma: no-cache");

try {
    $url = isset($_GET['url']) ? (string) $_GET['url'] : '';
    $url = dashticz_validate_remote_url($url, true);

    $cacheFile = dashticz_xmltv_cache_file($url);
    $ttl = 86400;
    $cached = dashticz_xmltv_read_cache($cacheFile, $ttl);
    if ($cached !== null) {
        dashticz_xmltv_send_headers();
        echo $cached;
        exit;
    }

    try {
        $response = dashticz_fetch_remote($url, 20971520, 3, true);
        $xml = dashticz_xmltv_normalize_response(
            $response['body'],
            $response['contentType'],
            $response['contentEncoding'],
            $url
        );
        dashticz_xmltv_write_cache($cacheFile, $xml);
    } catch (RuntimeException $error) {
        $stale = dashticz_xmltv_read_cache($cacheFile, 0);
        if ($stale === null) {
            throw $error;
        }
        $xml = $stale;
    }

    dashticz_xmltv_send_headers();
    echo $xml;
} catch (RuntimeException $error) {
    dashticz_json_error(400, $error->getMessage());
}

// The body comes from a remote server: nosniff and the sandbox policy keep a
// document with scripts (XHTML) from running in the dashboard origin when the
// address is opened as a page. The widget only reads it as text.
function dashticz_xmltv_send_headers()
{
    foreach (dashticz_remote_response_headers('application/xml; charset=UTF-8') as $header) {
        header($header);
    }
}

function dashticz_xmltv_cache_file($url)
{
    $baseDir = dashticz_cache_dir('xmltv');
    // No writable cache folder: the file is downloaded without caching.
    return $baseDir === null ? null : $baseDir . '/' . sha1($url) . '.xml';
}

function dashticz_xmltv_read_cache($cacheFile, $ttl)
{
    if ($cacheFile === null || !is_file($cacheFile)) {
        return null;
    }
    if ($ttl > 0) {
        $age = time() - (int) @filemtime($cacheFile);
        if ($age > $ttl) {
            return null;
        }
    }
    $body = @file_get_contents($cacheFile);
    return ($body === false || $body === '') ? null : $body;
}

function dashticz_xmltv_write_cache($cacheFile, $xml)
{
    if ($cacheFile === null) {
        return;
    }
    // A unique temporary file: parallel requests must not share one name.
    $tmpFile = @tempnam(dirname($cacheFile), 'xmltv');
    if ($tmpFile === false) {
        return;
    }
    if (@file_put_contents($tmpFile, $xml) === false) {
        @unlink($tmpFile);
        return;
    }
    @chmod($tmpFile, 0664);
    @rename($tmpFile, $cacheFile);
}

function dashticz_xmltv_normalize_response($body, $contentType, $contentEncoding, $url)
{
    if (!is_string($body) || $body === '') {
        throw new RuntimeException('Remote XMLTV response is empty.');
    }

    $xml = $body;
    $type = strtolower((string) $contentType);
    $encoding = strtolower((string) $contentEncoding);
    $path = strtolower((string) parse_url($url, PHP_URL_PATH));

    if (substr($xml, 0, 2) === "\x1f\x8b"
        || strpos($type, 'gzip') !== false
        || strpos($encoding, 'gzip') !== false
        || preg_match('/\.gz$/', $path)
    ) {
        $xml = dashticz_xmltv_decode_gzip($xml);
    } elseif (substr($xml, 0, 4) === "PK\x03\x04"
        || substr($xml, 0, 4) === "PK\x05\x06"
        || substr($xml, 0, 4) === "PK\x07\x08"
        || strpos($type, 'zip') !== false
        || preg_match('/\.zip$/', $path)
    ) {
        $xml = dashticz_xmltv_extract_zip($xml);
    }

    if (!dashticz_xmltv_looks_like_xml($xml)) {
        throw new RuntimeException('Remote XMLTV response is not valid XML.');
    }

    if (strlen($xml) > 62914560) {
        throw new RuntimeException('Remote XMLTV response exceeds the size limit.');
    }

    return $xml;
}

function dashticz_xmltv_decode_gzip($body)
{
    if (!function_exists('gzdecode')) {
        throw new RuntimeException('GZip-compressed XMLTV files are not supported on this PHP installation.');
    }
    // The limit applies to the unpacked data: a small file can hold gigabytes.
    $decoded = @gzdecode($body, 62914561);
    if (!is_string($decoded) || $decoded === '' || strlen($decoded) > 62914560) {
        throw new RuntimeException('Unable to decompress the XMLTV GZip file.');
    }
    return $decoded;
}

function dashticz_xmltv_extract_zip($body)
{
    if (!class_exists('ZipArchive')) {
        throw new RuntimeException('ZIP-compressed XMLTV files are not supported on this PHP installation.');
    }

    $tmpFile = tempnam(sys_get_temp_dir(), 'dtxmltvzip_');
    if ($tmpFile === false) {
        throw new RuntimeException('Unable to create a temporary XMLTV ZIP file.');
    }
    if (@file_put_contents($tmpFile, $body, LOCK_EX) === false) {
        @unlink($tmpFile);
        throw new RuntimeException('Unable to prepare the XMLTV ZIP file.');
    }

    $zip = new ZipArchive();
    $opened = $zip->open($tmpFile);
    if ($opened !== true) {
        @unlink($tmpFile);
        throw new RuntimeException('Unable to open the XMLTV ZIP file.');
    }

    $candidateIndex = -1;
    for ($i = 0; $i < $zip->numFiles; $i++) {
        $stat = $zip->statIndex($i);
        if (!is_array($stat) || empty($stat['name']) || substr($stat['name'], -1) === '/') {
            continue;
        }
        if (!empty($stat['size']) && (int) $stat['size'] > 62914560) {
            continue;
        }
        if ($candidateIndex === -1) {
            $candidateIndex = $i;
        }
        if (preg_match('/\.(xml|xmltv)$/i', $stat['name'])) {
            $candidateIndex = $i;
            break;
        }
    }

    if ($candidateIndex === -1) {
        $zip->close();
        @unlink($tmpFile);
        throw new RuntimeException('The XMLTV ZIP file does not contain a supported XML file.');
    }

    // The size in the header of the ZIP file is not trusted: read at most one
    // byte more than the limit.
    $xml = $zip->getFromIndex($candidateIndex, 62914561);
    $zip->close();
    @unlink($tmpFile);

    if (!is_string($xml) || $xml === '' || strlen($xml) > 62914560) {
        throw new RuntimeException('Unable to read XMLTV data from the ZIP file.');
    }

    return $xml;
}

function dashticz_xmltv_looks_like_xml($body)
{
    $body = preg_replace('/^\xEF\xBB\xBF/', '', (string) $body);
    return preg_match('/^\s*</', $body) === 1;
}
