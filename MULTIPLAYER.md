# Multiplayer

Build with `make -C default`. Copy **only `default/BoneShakers.uze`** to the
Uzebox SD card. This is a padded UZE with its data appended by packrom's
`dependency=` support. All graphics and courses are in the ROM; the appended
16-byte manifest identifies the multiplayer build. No separate runtime files
are needed.

Choose **MULTIPLAYER** from the title, then:

- **LINK GAME**: two consoles connected by a UzeLink cable, as before.
- **ONLINE GAME 2 / 3 / 4 PLAYERS**: one controller and one console per player.
  Everyone chooses the same player count and runs the same build. Unoccupied
  racer slots remain CPUs.

Online play uses the same provisioned ESP8266/UzeNet UART-v4 setup as RCF1:
57600 baud, PA7 wired to the module's GPIO0 for flow control, and PD3 reset.
The module must already have its authenticated Room connection configured.
The game waits for the selected number of players; player 1 then chooses the
course. UP/DOWN changes tracks, LEFT/RIGHT toggles mirror, SELECT switches
between racing and battle, and A/START confirms. Other players wait for the
host. B cancels matchmaking or course selection.

During play, LEFT/RIGHT steers, B accelerates, A uses a weapon, and SELECT
powerslides. START opens the local race menu. Multiplayer continues while that
menu is open, with neutral input for the local car. Choosing QUIT RACE sends a
confirmed quit flag so the whole match returns to the title. A lost peer or
connection produces LINK LOST after approximately six seconds of waiting for
gameplay input; START returns to the title.

Online human racers are labeled PLAYER1 through PLAYER4. The camera, HUD, and
results marker follow the local slot. Racing continues until all human racers
finish; finished humans switch to AI. Battle uses the existing deterministic
balloons, weapons, hazards, and time limit.

## Implementation and validation

`BoneNet.c` adapts RCF1's connection, retry, and cancellation flow and vendors
the shared UART-v4 codec. RCF1's snapshot physics is specific to that game;
BoneShakers instead exchanges confirmed two-byte inputs for all human slots.
The first exchange carries the host's race/battle selection. Subsequent
exchanges carry the controller byte and a quit flag. Simulation advances only
when a complete frame is confirmed. Zero input delay keeps setup data out of
the gameplay queue; network latency can reduce the simulation rate.

Online and cable transport share the existing 118-byte network workspace.
`tools/net_compat.py` hashes simulation, asset, protocol, and build inputs into
the compatibility identifier for Room matchmaking. Different builds cannot
silently enter the same match. It also emits the ROM identity marker used by
UzeNet tooling. The build disables unused VSYNC music processing and preserves
the inline mixer's scanline UART service. Link relaxation is disabled for
assembly to preserve raster timing.

Run `make -C default test` for the native UART endpoint and actual game-state
tests. Add bounds checks with `python3 tools/test_gameplay_net.py --sanitize`;
`--capture /tmp/boneshakers-menus` also saves rendered menu images. The endpoint
tests cover all player counts/local slots, escaped bytes,
WAIT, dropped replies/retries, cancellation, malformed responses, timeout, and
clock wrap. Game tests cover all tracks/arenas and compare canonical simulation
state across local viewpoints and different network waits, plus setup,
human/CPU controls, finish handling, pause, and quit/error paths. The AVR build
checks the flash limit; packaging verifies CRC, padding, and appended payload.

An optional actual-AVR smoke test uses an existing CUzeBox source checkout:

```sh
python3 tools/emulator_smoke.py --emulator-root /path/to/cuzebox --pair
```

It builds its headless fixture in a temporary directory and uses pipes as an
offline serial cable. Both emulated consoles passed 1,000 completed linked
gameplay frames with matching physical-state checksums and clean raster/zero
register checks. Its single-console check also covers online menu entry,
57600-baud setup, and recovery when no Wi-Fi module is attached.

For an online test with two to four headless CUzeBox AVR instances, the production
emulated ESP adapter, and a temporary local TLS/UDP Room server:

```sh
python3 tools/test_online_pair.py --emulator-root /path/to/cuzebox \
  --uzenet-root /path/to/uzenet-master --players 4
```

This requires native C/OpenSSL development tools
and permission to bind localhost sockets. It uses temporary test certificates
and the Room's existing identity authorization test hook. UART framing, GPIO
flow control, matchmaking, TLS certificate handling, UDP relay, input exchange,
and the AVR game execute through their actual implementations. Every console
must complete 200 racing frames with matching canonical physics checksums at
frame 200. Every human car must accelerate, every console must occupy a distinct
player slot, exactly one console must choose the course, and video/zero-register
checks must pass. `--players` accepts 2, 3, or 4 (default 2). Logs are saved under
`default/online-test/` for two players and `default/online-test-4p/` for four;
`--output` selects another directory.

Physical consoles and a public UzeNet Room still need a multiplayer playtest.
