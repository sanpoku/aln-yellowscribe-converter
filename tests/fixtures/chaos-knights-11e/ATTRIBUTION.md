# Chaos Knights catalogue test fixture

The two XML files in this directory are an unmodified snapshot from [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data), commit `3020ada1eab676da822502293880cc0828835bc8`. The related Chaos Daemons root/library and Warhammer 40,000 game-system fixture are reused from `tests/fixtures/chaos-daemons-11e/` so the mixed-roster test can resolve each faction against the same pinned revision.

The data is licensed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). Copyright © 2026 Alpaca Software and 40kdc community contributors. This test fixture is included to exercise ArmyBridge's Chaos Knights catalogue parser and mixed-faction resolver. It is not bundled into the application or used by the production service. No endorsement by the source project is implied.

Source files:
- `Chaos - Chaos Knights.cat`
- `Chaos - Chaos Knights Library.cat`
