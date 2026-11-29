<?php
// DUET STEM: keeps this folder a copy of one DUET STEM web app as published on the website (GitHub Pages), so the app
// runs from duetpower.in (e.g. duetpower.in/robotics/lab/ = Robotics Lab 360) and every update reaches it by itself.
//
//   sync.php            the progress page: copies everything that is new or changed, in steps of ~20 s, until done
//   sync.php?check=1    quick (the app asks on load, at most every 10 minutes): one step only when the website is newer
//   php sync.php        from a cron job (on duetpower.in every 10 minutes, so a new version arrives even when nobody
//                       opens the app): the whole copy; says one line (see private/robotics-sync-last.txt)
//
// The app's list of files and their hashes is <app>/offline.json on the website. Changed files are fetched and checked
// against their hash; offline.json and sw.js are written last, so the app's offline copy (its service worker) sees a
// new version only when every file of it is here. licences.json and support.html (the school codes, the help page)
// go one folder up, where the app looks for them ("../licences.json").
// Only the files the list names are written, never a .php, .phtml, .htaccess or a name with "..".
// Setup: put this one file in an empty folder under public_html and open it once in the browser.
const ORIGIN = 'https://ashutoshduet.github.io/duet-lms-media/';
const APP = 'robotics';
const STEP_SECONDS = 20;
const CHECK_EVERY = 600;

@set_time_limit(PHP_SAPI === 'cli' ? 900 : 120);
ignore_user_abort(true);
$dir = __DIR__;
$up = dirname($dir);
$state_f = $dir . '/.sync-state.json';
$cli = PHP_SAPI === 'cli';
$check = !$cli && isset($_GET['check']);

function http_get($url, $timeout = 30) {
  if (function_exists('curl_init')) {
    $c = curl_init($url);
    curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_TIMEOUT => $timeout,
      CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_USERAGENT => 'DUET-STEM-sync/1', CURLOPT_ENCODING => '']);
    $b = curl_exec($c); $code = curl_getinfo($c, CURLINFO_HTTP_CODE); curl_close($c);
    return ($b !== false && $code === 200) ? $b : null;
  }
  $ctx = stream_context_create(['http' => ['timeout' => $timeout, 'user_agent' => 'DUET-STEM-sync/1']]);
  $b = @file_get_contents($url, false, $ctx);
  return $b === false ? null : $b;
}
// several files at once (curl_multi): [rel => body or null]
function http_many($urls, $timeout = 60) {
  $out = [];
  if (!function_exists('curl_multi_init')) { foreach ($urls as $k => $u) $out[$k] = http_get($u, $timeout); return $out; }
  $m = curl_multi_init(); $hs = [];
  foreach ($urls as $k => $u) {
    $c = curl_init($u);
    curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_TIMEOUT => $timeout,
      CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_USERAGENT => 'DUET-STEM-sync/1', CURLOPT_ENCODING => '']);
    curl_multi_add_handle($m, $c); $hs[$k] = $c;
  }
  do { $st = curl_multi_exec($m, $run); if ($run) curl_multi_select($m, 1.0); } while ($run && $st === CURLM_OK);
  foreach ($hs as $k => $c) {
    $b = curl_multi_getcontent($c); $code = curl_getinfo($c, CURLINFO_HTTP_CODE);
    $out[$k] = ($code === 200 && $b !== null && $b !== false) ? $b : null;
    curl_multi_remove_handle($m, $c); curl_close($c);
  }
  curl_multi_close($m);
  return $out;
}
function safe_rel($rel) {
  if (!is_string($rel) || $rel === '' || strlen($rel) > 200) return false;
  if (!preg_match('~^[A-Za-z0-9._/-]+$~', $rel)) return false;
  if (strpos($rel, '..') !== false || strpos($rel, '//') !== false || $rel[0] === '/' || $rel[0] === '.' || substr($rel, -1) === '/') return false;
  if (preg_match('~(^|/)\.|\.(php\d?|pht|phps|phtml|phar|shtml|htaccess|htpasswd|cgi|pl|py|rb|sh|inc)(\.|$)~i', $rel)) return false;
  if ($rel === 'sw.js' || $rel === 'offline.json') return false; // these two go last, in step()
  return true;
}
function put_file($path, $body) {
  $d = dirname($path); if (!is_dir($d) && !@mkdir($d, 0755, true)) return false;
  $tmp = $path . '.part-' . getmypid();
  if (@file_put_contents($tmp, $body) !== strlen($body) || !@rename($tmp, $path)) { @unlink($tmp); return false; }
  return true;
}
function load_state($f) { $s = @json_decode(@file_get_contents($f), true); return is_array($s) ? $s : ['v' => '', 't' => 0, 'have' => [], 'checked' => 0]; }
function save_state($f, $s) { put_file($f, json_encode($s)); } // through a rename: a reader never sees half a file

