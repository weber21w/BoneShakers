# Racer names

BoneShakers now renders racer names through a character-at-a-time name source.
This avoids allocating a persistent name table in the ATmega644 SRAM.

## Default build

The local human is displayed as `PLAYER`.

Single-console modes name the other racers `CPU1`, `CPU2`, and `CPU3`.
Direct LINK GAME uses `PLAYER` for the human controlled by the current console,
`PLAYER2` for the other direct-link human, then `CPU1` and `CPU2` for the two
computer racers.

ONLINE GAME labels humans by canonical slot, `PLAYER1` through `PLAYER4`, and
labels any remaining computer racers `CPU1` / `CPU2`. The local racer has a
skull marker in results and statistics.

Result screens have room for up to 12 displayed characters. Compact statistics
columns intentionally show a shorter prefix so the numeric columns remain
aligned on the 128-pixel display.

## UzeNet room names

The core game does not reserve internal SRAM for UzeNet names. A room-name
provider can define `BONESHAKERS_UZENET_NAMES` and provide:

```c
bool BoneShakersUzeNetRoomNameAvailable(u8 racer);
char BoneShakersUzeNetRoomNameChar(u8 racer, u8 index);
```

The provider can read characters directly from the room data kept in SPI RAM.
When a room name is available it overrides the fallback name for that racer.
This keeps names presentation-only: they do not enter race physics, random
state, or the direct-link gameplay packets.

The current single ROM shares the race-statistics and Battle Mode UI between
single-player, cable, and online modes. Room display-name fetching remains an
optional extension; online labels currently use the canonical player slots.
