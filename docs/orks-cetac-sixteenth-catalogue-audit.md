# Cetac sixteenth pure Orks source: catalogue audit

## Source and parser result

- Public ALN list: [Orks : ORKS 2000 by Cetac](https://40k.armylistnetwork.com/liste-2112171-orks_2000.html).
- Source author: Cetac.
- Page modification date: **23 December** (the year is not shown on the public page).
- Page title advertises **2,000 points**; the actual ALN footer records **1,925 points / 77 models / 15 units**. The footer is retained as source metadata and takes precedence over the title label.
- The semantic HTML fixture preserves **13 displayed unit rows / 77 models**. Two separate `[2X]` markers expand the Kamion and Boit'kitu rows to **15 individual resolver selections / 77 models**.
- Archived source: `tests/fixtures/aln-orks-cetac-2112171-orks-2000-v11.html`; provenance and ALN CC BY-NC-SA 3.0 attribution are recorded in `tests/fixtures/ALN-SOURCES.md`.
- Permanent parser coverage: `tests/orks-cetac-sixteenth-parser.integration.test.js`.
- Permanent resolver and export coverage: `tests/orks-cetac-sixteenth-resolver.integration.test.js`.
- Pinned catalogue: `tests/fixtures/orks-11e/Orks.cat`, root `Xenos - Orks`, ID `a55f-b7b3-6c65-a05f`, revision `10602`.

The parser preserves the two Kamion and two Boit'kitu cards as independent selections. It also retains the 20-model and 10-model Boyz split, the named Boss Nob blocks on both Boyz squads, the Kass'Tanks Boss Nob equipment, and the named Boss Nob equipment on the Motards de guerre card. No repeated card is collapsed and no named-model equipment is redistributed to ordinary models.

## Resolver result

**10 of 15 selections are ready; 5 remain blocked.** The 10 verified selections are:

- Boss de Guerre: 1 Warboss.
- Trike Morkitu: 1 Deffkilla Wartrike.
- Boyz (10): 1 ten-model Boyz selection.
- Kamion: both separate source selections resolve independently to Trukk.
- Frimeurs: 1 Flash Gitz selection; its three Fling' de luxe modes match the pinned Snazzgun modes.
- Kass'Tanks: 1 Tankbustas selection.
- Motards de guerre: 1 Warbikers selection.
- Boit'kitu: both repeated three-model cards resolve independently to Killa Kans; each card retains three Kan Blasta and three Kan klaw selections.

The **7 blocked selections** are:

| ALN selection | Candidate catalogue route | Exact blocker retained |
|---|---|---|
| Gros Mek | Big Mek | `Méga-klateur kustom` has no matching selectable catalogue option for this source profile. The resolver does not force the Kustom mega-blasta candidate. |
| Boyz (20) | Boyz | The named Boss Nob's `Kombi-rokette` has no matching option; `Pince énergetik'` is ambiguous across three parent choices; aggregate `Fling'` is ambiguous between Boy and Nob. |
| Nobz (10) | Nobz | Catalogue group constraints fail: Wargear 1 selections exceed the 10-model count, the Nob split cannot be inferred safely, the Wargear 1 maximum is exceeded, and the Big Choppa unit-level maximum is exceeded. |
| Kopters d'la Mort | Deffkoptas | `Lance-rokettes` is unmatched; `Kalibr'`, `Kikoup'` and `Lames kitourn'` are ambiguous between composite parents. |
| Dred eud' la Mort | Deff Dread | `Karbonizeur` has a weapon-profile conflict with the named Skorcha candidate. The remaining source choices are not silently inferred. |

The full resolution report has **10 ready / 5 blocked** selections. Both Kamion copies and both Boit'kitu copies are independently ready; their exact model counts and both equipment selections are asserted separately.

## Export and validation boundary

- Complete 15-selection roster export: **rejected** because five selections remain blocked.
- Diagnostic partial ROSZ: **generated from exactly the 10 resolver-approved selections**. The test reopens the archive and verifies the single Orks force, pinned catalogue ID/revision, and exactly 10 serialized selections.
- The XML is explicitly checked for absence of `cost` nodes, `pts` cost names and roster/unit point-total fields. ALN's 1,925-point footer is metadata only and is not serialized.
- Manual YellowScribe and Tabletop Simulator import: **not performed**; final downstream acceptance remains deferred until faction coverage is complete.

Validation on PR #43 code/test commit `cc14771f8f3a6dc675f89b384f5d811ec6ac6ae9`:

- Converter suite: **577/577 passed, 0 failed, 0 skipped**, workflow [#53135781913](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53135781913).
- Independent faction catalogue audit: succeeded, workflow [#53135781829](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53135781829).

PR [#43](https://github.com/sanpoku/aln-yellowscribe-converter/pull/43) remains a draft stacked after PR #42. This is the **sixteenth pure public Orks source** in the coverage series, not a declaration that the Orks faction is complete.


## Follow-up resolver validation

The shared profile-alias collision fix on PR #45 now preserves the raw ALN `Lance-rokettes - Kikass` weapon row when an unrelated faction-wide alias normalizes to the same key. Both Cetac Kamion selections now resolve as Trukk, moving this source from **8/15 to 10/15 ready**; the five other blockers remain unchanged. The updated regression is included in converter workflow [#53143646535](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53143646535), **582/582 passed**, with independent catalogue audit [#53143646531](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53143646531) successful on commit `7632cbe6801e7c88cc0b5c7fdfab4f6847dd2332`.
