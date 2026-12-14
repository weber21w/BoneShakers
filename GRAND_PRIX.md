# BoneShakers Grand Prix

The title menu contains **QUICK RACE**, **GRAND PRIX**, and **LINK GAME**.
The skull icon is the cursor.

## Championship schedule

| Round | Track | Variant | Difficulty |
|---:|---|---|---|
| 1 | BONE YARD | Normal | Easy |
| 2 | GRAVE CIRCUIT | Normal | Easy |
| 3 | TOMBSTONE GP | Normal | Medium |
| 4 | SKULL VALLEY | Normal | Medium |
| 5 | CRYPT RUN | Normal | Hard |
| 6 | DEADMAN CURVE | Normal | Hard |
| 7 | BONE CANYON | Normal | Expert |
| 8 | GRIM SWITCHBACK | Normal | Expert |

The schedule is a small PROGMEM table (`grandPrixSchedule`). New tracks can be
inserted or rounds reordered without changing championship logic.

## Points and ties

Points are 9, 6, 3, and 1 for first through fourth. Ties are resolved by:

1. most wins;
2. most second-place finishes;
3. better result in the most recent race.

## Race results

All game modes use the RACE RESULTS screen. Race time is counted at the 30 Hz
simulation rate and displayed to tenths of a second. After the human finishes,
unfinished racers are controlled by AI until the full order is known. A
600-tick / 20-second fallback ranks any racer that cannot finish.

In single-player and Grand Prix, the player is labeled `YOU` and the other
racers are `CPU1` through `CPU3`. In LINK GAME the human racers are `P1` and
`P2`; the other two are CPUs. The local racer is marked by the skull icon.

## Difficulty ramp

The eight Grand Prix rounds progressively tighten AI steering deadzones and
throttle windows. Early rounds include deterministic throttle gaps and lower AI
speed targets. No CPU gets a higher raw road-speed cap than the player; the old
rank-based catch-up speed boosts remain removed. QUICK RACE and LINK GAME use
equal player/CPU speed caps.

## Zip strips

Every championship course includes fixed boost strips. They affect all racers
under the same rules, including the CPUs, and remain in the same deterministic
locations in LINK GAME and mirrored variants. A strip briefly raises the road
speed ceiling to 110 and accelerates the unicycle automatically.


## Weapons

All Grand Prix rounds use the same fixed weapon-pickup system as QUICK RACE and
LINK GAME. Every track has BONE SHOT, SKULL MINE, HEX, and SHIELD pickups; each respawns
after five seconds. CPUs do not receive hidden weapon inventory or special
combat bonuses: they must collect a pickup and use the same weapon behavior as
the player.

## Pre-race overview

Before each round, the game shows the course name and `3 LAPS` above a rotating,
tilted perspective overview of the selected normal or MIRROR layout. The preview
fades to black and the race view fades in before the normal READY / SET / GO
sequence.


## Drafting

Drafting uses the same geometry and speed rules for human and CPU racers. A
follower aligned closely behind another racer receives a small speed-envelope
and acceleration benefit while it remains in the wake. There is no rank-based
catch-up bonus and no extra LINK GAME state.

## Race statistics

After the normal finishing-order screen, A/START opens `RACE STATS`. The table
shows every racer's peak MPH, successful weapon hits, whole seconds spent
drafting, and charged powerslide turbos. A/START then advances to Grand Prix
standings or returns to the title in non-championship modes.
