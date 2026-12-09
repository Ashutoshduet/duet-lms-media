#!/bin/bash
# Build 23 tests (Quest Class 2.0: Period Plans, On track, the classroom board, the Devices tab, compatibility), on the
# owner's computer. Each piece runs in well under 45 s:   devtools/test/qc2-run.sh <part> [port]
#   parts: see devtools/test/questclass2.mjs (PART=…)
# Needs Playwright with its Chromium (NODE_PATH: $B5ENV/node_modules), the PHP server in WebAssembly ($B5ENV/phpserve.mjs)
# and the "peer" package (QC2_TOOLS, default $HOME/b23/tools/node_modules) for a PeerJS server on this computer: the test
# browsers abort every request that is not to 127.0.0.1. The site is a temporary folder of links to this repo's apps, the
# light test student (devtools/test/qc2), the older class files of Build 22 (OLD, default $REPO/../old) and the relay.
REPO="$(cd "$(dirname "$0")/../.." && pwd)"; P=$1; PORT=${2:-8853}; PEERPORT=$((PORT + 1000)); ENV=${B5ENV:-$HOME/b5env}
TOOLS=${QC2_TOOLS:-$HOME/b23/tools/node_modules}; OLD=${OLD:-$REPO/../old}
TMP=${QC_TMP:-/tmp/duet-qc2}; OUT=${OUT:-$TMP/shots}; SITE=$TMP/site
export NODE_PATH="$ENV/node_modules:$TOOLS${NODE_PATH:+:$NODE_PATH}"
mkdir -p "$OUT" "$SITE/classrelay" "$TMP/relaydata"
for d in class science body maths physics chemistry biology space drone robotics licences.json support.html tutor.json; do [ -e "$SITE/$d" ] || ln -s "$REPO/$d" "$SITE/$d"; done
[ -e "$SITE/qc2" ] || ln -s "$REPO/devtools/test/qc2" "$SITE/qc2"; [ -e "$SITE/old" ] || { [ -d "$OLD" ] && ln -s "$OLD" "$SITE/old"; }
cp "$REPO/devtools/classrelay/relay.php" "$SITE/classrelay/relay.php"
printf "<?php\n\$CFG['origins'][] = 'http://127.0.0.1:%s';\n\$CFG['data'] = '%s';\n" $PORT "$TMP/relaydata" > "$SITE/classrelay/relay-test-config.php"
printf "\$o = @file_get_contents(__DIR__ . '/relay-test-now.txt'); if (\$o !== false && \$o !== '') \$CFG['now'] = time() + (int)\$o;\n" >> "$SITE/classrelay/relay-test-config.php"
echo 0 > "$SITE/classrelay/relay-test-now.txt"; export RELAYDIR="$SITE/classrelay" RELAYDATA="$TMP/relaydata"
node "$ENV/phpserve.mjs" "$SITE" $PORT > "$TMP/srv-$PORT.log" 2>&1 & SRV=$!
node "$REPO/devtools/test/peerlocal.mjs" $PEERPORT > "$TMP/peer-$PEERPORT.log" 2>&1 & PSRV=$!
trap 'kill $SRV $PSRV 2>/dev/null; wait $SRV $PSRV 2>/dev/null' EXIT
for i in $(seq 1 30); do curl -s -m 2 -o /dev/null http://127.0.0.1:$PORT/class/ && curl -s -m 2 -o /dev/null "http://127.0.0.1:$PEERPORT/peerjs/id" && break; sleep 0.3; done
IW="$TOOLS/iwer/build/iwer.min.js"; [ -f "$IW" ] && export IWER=${IWER:-$IW}
SECONDS=0
BASE=http://127.0.0.1:$PORT PEER=$PEERPORT PART=$P timeout -k 3 ${TMO:-40} node "$REPO/devtools/test/questclass2.mjs" "$OUT" > "$TMP/log-$P.txt" 2>&1; RC=$?
grep -v "^\s*$" "$TMP/log-$P.txt" | cut -c1-260 | tail -${LINES:-60}; echo "[$P] ${SECONDS}s rc=$RC"; exit $RC
