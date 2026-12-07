#!/bin/bash
# Live checks of the class relay on duetpower.in (Build 7), run on the owner's computer after uploading
# devtools/classrelay/relay.php + .htaccess to duetpower.in/classrelay/. Opens one short test class and ends it.
#   bash devtools/test/relay-live.sh
U=https://duetpower.in/classrelay/relay.php; O=https://ashutoshduet.github.io; P=0; F=0
t(){ local m="$1"; shift; if eval "$*"; then P=$((P+1)); echo "PASS $m"; else F=$((F+1)); echo "FAIL $m"; fi; }
post(){ curl -s -m 20 -o /tmp/rl.json -w '%{http_code}' -H "Origin: ${2:-$O}" -H 'Content-Type: application/json' --data-binary "$1" $U; }
has(){ grep -q -- "$1" /tmp/rl.json; }
CODE=97$(printf '%02d' $((RANDOM%100))); TK=livetest_$(date +%s)_abcdefghijk; SID=sid$(date +%s)x
c=$(curl -s -m 20 -o /tmp/rl.json -w '%{http_code}' "$U?ping=1"); t "ping: $c $(cat /tmp/rl.json)" '[ $c = 200 ] && has "\"relay\":1"'
c=$(curl -s -m 20 -o /tmp/rl.json -w '%{http_code}' "$U"); t "GET without ping and without our origin refused: $c" '[ $c = 403 ] || [ $c = 404 ]'
c=$(post '{"a":"open","code":"'$CODE'","tk":"'$TK'"}' https://evil.example); t "another site is refused: $c $(cat /tmp/rl.json)" '[ $c = 403 ] && has origin'
c=$(post '{"a":"open","code":"'$CODE'","tk":"'$TK'"}' https://duetpower.in); t "duetpower.in origin allowed: $c" '[ $c = 200 ]'
c=$(curl -s -m 20 -o /tmp/rl.json -w '%{http_code}' -H "Origin: https://appassets.androidplatform.net" "$U?ping=1"); t "the DUET Android apps' origin (appassets.androidplatform.net) allowed (Dec 2026 relay.php): $c" '[ $c = 200 ] && has "\"relay\":1"'
c=$(post '{"a":"open","code":"'$CODE'","tk":"'$TK'"}'); t "teacher (GitHub Pages) opens class $CODE again (same key): $c $(cat /tmp/rl.json)" '[ $c = 200 ] && has "\"ok\":1"'
c=$(post '{"a":"open","code":"'$CODE'","tk":"other_key_0123456789abcdef"}'); t "another teacher key cannot take the code: $c" '[ $c = 409 ] && has inuse'
c=$(post '{"a":"join","code":"'$CODE'","roll":"Ravi","app":"science","sid":"'$SID'"}'); t "a name as roll number is refused: $c" '[ $c = 400 ]'
c=$(post '{"a":"join","code":"'$CODE'","roll":"12","app":"science","sid":"'$SID'"}'); t "student 12 joins: $c" '[ $c = 200 ] && has "\"ok\":1"'
c=$(post '{"a":"s","code":"'$CODE'","roll":"12","sid":"'$SID'","app":"science","since":0,"up":[{"t":"hello","app":"science","v":1,"name":"Ravi Kumar"},{"t":"st","s":{"act":"bw10_pond_chain","step":2,"of":5,"batt":{"l":77}}},{"t":"st","s":{"act":"<img src=x onerror=alert(1)>","batt":{"l":"<b>"}}},{"t":"res","r":{"rid":"abc123xyz","kind":"quiz","id":"bw10_pond_chain","app":"science","score":4,"total":5,"stars":999999}}]}'); t "student sends hello, status and a quiz result: $c" '[ $c = 200 ]'
c=$(post '{"a":"t","code":"'$CODE'","tk":"'$TK'","since":0,"down":[{"to":"*","m":{"t":"cmd","do":"freeze","p":3}},{"to":"12","m":{"t":"cmd","do":"msg","p":2,"text":"typed text"}},{"to":"12","m":{"t":"ack","rid":"abc123xyz"}}]}')
t "teacher sees roll 12 in Science: $(grep -o '"roster":{[^}]*}' /tmp/rl.json)" '[ $c = 200 ] && has "\"12\":\[\"science\""'
t "teacher gets the status and the result" 'has "\"act\":\"bw10_pond_chain\"" && has "\"kind\":\"quiz\""'
t "the name sent by the app is dropped by the relay" '! has Ravi'
t "markup in a status is dropped" '! has onerror && ! has "<b>"'
t "stars clamped to 3" 'has "\"stars\":3"'
c=$(post '{"a":"s","code":"'$CODE'","roll":"12","sid":"'$SID'","app":"science","since":0}'); t "student gets eyes-on-me, the message and the ack: $(head -c 160 /tmp/rl.json)" '[ $c = 200 ] && has "\"do\":\"freeze\"" && has "\"do\":\"msg\"" && has "\"rid\":\"abc123xyz\""'
t "typed text never goes through the relay" '! has "typed text"'
c=$(post '{"a":"s","code":"'$CODE'","roll":"12","sid":"othersid123","app":"science","since":0}'); t "another device with the same roll is told it was replaced: $c" '[ $c = 409 ] && has replaced'
big=$(head -c 20000 /dev/zero | tr '\0' 'a'); c=$(post '{"a":"s","code":"'$CODE'","x":"'$big'"}'); t "too-big request refused: $c" '[ $c = 413 ]'
c=$(post '{"a":"t","code":"'$CODE'","tk":"wrong_key_0123456789abcd","since":0}'); t "wrong teacher key: $c" '[ $c = 403 ] && has key'
c=$(post '{"a":"close","code":"'$CODE'","tk":"'$TK'"}'); t "End class: $c" '[ $c = 200 ]'
c=$(post '{"a":"s","code":"'$CODE'","roll":"12","sid":"'$SID'","app":"science","since":0}'); t "the class is deleted at once: $c $(cat /tmp/rl.json)" '[ $c = 404 ] && has nocode'
for p in c$CODE.json relay-test-config.php data/ .htaccess; do c=$(curl -s -m 20 -o /dev/null -w '%{http_code}' "https://duetpower.in/classrelay/$p"); t "not served: classrelay/$p -> $c" '[ $c = 403 ] || [ $c = 404 ]'; done
c=$(curl -s -m 20 -o /dev/null -w '%{http_code}' "https://duetpower.in/private/classrelay/"); t "data folder not reachable from the web: $c" '[ $c != 200 ]'
echo "[relaylive] $P passed, $F failed"; rm -f /tmp/rl.json; [ $F = 0 ]
