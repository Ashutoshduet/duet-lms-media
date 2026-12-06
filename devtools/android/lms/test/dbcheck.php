<?php
// DUET STEM LMS app tests – what the LOCAL test server has stored for one person (progress, time on the LMS, video
// watch time, request ids done once). usage: php dbcheck.php <lms dir with api/> <username>
// Refuses anything that is not a local test database (under /tmp/claude-0/ or /dev/shm/).
// Also served by the local test server only (vm-run.sh puts a copy at <site>/b8test/): GET dbcheck.php?u=<username>
// reads <site>/lms – quicker than starting PHP for every check on a small computer.
if (PHP_SAPI !== 'cli') { $argv = [__FILE__, dirname(__DIR__) . '/lms', (string) ($_GET['u'] ?? '')]; $argc = 3; header('Content-Type: application/json');
    if (!in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)) { http_response_code(403); exit; } }
if ($argc < 3) { fwrite(STDERR, "usage: dbcheck.php <lms_dir> <username>\n"); exit(2); }
$cfg = include rtrim($argv[1], '/') . '/api/config.php';
$p = (string) ($cfg['db']['path'] ?? '');
if (($cfg['db']['driver'] ?? '') !== 'sqlite' || (strpos($p, '/tmp/claude-0/') !== 0 && strpos($p, '/dev/shm/') !== 0)) { fwrite(STDERR, "not a local test database\n"); exit(3); }
$pdo = new PDO('sqlite:' . $p); $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$q = function ($sql, $a = []) use ($pdo) { $s = $pdo->prepare($sql); $s->execute($a); return $s->fetchAll(PDO::FETCH_ASSOC); };
$users = $q('SELECT id, username, name, role, school FROM users WHERE username = ? OR name = ?', [$argv[2], $argv[2]]);
$out = [];
foreach ($users as $u) {
    $kv = function ($c) use ($q, $u) { $r = $q('SELECT data FROM kv WHERE c = ? AND id = ?', [$c, $u['id']]); return $r ? json_decode($r[0]['data'], true) : null; };
    $pr = $q('SELECT done, quiz, last FROM progress WHERE uid = ?', [$u['id']]);
    $out[] = ['id' => $u['id'], 'username' => $u['username'], 'name' => $u['name'], 'role' => $u['role'],
        'progress' => $pr ? ['done' => json_decode($pr[0]['done'], true), 'quiz' => json_decode($pr[0]['quiz'], true), 'last' => $pr[0]['last']] : null,
        'act' => $kv('act'), 'watch' => $kv('watch'), 'ops' => count((array) ($kv('ops') ?? [])), 'klass' => $kv('klass')];
}
echo json_encode($out);
