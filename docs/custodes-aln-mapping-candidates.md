# Adeptus Custodes ALN mapping candidates

## Source roster and measured totals

- Public ALN list: [Liste jouable](https://40k.armylistnetwork.com/liste-2081080-liste_jouable.html).
- Archived parser fixture: `tests/fixtures/aln-custodes-list.html`.
- Source notice: Creative Commons Attribution-NonCommercial-ShareAlike 3.0 (CC BY-NC-SA 3.0), retained in the fixture header and source registry.
- The ten visible card costs total **1,860 points** across **23 models** and **10 separate card records**. The two Witchseeker squads and two Contemptor-Galatus Dreadnought cards remain distinct.
- The fixture URL and available author metadata are recorded in `tests/fixtures/ALN-SOURCES.md`.

## Pinned catalogue

The integration tests use the unmodified Adeptus Custodes root from [40kdc-data](https://github.com/wn-mitch/40kdc-data), pinned to source commit `3020ada1eab676da822502293880cc0828835bc8` (`bsdata-v1.6.2`):

- Root: `Imperium - Adeptus Custodes.cat`, ID `1f19-6509-d906-ca10`, revision `10602`.
- Game system: `Warhammer 40,000.gst`, ID `sys-352e-adc2-7639-d610`, revision `10602`.
- The current minimal fixture needs only the root catalogue and game-system file; linked library dependencies are not added without a demonstrated requirement.
- Catalogue provenance and CC BY 4.0 attribution are recorded in `tests/fixtures/adeptus-custodes-11e/ATTRIBUTION.md`.

## Cross-roster coverage

Five archived public ALN lists exercise **46 card records across 20 distinct unit types**, covering both current and legacy page layouts. Across these separate roster instances, **28/46 records are fully ready**. The aggregate counts describe repeated list records, not 46 unique datasheets.

| Source fixture | Card records | Models | Ready | Export validation |
|---|---:|---:|---:|---|
| [Liste jouable](https://40k.armylistnetwork.com/liste-2081080-liste_jouable.html) — `aln-custodes-list.html` | 10 | 23 | 9/10 | Nine-selection partial ROSZ; Trajann blocked |
| [V11](https://40k.armylistnetwork.com/liste-2059270-v11.html) — `aln-custodes-2000pt-v11.html` | 13 | 43 | 2/13 | Both Venatari records serialized; full list rejected |
| [V11](https://40k.armylistnetwork.com/liste-2093499-v11.html) — `aln-custodes-3000pt.html` | 12 | 21 | 11/12 | Eleven-selection partial ROSZ; Trajann blocked |
| [Ost Effroyable, Veille de Dames du Néant](https://40k.armylistnetwork.com/liste-2090460-cu_2000_pts_v11_elus_garde_ost.html) — `aln-custodes-knight-centura.html` | 6 | 18 | 6/6 | Complete six-selection ROSZ |
| [V11.1 legacy layout](https://40k.armylistnetwork.com/liste-2095657-v11_1.html) — `aln-custodes-v11-1.html` | 5 | 15 | 0/5 | No reliable per-model breakdown; all five blocked |

The five lists contribute **120 model entries and 18 blocked card instances** in total. The 970-point legacy fixture remains blocked because its aggregate equipment counts do not identify per-model compositions. It is intentionally not converted into a partial archive with zero verified selections.

## Verified resolver outcome: Liste jouable

**9/10 card records ready.** Trajann Valoris is the sole blocked card. The other nine records resolve their models and equipment without blocking issues.

| ALN card | Catalogue target | Result |
|---|---|---|
| Custodiens Allarus (3) | Allarus Custodians | Ready; model split preserves two standard Custodians and one Vexilla bearer |
| Trajann Valoris | Trajann Valoris | Blocked: stale/unmatched `Cri d'Aigle` and `Hache du Guetteur` weapon profiles |
| Escouade de Prosecutors (4) | Prosecutor Squad | Ready |
| Escouade de Répurgatrices (4), first card | Witchseeker Squad | Ready |
| Escouade de Répurgatrices (4), second card | Witchseeker Squad | Ready |
| Venatari avec lances verutum (3) | Venatari with Verutum Lances | Ready |
| Char antigrav Caladius Annihilator | Caladius Annihilator Grav-Tank | Ready |
| Dreadnought Contemptor-Galatus, first card | Contemptor-Galatus Dreadnought | Ready |
| Dreadnought Contemptor-Galatus, second card | Contemptor-Galatus Dreadnought | Ready |
| Dreadnought Lourd Telemon | Telemon Heavy Dreadnought | Ready |

## Equipment and model-level preservation

The integration test verifies the Allarus unit's exact model split: two standard Allarus Custodians carry a Guardian spear and Balistus grenade launcher, while the single Vexilla bearer carries those weapons plus the Vexilla. This is serialized as model-specific equipment rather than being flattened onto the entire unit.

The other ready equipment sets are checked against the pinned catalogue, including the Prosecutors' Boltguns, Witchseekers' Flamers, Verutum Lances, Caladius weapons and hull, the Galatus Warblade, and the Telemon's Dual Caestus Fists and Neutronium Cascade Projectors. The Memento Moritoi and Augure en liaison montante enhancements remain preserved as notes where the test fixture does not establish a direct catalogue selection.

## ROSZ export boundary

The complete ten-card roster is **not exportable** while Trajann Valoris remains blocked. The production all-or-nothing gate rejects the full list rather than silently dropping the character.

A diagnostic archive containing the **nine fully resolved selections** from the Liste jouable fixture passes ZIP serialization and reopening as a `.rosz` with one embedded `.ros` roster. The regression checks the game-system ID, Adeptus Custodes root catalogue ID and revision, the nine top-level selections, both Witchseeker squads, both Galatus Dreadnought cards, and the Allarus Vexilla selection. Trajann is explicitly excluded. This subset is a diagnostic artifact, not the complete submitted army.

The other roster variants now have separate export checks: both Venatari selections from the 13-card 2,000-point variant, eleven ready selections from the 12-card 3,000-point roster, and all six selections from the 1,000-point Knight-Centura list. Each partial case verifies that the full-list export gate still rejects its unresolved roster. The Knight-Centura case exercises the complete-list path end to end.

## Automated validation

The source-backed export regressions are in `tests/custodes-catalogue.integration.test.js`, `tests/custodes-2000pt-variants.integration.test.js`, `tests/custodes-3000pt.integration.test.js` and `tests/custodes-knight-centura.integration.test.js`; the legacy case remains in `tests/custodes-legacy-layout.test.js`. The focused Custodes workflow passed **10/10 integration tests** and **2/2 shared resolver tests**: [run #51881205454](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51881205454). The complete branch workflow passed **338/338 tests, 0 failures**: [run #51881205427](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51881205427), on test commit [`c9a920d`](https://github.com/sanpoku/aln-yellowscribe-converter/commit/c9a920da8d92615b9deabb41767cf5089e43769d).

## Remaining scope

This report covers one source-backed roster, not the full Adeptus Custodes unit, detachment, enhancement or equipment option space. Custodes remains **In progress** pending broader source coverage. No manual YellowScribe or Tabletop Simulator acceptance is claimed.
