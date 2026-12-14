# BoneShakers

Uzebox skeleton racing and battle, based on James Howard's Arduboy game and
ported by Lee Weber (D3thAdd3r). Includes eight tracks, eight battle arenas,
Grand Prix, two-console UzeLink and two-to-four-player UzeNet online play.

**[Download the latest BONESHKR.UZE](https://github.com/weber21w/BoneShakers/releases/latest/download/BONESHKR.UZE)**

Copy only this file to your SD card. The padded UZE contains the complete game
and appended data. Every online player must use the same build and player count.
See [multiplayer setup and controls](MULTIPLAYER.md).

## Build

The standalone repository includes the Uzebox kernel and packrom source used
for this game. On Ubuntu/Debian:

```sh
sudo apt-get install make g++ gcc-avr binutils-avr avr-libc python3
python3 tools/build_release.py
```

The deployable file is `dist/BONESHKR.UZE`. The build runs the UART endpoint,
gameplay determinism and AddressSanitizer checks, then verifies the packaged
ROM's CRC, padding, embedded identity and appended data.

Every successful push to `main` automatically builds and tests the game and
publishes a GitHub Release containing `BONESHKR.UZE`. The download link above
always selects the newest successful release; failed builds leave it intact.
Each release records its source commit and SHA-256 checksum.

Two and four actual headless CUzeBox instances have passed online racing tests
through a local TLS/UDP UzeNet Room, including matching physics checksums at
frame 200. Two cable-linked emulators also matched at frame 1,000. Physical
hardware and public Room connections remain untested. See [test details and
reproduction commands](MULTIPLAYER.md#implementation-and-validation).

## Source credits

Uzebox kernel and packrom: Alec Bourque and Uzebox contributors, GPL-3.0-or-later.
The bundled kernel snapshot includes the Mode 22 implementation used for this
port. The UART-v4 transport comes from the UzeNet project; its source locations
are recorded in [vendor/uzenet/README.md](vendor/uzenet/README.md).
Original source copyright notices are retained. See [LICENSE](LICENSE).
