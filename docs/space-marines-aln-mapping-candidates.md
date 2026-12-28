# Space Marines ALN mapping candidates

## Public source list

- ALN list: [Space Marines : 2000 par Plopbaku](https://40k.armylistnetwork.com/liste-2109437-2000.html).
- The public page reports **2,000 points**, **51 models** and **17 unit-card rows**.
- Its page summary distinguishes **1,610 Space Marines points** and **390 Deathwatch points**.
- The four captured source batches contain all **17 distinct card rows**, totaling **2,000 points / 51 models**. No source card rows remain outside the fixtures.

## Pinned catalogue evidence

Catalogue evidence is checked against `wn-mitch/40kdc-data`, release `bsdata-v1.6.2`, source commit `3020ada1eab676da822502293880cc0828835bc8`. The generic Space Marines root is revision 10602.

### Batch 1: characters, Impulsor and Deathwatch routing

| ALN row ID | Source label | Points | Models | Catalogue target or route |
|---|---|---:|---:|---|
| `29265380` | Apothicaire | 45 | 1 | `Apothecary`; fully resolved and ready |
| `29265379` | Capitaine en Armure Phobos | 75 | 1 | `Captain in Phobos Armour`; fully resolved and ready |
| `29265386` | Impulsor | 70 | 1 | `Impulsor`; matched but blocked by mutually exclusive Wargear 1 choices |
| `29265407` | Escouade Terminator de la Deathwatch | 195 | 5 | Routed to Deathwatch and matched; model composition blocked by ALN/catalogue profile mismatch |
| `29265418` | Doyen en armure Terminator | 75 | 1 | `Ancient in Terminator Armour`; fully resolved and ready |
| **Total** | **5 cards** | **460** | **9** | **5 matched / 3 ready / 2 blocked** |

The initial alias slice covers the following exact source-to-catalogue labels:

| ALN equipment label | Catalogue target |
|---|---|
| `Pistolet bolter Absolvor` | `Absolvor Bolt Pistol` |
| `Pistolet Reductor` | `Reductor pistol` |
| `Carabine bolter Instigator` | `Instigator bolt carbine` |
| `Pistolet bolter` | `Bolt Pistol` |
| `Couteau de combat` | `Combat knife` |
| `Bolter Tempête` | `Storm Bolter` |
| `Arme énergétique de maître` | `Master-crafted power weapon` |
| `Bolters Tempête` | `Storm Bolters` |
| `Coque blindée` | `Armoured Hull` |
| `Dôme-bouclier` | `Shield Dome` |
| `Bordée Grêle d'Acier Céleste` | `Ironhail skytalon array` |

The Doyen mapping was checked against the `Ancient in Terminator Armour` entry, including M5, T6, Sv2+/4++, W5, LD6+, OC2 and its Storm Bolter plus Master-crafted power weapon loadout.

The Impulsor weapon was compared against the other official candidate profiles. `Ironhail skytalon array` matches the ALN row exactly: 36", A6, BS3+, S4, AP-1, D1, Rapid Fire 6. It is not `Bellicatus missile array`, whose range and weapon profile differ.

The first-batch production integration test runs the real ALN HTML parser, both pinned faction catalogue packs and the production multi-faction resolver. It confirms four generic `Adeptus Astartes` cards route to Space Marines and the explicitly Deathwatch-tagged card routes to the separate Deathwatch root. All five unit entries match their catalogue roots. The Apothecary, Captain in Phobos Armour and Ancient in Terminator Armour are fully resolved and ready to export.

The first-batch Impulsor remains blocked because the ALN loadout selects both `Ironhail skytalon array` and `Shield Dome`, which the official catalogue places in the same `Wargear 1` group with a maximum of one selection. The Deathwatch Terminator card is routed and matched, but its source profile reports 4 wounds per model while both selectable catalogue model profiles report 3 wounds; the resolver consequently leaves all five model records and their equipment unresolved rather than guessing a composition. The test asserts the three ready cards and preserves both blocked cards as explicit failures of readiness.

### Batch 2: three Eliminator cards and two Eradicator cards

| ALN row ID | Source label | Points | Models | Production resolver result |
|---|---|---:|---:|---|
| `29265371` | Escouade Eliminator (3) | 85 | 3 | Resolved |
| `29265372` | Escouade Eliminator (3) | 85 | 3 | Resolved |
| `29265373` | Escouade Eliminator (3) | 85 | 3 | Resolved |
| `29265382` | Escouade Eradicator avec fusils fuseurs (3) | 100 | 3 | Unit and models recognized; Multi-fuseur blocked |
| `29265384` | Escouade Eradicator avec fusils fuseurs (3) | 100 | 3 | Unit and models recognized; Multi-fuseur blocked |
| **Total** | **5 cards** | **455** | **15** | **3 exportable / 2 blocked** |

The pinned root contains `Eliminator Squad`, with `Eliminator Sergeant` and `Eliminator` model entries. The scoped mappings are:

- `Escouade Eliminator` to `Eliminator Squad`
- `Sergent Eliminator` to `Eliminator Sergeant`
- `Arquebuse laser` to `Las Fusil`
- `Poings de Céramite` to `Ceramite Fists`

The model-specific ALN detail is accounted for before the squad-level equipment totals are distributed. This avoids counting the Sergeant's equipment twice. The real resolver confirms each of the three Eliminator cards as ready, with one Sergeant and two Eliminators. The two ordinary Eliminators are resolved with their selected Bolt Sniper Rifle and Las Fusil variants, in addition to the base Bolt Pistol and Ceramite Fists.

The pinned root also contains `Eradicator Squad with melta rifles`, `Eradicator Sergeant` and `Eradicator`. The unit and model aliases are recognized, and the base Melta rifle, Bolt pistol and Ceramite Fists are resolved. However, the ALN `Multi-fuseur` profile is **not compatible** with the pinned catalogue `Multi-melta` profile:

| Mode | ALN profile | Catalogue profile | BS | Strength | Result |
|---|---|---|---:|---:|---|
| Standard | `Multi-fuseur` | `➤ Multi-melta` | 4+ vs 3+ | 9 vs 10 | **Mismatch** |
| Hunter | `Multi-fuseur - Chasseur: Monstre/Véhicule` | `➤ Multi-melta - Hunter` | 2+ vs 2+ | 12 vs 12 | **Match** |

Both modes otherwise agree on range 18", 2 attacks, AP -3, damage D3+2 and Melta 3. The Hunter mode also carries the corresponding Hunter: Monster / Hunter: Vehicle keywords in the pinned catalogue. The standard mode still differs in Ballistic Skill and Strength, so the complete multi-melta selection cannot be accepted just because one of its two profiles matches.

The `Multi-fuseur` name alias is only a candidate label mapping. The resolver's profile compatibility check correctly rejects the complete selection because every ALN weapon profile must be accounted for, not merely one mode. The two Eradicator cards therefore remain not ready; no profile override or silent conversion is applied. This points to a source-list and pinned-catalogue revision mismatch, but the exact historical rules revision of the ALN list has not been independently established.

The production test `tests/space-marines-batch-2-catalogue.integration.test.js` exercises the real parser, the pinned Space Marines catalogue subset, the production resolver and ROSZ builder. It verifies all five unit names and compositions, confirms the three Eliminators are ready, confirms the two Eradicators are blocked by `Multi-fuseur`, and checks that full-batch export is rejected. It then builds a separate partial ROSZ containing only the three verified Eliminator selections. The partial archive contains **3 cards / 9 models**; ALN point values are not written into the ROSZ. The two unresolved Eradicators are not silently included or dropped from a claimed full export.

### Batch 3: Terminators, Company Heroes, Reivers and two Land Speeders

| ALN row ID | Source label | Points | Models | Production resolver result |
|---|---|---:|---:|---|
| `29265415` | Escouade Terminator (10) | 400 | 10 | Unit and models recognized; Cyclone launcher remains unresolved |
| `29265387` | Héros de Compagnie (4) | 125 | 4 | All four catalogue model roles recognized; combat-knife count remains ambiguous |
| `29265375` | Escouade Reiver (5) | 85 | 5 | Fully resolved and ready |
| `29265436` | Land Speeder | 105 | 1 | Model recognized; `Impact blindé` remains unresolved |
| `29265435` | Land Speeder | 105 | 1 | Separate duplicate card; same equipment blocker |
| **Total** | **5 cards** | **820** | **21** | **1 exportable / 4 blocked** |

The production resolver uses the pinned Space Marines catalogue subset in `tests/fixtures/space-marines-batch-3-11e/`. The third-batch integration test runs the real ALN HTML parser, catalogue parser, faction alias configuration and production resolver. It confirms the source footer's 820-point / 21-model subset and preserves both Land Speeder cards as separate roster records.

The scoped configuration separates the Terminator Sergeant from the nine ordinary Terminators, and resolves five Chainfist Terminators plus four Power Fist Terminators. The remaining `Lance-missiles Cyclone` row does not yet resolve against the composite catalogue selection, so the Terminator card is not ready. No weapon-profile override is applied.

The four Company Heroes roles are now recognized: Company Champion, Ancient, Company Veteran with heavy bolter and Company veteran with bolt rifle. The remaining `Couteau de combat` aggregate is ambiguous against the pinned model loadouts. The card stays blocked rather than assuming a knife allocation or silently changing the selected loadout.

The Reiver configuration moves the aggregate `Carabine Bolter (4)` line away from the single Sergeant model row to the four ordinary Reivers, and treats the one-per-unit Grapnel launcher and Grav-chutes as selection-count options. The production resolver now verifies all five Reivers and their listed equipment without warnings; this is the one fully exportable card in batch 3.

The two Land Speeder rows have distinct ALN IDs and each remains a distinct one-model selection. Both match the directly linked `Land Speeder` entry in the generic Space Marines root, but each retains an unmatched `Impact blindé` equipment row. This is a genuine profile discrepancy, not merely a French/English naming difference: ALN records melee A4, 3+, S6, AP0, D1, while the pinned catalogue's `Armoured Impact` profile is A3, WS4+, S6, AP0, D1. The resolver therefore keeps the equipment unmatched rather than applying a name-only alias. The ALN price is 105 points while the pinned catalogue selection is 115 points. The historical point difference is recorded for audit and is not used as a blanket resolver rejection, because other legacy ALN fixtures also contain point revisions. Neither Land Speeder is exported as ready.

Across all four captured batches, **17 of the 17 source card rows** are represented: **2,000 points / 51 models**. No source card rows remain uninspected. No full-list export or manual YellowScribe/Tabletop Simulator acceptance is claimed.

### Batch 4: second Impulsor and second Deathwatch Terminator Squad

| ALN row ID | Source label | Points | Models | Production resolver result |
|---|---|---:|---:|---|
| `29265385` | Impulsor | 70 | 1 | Matched to the generic Space Marines root; blocked by a Wargear 1 selection-constraint conflict |
| `29265408` | [DW] Escouade Terminator de la Deathwatch (5) | 195 | 5 | Routed and matched to Deathwatch Terminator Squad; model composition remains unresolved |
| **Total** | **2 cards** | **265** | **6** | **2 unit-entry matches / 0 export-ready** |

The ALN rows are distinct from the earlier Impulsor (`29265386`) and Deathwatch Terminator Squad (`29265407`). Both cards are retained as independent entries; the source parser does not deduplicate them by display name.

The batch-four integration test runs the real ALN parser and the production multi-faction catalogue resolver against two pinned fixture packs. The generic Impulsor is routed by its `Adeptus Astartes` unit keyword to the Space Marines catalogue. The Deathwatch Terminator Squad carries the explicit `Deathwatch` chapter keyword and is routed to the separate Deathwatch root. Both unit entries now match their catalogue roots, but neither loadout is ready. The Impulsor ALN loadout explicitly selects both `Ironhail skytalon array` (from `Bordée Grêle d'Acier Céleste`) and `Shield Dome` (from `Dôme-bouclier`). The official catalogue puts both in `Wargear 1`, whose maximum is one selection. These two choices are mutually exclusive in the pinned catalogue, so the resolver correctly blocks the card rather than serializing an illegal two-choice loadout.

For the Deathwatch Terminators, the ALN unit profile reports 4 wounds per model, whereas the two selectable model profiles in the pinned catalogue (`Deathwatch Terminator Sergeant` and `Deathwatch Terminator`) each report 3 wounds. The resolver therefore cannot safely select the five-model composition; all five source models remain unresolved, and the equipment rows cannot yet be assigned to specific catalogue models. This is a genuine ALN/catalogue profile discrepancy, not a missing name alias. The shared Deathwatch supplement now includes the official `Deathwatch Terminator Squad` selection entry and its eleven linked wargear entries from `wn-mitch/40kdc-data` release `bsdata-v1.6.2`, commit `3020ada1eab676da822502293880cc0828835bc8`. The Space Marines fixture includes the Impulsor model and its eight linked wargear entries from the same official release.

The fourth-batch test checks real routing and root-entry matching while asserting that the remaining equipment and model-profile blockers prevent export. Across all four batches, **17 of 17 source card rows** are represented: **2,000 points / 51 models**. The complete roster is still not approved for a full ROSZ export until all card-level loadouts are ready and the downstream YellowScribe/Tabletop Simulator acceptance checks are completed.

## Routing and scope controls

All generic Space Marines mappings are scoped to the generic Space Marines root. Regression tests verify that the generic Apothecary, Terminator Ancient, Impulsor, Eliminator, Eradicator and batch-three mappings do not bleed into Deathwatch or Black Templars configuration. The batch-four integration test exercises the real multi-faction resolver with the actual Space Marines and Deathwatch catalogue fixture packs; it verifies that the second Impulsor is routed by its Astartes keyword while the second Deathwatch Terminator card is routed by its explicit Deathwatch keyword.

## Remaining scope and acceptance boundary

The four source fixtures preserve **all 17 of the 17 source card rows**, totaling **2,000 points / 51 models**. Batch 1 now has production-resolver coverage with three ready cards and two explicit blockers. Batch 2 has a verified partial ROSZ for its three ready Eliminator cards. Batch 3 has one ready Reiver card; its Terminator, Company Heroes and two Land Speeder cards retain explicit blockers. Batch 4 verifies both unit-entry matches and separate faction routing, but its Impulsor Wargear 1 constraint conflict and Deathwatch 4-versus-3-wound model-profile discrepancy keep both cards blocked.

No manual YellowScribe or Tabletop Simulator acceptance run has been completed. The full 2,000-point list is therefore **not export-ready**; full-list loadout resolution, complete ROSZ construction and downstream acceptance remain outstanding.
