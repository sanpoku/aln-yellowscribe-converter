# Orks eleventh public roster: Petouman

## Source and pinned catalogue

- Public ALN list: [Orks : Warhorde 2026 by Petouman](https://40k.armylistnetwork.com/liste-1956455-warhorde_2026.html)
- Source author: Petouman. The public page displays a modification date of 20 February without a year.
- Page heading: **2,000 points**. Actual ALN footer: **1,995 points / 109 models / 17 units**.
- Parser result: **17 separate card records / 109 models**.
- Archived source: `tests/fixtures/aln-orks-petouman-1956455-warhorde-2026.html`; provenance is recorded in `tests/fixtures/ALN-SOURCES.md`.
- Pinned catalogue: `tests/fixtures/orks-11e/Orks.cat` and `Warhammer 40,000.gst`, release `bsdata-v1.6.2`, root `Xenos - Orks`, revision 10602.

The source totals are metadata only. They are never used as catalogue costs or written into ROSZ.

## Resolver outcome

**0 of 17 cards are ready. All 17 source cards match an explicit top-level catalogue route, but every card retains at least one model, equipment, profile or catalogue-composition blocker.** This is a source-specific result and does not mean the parser failed.

| ALN card | Catalogue route | Ready | Verified blocker |
|---|---|---:|---|
| Ghazghkull Thraka (Ghazghkull + Makari) | Ghazghkull Thraka | 0 | Ghazghkull source T6/W10 versus catalogue T10/W16; Makari has no unique selectable model match; source Makari equipment is not represented by the candidate loadout. |
| Boss de Guerre en Méga-armure | Warboss in Mega Armour | 0 | Source T6 versus catalogue T7; source equipment and enhancement are not fully selectable on the matched model. |
| Boss de Guerre (first card) | Warboss | 0 | Source T5 versus catalogue T6; Arme kombinée, Kalibr' jumelé, Pince énergetik' and Squig d'attak' have no matching selectable model options. |
| Boss de Guerre (second card) | Warboss | 0 | Same T5/T6 statline conflict and same unresolved source loadout as the first card. |
| Gros Mek | Big Mek | 0 | Méga-klateur kustom conflicts with the named Kustom mega-blasta option; Foreuz' has no matching selectable equipment option; enhancement unresolved. |
| Boyz (20) | Boyz | 0 | Boss Nob W2 versus catalogue Nob W3; the aggregate Kalibr' (20) and Kikoup' (20) quantities cannot be safely distributed over 19 Boyz + 1 Boss Nob. |
| Boyz (10), first card | Boyz | 0 | Boss Nob W2 versus W3; named Boss Nob loadout cannot be attached to a unique catalogue model; one source equipment row has no matching selectable option. |
| Boyz (10), second card | Boyz | 0 | Same Boss Nob W2/W3 and named-model ownership blocker; Kikoup' has no matching selectable catalogue option. |
| Kamion (first card) | Trukk | 0 | Gros fling' profile conflicts with Dual Big Shoota; Roues kloutées conflicts with Spiked Ram; Boule kikass' has no matching option. |
| Kamion (second card) | Trukk | 0 | Same three independent equipment conflicts as the first Kamion. |
| Méganobz (5) | Meganobz | 0 | Fling' kustom has no matching selectable option; Diskeuz' conflicts with Killsaw weapon characteristics. |
| Nobz (first card) | Nobz | 0 | Source Nob W2 versus catalogue W3; Kalibr' and Pince énergetik' do not resolve to selectable model equipment options. |
| Nobz (second card) | Nobz | 0 | Same source W2/catalogue W3 profile conflict and unresolved equipment as the first Nobz card. |
| Frimeurs (5) | Flash Gitz | 0 | Exact Flash Gitz route is identified, but source model W2 versus catalogue Flash Git W3; the source loadout is not a fully selectable catalogue match. |
| Kommandos (10) | Kommandos | 0 | Boss Nob W2 versus catalogue W3; Kalibr' remains ambiguous between two parent choices; Kikoup' and Bélié profile conflicts; Grot-leurr' and Squig-bombe have no matching options. |
| Chokboyz (10) | Stormboyz | 0 | Boss Nob W2 versus catalogue W3; Kikoup' profile conflicts with the selectable Choppas option. |
| Gretchins (10 + Fouettard) | Gretchin | 0 | Source Gretchins T2/Sv7+/OC2 versus catalogue Gretchin T2/Sv6+/OC1; Fouettard has no unique selectable model match; the source equipment does not match the Gretchin unit's selectable loadout. |

The permanent regression files are `tests/orks-petouman-eleventh-parser.integration.test.js` and `tests/orks-petouman-eleventh-resolver.integration.test.js`. They lock all 17 card records / 109 models, the three separate Boyz compositions, both repeated Kamion and Nobz cards, Ghazghkull/Makari and Fouettard named-model blocks, all exact catalogue routes, the unresolved source/catalogue conflicts and the zero-ready export gate.

## Exact unit routes and the limits of name matching

The source uses three unit names whose exact candidate routes were not previously explicit in the Orks mapping:
- `Frimeurs` → `Flash Gitz`, with the source model routed to `Flash Git`.
- `Gretchins` → `Gretchin`.
- `Nobz` → `Nob`.

These routes now identify the correct candidate datasheets, but they do not prove the source models or loadouts. Frimeurs still has W2 versus W3, Nobz still has W2 versus W3, and the Gretchin source profile still differs in Sv and OC. The existing source/catalogue model and equipment checks keep those cards blocked. Cross-roster regression coverage also verifies the Gretchin root route for the earlier Gabou51 source without suppressing its profile conflict.

The Gretchin catalogue includes a standalone `Runtherd` profile, but that model is **not** a selectable child of the Gretchin unit's `Models` group in the pinned catalogue. The only selectable model in that group is `Gretchin`. Therefore the source `Fouettard` is deliberately not aliased to `Runtherd`: doing so would invent an unavailable model selection. The resolver reports the named source model as unresolved rather than silently inserting a standalone catalogue model.

## Repeated cards and composition checks

- The three Boyz cards are preserved separately: 19 Boyz + 1 Boss Nob, then 9 Boyz + 1 Boss Nob twice. Each Boss Nob's `.figs` equipment block remains separate. The 20-model card's 20 Kalibr' and 20 Kikoup' cannot be assigned safely across 19 ordinary Boyz and one Nob; the resolver does not round, divide or reassign those aggregate rows.
- Both Kamion cards are tested independently; each contains the same three equipment candidates and the same profile/availability conflicts.
- Both Nobz cards are tested independently; each contains ten source Nob models, while the pinned catalogue Nob profile has three wounds rather than two.
- The 11-model Gretchins card preserves ten Gretchins plus a separately named Fouettard and his own Kalibr' / Klak'grot equipment. The model ownership is not rewritten merely to fit a catalogue entry.

## Weapon and model profile evidence

Selected source profiles were compared with the pinned catalogue options rather than accepted by translated names:
- **Ghazghkull:** source T6/W10 against catalogue T10/W16. Makari is not a unique selectable model in the matched candidate.
- **Meganobz:** source Diskeuz' is A2 / WS4+ / S12 / AP-3 / D2; pinned Killsaw is A3 / WS4+ / S10 / AP-2 / D3.
- **Gretchins:** source ordinary Gretchin profile is T2 / Sv7+ / W1 / OC2; pinned Gretchin is T2 / Sv6+ / W1 / OC1.
- **Boss Nob models:** source W2 versus pinned catalogue Nob W3, affecting Boyz, Kommandos and Chokboyz; the two Nobz cards also use a source W2 Nob against catalogue W3.
- **Flash Gitz:** exact unit/model route is identified, but ALN Frimeurs have W2 while the pinned Flash Git profile has W3.
- **Trukks:** each source Gros fling' and Roues kloutées profile conflicts with its candidate option, and Boule kikass' does not have a selectable match.
- **Kommandos / Chokboyz:** the source Kikoup' does not match the candidate Choppas profile, and the source Bélié does not match the named Breacha Ram option. The Kommandos Kalibr' row also has two candidate parent choices.
- **Gros Mek:** source Méga-klateur kustom conflicts with the named Kustom mega-blasta profile; Foreuz' is not a selectable match.

No profile discrepancy is papered over by a translation alias, and no ambiguous aggregate equipment row is assigned to a model without source evidence.

## Point-free ROSZ boundary

The complete 17-card roster is rejected by `buildResolvedRosterArchiveFromResolution` because **zero cards are ready**. No partial diagnostic ROSZ is emitted. The source footer's 1,995 points is metadata only and is never serialized into ROSZ. The integration test explicitly verifies the zero-ready roster is rejected; it does not claim a partial export, complete export, or manual YellowScribe / Tabletop Simulator acceptance.

## Validation

- Converter suite: [workflow #52967988885](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52967988885), **556 passed / 0 failed / 0 skipped**.
- Independent faction catalogue audit: [workflow #52967988878](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52967988878), **success**.
- Both workflows passed on code/test commit `c0c8e45bbcd38fd5caeb1cb09ffcc6101a36d225`.
- PR [#38](https://github.com/sanpoku/aln-yellowscribe-converter/pull/38) is an open draft stacked on PR #37's `codex/orks-aldakir-tenth-source` branch. Merge order remains **PR #32 → PR #34 → PR #36 → PR #37 → PR #38**.
- No merge to `main`, production deployment or manual YellowScribe/TTS acceptance has occurred.

Orks remains **In progress**. This eleventh public source adds 17 more parser/resolver regressions and explicit Frimeurs, Gretchins and Nobz catalogue routes, but it does not make any selection export-ready or complete faction coverage.
