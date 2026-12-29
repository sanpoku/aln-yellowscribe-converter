# Iron Hands ALN mapping candidates

## Source roster and measured totals

- Public list: [IronHandsV11](https://40k.armylistnetwork.com/liste-2048682-ironhandsv11.html), by Kevmeg.
- Retained parser fixture: `tests/fixtures/aln-iron-hands-kevmeg-v11.html`.
- The source page heading says 2,000 points; the visible card costs and footer measure **1,935 points / 14 ALN card records / 45 models**. ArmyBridge uses the card/footer total, not the page heading.
- The parser fixture preserves the ALN `table.vue_liste` roster table. The ALN source page carries the site's CC BY-NC-SA 3.0 notice; its author and source URL are recorded in `tests/fixtures/ALN-SOURCES.md`.

## Pinned chapter catalogue

- Root catalogue: `Imperium - Iron Hands.cat`, id `f27e-18c0-b73e-748e`.
- Shared catalogue: `Imperium - Adeptus Astartes - Space Marines`, id `e0af-67df-9d63-8fb7`, imported through the chapter root.
- The catalogue source remains pinned to `wn-mitch/40kdc-data`, release `bsdata-v1.6.2`, source commit `3020ada1eab676da822502293880cc0828835bc8`, revision 10602.
- The source licence and attribution are recorded in `tests/fixtures/iron-hands-11e/ATTRIBUTION.md`. The shared Space Marines fixture is a reduced dependency closure for this ALN roster, not a replacement for the complete production catalogue.

## Verified chapter routing

Two ALN records explicitly carry the `Iron Hands` faction keyword:

| ALN card | Current evidence |
|---|---|
| `[IH] Caanok Var` | Explicit Iron Hands chapter keyword |
| `[IH] Révérend de Fer Feirros` | Explicit Iron Hands chapter keyword |

The other **12** records carry the generic `Adeptus Astartes` keyword. The routing regression confirms they inherit the unique Iron Hands chapter context rather than falling back to the generic Space Marines root.

The parser regression locks the source totals at **1,935 points / 14 card records / 45 models**, including the two separate Apothecary records, two Eliminator cards and two Ballistus Dreadnought cards.

## Catalogue resolution status

The current mapping resolves **13 of 14 cards to a catalogue unit**, and **10 of 14 cards are fully ready** with model counts and selected equipment accepted by the catalogue constraints. Four cards remain blocked; they are not silently completed or exported.

| ALN card | Catalogue target | Status | Evidence / remaining issue |
|---|---|---|---|
| `[IH] Caanok Var` | `Caanok Var` | Ready | Chapter character and Storm bolter / Axiom loadout resolve. |
| `[IH] Révérend de Fer Feirros` | `Iron Father Feirros` | Ready | Character weapons and equipment resolve. |
| `Apothicaire` x2 | `Apothecary` | Ready x2 | Both repeated card records resolve independently. |
| `Rhino` | `Rhino` | Ready | Storm Bolter, Hunter-killer Missile and Armoured tracks resolve. |
| First `Escouade Eliminator (3)` | `Eliminator Squad` | Blocked | ALN lists two generic Eliminators, two Ceramite Fists but only one Bolt Pistol in their aggregate equipment. The catalogue's generic Eliminator option is a required Bolt Pistol + Ceramite Fists bundle, so the count cannot be verified without inventing a missing pistol. |
| Second `Escouade Eliminator (3)` | `Eliminator Squad` | Ready | The two generic models' Bolt Pistol, Las Fusil and Ceramite Fists quantities agree with the catalogue; the Sergeant's loadout also resolves. |
| `Escouade Hellblaster (10)` | `Hellblaster Squad` | Ready | Sergeant and nine Hellblasters resolve, including both standard and overcharged Plasma Incinerator profiles. |
| `Escouade Infernus (10)` | `Infernus Squad` | Ready | Ten models and Pyreblaster loadout resolve. |
| `Escouade Terminator (10)` | `Terminator Squad` | Blocked | The Sergeant is assigned both a Power Weapon and Chainfist although the catalogue's Wargear 1 group permits one choice. The generic models' aggregate nine Storm Bolters plus two Assault Cannons also exceeds the nine Wargear 3 model slots. Catalogue constraint validation correctly rejects the combination. |
| `Dreadnought Brutalis` | `Brutalis Dreadnought` | Blocked | The ALN Icarus profile is 36", A3, BS3+, S4, AP0, D1, Anti-Fly 4+. The pinned catalogue profile is AP-1 and Anti-Fly 3+. The name alias is retained for diagnosis, but the profile conflict prevents a ready match. |
| `Dreadnought Ballistus` x2 | `Ballistus Dreadnought` | Ready x2 | Both duplicate card records resolve, including the paired Frag / anti-tank Ballistus missile launcher profiles. |
| `Gladiator Lancer` | Two same-name shared entries | Blocked | The shared catalogue contains two `Gladiator Lancer` candidates, one of which adds an optional Multi-melta choice. The ALN card does not provide a discriminator that makes the top-level entry unique, so the resolver leaves it unmatched. |

Aliases in `faction-aliases.js` are faction-scoped. Equipment aliases are paired with source weapon-profile evidence where ALN separates an item's profiles; any disagreement between the source and pinned catalogue remains a blocker.

## Independent Azrael2999 source sample

The public [Azrael2999 "Iron hands" list](https://40k.armylistnetwork.com/liste-2101727-iron_hands.html), modified on 30 October 2026, provides a second source for two of the existing blockers. Its page heading says 3,500 points, but the measured footer is **2,625 points / 69 models / 23 cards**, with 875 points remaining. The focused integration sample checks only its one-model Brutalis and Gladiator Lancer cards; it does not claim that all 23 cards have been routed or resolved.

The Brutalis card repeats the Kevmeg source's Icarus mismatch: ALN records 36", A3, BS3+, S4, AP0, D1 and Anti-Fly 4+, while the pinned catalogue records AP-1 and Anti-Fly 3+. The second card lists a Lancer laser destroyer, defensive array and armoured hull, but no Multi-melta; the absence of that option still does not distinguish the two same-name catalogue entries. Both cards remain blocked. The new production test confirms these two independent source observations without changing the original Kevmeg roster result of **10/14 ready and 4 blocked**.

## Automated validation

The original Kevmeg integration continues to verify the 14-card source totals, 13 catalogue matches, ten ready records, four retained blockers, all-or-nothing full-roster rejection and ten-selection diagnostic ROSZ. A second Azrael2999 source-backed integration now confirms the Brutalis Icarus profile conflict and the unresolved duplicate Gladiator Lancer entry.

The latest complete branch workflow passed **485/485 tests, 0 failures and 0 skipped** ([GitHub Actions run #52586850722](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52586850722), tested code commit `b76556a56f042d56012021c79670c88d1a7ab8af`).

## ROSZ export boundary

The full 14-card roster is **not exportable** while these four blockers remain. The production all-or-nothing gate requires every ALN card to resolve without ambiguity. A consciously selected ten-card diagnostic subset can be serialized independently for regression testing, but it is not the complete submitted army list.

No claim is made that the full list has passed a manual YellowScribe or Tabletop Simulator import. That remains a separate acceptance check after the four source/catalogue issues are resolved.

Iron Hands therefore remains **In progress**.
