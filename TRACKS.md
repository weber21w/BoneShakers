# BoneShakers tracks

BoneShakers treats **mirror as a per-track variant**, not as a separate track.
On TRACK SELECT, use UP/DOWN to choose a track and LEFT/RIGHT to toggle
MIRROR ON/OFF.

## Authored tracks

- **BONE YARD** - original BoneShakers course.
- **GRAVE CIRCUIT** - generated cardinal-grid course with internal barriers.
- **DEADMAN CURVE** - generated course built around true 45-degree diagonal
  straights and cardinal/diagonal transitions.
- **CRYPT RUN** - diagonal-heavy technical course wrapped around a central crypt
  block, with frequent 45-degree transitions.
- **TOMBSTONE GP** - fastest layout, built around long cardinal straights and
  several hard right-angle complexes.
- **BONE CANYON** - compact technical layout mixing a long canyon wall,
  diagonals, hairpins, and a lower high-speed straight.
- **SKULL VALLEY** - wide, fast outer-loop course with long straights and broad
  diagonal sweeps intended to create sustained drafting opportunities.
- **GRIM SWITCHBACK** - tighter technical course with short straights, repeated
  direction changes, diagonals, and several powerslide-heavy complexes.

All tracks support normal and horizontally mirrored play. LINK GAME sends both
the track id and mirror flag during the existing seed/setup handshake; gameplay
packets are unchanged.

## Diagonal road geometry

Road cells 9..18 add two diagonal straights plus the eight 45-degree transition
orientations. Tiles 19..22 are automatically placed diagonal side-fill wedges.
They are required because a constant-width 45-degree road crosses the two
cardinal neighbor cells between diagonal center-line steps; without those wedges
the road appears to have triangular bites cut from both sides. The generated
assets include 16x16 perspective textures and 16x16 pavement masks for all of
these shaped road pieces. Cars receive road grip only on painted pavement.

The AI map now supports eight driving headings. The original cardinal heading
codes are retained; diagonal headings are generated automatically. Horizontal
MIRROR mode reflects both the road tile and AI heading.

The track-select preview and in-race minimap use compact diagonal glyphs rather
than turning every road cell into a solid 2x2 square.
The in-race minimap remains a transparent overlay: its course trace is black, while
racers are drawn afterward as white dots so they remain visible on the path.

## Zip strips

Each authored course now has three deterministic **zip strips**. They are stored
as a separate 16x16 overlay map rather than consuming road tile IDs. Driving
over one gives a short automatic acceleration burst and raises that racer's
road-speed envelope from 85 to 110 for 24 simulation ticks (about 0.8 seconds).
The boost applies identically to human and CPU racers.

