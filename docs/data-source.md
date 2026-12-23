# Catalogue data source and format choice

## Pinned source

ArmyBridge's experimental universal catalogue loader uses the 11th-edition BattleScribe XML export from [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data), pinned to release [`bsdata-v1.6.2`](https://github.com/wn-mitch/40kdc-data/releases/tag/bsdata-v1.6.2), source commit `3020ada1eab676da822502293880cc0828835bc8`, and archive SHA-256 `2660e3017264075c06aeb41cf7e1ba3e85b74dff8d96df0712df2502f2542e07`.

The pinned archive contains the 37 registered faction/chapter roots, their linked library catalogues, and the Warhammer 40,000 game-system file. The release tag resolves to the same source commit recorded in `catalogue-source.js`, and GitHub's release metadata reports the same SHA-256 digest that ArmyBridge checks at download time. The registry was checked against the source repository tree: every registered root filename exists, with no missing or unregistered root files.

## Why ArmyBridge uses XML

The source project publishes two exports from the same dataset:

- BattleScribe XML: `.cat` and `.gst` files.
- NewRecruit JSON: equivalent catalogue data in JSON form.

The Blood Angels root was checked in both formats: the catalogue ID, revision, and shared Space Marines catalogue target ID match. ArmyBridge uses XML because its output is a BattleScribe-compatible `.rosz` roster and the existing parser/serializer operates on the XML catalogue schema.

The XML and JSON exports are not separate faction datasets. They are two serializations of the same catalogue identities and numerical data.

## Data and licensing

The source repository describes its public dataset as numerical facts and community-authored structured mechanics, not Games Workshop rules prose, lore, or artwork. ArmyBridge uses catalogue identities, model characteristics, weapon profiles, options, constraints, and points needed to resolve and serialize army lists. Source attribution and the applicable CC BY 4.0 notice are retained in the repository.

## Game-system force and points definitions

The pinned `Warhammer 40,000.gst` file identifies **Warhammer 40,000 11th Edition** with game-system ID `sys-352e-adc2-7639-d610` and revision `10602`. It defines one force entry, `Army Roster` (`bb9d-299a-ed60-2d8a`), and three cost types: `pts` (default army points), `Detachment Points`, and `Enhancements`. The universal serializer selects the only available force entry when `forceEntryName` is omitted and uses `pts` by default; it does not invent a `Matched Play` force entry.

## BattleScribe compatibility considerations

The source project documents three differences between BattleScribe and NewRecruit:

1. BattleScribe initializes model types at minimum counts, while NewRecruit initializes default model counts. ArmyBridge must therefore preserve the model counts extracted from ALN rather than relying on catalogue defaults.
2. BattleScribe does not validate leader-to-bodyguard attachment eligibility. ArmyBridge preserves roster selections but does not claim to replace a dedicated legality validator for attachment eligibility.
3. BattleScribe applies ordinal repeated-unit pricing differently from NewRecruit. ArmyBridge preserves the ALN roster's point values and configured cost type rather than recalculating repeated-unit costs from catalogue defaults.

These differences are conversion constraints, not reasons to substitute a different catalogue identity system.

## Detachment enhancements

The BattleScribe catalogue exports do not expose every 11th-edition detachment enhancement as a selectable catalogue entry. The 40kdc repository maintains additional structured enhancement data under `data/core/*/enhancements.json`, separate from the BattleScribe catalogue XML.

ArmyBridge first attempts a real catalogue-option match. If the enhancement has no selectable entry in the pinned BattleScribe catalogue, it preserves the original ALN text as a clearly labelled `Abilities` profile on the unit in the ROSZ roster. This keeps the model import usable without inventing a catalogue ID. The note is informational: it does not apply the enhancement's game effect or validate its detachment restrictions.

