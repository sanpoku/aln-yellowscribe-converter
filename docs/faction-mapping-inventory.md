# Faction mapping inventory

ArmyBridge needs two separate views of faction coverage:

1. The catalogue inventory describes what the pinned BattleScribe source actually contains: root entries, linked/shared entries, model compositions, selection groups, options, constraints, and weapon profiles.
2. The ALN mapping record describes whether real ALN labels and model/equipment quantities can be translated to those catalogue targets without ambiguity.

The first view can be generated with the inventory:factions npm script. It reads the pinned 40kdc-data archive, follows each faction's importRootEntries links, and writes a JSON inventory to standard output. Save or refresh the report with:

    npm run inventory:factions > docs/faction-mapping-inventory.json

The report contains all 36 standalone faction roots. Unaligned Forces is deliberately excluded because it is a library catalogue, not a standalone army root. Catalogue revision and source checksum are included so that an inventory can be tied to the exact source release.

## How to use the report

For each ALN faction, compare the catalogue entries and model/equipment structures against representative public ALN list cards. Record the required unit, model, equipment, equipment-profile, enhancement, per-unit assignment, and model-composition aliases. Where the source provides several plausible targets, preserve the ambiguity and add enough ALN profile or composition evidence to resolve it; do not choose a target based only on a partial name.

A catalogue entry with no resolvable model selection, a model with no own Unit profile, or an option with quantity constraints should be treated as a mapping task to inspect, not as evidence of automatic support. The report intentionally retains option paths and constraints so that a later mapping can be checked against the exact BattleScribe structure.

## Completion boundary

Generating this inventory does not change any faction's status in docs/faction-coverage-matrix.md. A faction remains In progress until all completion criteria in that matrix are met, including ALN unit coverage, model quantities and composition, equipment allocation, enhancements, serializer hierarchy, and regression coverage. Automated tests and YellowScribe/Tabletop Simulator acceptance remain in the final project-wide validation phase.
