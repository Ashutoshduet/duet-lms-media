<?php
// DUET STEM: keeps the copies of the DUET apps on this website the same as the live copy on GitHub Pages.
//
// Where it lives: the site's private/ folder (/home/duet12/web/duetpower.in/private/duet-sync.php),
// which the web cannot reach. A Hestia cron job runs it every 10 minutes:
//     /usr/bin/php /home/duet12/web/duetpower.in/private/duet-sync.php >/dev/null 2>&1
// It needs no password or key: it only reads public files from GitHub Pages. What it did goes to
// duet-sync.log next to it.
//
// How it stays safe:
//  - nothing happens unless the app's offline worker (sw.js) on GitHub has a new VERSION;
//  - only the files that worker lists are fetched, and each must have the exact SHA-1 and size the worker gives;
//  - every changed file is downloaded first; if any one fails, nothing on the site changes (the next run tries again);
//  - then the files go in place, then offline.json, and sw.js last, so a phone never starts on half an update;
//  - file names are checked, so nothing can be written outside the app's own folder.
// By hand:  php duet-sync.php --dry   (only says what would change)   php duet-sync.php --force   (rechecks every file)

if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }

const SRC = 'https://ashutoshduet.github.io/duet-lms-media/';

// GitHub folder => folder in public_html. "extra": files the worker does not list (the licence texts the credits page links to).
$APPS = [
    'robotics/' => ['to' => 'robotics/lab/', 'extra' => [
        'fonts/OFL-ibm-plex.txt', 'fonts/OFL-noto-indic.txt', 'lib/LICENSE-three.txt',
        'lib/qr/LICENSE-jsQR.txt', 'lib/qr/LICENSE-qrcode-generator.txt',
    ]],
];
// Single files: GitHub path => path in public_html. The lab reads its class and licence list one folder above itself.
$SINGLE = ['licences.json' => 'robotics/licences.json'];

$WEB = dirname(__DIR__) . '/public_html/';
$LOG = __DIR__ . '/duet-sync.log';
$DRY = in_array('--dry', $argv, true);
$FORCE = in_array('--force', $argv, true);
$TALK = in_array('--dry', $argv, true) || in_array('--force', $argv, true) || in_array('-v', $argv, true);

function say($m) {
    global $LOG, $DRY, $TALK;
    $line = gmdate('Y-m-d H:i:s') . 'Z ' . ($DRY ? '[dry] ' : '') . $m . "\n";
    if ($TALK) echo $line;
    if ($DRY) return;
    if (is_file($LOG) && filesize($LOG) > 200000) { $t = file_get_contents($LOG); file_put_contents($LOG, substr($t, -100000)); }
    file_put_contents($LOG, $line, FILE_APPEND);
}

// One GET. Returns the body only for a 200 answer, otherwise null.
function get($url, $timeout = 90) {
    if (function_exists('curl_init')) {
        $c = curl_init($url);
        curl_setopt_array($c, [
            CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 3,
            CURLOPT_CONNECTTIMEOUT => 20, CURLOPT_TIMEOUT => $timeout, CURLOPT_USERAGENT => 'duet-sync/1',
            CURLOPT_HTTPHEADER => ['Cache-Control: no-cache'],
        ]);
        $b = curl_exec($c);
        $code = (int) curl_getinfo($c, CURLINFO_RESPONSE_CODE);
        curl_close($c);
        return ($b !== false && $code === 200) ? $b : null;
    }
    $ctx = stream_context_create(['http' => ['timeout' => $timeout, 'ignore_errors' => true,
        'header' => "Cache-Control: no-cache\r\nUser-Agent: duet-sync/1\r\n"]]);
    $b = @file_get_contents($url, false, $ctx);
    if ($b === false || empty($http_response_header)) return null;
    $code = 0; // after a redirect there are several status lines: the last one counts
    foreach ($http_response_header as $h) if (preg_match('#^HTTP/\S+\s+(\d{3})#', $h, $m)) $code = (int) $m[1];
    return $code === 200 ? $b : null;
}

// VERSION and FILES ({path: [sha1-12, bytes]}) of an offline worker made by devtools/offline/build_sw.py
function worker($js) {
    if (!is_string($js) || !preg_match("/^const VERSION = '([A-Za-z0-9._-]{1,80})';/m", $js, $v)) return null;
    if (!preg_match('/^const FILES = (\{.*\});/m', $js, $f)) return null;
    $files = json_decode($f[1], true);
    return (is_array($files) && $files) ? ['v' => $v[1], 'files' => $files] : null;
}

// a plain relative path: letters, digits, _ . - and /, no part starting with a dot (so no ".." and no hidden files),
// ending in a type a browser loads. Never .php or anything else the server would run: this folder is on a PHP host.
const TYPES = 'html|js|mjs|json|css|webmanifest|txt|png|jpg|jpeg|webp|gif|svg|ico|avif|woff2|woff|ttf|otf|hdr|exr|ktx2|basis|glb|gltf|bin|wasm|mp3|ogg|oga|wav|m4a|mp4|webm|vtt|pdf';
function okpath($p) {
    return is_string($p) && strlen($p) < 300
        && preg_match('#^[A-Za-z0-9_][A-Za-z0-9_.-]*(/[A-Za-z0-9_][A-Za-z0-9_.-]*)*\.(' . TYPES . ')$#D', $p) === 1;
}

function sha12($s) { return substr(sha1($s), 0, 12); }

function rrmdir($d) {
    if (!is_dir($d)) return;
    foreach (scandir($d) as $n) if ($n !== '.' && $n !== '..') { $p = "$d/$n"; is_dir($p) && !is_link($p) ? rrmdir($p) : @unlink($p); }
    @rmdir($d);
}

