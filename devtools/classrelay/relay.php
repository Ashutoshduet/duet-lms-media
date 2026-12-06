<?php
// DUET STEM class relay (duetpower.in/classrelay/relay.php).
//
// The teacher's class page (class/) and the students' apps normally talk directly (WebRTC). Some school networks keep
// devices apart; then both sides use this relay instead: short HTTP requests every 2–3 seconds, each carrying a few small
// messages. It is only a post box, and it keeps as little as it can:
//  - what it stores: the 4-digit class code, a hash of the teacher page's random key, roll numbers, the app each student
//    is in, a random number for each student's device, and messages made only of fixed words, activity ids and numbers
//    (step, battery, score, the number of a ready message). Every message is checked against a fixed list of fields:
//    no names, no typed text, no pictures. Roll numbers are 1–8 characters with a digit and at most 2 letters.
//  - how long: a message 10 minutes; a student who stops asking 2 minutes; a class 30 minutes after the teacher's page
//    stops asking, and 4 hours after it was opened at the latest. "End class" deletes it at once.
//  - no IP log: the address is only used, as a keyed hash that changes every day, to count requests for a minute
//    (a flood limit); that counter is deleted after 2 minutes. Nothing is written to any log by this script.
//  - only our two sites may use it from a browser (CORS): https://ashutoshduet.github.io and https://duetpower.in.
//  - limits: 16 KB a request, 20 messages a request, 80 students a class, 400 messages waiting, a few thousand classes,
//    and requests per minute per student, per teacher page and per network address.
// Storage: one small JSON file per class, in ../../private/classrelay (outside the web folder, on Hestia) when that
// folder exists, else in ./data (closed to the web by the .htaccess this script writes there).
declare(strict_types=1);
ini_set('display_errors', '0');
ini_set('log_errors', '0');

$CFG = [
  'origins' => ['https://ashutoshduet.github.io', 'https://duetpower.in'],
  'class_ttl' => 4 * 3600, 'idle_ttl' => 30 * 60, 'msg_ttl' => 600, 'student_ttl' => 120, 'inuse_s' => 120,
  'max_body' => 16384, 'max_msgs' => 20, 'max_students' => 80, 'max_queue' => 400, 'max_classes' => 3000,
  'rate_ip' => 1800, 'rate_student' => 60, 'rate_teacher' => 150, // requests a minute (a whole class can share one address)
  'data' => null, 'now' => null, 'sweep_p' => 25, // (a sweep for old files on 1 request in 25)
];
const APPS = ['science', 'maths', 'body', 'space', 'drone', 'robotics'];
const PRESETS_N = 10; // the ready messages (classnet.js PRESETS)
// tests only: a file next to this one that changes the settings (it is never uploaded)
if (is_file(__DIR__ . '/relay-test-config.php')) require __DIR__ . '/relay-test-config.php';

function now(): int { global $CFG; return $CFG['now'] !== null ? (int)$CFG['now'] : time(); }
function out(int $code, array $body): void { http_response_code($code); echo json_encode($body, JSON_UNESCAPED_SLASHES); exit; }

// ---------------------------------------------------------------- the browser: only our sites
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
// (a page on duetpower.in itself sends no Origin with a GET: the ping alone may come without one)
if (!in_array($origin, $CFG['origins'], true) && !($origin === '' && $method === 'GET' && isset($_GET['ping']))) out(403, ['err' => 'origin']);
if ($origin !== '') {
  header('Access-Control-Allow-Origin: ' . $origin);
  header('Vary: Origin');
  header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
  header('Access-Control-Allow-Headers: Content-Type');
  header('Access-Control-Max-Age: 86400');
}
if ($method === 'OPTIONS') { http_response_code(204); exit; }
if ($method === 'GET') { if (isset($_GET['ping'])) out(200, ['ok' => 1, 'relay' => 1, 'v' => 1]); out(404, ['err' => 'nothing']); }
if ($method !== 'POST') out(405, ['err' => 'method']);

