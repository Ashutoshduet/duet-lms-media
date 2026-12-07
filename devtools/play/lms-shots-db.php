<?php
// DUET STEM LMS – demo data for the Play Store screenshots, in a LOCAL test copy of the LMS only (never a real one).
// usage: php lms-shots-db.php <lms dir with api/>      (the copy's api/config.php must point at a test database)
// Makes "DUET Demo School": a School Admin, a teacher and eight Class 7 students with made-up names, each with a fresh
// random password (printed once as JSON on stdout; the caller keeps it in a file, never printed), lessons done, quiz
// scores and time on the LMS over the last two weeks, so that Class Pulse and the School Admin page have something to show.
if ($argc < 2) { fwrite(STDERR, "usage: lms-shots-db.php <lms_dir>\n"); exit(2); }
$dir = rtrim($argv[1], '/');
if (!is_file($dir . '/api/lib/bootstrap.php') || !is_file($dir . '/api/config.php')) { fwrite(STDERR, "no LMS api/config in $dir\n"); exit(3); }
$cfg = include $dir . '/api/config.php'; $p = (string) ($cfg['db']['path'] ?? $cfg['db']['dir'] ?? '');
if (strpos($p, '/tmp/claude-0/') !== 0 && strpos($p, '/dev/shm/') !== 0) { fwrite(STDERR, "not a test database\n"); exit(3); }
$_SERVER['DOCUMENT_ROOT'] = dirname($dir);
require $dir . '/api/lib/bootstrap.php';
require $dir . '/api/lib/actions.php';
db()->schema();
$school = 'DUET Demo School'; $out = [];
$people = [['sa', 'Neha Verma', 'schooladmin', ''], ['tea', 'Meena Sharma', 'teacher', ''],
  ['s1', 'Aarav Singh', 'student', '7'], ['s2', 'Diya Patel', 'student', '7'], ['s3', 'Kabir Khan', 'student', '7'], ['s4', 'Ananya Gupta', 'student', '7'],
  ['s5', 'Rohan Yadav', 'student', '7'], ['s6', 'Sara Ali', 'student', '7'], ['s7', 'Ishaan Mehta', 'student', '7'], ['s8', 'Priya Nair', 'student', '7']];
$lessons = ['elec-ohm', 'elec-res', 'elec-led', 'elec-cap', 'ard-board', 'ard-blink', 'ard-button', 'sens-ir', 'sens-us', 'sens-ldr', 'act-bo', 'act-servo',
  'robo-chassis', 'robo-line', 'c7-sci-01', 'c7-sci-02', 'c7-sci-03', 'c7-mat-01', 'c7-mat-02', 'trk-py-b-01', 'trk-py-b-02', 'trk-py-b-03'];
mt_srand(7);
$now = now_ms(); $day = 86400000;
foreach ($people as $i => [$k, $name, $role, $klass]) {
    $u = 'demo.' . $k; $pw = bin2hex(random_bytes(9));
    $old = db()->one('SELECT id FROM users WHERE username = ?', [$u]);
    $id = save_user(['name' => $name, 'username' => $u, 'password' => $pw, 'role' => $role, 'klass' => $klass, 'school' => $school], $old ? $old['id'] : null);
    $out[$k] = ['u' => $u, 'p' => $pw];
    if ($role !== 'student') continue;
    $n = 6 + mt_rand(0, 12); $done = []; $quiz = [];
    for ($j = 0; $j < $n; $j++) {
        $l = $lessons[$j]; $at = $now - mt_rand(0, 13) * $day - mt_rand(0, 8) * 3600000;
        $done[$l] = $at; $best = 50 + 10 * mt_rand(1, 5); $quiz[$l] = ['best' => $best, 'last' => $best - 10 * mt_rand(0, 1), 'tries' => mt_rand(1, 3), 'at' => $at];
    }
    db()->upsert('progress', ['uid' => $id], ['done' => json_encode((object) $done), 'quiz' => json_encode((object) $quiz), 'last' => $lessons[$n - 1], 'updated_at' => $now - mt_rand(1, 40) * 3600000]);
    $d = []; for ($j = 0; $j < 14; $j++) if (mt_rand(0, 9) < 6) $d[gmdate('Y-m-d', intdiv($now - $j * $day, 1000) + 19800)] = 600 + 60 * mt_rand(0, 40);
    kv_set('act', $id, ['d' => $d, 'f' => $now - 20 * $day, 'l' => $now - mt_rand(1, 40) * 3600000]);
}
echo json_encode($out);
