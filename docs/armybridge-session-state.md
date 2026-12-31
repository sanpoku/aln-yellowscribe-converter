# ArmyBridge project continuity record

Last verified: 2026-12-31 (Europe/Brussels)
Repository: `sanpoku/aln-yellowscribe-converter`
Working branch: `feat/all-factions-resolution-v2`
Latest verified code/documentation commit before this hand-off update: `47bf3a6dee3e9d55cb4aa66030cd4e2c14db29fa`

This record itself is committed immediately after the SHA above; the GitHub branch ref is the canonical current head.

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
- PR #16 merged into the feature branch (not main): fourth Orks roster parser composition regression for Bilhobbit, verifying Boss Nob remains separate from ordinary Boyz and that named-model `.figs` equipment stays attached. Squash merge commit: `5cbcf27fc7248cd499f1260bab9289fc237c115d`. PR #16 head: `a51cdf4de8a6cee7b2d9863d14853164ed34260c`. CI ran on GitHub's PR merge ref `4430aa66fcd0710fe1493f76236396bb4952313b`: converter suite 512/512 passed, 0 failed, 0 skipped; independent faction catalogue audit succeeded. Workflow runs: converter #52848123231, catalogue audit #52848123200.
- PR #21 merged into `feat/all-factions-resolution-v2` (not main): faction- and unit-scoped Frimeurs `Fling' de luxe` → `Snazzgun` alias with all three firing-mode profile mappings. Source profile and keyword evidence is tested against the pinned catalogue; both repeated five-model Frimeurs selections now resolve. CI: converter #52863050628 **514 passed, 0 failed, 0 skipped**; independent catalogue audit #52863050603 succeeded. Squash merge commit: `7b98288850556df1ff87cad18b707650012a1d83`.
- PR #22 merged into `feat/all-factions-resolution-v2` (not main): permanent source-backed integration coverage for Bilhobbit's fourth Orks roster, including source totals, expanded repetitions, both Boyz compositions, exact seven-card ready set, eight blockers and a point-free diagnostic ROSZ export boundary. CI on corrected head `f132278db152f06d144c8ad630ac30eaf89de895`: converter workflow #52868137947 **517 passed, 0 failed, 0 skipped**; independent faction catalogue audit #52868137949 succeeded. Squash merge commit: `bdf0446c7aeb86b1a3240fb1efd7c735b06d89a0`.
- PR #20, the temporary console-snapshot diagnostic for Bilhobbit, was closed as superseded and not merged. Its permanent replacement is in `tests/orks-bilhobbit-catalogue.integration.test.js`.
- Fourth Orks public source from Bilhobbit (`liste-2098824-orcs_v11_2000.html`) is archived as `tests/fixtures/aln-orks-bilhobbit-v11.html`. Actual footer: 1,990 points / 94 models / 15 expanded selections. Detailed state: `docs/orks-bilhobbit-catalogue-audit.md`. After the verified Frimeurs fix, outcome is **7/15 ready, 8/15 blocked**. Ready: Ghazghkull Thraka, two Kamions (Trukk), two Frimeurs (Flash Gitz), one Méganobz card and Kanonnière (Gunwagon). Blocked: four Boyz cards, one Deffkopta card and three Motards cards.
- The four Bilhobbit Boyz selections are two 11-model cards (10 Boyz + 1 Boss Nob) and two 20-model cards (18 Boyz + 2 Boss Nob). Keep these distinct; the permanent parser test locks both compositions and named Boss Nob equipment.
- Orks source fixtures: Vulkan48 13/15 ready, Cocotier62 1/21 ready, Killmut 13/18 ready, Bilhobbit 7/15 ready. These are fixture-specific results, not full-faction readiness. Source attribution and available licence notices are recorded in `tests/fixtures/ALN-SOURCES.md`.
- Motards is the next high-value exact-evidence target. ALN provides two standard Warbikers plus one named Boss Nob/Biker Nob per card. Aggregate `Double Dakkafling’ (2)` belongs to the two standard models; its full profile exactly matches catalogue `Dual Dakkagun` (A6 / BS5+ / S5 / AP0 / D1, Assault, Lethal Hits non-Monster/Vehicle). The Boss Nob has a separate `.figs` block with `Double Kombi-rokette` and `Kikoup' kustom`. Proposed safe correction: scoped alias `Double Dakkafling’` → `Dual Dakkagun`, explicit `unitEquipmentAssignments` to `Warbiker`, with regression coverage proving source model ownership, exact profile/keywords and unchanged Biker Nob loadout. Not yet implemented.
- PR #13 remains a temporary diagnostic draft, branch `codex/gsc-autopistol-allocation-audit`, latest previously observed head `a0a30714f9a87dbc3988d1d36d0f94705fb5d4a2`. It experiments with per-equipment-name subtraction of named-model equipment counts for the Genestealer Cults Autopistol Acolyte case. It is explicitly not intended for merge. Inspect the diagnostic output and tests before deciding whether the approach is valid; do not merge temporary console logging or experimental resolver changes.
- PR #11 merged with explicit source/catalogue mismatch reporting for Biophagus and Patriarch; it did not increase readiness.
- PR #10 merged with three Metamorph cards resolved and exported in the diagnostic subset; Purestrain Genestealers remain blocked by ALN S4 versus catalogue S6.
- Latest previously recorded README faction matrix records Genestealer Cults at 7/23 ready. Seven-card diagnostic ROSZ is point-free; full 23-row roster remains blocked.
- The dependency review still records five high-severity production findings in the published Cheerio/domutils dependency tree. Do not replace only domutils or force an incompatible dependency tree. Recheck upstream coordinated releases and validate the entire installed tree before changing dependencies.
- Repository `main` was restored after one unintended test-only commit landed there during a branch-targeting mistake. Restoring revert commit: `fa47e41765b55802a3e7e65d6e39cb9eb87b71c5`; its tree matches the commit immediately before the accidental test-only write. The feature work from PRs #21 and #22 remains on `feat/all-factions-resolution-v2`, not main.

## Next actions

1. Investigate Motards: implement the exact-profile `Double Dakkafling’` → `Dual Dakkagun` alias and explicit unit assignment to `Warbiker`, keeping the named Biker Nob loadout distinct. Add source-backed tests for exact characteristics, keywords, counts, model ownership and the three repeated cards.
2. Run the resolver against the Bilhobbit fixture and confirm whether all three Motards cards become ready; if any parent-choice or named-model issue remains, keep that card blocked and report the exact conflict.
3. Investigate the four Boyz cards, retaining both 10+1 and 18+2 compositions and avoiding guessed allocations for Boss Nob equipment.
4. Investigate Deffkopta parent-bundle ambiguity and weapon profile mismatches.
5. Keep README, faction coverage matrix, faction mapping report, tests, and this record synchronized after every meaningful change.
6. Re-run the complete converter suite and independent faction catalogue audit after integration. Record exact commit SHAs and workflow run IDs.
7. Keep final manual YellowScribe/TTS acceptance explicitly deferred until the end of faction coverage.

## Session hand-off format

For each session, record:
- Date and working branch/head SHA.
- Changes made, with commit or PR links.
- Tests and audit results, including exact counts and workflow run IDs.
- Faction readiness deltas, with source roster identifiers and card/model counts.
- Remaining blockers and why they are blocked.
- The single next concrete action.

Never mark a task complete based solely on a successful unit test when integration, catalogue audit, ROSZ serialization, or downstream acceptance is still outstanding.
