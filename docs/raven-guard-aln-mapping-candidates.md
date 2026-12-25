# Raven Guard ALN mapping candidates

## Source roster and measured totals

- Public list: [Raven Guard](https://40k.armylistnetwork.com/liste-2087319-raven_guard.html), by D.Bunny.
- Retained parser fixture: `tests/fixtures/aln-raven-guard-dbunny-v11.html`.
- The parsed card totals are **1,915 points / 14 ALN card records / 64 models**. ArmyBridge locks the sum of the visible card costs rather than relying on a page-heading value.
- The source URL, author and fixture name are recorded in `tests/fixtures/ALN-SOURCES.md`.

## Pinned chapter catalogue

- Root catalogue: `Imperium - Adeptus Astartes - Raven Guard.cat`, id `6e59-e1ee-47ad-6ce5`, revision 10602.
- Shared catalogue: `Imperium - Adeptus Astartes - Space Marines`, id `e0af-67df-9d63-8fb7`, imported through the Raven Guard root.
- Catalogue data is pinned to `wn-mitch/40kdc-data`, release `bsdata-v1.6.2`, source commit `3020ada1eab676da822502293880cc0828835bc8`.
- The root catalogue and a reduced shared dependency fixture are retained under `tests/fixtures/raven-guard-11e/`. The shared subset keeps duplicate same-name Gladiator Lancer entries on purpose, so ambiguity is not hidden.
- Catalogue source attribution and CC BY 4.0 terms are recorded in `tests/fixtures/raven-guard-11e/ATTRIBUTION.md`.

## Chapter routing

Two ALN records explicitly carry the `Raven Guard` faction keyword:

| ALN card | Routing evidence |
|---|---|
| `[RG] Aethon Shaan` | Explicit Raven Guard chapter keyword |
| `[RG] Kayvaan Shrike` | Explicit Raven Guard chapter keyword |

The other **12** records use the generic `Adeptus Astartes` keyword. The routing test confirms they inherit the unique Raven Guard roster context. No generic Space Marines root is selected as a substitute.

## Catalogue resolution status

The current mapping resolves **13 of 14 cards to a catalogue unit**, and **9 of 14 cards are fully ready** with model counts, equipment selections and catalogue constraints accepted. Five records remain blocked.

| ALN card | Catalogue target | Status | Evidence / remaining issue |
|---|---|---|---|
| `[RG] Aethon Shaan` | `Aethon Shaan` | Ready | Chapter character and catalogue wargear bundle resolve. |
| `Escouade Infiltrator (10)` | `Infiltrator Squad` | Ready | French generic-model alias resolves nine Infiltrators plus the named Sergeant. |
| `Capitaine en Armure Phobos` | `Captain in Phobos Armour` | Ready | Unique character entry and loadout resolve. |
| `Escouade Incursor (10)` | `Incursor Squad` | Blocked | `Mine Disruptrice` is correctly recognized as the catalogue's `Haywire Mine` ability, not ordinary wargear. The squad-level Occulus carbine, bolt pistol and paired combat blades are still ambiguous between the Sergeant and the nine generic Incursors; ALN also exposes a separate three-item Sergeant loadout. Allocation cannot be inferred safely from the aggregate inventory. |
| `Archiviste en Armure Phobos` | `Librarian in Phobos Armour` | Ready | `Châtiment` maps to the represented `Smite` ability and the remaining loadout resolves. |
| `Escouade Reiver (10)` | `Reiver Squad` | Blocked | The ALN Sergeant equipment row lists four Bolt Carbines for one Sergeant, plus the Special-issue Bolt Pistol and Monomolecular Combat Knife. The catalogue's Wargear 1 composite bundle permits one selection per model. The reported quantity and linked sibling constraints conflict, so the loadout is rejected. |
| `Lieutenant en Armure Phobos` | `Lieutenant in Phobos Armour` | Blocked | The ALN Bolt Pistol profile is 12", A1, BS2+, S5, AP−1, D1. The catalogue's selectable Special-issue Bolt Pistol is 12", A1, BS2+, S5, AP−2, D2. The ALN profile cannot be silently mapped to that different weapon. |
| `Escouade Inceptor (6)` | `Inceptor Squad` | Ready | Six models and Assault Bolters resolve. |
| `Escouade de Vétérans d'Avant-garde à réacteurs dorsaux (10)` | `Vanguard Veteran Squad with Jump Packs` | Ready | Sergeant and generic veteran model aliases resolve with the listed weapon bundle. |
| `[RG] Kayvaan Shrike` | `Kayvaan Shrike` | Ready | Chapter character and catalogue wargear bundle resolve. |
| `Intercessors d'assaut à réacteurs dorsaux (10)` | `Assault Intercessors with Jump Packs` | Ready | Sergeant and nine generic models resolve with the listed chainswords and heavy bolt pistols. |
| `Chapelain à réacteur dorsal` | `Chaplain with Jump Pack` | Ready | Unique character entry and Absolvor Bolt Pistol / Crozius loadout resolve. |
| `Exo-harnais tactique Invictor` | `Invictor Tactical Warsuit` | Blocked | The ALN Ironhail profile is 36", A3, BS3+, S4, AP0, D1. The pinned catalogue's Ironhail Heavy Stubbers are 36", A6, BS3+, S4, AP−1, D1. A direct name alias would hide a material profile conflict, so the selection stays blocked. |
| `Gladiator Lancer` | Two same-name shared entries | Blocked | The shared catalogue contains two `Gladiator Lancer` entries, one with an optional Multi-melta group. The ALN card provides no evidence that uniquely selects one of them, so the resolver reports no unique top-level match. |

All French-name and equipment aliases are scoped to the Raven Guard chapter. A similar name is not accepted as proof where the ALN profile or catalogue choice contradicts it.

## Automated validation

The complete branch workflow passed at commit `b1cb5a7ab8cadbd441e8d255d863a269f1f36571`: **297 tests passed, 0 failed**. The Raven Guard integration tests verify the 14-card source totals, the 13 catalogue matches, the nine ready records, the five retained blockers, rejection of full-roster ROSZ export, and successful serialization of the nine-card diagnostic subset.

## ROSZ export boundary

The full 14-card roster is **not exportable** while these five blockers remain. The production all-or-nothing gate requires every ALN card to resolve without ambiguity or incompatible equipment. A deliberately selected nine-card diagnostic subset can be serialized independently for regression testing; it is not the complete submitted army list.

The diagnostic subset is not evidence of a complete manual YellowScribe or Tabletop Simulator acceptance. That remains a separate check after the blocked source entries have been corrected or uniquely identified.

Raven Guard therefore remains **In progress**.
