# Orks ninth public roster: Tof72

## Source and pinned catalogue

- Public ALN list: [Orks : Liste orks v11 by Tof72](https://40k.armylistnetwork.com/liste-2076480-liste_orks_v11.html)
- Source author: Tof72; the public page displays a modification date of 8 September without a year.
- Page heading: **2,000 points**. Actual ALN footer: **1,930 points / 95 models / 15 unit rows**.
- Parser result: **15 separate card records / 95 models**.
- Archived source: `tests/fixtures/aln-orks-tof72-2076480-v11.html`; provenance is recorded in `tests/fixtures/ALN-SOURCES.md`.
- Pinned catalogue: `tests/fixtures/orks-11e/Orks.cat` and `Warhammer 40,000.gst`, release `bsdata-v1.6.2`, root `Xenos - Orks`, revision 10602.

The source totals are metadata only. They are never used as catalogue costs or written into ROSZ.

## Resolver outcome

**12 of 15 cards are ready; three remain blocked.** This is a source-specific result and does not mean the Orks faction is complete.

| ALN card | Catalogue route | Ready | Verified outcome |
|---|---|---:|---|
| Ghazghkull Thraka | Ghazghkull Thraka | 1 | Exact |
| Nazdreg | Nazdreg | 1 | Exact |
| Boss de Guerre | Warboss | 1 | Exact |
| Groboss | Bigboss | 1 | Exact |
| Boyz | Boyz | 1 | Guarded Fling' assignment matches only this exact 9 Boy + 1 Boss Nob source composition |
| Gretchins (10) | Gretchin | 1 | Exact |
| Gretchins (10) | Gretchin | 1 | Exact |
| Gretchins (10) | Gretchin | 1 | Exact |
| Gretchins (20) | Gretchin | 1 | Exact |
| Gretchins (20) | Gretchin | 1 | Exact |
| Méganobz | Meganobz | 1 | Exact composite equipment |
| Boit'kitu (3) | Killa Kans | 1 | Exact three-model composition and both weapon options |
| Dred eud' la Mort | Deff Dread | 0 | Karbonizeur profile mismatch, ambiguous Gros fling' parent, two Pinces versus one allowed |
| Dred eud' la Mort | Deff Dread | 0 | Same independently preserved blockers |
| Morkanaute | Morkanaut | 0 | Root resolves; Lance-rokettes has one weapon-mode Strength mismatch |

The permanent regression files are `tests/orks-tof72-ninth-parser.integration.test.js` and `tests/orks-tof72-ninth-resolver.integration.test.js`. They preserve the 15 cards / 95 models, resolve the 12-card subset, compare selected weapon profiles against the pinned catalogue and reopen the generated partial archive.

## Exact mappings: Killa Kans

The ALN `Boit'kitu` three-model card routes to `Killa Kans`; its model row matches the catalogue `Killa Kan` profile (T7 / W5 / Sv3+ / OC2 / 6++).

The source `Klateur de Boît’` has three firing modes. All three match the selectable catalogue `Kan Blasta` profiles:
- `Ajusté` matches `Kan Blasta - Kill Shot` (A2 / BS4+ / S10 / AP-2 / D3).
- `Bout Portant` matches `Kan Blasta - Point Blank` (A3 / BS N/A / S5 / AP-1 / D1, Torrent and Blast 2).
- `Dakka` matches `Kan Blasta - Dakka` (A4 / BS4+ / S6 / AP-1 / D1, Blast 1, Ignores Cover and Sustained Hits 1).

The source `Pince de Boit'` matches `Kan klaw` (A3 / WS4+ / S8 / AP-2 / D3). The resolver therefore accepts all three models with both catalogue options; this is a full card mapping, not a name-only alias.

## Boyz: guarded, composition-specific Fling' assignment

The card contains nine ordinary Boyz and one Boss Nob. The unit-level `Fling'` row has count 9; the Boss Nob's separately named `.figs` block records only `Kombi-karbo` and `Kikoup' kustom`. The source therefore proves the nine Fling' belong to the nine ordinary Boyz **only when all of those facts are checked together**.

A temporary global `Fling' → Shoota` / Boy assignment made this source ready but broke the existing Killmut Boyz regression, where the same aggregate label must remain ambiguous. That global rule was removed. It has been replaced with a guarded assignment that applies only when:
- the complete unit has 10 models;
- the aggregate Fling' row count is exactly 9;
- the exact model breakdown is 9 `Boyz` + 1 `Boss Nob`;
- the single named-model equipment block belongs to `Boss Nob` and contains exactly one `Kombi-karbo` and one `Kikoup' kustom`.

The resolver then assigns Fling' to the nine `Boy` models and still validates the Shoota profile and catalogue equipment constraints. Killmut's 19 Boy + 1 Nob / 17 Fling' card does not match these guards and remains ambiguous, as required by its regression test. The rule therefore resolves Tof72 without making a global claim about other Boyz lists. A dedicated integration test also mutates each guard independently (unit model total, aggregate Fling' count, model breakdown and the named Boss Nob equipment block) and verifies that the Fling' row returns to ambiguity whenever any single condition changes; no Shoota allocation is inferred from a near-match.

