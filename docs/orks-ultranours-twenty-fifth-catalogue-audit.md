# UltraNours twenty-fifth Orks source: catalogue audit

## Source and provenance

- Public ALN list: [Orks : V11 by UltraNours](https://40k.armylistnetwork.com/liste-2023281-v11.html).
- Author shown by the page: UltraNours.
- Page modification date: 11 June (year not displayed).
- Captured: 2 January 2027.
- Heading: **2,000 points**.
- Actual ALN footer: **600 points / 35 models / 7 units**, with **1,400 points remaining**.
- Physical card rows: **7**, all retained independently.
- Archived source: `tests/fixtures/aln-orks-ultranours-2023281-v11.html`.
- Licence notice: ALN CC BY-NC-SA 3.0; source URL, author and capture metadata are recorded in `tests/fixtures/ALN-SOURCES.md`.

The title/footer difference is real source metadata and a parser warning. It is not treated as an instruction to fabricate the other 1,400 points. The list is a seven-card / 35-model source sample, not a complete 2,000-point roster.

## Pinned catalogue

- Root: `Xenos - Orks`.
- Catalogue ID: `a55f-b7b3-6c65-a05f`.
- Catalogue revision: `10602`.
- Fixture inputs: `tests/fixtures/orks-11e/Orks.cat` and `Warhammer 40,000.gst`.

## Parser verification

The permanent parser regression verifies:

- Exact title and footer total (2,000-point title / 600-point footer).
- The mismatch warning contains both 2,000 and 600.
- Seven physical selections / 35 models.
- Exact normalized card sequence: Mozrog Skragbad; Zodgrod Wortsnagga; two Boss de Guerre; two Boyz; Gretchins avec Fouettard.
- Two separate Boss de Guerre cards, with the second retaining `[Plus de Dakka !] Tromblon Ratich'`.
- Two separate ten-model Boyz cards, each split into nine Boyz and one Boss Nob; the second retains `[Plus de Dakka !] Fling' Kitu Kibrill'`.
- Boss Nob equipment remains named and assigned to that model.
- Gretchins avec Fouettard (11) remains ten Gretchins plus one Fouettard, with the Fouettard's Kalibr' and Klak'grot equipment retained.

Parser test: `tests/orks-ultranours-twenty-fifth-parser.integration.test.js`.

## Resolver result

**1 of 7 selections ready; 1 of 35 source models approved.** All seven have a candidate root in the pinned catalogue; six remain blocked.

| ALN selection | Candidate catalogue entry | Models resolved | Result |
|---|---|---:|---|
| Mozrog Skragbad | Mozrog Skragbad | 0 | Blocked: model profile and three weapon options |
| Zodgrod Wortsnagga | Zodgrod Wortsnagga | 1 | **Ready** |
| Boss de Guerre (first card) | Warboss | 0 | Blocked: profile and two equipment options |
| Boss de Guerre (second card) | Warboss | 0 | Blocked: same profile/equipment conflicts plus unmatched enhancement |
| Boyz (first card, 10 models) | Boyz | 9 | Blocked: Boss Nob profile/equipment; Models minimum fails at nine |
| Boyz (second card, 10 models) | Boyz | 9 | Blocked: same profile/equipment; Models minimum fails at nine; ambiguous enhancement |
| Gretchins avec Fouettard (11) | Gretchin | 0 | Blocked: Gretchin profile mismatch and unresolved Fouettard child/equipment |

### Exact blockers

**Mozrog Skragbad.** The source profile is M10 / T8 / Sv3+ / W8 / 4++, while the pinned catalogue model is M10" / T9 / Sv3+ / W10 / 4+. The ALN options `Fuzi kikogn'`, `Étripeur` and `Mâchoires de Gros Krok'` have no matching catalogue model equipment options. The resolver cannot reconcile the resulting model count, so the character is not exported.

**Zodgrod Wortsnagga.** The root, one model and equipment resolve exactly. This is the only ready selection and contributes exactly one approved model.

**Boss de Guerre (two cards).** Both ALN profiles are M6 / T5 / Sv4+ / W6 / 5++, while the candidate catalogue Warboss is M6" / T6 / Sv4+ / W6 / 5+. Both cards also carry `Fling' kustom` and `Kikoup' kustom`, neither of which has an exact catalogue equipment option. The second card additionally carries `[Plus de Dakka !] Tromblon Ratich'`, which does not resolve to a unique catalogue enhancement. The two physical cards remain separate and blocked.

**Boyz (two ten-model cards).** Each card contains nine ordinary Boyz and one named Boss Nob. The Boss Nob source profile has W2, compared with W3 in the catalogue. The named Boss Nob equipment has no unique catalogue model bearer, and the ordinary Boy equipment option also remains unmatched. Only nine Boy models can be resolved on each card, failing the catalogue Models group minimum of ten. The second card's `[Plus de Dakka !] Fling' Kitu Kibrill'` is additionally flagged as ambiguous. Neither enhancement nor loadout is assigned to an inferred model.

**Gretchins avec Fouettard (11).** The source Gretchins profile is M6 / T2 / Sv7+ / W1 / LD8+ / OC2; the pinned catalogue Gretchin is M6" / T2 / Sv6+ / W1 / LD8+ / OC1. The source composition is ten Gretchins plus one Fouettard. The resolver has no unique catalogue child-model match for Fouettard, cannot assign its named Kalibr' / Klak'grot equipment uniquely, and reports further unmatched equipment options. The unit remains blocked.

## ROSZ export gate

- Candidate root matches: **7 / 7**.
- Ready selections: **1 / 7**.
- Approved models: **1 / 35**.
- Complete seven-card roster: **rejected**.
- Diagnostic partial ROSZ: exactly **one selection, Zodgrod Wortsnagga**.
- Serializer regression reopens the archive and rejects any `<cost` element, `name="pts"` field or `pointsTotal` / `totalPoints` / `rosterPoints` attribute.
- ALN title and footer point values are not serialized into the archive.

Resolver test: `tests/orks-ultranours-twenty-fifth-resolver.integration.test.js`. It asserts the exact ready set, six exact blocked reports, seven candidate-root matches, one approved model and the point-free archive boundary.

## CI validation

Validated code/test commit: `1dcbe25ee3c20c3519c82c69b5cc1e3bf033ab89`.

- Converter workflow [#53215333802](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53215333802): **596/596 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit [#53215333776](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53215333776): **success**.

The first converter run exposed one test-only naming assumption: the parser normalizes unit names without the count suffix. The regression was corrected to assert normalized names and retain the count as the separate model-count assertion. No parser or resolver code was modified to make the test pass.

This is a fixture-specific audit. It does not declare the Orks faction complete and does not establish manual YellowScribe or Tabletop Simulator acceptance.
