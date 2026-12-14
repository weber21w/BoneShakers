# Battle trap plates

Each of the eight Battle arenas contains four deterministic trap-plate cells.

The four cells are staggered by 32 ticks across a 128-tick cycle. Exactly one
plate is active at a time. The next plate flashes for 16 ticks immediately
before activation.

An active trap:
- forces a 10-tick wobble;
- clamps speed to at most 24 MPH;
- cancels powerslide charge and temporary boost;
- does not remove a balloon;
- does not count as a weapon hit or knockout.

CPU Battle steering treats the currently active plate as temporarily blocked.
No extra path map or random state is used.

Storage is four packed 8-bit cell indices per arena (32 bytes for all arenas).
The active/warning phase is derived from raceTimer, so there is no persistent
trap-state SRAM and no LINK GAME bandwidth.

Battle weapon pickups respawn after 120 ticks. A flashing world-space marker is
shown during the final 30 ticks before a pickup returns.

## Arena cadence

All arenas keep the same 32-tick active quarter-cycle and 16-tick warning
window, but the four plate locations no longer activate in one universal order.
The arena ID deterministically rotates/reverses the four-pad sequence, so the
hazard rhythm differs between CRANIUM, CLAVICLE, RADIUS, MANDIBLE, STERNUM,
SCAPULA, FEMUR, and TIBIA without a cadence table or persistent state.