## Two Deff Dreads: three independent blockers per card

Both one-model Deff Dread cards preserve:
- `Karbonizeur`: source A3 / Torrent / S5 / AP-1 / D1, Blast 1; the selectable catalogue `Skorcha` is A3 / Torrent / S5 / AP0 / D1, Blast 1. AP differs, so the profile-checked alias remains blocked.
- `Gros fling'`: the source profile presents two selectable Big Shoota parent paths. The resolver refuses to choose either parent arbitrarily.
- `Pinces de dread`: the source count is two, while the pinned Deff Dread catalogue's Wargear 3 group permits one `Dread Klaws` selection. The underlying Dread Klaws weapon profile is an exact match; the **count constraint**, not the weapon profile, blocks the card.

Both repeated cards are tested separately and remain blocked. No parent bundle is inferred and no catalogue maximum is relaxed.

## Morkanaut: exact root and five equipment rows, one blocked group

The ALN `Morkanaute` now routes to the exact catalogue `Morkanaut` root and model profile (M9 / T12 / W20 / Sv2+ / 5++ / OC8).

The following source equipment profiles match the Morkanaut's selectable options:
- `Double Gros Fling’` → `Dual Big Shoota`.
- `Méga-klateur kustom` → `Kustom mega-blasta`.
- `Mega-zapeur kustom` → `Kustom mega-zappa`.
- `Pince de Mork` → `Klaw of Mork`.

The grouped `Lance-rokettes` row remains unresolved. Its `Kikass` mode matches the catalogue Rokkit launcha Busta profile, but its `Kiklat'` mode is A2 / BS4+ / **S4** / AP0 / D1, while the catalogue Blasta is A2 / BS4+ / **S5** / AP0 / D1. One mode's exact match cannot justify forcing the other mode into the same selected option. The card remains blocked.

## Point-free partial ROSZ validation

The full 15-card roster is rejected by `buildResolvedRosterArchiveFromResolution` because four cards remain blocked. A diagnostic partial archive is generated from only the **12 verified selections**. The integration test reopens it with JSZip and Cheerio and checks:
- one embedded `.ros` document and the pinned Orks catalogue ID/revision;
- exactly the 12 selections reported ready by the resolver;
- no `<cost>` nodes, `name="pts"` attributes or roster point totals.

The source footer's 1,930 points is never serialized into ROSZ. The partial archive is not the complete Tof72 army, and no manual YellowScribe import or Tabletop Simulator acceptance is claimed.

## Validation

- Converter suite: [workflow #52961712721](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52961712721), **549 passed / 0 failed / 0 skipped**.
- Independent faction catalogue audit: [workflow #52961712716](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52961712716), **success**.
- Both workflows passed on code/test commit `cbe4dfaebff8de60b4c71163ff7e915f5a91f0cb`. This head includes the four near-match guard regressions described above.
- PR [#36](https://github.com/sanpoku/aln-yellowscribe-converter/pull/36) is an open draft stacked on PR #34's `codex/orks-zinzi-eighth-source` branch. Merge order remains **PR #32 → PR #34 → PR #36**.
- No merge to `main`, production deployment or manual YellowScribe/TTS acceptance has occurred.

Orks remains **In progress**. This ninth source adds a verified three-model Killa Kan loadout, a guarded Boyz equipment assignment and a Morkanaut root/profile audit; it does not complete faction-wide coverage.
