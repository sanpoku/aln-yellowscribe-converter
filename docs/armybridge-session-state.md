# ArmyBridge project continuity record

Last verified: 2026-12-31 (Europe/Brussels)
Repository: `sanpoku/aln-yellowscribe-converter`
Working branch: `feat/all-factions-resolution-v2`
Latest verified code/documentation commit before this hand-off update: `4e6bed2573baf1818c7e4c90f54983f03a280c6c`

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
- PR #23 merged into `feat/all-factions-resolution-v2` (not main): scoped `Motards de guerre` alias `Double Dakkafling’ → Dual Dakkagun` and explicit unit assignment to the two `Warbiker` models. The named Boss Nob/Biker Nob retains its separate `Dual Kombi-rokkit, Kustom Choppa` loadout. Tests compare source/catalogue weapon profiles and keywords, both required parent bundles, all three repeated cards and remaining roster blockers. CI on head `0b698e9a1d02115d4c636b1ecfec3862ca09fe06`: converter workflow #52868968831 **519 passed, 0 failed, 0 skipped**; independent faction catalogue audit #52868968775 succeeded. Squash merge commit: `5f89ebe78d905697af66ef300cb27a2ca3c641e9`.
- PR #24 merged into `feat/all-factions-resolution-v2` (not main): exact Boyz-unit-scoped mappings for `Lance-rokettes → Rokkit Launcha`, `Kombi-karbo → Kombi-skorcha`, `Kikoup' kustom → Kustom Choppa`, and `Pince énergetik' → Power Klaw`. The two 20-model Bilhobbit Boyz cards now resolve: two Rokkit Launcha selections are assigned to ordinary Boy models, and the two Boss Nobs use the verified `Kombi-skorcha + Power Klaw` composite parent. Both 11-model cards remain blocked because their Boss Nob loadout requests a three-item combination absent from the pinned catalogue; no illegal parent bundle is inferred. CI on head `6f381912f67577a14c431f2ca847724fa4079c13`: converter workflow #52875712189 **521 passed, 0 failed, 0 skipped**; independent faction catalogue audit #52875712180 succeeded. Squash merge commit: `19c31aae9c45fce191553c0638e5aef97a8e5231`.
- PR #25 merged into `feat/all-factions-resolution-v2` (not main): exact `Kopters d'la Mort` mapping `Kikoup' → Choppas`, with source-backed profile comparisons for Kalibr'/Slugga and Lames kitourn'/Spinnin' blades. The ALN Rokkit Kiklat'/Blasta profiles match, but the ALN Rokkit Kikass/Busta source lacks Lethal Hits present in the pinned catalogue. Therefore no Lance-rokettes alias was added and the Deffkopta card remains blocked because the two legal Wargear 1 parent bundles differ only by Rokkit launcha versus Kustom mega-blasta. CI on head `ccc743ecdffa53abaa3a080861c81d07e0f18a4c`: converter workflow #52876335632 **523 passed, 0 failed, 0 skipped**; independent faction catalogue audit #52876335617 succeeded. Squash merge commit: `938d004e9948133ae8965d2378c4953007637e5e`.
- PR #20, the temporary console-snapshot diagnostic for Bilhobbit, was closed as superseded and not merged. Its permanent replacement is in `tests/orks-bilhobbit-catalogue.integration.test.js`.
- Fourth Orks public source from Bilhobbit (`liste-2098824-orcs_v11_2000.html`) is archived as `tests/fixtures/aln-orks-bilhobbit-v11.html`. Actual footer: 1,990 points / 94 models / 15 expanded selections. Detailed state: `docs/orks-bilhobbit-catalogue-audit.md`. After the Frimeurs, Motards, Boyz and safe Deffkopta shared-weapon mappings, outcome remains **12/15 ready, 3/15 blocked**. Ready: Ghazghkull Thraka, two Kamions (Trukk), two Frimeurs (Flash Gitz), one Méganobz card, both 20-model Boyz cards, three Motards (Warbikers) and Kanonnière (Gunwagon). Blocked: two 11-model Boyz cards (incompatible three-item Nob bundle) and one Deffkopta card (ALN Rokkit Busta lacks Lethal Hits present in pinned catalogue, preventing safe parent selection).
- The four Bilhobbit Boyz selections are two 11-model cards (10 Boyz + 1 Boss Nob) and two 20-model cards (18 Boyz + 2 Boss Nob). Keep these distinct; the permanent parser test locks both compositions and named Boss Nob equipment.
- Orks source fixtures: Vulkan48 13/15 ready, Cocotier62 1/21 ready, Killmut 13/18 ready, Bilhobbit 12/15 ready. These are fixture-specific results, not full-faction readiness. Source attribution and available licence notices are recorded in `tests/fixtures/ALN-SOURCES.md`.
- The general [faction coverage matrix](faction-coverage-matrix.md) and [Orks mapping candidate report](orks-aln-mapping-candidates.md) were synchronized after PR #25: they now list four Orks source rosters and Bilhobbit at 12/15 ready, with the Deffkopta Busta keyword mismatch explicitly retained.
- Motards correction is complete and verified. ALN provides two standard Warbikers plus one named Boss Nob/Biker Nob per card. Aggregate `Double Dakkafling’ (2)` is now assigned by a unit-scoped rule to the two `Warbiker` models and maps to the exact catalogue `Dual Dakkagun` profile. The Boss Nob's separate `.figs` block remains on Biker Nob and maps to the separate `Dual Kombi-rokkit, Kustom Choppa` parent bundle. All three Motards cards resolve with no issues. After the subsequent Boyz mapping, the fourth Bilhobbit roster is now 12/15 ready.
- Deffkopta investigation is complete to the extent supported by the pinned ALN/catalogue evidence. PR #25 maps `Kikoup'` to `Choppas` only within `Kopters d'la Mort`; Kalibr'/Slugga and Lames kitourn'/Spinnin' blades are exact profile matches as well. The source Rokkit Kiklat'/Blasta profile matches, but the source Rokkit Kikass/Busta profile omits Lethal Hits present in the catalogue. The two legal Wargear 1 composite parents differ only by Rokkit launcha vs Kustom mega-blasta; because the Rokkit evidence conflicts, do not choose a parent. Keep the Deffkopta card blocked until an authoritative source or revised catalogue resolves the discrepancy.
- PR #13 remains a temporary diagnostic draft, branch `codex/gsc-autopistol-allocation-audit`, latest previously observed head `a0a30714f9a87dbc3988d1d36d0f94705fb5d4a2`. It experiments with per-equipment-name subtraction of named-model equipment counts for the Genestealer Cults Autopistol Acolyte case. It is explicitly not intended for merge. Inspect the diagnostic output and tests before deciding whether the approach is valid; do not merge temporary console logging or experimental resolver changes.
- PR #11 merged with explicit source/catalogue mismatch reporting for Biophagus and Patriarch; it did not increase readiness.
- PR #10 merged with three Metamorph cards resolved and exported in the diagnostic subset; Purestrain Genestealers remain blocked by ALN S4 versus catalogue S6.
- Latest previously recorded README faction matrix records Genestealer Cults at 7/23 ready. Seven-card diagnostic ROSZ is point-free; full 23-row roster remains blocked.
- The dependency review still records five high-severity production findings in the published Cheerio/domutils dependency tree. Do not replace only domutils or force an incompatible dependency tree. Recheck upstream coordinated releases and validate the entire installed tree before changing dependencies.
- Repository `main` was restored after one unintended test-only commit landed there during a branch-targeting mistake. Restoring revert commit: `fa47e41765b55802a3e7e65d6e39cb9eb87b71c5`; its tree matches the commit immediately before the accidental test-only write. The feature work from PRs #21 through #25 remains on `feat/all-factions-resolution-v2`, not main.

## Next actions

1. Investigate whether a more authoritative source or an updated pinned catalogue resolves the Deffkopta Rokkit Busta Lethal Hits discrepancy. Until then keep the Deffkopta card blocked; do not infer one of the two composite Wargear 1 parents.
2. Revisit the two remaining 11-model Bilhobbit Boyz cards only if ALN evidence or a catalogue revision reveals one legal parent for the named Boss Nob's three-item loadout. Keep both blocked otherwise.
3. Continue validating the other Orks source fixtures and update README, faction coverage matrix and mapping reports when supported by tests.
4. Re-run the complete converter suite and independent faction catalogue audit after each integration. Record exact commit SHAs and workflow run IDs.
5. Keep final manual YellowScribe/TTS acceptance explicitly deferred until the end of faction coverage.

## Session hand-off format

For each session, record:
- Date and working branch/head SHA.
- Changes made, with commit or PR links.
- Tests and audit results, including exact counts and workflow run IDs.
- Faction readiness deltas, with source roster identifiers and card/model counts.
- Remaining blockers and why they are blocked.
- The single next concrete action.

Never mark a task complete based solely on a successful unit test when integration, catalogue audit, ROSZ serialization, or downstream acceptance is still outstanding.
