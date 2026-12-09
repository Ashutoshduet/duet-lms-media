# Robotics Lab 360 – real-board files (Build 22)

"Send to my real board" (robotics/js/realboard.js, rblink.js, rbflash.js) uses three kinds of file that are made here,
not written by hand:

- **robotics/lib/rbtools.js** – the board programmers, bundled unchanged from npm with esbuild (the same pinned versions
  DUET Jugnu uses: webserial-flasher 1.0.1, esptool-js 0.7.0 with pako 2.2.0 and atob-lite 2.0.0). Licences:
  robotics/lib/LICENSE-rbtools.txt. To make it again from a DUET Jugnu checkout's node_modules:

      NODE_PATH=<duetblox-platform>/node_modules npx esbuild devtools/realboard/rbtools-entry.mjs --bundle --format=esm \
        --platform=browser --minify --legal-comments=eof --outfile=robotics/lib/rbtools.js

- **robotics/fw/uno.json, nano.json, esp32.json** – DUET's live firmware (protocol 1), copied from DUET Jugnu
  (duetblox-platform public/firmware/arduino-uno.json, arduino-nano.json, esp32.json at python-blocks-2 4725cb0; source
  sketch src/hardware/firmware/DuetBloxLive/DuetBloxLive.ino, SHA-256 5b57dac6…). The Uno and Nano files are byte for byte
  the same bundle; the ESP32's 4 MB merged image is stored gzip-compressed (`gz` instead of `data`, same `sha256` of the
  uncompressed image): `python3 devtools/realboard/mkfw.py <duetblox-platform>`. Never relabel a binary: rebuild it in
  DUET Jugnu (src/hardware/build-firmware-bundles.mjs) and copy again. `physicalVerified` stays false until a real board
  has been checked (REAL-BOARD-CHECK.txt in the deploy folder).

Tests: `node --test devtools/test/rbtest.mjs` (no browser, no board: fake serial port, fake bootloader, the simulator);
`node devtools/test/rbe2e.mjs` (the page in headless Chromium with a fake board behind a fake navigator.serial).
