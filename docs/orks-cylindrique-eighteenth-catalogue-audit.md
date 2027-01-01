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

**15 of 18 selections are ready; 3 remain blocked.** The fifteen verified selections contain **69 models**:

- Nazdreg: 1.
- Bizarboy → Weirdboy: 1.
- Groboss → Bigboss: 1. Its `[Marée Verte] M’as-tu-vu Féroce` enhancement remains an explicit unmatched-enhancement issue/warning, but is non-blocking for the exact core unit loadout. The test asserts that this warning remains visible.
- Médiko → Painboy: 1.
- Boyz: all 3 separate ten-model cards are ready. Each retains nine ordinary Boy models and one Boss Nob.
- Kamion: both separate source selections resolve to Trukk; the repeated `[3X]` card remains distinct and expands to three vehicles.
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

### Kamion: protect raw ALN profiles from unrelated global aliases

Both Kamion selections now resolve to the pinned Trukk entry and pass the complete loadout check. The source's two `Lance-rokettes` firing modes are profile-verified against the Trukk `Rokkit launcha` Blasta and Busta profiles.

The underlying defect was a normalized-key collision in `buildEquipmentProfilesByName`: the faction-wide `Lance-rokettes Kikass` profile alias normalized to the same key as the raw ALN weapon row `Lance-rokettes - Kikass`. The alias belonged to a different source equipment label, but the old builder applied it even when that equipment was not selected on the current card. It overwrote the genuine ALN profile and caused a false profile conflict. The resolver now skips an unrequested profile alias only when a raw ALN profile already occupies the same normalized key. The explicitly selected `Lance-rokettes` alias can still combine both source firing modes, while the unrelated alias can no longer erase source evidence.

A focused regression test reproduces this collision and verifies that the raw Kikass row survives, both selected Rokkit launcha modes remain available, and the Trukk option resolves. The change is generic and is covered across the older Cetac, Kaos and Zinzi roster fixtures as well.
### Remaining three blocked selections

The **3 blocked selections** contain **15 models**:

| ALN selection | Candidate catalogue route | Exact blocker retained |
|---|---|---|
| Gros Mek | Big Mek | The closest catalogue candidate is `Traktor blasta`: A3, BS4+, S6, AP-2, D3+3 and Anti-Fly 2+ match the ALN row, but catalogue range is **24 inches** against the source's **36 inches**. It is not an exact profile and must not be aliased. |
| Kass'Tanks | Tankbustas | The named Boss Nob is explicitly equipped with **two** `Pistolet à rokettes` and **one** `Marteau kikraz`. The pinned Wargear 2 group permits only one option: either `2x Rokkit Pistol`, or the composite `Rokkit Pistol, Smash Hammer` (one pistol plus one hammer). The ALN combination matches neither legal option, so the resolver must not force a composite parent or discard an item. |
| Nobz | Nobz | The exact profiles for `Kombi-rokette`, `Krazeuze Kustom` and `Gros Fling’ Kustom` are now identified as `Kombi-rokkit`, `Kustom Krumpa` and `Kustom Big Shoota`. The two Kombi-rokkit firing modes match the pinned Busta Rokkit/Shoota profiles and the melee/ranged weapon characteristics match their candidates. The parent for `Krazeuze Kustom` remains ambiguous across three composite catalogue bundles because the ALN card has no named Nob carrier or per-model split that determines which parent is selected. Separately, eight Kustom Big Shoota selections exceed the catalogue group's maximum of two. |

**Nobz profile evidence and retained blockers.** The three Nobz equipment aliases are conditional on this exact Cylindrique list fingerprint (`Orks : Ork v11 [2000 points]`, 18 selections / 84 models), so the new aliases do not change the separate Zinzi Nobz source. `Kombi-rokette` maps to `Kombi-rokkit` with both source firing modes verified against the catalogue's Busta Rokkit and Shoota profiles. `Krazeuze Kustom` matches the Kustom Krumpa melee profile, and `Gros Fling’ Kustom` matches Kustom Big Shoota. Despite those exact name/profile candidates, the resolver keeps the card blocked: Kustom Krumpa appears in three parent bundles and the ALN source does not identify a specific Nob loadout or named carrier to choose one safely; eight Kustom Big Shoota selections exceed the pinned catalogue group's maximum of two. The conditional aliases therefore improve diagnostics without weakening parent ambiguity or unit constraints. A full-suite regression test confirms the earlier Zinzi Nobz behavior remains unchanged.

No new equipment aliases or model-allocation shortcuts were added for these three blocked selections. The exact Boyz profile mappings remain unit-scoped, and the Fling' allocation requires the exact source composition and named Nob loadout. Regression assertions now lock down the two misleading near-matches: Traktor blasta's 24-inch range versus the ALN Klateur Trakteur's 36-inch range, and the Kass'Tanks Boss Nob's 2-pistol-plus-hammer loadout versus the catalogue's mutually exclusive Wargear 2 bundles.

## Export and validation boundary

- Complete 18-selection roster export: **rejected** because three selections remain blocked.
- Diagnostic partial ROSZ: generated from exactly the **15 resolver-approved selections**. The integration test reopens the archive and verifies the single Orks force, pinned catalogue ID/revision, and exactly 15 serialized selections.
- The XML is checked for absence of `cost` nodes, `pts` cost names and roster/unit point-total fields. ALN's 1,995-point footer remains source metadata only and is not serialized.
- Manual YellowScribe and Tabletop Simulator import: **not performed**; final downstream acceptance remains deferred until faction coverage is complete.

Validation on code/test commit `7632cbe6801e7c88cc0b5c7fdfab4f6847dd2332`:

- Converter suite: **582/582 passed, 0 failed, 0 skipped**, workflow [#53143646535](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53143646535).
- Independent faction catalogue audit: succeeded, workflow [#53143646531](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53143646531).
- The same validation confirms cross-roster follow-through: Cetac is now 10/15 ready, Zinzi 14/17 ready, and Kaos remains 10/15 with its Kommandos bearer/group blockers intact.

PR [#45](https://github.com/sanpoku/aln-yellowscribe-converter/pull/45) remains a draft stacked after PR #44. This is the **eighteenth pure public Orks source** in the coverage series, not a declaration that the Orks faction is complete.
