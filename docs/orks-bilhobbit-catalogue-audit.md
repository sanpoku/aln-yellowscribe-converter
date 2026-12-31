# Orks: Bilhobbit fourth roster catalogue audit

## Source and method

- Public ALN source: [Orcs V11 2000 by Bilhobbit](https://40k.armylistnetwork.com/liste-2098824-orcs_v11_2000.html)
- Archived source fixture: `tests/fixtures/aln-orks-bilhobbit-v11.html`
- Pinned catalogue: `tests/fixtures/orks-11e/Orks.cat`, revision 10602, with `Warhammer 40,000.gst`.
- Permanent resolver and export coverage: `tests/orks-bilhobbit-catalogue.integration.test.js`.
- Frimeurs profile proof: `tests/orks-bilhobbit-frimeurs.integration.test.js`.
- Source footer: 1,990 points, 94 models, 15 expanded selections. Points are source metadata only and are not written to ROSZ exports.

The archived fixture preserves the source's actual footer rather than trusting its advertised 2,000-point title. Repeated ALN rows remain separate selections after expansion: two 11-model Boyz cards, two 20-model Boyz cards, two Frimeurs cards and three Motards de guerre cards.

## CI evidence

### Frimeurs correction, PR #21

- Scoped alias: `Frimeurs: Fling' de luxe → Snazzgun`.
- The three ALN profiles match the pinned catalogue's Snazzgun Cutta, Dakka and Kill Shot modes, including numeric characteristics and relevant weapon keywords.
- Converter tests: workflow #52863050628, **514 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit: workflow #52863050603 succeeded.
- Squash merge into `feat/all-factions-resolution-v2`: `7b98288850556df1ff87cad18b707650012a1d83`.

### Permanent Bilhobbit coverage, PR #22

- Converter tests: workflow #52868137947, **517 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit: workflow #52868137949 succeeded.
- Squash merge into `feat/all-factions-resolution-v2`: `bdf0446c7aeb86b1a3240fb1efd7c735b06d89a0`.
- PR #20, the temporary console-snapshot diagnostic, was closed as superseded and was not merged.

Both workflows for PR #22 ran on corrected head `f132278db152f06d144c8ad630ac30eaf89de895`. The branch's final merged feature head is recorded in `docs/armybridge-session-state.md`.

## Resolver outcome

**7 of 15 selections ready; 8 remain blocked.** All fifteen source selections route to catalogue candidates, but unresolved equipment allocation and parent-choice evidence prevent a full-roster export.

| ALN selection | Expanded count | Catalogue candidate | Ready | Observed blocker |
|---|---:|---|---:|---|
| Ghazghkull Thraka | 1 | Ghazghkull Thraka | 1 | None |
| Boyz | 4 | Boyz | 0 | Boss Nob equipment allocation ambiguity, unmatched Kombi-karbo / Lance-rokettes and ambiguous Kikoup' kustom / Pince énergetik' catalogue choices |
| Kamion | 2 | Trukk | 2 | None on these two source selections |
| Frimeurs | 2 | Flash Gitz | 2 | Resolved: all three Fling' de luxe profiles match the Snazzgun profiles exactly |
| Méganobz | 1 | Meganobz | 1 | None |
| Kopters d'la Mort | 1 | Deffkoptas | 0 | Lance-rokettes unmatched; Kalibr', Kikoup' and Lames kitourn' each have multiple candidate catalogue entries |
| Motards de guerre | 3 | Warbikers | 0 | Double Dakkafling' is ambiguous between Warbiker and Biker Nob until the source's model-specific and aggregate loadouts are explicitly allocated |
| Kanonnière | 1 | Gunwagon | 1 | None |

The four Boyz rows are four separate ALN selections, not one row. The three Motards rows are also three separate selections. Do not collapse repeated cards when reporting readiness.

## Resolved: Frimeurs / Snazzgun

Both five-model Frimeurs selections route to Flash Gitz and now resolve with no reported issues. The source provides these three named modes:

| ALN source profile | Pinned catalogue profile | Evidence |
|---|---|---|
| `Fling' de luxe - Dékoup'` | `Snazzgun - Cutta` | Range 12, A1, BS4+, S9, AP-3, D3+2; Hazardous and Melta 2 |
| `Fling' de luxe - Dakka` | `Snazzgun - Dakka` | Range 24, A3, BS4+, S6, AP-1, D2; Lethal Hits non-Monster/Vehicle and Sustained Hits 1 |
| `Fling' de luxe - Tir Fatal` | `Snazzgun - Kill Shot` | Range 36, A2, BS4+, S8, AP-2, D2; Hazardous |

The faction alias is scoped only to the Frimeurs unit; no global Orks weapon alias was introduced. The permanent profile test asserts all three modes, their relevant keywords, both repeated five-model cards and the expected resolver readiness delta.

## Remaining blockers

### Boyz (four selections)

The parser preserves the two distinct source compositions:
- Two 11-model cards: ten ordinary Boyz plus one Boss Nob.
- Two 20-model cards: eighteen ordinary Boyz plus two Boss Nob.

Each card also retains its named Boss Nob equipment block. The current resolver maps the unit to Boyz, but the Boss Nob equipment still cannot be assigned uniquely to the catalogue's parent choices.

Observed issues:
- `Kombi-karbo` has no matching catalogue equipment option.
- `Lance-rokettes` has no matching catalogue model equipment option; counts differ between 11- and 20-model cards.
- `Kikoup' kustom` and `Pince énergetik'` can point to multiple catalogue parent choices rather than one proven bundle.

Do not add aliases from name similarity alone. The 11-model and 20-model source cards must remain distinct, and the Boss Nob equipment must be checked against complete catalogue profiles and legal parent constraints before any new allocation rule is added.

### Kopters d'la Mort (one selection)

The three-model card routes to Deffkoptas. The source `Lance-rokettes` is unmatched. The diagnostic reports ambiguous catalogue candidates for:
- `Kalibr'`: two possible parent bundles.
- `Kikoup'`: two possible parent choices.
- `Lames kitourn'`: two possible parent choices.

The source equipment must be allocated to the exact Deffkopta model and legal composite bundle. Do not select one candidate merely because it has the closest translated name.

### Motards de guerre (three selections)

Each source card contains two ordinary Warbikers and one Boss Nob, represented by the catalogue's Biker Nob. The ALN separates the loadouts:
- Unit-level aggregate equipment: `Double Dakkafling’ (2)` and `Kikoup' (2)`.
- Named Boss Nob equipment block: `Double Kombi-rokette` and `Kikoup' kustom`.

The ALN `Double Dakkafling’` ranged profile is A6 / BS5+ / S5 / AP0 / D1 with Assault and Lethal Hits (non-Monster/Vehicle); it exactly matches the pinned catalogue `Dual Dakkagun` profile. The catalogue Warbikers composition contains two Warbikers, while the named Boss Nob's block is independently attributable to the Biker Nob loadout. This makes an explicit unit-scoped assignment to Warbiker a promising next correction, but it has not yet been implemented or verified in the resolver. Until a regression proves exact model ownership and legal bundle selection, all three Motards cards remain blocked.

The existing `Double Kombi-rokette` profile aliases identify the Biker Nob's two weapon modes as `Dual Kombi-rokkit`; the named loadout must remain separate from the two-model aggregate.

## Already-ready selections

The seven verified selections are:
- Ghazghkull Thraka.
- Both Kamion cards, each mapped to Trukk.
- Both Frimeurs cards, each mapped to Flash Gitz.
- One Méganobz card.
- Kanonnière, mapped to Gunwagon.

This is fixture-specific evidence, not a claim that every legal loadout for these units is supported.

## Export boundary

The complete 15-selection roster remains rejected while eight selections are blocked. The permanent integration test verifies that:
- Full-roster export through `buildResolvedRosterArchiveFromResolution` is rejected.
- A deliberately partial diagnostic archive can serialize only the seven verified selections.
- The resulting ROSZ reopens successfully, uses the pinned Orks catalogue root and revision, and contains no point-cost nodes or ALN point total.

Never describe that partial archive as the complete Bilhobbit army or as accepted by YellowScribe/TTS.

## Next actions

1. Investigate Motards first: use the exact Dual Dakkagun profile proof and the explicit Boss Nob .figs loadout to test a scoped `Double Dakkafling’ → Dual Dakkagun` alias with `unitEquipmentAssignments` targeting Warbiker. Preserve the separate Biker Nob loadout and add exact model/profile regression coverage.
2. Investigate the four Boyz cards, retaining both 10+1 and 18+2 source compositions; do not infer missing equipment allocation.
3. Investigate Deffkopta parent-bundle ambiguity and weapon profile mismatches.
4. Re-run the complete converter suite and independent faction catalogue audit after each integrated mapping.
5. Keep manual YellowScribe/TTS acceptance deferred until the end of faction coverage.

## Status

Orks remains **In progress**. This fourth roster now has permanent, passing parser, resolver and point-free partial-export coverage at **7/15 ready**. Eight selections remain blocked. Manual YellowScribe and Tabletop Simulator acceptance remains deferred.
