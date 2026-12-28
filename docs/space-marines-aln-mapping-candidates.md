# Space Marines ALN mapping candidates

## Public source list

- ALN list: [Space Marines : 2000 par Plopbaku](https://40k.armylistnetwork.com/liste-2109437-2000.html).
- The public page reports **2,000 points**, **51 models** and **17 unit-card rows**.
- Its page summary distinguishes **1,610 Space Marines points** and **390 Deathwatch points**.
- The two captured source batches contain ten distinct card rows, totaling **915 points / 24 models**. Seven card rows remain outside the fixtures.

## Pinned catalogue evidence

Catalogue evidence is checked against `wn-mitch/40kdc-data`, release `bsdata-v1.6.2`, source commit `3020ada1eab676da822502293880cc0828835bc8`. The generic Space Marines root is revision 10602.

### Batch 1: characters, Impulsor and Deathwatch routing

| ALN row ID | Source label | Points | Models | Catalogue target or route |
|---|---|---:|---:|---|
| `29265380` | Apothicaire | 45 | 1 | `Apothecary` |
| `29265379` | Capitaine en Armure Phobos | 75 | 1 | `Captain in Phobos Armour` |
| `29265386` | Impulsor | 70 | 1 | `Impulsor` |
| `29265407` | Escouade Terminator de la Deathwatch | 195 | 5 | Routed to the separate Deathwatch root |
| `29265418` | Doyen en armure Terminator | 75 | 1 | `Ancient in Terminator Armour` |
| **Total** | **5 cards** | **460** | **9** | **4 Space Marines / 1 Deathwatch** |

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

The first-batch integration test runs the real ALN HTML parser and confirms that four unchaptered `Adeptus Astartes` cards stay under the generic Space Marines root, while the explicitly Deathwatch-tagged card routes to Deathwatch. Catalogue packs and the final resolver are stubs in this first-batch test, so its result validates parsing and faction routing, not production loadout resolution.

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

| Profile field | ALN `Multi-fuseur` | Pinned catalogue `Multi-melta` |
|---|---:|---:|
| Range | 18" | 18" |
| Attacks | 2 | 2 |
| Ballistic Skill | 4+ | 3+ |
| Strength | 9 | 10 |
| AP | -3 | -3 |
| Damage | D3+2 | D3+2 |
| Keyword | Melta 3 | Melta 3 |

The `Multi-fuseur` name alias is only a candidate label mapping. The resolver's profile compatibility check correctly rejects the match. The two Eradicator cards therefore remain not ready; no profile override or silent conversion is applied. This points to a source-list and pinned-catalogue revision mismatch, but the exact historical rules revision of the ALN list has not been independently established.

The production test `tests/space-marines-batch-2-catalogue.integration.test.js` exercises the real parser, the pinned Space Marines catalogue subset, the production resolver and ROSZ builder. It verifies all five unit names and compositions, confirms the three Eliminators are ready, confirms the two Eradicators are blocked by `Multi-fuseur`, and checks that full-batch export is rejected. It then builds a separate partial ROSZ containing only the three verified Eliminator selections. The partial archive contains **3 cards / 9 models / 255 points**. The two unresolved Eradicators are not silently included or dropped from a claimed full export.

## Routing and scope controls

All new Space Marines mappings are scoped to the generic Space Marines root. Regression tests verify that the generic Apothecary, Terminator Ancient, Impulsor, Eliminator and Eradicator mappings do not bleed into Deathwatch or Black Templars configuration. A separate mixed-roster routing test protects the boundary between the generic Space Marines title and Deathwatch-tagged units.

## Remaining scope and acceptance boundary

The two fixtures preserve **10 of the 17 source card rows**. Seven rows remain to be inspected and handled in later batches. The second batch has a verified partial ROSZ, not a complete five-card export. The first batch has source parsing and faction-routing coverage, but still needs production-resolver and ROSZ validation.

No manual YellowScribe or Tabletop Simulator acceptance run has been completed. The full 2,000-point list is therefore **not export-ready**; full-list mapping, model composition, equipment resolution and manual downstream acceptance remain outstanding.
