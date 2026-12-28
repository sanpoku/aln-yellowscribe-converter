# Deathwatch catalogue fixtures

These BattleScribe XML fixtures are derived from the pinned 40kdc dataset:

- Repository: https://github.com/wn-mitch/40kdc-data
- Release: `bsdata-v1.6.2`
- Source commit: `3020ada1eab676da822502293880cc0828835bc8`
- Source file: `bsdata/xml/Imperium - Deathwatch.cat`
- Data licence: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Required attribution: **Alpaca Software and 40kdc community contributors**

The Deathwatch root catalogue is retained intact. It imports the shared Space Marines catalogue through `importRootEntries`; common Astartes units therefore remain owned by the Deathwatch force root when the ALN roster's faction context is Deathwatch.

The shared Space Marines supplement also includes the official `Deathwatch Terminator Squad` shared-selection entry (`390e-706b-a059-378b`) and its eleven linked wargear definitions. They are copied from `wn-mitch/40kdc-data` release `bsdata-v1.6.2`, source commit `3020ada1eab676da822502293880cc0828835bc8` (CC BY 4.0), because the Deathwatch root catalogue links to this shared selection entry. The optional `Enhancements` selection-entry group is intentionally omitted from the minimal fixture.
