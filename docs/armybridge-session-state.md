# ArmyBridge project continuity record

Last verified: 2026-12-30 (UTC), updated after PR #14 merge and fourth Orks source capture
Repository: `sanpoku/aln-yellowscribe-converter`
Working branch: `feat/all-factions-resolution-v2`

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
- Full branch suite recorded on that merge commit: 509/509 tests passed, zero failures, zero skipped. Independent faction catalogue audit passed.
- PR #14 merged after both GitHub Actions workflows succeeded. Its head `faa18459fc7eddccd219a56cb14fb5ac5a2ceb4f` added test-only exact-boundary coverage: 128 nested elements accepted (129 rejected) and 10,000 elements accepted (10,001 rejected). Converter tests run #52847496174 reported 511 tests and zero skipped; Faction catalogue audit run #52847496207 succeeded. Squash merge commit: `91a210a44d61463e75f5c7c6d697ca740412ec95`. No runtime limits were changed.
- PR #13 is a temporary diagnostic draft, branch `codex/gsc-autopistol-allocation-audit`, latest observed head `a0a30714f9a87dbc3988d1d36d0f94705fb5d4a2` (branch has advanced since initial inspection). It experiments with per-equipment-name subtraction of named-model equipment counts for the Genestealer Cults Autopistol Acolyte case. It is explicitly not intended for merge. Inspect the diagnostic output and tests before deciding whether the approach is valid; do not merge temporary console logging or experimental resolver changes.
- PR #11 merged with explicit source/catalogue mismatch reporting for Biophagus and Patriarch; it did not increase readiness.
- PR #10 merged with three Metamorph cards resolved and exported in the diagnostic subset; Purestrain Genestealers remain blocked by ALN S4 versus catalogue S6.
- Latest README faction matrix records Genestealer Cults at 7/23 ready. Seven-card diagnostic ROSZ is point-free; full 23-row roster remains blocked.
- Orks source fixtures: Vulkan48 13/15 ready, Cocotier62 1/21 ready, Killmut 13/18 ready. A fourth public ALN source from Bilhobbit (`liste-2098824-orcs_v11_2000.html`) is now archived as `tests/fixtures/aln-orks-bilhobbit-v11.html`; its parser-only test checks the actual 1,990-point / 94-model / 15-unit footer and expands the repeated Boyz, Kamion, Frimeurs and Motards selections. Source attribution and the CC BY-NC-SA 3.0 notice are recorded in `tests/fixtures/ALN-SOURCES.md`. It is not yet catalogue-resolved. PR #16 adds the named Boss Nob / `.figs` composition assertion; converter tests run #52848123231 and faction catalogue audit run #52848123200 were queued at last check. Existing Orks composition/profile/allocation/exclusive-wargear conflicts remain blocked.
- The dependency review still records five high-severity production findings in the published Cheerio/domutils dependency tree. Do not replace only domutils or force an incompatible dependency tree. Recheck upstream coordinated releases and validate the entire installed tree before changing dependencies.

## Next actions

1. Check PR #16 converter tests and independent faction catalogue audit. If both pass, merge the parser-composition regression into the feature branch, then record the exact resulting counts and commit SHA.
2. Resolve the fourth Orks fixture against the pinned `Orks.cat` catalogue. Start with parser output and the new card families (Boyz, Kamion, Frimeurs, Meganobz, Deffkopta, Warbikers and Gunwagon); do not add aliases without exact model/weapon profile and legal parent-choice proof.
3. Inspect PR #13 diagnostic output and determine whether named-model count subtraction is correct for the GSC Autopistol case. Keep it unmerged until a deterministic, source-backed regression proves the resulting four standard-model allocations and all constraints.
4. Keep README, faction coverage matrix, faction mapping report, tests, and this record synchronized after every meaningful change.
5. Re-run the complete converter suite and independent faction catalogue audit after integration. Record exact commit SHAs and workflow run IDs.
6. Keep final manual YellowScribe/TTS acceptance explicitly deferred until the end of faction coverage.

## Session hand-off format

For each session, record:
- Date and working branch/head SHA.
- Changes made, with commit or PR links.
- Tests and audit results, including exact counts and workflow run IDs.
- Faction readiness deltas, with source roster identifiers and card/model counts.
- Remaining blockers and why they are blocked.
- The single next concrete action.

Never mark a task complete based solely on a successful unit test when integration, catalogue audit, ROSZ serialization, or downstream acceptance is still outstanding.
