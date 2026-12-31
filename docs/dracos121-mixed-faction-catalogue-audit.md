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

**0 of 19 cards are ready. Sixteen cards match a candidate unit root in the pinned Orks catalogue; three cards do not match that Orks root.**

This regression intentionally invokes `resolveAlnCatalogueUnits` with the pinned **Orks-only** catalogue pack. It is not a two-catalogue mixed-faction export test. The unit resolver receives no Chaos Knights catalogue pack in this invocation, so `Chevalier Tyran` is correctly left unrouted by this Orks-only diagnostic. It must not be counted as an absent Orks datasheet.

The three cards outside the Orks resolver's candidate-root set are:
- **Chevalier Tyran:** explicitly classified by its source faction keyword as `Chevaliers du Chaos`; it belongs to a different catalogue root and is retained as a separate allied card.
- **Gorkanaute:** no exact selectable top-level Gorkanaute root in the pinned Orks catalogue.
- **Kariol' Kichass':** no exact selectable top-level Kariol' Kichass' root in the pinned Orks catalogue.

The remaining sixteen cards match candidate Orks catalogue roots, but none is ready because of unresolved profile, model ownership, equipment, or composition conflicts.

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

The separate Chaos Knights card is not assigned to a lookalike Orks model. Its exact source faction keyword is preserved and the Orks-only resolver leaves it without an Orks candidate.

## Multi-faction conversion boundary

The parser's `Non spécifiée` roster-level faction is intentional: ALN identifies the faction on each card rather than exposing one reliable roster-wide faction for mixed lists. The Chevalier Tyran is explicitly tagged `Chevaliers du Chaos`; the other eighteen cards are explicitly tagged `Orks`.

This branch proves the parser can preserve the mixed-faction identity and model composition. It does **not** claim that the current single-pack resolver has separately resolved the Chaos Knights card, nor that the full two-force ROSZ export is ready. A complete multi-faction conversion requires each unit to be resolved against its own matching faction catalogue pack and both validated force groups to be assembled in the roster. The serializer supports multiple force groups, but this Dracos121 regression does not exercise a second Chaos Knights resolver pass.

## Point-free ROSZ boundary

The complete 19-card roster is rejected by `buildResolvedRosterArchiveFromResolution` because **zero cards are ready** in the Orks-only resolver pass. No partial diagnostic ROSZ is emitted. The 3,035 total points and the 2,625 / 410 faction subtotals remain ALN source metadata only; they are never serialized as unit or roster costs.

The permanent tests explicitly verify that this Orks-only resolution cannot produce a complete roster. They do not claim a partial export, a complete mixed-faction export, or manual YellowScribe / Tabletop Simulator acceptance.

## Permanent regression coverage

- `tests/orks-dracos121-fifteenth-parser.integration.test.js` locks the 3,035-point metadata total, 19 cards / 84 models, the 18 Orks versus one Chaos Knights faction split, repeated Mek/Méganobz cards, Ghazghkull/Makari, Boss Nob, Nob Alpagueur, Fouettard and Squighog Nob equipment blocks.
- `tests/orks-dracos121-fifteenth-resolver.integration.test.js` locks the Orks-only result of 16/19 candidate roots and 0/19 ready, distinguishes the Chaos Knight ally from the two missing Orks roots, preserves representative model/profile conflicts, and rejects complete export.

## Validation

- Converter suite: [workflow #52981734625](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52981734625), **570 passed / 0 failed / 0 skipped** on code/test commit `e81344ce8463ae59373b7019920c8e86aa12517c`.
- Independent faction catalogue audit: [workflow #52981734676](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52981734676), **success** on that same commit.
- PR [#42](https://github.com/sanpoku/aln-yellowscribe-converter/pull/42) is an open draft stacked on PR #41's `codex/orks-avactor-fourteenth-source` branch. Merge order remains **PR #32 → PR #34 → PR #36 → PR #37 → PR #38 → PR #39 → PR #40 → PR #41 → PR #42**.
- No merge to `main`, production deployment, complete mixed-faction export or manual YellowScribe/TTS acceptance has occurred.

This is a **mixed-faction parser/resolver diagnostic**, not a fifteenth pure Orks roster. It demonstrates source-level faction separation while keeping every selection blocked until a separately validated Chaos Knights catalogue pass and the remaining Orks model/equipment conflicts can be resolved.
