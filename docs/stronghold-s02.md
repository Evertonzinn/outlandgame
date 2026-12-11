# STRONGHOLD S02 — FOUNDATIONS (0.21.0-dev.2)

Base 1c05ce193133a510bfdb5e3d1e61811e73da08eb. Four crafted 2.5 m ground-level pieces: wood foundation (6 wood), stone foundation (10 stone), wood floor (4 wood), stone floor (6 stone). Existing 1.25 m grid and manual preview retained; square modules do not rotate. Floor must be centered on a foundation. No overlap except the matching floor/foundation pair. A foundation with a floor cannot be moved or dismantled until its floor is removed. Platform height derives deterministically from terrain samples; walkable surfaces are integrated into ground(), separate from horizontal blocking. Projectile and picking boxes use platform geometry. Saves validate grid, overlap and floor support; old saves are accepted. New saves require S02. No walls on floors, upper floors, stairs or roof assembly yet.

Validation: connector-side JavaScript syntax compilation of bundled scripts and isolated placement/graph/ground checks and S01 regression harness (both test files executed with simulated Node imports). No browser, GPU, full offline build or physical movement test executed in this environment. Run:
- python3 tools/build.py --check
- sha256sum -c SHA256SUMS
- node tests/stronghold-s02.cjs
- node tests/stronghold.cjs
- node tests/g01-runtime.cjs

Manual: export S01 save, craft all four pieces, confirm unsupported floor fails, place two adjacent foundations, walk across them, add floor, verify duplicate prevention and support lock, remove floor then foundation, reload on a platform, verify S01 wall and mobile controls. Roll back to S01 with the pre-update save.
