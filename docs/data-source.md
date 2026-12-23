# Catalogue data source and format choice

## Pinned source

ArmyBridge's experimental universal catalogue loader uses the 11th-edition BattleScribe XML export from [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data), pinned to a specific release revision and SHA-256 digest in `catalogue-source.js`.

The pinned archive contains the 37 registered faction/chapter roots, their linked library catalogues, and the Warhammer 40,000 game-system file. The registry was checked against the source repository tree: every registered root filename exists, with no missing or unregistered root files.

## Why ArmyBridge uses XML

The source project publishes two exports from the same dataset:

- BattleScribe XML: `.cat` and `.gst` files.
- NewRecruit JSON: equivalent catalogue data in JSON form.

The Blood Angels root was checked in both formats: the catalogue ID, revision, and shared Space Marines catalogue target ID match. ArmyBridge uses XML because its output is a BattleScribe-compatible `.rosz` roster and the existing parser/serializer operates on the XML catalogue schema.

The XML and JSON exports are not separate faction datasets. They are two serializations of the same catalogue identities and numerical data.

## Data and licensing

The source repository describes its public dataset as numerical facts and community-authored structured mechanics, not Games Workshop rules prose, lore, or artwork. ArmyBridge uses catalogue identities, model characteristics, weapon profiles, options, constraints, and points needed to resolve and serialize army lists. Source attribution and the applicable CC BY 4.0 notice are retained in the repository.

## BattleScribe compatibility considerations

The source project documents three differences between BattleScribe and NewRecruit:

1. BattleScribe initializes model types at minimum counts, while NewRecruit initializes default model counts. ArmyBridge must therefore preserve the model counts extracted from ALN rather than relying on catalogue defaults.
2. BattleScribe does not validate leader-to-bodyguard attachment eligibility. ArmyBridge preserves roster selections but does not claim to replace a dedicated legality validator for attachment eligibility.
3. BattleScribe applies ordinal repeated-unit pricing differently from NewRecruit. ArmyBridge preserves the ALN roster's point values and configured cost type rather than recalculating repeated-unit costs from catalogue defaults.

These differences are conversion constraints, not reasons to substitute a different catalogue identity system.
