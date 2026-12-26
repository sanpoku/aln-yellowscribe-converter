# Genestealer Cults ALN mapping candidates

## Source roster and measured totals

- Public ALN source: [Bio par Tib's](https://40k.armylistnetwork.com/liste-2065505-bio.html).
- Author shown on the source page: Tib's.
- The page displays a modification label of 22 August; the year is not shown. The fixture was captured on 26 December 2026.
- The ALN footer reports **2,000 points / 102 models / 16 units**.
- The rendered page contains attached-character entries inside some roster rows. The fixture keeps those entries intact; tests distinguish attached-character records from the footer's count of independent units.
- The HTML fixture and source attribution are recorded in `tests/fixtures/ALN-SOURCES.md`. The source page carries ALN 40K's Creative Commons Attribution-NonCommercial-ShareAlike 3.0 notice (CC BY-NC-SA 3.0).

## Pinned catalogue

The integration tests use the unmodified Genestealer Cults catalogue from [40kdc-data](https://github.com/wn-mitch/40kdc-data), pinned to source commit `3020ada1eab676da822502293880cc0828835bc8` (`bsdata-v1.6.2`):

- Root file: `Genestealer Cults.cat`.
- Root catalogue: `Xenos - Genestealer Cults`, ID `3bdf-a114-5035-c6ac`, revision `10602`.
- Linked library: `Unaligned Forces.cat`, ID `581a-46b9-5b86-44b7`.
- Game system: `Warhammer 40,000.gst`, ID `sys-352e-adc2-7639-d610`, revision `10602`.
- Catalogue provenance and CC BY 4.0 attribution are recorded in `tests/fixtures/genestealer-cults-11e/ATTRIBUTION.md`.

## Resolver findings

The source fixture is parsed against the measured footer totals and the pinned faction root. It contains **23 parsed roster rows**, including separate attached-character/support rows, while the ALN footer counts **16 independent units**. The three Goliath Truck records are confirmed ready and are deliberately kept as separate top-level selections. The three Benefictus rows now resolve their two-mode Psionic Cascade option through an explicit profile alias, but remain blocked by the melee weapon profile discrepancy below.

The faction alias block is scoped to xenos genestealer cults. Character and unit-specific equipment aliases are added only where the matching catalogue entries are explicit. Benefictus uses a dedicated multi-profile mapping: the single ALN equipment label **Cascade psionique** is backed by both source profiles, **Cascade psionique - Feu sorcier** and **Cascade psionique - Feu sorcier focalisé**, and maps to the catalogue's **Psionic Cascade** option. Both attack modes are therefore represented by one catalogue selection without flattening or losing either profile.

| ALN equipment label | Pinned catalogue entry |
|---|---|
| Cascade psionique | Psionic Cascade |
| Arme de corps à corps | Close combat weapon |
| Pistolet Mitrailleur | Autopistol |
| Familier Alchemicus | Alchemicus Familiar |
| Griffes et Serres de Cultiste | Cult claws and talons |
| Serres de Patriarche | Patriarch's claws |

These aliases only normalize names. The resolver still checks model ownership, option constraints and weapon profiles; a translated label is not sufficient to make a card ready.

### Confirmed Benefictus melee profile discrepancy

All three attached Benefictus rows now resolve the Psionic Cascade option and both of its ALN firing profiles. They remain blocked because the separately listed melee weapon does not match the pinned catalogue profile:

| Characteristic | ALN: Arme de corps à corps | Catalogue: Close combat weapon |
|---|---:|---:|
| Attacks | 1 | 2 |
| WS | 4+ | 3+ |
| Strength | 4 | 3 |
| AP | 0 | 0 |
| Damage | 1 | 1 |

The difference is substantive, not a translation issue. ArmyBridge keeps the three Benefictus records out of the verified export subset rather than substituting the catalogue weapon or treating the matching name as sufficient evidence.

## Remaining mapping risks

- Acolyte Hybrid units combine a distinct Acolyte Leader with standard Acolyte Hybrids. The ALN equipment summary does not prove which model owns each hand flamer, demolition charge or Cult Icon selection.
- Neophyte Hybrid units list several special weapons alongside a separate Neophyte Leader. Equipment quantities must be assigned to the correct Neophyte models rather than flattened onto the Leader.
- Hybrid Metamorphs similarly require a distinct Metamorph Leader and standard Metamorph model split, with the correct mutation and weapon options preserved.
- Atalan Jackals require a reliable distinction between four ordinary Jackals and the Wolfquad's equipment; aggregate weapon counts alone do not prove model ownership.
- The three attached Benefictus records resolve both Psionic Cascade firing modes but remain blocked by the source/catalogue melee profile conflict (ALN A1, WS4+, S4 versus catalogue A2, WS3+, S3). Patriarch enhancements that are not present in the pinned base catalogue remain notes or blockers; they are not silently converted into unrelated catalogue selections.
- Achilles Ridgerunner wargear must resolve to the exact pinned options and profiles before that card can become exportable.
- Attached characters such as Benefictus and Biophagus remain separate ALN records where the page marks them as attachments; they must not be double-counted as independent units in the source footer.

## ROSZ export boundary

The complete 2,000-point roster remains **not exportable** while unresolved card or attached-character records remain. The production all-or-nothing gate rejects the full resolution rather than silently dropping those records.

The regression test builds a diagnostic archive from resolution.resolvedUnits, reopens the ROSZ, verifies the Warhammer 40,000 game-system ID and Genestealer Cults root catalogue ID/revision, and compares every exported top-level selection with the exact set of resolver reports marked ready. The verified subset currently contains only the three distinct Goliath Truck cards. The three Benefictus cards are deliberately excluded because, although their Psionic Cascade is resolved, their melee profile remains incompatible with the pinned catalogue. The full-list export path must still reject the unresolved source roster. This diagnostic archive is a verified subset, not the complete submitted army.

## Automated validation

The source-backed fixture and integration tests are in:

- `tests/genestealer-cults-catalogue.integration.test.js`
- `tests/fixtures/aln-genestealer-cults-bio-tibs.html`
- `tests/fixtures/genestealer-cults-11e/`

The integration suite covers the measured footer totals, the 23 parsed roster rows versus 16 independent footer units, faction routing, the pinned root and linked library, the two-profile Benefictus Cascade mapping, the explicit melee-profile blocker, partial ROSZ serialization and full-roster rejection. The focused catalogue pipeline suite passed **49/49 tests**: [run #51939791129](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51939791129). The complete branch suite passed **344/344 tests, 0 failures**: [run #51940069813](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51940069813), on test commit [1f992ba](https://github.com/sanpoku/aln-yellowscribe-converter/commit/1f992ba243ba6ea0d4d831fb4c5155b6226c2e6a).

## Remaining scope

This report covers one public ALN list, not the complete Genestealer Cults datasheet, detachment, enhancement or equipment option space. Genestealer Cults remains **In progress** pending broader source coverage and resolution of the model-level equipment allocations. No manual YellowScribe or Tabletop Simulator acceptance is claimed.
