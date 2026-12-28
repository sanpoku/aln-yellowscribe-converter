# Blood Angels ALN mapping candidates

## Source roster

- Current public roster: [Blood Angels V11 by Peio](https://40k.armylistnetwork.com/liste-2093124-v11.html)
- Source author: Peio
- The source page was listed as modified on **19 December 2026** in the fixture registry.
- Roster total: **1,995 points / 49 models / 14 parsed card records**.
- The older Danaé17 roster remains available as a compatibility fixture; Peio's roster is the preferred current validation sample.
- The captured HTML snapshots and their source attribution are recorded in `tests/fixtures/ALN-SOURCES.md`.

## Pinned catalogue inputs

- Chapter root: `tests/fixtures/blood-angels-11e/Imperium - Blood Angels.cat`
  - Parsed root name: `Imperium - Adeptus Astartes - Blood Angels`
  - Catalogue ID: `4ef9-15ce-e3e6-36de`
- Shared entries: `tests/fixtures/blood-angels-11e/Imperium - Space Marines shared subset.cat`
- Game system: `tests/fixtures/blood-angels-11e/Warhammer 40,000.gst`
- Community source: `wn-mitch/40kdc-data`, release `bsdata-v1.6.2`, commit `3020ada1eab676da822502293880cc0828835bc8`, CC BY 4.0.
- The shared Space Marines catalogue is a reduced working subset. It contains the generic roster roots, Blood Angels shared character/model entries referenced by the chapter catalogue, and their recursively linked model and wargear dependencies. It is not presented as the full upstream catalogue.
- Catalogue provenance is documented in `tests/fixtures/blood-angels-11e/ATTRIBUTION.md`.

## Resolver outcome

**8 of 14 card records are ready.** Every card resolves to the correct Blood Angels chapter or shared Space Marines root; six remain deliberately blocked by source/profile or per-model allocation conflicts.

Ready card records:

| ALN entry | Count | Resolved catalogue entry |
|---|---:|---|
| [BA] Maître Archiviste Mephiston | 1 | Chief Librarian Mephiston |
| [BA] Prêtre Sanguinien | 1 | Sanguinary Priest |
| [BA] Garde Sanguinienne | 2 | Sanguinary Guard |
| Escouade Scout | 2 | Scout Squad |
| [BA] Predator Baal | 2 | Baal Predator |

The eight ready records preserve the roster's parsed models and equipment. The remaining six are:

### 1. Escouade d'assaut Intercessor

The Sergeant's ALN model-equipment row contains both `Epée tronçonneuse` and `Gantelet énergétique`. The pinned catalogue puts `Chainsword` and `Power Fist` in the same `Wargear 1` group, whose parent maximum is one selection. The converter therefore refuses to emit both as if the catalogue allowed them simultaneously. The squad-level Heavy Bolt Pistol and Chainsword totals for the four standard Assault Intercessors are separately assigned to the correct model type.

### 2. Capitaine à réacteur dorsal

The ALN loadout requests a Plasma Pistol, Relic Shield and Thunder Hammer together. The pinned `Captain with Jump Pack` catalogue offers distinct composite choices in one max-one `Wargear 1` group, including `Plasma Pistol, Power fist`, `Plasma Pistol, Relic Weapon`, and `Relic Shield, Thunder hammer`. There is no single legal catalogue choice covering the three ALN items, so the resolver leaves the equipment ambiguous rather than combining mutually exclusive bundles. Its unmatched enhancement note is separate from this wargear conflict.

### 3. [BA] Commandeur Dante

The weapon profiles materially disagree:

| Characteristic | ALN: Pistolet de Perdition | Pinned catalogue: Perdition Pistol |
|---|---:|---:|
| Range | 6" | 9" |
| Attacks | 1 | 1 |
| Hit | 2+ | 2+ |
| Strength | 9 | 10 |
| AP | -4 | -3 |
| Damage | D6 | D3+2 |

The named Axe Mortalis selection resolves, but the pistol does not pass profile validation. An alias cannot make these statlines equivalent.

### 4. [BA] Marines de la Compagnie de la Mort à réacteurs dorsaux

The ten-model unit has aggregate counts for two separate mandatory slots:

| Catalogue slot | ALN equipment totals |
|---|---|
| Wargear 1 | 2 Chainswords, 4 Power weapons, 2 Eviscerators, 2 Power fists |
| Wargear 2 | 2 Heavy Bolt Pistols, 2 Hand Flamers, 2 Inferno Pistols, 4 Plasma Pistols |

Each slot accounts for all ten models, but the ALN source supplies no model-specific equipment block linking a melee choice to a pistol choice. There are multiple possible per-model pairings. The resolver does not invent a pairing between the two independent slots, so this record remains blocked pending model-level source data or an explicit, reviewed allocation rule.

### 5. [BA] Lemartes

The source Crozius profile has **5 attacks**, WS 2+, S6, AP-2 and D2. The pinned `The Blood Crozius` catalogue profile has **6 attacks**, WS 2+, S6, AP-2 and D2. The differing attack characteristic prevents the source weapon from being silently accepted.

### 6. Escouade de Vétérans d'Avant-garde à réacteurs dorsaux

The Sergeant's Relic Blade and the four Veterans' Heavy Bolt Pistol / Master-crafted Power Weapon selections resolve. The Sergeant's Plasma Pistol does not: the source Standard profile is 12", A1, BS3+, S7, AP-2, D1, while the pinned catalogue `Plasma pistol` option in this model's Wargear 1 slot is 12", A1, BS3+, S8, AP-3, D2. It therefore remains unmatched.

### 7. Separate Tibz44 source: named Vanguard Sergeant

The public [Tibz44 "Les Dés Rangés" Blood Angels list](https://40k.armylistnetwork.com/liste-2103826-les_des_ranges.html) contains a separate five-model Vanguard Veteran card. Its `.figs` block explicitly identifies one `Sergent Vétéran d'Avant-garde` carrying a Heavy Bolt Pistol and Relic Blade; the remaining four models are ordinary Vanguard Veterans. Their aggregate equipment totals are three Heavy Bolt Pistols, one Plasma Pistol and four Master-crafted Power Weapons.

The faction-scoped assignment routes the Plasma Pistol to the ordinary Vanguard Veteran model group, while the named Sergeant retains only the two items explicitly recorded in its `.figs` block. The test confirms the exact model split and equipment allocation. It does **not** make the card export-ready: ALN provides both the Standard plasma-pistol profile (S7 / AP-2 / D1) and the Overcharged profile (S8 / AP-3 / D2), but the pinned catalogue option exposes only the Overcharged profile (S8 / AP-3 / D2). The Standard profile therefore remains unmatched, and the all-or-nothing ROSZ gate rejects this card rather than discarding a weapon mode.

This is a parser and allocation regression from a second Blood Angels source, not a new ready card in the Peio roster.

## ROSZ export boundary

The full 14-card Peio roster is **not exportable** while six records remain blocked by incompatible weapon profiles or ambiguous model-level allocation. The all-or-nothing gate rejects the complete list rather than silently dropping Dante, Lemartes, the jump-pack Captain, Assault Intercessors, Death Company or Vanguard Veterans.

A diagnostic subset containing the **eight verified selections** serializes successfully into a ROSZ archive. The integration test reopens the ZIP, verifies the embedded `.ros` document and shared game-system metadata, checks the Blood Angels root catalogue ID/revision, and compares exported top-level selections with the eight ready resolver reports. This partial archive is a regression artefact, not a substitute for the complete submitted army.

Temporary console diagnostics were removed from the Peio integration test; the named source-profile and allocation assertions remain in place.

## Validation boundary

- `tests/blood-angels-peio-catalogue.integration.test.js` validates the Peio source totals, 14-card count, chapter routing, all eight ready records and the six intentional block conditions; it also exercises the Tibz44 named-Sergeant / four-Veteran split and keeps the mismatched Standard plasma-pistol profile blocked.
- Latest full branch workflow: **482 tests passed, 0 failed, 0 skipped** ([GitHub Actions #52398576682](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52398576682), tested code commit `382eccdd994cc13d2f05a84d032564a1ac44b0bc`). The added Tibz44 regression validates named model allocation while preserving the Plasma pistol profile blocker.
- The six blocked records prevent a complete 14-card ROSZ archive from being emitted by the all-or-nothing conversion pipeline. No partial archive is presented as a complete army.
- YellowScribe import and model generation in Tabletop Simulator have not been manually tested. The faction remains **In progress** until all card records can be safely serialized and the five-unit manual acceptance batches have been completed.
