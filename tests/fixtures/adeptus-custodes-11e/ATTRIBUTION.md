# Adeptus Custodes catalogue test fixture

The XML files in this directory are unmodified files from [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data), pinned to commit `3020ada1eab676da822502293880cc0828835bc8` (release `bsdata-v1.6.2`). The game-system file identifies the source as Warhammer 40,000 11th Edition, revision `10602`.

The source data is licensed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). Copyright © 2026 Alpaca Software and 40kdc community contributors. This test fixture is included only to exercise ArmyBridge's parser and resolver against a real Adeptus Custodes catalogue. It is not bundled into the application or used by the production service. No endorsement by the source project is implied.

Source files:
- `Imperium - Adeptus Custodes.cat`
- `Warhammer 40,000.gst`

The Custodes root catalogue declares links to three additional libraries (Library - Titans, Imperium - Agents of the Imperium Library, and Imperium - Imperial Knights - Library). Those dependencies are intentionally not included in this minimal fixture until a test demonstrates that a covered roster entry requires them.
