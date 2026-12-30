# ArmyBridge project continuity record

Last verified: 2026-12-31 (Europe/Brussels)
Repository: `sanpoku/aln-yellowscribe-converter`
Working branch: `feat/all-factions-resolution-v2`
Latest verified feature-branch commit: `9c8ef98ab1ff586d5154c42520cc2be930522f51`

## Purpose

This file is the durable hand-off between ChatGPT sessions. Update it after each meaningful work session, especially after merges, CI runs, faction audits, and changes to export readiness. It is a status snapshot, not a substitute for source code, tests, mapping reports, or GitHub Actions evidence.

## Non-negotiable project rules

- Convert public Army List Network (ALN) rosters into YellowScribe-compatible BattleScribe ROSZ archives for Tabletop Simulator.
- Never use, recommend, configure, or rely on 40k Auto Models.
- Never write unit or roster point costs into generated ROSZ files. Points may remain separate advisory metadata/audit information and must not gate conversion.
- Never infer model composition, equipment bearer allocation, catalogue profile equivalence, or ambiguous parent bundles. Keep unresolved cards blocked and explain the exact conflict.
- Keep faction-specific catalogue roots and mixed-faction force routing correct.
- A partial diagnostic ROSZ is not a complete roster export. Do not claim final YellowScribe/TTS acceptance without the user's actual downstream validation.
- Continue to distinguish automated tests, catalogue audit, generated ROSZ checks, and manual YellowScribe/TTS acceptance.

## Latest verified engineering state

- PR #12 merged: real Cheerio DOM boundary regression verifies 1,024 direct children are accepted and 1,025 rejected. Merge commit: `473121f90a495120dc50305bc22e27447e06c4be`.
- PR #14 merged after both GitHub Actions workflows succeeded. Its head `faa18459fc7eddccd219a56cb14fb5ac5a2ceb4f` added test-only exact-boundary coverage: 128 nested elements accepted (129 rejected) and 10,000 elements accepted (10,001 rejected). Converter tests run #52847496174 reported 511 tests and zero skipped; Faction catalogue audit run #52847496207 succeeded. Squash merge commit: `91a210a44d61463e75f5c7c6d697ca740412ec95`. No runtime limits were changed.
- PR #16 merged into the feature branch (not main): fourth Orks roster parser composition regression for Bilhobbit, verifying Boss Nob remains separate from ten ordinary Boyz and that the named model's `.figs` equipment stays attached. Squash merge commit: `5cbcf27fc7248cd499f1260bab9289fc237c115d`. PR #16 head: `a51cdf4de8a6cee7b2d9863d14853164ed34260c`. CI ran on GitHub's PR merge ref `4430aa66fcd0710fe1493f76236396bb4952313b`: converter suite 512/512 passed, 0 failed, 0 skipped; independent faction catalogue audit succeeded. Workflow runs: converter #52848123231, catalogue audit #52848123200.
- PR #20 remains an open draft diagnostic PR, not merged: [fourth Orks roster catalogue snapshot](https://github.com/sanpoku/aln-yellowscribe-converter/pull/20), head `ec4f9ec813d7dfc9b019a4f1fa04bf02aa00185b`. Its temporary test asserts the 15 parsed selections / 94 models and prints the current resolver report; it does not change resolver behavior or aliases. CI on the PR head succeeded: converter workflow #52860821984 (**514 passed, 0 failed, 0 skipped**) and independent catalogue audit #52860821987 succeeded. Do not merge the console-only diagnostic test as permanent production coverage.
- Fourth Orks public source from Bilhobbit (`liste-2098824-orcs_v11_2000.html`) is archived as `tests/fixtures/aln-orks-bilhobbit-v11.html`; its parser test checks the actual 1,990-point / 94-model / 15-selection footer and expands repeated cards. Detailed resolver outcome is recorded in [docs/orks-bilhobbit-catalogue-audit.md](orks-bilhobbit-catalogue-audit.md), committed as `6079c779c3e39918bf4c221425e29dc3776ff2d6`. Outcome: **5/15 ready, 10/15 blocked**. Ready: Ghazghkull Thraka, two Kamions (Trukk), one Méganobz card and Kanonnière (Gunwagon). Blocked: four Boyz cards, two Frimeurs cards, one Deffkopta card and three Motards cards. Key blockers: ambiguous Boss Nob equipment/parent choices; unmatched Fling' de luxe (Snazzgun is only a candidate, not profile-verified); Deffkopta parent-bundle ambiguity and weapon profile mismatches; aggregate Double Dakkafling' allocation between Warbiker and Biker Nob. Full roster must remain rejected.
- Orks source fixtures: Vulkan48 13/15 ready, Cocotier62 1/21 ready, Killmut 13/18 ready, Bilhobbit 5/15 ready. Source attribution and available licence notices are recorded in `tests/fixtures/ALN-SOURCES.md`. These are fixture-specific results, not full-faction readiness.
- PR #13 is a temporary diagnostic draft, branch `codex/gsc-autopistol-allocation-audit`, latest previously observed head `a0a30714f9a87dbc3988d1d36d0f94705fb5d4a2`. It experiments with per-equipment-name subtraction of named-model equipment counts for the Genestealer Cults Autopistol Acolyte case. It is explicitly not intended for merge. Inspect the diagnostic output and tests before deciding whether the approach is valid; do not merge temporary console logging or experimental resolver changes.
- PR #11 merged with explicit source/catalogue mismatch reporting for Biophagus and Patriarch; it did not increase readiness.
- PR #10 merged with three Metamorph cards resolved and exported in the diagnostic subset; Purestrain Genestealers remain blocked by ALN S4 versus catalogue S6.
- Latest previously recorded README faction matrix records Genestealer Cults at 7/23 ready. Seven-card diagnostic ROSZ is point-free; full 23-row roster remains blocked.
- The dependency review still records five high-severity production findings in the published Cheerio/domutils dependency tree. Do not replace only domutils or force an incompatible dependency tree. Recheck upstream coordinated releases and validate the entire installed tree before changing dependencies.

## Next actions

1. Investigate Frimeurs first: compare the full ALN `Fling' de luxe` profile and keywords with the Flash Git Snazzgun profile and confirm the legal parent choice. Add a scoped alias only if all evidence matches exactly.
2. Investigate the Boyz Boss Nob bundles and equipment allocation, retaining all four separate source cards.
3. Investigate Deffkopta parent-bundle ambiguity and weapon profile mismatches.
4. Investigate Warbiker versus Biker Nob aggregate equipment ownership and legal bundles.
5. Inspect PR #13 diagnostic output and determine whether named-model count subtraction is correct for the GSC Autopistol case. Keep it unmerged until a deterministic, source-backed regression proves the resulting four standard-model allocations and all constraints.
6. Keep README, faction coverage matrix, faction mapping report, tests, and this record synchronized after every meaningful change.
7. Re-run the complete converter suite and independent faction catalogue audit after integration. Record exact commit SHAs and workflow run IDs.
8. Keep final manual YellowScribe/TTS acceptance explicitly deferred until the end of faction coverage.

## Session hand-off format

For each session, record:
- Date and working branch/head SHA.
- Changes made, with commit or PR links.
- Tests and audit results, including exact counts and workflow run IDs.
- Faction readiness deltas, with source roster identifiers and card/model counts.
- Remaining blockers and why they are blocked.
- The single next concrete action.

Never mark a task complete based solely on a successful unit test when integration, catalogue audit, ROSZ serialization, or downstream acceptance is still outstanding.
