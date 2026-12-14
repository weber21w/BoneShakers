# Race polish pass

This pass builds on the deterministic powerslide/weapon/link implementation.

- Live `POS n/4` HUD uses corrected lap-first race ordering.
- Active powerslides show a compact charge bar with mini/super thresholds.
- Turbo/zip boost draws derived speed streaks with no particle state.
- Crossing the finish line displays `FINISH!`; the finishing place follows after a short delay.
- The rank sorter now compares lap before within-lap progress and preserves completed finish order.
- Sustained travel opposite the authored 8-way course heading now triggers `WRONG WAY!`; weapon spins and brief drift countersteer are ignored.

No SerialLink, NetworkWorkspace, or gameplay packet fields were changed.

## MPH display

The live race HUD now shows the local racer speed as `MPH` immediately to the left of the minimap. The value is the game's existing speed unit directly: ordinary straight-line road speed tops out at 85 MPH, powerslide cornering can carry up to 78 MPH, and zip-strip / mini-turbo boosts can reach 110 MPH. Off-road, HEX, coasting, and weapon impacts therefore change the displayed number automatically without any extra gameplay state.


## Drafting and race statistics

Drafting is active when the local racer follows closely behind a similarly
aligned racer at speed. It adds a modest +7 MPH speed-envelope bonus plus faster
throttle acceleration, with `DRAFT` and lighter speed streaks as feedback. The
post-race flow now includes a `RACE STATS` page showing all racers' peak MPH,
weapon hits, drafting seconds, and charged powerslide turbos.

## Post-finish fast-forward

Once the local race result is decided, the remaining field runs at **2x simulation
speed**: two normal physics/AI ticks are executed for each rendered frame. This
keeps steering, road recovery, lap/progress detection and relative race order on
the normal physics model while cutting the real-world wait roughly in half. Race
statistics stop accumulating when fast-forward begins, and the finished racer's
powerslide meter is suppressed immediately. No persistent RAM or LINK GAME
packet fields are added.
