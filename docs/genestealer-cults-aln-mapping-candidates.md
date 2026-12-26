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

The source fixture is parsed against the measured footer totals and the pinned faction root. The three Goliath Truck records are confirmed ready and are deliberately kept as separate top-level selections.

The faction alias block is scoped to `xenos genestealer cults`. Four character or unit-specific equipment translation groups have been added where the matching catalogue entries are explicit:

| ALN equipment label | Pinned catalogue entry |
|---|---|
| Cascade psionique | Psionic Cascade |
| Arme de corps à corps | Close combat weapon |
| Pistolet Mitrailleur | Autopistol |
| Familier Alchemicus | Alchemicus Familiar |
| Griffes et Serres de Cultiste | Cult claws and talons |
| Serres de Patriarche | Patriarch's claws |

These aliases only normalize names. The resolver still checks model ownership, option constraints and weapon profiles; a translated label is not sufficient to make a card ready.

## Remaining mapping risks

- Acolyte Hybrid units combine a distinct Acolyte Leader with standard Acolyte Hybrids. The ALN equipment summary does not prove which model owns each hand flamer, demolition charge or Cult Icon selection.
- Neophyte Hybrid units list several special weapons alongside a separate Neophyte Leader. Equipment quantities must be assigned to the correct Neophyte models rather than flattened onto the Leader.
- Hybrid Metamorphs similarly require a distinct Metamorph Leader and standard Metamorph model split, with the correct mutation and weapon options preserved.
- Atalan Jackals require a reliable distinction between four ordinary Jackals and the Wolfquad's equipment; aggregate weapon counts alone do not prove model ownership.
- Patriarch enhancements that are not present in the pinned base catalogue remain notes or blockers; they are not silently converted into unrelated catalogue selections.
- Achilles Ridgerunner wargear must resolve to the exact pinned options and profiles before that card can become exportable.
- Attached characters such as Benefictus and Biophagus remain separate ALN records where the page marks them as attachments; they must not be double-counted as independent units in the source footer.

## ROSZ export boundary

The complete 2,000-point roster remains **not exportable** while unresolved card or attached-character records remain. The production all-or-nothing gate rejects the full resolution rather than silently dropping those records.

The new regression test builds a diagnostic archive from `resolution.resolvedUnits`, reopens the `.rosz`, verifies the Warhammer 40,000 game-system ID and Genestealer Cults root catalogue ID/revision, and compares every exported top-level selection with the exact set of resolver reports marked ready. It also checks that all three Goliath Truck cards remain distinct. The full-list export path must still reject the unresolved source roster. This diagnostic archive is a verified subset, not the complete submitted army.

## Automated validation

The source-backed fixture and integration tests are in:

- `tests/genestealer-cults-catalogue.integration.test.js`
- `tests/fixtures/aln-genestealer-cults-bio-tibs.html`
- `tests/fixtures/genestealer-cults-11e/`

The integration suite covers measured footer totals, faction routing, the pinned root and linked library, resolver output, partial ROSZ serialization and full-roster rejection. CI status is recorded in the branch matrix after the current workflow completes.

## Remaining scope

This report covers one public ALN list, not the complete Genestealer Cults datasheet, detachment, enhancement or equipment option space. Genestealer Cults remains **In progress** pending broader source coverage and resolution of the model-level equipment allocations. No manual YellowScribe or Tabletop Simulator acceptance is claimed.