// ---------------------------------------------------------------- storage
function dataDir(): string {
  global $CFG; static $dir = null; if ($dir !== null) return $dir;
  $priv = dirname(__DIR__, 2) . '/private';
  $dir = $CFG['data'] ?: (is_dir($priv) && is_writable($priv) ? $priv . '/classrelay' : __DIR__ . '/data');
  if (!is_dir($dir)) @mkdir($dir, 0700, true);
  if (strpos($dir, __DIR__) === 0 && !is_file($dir . '/.htaccess')) { @file_put_contents($dir . '/.htaccess', "Require all denied\nDeny from all\n"); @file_put_contents($dir . '/index.html', ''); }
  if (!is_dir($dir) || !is_writable($dir)) out(503, ['err' => 'storage']);
  return $dir;
}
function salt(): string { // the key for the address hash: new every day
  $f = dataDir() . '/salt.txt'; $s = @file_get_contents($f);
  if (!$s || strlen($s) < 32 || now() - (int)@filemtime($f) > 86400) { $s = bin2hex(random_bytes(32)); @file_put_contents($f, $s, LOCK_EX); }
  return $s;
}
// a counter for one minute, kept in a small file (one per address hash, class student or teacher)
function overLimit(string $key, int $max): bool {
  $f = dataDir() . '/r-' . substr(hash('sha256', $key), 0, 32) . '.txt'; $min = intdiv(now(), 60);
  $h = @fopen($f, 'c+'); if (!$h) return false; flock($h, LOCK_EX);
  $raw = stream_get_contents($h); [$m, $n] = array_map('intval', explode(':', $raw ?: '0:0') + [0, 0]);
  if ($m !== $min) { $m = $min; $n = 0; } $n++;
  ftruncate($h, 0); rewind($h); fwrite($h, "$m:$n"); fflush($h); flock($h, LOCK_UN); fclose($h);
  return $n > $max;
}
// now and then: delete classes, counters and the salt that are too old
function sweep(): void {
  global $CFG; $d = dataDir(); $t = now();
  foreach (glob($d . '/r-*.txt') ?: [] as $f) if ($t - (int)@filemtime($f) > 120) @unlink($f);
  foreach (glob($d . '/c*.json') ?: [] as $f) {
    $c = json_decode((string)@file_get_contents($f), true);
    if (!is_array($c) || expired($c)) @unlink($f);
  }
}
function expired(array $c): bool { global $CFG; $t = now(); return $t - (int)($c['t0'] ?? 0) > $CFG['class_ttl'] || $t - (int)($c['tl'] ?? 0) > $CFG['idle_ttl']; }
// one class: read, change and write back under a lock. $fn gets the class (or null) and returns [new class | null to
// leave it | false to delete it, the reply]
function withClass(string $code, callable $fn, bool $create = false) {
  $f = dataDir() . '/c' . $code . '.json';
  if (!$create && !is_file($f)) return $fn(null)[1];
  $h = @fopen($f, 'c+'); if (!$h) out(503, ['err' => 'storage']); flock($h, LOCK_EX);
  $raw = stream_get_contents($h); $c = $raw ? json_decode($raw, true) : null; if (!is_array($c) || expired($c)) $c = null;
  [$n, $ret] = $fn($c);
  if ($n === false || ($n === null && $c === null)) { ftruncate($h, 0); flock($h, LOCK_UN); fclose($h); @unlink($f); return $ret; }
  if ($n !== null) { ftruncate($h, 0); rewind($h); fwrite($h, json_encode($n, JSON_UNESCAPED_SLASHES)); fflush($h); }
  flock($h, LOCK_UN); fclose($h); return $ret;
}
function prune(array &$c): void {
  global $CFG; $t = now();
  foreach (['up', 'dn'] as $q) { $c[$q] = array_values(array_filter($c[$q] ?? [], fn($x) => $t - $x[1] <= $CFG['msg_ttl'])); if (count($c[$q]) > $CFG['max_queue']) $c[$q] = array_slice($c[$q], -$CFG['max_queue']); }
  foreach ($c['st'] ?? [] as $r => $s) if ($t - $s['l'] > $CFG['student_ttl']) unset($c['st'][$r]);
}

