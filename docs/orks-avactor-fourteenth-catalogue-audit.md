# Orks fourteenth public roster: Avactor

## Source and pinned catalogue

- Public ALN list: [Orks : Test by Avactor](https://40k.armylistnetwork.com/liste-2042536-test.html)
- Source author: Avactor.
- Public page modification date: **17 August**; the page does not display a year.
- Page heading: **2,000 points**. Actual ALN footer: **2,000 points / 90 models / 22 units**.
- Parser result: **22 separate card records / 90 models**.
- Archived source: `tests/fixtures/aln-orks-avactor-2042536-test-v11.html`; provenance is recorded in `tests/fixtures/ALN-SOURCES.md`.
- Pinned catalogue: `tests/fixtures/orks-11e/Orks.cat` and `Warhammer 40,000.gst`, release `bsdata-v1.6.2`, root `Xenos - Orks`, revision 10602.

The ALN page title is simply "Test"; it is not used as a catalogue identity. The parser expands the repeated-copy markers into separate cards: three Boyz, three Kamions, two Kommandos, three Motards de guerre, three Boosta-Klasta Kustom and two Mekadakka de gros mek. It preserves all 90 models and the named Boss Nob, Fouettard and Squighog Nob equipment blocks.

The source totals and unit point values are metadata only. They are never used as catalogue costs or written into ROSZ.

## Resolver outcome

**0 of 22 cards are ready. Nineteen cards match a candidate catalogue unit root; three cards have no selectable catalogue route.** All source cards, repeated copies and named model blocks remain preserved.

The exact missing root is `Kustom Boosta-blasta` for each of the three Boosta-Klasta Kustom cards. The resolver identifies the translated candidate name but still marks all three cards `unit_not_found` because the pinned catalogue does not expose a matching top-level selectable entry. The three cards are not substituted with Warbuggies or another visually similar vehicle.

| ALN card | Catalogue route | Ready | Verified blocker |
|---|---|---:|---|
| Wazdakka Gutsmek | Wazdakka Gutsmek | 0 | Masse filante et flammes d'échappement has no matching selectable equipment option. The source Warlord marker is preserved. |
| Boss Snikrot | Boss Snikrot | 0 | Kalibr' and Crocs de Mork have no matching selectable catalogue options in this source loadout. |
| Mozrog Skragbad | Mozrog Skragbad | 0 | Source T8/W8 differs from pinned catalogue T9/W10. Fuzi kikogn', Étripeur and Mâchoires de Gros Krok' remain unmatched. |
| Boyz (10), copy 1 | Boyz | 0 | Boss Nob W2 versus catalogue Nob W3; named model equipment cannot be assigned uniquely; Lance-rokettes profile conflicts with Rokkit Launcha; Kikoup' has no matching option. |
| Boyz (10), copy 2 | Boyz | 0 | Same source Boss Nob W2/W3 conflict and separate named-model loadout blocker; Lance-rokettes profile conflict and Kikoup' option mismatch remain. |
| Boyz (10), copy 3 | Boyz | 0 | Same source Boss Nob W2/W3 conflict, named model ownership blocker and equipment mismatches. |
| Kamion, copy 1 | Trukk | 0 | Gros fling' conflicts with Dual Big Shoota; Roues kloutées conflicts with Spiked Ram; Boule kikass' has no selectable option. |
| Kamion, copy 2 | Trukk | 0 | Same three independent equipment conflicts as the other Kamion copies. |
| Kamion, copy 3 | Trukk | 0 | Same three independent equipment conflicts as the other Kamion copies. |
| Gretchins avec Fouettard (11) | Gretchin | 0 | Source Gretchins T2/Sv7+/OC2 versus catalogue T2/Sv6+/OC1. Fouettard has no unique selectable model match; Pétoire and Arme de corps à corps are not selectable model equipment options. |
| Kommandos (10), copy 1 | Kommandos | 0 | Boss Nob W2 versus catalogue Nob W3; Krameur conflicts with Burna; Lance-rokettes has no match; Kikoup' conflicts with Choppas; Bélié conflicts with Breacha Ram; Grot-leurr' and Squig-bombe have no selectable match; Kalibr' has two possible parents. |
| Kommandos (10), copy 2 | Kommandos | 0 | Same Boss Nob W2/W3 profile conflict, weapon mismatches and two-parent Kalibr' ambiguity; preserved as a distinct copy. |
| Boyz sur Squigliers (8) | Squighog Boyz | 0 | Source T7 versus catalogue T6 for seven ordinary riders and the named Nob sur Squig Krazeur. The named Nob equipment block remains unresolved. |
| Motards de guerre (3), copy 1 | Warbikers | 0 | Dakkafling' jumelé, Arme de corps à corps and Gros kikoup' do not resolve to selectable Warbiker equipment. The two ordinary riders and named Boss Nob remain a mixed unit. |
| Motards de guerre (3), copy 2 | Warbikers | 0 | Same equipment blockers as the other Motards de guerre copies. |
| Motards de guerre (3), copy 3 | Warbikers | 0 | Same equipment blockers as the other Motards de guerre copies. |
| Motoch'nill' | Wartrakks | 0 | Fling' kustom profile conflicts with Kustom shoota; Kikoup's has no matching selectable option. |
| Boosta-Klasta Kustom, copy 1 | Kustom Boosta-blasta candidate | 0 | The mapped candidate is not an available top-level selection in the pinned Orks catalogue; resolver reports `unit_not_found`. |
| Boosta-Klasta Kustom, copy 2 | Kustom Boosta-blasta candidate | 0 | Same missing selectable root as the other copies. |
| Boosta-Klasta Kustom, copy 3 | Kustom Boosta-blasta candidate | 0 | Same missing selectable root as the other copies. |
| Mekadakka de gros mek, copy 1 | Big Mek Dakkarig | 0 | Canon Blitz profile conflicts with the named Blitzkannon option. |
| Mekadakka de gros mek, copy 2 | Big Mek Dakkarig | 0 | Same Canon Blitz / Blitzkannon profile mismatch; retained as a distinct repeated card. |

## Exact source model composition retained

- **Wazdakka Gutsmek:** the `[Seigneur de Guerre]` annotation is retained and marks the source card as Warlord.
- **Boyz (3 copies):** each card contains nine Boyz and one Boss Nob. Each Boss Nob's Kalibr', Arme kombinée, Lance-rokettes kombiné and Gros kikoup' remain in a separate named .figs block.
- **Kommandos (2 copies):** each card contains nine Kommandos and one Boss Nob, with the Boss Nob Kalibr' / Gros kikoup' equipment kept separate.
- **Gretchins avec Fouettard:** ten Gretchins plus one named Fouettard. The named model's Kalibr' / Klak'grot equipment stays attached to its own model block.
- **Boyz sur Squigliers (8):** seven riders plus one named Nob sur Squig Krazeur. The Nob's Kalibr', Gros kikoup' and Mâchoires de Squiglier remain grouped under that model.
- **Motards de guerre (3 copies):** each card contains two ordinary Motards and one Boss Nob. The Boss Nob's Dakkafling' jumelé / Arme de corps à corps / Gros kikoup' are preserved separately from the two ordinary riders.
- **Boosta-Klasta Kustom (3 copies):** all three vehicle cards remain separate despite the missing exact catalogue root.
- **Mekadakka de gros mek (2 copies):** both cards remain distinct and preserve Canon Blitz, Lance-rokettes and Pieds kikraz’.

The converter does not deduplicate repeated cards, move Boss Nob or Fouettard equipment to ordinary models, or allocate equipment by arithmetic inference.

## Exact source/catalogue evidence

- **Wazdakka:** exact Wazdakka root, but Masse filante et flammes d'échappement has no selectable catalogue option. The source's Warlord marker remains attached to the parsed source card.
- **Boss Snikrot:** Kalibr' and Crocs de Mork are not selectable options on the exact candidate datasheet; translated names alone do not prove a legal mapping.
- **Mozrog:** source T8/W8 versus catalogue T9/W10; the three named source weapons do not map to selectable model equipment.
- **Boyz / Kommandos:** each named Boss Nob has W2 versus catalogue Nob W3. The converter keeps each Boss Nob's equipment block intact and does not reassign the weapons to one of the ordinary squad members.
- **Gretchins:** source Sv7+/OC2 versus catalogue Sv6+/OC1. Fouettard is not silently aliased to an unavailable Runtherd child.
- **Squighog Boyz:** the source uses T7 for both rider profiles while pinned catalogue rider profiles use T6. Both ordinary riders and the Nob remain blocked.
- **Warbikers:** source equipment entries have no matching selectable options; no Dakkafling' or melee equipment is forced through a translated-name alias.
- **Wartrakks:** Fling' kustom conflicts with the candidate Kustom shoota profile, while Kikoup's has no selectable match.
- **Kustom Boosta-blasta:** the translated unit candidate is missing as a top-level unit entry; the three cards remain `unit_not_found`.
- **Big Mek Dakkarig:** Canon Blitz source profile conflicts with Blitzkannon. Both Mekadakka cards remain blocked rather than inheriting the candidate by name.

No discrepancy above is hidden by a translated-name alias, and no ambiguous model bearer or unit parent is forced.

## Point-free ROSZ boundary

The complete 22-card roster is rejected by `buildResolvedRosterArchiveFromResolution` because **zero cards are ready**. No partial diagnostic ROSZ is emitted. The source footer's 2,000 points is metadata only and is never serialized into ROSZ.

The permanent integration tests explicitly verify that the complete roster cannot be exported when no verified selection exists. They do not claim a partial export, complete export, or manual YellowScribe / Tabletop Simulator acceptance.

## Permanent regression coverage

- `tests/orks-avactor-fourteenth-parser.integration.test.js` locks the 2,000-point footer, 22 card records / 90 models, all repeated-copy expansions, Wazdakka's Warlord tag, the two-model compositions and the named Boss Nob/Fouettard/Squighog equipment blocks.
- `tests/orks-avactor-fourteenth-resolver.integration.test.js` locks the 19/22 candidate-root result, the three Boosta-Klasta missing roots, the major model-profile conflicts, equipment mismatches, and the zero-ready export gate.

## Validation

- Converter suite: [workflow #52980129252](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52980129252), **567 passed / 0 failed / 0 skipped** on the initial permanent-test head.
- Independent faction catalogue audit: [workflow #52980129208](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52980129208), **success** on that same head.
- PR [#41](https://github.com/sanpoku/aln-yellowscribe-converter/pull/41) is an open draft stacked on PR #40's `codex/orks-bobshink-thirteenth-source` branch. Merge order remains **PR #32 → PR #34 → PR #36 → PR #37 → PR #38 → PR #39 → PR #40 → PR #41**.
- No merge to `main`, production deployment or manual YellowScribe/TTS acceptance has occurred.

Orks remains **In progress**. This fourteenth public source adds 22 parser/resolver regression cards and confirms three more missing Kustom Boosta-blasta roots, but no selection is export-ready and faction coverage is not complete.