// one step: up to $budget seconds of copying. -> [done, todo, total, message]
function step($budget) {
  global $dir, $up, $state_f;
  $lock = fopen($dir . '/.sync-lock', 'c');
  if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) { if ($lock) fclose($lock); return [false, -1, -1, 'busy']; }
  $s = load_state($state_f);
  $raw = http_get(ORIGIN . APP . '/offline.json?t=' . time());
  $man = $raw ? json_decode($raw, true) : null;
  if (!$man || !isset($man['files']) || !is_array($man['files'])) { flock($lock, LOCK_UN); fclose($lock); return [false, -1, -1, 'The website could not be reached.']; }
  $s['checked'] = time();
  $todo = [];
  foreach ($man['files'] as $rel => $e) {
    if (!safe_rel($rel) || !is_array($e) || !isset($e[0]) || !is_string($e[0]) || $e[0] === '') continue;
    if (($s['have'][$rel] ?? '') !== $e[0] || !is_file($dir . '/' . $rel)) $todo[$rel] = $e;
  }
  $total = count($man['files']); $t0 = microtime(true); $failed = 0;
  $keys = array_keys($todo);
  for ($i = 0; $i < count($keys) && microtime(true) - $t0 < $budget; $i += 8) {
    $batch = array_slice($keys, $i, 8); $urls = [];
    foreach ($batch as $rel) $urls[$rel] = ORIGIN . APP . '/' . str_replace('%2F', '/', rawurlencode($rel)) . '?v=' . $todo[$rel][0];
    foreach (http_many($urls) as $rel => $body) {
      if ($body === null || substr(sha1($body), 0, 12) !== $todo[$rel][0]) { $failed++; continue; }
      if (put_file($dir . '/' . $rel, $body)) { $s['have'][$rel] = $todo[$rel][0]; unset($todo[$rel]); } else $failed++;
    }
    save_state($state_f, $s);
  }
  $left = count($todo);
  $ver = (string) ($man['v'] ?? '');
  if ($left === 0 && $ver === '') { $left = 1; $failed++; } // a list without a version: never marked done
  if ($left === 0 && (($s['v'] ?? '') !== $ver || !is_file($dir . '/sw.js') || !is_file($dir . '/offline.json'))) {
    // the last files: the worker and the list (the app's offline copy moves on only now). The worker must be the one for
    // this list; if it cannot be fetched, the version is not marked done and the next run tries again.
    $sw = http_get(ORIGIN . APP . '/sw.js?v=' . rawurlencode($ver));
    if ($sw !== null && preg_match('~\bVERSION\s*=\s*([\'"])' . preg_quote($ver, '~') . '\1~', $sw)
        && put_file($dir . '/offline.json', $raw) && put_file($dir . '/sw.js', $sw)) {
      $s['v'] = $ver; $s['t'] = $man['t'] ?? 0;
    } else { $left = 1; $failed++; }
  }
  if ($left === 0) {
    // the files one folder up (the school codes, the help page) change without a new app version: written when different
    foreach (['licences.json', 'support.html'] as $f) {
      $b = http_get(ORIGIN . $f . '?t=' . time());
      if ($b !== null && $b !== '' && ($f !== 'licences.json' || is_array(json_decode($b, true))) && @file_get_contents($up . '/' . $f) !== $b) put_file($up . '/' . $f, $b);
    }
  }
  save_state($state_f, $s);
  flock($lock, LOCK_UN); fclose($lock);
  return [$left === 0, $left, $total, $failed ? "$failed files could not be fetched this time (they are tried again)." : ''];
}

