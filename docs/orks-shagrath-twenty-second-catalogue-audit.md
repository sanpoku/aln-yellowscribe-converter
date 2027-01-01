# Shagrath twenty-second Orks source: catalogue audit

## Source and provenance

- Public ALN list: [Orks : V11 by Shagrath](https://40k.armylistnetwork.com/liste-2026204-v11.html).
- Author shown by the page: Shagrath.
- Page modification date: 17 June (year not displayed).
- Captured: 1 January 2027.
- ALN footer: **2,000 points / 71 models / 17 units**.
- Physical card rows: **17**, each retained as an independent selection.
- Archived source: `tests/fixtures/aln-orks-shagrath-2026204-v11.html`.
- Licence notice: ALN CC BY-NC-SA 3.0; source URL, author and capture metadata are recorded in `tests/fixtures/ALN-SOURCES.md`.

The parser preserves the two-model Ghazghkull Thraka selection as distinct Ghazghkull and Makari profiles, as well as three separate Boss Dresseur cards, three Boyz Alpagueurs cards and three Kariol' Kitu cards. The source points are retained as metadata only and are never written to ROSZ.

## Pinned catalogue

- Root: `Xenos - Orks`.
- Catalogue ID: `a55f-b7b3-6c65-a05f`.
- Catalogue revision: `10602`.
- Fixture inputs: `tests/fixtures/orks-11e/Orks.cat` and `Warhammer 40,000.gst`.

## Parser verification

The permanent parser regression verifies:

- Exact title, ALN footer total, 17 selections and 71 models.
- The exact physical-card order and separate repeated selections.
- Ghazghkull Thraka + Makari as a two-model composition.
- The [Seigneur de Guerre] label.
- Boyz composition: nine Boyz plus one Boss Nob, with the named Boss Nob's four equipment items preserved.
- Three separate ten-model Boyz Alpagueurs cards, each retaining nine Beast Snagga Boyz and one named Nob Alpagueur.
- Gretchins (11), Nobz (5) and Boyz sur Squigliers (4).

Parser test: `tests/orks-shagrath-twenty-second-parser.integration.test.js`.

## Resolver result

**0 of 17 selections are ready.** Thirteen selections have a candidate top-level catalogue root but remain blocked. Four selections are unresolved at the root level.

| ALN selection | Candidate catalogue entry | Result |
|---|---|---|
| Ghazghkull Thraka (2) | Ghazghkull Thraka | Blocked |
| Wazdakka Gutsmek | Wazdakka Gutsmek | Blocked |
| Boss Dresseur (three cards) | Beastboss | All three blocked |
| Boss Dresseur sur Squigosaure | Beastboss on Squigosaur | Blocked |
| Boyz (10) | Boyz | Blocked |
| Boyz Alpagueurs (three cards) | Beast Snagga Boyz | All three blocked |
| Gretchins (11) | Gretchin | Blocked |
| Nobz (5) | Nobz | Blocked |
| Boyz sur Squigliers (4) | Squighog Boyz | Blocked |
| Kariol' Kitu (three cards) | No unique root | `unit_not_found` |
| Chariot d'guerre | No unique root | `unit_not_found` |

### Exact blockers

**Ghazghkull Thraka + Makari.** The source Ghazghkull profile is M5 / T6 / Sv2+ / W10 / 4++, while the pinned catalogue profile is M8" / T10 / Sv2+ / W16 / 4+. Makari has no unique selectable child-model match. `Kipik de Makari`, `Rugissement de Mork` and `Pince de Gork` remain unmatched; the unit's source model count cannot be reconstructed from catalogue selections.

**Wazdakka Gutsmek.** The ALN inventory includes `Masse filante et flammes d'échappement`, which has no exact selectable catalogue equipment match. The existing catalogue choices are not substituted based on a translated name alone.

**Boss Dresseur (three separate cards).** Each ALN profile has T5 / Sv4+ / W6 / 5++, while the Beastboss catalogue profile has T6 / Sv4+ / W6 / 5+. The source equipment rows `Fling'`, `Kikoup' de Dresseur` and `Pince d'Alpagueur` do not resolve to a unique model equipment loadout. All three cards remain independently blocked; repetition does not permit the same uncertain match to be assumed three times.

**Boss Dresseur sur Squigosaure.** The source has T8 / W8 / 5++, while the candidate catalogue profile has T9 / W10 / 5++. `Kalibr'`, `Kikoup' de Dresseur` and `Mâchoires de Squigosaure` also remain unmatched, and the enhancement is not resolved.

**Boyz (10).** The source split is nine ordinary Boyz plus one Boss Nob. The Boss Nob source W2 conflicts with catalogue W3. Its named `Fling' kustom`, `Kalibr'`, `Gros kikoup'` and `Pince énergetik'` equipment do not establish a unique catalogue model loadout. The ordinary `Kikoup'` row remains unmatched, and only nine ordinary models can be assigned while the Boss Nob is unresolved; this fails the catalogue Models group's minimum of ten.

**Boyz Alpagueurs (three ten-model cards).** Each source card splits into nine Beast Snagga Boyz and one Nob Alpagueur. No unique child model matches Nob Alpagueur, so its `Kalibr'` / `Sékateur énergétik'` equipment remains unresolved. The ordinary Beast Snagga Boy `Kikoup'` also has no exact catalogue option. The catalogue's minimum-ten group remains unsatisfied by the nine resolved ordinary models. All three copies remain blocked; no cross-card inference is used.

**Gretchins (11).** The source profile Sv7+ / OC2 conflicts with catalogue Sv6+ / OC1. `Pétoire` and `Arme de corps à corps` have no exact catalogue equipment options.

**Nobz (5).** The source Nob profile W2 conflicts with catalogue W3. `Kalibr'`, `Gros kikoup'` and `Pince énergetik'` remain unmatched against the pinned catalogue choices.

**Boyz sur Squigliers (4).** The source profile for both rider types has T7, while the catalogue has T6. The named Nob sur Squig Krazeur composition and equipment, plus the unit-level rows `Armes de grot de selle`, `Kipik'`, `Mâchoires de Squiglier` and `Squig-bombe`, do not produce a unique legal catalogue loadout.

**Kariol' Kitu (three cards) and Chariot d'guerre.** Each returns `unit_not_found`: there is no unique selectable top-level entry in the pinned Orks root. No lookalike vehicle or monster is selected as a substitute.

## Export boundary

- Candidate root matches: **13 / 17**.
- Full ready selections: **0 / 17**.
- Approved models: **0 / 71**.
- Complete roster export: **rejected**.
- Diagnostic partial ROSZ: **not generated**, because no selection is approved.
- No costs or ALN points are serialized.

Resolver test: `tests/orks-shagrath-twenty-second-resolver.integration.test.js`. It asserts 13 matched-but-blocked reports, four exact `unit_not_found` reports, no report with `ready === true`, and an empty `resolvedUnits` array.

## CI validation

Validated code/test commit: `5ff51a7b402e8a5602bde8ed617101368544a284`.

- Converter workflow [#53205649753](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53205649753): **590/590 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit [#53205649737](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53205649737): **success**.

The ROSZ absence checks were hardened after this source audit: they now reject any `<cost` element and explicit points-total attributes without relying on incorrectly double-escaped regular expressions. The corrected resolver test and the full suite passed on the commit above.

This is a fixture-specific result, not a declaration that the Orks faction is complete. It does not establish manual YellowScribe or Tabletop Simulator acceptance.
