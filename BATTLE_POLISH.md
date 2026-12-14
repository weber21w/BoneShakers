# Battle polish pass

This pass builds on the eight-arena Battle Mode.

- Battle-only racer contacts use deterministic closing-velocity impact physics.
- High-energy rear-end contact transfers a small amount of momentum; head-on
  contact scrubs speed from both racers.
- CPU racers use a short-range separation heading when they become nearly
  superimposed around the same pickup/opponent.
- Remaining balloons are drawn above every active racer.
- Balloon loss creates a brief world-space burst.
- HEX now receives the same post-hit grace principle as BONE/MINE in Battle,
  using the existing hitTimer recovery encoding.
- Battle has a 180-second limit using raceTimer; no new network state.
- Timeout order is balloons, hits landed, fewer hits taken, then racer ID.
- Spectator HUD follows the actual viewed racer and displays WATCH <name>.
- The minimap highlights the watched racer after local elimination.

Persistent SRAM added by this pass: 5 bytes total (four balloon-pop timers and
one viewed-racer ID). All other new state is derived or reuses existing timers.


## Hazard/awards continuation

- Four phased trap plates per arena; environmental hits slow/wobble but never pop balloons.
- Active trap location is derived from raceTimer; CPUs avoid the active cell.
- Packed hazard storage is 32 bytes total for all eight arenas.
- Battle pickup respawn shortened to 120 ticks with a final-second spawn warning.
- KO count reuses the Race ZIP statistics byte because Battle has no zip strips.
- Timeout tie-break now considers knockouts before total hits.
- Battle statistics now have two data pages plus a derived awards page.
