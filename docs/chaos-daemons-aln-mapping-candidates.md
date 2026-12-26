# Chaos Daemons ALN mapping candidates

## Source and catalogue provenance

The regression fixture is based on the public 2,000-point ALN roster [Chaos Daemons : 2000](https://40k.armylistnetwork.com/liste-2100042-2000.html), published by Partie15. The archived table is `tests/fixtures/aln-chaos-daemons-2000pt.html`; its URL, author and ALN site-wide CC BY-NC-SA 3.0 notice are recorded in `tests/fixtures/ALN-SOURCES.md`.

The pinned catalogue pack is from [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data), source commit `3020ada1eab676da822502293880cc0828835bc8`: `Chaos - Chaos Daemons.cat`, `Chaos - Chaos Daemons Library.cat` and `Warhammer 40,000.gst`. The catalogue snapshot's CC BY 4.0 attribution is in `tests/fixtures/chaos-daemons-11e/ATTRIBUTION.md`.

## Roster parsing

The ALN page contains **21 card records / 76 models / 2,000 points**, including six separately represented attached leaders. Repeated unit cards remain separate records: two Nurglings, two Plaguebearer squads, three Bloodletter squads, three Beasts of Nurgle units and two Skull Cannons. The parser also preserves each Plaguebearer squad's one Pouacre plus nine ordinary Plaguebearers, and the Flesh Hounds unit's one named Gore Hound plus four standard Flesh Hounds.

The test suite verifies all 21 records, the 76-model total, the six leader labels, the repeated selections, the faction keyword `Legiones Daemonica`, and the two named-model equipment blocks.

## Initial French-to-catalogue mappings

The faction-scoped defaults in `faction-aliases.js` currently map:

| ALN unit | Catalogue unit |
|---|---|
| Buveur de Sang | Bloodthirster |
| Portepestes | Plaguebearers |
| Porte-Vérole | Poxbringer |
| Comique Tripier | Sloppity Bilepiper |
| Sanguinaires | Bloodletters |
| Maître du Sang | Bloodmaster |
| Bêtes de Nurgle | Beasts of Nurgle |
| Molosses de Khorne | Flesh Hounds |
| Canon à Crânes | Skull Cannon |
| Equarrisseurs | Bloodcrushers |
| Maître des Crânes | Skullmaster |

Model aliases distinguish Plagueridden from ordinary Plaguebearers, and Bloodreaper from ordinary Bloodletters. The Flesh Hounds composition explicitly separates one Gore Hound from four Flesh Hounds. Equipment mappings include Hellfire breath, Great axe of Khorne, Diseased claws and teeth, Plaguesword, Foul balesword, Marotter, Hellblade, Blade of blood, Putrid appendages, Burning roar, Gore-drenched fangs, Collar of Khorne, Skull cannon, Biting maw, Attendants' hellblades and Juggernaut's bladed horn. The Great axe profile alias retains both Strike and Sweep; the Skull Cannon profile label is mapped separately from the unit's catalogue entry.

Two mappings confirmed during catalogue inspection are important safeguards: Porte-Vérole's Pestelame infecte is the catalogue's **Foul balesword**, while Comique Tripier's Marotte morbide is **Marotter**. They are not mapped by approximate French word similarity.

## Resolver outcome and intentional blockers

The source-backed resolver test confirms that all 21 card records find a unique top-level catalogue entry. **15/21 are fully ready**:

- Bloodthirster, both Nurglings cards, Poxbringer and Sloppity Bilepiper.
- All three Bloodmaster leader cards and all three Beasts of Nurgle cards.
- The five-model Flesh Hounds unit, both separate Skull Cannon cards, and the Skullmaster.

Six cards remain blocked: both Plaguebearer squads, all three Bloodletter squads and the Bloodcrushers squad. The ALN statline records Leadership **6+** for these models, while the corresponding pinned 11th-edition catalogue Unit profiles specify **7+**. This is a direct characteristic contradiction, not a translation ambiguity. The regression test asserts the 6+ versus 7+ mismatch and confirms that the resolver refuses the models; a name alias must not override contradictory profile evidence.

The Bloodthirster report also retains a non-blocking unmatched enhancement note. It does not prevent that card from resolving, but the enhancement is not claimed as an imported catalogue selection.

## ROSZ export boundary

The full 21-card Daemons roster is **not exportable** while six records remain blocked by the Leadership 6+ versus catalogue Leadership 7+ contradiction. The production all-or-nothing gate rejects the complete list rather than omitting the incompatible Plaguebearers, Bloodletters or Bloodcrushers silently.

A diagnostic subset containing the **15 verified selections** serializes successfully into a ROSZ archive. The integration test reopens the archive, verifies its embedded ROS document and game-system metadata, checks the Chaos Daemons root catalogue ID/revision, and compares exported top-level selections with the 15 ready resolver reports. This partial archive is a regression artefact, not a substitute for the complete submitted army.

## Validation status

The new integration is covered by `tests/chaos-daemons-catalogue.integration.test.js`. The full branch workflow passed on test commit `fb8a7f1e9670e59ccef4e5b64431ef3a76294fe3`: **320 tests passed, 0 failed** ([GitHub Actions #51872502422](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51872502422)).

Chaos Daemons remains **In progress**. This source list provides an initial, regression-covered sample, not exhaustive coverage of every unit and equipment option in the faction. Final YellowScribe and Tabletop Simulator acceptance remains deferred until all faction mappings are technically complete.
