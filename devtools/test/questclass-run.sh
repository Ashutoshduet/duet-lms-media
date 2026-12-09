#!/bin/bash
# Build 7 tests (the class page with all six apps, and the class relay), on the owner's computer. Each piece runs in
# under 3 minutes:   devtools/test/questclass-run.sh <part> [port]
#   parts: relay (the PHP relay alone) · teacher · p2p · p2pb · relayui · relayc · relayb · relayd · panels · panels2 · sci · sci2 · xr
#   (see devtools/test/questclass.mjs and devtools/CLASSROOM.md)
# Needs Playwright with its Chromium (NODE_PATH) and the PHP server in WebAssembly: node $B5ENV/phpserve.mjs <root> <port>
# (B5ENV defaults to $HOME/b5env). The site is served from a temporary folder of links to this repo's apps, plus
# classrelay/relay.php with a test settings file that allows this origin; nothing is written into the repo.
REPO="$(cd "$(dirname "$0")/../.." && pwd)"; P=$1; PORT=${2:-8852}; ENV=${B5ENV:-$HOME/b5env}
TMP=${QC_TMP:-/tmp/duet-questclass}; OUT=${OUT:-$TMP/shots}; SITE=$TMP/site
export NODE_PATH="$ENV/node_modules${NODE_PATH:+:$NODE_PATH}"
mkdir -p "$OUT" "$TMP/phptmp" "$SITE/classrelay" "$TMP/relaydata"
for d in class science body maths physics chemistry biology space drone robotics licences.json support.html tutor.json; do [ -e "$SITE/$d" ] || ln -s "$REPO/$d" "$SITE/$d"; done
if [ "$P" = "relay" ]; then
  R=$TMP/relayroot; rm -rf "$R"; mkdir -p "$R"
  node "$ENV/phpserve.mjs" "$R" $PORT > "$TMP/srv-$PORT.log" 2>&1 & SRV=$!; sleep 1.5
  SECONDS=0; timeout -k 5 ${TMO:-160} node "$REPO/devtools/test/relaytest.mjs" "$R" $PORT; RC=$?
  kill $SRV 2>/dev/null; echo "[relay] ${SECONDS}s rc=$RC"; exit $RC
fi
cp "$REPO/devtools/classrelay/relay.php" "$SITE/classrelay/relay.php"
printf "<?php\n\$CFG['origins'][] = 'http://127.0.0.1:%s';\n\$CFG['data'] = '%s';\n" $PORT "$TMP/relaydata" > "$SITE/classrelay/relay-test-config.php"
# (the relay's clock: the tests move it forward to try "more than 2 minutes away")
printf "\$o = @file_get_contents(__DIR__ . '/relay-test-now.txt'); if (\$o !== false && \$o !== '') \$CFG['now'] = time() + (int)\$o;\n" >> "$SITE/classrelay/relay-test-config.php"
echo 0 > "$SITE/classrelay/relay-test-now.txt"; export RELAYDIR="$SITE/classrelay" RELAYDATA="$TMP/relaydata"
node "$ENV/phpserve.mjs" "$SITE" $PORT > "$TMP/srv-$PORT.log" 2>&1 & SRV=$!
# Build 23: with QC2_TOOLS (a folder holding node_modules/peer) a PeerJS server on this computer, so no test reaches 0.peerjs.com
PSRV=; if [ -n "$QC2_TOOLS" ] && [ -d "$QC2_TOOLS/peer" ]; then export PEER=$((PORT + 1000)); NODE_PATH="$NODE_PATH:$QC2_TOOLS" node "$REPO/devtools/test/peerlocal.mjs" $PEER > "$TMP/peer-$PEER.log" 2>&1 & PSRV=$!; fi
for i in $(seq 1 20); do curl -s -m 5 -o /dev/null http://127.0.0.1:$PORT/class/ && break; sleep 0.5; done
PT=$P; [ "$P" = "relayui" ] && PT=relay
IW="$REPO/devtools/node_modules/iwer/build/iwer.min.js"; [ -f "$IW" ] && export IWER=${IWER:-$IW}
SECONDS=0
BASE=http://127.0.0.1:$PORT PART=$PT timeout -k 5 ${TMO:-160} node "$REPO/devtools/test/questclass.mjs" "$OUT" > "$TMP/log-$P.txt" 2>&1; RC=$?
kill $SRV $PSRV 2>/dev/null; grep -v "^\s*$" "$TMP/log-$P.txt" | cut -c1-300 | tail -${LINES:-70}; echo "[$P] ${SECONDS}s rc=$RC"; exit $RC
