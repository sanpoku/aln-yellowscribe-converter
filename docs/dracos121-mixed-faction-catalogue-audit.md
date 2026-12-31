# Dracos121 mixed-faction ALN source: Orks and Chaos Knights

## Source and composition

- Public ALN list: [Orks : Meks by Dracos121](https://40k.armylistnetwork.com/liste-1879969-meks.html)
- Source author: Dracos121.
- Public page modification date: **5 September 2025**.
- Actual ALN footer: **3,035 total points / 84 models / 19 unit rows**.
- Faction subtotals shown by ALN: **2,625 Orks points / 410 Chaos Knights points**.
- Parser result: **19 card records / 84 models**.
- Archived source: `tests/fixtures/aln-orks-dracos121-1879969-meks-mixed-faction.html`; provenance is recorded in `tests/fixtures/ALN-SOURCES.md`.

This is a mixed-faction list, not a pure 2,000-point Orks roster. The ALN parser correctly leaves the roster-level faction as `Non spécifiée` and preserves faction identity on each unit card:
- **18 card records** carry the `Orks` faction keyword.
- **1 card record**, `Chevalier Tyran`, carries the `Chevaliers du Chaos` faction keyword.

The parser also preserves repeated entries and named model composition: three separate Mek cards from `[3X] Mek`, two separate Méganobz cards from `[2X] Méganobz (5)`, Ghazghkull plus Makari, Boss Nob and Nob Alpagueur blocks, the Fouettard, and the Nob sur Squig Krazeur equipment block.

The combined 3,035-point total and both faction subtotals are source metadata only. They are never used as catalogue costs or written into ROSZ.

## Resolver boundary and outcome

**0 of 19 cards are ready. The multi-faction resolver creates two separate catalogue groups: 18 Orks selections and one Chaos Knights selection. Sixteen of the 19 cards match a candidate top-level entry in their assigned catalogue; three remain unmatched.**

The permanent integration test calls `resolveAlnMultiFactionCatalogueUnits` with both pinned 11th-edition catalogue packs, rather than evaluating the entire list against Orks alone. It verifies the faction split and source ordering, then retains each group's own root:

- **Orks:** 18 selections route by the explicit `Orks` unit keyword to root `Xenos - Orks`, catalogue ID `a55f-b7b3-6c65-a05f`, revision `10602`. Sixteen match candidate Orks entries. `Gorkanaute` and `Kariol' Kichass'` remain unmatched by the current alias map. Their potential catalogue candidates and source-profile conflicts are detailed below.
- **Chaos Knights:** the single `Chevalier Tyran` selection routes by its explicit `Chevaliers du Chaos` keyword to root `Chaos - Chaos Knights`, catalogue ID `46d8-abc8-ef3a-9f85`, revision `10602`. Its French ALN name does not yet have a verified exact alias to the catalogue entry `Knight Tyrant`, so it remains unmatched with `unit_not_found`. It is not sent to an Orks lookalike.

The three unmatched reports are therefore **one Chaos Knights name mismatch and two Orks candidate-name/profile checks**. Gorkanaut and Kill Rig entries do exist in the pinned catalogue; they remain unresolved because the source names are not yet explicitly routed and the profile evidence is not fully concordant. The other sixteen cards match candidate Orks entries, but none is ready because of unresolved profile, model ownership, equipment, or composition conflicts.

## Source-backed model and equipment blockers

| ALN card | Candidate catalogue route | Verified blocker |
|---|---|---|
| Ghazghkull Thraka (Ghazghkull + Makari) | Ghazghkull Thraka | Source Ghazghkull T6/W10 versus catalogue T10/W16; Makari has no unique model match in the candidate unit, and the Makari-specific equipment cannot be assigned safely. |
| Boss Dresseur | Beastboss | Source T5 versus catalogue T6; Fling', Kikoup' de Dresseur and Pince d'Alpagueur do not resolve to selectable model equipment. |
| Gros Mek en Méga-armure | Big Mek in Mega Armour | Méga-klateur kustom, Arme kombinée, Diskeuz' and Champ de force kustom have no matching selectable equipment options on the candidate model. |
| Mek (three cards) | Mek | Each card retains the source Méga kalibr' kustom versus Kustom Mega-Slugga profile conflict, Klé à molett’ versus Mek's Toolz profile conflict, and unmatched Diskeuz'. |
| Boyz (20) | Boyz | The Boss Nob is W2 versus catalogue Nob W3; the named Boss Nob equipment block has no unique selectable owner; Lance-rokettes conflicts with Rokkit Launcha. |
| Boyz Alpagueurs (20) | Beast Snagga Boyz | Nob Alpagueur has no unique selectable model match; its named equipment owner is unresolved; Fuzi kikogn' and Kikoup' have no matching options. |
| Gretchins (10 + Fouettard) | Gretchin | Source Gretchins T2/Sv7+/OC2 versus catalogue T2/Sv6+/OC1. Fouettard has no unique selectable model match. Pétoire grot and Arme de corps à corps have no matching model equipment options. |
| Méganobz (two five-model cards) | Meganobz | Arme kombinée has no matching option; Diskeuz' profile conflicts with the candidate Killsaw. Both cards remain separate. |
| Boyz sur Squigliers (4) | Squighog Boyz | Source T7 versus catalogue T6 for both ordinary riders and Nob sur Squig Krazeur. Armes de grot de selle, Kipik' and Mâchoires de Squiglier are not selectable matches. |
| Boit'kitu (6) | Killa Kans | Source M6/T6 versus catalogue M8/T7; Lance-rokettes and Pince de Boit' do not resolve to selectable model equipment. |
| Dred eud' la Mort (first card) | Deff Dread | Méga-klateur kustom conflicts with Kustom mega-blasta; Pieds kikraz’ has no matching selectable option. |
| Dred eud' la Mort (second card) | Deff Dread | Pince de dread profile conflicts with Dread Klaws; Pieds kikraz’ has no matching selectable option. |
| Morkanaute | Morkanaut | Source M8 versus catalogue M9; source save 3+/5++ versus catalogue Sv2+/InSv5+. Gros fling' jumelé, Lance-rokettes, Méga-klateur kustom, Mega-zapeur kustom and Pince de Gork have no matching selectable model options. |
| Gorkanaute | Candidate Gorkanaut, not yet routed | Source M8 / T12 / Sv3+/6++ / W20 / LD7+ / OC8 versus catalogue M9" / T12 / Sv2+ / W20 / LD7+ / OC8 / InSv6+; movement and armour-save profiles conflict. |
| Kariol' Kichass' | Candidate Kill Rig, not yet routed | Base unit profile matches, but source Lobeur Lourd D6 attacks differs from catalogue 'Eavy Lobba A3, Lames de scie AP-1 differs from Saw Blades AP-2, and Kanon kipik' includes an additional conditional effect not present in the pinned Stikka Kannon profile. |

The Chaos Knights card is assigned to the Chaos Knights catalogue group using its source faction keyword. Its name remains blocked because the source label `Chevalier Tyran` has no verified exact mapping to `Knight Tyrant`; no lookalike unit or approximate translation is substituted. The two unmatched Orks cards are not labelled as absent catalogue entries: Gorkanaut and Kill Rig are possible candidates, but their profile conflicts above prevent an accepted alias.

## Multi-faction conversion boundary

The parser's `Non spécifiée` roster-level faction is intentional: ALN identifies the faction on each card rather than exposing one reliable roster-wide faction for mixed lists. The multi-faction resolver uses those per-card keywords to route the 18 Orks cards and the one Chaos Knights card into separate catalogue groups. The integration test exercises both real, pinned catalogue packs and verifies that the reports retain the original 19-card source order.

This proves faction routing, but not a ready mixed-faction export. All 19 cards remain blocked: 16 Orks cards match candidate entries but contain unresolved profile, model, equipment or composition issues; Gorkanaut and Kill Rig are identified as possible candidates for the two unmatched Orks labels but are not accepted without profile concordance; and the Chaos Knights card has no verified exact name mapping. Since neither group is fully resolved, the multi-catalogue export gate returns no forces and rejects the complete roster.

## Point-free ROSZ boundary

The complete 19-card roster is rejected by `buildResolvedRosterArchiveFromResolution` because **zero cards are ready across the two catalogue groups**. The multi-faction resolution returns no exportable forces, and no partial diagnostic ROSZ is emitted. The 3,035 total points and the 2,625 / 410 faction subtotals remain ALN source metadata only; they are never serialized as unit or roster costs.

The permanent tests verify that both catalogue groups are used, that every source card retains its own report, and that the full mixed-faction roster is rejected while any card remains unresolved. They do not claim a partial export, a complete mixed-faction export, or manual YellowScribe / Tabletop Simulator acceptance.

## Permanent regression coverage

- `tests/orks-dracos121-fifteenth-parser.integration.test.js` locks the 3,035-point metadata total, 19 cards / 84 models, the 18 Orks versus one Chaos Knights faction split, repeated Mek/Méganobz cards, Ghazghkull/Makari, Boss Nob, Nob Alpagueur, Fouettard and Squighog Nob equipment blocks.
- `tests/orks-dracos121-fifteenth-resolver.integration.test.js` locks the two-root routing result (18 Orks / 1 Chaos Knights), 16 exact candidate matches and three unmatched labels, representative model/profile/equipment blockers, and rejection of the complete mixed-faction export.

## Validation

- Converter suite: [workflow #52982380002](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52982380002), **570 passed / 0 failed / 0 skipped** on commit `94586da4f28522447a562aefc9039e1a23dcd010`.
- Independent faction catalogue audit: [workflow #52982380160](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52982380160), **success** on the same commit.
- PR [#42](https://github.com/sanpoku/aln-yellowscribe-converter/pull/42) is an open draft stacked on PR #41's `codex/orks-avactor-fourteenth-source` branch. Merge order remains **PR #32 → PR #34 → PR #36 → PR #37 → PR #38 → PR #39 → PR #40 → PR #41 → PR #42**.
- No merge to `main`, production deployment, complete mixed-faction export or manual YellowScribe/TTS acceptance has occurred.

This is a **mixed-faction parser/resolver diagnostic**, not a fifteenth pure Orks roster. It proves per-unit routing into the two correct faction catalogue roots while keeping every selection blocked until the Knight Tyrant name is mapped exactly and all remaining Orks model/equipment conflicts are resolved.
