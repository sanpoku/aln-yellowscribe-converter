# Thousand Sons ALN mapping candidates

## Source roster and measured totals

- Public list: [Thousand Sons : V11](https://40k.armylistnetwork.com/liste-2114964-v11.html), by Starbonnier.
- Retained parser fixture: `tests/fixtures/aln-thousand-sons-starbonnier-v11.html`.
- The page title says **2,000 points**, while the listed card costs and footer measure **1,995 points / 49 models / 13 ALN units**. Tests use the measured 1,995-point total, not the title.
- The parser retains the attached Sorcerer in Terminator Armour as its own leader card, so the structural input is **14 card records / 49 models**.
- Five `[2X]` markers are expanded into separate cards: Tzaangors, Chaos Spawn, Tzaangor Enlightened with Fatecaster Greatbows, Mutalith Vortex Beasts and Sekhetar Robots.
- The original page and author are recorded in `tests/fixtures/ALN-SOURCES.md`. The ALN page carries the site's CC BY-NC-SA 3.0 notice.

## Pinned catalogue

The tests use the Thousand Sons root from [`wn-mitch/40kdc-data`](https://github.com/wn-mitch/40kdc-data), source commit `3020ada1eab676da822502293880cc0828835bc8`, pinned at revision **10602**:

- Root: `Chaos - Thousand Sons.cat`, ID `1069-10ff-3ba9-873b`.
- Linked dependencies: Thousand Sons Library, Chaos Knights Library, Library - Titans, Library - Astartes Heresy Legends and Unaligned Forces.
- Matching game system: `Warhammer 40,000.gst`, ID `sys-352e-adc2-7639-d610`.

Catalogue file provenance and the source project's CC BY 4.0 attribution are recorded in `tests/fixtures/thousand-sons-11e/ATTRIBUTION.md`.

## Resolution outcome

All **14/14** card records route to the pinned Thousand Sons root. **13/14** resolve fully with no issues. The only blocked record is the ten-model Scarab Occult Terminators card.

| ALN card | Catalogue target | Outcome |
|---|---|---|
| Ahriman | Ahriman | Ready; Transmogrifying Blast, Inferno bolt pistol and Black Staff of Ahriman |
| Magnus le Rouge | Magnus the Red | Ready; Gaze of Magnus, Tzeentch's Firestorm and Blade of Magnus with both Strike/Sweep profiles |
| Terminators du Scarabée Occulte (10) | Scarab Occult Terminators | Blocked; see the two independent profile/allocation findings below |
| Sorcier en Armure Terminator (attached leader) | Sorcerer in Terminator Armour | Ready; Inferno combi-bolter, Gaze of Hate and Force weapon |
| Tzaangors (first `[2X]` copy) | Tzaangors | Ready; Twistbray and nine Tzaangors, all with Tzaangor blades |
| Tzaangors (second `[2X]` copy) | Tzaangors | Ready; same verified ten-model composition |
| Rejetons du Chaos (first `[2X]` copy) | Chaos Spawn | Ready; two Chaos Spawn with Hideous mutations |
| Rejetons du Chaos (second `[2X]` copy) | Chaos Spawn | Ready; same verified two-model composition |
| Tzaangors Éclairés avec Grands arcs scelle-destin (first copy) | Tzaangor Enlightened with Fatecaster Greatbows | Ready; one Aviarch and two Enlightened with Fatecaster greatbows and close combat weapons |
| Tzaangors Éclairés avec Grands arcs scelle-destin (second copy) | Tzaangor Enlightened with Fatecaster Greatbows | Ready; same verified three-model composition |
| Mutalithe à Vortex (first `[2X]` copy) | Mutalith Vortex Beast | Ready; Mutalith claws, Betentacled maw and Warp vortex with all three ranged modes |
| Mutalithe à Vortex (second `[2X]` copy) | Mutalith Vortex Beast | Ready; same verified loadout |
| Robots Sekhetar (first `[2X]` copy) | Sekhetar Robots | Ready; two models with Pyreflux meltaguns, Heavy warpflamers, Hellfyre missile racks and close combat weapons |
| Robots Sekhetar (second `[2X]` copy) | Sekhetar Robots | Ready; same verified two-model loadout |

## Alias and profile evidence

All six Thousand Sons equipment aliases are scoped to the normalized root key `chaos thousand sons`, so they cannot affect other Chaos factions.

- `Lame de Magnus` maps to `Blade of Magnus`; both ALN profiles (frappe and balayage) are checked against the catalogue's Strike and Sweep profiles.
- `Vortex Warp` maps to `Warp vortex`; décharge, faisceau and torrent are all retained and checked against the three catalogue modes.
- `Lame de Tzaangor` maps to `Tzaangor blades`. The catalogue presents three same-named choices, but only one is the standalone parent option. The other two composite options also select a Brayhorn or a Herd banner, neither of which appears in the ALN loadout. The test verifies the standalone choice rather than selecting one of the composites.
- `Fléau Maléfique`, `Combi-bolter Inferno` and `Khopesh prosperien` are linked to their catalogue names. The global Combi-bolter and Khopesh quantities are assigned to the nine standard Scarab Occult Terminators; the Sorcerer's separate equipment block remains attached to its named model.

## Remaining Scarab Occult Terminator blockers

1. **Fléau Maléfique profile contradiction.** The ALN source lists the Sorcerer's Fléau Maléfique at 18-inch range, 3 attacks, BS 3+, Strength 4, AP -3 and Damage 1. The pinned `Malefic Curse` catalogue profile has a 24-inch range while the other listed characteristics match. This is a genuine profile mismatch; the alias remains blocked.
2. **Two independent mutually-exclusive equipment groups with no bearer-level source mapping.** The ALN card has one named Sorcerer record, whose separate `.figs` loadout is retained, plus nine ordinary Scarab Occult Terminators. Its unit-level equipment inventory for those nine ordinary models is exactly: two Hellfyre missile racks, seven Inferno combi-bolters, two Soulreaper cannons and nine Prosperine khopeshes. The pinned catalogue puts the `None` / Hellfyre missile-rack choice in Wargear 3 and the Inferno combi-bolter / Soulreaper choice (with an additional Heavy warpflamer option) in Wargear 4; both groups require exactly one parent choice per model. The source gives the counts for each group separately, but has no `.figs` entry naming the individual bearers among the nine standard models. It therefore does not identify whether either Hellfyre bearer is also a Soulreaper bearer. That overlap changes which weapons are lost when a particular model is removed, so a deterministic pairing would manufacture gameplay-relevant information. ArmyBridge deliberately keeps the whole card blocked rather than selecting an arbitrary overlap.

These blockers are intentionally preserved in the integration test. The test checks the source range against the catalogue range, the exact 14-card / 49-model structure, the named Sorcerer's separate equipment, the exact four aggregate equipment counts for the nine standard Terminators, the two catalogue max-one groups and their options, all 13 ready records, and the catalogue constraints on the blocked Terminator entry.

## ROSZ export boundary

The complete 14-card roster is **not exportable** while the Scarab Occult Terminators record remains blocked. The production gate, `buildResolvedRosterArchiveFromResolution`, rejects the full resolution rather than silently dropping that card.

A diagnostic archive containing the **13 fully resolved selections** now serializes and reopens as a `.rosz` with one embedded `.ros` document. The integration test checks the Warhammer 40,000 game-system ID, the Thousand Sons root catalogue ID and revision, all 13 top-level selections (including repeated cards), retention of the Mutalith Warp vortex and Sekhetar Pyreflux meltagun selections, and exclusion of Scarab Occult Terminators. This diagnostic subset is not the complete submitted army.

## Automated validation

The ROSZ regression and Scarab equipment-allocation assertions are in `tests/thousand-sons-catalogue.integration.test.js`. The test deliberately preserves the one blocked card and rejects the complete 14-card roster. The latest full branch workflow before this assertion update passed **499/499 tests, 0 failures and 0 skipped** on code commit `893fc49ddbf6529e5749738584aa9aa4638d6384`: [GitHub Actions run #52780773578](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52780773578). A new full run is triggered by the latest test commit and will be recorded after it completes.

## Remaining scope

This source-backed list is one roster, not proof that every Thousand Sons unit, detachment, enhancement or equipment variant has been covered. **Thousand Sons remains In progress** in the faction matrix. Manual YellowScribe and Tabletop Simulator acceptance remains deferred until the faction-wide mapping phase is complete.
