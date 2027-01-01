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

**13 of 18 selections are ready; 5 remain blocked.** The thirteen verified selections contain **65 models**:

- Nazdreg: 1.
- Bizarboy → Weirdboy: 1.
- Groboss → Bigboss: 1. Its `[Marée Verte] M’as-tu-vu Féroce` enhancement remains an explicit unmatched-enhancement issue/warning, but is non-blocking for the exact core unit loadout. The test asserts that this warning remains visible.
- Médiko → Painboy: 1.
- Boyz: all 3 separate ten-model cards are ready. Each retains nine ordinary Boy models and one Boss Nob.
- Frimeurs → Flash Gitz: 10.
- Gretchins → Gretchin: 10.
- Méganobz → Meganobz: 6.
- Motards de guerre → Warbikers: 3.
- Motoch'nill' → Wartrakks: 1.
- Kanonnière → Gunwagon: 1.

### Boyz: exact Kombi-rokkit profiles and guarded model allocation

The three Boyz cards were unlocked through source-backed equipment evidence, without adding a global model or weapon shortcut.

The ALN `Kombi-rokette` source has two firing profiles that match the pinned catalogue `Kombi-rokkit` options exactly:

| ALN profile | Catalogue profile | Characteristics |
|---|---|---|
| `Kombi-rokette - Rokette Kikass` | `➤ Kombi-rokkit - Busta Rokkit` | 24" / A1 / BS5+ / S10 / AP-2 / D3 |
| `Kombi-rokette - Fling'` | `➤ Kombi-rokkit - Shoota` | 18" / A2 / BS5+ / S4 / AP0 / D1; Rapid Fire 1 and Lethal Hits |

The Boss Nob's separately named `Kikoup' kustom` maps to `Kustom Choppa`. The two named Nob selections share one catalogue option group; the `Kombi-rokkit` and `Kustom Choppa` candidates intersect on the single composite parent `Kombi-rokkit, Kustom Choppa`. The resolver therefore selects that exact parent rather than choosing among similarly named bundles.

The aggregate ALN `Fling'` count is **8**, while the card contains **9 Boy models + 1 Boss Nob** and the named Nob loadout explicitly contains `Kombi-rokette` + `Kikoup' kustom`. A second, narrowly scoped conditional assignment routes the eight Fling' selections to ordinary Boy models only when all of those facts match: unit size 10, eight Fling' selections, exact 9+1 model breakdown and the exact named Boss Nob equipment block. It is separate from the pre-existing nine-Fling' Bilhobbit rule; it does not create a static or faction-wide Fling' bearer assignment. Each of the three source Boyz cards now resolves with 9 Boy / 1 Nob, eight Shootas assigned to Boy models, and the Nob's two-item Kombi-rokkit/Kustom Choppa parent preserved.

### Remaining five blocked selections

The **5 blocked selections** contain **19 models**:

| ALN selection | Candidate catalogue route | Exact blocker retained |
|---|---|---|
| Gros Mek | Big Mek | `Tracto-klateur` has no matching selectable catalogue equipment option. |
| Kamion (2 separate cards) | Trukk | Each vehicle selection retains an unmatched `Lance-rokettes` option. Both reports remain separate. |
| Kass'Tanks | Tankbustas | The catalogue Wargear 2 group receives two selections for the single Boss Nob. The resolver cannot safely split the Nob and the group's maximum of one option is exceeded. |
| Nobz | Nobz | `Kombi-rokette` is unmatched; `Krazeuze Kustom` is ambiguous among three catalogue parents; the catalogue's maximum of two selections for `Kustom Big Shoota, Kustom Choppa` is exceeded by eight selections. |

No new equipment aliases or model-allocation shortcuts were added for these five blocked selections. The exact Boyz profile mappings remain unit-scoped, and the Fling' allocation requires the exact source composition and named Nob loadout.

## Export and validation boundary

- Complete 18-selection roster export: **rejected** because five selections remain blocked.
- Diagnostic partial ROSZ: generated from exactly the **13 resolver-approved selections**. The integration test reopens the archive and verifies the single Orks force, pinned catalogue ID/revision, and exactly 13 serialized selections.
- The XML is checked for absence of `cost` nodes, `pts` cost names and roster/unit point-total fields. ALN's 1,995-point footer remains source metadata only and is not serialized.
- Manual YellowScribe and Tabletop Simulator import: **not performed**; final downstream acceptance remains deferred until faction coverage is complete.

Validation on code/test commit `de446f6db2dc7a47c6f1f7c7fd8352a079ecebc3`:

- Converter suite: **581/581 passed, 0 failed, 0 skipped**, workflow [#53138882998](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53138882998).
- Independent faction catalogue audit: succeeded, workflow [#53138883302](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53138883302).

PR [#45](https://github.com/sanpoku/aln-yellowscribe-converter/pull/45) remains a draft stacked after PR #44. This is the **eighteenth pure public Orks source** in the coverage series, not a declaration that the Orks faction is complete.