// ---------------------------------------------------------------- what is allowed in a message (the same as classnet.js)
function rx(string $re, $v): ?string { return is_string($v) && preg_match($re, $v) ? $v : null; }
function int_($v, int $lo, int $hi): ?int { if (!is_int($v) && !is_float($v)) return null; if (!is_finite((float)$v)) return null; return max($lo, min($hi, (int)round((float)$v))); }
function app_($v): ?string { return is_string($v) && in_array($v, APPS, true) ? $v : null; }
function nn(array $a): array { return array_filter($a, fn($x) => $x !== null); }
const RX_ACT = '/^[A-Za-z0-9_:.\-]{1,80}$/', RX_TOK = '/^[a-z]{1,12}$/', RX_LANG = '/^[a-z]{2}$/', RX_MODE = '/^[A-Za-z0-9 .:+\-\/]{0,24}$/', RX_RID = '/^[a-z0-9]{6,24}$/';
function okCode($v): ?string { return is_string($v) && preg_match('/^\d{4,6}$/', $v) ? $v : null; }
function okRoll($v): ?string { if (!is_string($v) || !preg_match('/^[0-9A-Za-z-]{1,8}$/', $v) || !preg_match('/\d/', $v)) return null; return preg_match_all('/[A-Za-z]/', $v) <= 2 ? $v : null; }
function relayUp($m): ?array {
  if (!is_array($m)) return null; $t = $m['t'] ?? '';
  if ($t === 'hello') return nn(['t' => 'hello', 'app' => app_($m['app'] ?? null), 'v' => int_($m['v'] ?? null, 0, 99), 'sub' => rx(RX_TOK, $m['sub'] ?? null)]);
  if ($t === 'bye') return ['t' => 'bye'];
  if ($t === 'st') {
    $s = is_array($m['s'] ?? null) ? $m['s'] : []; $b = is_array($s['batt'] ?? null) ? $s['batt'] : null; $q = is_array($s['quiz'] ?? null) ? $s['quiz'] : null;
    return ['t' => 'st', 's' => nn(['act' => rx(RX_ACT, $s['act'] ?? null), 'step' => int_($s['step'] ?? null, 0, 999), 'of' => int_($s['of'] ?? null, 0, 999), 'state' => rx(RX_TOK, $s['state'] ?? null),
      'mode' => rx(RX_MODE, $s['mode'] ?? null), 'vr' => !empty($s['vr']), 'lang' => rx(RX_LANG, $s['lang'] ?? null), 'help' => !empty($s['help']), 'frozen' => !empty($s['frozen']),
      'batt' => $b ? nn(['l' => int_($b['l'] ?? null, 0, 100), 'c' => !empty($b['c'])]) : null,
      'quiz' => $q ? nn(['i' => int_($q['i'] ?? null, 0, 99), 'n' => int_($q['n'] ?? null, 0, 99), 'score' => int_($q['score'] ?? null, 0, 99), 'done' => !empty($q['done'])]) : null])];
  }
  if ($t === 'res') {
    $r = is_array($m['r'] ?? null) ? $m['r'] : []; if (!rx(RX_RID, $r['rid'] ?? null)) return null;
    return ['t' => 'res', 'r' => nn(['rid' => $r['rid'], 'kind' => ($r['kind'] ?? '') === 'quiz' ? 'quiz' : 'activity', 'id' => rx(RX_ACT, $r['id'] ?? null), 'app' => app_($r['app'] ?? null),
      'score' => int_($r['score'] ?? null, 0, 9999), 'total' => int_($r['total'] ?? null, 0, 9999), 'steps' => int_($r['steps'] ?? null, 0, 999), 'done' => int_($r['done'] ?? null, 0, 999),
      'ok' => !empty($r['ok']), 'secs' => int_($r['secs'] ?? null, 0, 86400), 'stars' => int_($r['stars'] ?? null, 0, 3), 'lang' => rx(RX_LANG, $r['lang'] ?? null), 'at' => int_($r['at'] ?? null, 0, 9000000000000)])];
  }
  return null;
}
function relayDown($m): ?array {
  if (!is_array($m)) return null; $t = $m['t'] ?? '';
  if ($t === 'ack') return rx(RX_RID, $m['rid'] ?? null) ? ['t' => 'ack', 'rid' => $m['rid']] : null;
  if ($t === 'welcome') { $f = is_array($m['frozen'] ?? null) ? nn(['p' => int_($m['frozen']['p'] ?? null, 0, PRESETS_N - 1)]) : null; return nn(['t' => 'welcome', 'watch' => 0, 'frozen' => $f]); }
  if ($t !== 'cmd') return null; $d = $m['do'] ?? '';
  if (in_array($d, ['unfreeze', 'end', 'help_off'], true)) return ['t' => 'cmd', 'do' => $d];
  if ($d === 'freeze' || $d === 'msg') { $p = int_($m['p'] ?? null, 0, PRESETS_N - 1); if ($d === 'msg' && $p === null) return null; return nn(['t' => 'cmd', 'do' => $d, 'p' => $p]); }
  if (in_array($d, ['open', 'goapp', 'quiz'], true)) { $x = nn(['t' => 'cmd', 'do' => $d, 'id' => rx(RX_ACT, $m['id'] ?? null), 'app' => app_($m['app'] ?? null)]); return $d === 'quiz' || isset($x['id']) ? $x : null; }
  if ($d === 'lang') return rx(RX_LANG, $m['l'] ?? null) ? ['t' => 'cmd', 'do' => 'lang', 'l' => $m['l']] : null;
  return null;
}

