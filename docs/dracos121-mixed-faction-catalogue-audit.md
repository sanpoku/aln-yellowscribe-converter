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

**0 of 19 cards are ready. The multi-faction resolver creates two separate catalogue groups: 18 Orks selections and one Chaos Knights selection. Seventeen cards match a candidate top-level entry in their assigned catalogue; two Orks labels remain unmatched.**

The permanent integration test calls `resolveAlnMultiFactionCatalogueUnits` with both pinned 11th-edition catalogue packs, rather than evaluating the entire list against Orks alone. It verifies the faction split and source ordering, then retains each group's own root:

- **Orks:** 18 selections route by the explicit `Orks` unit keyword to root `Xenos - Orks`, catalogue ID `a55f-b7b3-6c65-a05f`, revision `10602`. Sixteen match candidate Orks entries. `Gorkanaute` and `Kariol' Kichass'` remain unmatched by the current alias map. Their potential catalogue candidates and source-profile conflicts are detailed below.
- **Chaos Knights:** the single `Chevalier Tyran` selection routes by its explicit `Chevaliers du Chaos` keyword to root `Chaos - Chaos Knights`, catalogue ID `46d8-abc8-ef3a-9f85`, revision `10602`. An explicit unit/model alias maps it to `Knight Tyrant`. Five weapon choices have numeric profile matches: `Fuseur Souffle du Démon jumelé` → `Twin daemonbreath meltgun`, `Lance-missile Foudregheist` → `Gheiststrike missile launcher`, `Canon Profanateur jumelé` → `Twin Desecrator cannon`, `Lance Volcano-sulfure` → `Brimstone volcano lance`, and `Pieds titanesques` → `Titanic feet`. The single ALN inventory item `Décimateur Ectoplasma` carries two firing profiles; both map to the candidate `Ectoplasma decimator` name but remain blocked because the source Strength values (S8 standard / S9 supercharge) are below the pinned catalogue profiles (S9 standard / S10 supercharge). Separately, ALN declares a conditional invulnerable save `5++ (tir)` while the pinned Unit profile has no `InSv`; the unit-scoped `requireInvulnerableSaveParity` guard therefore leaves the model unresolved. The card remains blocked and cannot enter ROSZ.

The two unmatched reports are both Orks candidate-name/profile checks. Gorkanaut and Kill Rig entries exist in the pinned catalogue, but their source names and profiles are not sufficiently concordant for automatic routing. The separately matched Chaos Knights card has five numeric-profile weapon matches but remains blocked by its source-only conditional invulnerable save and two Ectoplasma Strength conflicts. The other sixteen Orks cards match candidate entries but retain profile, model ownership, equipment, or composition conflicts. Thus **17/19 cards have candidate catalogue entries, but 0/19 are ready**.

## Source-backed model and equipment blockers

| ALN card | Candidate catalogue route | Verified blocker |
|---|---|---|
| Chevalier Tyran | Knight Tyrant | Five weapon aliases pass numeric profile comparison: Twin daemonbreath meltgun, Gheiststrike missile launcher, Twin Desecrator cannon, Brimstone volcano lance and Titanic feet. The single Décimateur Ectoplasma inventory item has two firing profiles whose Strength differs from catalogue S9 / S10 by one point (source S8 / S9). Separately, ALN's conditional 5++ (tir) invulnerable save is absent from the pinned catalogue Unit profile; the scoped parity guard keeps the model unresolved. |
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

The Chaos Knights card is assigned to the Chaos Knights catalogue group using its source faction keyword and carries the explicit `Chevalier Tyran` → `Knight Tyrant` unit/model alias. Five weapon aliases pass numeric profile comparison; the Ectoplasma inventory item is routed to the candidate option but both Standard and Surcharge profiles are reported as conflicts (source S8 / S9 versus catalogue S9 / S10). The separate 5++ (tir) conditional invulnerable save is not represented in the Unit profile, so the scoped parity guard leaves the model unresolved. The two unmatched Orks cards are not labelled as absent catalogue entries: Gorkanaut and Kill Rig are possible candidates, but their profile conflicts above prevent an accepted alias.

## Multi-faction conversion boundary

The parser's `Non spécifiée` roster-level faction is intentional: ALN identifies the faction on each card rather than exposing one reliable roster-wide faction for mixed lists. The multi-faction resolver uses those per-card keywords to route the 18 Orks cards and the one Chaos Knights card into separate catalogue groups. The integration test exercises both real, pinned catalogue packs and verifies that the reports retain the original 19-card source order.

This proves faction routing, but not a ready mixed-faction export. All 19 cards remain blocked: 16 Orks cards match candidate entries but retain unresolved profile, model, equipment or composition issues; the matched Chaos Knights card has five numeric-profile weapon matches but remains blocked by its source-only conditional invulnerable save and the two Ectoplasma profile conflicts; and Gorkanaut / Kill Rig remain candidates for the two unmatched Orks labels but are not accepted without profile concordance. Since neither group is fully resolved, the multi-catalogue export gate returns no forces and rejects the complete roster.

## Point-free ROSZ boundary

The complete 19-card roster is rejected by `buildResolvedRosterArchiveFromResolution` because **zero cards are ready across the two catalogue groups**. The multi-faction resolution returns no exportable forces, and no partial diagnostic ROSZ is emitted. The 3,035 total points and the 2,625 / 410 faction subtotals remain ALN source metadata only; they are never serialized as unit or roster costs.

The permanent tests verify that both catalogue groups are used, that every source card retains its own report, and that the full mixed-faction roster is rejected while any card remains unresolved. They do not claim a partial export, a complete mixed-faction export, or manual YellowScribe / Tabletop Simulator acceptance.

## Permanent regression coverage

- `tests/orks-dracos121-fifteenth-parser.integration.test.js` locks the 3,035-point metadata total, 19 cards / 84 models, the 18 Orks versus one Chaos Knights faction split, repeated Mek/Méganobz cards, Ghazghkull/Makari, Boss Nob, Nob Alpagueur, Fouettard and Squighog Nob equipment blocks.
- `tests/orks-dracos121-fifteenth-resolver.integration.test.js` locks two-root routing (18 Orks / 1 Chaos Knights), 17/19 candidate matches, five exact Knight Tyrant weapon-profile aliases, the two Ectoplasma Strength conflicts, the guarded conditional-save conflict, Gorkanaut and Kill Rig profile differences, and rejection of the complete mixed-faction export.

## Validation

- Converter suite: [workflow #53008295566](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53008295566), **572 passed / 0 failed / 0 skipped** on code/test commit `72fe926baf6d23d50ea4e54f3b8fed3dc313c031`.
- Independent faction catalogue audit: [workflow #53008295682](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53008295682), **success** on the same code/test commit.
- PR [#42](https://github.com/sanpoku/aln-yellowscribe-converter/pull/42) is an open draft stacked on PR #41's `codex/orks-avactor-fourteenth-source` branch. Merge order remains **PR #32 → PR #34 → PR #36 → PR #37 → PR #38 → PR #39 → PR #40 → PR #41 → PR #42**.
- No merge to `main`, production deployment, complete mixed-faction export or manual YellowScribe/TTS acceptance has occurred.

This is a **mixed-faction parser/resolver diagnostic**, not a fifteenth pure Orks roster. It proves per-unit routing and five numerically verified Knight Tyrant weapon aliases while keeping all 19 selections blocked by the conditional invulnerable save, Ectoplasma profile differences, and two unresolved Orks vehicle profiles.
