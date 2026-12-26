# Chaos Space Marines V11 ALN mapping candidates

## Source and catalogue provenance

The source-backed fixture is the public Wulfrik_pastis roster [Chaos Space Marines : V11 2000pts](https://40k.armylistnetwork.com/liste-2094437-v11_2000pts.html). The archived ALN table is `tests/fixtures/aln-chaos-space-marines-v11-2000pt.html`; its URL, author and capture note are recorded in `tests/fixtures/ALN-SOURCES.md`.

The pinned Chaos Space Marines 11th-edition catalogue root and library are under `tests/fixtures/chaos-space-marines-11e/`. The shared Warhammer 40,000 game-system fixture is reused from `tests/fixtures/chaos-daemons-11e/`. These files come from [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data), revision `3020ada1eab676da822502293880cc0828835bc8`; the fixture directory carries the CC BY 4.0 attribution.

## Roster parsing and routing

The ALN page title says 2,000 points, while the actual unit costs total **1,990 points**. The parsed roster contains **13 card records / 45 models**. All 13 cards route to the pinned Chaos Space Marines root and match a catalogue unit entry.

The parser keeps the source's two Legionaries selections separate (ten models and five models), and preserves the five named models in the Maelstrom unit. One aggregate profile labelled `Maitres du Maelstrom (SMC)` appears alongside the five model rows; the parser now treats that row as a summary only when the five named model equipment sections account for the complete five-model roster. A regression test protects that exact composition.

## Ready selections

The current tested resolver outcome is **10/13 cards ready**:

| ALN card | Resolved catalogue entry | Result |
|---|---|---|
| Huron Blackheart | Huron Blackheart | Ready |
| Kravek Morne | Kravek Morne | Ready |
| Légionnaires (10) | Legionaries | Ready |
| Légionnaires (5) | Legionaries | Ready; four standard Legionaries receive the four aggregate sets of Bolter, Bolt pistol and Close combat weapon; the Champion's own loadout stays separate |
| Rhino du Chaos | Chaos Rhino | Ready |
| Escouade Terminator du Chaos | Chaos Terminator Squad | Ready |
| Havocs | Havocs | Ready; Champion and two pairs of specialist weapon bearers are preserved |
| Obliterators | Obliterators | Ready; Canons métallodermiques maps to Fleshmetal guns with all three profile modes checked, alongside Crushing fists |
| Mutilators | Mutilators | Ready; Armes métallodermiques maps to Fleshmetal weapons with all three melee profile modes checked |
| Pillards Red Corsairs | Red Corsairs Raiders | Ready; one Raider Champion and four ordinary Raiders remain separate, with their own Boltgun, Bolt pistol and Reaver's blade allocation |

## Intentional blockers

Three cards remain blocked because their ALN weapon profiles do not fully match the pinned catalogue choices:

| ALN card | Exact blocker | Reason for retaining the block |
|---|---|---|
| Maitres du Maelstrom | Katar Garrix's Pistolet bolter | ALN gives S4, AP−1; the catalogue Bolt pistol is S5, AP−1. The five model identities and every other listed loadout item are resolved, but this one sidearm mismatch prevents a ready report. |
| Seigneur de la Discorde sur Métarôdeur | Pistolet bolter | The ALN weapon profile is 12", A1, BS2+, S4, AP0, D1. The catalogue Bolt Pistol profile is BS3+, S5, AP−1, D1. A translated name alone cannot override those differences. |
| Profanateur | Pinces cisailleuses | The ALN card includes both Frappe (A5, S16, AP−3, D6+1) and Balayage (A10, S6, AP−2, D1). The pinned Defiler claws option exposes only the matching Frappe profile, not the second Balayage mode. The rest of the Defiler's mapped weapons resolve. |

The resolver deliberately leaves these three cards blocked. No alias is used to suppress a profile contradiction or invent a missing weapon mode.

## ROSZ export boundary

The full 13-card Wulfrik_pastis roster is **not exportable** while three cards remain blocked by source/catalogue weapon-profile conflicts: Maitres du Maelstrom, the Lord Discordant and the Defiler.

A diagnostic subset containing the **10 verified selections** serializes successfully into a ROSZ archive. The integration test reopens the archive, verifies its embedded ROS document and game-system metadata, checks the Chaos Space Marines root catalogue ID/revision, and compares exported selections with the ten ready resolver reports. This partial archive is a regression artefact, not a substitute for the complete submitted army.

## Regression coverage and status

The dedicated tests are in `tests/chaos-space-marines-v11-catalogue.integration.test.js`. They cover the 13-card / 45-model parser totals, the five named Maelstrom models, both Legionaries squad sizes, and the complete 10-ready / 3-blocked resolver result, including the three exact weapon blockers above.

The full branch workflow passed on test commit `bbcbf11224d91b0b6086fb86cbbb501b1a8d710c`: **322 tests passed, 0 failed** ([GitHub Actions #51873334640](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51873334640)).

Chaos Space Marines remains **In progress**. This V11 roster is a second source-backed sample alongside the earlier Fandolita mixed-faction roster; it does not establish exhaustive coverage of every CSM unit, equipment option or detachment. YellowScribe and Tabletop Simulator acceptance remains deferred until the wider faction-mapping work is complete.