// ---------------------------------------------------------------- the request
$raw = (string)file_get_contents('php://input', false, null, 0, $CFG['max_body'] + 1);
if (strlen($raw) > $CFG['max_body']) out(413, ['err' => 'big']);
$q = json_decode($raw, true, 8);
if (!is_array($q)) out(400, ['err' => 'bad']);
if (overLimit('ip|' . hash_hmac('sha256', (string)($_SERVER['REMOTE_ADDR'] ?? ''), salt()), $CFG['rate_ip'])) out(429, ['err' => 'slow']);
if (random_int(1, max(1, (int)$CFG['sweep_p'])) === 1) sweep();
$a = $q['a'] ?? ''; $code = okCode($q['code'] ?? null);
if (!$code) out(400, ['err' => 'bad']);
$t = now();

if ($a === 'open' || $a === 't' || $a === 'close') { // ------------------------------------------------ the teacher's page
  $tk = rx('/^[A-Za-z0-9_-]{20,64}$/', $q['tk'] ?? null); if (!$tk) out(400, ['err' => 'bad']);
  $tkh = hash('sha256', 'duet-class|' . $tk);
  if (overLimit("t|$code|$tkh", $CFG['rate_teacher'])) out(429, ['err' => 'slow']);
  if ($a === 'open') {
    $isNew = !is_file(dataDir() . "/c$code.json");
    if ($isNew && count(glob(dataDir() . '/c*.json') ?: []) >= $CFG['max_classes']) { sweep(); if (count(glob(dataDir() . '/c*.json') ?: []) >= $CFG['max_classes']) out(503, ['err' => 'busy']); }
    $r = withClass($code, function ($c) use ($tkh, $t, $CFG) {
      if ($c && !hash_equals($c['tkh'], $tkh) && $t - $c['tl'] < $CFG['inuse_s']) return [null, [409, ['err' => 'inuse']]];
      if ($c && hash_equals($c['tkh'], $tkh)) { $c['tl'] = $t; prune($c); return [$c, [200, ['ok' => 1, 'seq' => $c['seq']]]]; } // the same page again (reloaded)
      $n = ['v' => 1, 'tkh' => $tkh, 't0' => $t, 'tl' => $t, 'lock' => false, 'seq' => 0, 'st' => new stdClass(), 'up' => [], 'dn' => []];
      return [$n, [200, ['ok' => 1, 'seq' => 0]]];
    }, true);
    out($r[0], $r[1]);
  }
  $r = withClass($code, function ($c) use ($tkh, $t, $q, $a, $CFG) {
    if (!$c) return [null, [404, ['err' => 'nocode']]];
    if (!hash_equals($c['tkh'], $tkh)) return [null, [403, ['err' => 'key']]];
    if ($a === 'close') return [false, [200, ['ok' => 1]]];
    $c['st'] = (array)$c['st']; prune($c); $c['tl'] = $t; $c['lock'] = !empty($q['lock']);
    $down = is_array($q['down'] ?? null) ? array_slice($q['down'], 0, 60) : [];
    foreach ($down as $d) {
      if (!is_array($d)) continue; $to = ($d['to'] ?? '') === '*' ? '*' : okRoll($d['to'] ?? null); $m = relayDown($d['m'] ?? null);
      if ($to && $m) $c['dn'][] = [++$c['seq'], $t, $to, $m];
    }
    if (count($c['dn']) > $CFG['max_queue']) $c['dn'] = array_slice($c['dn'], -$CFG['max_queue']);
    $since = int_($q['since'] ?? 0, 0, PHP_INT_MAX) ?? 0; $up = []; $last = $since;
    foreach ($c['up'] as $x) if ($x[0] > $since) { $up[] = [$x[2], $x[3]]; $last = $x[0]; if (count($up) >= 200) break; }
    $roster = []; foreach ($c['st'] as $roll => $s) $roster[(string)$roll] = [$s['app'], $t - $s['l']];
    if (!$c['st']) $c['st'] = new stdClass();
    return [$c, [200, ['ok' => 1, 'seq' => count($up) >= 200 ? $last : $c['seq'], 'up' => $up, 'roster' => (object)$roster]]];
  });
  out($r[0], $r[1]);
}

