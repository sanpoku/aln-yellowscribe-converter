# Space Marines ALN mapping candidates

## Public source list

- ALN list: [Space Marines : 2000 par Plopbaku](https://40k.armylistnetwork.com/liste-2109437-2000.html).
- The public page reports **2,000 points**, **51 models** and **17 units**.
- Its page summary distinguishes **1,610 Space Marines points** and **390 Deathwatch points**.
- The selected five-card subset contains four generic `Adeptus Astartes` cards and one card with the additional `Deathwatch` faction keyword.

## Pinned catalogue evidence

The catalogue checks below use `wn-mitch/40kdc-data`, release `bsdata-v1.6.2`, source commit `3020ada1eab676da822502293880cc0828835bc8`. The generic Space Marines root is revision 10602.

The ALN source labels and their selected catalogue targets are:

| ALN source label | Catalogue target | Evidence |
|---|---|---|
| `Apothicaire` | `Apothecary` | Matching unit profile and exact Wargear option links for Absolvor Bolt Pistol, Reductor pistol and Servo-armature |
| `Capitaine en Armure Phobos` | `Captain in Phobos Armour` | Matching unit profile and composite Wargear option linking Bolt Pistol, Combat knife and Instigator bolt carbine |
| `Doyen en armure Terminator` | `Ancient in Terminator Armour` | Matching M5", T6, Sv2+/4++, W5, LD6+, OC2 profile and composite Wargear option linking Master-crafted power weapon and Storm Bolter |
| `Bordée Grêle d'Acier Céleste` | `Ironhail skytalon array` | Exact ranged profile match: 36", A6, BS3+, S4, AP-1, D1, Rapid Fire 6 |
| `Bolter Tempête` | `Storm Bolter` | Exact equipment label target in the Ancient's Wargear choice |
| `Arme énergétique de maître` | `Master-crafted power weapon` | Exact equipment label target in the Ancient's Wargear choice |
| `Pistolet bolter Absolvor` | `Absolvor Bolt Pistol` | Exact equipment target in Apothecary Wargear |
| `Pistolet Reductor` | `Reductor pistol` | Exact equipment target in Apothecary Wargear |
| `Carabine bolter Instigator` | `Instigator bolt carbine` | Exact equipment target in Captain Phobos Wargear |
| `Pistolet bolter` | `Bolt Pistol` | Exact equipment target in Captain Phobos Wargear |
| `Couteau de combat` | `Combat knife` | Exact equipment target in Captain Phobos Wargear |
| `Bolters Tempête` | `Storm Bolters` | Exact Impulsor equipment target |
| `Coque blindée` | `Armoured Hull` | Exact Impulsor equipment target |
| `Dôme-bouclier` | `Shield Dome` | Exact Impulsor equipment target |

The Impulsor weapon match was compared against every relevant official candidate, not inferred from its name alone. `Ironhail skytalon array` has the same 36-inch, six-shot, 3+, Strength 4, AP-1, Damage 1, Rapid Fire 6 profile. It is not `Bellicatus missile array`: the latter has 48-inch profiles with different attack counts, strengths and special rules. The alias is therefore restricted to the skytalon option.

These mappings are scoped to the generic Space Marines root. Regression tests verify that the Apothecary, Terminator Ancient and Impulsor aliases do not leak into Deathwatch or Black Templars configuration.

## Five-card source fixture and routing

The captured subset `tests/fixtures/aln-space-marines-plopbaku-five-card-v11.html` retains five original ALN card rows:

| ALN row ID | Source unit | Points | Models | Faction route |
|---|---|---:|---:|---|
| `29265380` | Apothicaire | 45 | 1 | Space Marines |
| `29265379` | Capitaine en Armure Phobos | 75 | 1 | Space Marines |
| `29265386` | Impulsor | 70 | 1 | Space Marines |
| `29265407` | Escouade Terminator de la Deathwatch | 195 | 5 | Deathwatch |
| `29265418` | Doyen en armure Terminator | 75 | 1 | Space Marines |
| **Total** | **5 cards** | **460** | **9** | **4 Space Marines / 1 Deathwatch** |

The integration test `tests/space-marines-mixed-routing.integration.test.js` runs the real ALN HTML parser against those rows. It checks the title, all five unit names, card points, aggregate points, model count and parsed faction keywords. It then verifies that four unchaptered `Adeptus Astartes` cards route to the generic Space Marines root and the explicitly Deathwatch-tagged Terminator card routes to Deathwatch.

The catalogue packs and final resolver are injected stubs in this test. Consequently, it validates source parsing, faction routing and the configuration aliases supplied to each root; it does not claim that all catalogue selections, model composition and equipment loadouts have passed the production resolver, nor that the resulting ROSZ has been accepted by YellowScribe or Tabletop Simulator.

## Remaining scope

This is a five-card source-backed slice, **not a completed 17-unit conversion**. The remaining twelve source cards still need to be handled in distinct batches of five or fewer, with their catalogue entries, model composition, equipment and points checked against the pinned source catalogue. Full-list export readiness and YellowScribe/Tabletop Simulator acceptance remain unverified.
