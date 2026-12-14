# Battle chains, revenge, and shield deflection

Battle now rewards consecutive successful weapon hits with a short chain.

- A successful hit starts a 3-second chain window.
- Another successful hit before the window expires advances `CHN x2`, `x3`,
  and so on (displayed up to x15).
- The live chain expires if no hit lands within the window.
- Best chain is retained for the Battle results/awards screen.
- Best chain is also used as a late deterministic timeout tie-break after
  balloons, KOs, and hits.

Battle does not use drafting time, so the existing 16-bit `draftTicks` field is
reused only in Battle: low byte = chain timeout, bits 8..11 = current chain,
and bits 12..15 = best chain. This costs no additional persistent SRAM and Race
mode continues to use the field as normal drafting time.

The player's Battle-only lap byte records the most recent attacker. Landing a
successful hit on that racer produces `REVENGE!`; the marker is then cleared.
Race progression never uses this byte while Battle is active.

## Shield deflection

SHIELD still consumes the first incoming attack. In Battle, a blocked BONE SHOT
is now physically reflected 180 degrees and changes ownership to the defender.
The reflected shot can therefore hit the original attacker. MINE and HEX are
absorbed normally.

Shield blocks and balloon pops share the existing per-racer pop-effect timer.
The high bit distinguishes a shield burst from a balloon burst, so the stronger
block effect adds no new effect timer or LINK GAME state.
