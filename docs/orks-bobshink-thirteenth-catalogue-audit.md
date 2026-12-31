# Orks thirteenth public roster: BobShink

## Source and pinned catalogue

- Public ALN list: [Orks : 2000 POINTS by BobShink](https://40k.armylistnetwork.com/liste-1929690-2000_points.html)
- Source author: BobShink.
- Public page modification date: **30 November 2025**.
- Page heading: **2,000 points**. Actual ALN footer: **2,000 points / 73 models / 18 units**.
- Parser result: **18 separate card records / 73 models**.
- Archived source: `tests/fixtures/aln-orks-bobshink-1929690-2000-points-v11.html`; provenance is recorded in `tests/fixtures/ALN-SOURCES.md`.
- Pinned catalogue: `tests/fixtures/orks-11e/Orks.cat` and `Warhammer 40,000.gst`, release `bsdata-v1.6.2`, root `Xenos - Orks`, revision 10602.

The list uses no repeated-copy markers that collapse model rows. The parser preserves both 10-model Boyz cards, both 10-model Boyz Alpagueurs cards and both separate Deff Dread cards. The source totals and unit point values are metadata only; they are never converted into catalogue costs or written into ROSZ.

## Resolver outcome

**0 of 18 cards are ready. Fifteen cards match a candidate catalogue unit root; three named vehicle datasheets are absent from the pinned Orks catalogue.** The source is not a parser failure: all 18 card records and all 73 models are retained, and the resolver reports the exact blockers that prevent selection.

| ALN card | Catalogue route | Ready | Verified blocker |
|---|---|---:|---|
| Mozrog Skragbad | Mozrog Skragbad | 0 | Source T8/W8 differs from pinned catalogue T9/W10. Fuzi kikogn', Étripeur and Mâchoires de Gros Krok' have no matching selectable model equipment options. |
| Boss Dresseur | Beastboss | 0 | Source T5 differs from catalogue T6. Fling', Kikoup' de Dresseur and Pince d'Alpagueur do not resolve to selectable model equipment. |
| Gros Mek en Méga-armure | Big Mek in Mega Armour | 0 | Méga-klateur kustom and Pince énergetik' have no matching selectable equipment options on the candidate model. |
| Mek | Mek | 0 | Méga kalibr' kustom has a profile conflict with Kustom Mega-Slugga; Klé à molett’ has a profile conflict with Mek's Toolz. |
| Boyz (first 10-model card) | Boyz | 0 | Named Boss Nob source W2 versus catalogue Nob W3. The Boss Nob's model-specific loadout cannot be attached to a unique selectable catalogue model; Kikoup' has no matching option. |
| Boyz (second 10-model card) | Boyz | 0 | Same independently preserved Boss Nob W2/W3 conflict and model-specific ownership blocker; Kikoup' remains unmatched. |
| Boyz Alpagueurs (first 10-model card) | Beast Snagga Boyz | 0 | Nob Alpagueur has no unique selectable model match. Its named equipment block cannot be attached safely; Kikoup' has no matching option. |
| Boyz Alpagueurs (second 10-model card) | Beast Snagga Boyz | 0 | Same independently preserved Nob Alpagueur model and equipment blockers. |
| Gretchins (10 + Fouettard) | Gretchin | 0 | Source Gretchin T2/Sv7+/OC2 differs from catalogue T2/Sv6+/OC1. Fouettard has no unique selectable model match; Pétoire grot and Arme de corps à corps have no matching model equipment options. |
| Méganobz (3) | Meganobz | 0 | Fling' kustom has no matching selectable option; Pince énergetik' conflicts with catalogue Power Klaw weapon characteristics. |
| Boyz sur Squigliers (4) | Squighog Boyz | 0 | Source T7 differs from catalogue T6 for both Boyz sur Squigliers and Nob sur Squig Krazeur. Armes de grot de selle, Kipik', Mâchoires de Squiglier and Squig-bombe remain unresolved. |
| Kariol' Kichass' | No selectable root | 0 | No exact Kariol' Kichass' top-level unit entry exists in the pinned Orks catalogue. No Gorkanaut, Battlewagon or other similarly themed unit is substituted. |
| Boit'kitu (3) | Killa Kans | 0 | Source M6/T6 differs from catalogue M8/T7. Fling' de Boit' and Pince de Boit' do not resolve to matching selectable model equipment. |
| Chariot d'guerre | No selectable root | 0 | No exact Chariot d'guerre top-level unit entry exists in the pinned Orks catalogue. It is not substituted with a Trukk or Battlewagon. |
| Dred eud' la Mort (first card) | Deff Dread | 0 | Pince de dread profile conflicts with Dread Klaws; Pieds kikraz’ has no matching selectable option. |
| Dred eud' la Mort (second card) | Deff Dread | 0 | Same profile and selectable-equipment blockers as the separately retained first Deff Dread card. |
| Gorkanaute | No selectable root | 0 | No exact Gorkanaute top-level unit entry exists in the pinned Orks catalogue. No Morkanaut or other large walker is substituted. |
| Kopters d'la Mort (3) | Deffkoptas | 0 | Rokettes de kopter conflicts with Rokkit launcha; Lames kitourn' conflicts with Spinnin' blades; Kalibr' has two possible parent choices and remains ambiguous. |

The three cards without unit roots are therefore exactly **Kariol' Kichass', Chariot d'guerre and Gorkanaute**. Their missing roots are not fixed through a profile-based fallback.

## Exact source model composition retained

- **Two Boyz cards:** each contains nine Boyz and one Boss Nob. The Boss Nob W2 profile and its separate Kalibr' / Gros kikoup' equipment block are preserved independently on each card.
- **Two Boyz Alpagueurs cards:** each contains nine Boyz Alpagueurs and one Nob Alpagueur, with the Nob's Kalibr' / Sékateur énergétik' block kept separate.
- **Gretchins:** ten Gretchins plus one named Fouettard. The named model's Kalibr' / Klak'grot equipment stays attached to its own model block; the ten Gretchins' Pétoire grot and Arme de corps à corps quantities remain separate.
- **Boyz sur Squigliers:** three ordinary riders plus one Nob sur Squig Krazeur, with the Nob's own Kalibr', Gros kikoup' and Mâchoires de Squiglier block retained.
- **Two Deff Dreads:** identical selections are counted as two distinct cards, not deduplicated.
- **Kariol' Kichass', Chariot d'guerre and Gorkanaute:** each remains a distinct source card with its own named equipment and weapon profiles, even though no matching top-level catalogue root is available.

## Important profile and catalogue constraints

- **Mozrog:** ALN reports T8/W8 while the pinned model is T9/W10. Translated names for his weapons do not override the statline and equipment conflicts.
- **Boss Dresseur:** source T5 against catalogue T6 is preserved as a profile mismatch even though the Beastboss root is identified.
- **Mek:** the two equipment aliases are evaluated against numeric profiles. Source Méga kalibr' kustom conflicts with catalogue Kustom Mega-Slugga, and source Klé à molett’ conflicts with catalogue Mek's Toolz. Both remain blocked.
- **Boss Nob:** the two Boyz cards each have a source W2 Nob while the pinned catalogue Nob profile has W3. The named model block and its equipment are not reassigned to an ordinary Boy.
- **Nob Alpagueur:** the candidate Beast Snagga Boyz root does not give the resolver a unique selectable model target for this source-named Nob. The converter does not infer a Nob identity from the French role name.
- **Gretchins:** the source model is Sv7+/OC2, while the catalogue model is Sv6+/OC1. The source Fouettard is not mapped to a standalone Runtherd if that model is not a selectable child of the target unit.
- **Squighog riders:** both source rider profiles use T7 while both pinned catalogue model profiles use T6. Their loadouts remain blocked as well.
- **Killa Kans:** the Boit'kitu source profile is M6/T6 while pinned Killa Kan is M8/T7. A unit-name alias alone cannot make the card ready.
- **Deff Dread:** Pince de dread and Dread Klaws have a numeric profile conflict for these source cards; Pieds kikraz’ is also not a selectable match.
- **Deffkoptas:** Rokettes de kopter and Lames kitourn' do not pass exact profile matching. Kalibr' has two possible catalogue parents and cannot be assigned arbitrarily.
- **Missing large vehicles:** Kariol' Kichass', Chariot d'guerre and Gorkanaute do not have their own selectable unit roots in this pinned catalogue revision. Their source datasheets are not approximated with superficially similar vehicles.

No discrepancy above is hidden by a translated-name alias, and no ambiguous bearer or parent choice is forced.

## Point-free ROSZ boundary

The complete 18-card roster is rejected by `buildResolvedRosterArchiveFromResolution` because **zero cards are ready**. No partial diagnostic ROSZ is emitted. The source footer's 2,000 points remains metadata only and is never serialized into ROSZ.

The permanent integration tests explicitly verify that the complete roster cannot be exported when no verified selection exists. They do not claim a partial export, complete export, or manual YellowScribe / Tabletop Simulator acceptance.

## Permanent regression coverage

- `tests/orks-bobshink-thirteenth-parser.integration.test.js` locks the 2,000-point footer, 18 card records / 73 models, both Boyz and Beast Snagga squads, the Gretchin/Fouettard block, the four-model Squighog composition, both Deff Dreads, and the Kariol' Kichass' / Chariot d'guerre / Gorkanaute / Gorkanaut source payloads.
- `tests/orks-bobshink-thirteenth-resolver.integration.test.js` locks the 15/18 candidate-root result, the three exact missing roots, source/catalogue statline conflicts, named model blockers, equipment profile mismatches, the two-parent Deffkopta ambiguity, and the zero-ready export gate.

## Validation

- Converter suite: [workflow #52978488598](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52978488598), **564 passed / 0 failed / 0 skipped** on the initial permanent-test head.
- Independent faction catalogue audit: [workflow #52978488549](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52978488549), **success** on that same head.
- The latest test-only cleanup removes an irrelevant assertion about a non-public resolver property; its rerun is tracked on the current branch head before the report is finalized.
- PR [#40](https://github.com/sanpoku/aln-yellowscribe-converter/pull/40) is an open draft stacked on PR #39's `codex/orks-fina27-twelfth-source` branch. Merge order remains **PR #32 → PR #34 → PR #36 → PR #37 → PR #38 → PR #39 → PR #40**.
- No merge to `main`, production deployment or manual YellowScribe/TTS acceptance has occurred.

Orks remains **In progress**. This thirteenth public source adds 18 parser/resolver regression cards and three confirmed absent catalogue roots, but no selection is export-ready and faction coverage is not complete.
