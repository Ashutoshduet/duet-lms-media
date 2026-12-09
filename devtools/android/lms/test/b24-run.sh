#!/bin/bash
# Build 24 (LMS app 2.0) – tests on the owner's computer (Linux VM), one piece per call, each well under a minute or two.
# Everything lives in $HOME/b24 (the Playwright browsers and the PHP runner of $HOME/b5env are used, never changed).
#   b24-run.sh setup <bundle.tgz>   unpack the bundle (front = the LMS front end as it will be live, with duet-qr.js;
#                                   api = the live LMS API; web/duet-app.js; test/; qr/; jvm/lms-test.jar) and make a fresh
#                                   local test LMS in $HOME/b24/site with a test database (random passwords)
#   b24-run.sh jvm                  the app's Java logic on this computer's JVM (LmsTest: Build 8 + Build 24 b1–b30)
#   b24-run.sh php                  the server checks of the app (php-check.cjs: request ids once, offline minutes)
#   b24-run.sh e2e <part>           the app's browser test (app-e2e.cjs + emu.cjs): a…h (Build 8), i…l (Build 24), m (shots)
#   b24-run.sh qr <part>            the website's sheet codes (qr-e2e.cjs): q, r, s
#   b24-run.sh shots                copy the screenshots and PDFs to ~/Downloads/DUET-Quest/b24-shots
#   b24-run.sh sums <dir>           check SHA256SUMS.txt in a deploy folder
#   b24-run.sh free                 free space
# The local LMS runs on port 8964 with its database under /tmp/claude-0/b24/ (a test database only). Every test browser's
# proxy goes nowhere and every request that is not to 127.0.0.1 is aborted: no test ever reaches the live site.
set -u
B=$HOME/b24; PORT=${PORT:-8964}
[ -n "${HOME:-}" ] && [ "$B" != "/b24" ] || { echo "no HOME"; exit 1; }
export NODE_PATH=$HOME/b5env/node_modules LD_LIBRARY_PATH=$HOME/libs/usr/lib/aarch64-linux-gnu
PHPCLI="node $HOME/b5env/phpcli.mjs"; DBD=/tmp/claude-0/b24
[ -d $B/pw ] || { [ -d $HOME/b22/pw ] && cp -al $HOME/b22/pw $B/pw; }   # the test browsers (hard links of $HOME/b22/pw, made once)
[ -d $B/pw ] && export PLAYWRIGHT_BROWSERS_PATH=$B/pw
start_php() {
  mkdir -p /tmp/claude-0/phptmp $DBD
  if curl -s -o /dev/null http://127.0.0.1:$PORT/lms/index.html; then echo "port $PORT is in use"; exit 1; fi
  (cd $HOME/b5env && exec node phpserve.mjs $B/site $PORT > $B/php-$PORT.log 2>&1) & PHPPID=$!; trap 'kill $PHPPID 2>/dev/null; wait $PHPPID 2>/dev/null' EXIT
  for i in $(seq 1 40); do curl -s -o /dev/null http://127.0.0.1:$PORT/lms/index.html && return 0; sleep 0.5; done; echo "php server did not start"; exit 1
}
case "$1" in
  setup)
    mkdir -p $B && cd $B || exit 1
    rm -rf "${B:?}/t.new" && mkdir -p $B/t.new && tar -xzf "$2" -C $B/t.new --strip-components=1 || exit 1
    [ -f $B/t.new/test/v.webm ] || cp $HOME/play/lms/t/test/v.webm $B/t.new/test/v.webm 2>/dev/null
    rm -rf "${B:?}/t" "${B:?}/site" "${B:?}/work" $DBD && mv $B/t.new $B/t && mkdir -p $B/site/lms $B/work $DBD /tmp/claude-0/phptmp
    cp -r $B/t/front/. $B/site/lms/ && cp -r $B/t/api $B/site/lms/api
    mkdir -p $B/site/b8test && cp $B/t/test/dbcheck.php $B/site/b8test/
    $PHPCLI $B/t/test/testdb.php $B/site/lms $DBD/lms-b24.sqlite > $B/acc.json 2>$B/setup.err
    cp $B/t/test/b24-run.sh $B/b24-run.sh 2>/dev/null; chmod +x $B/b24-run.sh
    echo "setup: $(cat $B/t/head.txt 2>/dev/null) · front $(ls $B/site/lms | tr '\n' ' ') · accounts $(node -e "console.log(Object.keys(require('$B/acc.json')).join(','))") $(head -3 $B/setup.err) · disk $(df -h $HOME | tail -1 | awk '{print $4}') free" ;;
  jvm) cd $B/t && java -Djava.io.tmpdir=$B/work -cp $B/t/jvm/lms-test.jar in.duetpower.stem.shell.LmsTest 2>&1 | grep -E "${GREP:-^FAIL|passed}" ;;
  php) start_php; DBURL=http://127.0.0.1:$PORT/b8test/dbcheck.php timeout ${TMO:-150} node $B/t/test/php-check.cjs http://127.0.0.1:$PORT "$(cat $B/acc.json)" 2>&1 | grep -E "${GREP:-^FAIL|passed|crash}" ;;
  e2e)
    start_php; SECONDS=0
    cd $B/t/test && DBURL=http://127.0.0.1:$PORT/b8test/dbcheck.php SITE=$B/site/lms LOCAL=http://127.0.0.1:$PORT APPJS=$B/t/web/duet-app.js WORK=$B/work VIDEO=$B/t/test/v.webm \
      PHP="$PHPCLI" SHOTS=$B/shots ACC="$(cat $B/acc.json)" PART=$2 timeout ${TMO:-150} node app-e2e.cjs 2>&1 | grep -E "${GREP:-^FAIL|passed|crash}" | cut -c1-700
    echo "[e2e $2] ${SECONDS}s" ;;
  qr)
    start_php; SECONDS=0
    cd $B/t/qr && LOCAL=http://127.0.0.1:$PORT SHOTS=$B/shots ACC="$(cat $B/acc.json)" PART=$2 timeout ${TMO:-150} node qr-e2e.cjs 2>&1 | grep -E "${GREP:-^FAIL|passed|crash}" | cut -c1-700
    echo "[qr $2] ${SECONDS}s" ;;
  shots) mkdir -p $HOME/mnt/Downloads/DUET-Quest/b24-shots && cp $B/shots/b24-* $HOME/mnt/Downloads/DUET-Quest/b24-shots/ && ls $HOME/mnt/Downloads/DUET-Quest/b24-shots | wc -l ;;
  sums) cd "$2" && sha256sum -c SHA256SUMS.txt 2>&1 | tail -n +1 | grep -c ': OK$'; cd "$2" && sha256sum -c --quiet SHA256SUMS.txt ;;
  free) df -h $HOME | tail -1 ;;
esac