if ($a === 'join' || $a === 's') { // ------------------------------------------------ a student's app
  $roll = okRoll($q['roll'] ?? null); $sid = rx('/^[A-Za-z0-9_-]{8,32}$/', $q['sid'] ?? null);
  if (!$roll || !$sid) out(400, ['err' => 'bad']);
  if (overLimit("s|$code|$roll|$sid", $CFG['rate_student'])) out(429, ['err' => 'slow']);
  $r = withClass($code, function ($c) use ($roll, $sid, $t, $q, $a, $CFG) {
    if (!$c) return [null, [404, ['err' => 'nocode']]];
    $c['st'] = (array)$c['st']; prune($c); $s = $c['st'][$roll] ?? null;
    if ($a === 'join' || !$s) {
      $app = app_($q['app'] ?? null) ?? ($s['app'] ?? null); if (!$app) return [null, [400, ['err' => 'bad']]];
      if (!$s && $c['lock']) return [null, [403, ['err' => 'locked']]];
      if (!$s && count($c['st']) >= $CFG['max_students']) return [null, [403, ['err' => 'full']]];
      $c['st'][$roll] = $s = ['sid' => $sid, 'app' => $app, 'l' => $t];
      if ($a === 'join') return [$c, [200, ['ok' => 1, 'seq' => $c['seq']]]];
    }
    if (!hash_equals($s['sid'], $sid)) return [null, [409, ['err' => 'replaced']]];
    $c['st'][$roll]['l'] = $t;
    $up = is_array($q['up'] ?? null) ? array_slice($q['up'], 0, $CFG['max_msgs']) : [];
    foreach ($up as $m) { $m = relayUp($m); if ($m) { if ($m['t'] === 'hello' && isset($m['app'])) $c['st'][$roll]['app'] = $m['app']; $c['up'][] = [++$c['seq'], $t, $roll, $m]; } }
    if (!empty($q['bye'])) unset($c['st'][$roll]);
    if (count($c['up']) > $CFG['max_queue']) $c['up'] = array_slice($c['up'], -$CFG['max_queue']);
    $since = int_($q['since'] ?? 0, 0, PHP_INT_MAX) ?? 0; $down = []; $seq = $c['seq'];
    foreach ($c['dn'] as $x) if ($x[0] > $since && ($x[2] === '*' || $x[2] === $roll)) { $down[] = $x[3]; if (count($down) >= 50) { $seq = $x[0]; break; } }
    if (!$c['st']) $c['st'] = new stdClass();
    return [$c, [200, ['ok' => 1, 'seq' => $seq, 'down' => $down]]];
  });
  out($r[0], $r[1]);
}
out(400, ['err' => 'bad']);
