# Iron Hands ALN mapping candidates

## Source roster and measured totals

- Public list: [IronHandsV11](https://40k.armylistnetwork.com/liste-2048682-ironhandsv11.html), by Kevmeg.
- Retained parser fixture: `tests/fixtures/aln-iron-hands-kevmeg-v11.html`.
- The source page heading says 2,000 points; the visible card costs and footer measure **1,935 points / 14 ALN units / 45 models**.
- The parser fixture preserves the ALN `table.vue_liste` roster table. The ALN source page carries the site's CC BY-NC-SA 3.0 notice; its author and source URL are recorded in `tests/fixtures/ALN-SOURCES.md`.

## Pinned chapter catalogue

- Root catalogue: `Imperium - Iron Hands.cat`.
- Shared catalogue family: `Imperium - Adeptus Astartes - Space Marines`, imported through the chapter root's `importRootEntries` links.
- The automatic source registry already identifies Iron Hands as a Space Marine chapter and its French alias as `Mains de Fer`.
- The catalogue source remains pinned to `wn-mitch/40kdc-data`, release `bsdata-v1.6.2`, source commit `3020ada1eab676da822502293880cc0828835bc8`, revision 10602.

## Verified chapter routing

Two ALN records explicitly carry the `Iron Hands` faction keyword:

| ALN card | Current evidence |
|---|---|
| `[IH] Caanok Var` | Explicit Iron Hands chapter keyword |
| `[IH] Révérend de Fer Feirros` | Explicit Iron Hands chapter keyword |

The other **12** records carry the generic `Adeptus Astartes` keyword. The routing regression confirms they inherit the unique Iron Hands chapter context rather than falling back to the generic Space Marines root.

The parser regression locks the source totals at **1,935 points / 14 card records / 45 models**, including the two separate Apothecary records, two Eliminator cards and two Ballistus Dreadnought cards.

## Source card inventory

| ALN display name | Card records | Models represented |
|---|---:|---:|
| `[IH] Caanok Var` | 1 | 1 |
| `[IH] Révérend de Fer Feirros` | 1 | 1 |
| `Apothicaire` | 2 | 2 |
| `Rhino` | 1 | 1 |
| `Escouade Eliminator (3)` | 2 | 6 |
| `Escouade Hellblaster (10)` | 1 | 10 |
| `Escouade Infernus (10)` | 1 | 10 |
| `Escouade Terminator (10)` | 1 | 10 |
| `Dreadnought Brutalis` | 1 | 1 |
| `Dreadnought Ballistus` | 2 | 2 |
| `Gladiator Lancer` | 1 | 1 |
| **Total** | **14** | **45** |

These are source display names and quantities, not catalogue mapping claims.

## Current boundary

The current regression verifies ALN parsing, source totals, explicit Iron Hands chapter detection and inherited chapter routing for generic Astartes records. It does **not** yet certify the 14 catalogue unit matches, model composition, equipment selections, weapon profiles, enhancements or ROSZ serialization.

No unit, model or equipment alias is added solely from a similar display name. The next mapping pass must compare each ALN statline and weapon profile with the pinned chapter/shared catalogue, including the named Iron Hands characters and the mixed specialist model loadouts in the Eliminator, Hellblaster and Terminator cards. Conflicts or ambiguous catalogue choices must remain blocked.

Iron Hands therefore remains **In progress**. A full roster export and final YellowScribe / Tabletop Simulator acceptance are not claimed by this parser-and-routing fixture.
