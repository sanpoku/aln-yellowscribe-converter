# Ultramarines ALN mapping candidates

## Source roster and measured totals

- Public list: [V11 Ultramarines](https://40k.armylistnetwork.com/liste-2059498-v11_ultramarines.html), by Maxime6juninho.
- Retained parser fixture: `tests/fixtures/aln-ultramarines-maxime6juninho-v11.html`.
- Parsed visible card totals: **2,000 points / 11 ALN card records / 43 models**.
- The ALN source page, list author and fixture name are recorded in `tests/fixtures/ALN-SOURCES.md`.

## Pinned chapter catalogue

- Root catalogue: `Imperium - Adeptus Astartes - Ultramarines.cat`, id `4029-9237-e8db-af55`, revision 10602.
- Shared catalogue: `Imperium - Adeptus Astartes - Space Marines`, id `e0af-67df-9d63-8fb7`.
- Catalogue data is pinned to `wn-mitch/40kdc-data`, release `bsdata-v1.6.2`, source commit `3020ada1eab676da822502293880cc0828835bc8`.
- The chapter root, reduced shared dependency fixture, licence and attribution are retained under `tests/fixtures/ultramarines-11e/`.

## Chapter routing

- `[UM] Marneus Calgar` and `[UM] Roboute Guilliman` are the two ALN cards with an explicit `Ultramarines` faction keyword.
- The other **9** records carry the generic `Adeptus Astartes` keyword.
- The routing regression confirms two explicit chapter routes and nine inherited roster-default routes. All 11 records resolve to the Ultramarines root context; the converter does not silently substitute a generic Space Marines root.

## Catalogue resolution status

The current mapping resolves **11 of 11 cards to catalogue entries**, with **5 of 11 cards fully ready**. Six cards remain blocked. The alias configuration is chapter-scoped, and each equipment alias that has comparable source weapon profiles is tied to those ALN profile rows so the resolver can reject a name match when the underlying weapon differs.

| ALN card | Catalogue target | Status | Evidence / remaining issue |
|---|---|---|---|
| `[UM] Marneus Calgar` | `Marneus Calgar` | Ready | Character profile and the three Gauntlets of Ultramar modes resolve against the pinned catalogue. |
| `[UM] Roboute Guilliman` | `Roboute Guilliman` | Blocked | The ALN ranged Main de Domination profile is 30", A4, BS2+, S6, AP−2, D2; the pinned Hand of Dominion profile is 36", A4, BS2+, S6, AP−2, D2. The 6" range difference is material, so the character is not exported. The Emperor's Sword alias is independently resolved. |
| `Escouade d'Assaut Terminator (5)` | `Terminator Assault Squad` | Blocked | The ALN model profile records W4, while the pinned Terminator model profile records W3. The Sergeant and generic Terminator rows also lack unique catalogue model matches in the current selection tree; their hammer/shield equipment is therefore not allocated by guesswork. |
| `Escouade de Vétérans d'Appui (10)` | `Sternguard Veteran Squad` | Blocked | The three Artificer Firearm modes (Infernus, Purgatus and Damnatus) now map to the corresponding three catalogue profiles. The remaining Bolt Pistol allocation is ambiguous across the model group, and the Wargear 3 quantities do not exactly partition the nine generic model slots. |
| `Escouade de Vétérans Gardelames (3)` | `Bladeguard Veteran Squad` | Ready | The Sergeant and two generic Bladeguard Veterans resolve with their model-specific pistol/sword loadouts. |
| `Escouade Eradicator avec fusils fuseurs (6)` | `Eradicator Squad with melta rifles` | Blocked | The ALN Melta Rifle profile is 18", A1, BS3+, S9, AP−4, D6. The pinned catalogue profile is 18", A1, BS3+, S10, AP−3, D3+2. The Sergeant's Bolt Pistol also does not resolve as an unambiguous valid selection. |
| `Escouade Incursor (5)` x2 | `Incursor Squad` | Ready x2 | Both duplicate ALN card records resolve independently, including the five-model composition, Occulus Bolt Carbine, Bolt Pistol, paired combat blades and represented Haywire Mine ability. |
| `Escouade Terminator (5)` | `Terminator Squad` | Blocked | The Sergeant and generic Terminator rows do not resolve to unique catalogue model entries. The ALN Assault Cannon profile is 24", A6, BS3+, S6, AP0, D1; the pinned catalogue Assault Cannon is 24", A6, BS3+, S6, AP−2, D1. |
| `Dreadnought Brutalis` | `Brutalis Dreadnought` | Blocked | The ALN Twin Icarus Ironhail profile is 36", A3, BS3+, S4, AP0, D1; the pinned catalogue profile is 36", A3, BS3+, S4, AP−1, D1. The source and catalogue selections are not treated as equivalent solely because their names are similar. |
| `Dreadnought Redemptor` | `Redemptor Dreadnought` | Ready | The unit profile and selected Fragstorm, Onslaught, macro-plasma, Icarus and Redemptor fist loadout resolve, including both standard and supercharged macro-plasma profiles. |

## ROSZ export boundary

The full 11-card roster is **not exportable** while these six blockers remain. The production all-or-nothing gate rejects the complete list. A deliberately selected five-card diagnostic subset serializes successfully for regression testing; it is not the complete submitted army list.

The five-card subset is not evidence of a complete manual YellowScribe or Tabletop Simulator acceptance. That remains a separate end-of-project validation step.

## Automated validation

The complete branch workflow passed at commit `9d8bcb96cfe9f76d175b6e25f2b472743c87e593`: **302 tests passed, 0 failed**. The Ultramarines integration tests lock the 2,000-point / 11-card / 43-model ALN totals, 11/11 catalogue matches, five ready cards, six retained blockers, representative source/catalogue weapon-profile conflicts, full-roster ROSZ rejection and successful serialization of the five-card diagnostic subset.

Ultramarines therefore remains **In progress**.
