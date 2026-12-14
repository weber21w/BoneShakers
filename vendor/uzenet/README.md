These files are vendored from `/home/datastream/dev/uzenet-master` so BoneShakers
can build independently of the RCF1 checkout. Copied on 2026-12-13:

- `custom-firmware/client/un_minimal.{h,c}`, `un_minimal_avr.S`, `un_cancel.h`
- `custom-firmware/include/un_wire.h`, `un_diagnostics.h`
- `custom-firmware/src/un_wire.c`
- `uzenet-uzebox-client/uzenet_rom_identity.h`

The AVR build uses `un_minimal_avr.S`; the host transport test uses the matching
C implementation and `un_wire.c`. Never link both minimal implementations.
Board configuration and cancellation are adapted from RCF1's
`rcp_online_uart.c` / `rcp_online.c`. BoneShakers uses confirmed input exchanges
instead of RCF1's game-specific car snapshots.
