# Deathwatch ALN mapping candidates

## Source roster and measured totals

- Public list: [Phobos Deathwatch blood raven](https://40k.armylistnetwork.com/liste-2088927-phobos_deathwatch_blood_raven.html), by Elshaddais.
- Retained parser fixture: `tests/fixtures/aln-deathwatch-elshaddais-v11.html`, including the original page heading so roster-level faction inference is exercised against source markup.
- The ALN source heading advertises **2,000 points**. The sum of the visible section subtotals is **1,995 points**, while the sum of base card costs is **1,960 points**. The parser uses the section subtotals and emits warnings for both differences; it does not silently treat the title total or base-cost sum as authoritative.
- The nine visible rows expand into **18 unit records / 66 models** after applying the `[3X]` and `[2X]` markers.
- The ALN source page and author are recorded in `tests/fixtures/ALN-SOURCES.md`.

## Pinned Deathwatch catalogue

- Root catalogue: `Imperium - Adeptus Astartes - Deathwatch.cat`, id `f89b-84e0-6e3b-f1e2`, revision 10602.
- Shared catalogue: `Imperium - Adeptus Astartes - Space Marines`, id `e0af-67df-9d63-8fb7`, imported through the Deathwatch root.
- Catalogue data is pinned to `wn-mitch/40kdc-data`, release `bsdata-v1.6.2`, source commit `3020ada1eab676da822502293880cc0828835bc8`.
- The Deathwatch root, reduced shared dependency subset, licence and attribution are retained under `tests/fixtures/deathwatch-11e/`.

## Faction inference

The ALN faction selector is **Non spécifiée**, and ordinary Phobos / Reiver / Incursor / Scout cards contain only the generic `Adeptus Astartes` keyword. The source page heading begins with `Deathwatch :`, so the title-based faction inference selects the Deathwatch root when no explicit chapter conflicts are present.

The rule is conservative: title context may fill a missing roster faction, but it does not override contradictory unit keywords. The separate White Scars regression still refuses a list where Kor'Sarro Khan is tagged White Scars while Suboden Khan is explicitly tagged Iron Hands.

## Catalogue resolution status

The current mapping resolves **18 of 18 records to catalogue entries**, with **6 of 18 records fully ready**. Twelve records remain blocked.

| ALN card | Catalogue target | Status | Evidence / remaining issue |
|---|---|---|---|
| `Capitaine en Armure Phobos` | `Captain in Phobos Armour` | Ready* | Unit and wargear resolve. The ALN enhancement is retained as a note because it has no unique catalogue selection match; it is not silently selected as a catalogue option. |
| `Lieutenant en Armure Phobos` x3 | `Lieutenant in Phobos Armour` | Blocked x3 | The unit resolves, but the listed `Pistolet bolter` does not match an unambiguous selectable catalogue option for this model. |
| `Archiviste en Armure Phobos` x3 | `Librarian in Phobos Armour` | Blocked x3 | The unit resolves, but the ALN `Châtiment` row does not resolve to a valid selectable catalogue equipment profile in this entry. |
| `Lieutenant avec arme combinée` | `Lieutenant with Combi-weapon` | Ready | Unit and listed equipment resolve against the pinned catalogue. |
| `Escouade Reiver` | `Reiver Squad` | Ready | Ten models resolve. The nine generic-model copies plus the Sergeant's copy of Grav-chutes and Grapnel launcher are normalized into the catalogue's unit-level selections only when the quantities cover all ten models. |
| `[DW] Kill Team Spectrus` x3 | `Spectrus Kill Team` | Blocked x3 | The top-level unit entry resolves, and the parser now preserves the two explicitly named ALN groups as seven Infiltrators and three sniper Infiltrators. The reduced catalogue selection tree does not provide a unique model mapping for those two source rows, so no catalogue composition is guessed. |
| `Escouade Incursor` x2 | `Incursor Squad` | Ready x2 | Both repeated five-model records resolve independently, including the Incursor wargear and the represented Haywire Mine ability. |
| `Escouade Scout` | `Scout Squad` | Ready | Five models and the listed Scout loadout resolve. |
| `Exo-harnais tactique Invictor` x3 | `Invictor Tactical Warsuit` | Blocked x3 | The unit and most equipment resolve, but `Mitrailleuses Grêle d'Acier` remains unmatched. The ALN weapon row is 36", A3, BS3+, S4, AP0, D1; a close name match is not accepted as proof of the catalogue's selected option/profile. |

*The Captain is marked ready because its unit equipment and model constraints pass. Its unresolved enhancement is explicitly surfaced as a note and is not serialized as a guessed catalogue selection.

## ROSZ export boundary

The full 18-record roster is **not exportable** while these twelve records remain blocked. The production all-or-nothing gate rejects the complete list. A deliberately selected six-record diagnostic subset serializes successfully for regression testing; it is not the submitted full army.

No manual YellowScribe or Tabletop Simulator acceptance is claimed for this roster. That remains a separate validation step after the source composition and unresolved equipment entries have been corrected or unambiguously mapped.

## Automated validation

The latest complete branch workflow passed at commit `de6b2da2d80df2d55f77da3e956f5fac82c3041c`: **491 tests passed, 0 failed, 0 skipped** ([GitHub Actions #52607680286](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52607680286)). The Deathwatch integration tests lock the 1,995-point section total, 1,960-point base-cost sum, 18 expanded records, 66 models, 18/18 catalogue matches, six ready records, twelve blockers, full-roster ROSZ rejection and successful serialization of the six-record diagnostic subset. The parser now preserves the two named Spectrus Infiltrator groups as counts of seven and three, and the test asserts those source-declared group quantities rather than treating each parenthetical label as one model.

Deathwatch therefore remains **In progress**.
