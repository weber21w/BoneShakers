# Drafting and race statistics

## Drafting

Drafting is a deterministic slipstream mechanic. A racer must be travelling at
least 48 MPH and follow another moving racer approximately 0.5 to 3 map cells
ahead, within half a lane, with no more than about 28 degrees of heading
difference. The midpoint between the two racers must also remain on pavement, so wakes do not pass through barriers or jump between nearby parallel track pieces. Powersliding disables drafting.

While drafting:

- the current speed envelope is increased by 7 MPH;
- throttle acceleration advances by two speed units per simulation tick instead
  of one until the envelope is reached;
- `DRAFT` appears in the HUD;
- three derived wake streaks are drawn, compared with six for a full turbo;
- the racer's drafting-time statistic increments.

No new LINK GAME fields are required. Both consoles derive the wake from the
same synchronized racer state.

## Race statistics

Each race tracks four small statistics per racer:

- **MPH** - highest speed reached during the race;
- **HIT** - successful weapon effects landed on another racer (shield blocks do
  not count);
- **DFT** - whole seconds spent in a drafting wake;
- **TRB** - charged powerslide releases that produced a mini/super turbo.

The statistics structure consumes 5 bytes per racer (20 bytes total). It is
reset with the normal race state. After `RACE RESULTS`, A/START opens the
`RACE STATS` table; another A/START advances to Grand Prix standings or exits to
the title.

## Expanded statistics

Race statistics now have two pages; see `RACE_STATISTICS.md`. Racer labels use the shared name provider described in `PLAYER_NAMES.md`.
