# Cylindrique le germain eighteenth pure Orks source: catalogue audit

## Source and parser result

- Public ALN list: [Orks : Ork v11 by Cylindrique le germain](https://40k.armylistnetwork.com/liste-2079581-ork_v11.html).
- Source author: Cylindrique le germain.
- Public page modification date: **18 September** (the year is not shown on the page).
- Page title advertises **2,000 points**, while the actual ALN footer records **1,995 points / 84 models / 18 units**. The footer is retained as source metadata and takes precedence over the title label.
- The semantic HTML fixture preserves all **18 displayed card rows / 84 models** as 18 separate selections.
- Archived source: `tests/fixtures/aln-orks-cylindrique-2079581-ork-v11.html`; provenance and ALN CC BY-NC-SA 3.0 attribution are recorded in `tests/fixtures/ALN-SOURCES.md`.
- Permanent parser coverage: `tests/orks-cylindrique-eighteenth-parser.integration.test.js`.
- Permanent resolver and diagnostic ROSZ coverage: `tests/orks-cylindrique-eighteenth-resolver.integration.test.js`.
- Pinned catalogue: `tests/fixtures/orks-11e/Orks.cat`, root `Xenos - Orks`, ID `a55f-b7b3-6c65-a05f`, revision `10602`.

The parser preserves the three separate ten-model Boyz cards, two independent Kamion selections, the six-model Kass'Tanks mixed squad, and the named Boss Nob equipment for all three Boyz cards, Kass'Tanks, and Motards de guerre. No repeated selection is collapsed and no named-model equipment is moved to ordinary models.

## Resolver result

**10 of 18 selections are ready; 8 remain blocked.** The ten verified selections contain **35 models**:

- Nazdreg: 1.
- Bizarboy → Weirdboy: 1.
- Groboss → Bigboss: 1. Its `[Marée Verte] M’as-tu-vu Féroce` enhancement remains an explicit unmatched-enhancement issue/warning, but is non-blocking for the exact core unit loadout. The test asserts that this warning remains visible.
- Médiko → Painboy: 1.
- Frimeurs → Flash Gitz: 10.
- Gretchins → Gretchin: 10.
- Méganobz → Meganobz: 6.
- Motards de guerre → Warbikers: 3.
- Motoch'nill' → Wartrakks: 1.
- Kanonnière → Gunwagon: 1.

The **8 blocked selections** contain **49 models**:

| ALN selection | Candidate catalogue route | Exact blocker retained |
|---|---|---|
| Gros Mek | Big Mek | `Tracto-klateur` has no matching selectable catalogue equipment option. |
| Boyz (3 separate cards) | Boyz | Each ten-model card has an unmatched `Kombi-rokette` on its Nob, an ambiguous `Kikoup' kustom` parent (three candidates), and an aggregate `Fling'` count of 8 that cannot be assigned safely between Nob and Boy models. All three source cards remain distinct and blocked. |
| Kamion (2 separate cards) | Trukk | Each vehicle selection retains an unmatched `Lance-rokettes` option. Both reports remain separate. |
| Kass'Tanks | Tankbustas | The catalogue Wargear 2 group receives two selections for the single Boss Nob. The resolver cannot safely split the Nob and the group's maximum of one option is exceeded. |
| Nobz | Nobz | `Kombi-rokette` is unmatched; `Krazeuze Kustom` is ambiguous among three catalogue parents; the catalogue's maximum of two selections for `Kustom Big Shoota, Kustom Choppa` is exceeded by eight selections. |

No new equipment aliases or model-allocation shortcuts were added to force these cards through. In particular, neither the Boyz' ambiguous aggregate Fling' row nor the Nobz composite parent is guessed.

## Export and validation boundary

- Complete 18-selection roster export: **rejected** because eight selections remain blocked.
- Diagnostic partial ROSZ: generated from exactly the **10 resolver-approved selections**. The integration test reopens the archive and verifies the single Orks force, pinned catalogue ID/revision, and exactly 10 serialized selections.
- The XML is checked for absence of `cost` nodes, `pts` cost names and roster/unit point-total fields. ALN's 1,995-point footer remains source metadata only and is not serialized.
- Manual YellowScribe and Tabletop Simulator import: **not performed**; final downstream acceptance remains deferred until faction coverage is complete.

Validation on code/test commit `5448aab32ecda4e38997b7cb8778d7cfb858c514`:

- Converter suite: **581/581 passed, 0 failed, 0 skipped**, workflow [#53137834669](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53137834669).
- Independent faction catalogue audit: succeeded, workflow [#53137834932](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53137834932).

PR [#45](https://github.com/sanpoku/aln-yellowscribe-converter/pull/45) remains a draft stacked after PR #44. This is the **eighteenth pure public Orks source** in the coverage series, not a declaration that the Orks faction is complete.
