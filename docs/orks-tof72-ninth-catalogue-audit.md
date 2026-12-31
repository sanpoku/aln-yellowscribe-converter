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

**11 of 15 cards are ready; four remain blocked.** This is a source-specific result and does not mean the Orks faction is complete.

| ALN card | Catalogue route | Ready | Verified outcome |
|---|---|---:|---|
| Ghazghkull Thraka | Ghazghkull Thraka | 1 | Exact |
| Nazdreg | Nazdreg | 1 | Exact |
| Boss de Guerre | Warboss | 1 | Exact |
| Groboss | Bigboss | 1 | Exact |
| Boyz | Boyz | 0 | Aggregate Fling' row is ambiguous between Boy and Nob models |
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

The permanent regression files are `tests/orks-tof72-ninth-parser.integration.test.js` and `tests/orks-tof72-ninth-resolver.integration.test.js`. They preserve the 15 cards / 95 models, resolve the 11-card subset, compare selected weapon profiles against the pinned catalogue and reopen the generated partial archive.

## Exact mappings: Killa Kans

The ALN `Boit'kitu` three-model card routes to `Killa Kans`; its model row matches the catalogue `Killa Kan` profile (T7 / W5 / Sv3+ / OC2 / 6++).

The source `Klateur de Boît’` has three firing modes. All three match the selectable catalogue `Kan Blasta` profiles:
- `Ajusté` matches `Kan Blasta - Kill Shot` (A2 / BS4+ / S10 / AP-2 / D3).
- `Bout Portant` matches `Kan Blasta - Point Blank` (A3 / BS N/A / S5 / AP-1 / D1, Torrent and Blast 2).
- `Dakka` matches `Kan Blasta - Dakka` (A4 / BS4+ / S6 / AP-1 / D1, Blast 1, Ignores Cover and Sustained Hits 1).

The source `Pince de Boit'` matches `Kan klaw` (A3 / WS4+ / S8 / AP-2 / D3). The resolver therefore accepts all three models with both catalogue options; this is a full card mapping, not a name-only alias.

## Boyz: deliberately unresolved aggregate Fling'

The card contains nine ordinary Boyz and one Boss Nob. The unit-level `Fling'` row has count 9, but the selectable Shoota option is exposed to both the `Boy` and `Nob` model groups. The ALN aggregate row does not identify its bearer group, so the resolver correctly reports an ambiguity between those two model types.

A temporary global `Fling' → Shoota` / Boy assignment made this one source ready but broke the existing Killmut Boyz regression, where the same aggregate label must remain ambiguous. That experiment was reverted. No generic Boyz assignment is retained: Tof72 stays blocked until a source-specific, composition-aware rule can prove the bearer group without weakening other Boyz lists.

The Boss Nob's separately named `.figs` block remains preserved with `Kombi-karbo` and `Kikoup' kustom`; it is not consumed by the ordinary Boy equipment rows.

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

The full 15-card roster is rejected by `buildResolvedRosterArchiveFromResolution` because four cards remain blocked. A diagnostic partial archive is generated from only the **11 verified selections**. The integration test reopens it with JSZip and Cheerio and checks:
- one embedded `.ros` document and the pinned Orks catalogue ID/revision;
- exactly the 11 selections reported ready by the resolver;
- no `<cost>` nodes, `name="pts"` attributes or roster point totals.

The source footer's 1,930 points is never serialized into ROSZ. The partial archive is not the complete Tof72 army, and no manual YellowScribe import or Tabletop Simulator acceptance is claimed.

## Validation

- Converter suite: [workflow #52959867382](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52959867382), **548 passed / 0 failed / 0 skipped**.
- Independent faction catalogue audit: [workflow #52959867338](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52959867338), **success**.
- Both workflows passed on code/test commit `b58a3b8596b9292afcd971fff1a0631159e128d8`.
- PR [#36](https://github.com/sanpoku/aln-yellowscribe-converter/pull/36) is an open draft stacked on PR #34's `codex/orks-zinzi-eighth-source` branch. Merge order remains **PR #32 → PR #34 → PR #36**.
- No merge to `main`, production deployment or manual YellowScribe/TTS acceptance has occurred.

Orks remains **In progress**. This ninth source adds a verified three-model Killa Kan loadout and a Morkanaut root/profile audit; it does not complete faction-wide coverage.
