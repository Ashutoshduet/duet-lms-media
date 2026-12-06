<?php
// DUET STEM LMS app tests – make a fresh LOCAL test database for a local copy of the LMS and print its test accounts.
// usage: php testdb.php <lms dir with api/> <sqlite path>
// Writes <lms dir>/api/config.php (SQLite) and creates: two students, a teacher, an admin and a shared school login
// ("general"), each with a fresh random password, printed once as JSON on stdout (the caller keeps it in memory).
// Refuses anything that is not a test path (the sqlite file must be under /tmp/claude-0/ or /dev/shm/), so it can never
// touch a real LMS.
if ($argc < 3) { fwrite(STDERR, "usage: testdb.php <lms_dir> <sqlite path>\n"); exit(2); }
$dir = rtrim($argv[1], '/'); $path = $argv[2];
if (strpos($path, '/tmp/claude-0/') !== 0 && strpos($path, '/dev/shm/') !== 0) { fwrite(STDERR, "not a test database path\n"); exit(3); }
if (!is_file($dir . '/api/lib/bootstrap.php')) { fwrite(STDERR, "no LMS api in $dir\n"); exit(3); }
@mkdir(dirname($path), 0750, true);
@unlink($path);
file_put_contents($dir . '/api/config.php', "<?php\n/* local test copy */\nreturn " . var_export(['db' => ['driver' => 'sqlite', 'path' => $path], 'created' => date('c'), 'oldPath' => null], true) . ";\n");
$_SERVER['DOCUMENT_ROOT'] = dirname($dir);
require $dir . '/api/lib/bootstrap.php';
require $dir . '/api/lib/actions.php';
db()->schema();
$out = [];
// stu2: the server checks (php-check.cjs) use their own student, so their offline-time caps never touch the browser test's
foreach ([['stu', 'Asha Test', 'student', '7', 'Test School'], ['stu2', 'Bina Test', 'student', '7', 'Test School'], ['tea', 'Ravi Teacher', 'teacher', '', 'Test School'],
          ['adm', 'Admin Test', 'admin', '', ''], ['school', 'Test School (shared login)', 'general', '', 'Test School']] as [$k, $name, $role, $klass, $school]) {
    $pw = bin2hex(random_bytes(9));
    $id = save_user(['name' => $name, 'username' => 'b8' . $k, 'password' => $pw, 'role' => $role, 'klass' => $klass, 'school' => $school], null);
    $out[$k] = ['u' => 'b8' . $k, 'p' => $pw];
    // stu2 used the app offline 60 days ago (600 s of a 900 s day): that offline part must stay as long as the day itself
    if ($k === 'stu2') { $old = gmdate('Y-m-d', time() + 19800 - 60 * 86400); kv_set('act', $id, ['d' => [$old => 900], 'o' => [$old => 600], 'f' => 1, 'l' => 0]); $out['old'] = $old; }
}
echo json_encode($out);
