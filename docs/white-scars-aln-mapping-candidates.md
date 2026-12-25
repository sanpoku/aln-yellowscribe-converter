# White Scars ALN mapping candidates

## Source roster and measured totals

- Public list: [Space Marines : White scar V11](https://40k.armylistnetwork.com/liste-2030070-white_scar_v11.html), by Strangerguys.
- Retained parser fixture: `tests/fixtures/aln-white-scars-strangerguys-v11.html`.
- The source contains **17 visible ALN card rows**. Two rows carry a `[2X]` duplicate marker: Jump Pack Assault Intercessors and Land Speeders.
- ArmyBridge expands those markers before counting the list. The parsed result is **2,030 points / 19 unit records / 64 models**. The unexpanded visible row-cost sum is 1,840 points; that is not the final army total after the two duplicated cards are included.
- The ALN source page and author are recorded in `tests/fixtures/ALN-SOURCES.md`.

## Pinned chapter catalogue

- Root catalogue: `Imperium - Adeptus Astartes - White Scars.cat`, id `67c1-fc13-f9a1-cbbf`, revision 10602.
- The root imports `Imperium - Adeptus Astartes - Space Marines` through `importRootEntries`, using shared catalogue id `e0af-67df-9d63-8fb7`.
- Catalogue data is pinned to `wn-mitch/40kdc-data`, release `bsdata-v1.6.2`, source commit `3020ada1eab676da822502293880cc0828835bc8`.
- The chapter root and its licence/attribution record are retained under `tests/fixtures/white-scars-11e/`.

## Chapter-routing integrity finding

The ALN list title is White Scars and `[WS] Kor'Sarro Khan` carries the explicit `White Scars` faction keyword. However, the same source list contains `[WS] Suboden Khan` with the explicit faction keywords `Adeptus Astartes, Iron Hands`.

This is a material chapter contradiction, not a harmless spelling variation. The other 17 expanded records use only the generic `Adeptus Astartes` keyword. The routing test deliberately verifies that the chapter resolver **throws an ambiguity error** instead of assigning the generic cards to White Scars by list title or majority, and instead of silently overriding Suboden Khan's Iron Hands tag.

| ALN evidence | Detected chapter |
|---|---|
| `[WS] Kor'Sarro Khan` | White Scars |
| `[WS] Suboden Khan` | Iron Hands |
| Remaining generic Astartes records | No explicit chapter |

The correct next step is to verify the source ALN data and correct Suboden Khan's faction keyword at source, or otherwise explicitly resolve the intended mixed-chapter composition. ArmyBridge does not rewrite this source keyword and does not proceed to unit catalogue resolution while the chapter conflict remains.

## Catalogue mapping status

No White Scars unit/equipment mapping is certified from this roster because faction routing fails before a chapter root can be selected. Although the pinned root catalogue is available and the common Space Marines import is intact, neither fact permits the converter to bypass contradictory source faction keywords.

## ROSZ export boundary

This ALN list is **blocked before catalogue resolution**. No White Scars force is generated, no generic unit is assigned to a guessed chapter, and no partial ROSZ is presented as a completed army.

The regression currently covers source totals, duplicate-card expansion, model totals, explicit chapter-keyword detection and fail-closed routing. It does not claim that any unit from this source list has passed catalogue equipment mapping or manual YellowScribe/Tabletop Simulator acceptance.

## Automated validation

The complete branch workflow passed at commit `1802d0e203150dee252880829651c34a13f7f1f0`: **304 tests passed, 0 failed**. The White Scars routing test locks the expanded totals at **2,030 points / 19 unit records / 64 models** and verifies that the White Scars versus Iron Hands keyword conflict blocks automatic chapter selection.

White Scars therefore remains **In progress**, with source-data correction required before unit and equipment mapping can safely begin.
