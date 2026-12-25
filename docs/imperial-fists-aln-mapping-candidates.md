# Imperial Fists ALN mapping candidates

## Source roster and measured totals

- Public list: [Imperial Fist decembre 2026](https://40k.armylistnetwork.com/liste-2117351-imperial_fist_decenbre_2026.html), by Lordstseb.
- Retained parser fixture: `tests/fixtures/aln-imperial-fists-lordstseb-v11.html`.
- Measured source total: **1,955 points / 12 ALN units / 36 models**.
- The parser retains **15 card records** because attached leaders and repeated selections remain separate records. The test asserts the 1,955-point sum, 15 records and 36 models.
- The ALN source page carries the site's CC BY-NC-SA 3.0 notice; its attribution and source URL are recorded in `tests/fixtures/ALN-SOURCES.md`.

## Pinned chapter catalogue

The catalogue source is pinned to [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data), commit `3020ada1eab676da822502293880cc0828835bc8`, release `bsdata-v1.6.2`, revision **10602**.

- Root: `Imperium - Adeptus Astartes - Imperial Fists`, file `Imperium - Imperial Fists.cat`, ID `5d6e-fd3-330a-11dd`.
- Game system: `Warhammer 40,000`, ID `sys-352e-adc2-7639-d610`.
- The chapter root imports shared entries from `Imperium - Adeptus Astartes - Space Marines`, target ID `e0af-67df-9d63-8fb7`.
- The local fixture contains the chapter root only. The production loader obtains the shared catalogue and other dependencies from the complete pinned archive; this report does not claim that the checked-in XML alone can resolve all 15 cards.

## Verified chapter routing

Two ALN cards explicitly carry the `Imperial Fists` faction keyword:

| ALN card | Chapter catalogue entry |
|---|---|
| `[IF] Tor Garadon` | `Tor Garadon` |
| `[IF] Darnath Lysander` | `Darnath Lysander` |

Both chapter-specific entries resolve through the Imperial Fists root into the shared Space Marines catalogue. Faction-scoped unit/model aliases remove the ALN `[IF]` prefixes, and three weapon aliases are confirmed against the pinned weapon profiles:

| ALN equipment | Shared catalogue equipment | Profile comparison |
|---|---|---|
| `Fusil à gravitons d'artificier` | `Artificer grav-gun` | 18", A3, BS2+, S5, AP-1, D2, Anti-Vehicle 2+ |
| `Main de Défi` | `Hand of Defiance` | Melee, A5, WS2+, S12, AP-2, D2 |
| `Poing de Dorn` | `Fist of Dorn` | Melee, A5, WS2+, S10, AP-3, D3 |

The routing regression also verifies that the other **13** generic `Adeptus Astartes` cards inherit the Imperial Fists roster context.

## Full-roster resolver outcome

The integration test now sends all **15** parsed card records through the chapter root and the reduced shared Space Marines catalogue fixture:

**11/15 card records fully ready**

All **15/15** records match a unique catalogue unit, so chapter routing and root-entry matching are complete for this particular ALN fixture. Eleven records also resolve their model counts and selected equipment without blocking issues:

| ALN card | Card records | Ready | Verified result |
|---|---:|---:|---|
| `[IF] Tor Garadon` | 1 | 1 | Artificer grav-gun and Hand of Defiance |
| `Techmarine` | 1 | 1 | Forge bolter, Grav-pistol, Omnissian Power Axe and Servo-arm |
| `Impulsor` | 2 | 2 | Storm Bolters, Armoured Hull and Shield Dome |
| `[IF] Darnath Lysander` | 1 | 1 | Fist of Dorn |
| `Escouade de Vétérans Gardelames` | 1 | 1 | One Bladeguard Veteran Sergeant and five Bladeguard Veterans with the correct loadout |
| `Doyen Gardelame` | 1 | 1 | Bladeguard Ancient with Heavy Bolt Pistol and Relics of Battle |
| `Escouade Scout` | 2 | 2 | Five models per card, including the Sergeant, Heavy bolter and Sniper Rifle bearers |
| `Repulsor Executionner` | 2 | 2 | All five equipment choices, including both Macro plasma incinerator modes |

The two Repulsor cards retain the unmatched enhancement `[Déluge d'Acier] Esprit de la Machine redoutable` as a visible note. It is not a catalogue selection and does not block the otherwise valid equipment loadout.

Four card records remain deliberately blocked by source-versus-catalogue differences:

| ALN card | Card records | Blocker |
|---|---:|---|
| `Escouade d'Assaut Terminator` | 1 | The configured model aliases point the Sergeant and standard ALN row toward the catalogue's `Terminator Sergeant` and `Terminator` entries, but the ALN Unit profile has **W4** while both catalogue model profiles have **W3**. The contradictory wound characteristic correctly prevents the model composition from being accepted. |
| `Judicateur` | 1 | ALN lists **LD5+** and **Invulnerable Save 4++**; the pinned Judiciar profile has **LD6+** and no 4++ characteristic. |
| `Escouade Eradicator avec fusils fuseurs` | 2 | The Sergeant and two Eradicators, their Melta rifles, Bolt pistols and Ceramite Fists resolve. The additional `Multi-fuseur` does not: ALN gives A2 / BS4+ / S9, while the catalogue Multi-melta is A2 / BS3+ / S10. |

These are intentional safety blocks, not missing faction routes. No alias is added where the current pinned catalogue profile contradicts ALN.

## Shared Space Marines mapping status

The following common catalogue entries are now covered by the source-backed fixture and resolver integration test:

| ALN display name | Catalogue entry | Current result |
|---|---|---|
| `Techmarine` | `Techmarine` | Ready |
| `Impulsor` | `Impulsor` | Ready, including Shield Dome |
| `Escouade d'Assaut Terminator` | `Terminator Assault Squad` | Matched, blocked by W4/W3 |
| `Escouade de Vétérans Gardelames` | `Bladeguard Veteran Squad` | Ready, model composition and wargear resolved |
| `Doyen Gardelame` | `Bladeguard Ancient` | Ready |
| `Judicateur` | `Judiciar` | Matched, blocked by LD and invulnerable-save mismatch |
| `Escouade Eradicator avec fusils fuseurs` | `Eradicator Squad with melta rifles` | Composition mostly resolved; Multi-melta profile mismatch blocks both cards |
| `Escouade Scout` | `Scout Squad` | Ready, five-model composition and specialist weapons resolved |
| `Repulsor Executionner` | `Repulsor Executioner` | Ready; unmatched enhancement retained as a note |

## Current boundary

The current source-backed outcome is **11/15 card records ready**, with all 15 correctly matched to the Imperial Fists/shared Space Marines catalogue hierarchy. The compact catalogue fixture contains the eleven root units needed by this particular list and their selected equipment targets; it is not the complete Space Marines catalogue.

Imperial Fists therefore remains **In progress**. The ROSZ serializer regression still builds a **diagnostic archive containing only the 11 ready cards** and verifies the ZIP, roster XML declaration, root selections and representative nested model/equipment ownership. That subset is strictly a serializer diagnostic and is not an export of the 15-card source roster.

Production downloads now pass through `buildResolvedRosterArchiveFromResolution`, a shared guard that rejects any resolution whose `ready` flag is not true or whose complete resolved selection set is empty. Both `/api/catalogue/convert` and `/api/catalogue/auto-convert` call this helper after their existing 422 preflight checks. The integration test asserts that the 11/15 Imperial Fists resolution is rejected by this full-roster gate; the 13/13 Dark Angels test verifies that a fully ready roster still serializes through the same gate.

The full branch suite passed **291/291 tests, 0 failures** after the mono-faction and multi-faction export-gate regressions: [workflow run 51847247236](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51847247236), code/test commit `b1d16ec3e5720500ec7ca3949367a08f7bddcc4a`. YellowScribe import and model generation in Tabletop Simulator remain untested; the final manual acceptance campaign remains deferred to the project-wide validation phase and will use batches of five units.
