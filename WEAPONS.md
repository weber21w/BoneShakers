# BoneShakers weapons

During a race, **A** uses the currently held weapon. Driving through a different
pickup replaces the held weapon; driving through the same weapon leaves the pickup
for another racer. The HUD shows `WPN: ----`, `BONE`, `MINE`, `HEX`, or `SHLD`.

Each track has four fixed pickups (one of each kind). A consumed pickup returns
after 150 simulation ticks / five seconds.

## BONE SHOT

Fires a fast straight projectile from the front of the unicycle. It lasts 42
simulation ticks, disappears on a solid barrier or racer impact, and cannot hit
its owner. A hit cuts the victim's speed and produces an 18-tick steering wobble/spin.
After any spin there is an 18-tick recovery interval during which further weapon
hits are ignored, preventing overlapping attacks from stun-locking a racer.

## SKULL MINE

Drops behind the firing racer. One mine per racer may be active; dropping a new
one replaces that racer's previous mine. Mines last 180 simulation ticks. The owner is protected for the first 12 ticks
after dropping one, giving the unicycle time to clear it; after arming, the mine
can hit its owner too. A hit causes a stronger speed cut and 26-tick spin.

## HEX

Targets the nearest racer in a broad lane ahead, up to six map cells away. For
45 ticks the victim's road-speed ceiling is 55 and any active zip-strip boost is
cancelled. HEX is not consumed when there is no valid target.

## SHIELD

Activating SHIELD gives the racer a defensive halo for 60 simulation ticks / about
two seconds. The shield expires after blocking one BONE SHOT, SKULL MINE, or HEX,
whichever comes first. Activating it also clears an existing HEX slowdown. SHIELD
and HEX share the existing status byte because the two states are mutually exclusive,
so the fourth weapon does not add racer SRAM or LINK GAME packet data.

## CPU and LINK GAME behavior

CPU racers must physically collect weapons and use the same weapon rules as the
player. They do not receive hidden inventories or stronger weapon effects. Weapon
reaction cadence scales with Grand Prix difficulty rather than giving the CPU an
instant-perfect trigger on every simulation tick.

LINK GAME does not add weapon fields to its packet. A was already part of the
synchronized input byte; pickup timers, projectiles, mines, impacts, HEX timers,
and CPU decisions are deterministic simulation state on both consoles. Closing
the race menu with A consumes that menu press so it cannot also fire a weapon.

## Feedback

`OUCH!` is shown when the local racer is struck. `HEXED!` is shown when the local
racer is hexed. `GOTCHA!` confirms a successful local attack against another racer.

The recovery window is encoded in the existing `hitTimer` high bit, so this balance
pass does not add persistent racer SRAM or LINK GAME packet fields.

## Weapons v3 visual feedback

Active shields are shown as four outlined white pips around a racer. A racer in the active spin portion of a weapon hit gets two small orbiting hit markers. Both are drawn after the racer bitmap so they remain readable over the monochrome road.

## Battle Mode

BONE SHOT, SKULL MINE, and HEX each remove one balloon when they successfully
land in Battle Mode. SHIELD absorbs the attack and prevents balloon loss. The
same HIT/TAK/BLK/PUP counters feed the Battle statistics screens.
