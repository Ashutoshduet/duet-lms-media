DUET DRONE SIMULATOR · DUET STEM
================================
A realistic quadcopter simulator for schools, laptops, phones and Meta Quest (VR).
Works offline after the first visit.

WHAT IS INSIDE
  Maps            Village & Fields (village, farm plots, pond, power lines, race track),
                  Solar Park & Substation (4 panel blocks, 220 kV line 1.6 km long, 11 kV lines,
                  canal), Himalayan Valley (river, pine slopes, terraced village, footbridge, snow).
  Aircraft        FPV Racer 5" (Angle, Horizon, Acro), Camera Drone with GPS (C / N / S modes
                  like DJI, ATTI; auto take-off, land, return home, obstacle braking, 120 m limit,
                  smart low-battery return), Tiny Whoop 65 mm. Detailed models.
  Physics         4 motors with spin-up delay, thrust and torque mixing, battery voltage sag,
                  wind and gusts, prop wash, ground effect, collisions (wires too) and crashes.
  Radio link      Signal falls with distance and is blocked by hills, buildings and trees.
                  Digital video freezes and blocks up, analog video gets noisy; failsafe.
  Camera          DJI-style camera screen, FPV goggles OSD, gimbal, zoom, photos, video,
                  picture-in-picture, AR home point and waypoints.
  Missions        Free flight, Race with ghost, Training lesson, Solar inspection,
                  Search and rescue 1 km up the valley.
  Replays         Replay any flight (V) with scrubbing and slow motion.
  Views           Camera / FPV, chase, line of sight (standing next to the pilot), free orbit.
  Multiplayer and shared leaderboards work in the claude.ai version only.
  Live class      "Class" (top bar; in the headset the grip menu, beside Fly): join the
                  teacher's DUET class page with the class code and a roll number. The teacher
                  sees the map, mission and step; can open a mission on every headset, pause
                  ("eyes on your teacher") and send messages. Finished missions go to the teacher.

PUT IT ON THE QUEST
  The app: "DUET Drone Simulator" in the Meta Store, private Alpha channel (package
    in.duetpower.dronesim). It sits in the main Library and opens straight into the headset.
    Open it once with Wi-Fi; after that it works offline.
  In the Quest Browser: open https://ashutoshduet.github.io/duet-lms-media/drone/ and press
    "Fly in VR" (stand in the field) or "Fly in AR" (the drone flies in your own room).
  Route B (USB cable, no upload): on the Mac double-click tools/quest-usb.command,
    then open http://localhost:8080 in the Quest Browser and press "Fly in VR".
  Building the app yourself: see QUEST-APP-GUIDE.txt.

IN THE HEADSET
  Grip button (or Options on a PS5 controller) opens the menu in front of you:
    Field (VR 360°) or My room (mixed reality), map, aircraft, view (stand in the field,
    drone camera, chase), flight mode, Fly, Reset and Exit.
  Point at a button and pull the trigger. With a PS5 controller: D-pad to move, Cross to choose.
  Mixed reality: the map is hidden, the drone takes off from your floor, there is no wind and
    nothing to crash into except the floor. The Tiny Whoop is the right size for a room.

CONTROLS
  Keyboard    W/S throttle, A/D yaw, arrows pitch/roll, Enter arm, T/L/H take-off/land/home,
              Space brake, C view, R reset, 1-4 flight mode, [ ] camera tilt, Z zoom,
              K photo, J video, Y gallery, V replay, B beeper, X turtle mode.
  Gamepad     PS5 / Xbox by USB or Bluetooth: Mode 2 sticks, Cross/A arm, Circle/B reset,
              Triangle/Y view, Square/X flight mode, R2 photo, L2 video, D-pad take-off/land/home.
  DJI remote  RC-N1 / RC-N2 / RC-N3 by USB in Chrome or Edge on a computer: menu > Connect DJI
              remote > pick "DJI USB VCOM For Protocol". Both sticks down-and-in starts the motors.
  RC radio    USB joystick (HID) mode on the radio; Settings > Radio to map sticks and the
              SA arm, SB mode, SC beeper and SD turtle switches.
  Quest       Left stick throttle/yaw, right stick pitch/roll, A arm, B reset, X view, Y flight mode,
              right trigger photo, left trigger home (turtle when crashed), grip = menu / exit.
              A PS5 / Xbox controller paired with the Quest by Bluetooth also works: press a
              button on it and it takes over; Options opens the headset menu.
  Phone       On-screen sticks.

GRAPHICS
  Settings > Graphics quality: High (PC), Medium (laptops, phones), Meta Quest.
  The Quest profile is chosen automatically in the Quest Browser.

CREDITS
  three.js (MIT). Fonts: Chakra Petch, IBM Plex Sans and Mono (SIL OFL).
  All 3D models, textures and trees are generated in code by DUET STEM.
