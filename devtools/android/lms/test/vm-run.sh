#!/bin/bash
# DUET STEM LMS app tests on the owner's computer (Linux VM): one piece per call, each under 3 minutes.
#   vm-run.sh setup <bundle.tgz>    unpack the test bundle into $HOME/b8 and make a fresh local test LMS (PHP + SQLite)
#   vm-run.sh php                   server checks: request ids done once, offline minutes for the right day (no browser)
#   vm-run.sh e2e <a|b|c|d|e|f|g|h> one piece of the browser test (app-e2e.cjs) against the local LMS
#   vm-run.sh jvm                   the app's Java logic on this computer's JVM (LmsTest)
# The local LMS runs from $HOME/b8/site (the app's own copy of the front end + the LMS API) on port 8961, with its
# database under /tmp/claude-0/b8/ (a test database only; test accounts get fresh random passwords at setup).
set -u
B=$HOME/b8; PORT=${PORT:-8961}
export NODE_PATH=$HOME/b5env/node_modules LD_LIBRARY_PATH=$HOME/libs/usr/lib/aarch64-linux-gnu
PHPCLI="node $HOME/b5env/phpcli.mjs"
start_php() {
  cd $HOME/b5env && node phpserve.mjs $B/site $PORT > $B/php-$PORT.log 2>&1 &
  PHPPID=$!; trap 'kill $PHPPID 2>/dev/null' EXIT          # this piece's own server ends with it
  for i in $(seq 1 30); do curl -s -o /dev/null http://127.0.0.1:$PORT/lms/index.html && return 0; sleep 0.5; done; echo "php server did not start"; return 1
}
case "$1" in
  setup)
    # a bundle without front/ (the app's copy of the LMS front end, 33 MB) keeps the one already here
    rm -rf $B/t.new; mkdir -p $B/t.new; tar -xzf "$2" -C $B/t.new || exit 1
    [ -d $B/t.new/front ] || mv $B/t/front $B/t.new/front
    [ -f $B/t.new/test/v.webm ] || cp $B/t/test/v.webm $B/t.new/test/v.webm
    rm -rf $B/t $B/site $B/work /tmp/claude-0/b8; mv $B/t.new $B/t; mkdir -p $B/site/lms $B/work /tmp/claude-0/b8 /tmp/claude-0/phptmp
    cp -r $B/t/front/. $B/site/lms/; cp -r $B/t/api $B/site/lms/api
    mkdir -p $B/site/b8test; cp $B/t/test/dbcheck.php $B/site/b8test/   # test-only reader of the local test database (127.0.0.1)
    $PHPCLI $B/t/test/testdb.php $B/site/lms /tmp/claude-0/b8/lms-b8.sqlite > $B/acc.json 2>$B/setup.err
    echo "setup: $(ls $B/site/lms | tr '\n' ' ') accounts: $(node -e "console.log(Object.keys(require('$B/acc.json')).join(','))") $(cat $B/setup.err | head -3)"
    ;;
  php)
    start_php || exit 1
    DBURL=http://127.0.0.1:$PORT/b8test/dbcheck.php timeout ${TMO:-160} node $B/t/test/php-check.cjs http://127.0.0.1:$PORT "$(cat $B/acc.json)"
    ;;
  e2e)
    start_php || exit 1
    SECONDS=0
    cd $B/t/test && DBURL=http://127.0.0.1:$PORT/b8test/dbcheck.php SITE=$B/site/lms LOCAL=http://127.0.0.1:$PORT APPJS=$B/t/web/duet-app.js WORK=$B/work VIDEO=$B/t/test/v.webm \
      PHP="$PHPCLI" SHOTS=$B/shots ACC="$(cat $B/acc.json)" PART=$2 timeout ${TMO:-160} node app-e2e.cjs 2>&1 | cut -c1-600
    echo "[e2e $2] ${SECONDS}s"
    ;;
  jvm)
    cd $B/t && java -Djava.io.tmpdir=$B/work -cp $B/t/jvm/lms-test.jar in.duetpower.stem.shell.LmsTest
    ;;
esac