The overlay encodes vertical, horizontal, `\` diagonal and `/` diagonal strip
orientations. MIRROR mode reflects the strip position and swaps the two diagonal
orientations automatically. Because the strips and their timers are simulated
deterministically, LINK GAME requires no new per-frame packet fields.

The perspective renderer paints alternating black/white two-texel crossbars over
the underlying 16x16 road texture. The zipper is a narrow centered lane rather
than a road-wide pad: cardinal strips are three texels wide and diagonal strips
use the matching three-texel 45-degree mask. The boost-active area is exactly the
visible strip, so racers have to aim for it instead of receiving a boost merely
for being anywhere on that road cell.


## Weapon pickups

Every course has four fixed weapon pickups: one **BONE SHOT**, one **SKULL
MINE**, one **HEX**, and one **SHIELD**. Pickups are emitted as compact x/z/type triples rather
than a 16x16 overlay map, and MIRROR mode reflects their X positions at runtime.
A collected pickup respawns after 150 simulation ticks (five seconds).

The locations and weapon kinds are deterministic. LINK GAME therefore needs no
new pickup-state or random-number traffic; both consoles derive collection,
respawn, projectiles, mines, hits, and HEX timers from the same simulation and
already-synchronized input bytes.

- **BONE SHOT**: A fires a fast projectile straight ahead. A hit cuts speed and
  causes a short steering wobble/spin.
- **SKULL MINE**: A drops a persistent hazard behind the unicycle. The first
  opposing racer to touch it takes a stronger spin and speed loss.
- **HEX**: A curses the nearest racer in a broad lane ahead, temporarily capping
  that racer's road speed at 55 and cancelling any active zip boost. The HEX is
  not consumed if there is no valid target.

CPU racers collect and use the same weapons under the same rules. The race HUD
shows the local inventory as `WPN: BONE`, `WPN: MINE`, `WPN: HEX`, or `WPN: ----`.

## Drafting / slipstream

A racer travelling at least 48 MPH can draft another moving racer when it is
roughly 0.5 to 3 map cells ahead, within half a lane laterally, and travelling
in nearly the same direction. The midpoint between the racers must still lie on pavement, preventing drafting through barriers or between neighboring track sections. While the wake condition remains true, the
follower gains a 7 MPH speed-envelope bonus and accelerates faster under
throttle. Powersliding breaks the wake. Drafting is computed from existing
racer position, heading, and speed state, so LINK GAME adds no packet fields.

The HUD displays `DRAFT` and a lighter set of speed streaks while the local
racer is in a wake. Drafting time is accumulated for the post-race statistics
screen.

## Editing tracks / going beyond eight

Edit `tools/generate_tracks.py` and add or replace a `TrackDef` in `TRACKS`. All
eight currently reserved LINK GAME track IDs are now occupied. Replacing or
editing one of those tracks needs no protocol change; adding a ninth distinct
track would require widening/reworking the track-id handshake. A track
definition consists of:

- `title` - text shown by the selector.
- `corners` - 16x16 map-cell coordinates describing a closed center-line in
  racing order. Each segment may be horizontal, vertical, or an exact
  45-degree diagonal.
- `blocks` - optional solid map cells that prevent shortcuts.
- `zips` - optional map-cell coordinates for boost strips. The generator requires
  each strip to sit on a cardinal or exact 45-degree straight and derives its
  orientation automatically.
- `weapons` - exactly four `(x, z, type)` center-line pickup definitions for
  BONE SHOT, SKULL MINE, HEX, and SHIELD.

Run:

    make tracks

from `default/`, or:

    python3 tools/generate_tracks.py

from the BoneShakers project directory.

The generator writes `TrackData.inc` and automatically derives:

1. cardinal, diagonal and 45-degree transition road tiles;
2. eight-direction AI heading fields;
3. the 0..61 lap-progress field used for laps/ranking;
4. all 23 16x16 ground/road/wall/diagonal-side textures plus physical pavement masks;
5. compact minimap/track-preview glyphs;
6. deterministic zip-strip overlay maps and strip orientations;
7. fixed weapon-pickup x/z/type tables.

The start-line artwork is still the original vertical tile 7, so a generated
track's first path cell must be on a north/south straight. This is only an asset
constraint.

The link handshake reserves three bits for the authored track id (up to eight
tracks; all eight IDs are now authored) and one bit for MIRROR. No per-frame link bandwidth is consumed by
track selection.

## Racer view rotation

Other racers now select one of eight relative heading views in 45-degree steps.
The original animated rear artwork remains in use when a racer is heading the
same way as the camera. Generated rear-three-quarter, side, front-three-quarter,
and front views (plus mirrors) are stored in `RacerViews.inc`; the front skull
has visible face sockets so an oncoming racer no longer looks like its back.
The generated masks also include a black unicycle/frame silhouette, and the
animated legs terminate at pedal height rather than extending to the ground.
No extra network state is required because racer angles already come from the
deterministic simulation.

Run `make racer-views` after editing `tools/generate_racer_views.py`, or `make
assets` to regenerate both track assets and racer views.

## Pre-race presentation

Every race now passes through a short pre-race presentation showing
`TRACK NAME - 3 LAPS` and a rotating, tilted perspective overview of the
selected course inside a square frame. MIRROR variants show the mirrored course.
The overview fades to black, then the normal race view fades in before READY /
SET / GO. In LINK GAME the gameplay-ready barrier begins after this presentation,
so the preview does not add per-frame race traffic.

## CPU road discipline

CPU racers now use the authored center-line as a recovery target when they leave
the physical pavement or ride one of the diagonal side-fill wedges.  The normal
AI heading field remains the fast tangent guide while the racer is centered; the
3x3 center-line search only runs when recovery is actually needed.  Recovery
also cancels CPU powerslide charge and can lift throttle while the racer is
pointed away from the road, preventing the old behavior where a CPU could keep
accelerating through the grass.

Off-road grip is deliberately less competitive for every racer: maximum
off-road speed is 32 MPH (previously 45), with stronger speed scrub while
throttling or coasting on grass.  This keeps CPU and human physics fair while
removing off-road corner cutting as a useful racing line.
