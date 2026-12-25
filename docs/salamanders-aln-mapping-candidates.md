# Salamanders ALN mapping candidates

## Source roster and measured totals

- Public list: [Salamanders V11](https://40k.armylistnetwork.com/liste-2031788-salamanders_v11.html), by Thurim-Greenlight.
- Retained parser fixture: `tests/fixtures/aln-salamanders-thurim-greenlight-v11.html`.
- Parsed visible card totals: **1,990 points / 17 ALN card records / 48 models**.
- The ALN source page and author are recorded in `tests/fixtures/ALN-SOURCES.md`.

## Pinned chapter catalogue

- Root catalogue: `Imperium - Adeptus Astartes - Salamanders.cat`, id `2261-79a5-19d9-1668`, revision 10602.
- Shared catalogue: `Imperium - Adeptus Astartes - Space Marines`, id `e0af-67df-9d63-8fb7`.
- Catalogue data is pinned to `wn-mitch/40kdc-data`, release `bsdata-v1.6.2`, source commit `3020ada1eab676da822502293880cc0828835bc8`.
- The chapter root, reduced shared dependency fixture, licence and attribution are retained under `tests/fixtures/salamanders-11e/`.

## Chapter routing

- `[SA] Vulkan He'stan` is the sole ALN card with an explicit `Salamanders` faction keyword.
- The other **16** records carry the generic `Adeptus Astartes` keyword.
- The routing regression confirms all 17 records inherit the Salamanders roster context, with Vulkan resolved directly from its chapter keyword.

## Catalogue resolution status

The first chapter-specific alias pass associates **16 of 17 cards** with catalogue entries. It does **not** make the submitted army exportable: the full diagnostic resolves **0 of 17 cards as ready**. The blockers are source/catalogue profile conflicts, unresolved model composition or an ambiguous duplicate catalogue entry, not missing French labels alone.

| ALN card | Catalogue target | Status | Evidence / remaining issue |
|---|---|---|---|
| `Escouade Infernus (10)` x2 | `Infernus Squad` | Blocked x2 | The ALN model profile has T4 while the pinned catalogue Infernus models have T5. The source Pyro-éclateur is 12", D6 attacks, S5, AP−1, D1; the catalogue Pyreblaster is 12", 3 attacks, S5, AP−1, D1, with Blast 1 / Torrent. |
| `[SA] Vulkan He'stan` | `Vulkan He'stan` | Blocked | ALN records T4; the pinned catalogue Unit profile is T5. The weapon mapping is not used to override the contradictory model profile. |
| `Lieutenant` x2 | `Lieutenant` | Blocked x2 | ALN records T4; the pinned catalogue Lieutenant profile is T5. The two records also carry different equipment selections, so they remain separately represented. |
| `Archiviste` | `Librarian` | Blocked | ALN records T4 while the pinned Librarian profile is T5. The ALN Smite - Witchfire profile is 24", D6, S5, AP−1, D3; the catalogue Smite - Witchfire profile is 24", D6, S6, AP−1, D2. The ALN list also names an enhancement that has no unique catalogue selection match. |
| `Escouade de Vétérans Gardelames (3)` | `Bladeguard Veteran Squad` | Blocked | ALN records T4 while the pinned Bladeguard Veteran models have T5. Its model-specific Sergeant loadout therefore remains unresolved rather than being attached to a guessed model. |
| `Capitaine avec bouclier relique` | `Captain` | Blocked | ALN records T4 / W6; the pinned Captain profile is T5 / W5. A Relic Shield weapon bundle cannot compensate for a contradictory Unit profile. |
| `Escouade Aggressor (6)` | `Aggressor Squad` | Blocked | Model profiles match, but the ALN Flamestorm Gauntlets profile is 12", D6+1, S4, AP0, D1. The catalogue Close Quarters profile is 12", 3 attacks, S4, AP−1, D1; its ranged profile is also 3 attacks and AP−1. |
| `Apothicaire Biologis` x2 | `Apothecary Biologis` | Blocked x2 | ALN lists OC3; the pinned catalogue model profile is OC1. The second card also includes an enhancement that has no unique catalogue selection match. |
| `Escouade Eradicator (3)` | `Eradicator Squad with melta rifles` | Blocked | The model profiles are resolvable, but the Multi-fuseur profile disagrees: ALN 18", A2, BS4+, S9, AP−4, D6 versus catalogue Multi-melta 18", A2, BS3+, S10, AP−3, D3+2. The full model loadout therefore remains rejected. |
| `Escouade Infiltrator (5)` | `Infiltrator Squad` | Blocked | ALN records M6; pinned catalogue Infiltrator models have M8. |
| `Archiviste en Armure Phobos` | `Librarian in Phobos Armour` | Blocked | ALN records M6; the pinned catalogue profile has M8. |
| `Dreadnought Brutalis` | `Brutalis Dreadnought` | Blocked | The ALN Ironhail Icarus profile is 36", A3, BS3+, S4, AP0, D1; the catalogue Twin Icarus Ironhail Heavy Stubber is 36", A3, BS3+, S4, AP−1, D1. The source Multi-fuseur jumelé and Griffes Brutalis also need independent profile agreement before selection. |
| `Land Raider Redeemer` | `Land Raider Redeemer` | Blocked | Unit profile matches, but the ALN Twin Assault Cannon is 24", A6, S6, AP0, D1 with Devastating Wounds; catalogue Twin Assault Cannon is 24", A6, S6, AP−2, D1 with Sustained Hits 1 / Twin-linked. |
| `Repulsor Executionner` | Two same-name `Repulsor Executioner` entries | Blocked | The shared catalogue contains two same-name candidates. The current ALN roster does not provide a discriminator that lets the resolver select one uniquely; it remains unmatched. |

Aliases in `faction-aliases.js` are chapter-scoped. The resolver is not permitted to ignore profile differences, fill absent model allocations or choose between duplicate catalogue entries solely to increase the ready count.

## ROSZ export boundary

The full 17-card roster is **not exportable**. The all-or-nothing ROSZ gate must remain closed until the ALN source list or the pinned catalogue contains matching unit profiles, weapon profiles and unambiguous model/equipment selections.

No partial card set is presented as the full army. No manual YellowScribe or Tabletop Simulator acceptance is claimed for this roster.

## Automated validation

The full branch test workflow passed at commit `b146c3a294eadda550d547139b8cb3ae8bcbe952`: **299 tests passed, 0 failed**. The Salamanders integration regression locks the ALN totals, chapter-routing context, 16 catalogue matches, zero ready cards, representative weapon-profile disagreements and the all-or-nothing export boundary.

Salamanders therefore remains **In progress**.
