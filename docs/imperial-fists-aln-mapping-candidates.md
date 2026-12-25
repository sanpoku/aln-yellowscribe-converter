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

The Imperial Fists root exposes top-level entry links for both names; their target model entries are in the imported shared Space Marines catalogue. Faction-scoped unit/model aliases remove the ALN `[IF]` prefixes. Direct comparison of the ALN weapon rows with the pinned shared catalogue confirms three exact equipment correspondences:

| ALN equipment | Shared catalogue equipment | Profile comparison |
|---|---|---|
| `Fusil à gravitons d'artificier` | `Artificer grav-gun` | 18", A3, BS2+, S5, AP-1, D2, Anti-Vehicle 2+ |
| `Main de Défi` | `Hand of Defiance` | Melee, A5, WS2+, S12, AP-2, D2 |
| `Poing de Dorn` | `Fist of Dorn` | Melee, A5, WS2+, S10, AP-3, D3 |

These mappings are registered as unit-scoped equipment aliases so they cannot affect unrelated Astartes units. The routing test verifies that the two named cards identify the Imperial Fists root and that the other **13** generic `Adeptus Astartes` cards inherit the chapter roster context. A new resolver integration test uses a compact fixture containing the two model entries and their required weapon targets; **Tor Garadon and Darnath Lysander both resolve completely (2/2 ready)**, including all three selected weapons. The reduced fixture is explicitly limited to these named heroes and is not the complete shared Space Marines catalogue.

## Shared Space Marines unit candidates

The following ALN names have plausible common-catalogue counterparts, but these are **mapping candidates**, not confirmed unit/equipment resolutions:

| ALN display name | Shared catalogue candidate | Remaining verification |
|---|---|---|
| `Techmarine` | `Techmarine` | Model and equipment profile coverage |
| `Impulsor` | `Impulsor` | Dôme-bouclier selection and weapon profiles |
| `Escouade d'Assaut Terminator` | `Terminator Assault Squad` | Sergeant composition, Thunder hammer and Storm shield quantities |
| `Escouade de Vétérans Gardelames` | `Bladeguard Veteran Squad` | Veteran/Sergent model split and wargear allocation |
| `Doyen Gardelame` | `Bladeguard Ancient` | French model and equipment labels |
| `Judicateur` | `Judiciar` | Exact weapon-profile confirmation |
| `Escouade Eradicator avec fusils fuseurs` | `Eradicator Squad with melta rifles` | Confirm complete ALN statline and all member loadouts before aliasing |
| `Escouade Scout` | `Scout Squad` | Per-model equipment allocation |
| `Repulsor Executionner` | `Repulsor Executioner` | French weapon labels and all weapon profiles |

The shared Space Marines catalogue contains the listed English entry names, including the two separate Eradicator variants. The ALN label `Escouade Eradicator avec fusils fuseurs` points toward the melta-rifle variant, but an equipment-name resemblance is insufficient to pin an alias without validating its complete profiles and composition.

## Current boundary

The regression work now proves **faction routing and catalogue loadout resolution for the two named heroes**. The compact shared-catalogue fixture resolves their three selected weapons, but it does not yet test the complete shared Space Marines catalogue, full-list multi-unit serialization or ROSZ export. The remaining French unit names, model composition, equipment, profile aliases, enhancements and constraints still need verification for the other 13 card records.

All Imperial Fists coverage therefore remains **In progress**. YellowScribe and Tabletop Simulator acceptance remains deferred to the final project-wide validation campaign, organized in batches of five units.