// write $data to $file through a temporary file and a rename, so nobody ever reads half a file
function put($file, $data) {
    $dir = dirname($file);
    if (!is_dir($dir) && !@mkdir($dir, 0755, true)) return false;
    $tmp = $dir . '/.duet-sync-' . getmypid() . '-' . basename($file);
    if (@file_put_contents($tmp, $data) !== strlen($data)) { @unlink($tmp); return false; }
    @chmod($tmp, 0644);
    if (!@rename($tmp, $file)) { @unlink($tmp); return false; }
    return true;
}

if (!is_dir($WEB)) { say("no public_html next to " . __DIR__); exit(1); }
$lock = fopen(__DIR__ . '/.duet-sync.lock', 'c');
if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) exit(0); // the previous run is still busy
$failed = false;

foreach ($APPS as $from => $a) {
    $dest = $WEB . $a['to'];
    $new = worker(get(SRC . $from . 'sw.js?t=' . time()));
    if (!$new) { say("$from: could not read sw.js on GitHub; will try again"); $failed = true; continue; }
    $old = is_file($dest . 'sw.js') ? worker(file_get_contents($dest . 'sw.js')) : null;
    if ($old && $old['v'] === $new['v'] && !$FORCE) continue; // already the newest

    // 1. every file the new worker lists that is missing here or different
    $need = [];
    foreach ($new['files'] as $p => $hs) {
        if (!okpath($p) || !is_array($hs) || count($hs) < 2 || !preg_match('/^[0-9a-f]{12}$/', (string) $hs[0])) {
            say("$from: the worker lists a file this script will not write (" . substr((string) $p, 0, 80) . "); stopped");
            $failed = true; continue 2;
        }
        $f = $dest . $p;
        if (is_file($f) && filesize($f) === (int) $hs[1] && substr(sha1_file($f), 0, 12) === $hs[0]) continue;
        $need[$p] = $hs;
    }
    // 2. download them all before changing anything; a stale copy on GitHub's servers gets one more try
    $got = [];
    foreach ($need as $p => $hs) {
        $b = null;
        foreach (['?v=' . $hs[0], '?v=' . $hs[0] . '&t=' . time()] as $q) {
            $b = get(SRC . $from . $p . $q);
            if ($b !== null && strlen($b) === (int) $hs[1] && sha12($b) === $hs[0]) break;
            $b = null;
        }
        if ($b === null) { say("$from: $p did not arrive whole from GitHub; nothing changed, will try again"); $failed = true; continue 2; }
        $got[$p] = $b;
    }
    $extra = [];
    foreach ($a['extra'] as $p) {
        if (!okpath($p)) continue;
        $b = get(SRC . $from . $p . '?t=' . time());
        if ($b !== null && strlen($b) < 2000000 && (!is_file($dest . $p) || file_get_contents($dest . $p) !== $b)) $extra[$p] = $b;
    }
    $oj = get(SRC . $from . 'offline.json?t=' . time());
    if ($oj !== null) {
        $o = json_decode($oj, true);
        if (!is_array($o) || (isset($o['v']) && $o['v'] !== $new['v'])) { say("$from: offline.json on GitHub is not for " . $new['v'] . " yet; will try again"); $failed = true; continue; }
    }
    $gone = [];
    if ($old) foreach ($old['files'] as $p => $hs) if (!isset($new['files'][$p]) && okpath($p) && is_file($dest . $p)) $gone[] = $p;

    $what = ($old ? $old['v'] : 'nothing') . ' -> ' . $new['v'] . ': ' . count($got) . ' files new or changed'
        . ($extra ? ', ' . count($extra) . ' extra' : '') . ($gone ? ', ' . count($gone) . ' removed' : '');
    if ($DRY) { say("$from: would update $what" . ($got ? ' (' . implode(' ', array_slice(array_keys($got), 0, 30)) . (count($got) > 30 ? ' ...' : '') . ')' : '')); continue; }

    // 3. put them in place: files, then offline.json, then the worker last
    foreach ($got + $extra as $p => $b) if (!put($dest . $p, $b)) { say("$from: could not write $p; stopped (the old worker stays, so phones keep the old copy)"); $failed = true; continue 2; }
    if ($oj !== null && !put($dest . 'offline.json', $oj)) { say("$from: could not write offline.json; stopped"); $failed = true; continue; }
    // the worker exactly as GitHub has it now (fetched again: it may have moved on while we downloaded)
    $js = get(SRC . $from . 'sw.js?t=' . time());
    $chk = worker($js);
    if (!$chk || $chk['v'] !== $new['v']) { say("$from: GitHub changed again during the update; the next run finishes it"); $failed = true; continue; }
    if (!put($dest . 'sw.js', $js)) { say("$from: could not write sw.js; stopped"); $failed = true; continue; }
    foreach ($gone as $p) @unlink($dest . $p);
    say("$from: updated $what");
}

foreach ($SINGLE as $from => $to) {
    $b = get(SRC . $from . '?t=' . time());
    if ($b === null) { say("$from: could not read it on GitHub; will try again"); $failed = true; continue; }
    if (substr($from, -5) === '.json' && !is_array(json_decode($b, true))) { say("$from: not valid JSON on GitHub; left as it is"); $failed = true; continue; }
    if (is_file($WEB . $to) && file_get_contents($WEB . $to) === $b) continue;
    if ($DRY) { say("$from: would update $to"); continue; }
    if (put($WEB . $to, $b)) say("$from: updated $to"); else { say("$from: could not write $to"); $failed = true; }
}

flock($lock, LOCK_UN);
exit($failed ? 1 : 0);
