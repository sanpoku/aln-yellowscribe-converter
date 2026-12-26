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

## Verified resolver outcome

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

A diagnostic archive containing the **nine fully resolved selections** now passes ZIP serialization and reopening as a `.rosz` with one embedded `.ros` roster. The regression checks the game-system ID, Adeptus Custodes root catalogue ID and revision, the nine top-level selections, both Witchseeker squads, both Galatus Dreadnought cards, and the Allarus Vexilla selection. Trajann is explicitly excluded. This subset is a diagnostic artifact, not the complete submitted army.

## Automated validation

The regression is in `tests/custodes-catalogue.integration.test.js`. The focused Custodes workflow passed **7/7 integration tests** and **2/2 shared resolver tests**. The complete branch workflow passed **334/334 tests, 0 failures**: [GitHub Actions run #51880515054](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51880515054), on test commit [`8e97905`](https://github.com/sanpoku/aln-yellowscribe-converter/commit/8e97905531b62c9ac8e3ee9029d1b910693f9ad8).

## Remaining scope

This report covers one source-backed roster, not the full Adeptus Custodes unit, detachment, enhancement or equipment option space. Custodes remains **In progress** pending broader source coverage. No manual YellowScribe or Tabletop Simulator acceptance is claimed.
