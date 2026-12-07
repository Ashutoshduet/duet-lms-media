#!/bin/bash
# DUET STEM LMS – Google Play screenshots on the owner's computer (one call each, under 3 minutes).
#   play-shots.sh seed                 demo people in the local test LMS ($HOME/play/lms/demo.json, never printed)
#   play-shots.sh shots <phone|tab7|tab10>   the pictures into $HOME/play/lms/store-shots
#   play-shots.sh check <delete-account.html>  the Build 15B frame in the app (lms-play-check.cjs): logo, "Delete my
#                                       account" in 3 languages, opened inside the app, back (the page is copied into the
#                                       local test site first)
# Uses the app test copy made by lms-run.sh setup ($HOME/play/lms). The browser's proxy goes nowhere: the API is the
# local test LMS; only lesson pictures and the 3D viewer's files come from the internet (kept in a cache).
set -u
B=$HOME/play/lms; PORT=8962; D=$(dirname "$0")
export NODE_PATH=$HOME/b5env/node_modules LD_LIBRARY_PATH=$HOME/libs/usr/lib/aarch64-linux-gnu
case "$1" in
  seed) node $HOME/b5env/phpcli.mjs $D/lms-shots-db.php $B/site/lms > $B/demo.json 2>$B/demo.err; echo "demo: $(node -e "console.log(Object.keys(require('$B/demo.json')).join(','))") $(head -3 $B/demo.err)" ;;
  shots)
    (cd $HOME/b5env && exec node phpserve.mjs $B/site $PORT > $B/php-shots.log 2>&1) & SPID=$!; trap 'kill $SPID 2>/dev/null; wait $SPID 2>/dev/null' EXIT
    for i in $(seq 1 40); do curl -s -o /dev/null http://127.0.0.1:$PORT/lms/index.html && break; sleep 0.5; done
    SECONDS=0
    EMU=$B/t/test/emu.cjs SITE=$B/site/lms LOCAL=http://127.0.0.1:$PORT APPJS=$B/t/web/duet-app.js WORK=$B/work VIDEO=$B/t/test/v.webm \
      DEMO="$(cat $B/demo.json)" SHOTS=${OUTS:-$B/store-shots} SIZES=$2 timeout ${TMO:-170} node $D/lms-shots.cjs 2>&1 | cut -c1-400
    echo "[shots $2] ${SECONDS}s" ;;
  check)
    cp "$2" $B/site/lms/delete-account.html || exit 1
    (cd $HOME/b5env && exec node phpserve.mjs $B/site $PORT > $B/php-check.log 2>&1) & SPID=$!; trap 'kill $SPID 2>/dev/null; wait $SPID 2>/dev/null' EXIT
    for i in $(seq 1 40); do curl -s -o /dev/null http://127.0.0.1:$PORT/lms/index.html && break; sleep 0.5; done
    EMU=$B/t/test/emu.cjs SITE=$B/site/lms LOCAL=http://127.0.0.1:$PORT APPJS=$B/t/web/duet-app.js WORK=$B/work VIDEO=$B/t/test/v.webm \
      ACC="$(cat $B/acc.json)" timeout ${TMO:-150} node $D/lms-play-check.cjs 2>&1 | cut -c1-500 ;;
esac
