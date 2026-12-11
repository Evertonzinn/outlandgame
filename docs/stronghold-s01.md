# STRONGHOLD S01 — Stone walls (0.21.0-dev.1)

Base: G01 b182c5052d6edb171fcc32228abc3ba68b60a264. New buildable stoneWall item, recipe (8 stone + 1 wood), existing G01 stone geometry, 1.25 m placement grid, 90-degree rotation, collision/raycast/line of sight, move/dismantle and save validation. Both source and offline index are updated. No dependency, shader, asset or backend change.

Existing saves remain valid; saves containing the new item/build type are not supported by 0.20 or G01. Export before testing; use the pre-S01 export to roll back.

Validation commands:
- python3 tools/build.py --check
- sha256sum -c SHA256SUMS
- node tests/stronghold.cjs
- node tests/g01-runtime.cjs

The historical tests/g01-preservation.py asserts exact source equality against 0.20; it is specific to the G01 branch and is expected to fail on intentional gameplay changes here.

Manual: craft a wall, choose position, rotate, confirm, cancel a second preview, verify walking and line of sight are blocked, make a corner, move and dismantle, save/reload. Test on Android and compare G01 visual quality. No real-browser or FPS result claimed.

Not included: foundations, floors, roof assembly, player houses, towers, guards, attacks or territorial defense. This is a development increment, not a completed STRONGHOLD release.
