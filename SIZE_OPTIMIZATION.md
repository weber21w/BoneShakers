# Flash size optimization pass

This pass targets the ATmega644/packed Uzebox flash limit without removing gameplay features.

- Rotated opponent racer views retain all seven non-rear headings and all four distance sizes, but use one neutral generated animation phase instead of two. The original rear/local animation is unchanged.
- Battle arena collision maps are packed to one bit per 16x16 cell (32 bytes per arena).
- Race AI heading maps are packed to two 4-bit cells per byte.
- Zip-strip overlay maps are packed to two 4-bit cells per byte; lookup remains O(1) in the road renderer.
- 16x16 terrain pattern maps are packed to two 4-bit pattern IDs per byte.

The packed forms decode to the same original map/texture values. The large data groups recover about 9 KB of flash before small code-size differences.

## AI road-discipline pass

The road-recovery change is intentionally code-only and retains all compact
sizeguard asset formats (packed textures, AI maps, zip overlays, Battle walls,
and single-phase rotated opponent art).  It does not restore any of the large
unpacked tables removed by the flash-sizeguard pass.
