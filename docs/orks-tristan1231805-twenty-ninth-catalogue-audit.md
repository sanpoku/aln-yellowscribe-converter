# Tristan1231805 "Ork": twenty-ninth Orks source audit

## Source and parser evidence

Source: [Tristan1231805, Orks : Ork](https://40k.armylistnetwork.com/liste-2119187-ork.html). The source page identifies Tristan1231805 and shows a modification date of **29 December** without stating a year. The fixture was captured on **2 January 2027**. The original ALN CC BY-NC-SA 3.0 notice is retained in the HTML snapshot.

The ALN heading and footer agree: **1,500 points / 89 models / 8 army units**. The page has **15 physical card rows**, which the parser retains as **15 independent source selections / 89 models**. The eight footer units represent the army-level selection count, not the number of printed card rows: named leaders and support characters remain on their own rows. Repeated Boyz, Boss de Guerre, Médiko and Fouettard cards are not merged or discarded.

The parser regression locks:
- 15 physical card rows and 15 parsed selections.
- The exact source order and model counts (1, 20, 1, 1, 20, 1, 1, 20, 1, 10, 1, 5, 3, 1, 3).
- 89 total models and the separate footer fields (1,500 points / 89 models / 8 units).
- Orks faction keyword on every selection.
- Two independent Boyz cards and two independent Boss de Guerre cards, alongside two separate Médiko and Fouettard records.
- Chokboyz model breakdown of four Chokboyz plus one Boss Nob, with the Nob's `Kalibr'` and `Pince énergetik'` kept in the named model equipment block.

Fixture: `tests/fixtures/aln-orks-tristan1231805-2119187-ork.html`.

## Catalogue scope

The resolver uses pinned **Xenos - Orks** catalogue root ID `a55f-b7b3-6c65-a05f`, revision **10602**. All fifteen source cards match a candidate catalogue unit root. The remaining refusals are due to model/equipment constraints, not missing faction routing.

## Resolver result

**10/15 selections ready: 44 of 89 models.** The full fifteen-selection roster is rejected because five cards remain blocked. A diagnostic partial ROSZ is generated from exactly the ten accepted selections / 44 models and checked against the pinned catalogue root/revision. The test verifies there are no `<cost>` elements, no `name="pts"` field, and no roster-total point attributes.

### Accepted selections

1. Ghazghkull Thraka (1).
2. Médiko (first one-model card).
3. Médiko (second one-model card).
4. Gretchins (20 models).
5. Fouettard (first one-model card).
6. Gretchins (10 models).
7. Fouettard (second one-model card).
8. Chokboyz (four Chokboyz and one Boss Nob; five models).
9. Méganobz (three models).
10. Boss de Guerre en Méga-armure (one model).

The accepted model counts add to **44**.

### Five blocked selections

1. **Boyz, first 20-model card:** the source has 19 ordinary Boy models and one Boss Nob. The pinned catalogue caps the ordinary Boy group at 18, and the 19-count `Fling'` entry does not identify an unambiguous bearer. The Nob also carries the source-specific `Fling' kustom`, `Kombi-rokette` and `Pince énergetik'` choices, which do not have a unique model-option assignment.
2. **Boss de Guerre, first card:** the ALN loadout resolves to candidate Warboss options that exceed the catalogue's `Wargear 1` maximum of one selection. The converter does not choose between mutually exclusive alternatives.
3. **Boyz, second 20-model card:** the same 19 Boy + Boss Nob composition exceeds the pinned max-18 Boy constraint; the `Fling'` and Nob equipment allocations remain ambiguous.
4. **Boss de Guerre, second card:** the same conflicting `Wargear 1` choices exceed the maximum of one.
5. **Kopters d'la Mort (three models):** `Lance-rokettes` has no matching catalogue equipment option, while `Kalibr'`, `Kikoup'` and `Lames kitourn'` each have multiple possible composite catalogue parents. No speculative parent bundle is selected.

### Three non-blocking enhancement warnings

The resolver marks three additional enhancement warnings on otherwise accepted selections:
- Gretchins, 20 models: `[Nuée de Minus] Démineurs attitrés`; the physical bearer within the Gretchin unit is not identified.
- Gretchins, 10 models: the same `[Nuée de Minus] Démineurs attitrés` bearer ambiguity.
- Boss de Guerre en Méga-armure: `[Dérouilleurs] Boss à Telatépula` has no matching option in the pinned catalogue.

These warnings do not currently flip the resolver's `ready` flag, so the three cards remain in the approved partial subset. They must not be interpreted as fully faithful enhancement serialization: the warning state is preserved in the resolver report, and dedicated regression assertions ensure these warnings remain visible. Manual YellowScribe/Tabletop Simulator acceptance has not been performed.

## Automated validation

On code/test commit `80a832ff41ceb8a1bf8d90a69be9a2a38497b881`:
- Converter workflow [#53234646677](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53234646677): **604/604 tests passed**, 0 failed.
- Independent faction catalogue audit [#53234646724](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53234646724): succeeded.

PR [#56](https://github.com/sanpoku/aln-yellowscribe-converter/pull/56) remains an open draft stacked after PR #55. No merge was performed. No points or unit costs are written to ROSZ.

## Next step

Keep both 20-model Boyz cards, both Boss de Guerre cards and the Kopters card blocked until the source model/loadout allocations and catalogue constraints can be represented exactly. Keep the three enhancement warnings visible. Continue with a distinct thirtieth pure Orks ALN source; do not broaden another source's aliases to this roster without a matching source fingerprint and profile evidence.