if ($cli) { // the cron job: at most 3 rounds; a file that keeps failing waits for the next run instead of a loop here
  $t0 = microtime(true); $ok = false; $left = -1; $msg = '';
  for ($n = 0; $n < 3 && microtime(true) - $t0 < 400; $n++) { [$ok, $left, , $msg] = step(min(240, max(30, (int) (400 - (microtime(true) - $t0))))); if ($ok || $left < 0) break; }
  $s = load_state($state_f);
  echo gmdate('Y-m-d H:i') . ' UTC  ' . ($ok ? 'up to date: ' . $s['v'] : ($left < 0 ? $msg : "$left files left, the next run goes on. $msg")) . "\n";
  exit($ok ? 0 : 1);
}

if ($check) { // the app's quick look (at most every 10 minutes); copies for one step when the website is newer
  header('Content-Type: application/json'); header('Cache-Control: no-store');
  $lock = @fopen($dir . '/.sync-lock', 'c');
  if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) { if ($lock) fclose($lock); $s = load_state($state_f); echo json_encode(['ok' => true, 'v' => $s['v'], 'skip' => 1]); exit; } // a copy is running
  $s = load_state($state_f);
  if (time() - ($s['checked'] ?? 0) < CHECK_EVERY) { flock($lock, LOCK_UN); fclose($lock); echo json_encode(['ok' => true, 'v' => $s['v'], 'skip' => 1]); exit; }
  $s['checked'] = time(); save_state($state_f, $s);
  flock($lock, LOCK_UN); fclose($lock);
  if (function_exists('fastcgi_finish_request')) { echo json_encode(['ok' => true, 'v' => $s['v']]); fastcgi_finish_request(); step(STEP_SECONDS); exit; }
  [$ok, $left] = step(STEP_SECONDS); echo json_encode(['ok' => $ok, 'left' => $left]); exit;
}

[$ok, $left, $total, $msg] = step(STEP_SECONDS);
$s = load_state($state_f);
$done = $total > 0 ? $total - max(0, $left) : 0; $pct = $total > 0 ? floor($done * 100 / $total) : 0;
header('Content-Type: text/html; charset=utf-8'); header('Cache-Control: no-store');
?><!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DUET STEM · update</title><?php if (!$ok && $left !== -1) echo '<meta http-equiv="refresh" content="' . ($msg ? 5 : 1) . '">'; ?>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0e13;color:#f2ede4;font:16px/1.5 system-ui,sans-serif}
.b{width:min(460px,90vw);padding:24px;border-radius:16px;background:#141a24;border:1px solid #2a3140}.bar{height:8px;border-radius:4px;background:#2a3140;overflow:hidden;margin:14px 0}
.bar i{display:block;height:100%;background:#f0a65a}a{color:#7fd1ff}small{color:#a39c90}</style></head><body><div class="b">
<h2 style="margin:0 0 6px">DUET STEM · <?= htmlspecialchars(APP) ?></h2>
<?php if ($ok): ?><p>✓ Up to date (<?= htmlspecialchars($s['v']) ?>). <a href="./">Open the app →</a></p>
<?php elseif ($left === -1): ?><p><?= htmlspecialchars($msg === 'busy' ? 'An update is already running; this page will try again.' : $msg) ?></p><meta http-equiv="refresh" content="5">
<?php else: ?><p>Copying the newest version… <?= $pct ?>% (<?= $done ?> of <?= $total ?> files)</p><div class="bar"><i style="width:<?= $pct ?>%"></i></div><small><?= htmlspecialchars($msg) ?> Keep this page open.</small>
<?php endif; ?></div></body></html>
