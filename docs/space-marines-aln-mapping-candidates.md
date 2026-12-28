# Space Marines ALN mapping candidates

## Public source list

- ALN list: [Space Marines : 2000 par Plopbaku](https://40k.armylistnetwork.com/liste-2109437-2000.html).
- The public page reports **2,000 points**, **51 models** and **17 units**.
- Its page summary distinguishes **1,610 Space Marines points** and **390 Deathwatch points**.
- The roster is useful for mixed-root validation because ordinary Astartes cards carry the `Adeptus Astartes` faction keyword, while its two `[DW] Escouade Terminator de la Deathwatch` cards additionally carry `Deathwatch`.

## First conservative alias slice

The pinned catalogue data is from `wn-mitch/40kdc-data`, release `bsdata-v1.6.2`, source commit `3020ada1eab676da822502293880cc0828835bc8`. The current Space Marines catalogue is revision 10602.

The generic `imperium adeptus astartes space marines` mapping scope now includes these source labels whose target entries or options were checked against that pinned Space Marines catalogue:

| ALN source label | Catalogue target |
|---|---|
| `Apothicaire` | `Apothecary` |
| `Capitaine en Armure Phobos` | `Captain in Phobos Armour` |
| `Pistolet bolter Absolvor` | `Absolvor Bolt Pistol` |
| `Pistolet Reductor` | `Reductor pistol` |
| `Carabine bolter Instigator` | `Instigator bolt carbine` |
| `Pistolet bolter` | `Bolt Pistol` |
| `Couteau de combat` | `Combat knife` |
| `Bolters Tempête` | `Storm Bolters` |
| `Coque blindée` | `Armoured Hull` |
| `Dôme-bouclier` | `Shield Dome` |

These aliases are intentionally scoped to the generic Space Marines catalogue. A regression test verifies that the new generic Apothecary and Reductor pistol mappings do not leak into Deathwatch or Black Templars configuration.

The captured subset `tests/fixtures/aln-space-marines-plopbaku-five-card-v11.html` retains five source card rows from this list: ALN row IDs `29265380` (Apothicaire), `29265379` (Capitaine Phobos), `29265386` (Impulsor), `29265407` and `29265408` (the two Deathwatch Terminator cards). Those five records total **580 points** and **13 models**. The integration test `tests/space-marines-mixed-routing.integration.test.js` runs the real ALN HTML parser over the fixture and checks the five names, points, model total and faction keywords. It then verifies that the three unchaptered `Adeptus Astartes` cards route to the generic Space Marines root, while the two cards explicitly carrying the `Deathwatch` faction keyword route to the Deathwatch root. The catalogue packs and final resolver are injected stubs, so this test validates source parsing and faction routing only; it does not prove catalogue-entry matching, equipment/loadout resolution or ROSZ export readiness.

## Known gaps and validation boundary

This is a first, source-backed alias slice, **not a completed 17-unit conversion**. The ALN label `Doyen en armure Terminator` has no directly confirmed matching selection entry in the pinned generic Space Marines catalogue, so it remains unmapped. The ALN `Bordée Grêle d'Acier Céleste` Impulsor weapon also remains unmapped until its correct catalogue target/profile is established. The two Deathwatch Terminator records belong to the separate Deathwatch root and are not assigned to Space Marines merely because the overall list heading says Space Marines.

The retained HTML is a five-card subset, not a complete 17-unit source-list fixture, and no end-to-end ROSZ acceptance result is claimed. The remaining cards still need batch-based mapping, composition and equipment validation before the full list can be considered export-ready. YellowScribe and Tabletop Simulator acceptance remain deferred.
