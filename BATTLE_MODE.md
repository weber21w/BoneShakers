# Battle Mode

Battle Mode is a four-racer, three-balloon weapon battle across eight authored
anatomical arenas.

- Each racer starts with 3 balloons.
- BONE SHOT, SKULL MINE, and HEX remove one balloon when their effect lands.
- SHIELD consumes the incoming weapon effect and preserves the balloon.
- A racer with zero balloons is eliminated from collision and rendering.
- If the local racer is eliminated, the camera follows a surviving racer until
  the battle ends.
- Last racer with balloons remaining wins.

Battle uses the same weapon simulation, powerslides, hit recovery, input byte,
and deterministic CPU rules as racing. Each arena has four deterministic
weapon pickups and a unique blocking-wall layout.

## Arena selection

Choosing BATTLE from the title now opens ARENA SELECT. UP/DOWN selects one of
eight stages and the 32x32 preview shows the actual wall layout:

1. CRANIUM - open baseline arena with only the perimeter walls.
2. CLAVICLE - paired shallow collar-like wall arms and a broad center channel.
3. RADIUS - split parallel shafts that create three longitudinal fighting lanes.
4. MANDIBLE - a jaw-shaped U with a wide opening and two escape notches.
5. STERNUM - segmented central spine with short rib-like cover.
6. SCAPULA - paired wedge clusters with an open middle and outer lanes.
7. FEMUR - broad end-bars surrounding a fast center channel.
8. TIBIA - staggered shafts that force repeated lateral lane changes.

The pre-battle rotating perspective presentation projects the selected arena's
real wall cells. The in-game minimap also shows the internal walls instead of
only drawing a generic perimeter.

## Battle CPU navigation

Obstacle arenas use a small deterministic local avoidance step. When the CPU's
current or desired direction is blocked, it checks clear 45-degree alternatives.
The preferred side alternates by racer ID so CPUs reaching the same wall do not
all choose the same path. This is local deterministic simulation state and adds
no network traffic.

## Direct LINK GAME

On the LINK GAME selection screen, SELECT toggles between RACE and BATTLE. In
Battle mode, UP/DOWN selects the arena.

The existing three selection bits (12..14) are reused:

- Race mode: bits 12..14 = track ID 0..7.
- Battle mode: bits 12..14 = arena ID 0..7.
- Bit 11 = Battle mode flag.
- Bit 15 = MIRROR, used only by Race mode.
- Bits 0..10 = deterministic seed.

Therefore all eight arenas fit without changing the gameplay packet or adding
any per-frame bandwidth.

## Statistics

Battle results are followed by three statistics/award pages:

1. HIT / KO / TAK / BLK - attacks landed, knockouts, hits taken, shield blocks.
2. PUP / MPH / TRB / TIM - pickups, top speed, charged powerslide turbos, survival time.
3. BATTLE AWARDS - ACE (hits), GUARD (shield blocks), SCAV (pickups), SPEED (top MPH), CHAIN (best hit chain).

Battle does not use zip strips, so the Race-mode ZIP statistic byte is reused as
the KO counter in Battle with no additional SRAM. LEFT/RIGHT switches pages and
A/START exits after viewing the statistics.

## Naming convention

Battle stage titles use anatomical names rather than repeatedly adding BONE or
SKULL to stage names. The first complete set is CRANIUM, CLAVICLE, RADIUS,
MANDIBLE, STERNUM, SCAPULA, FEMUR, and TIBIA.

## Battle contact, balloon feedback, and timeout

Battle racer collisions now use closing velocity along the collision axis. A
high-speed head-on impact scrubs speed from both racers, while a faster
rear-end ram transfers a small amount of momentum into the slower racer. The
ordinary overlap resolver remains in place, and the extra shove is applied only
when it will not push a racer into a wall. Race-mode collision behavior is not
changed.

Each surviving racer displays its remaining balloons as small markers above the
racer sprite. A lost balloon produces a short burst. Successful Battle hits use
the existing hit/recovery byte for a grace period; this also gives HEX the same
post-hit protection that BONE SHOT and SKULL MINE already obtain through their
spin/recovery sequence.

Battle has a 180-second time limit. The HUD shows the remaining whole seconds.
If more than one racer survives when time expires, survivors are ordered by:

1. balloons remaining,
2. knockouts,
3. weapon hits landed,
4. best consecutive hit chain,
5. fewer hits taken,
6. racer ID as the deterministic final tie-break.

Already eliminated racers keep their original knockout positions.

When the local racer is eliminated, spectator mode now switches the complete
HUD to the followed survivor and shows `WATCH <name>`. The watched racer also
receives the enlarged minimap marker.

## Trap plates and pickup timing

Every arena now contains four phased trap plates. Exactly one plate is active at
a time on a 128-tick cycle; during the final 16 ticks before the next plate
activates, that next plate flashes as a warning. Touching an active plate causes
a short wobble, cancels boost/drift, and drops speed to at most 24 MPH. Trap
plates never remove balloons and never count as a weapon hit or knockout.

CPU racers treat only the currently active plate as a temporary obstacle. The
four trap locations are stored as four packed cell indices per arena: 32 bytes
of PROGMEM for all eight arenas, with no persistent SRAM and no link traffic.

Battle weapon pickups respawn after 120 ticks (4 seconds). During the final
30 ticks before a pickup returns, its fixed spawn point flashes in world space.
The weapon type and spawn position remain deterministic.


## Hit chains, revenge, and deflection

Consecutive successful weapon hits inside a 90-tick (3-second) window build a
`CHN xN` Battle chain. The current chain is shown on the HUD from x2 upward and
the best chain is retained for the CHAIN award. Battle reuses the otherwise
unused drafting statistic word for current/best chain plus its timeout, so this
adds no persistent SRAM.

The otherwise-unused Battle lap byte records the most recent attacker. Hitting
that racer back produces `REVENGE!` and clears the revenge marker.

A SHIELD block now has its own visible burst. In Battle, BONE SHOT is reflected
180 degrees and changes ownership to the defender, allowing a well-timed block
to return the projectile to its sender. MINE and HEX remain absorbed.

The four trap plates still use identical active/warning durations, but each
arena deterministically rotates/reverses the plate order so their hazard rhythm
is not identical. This is derived only from arena ID and `raceTimer`.
