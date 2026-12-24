# Ambiguous Space Marine Chapter Keyword Resolution Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prevent combined ALN faction-keyword values containing multiple Space Marine chapters from falling back to the generic Space Marines catalogue.

**Architecture:** Keep the ALN parser output unchanged. Add a candidate-returning helper beside the existing single-result faction resolver, route unit and roster chapter inference through that helper, and retain the current conservative cross-catalogue scan for generic Astartes units when several chapters are present.

**Tech Stack:** CommonJS JavaScript, Node.js >=20.19.0 <25.0.0, built-in `node:test`, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-24-combined-chapter-keyword-resolution-design.md`

## Global Constraints

- Work only on `feat/all-factions-resolution-v2`.
- Do not use 40k Auto Models.
- Preserve the existing single-alias, longest-prefix and ally-keyword fallback behavior.
- Never route ambiguous chapter identity to a generic or guessed force.
- Keep the complete `npm test`, faction-wide catalogue audit and live target-application validation deferred.
- Use only focused routing/parser tests in the dedicated workflow.

## Review Focus

- A combined value containing two chapter aliases must not become an unknown keyword and fall through to a generic roster default. Test: source-level combined-chapter fallback regression.
- Adjacent HTML inline nodes may be flattened into a space-separated faction value. Test: structural ALN parser combined-node fixture.
- Multiple chapter candidates elsewhere in the roster must prevent generic Astartes cards from defaulting to the shared Space Marines catalogue. Test: multi-faction roster-level chapter scan.
- A single chapter alias in a combined value must preserve its existing priority over generic Astartes. Test: existing source-level chapter-priority test.
- Unknown but valid ally labels must still use an explicit concrete roster context. Test: existing Plague Legions fallback test.

---

### Task 1: Reproduce the combined-keyword ambiguity

**Files:**
- Modify: `tests/catalogue-source.test.js`
- Modify: `tests/catalogue-multi-faction.test.js`
- Modify: `tests/converter.test.js`
- Create: `.github/workflows/focused-faction-routing-tests.yml`

**Interfaces:**
- Existing public APIs remain `resolveFactionForUnit(unit, defaultFaction)` and `resolveAlnMultiFactionCatalogueUnits(data, config, injected)`.
- The parser test consumes `extractAlnListJson(html)`.

- [x] **Step 1: Add a source-level failing test**

  Add a test named `a combined keyword containing multiple chapter identities remains ambiguous with a generic roster fallback`. Feed `factionKeywords: ["Adeptus Astartes Dark Angels Blood Angels"]` with `defaultFaction: "Space Marines"`. Assert `faction === null`, `method === "ambiguous_chapter_keywords"`, and candidate IDs are `["blood-angels", "dark-angels"]`.

- [x] **Step 2: Add a parser-shape failing test**

  Add a test named `adjacent inline ALN faction labels remain visible in one combined keyword value`. Build a minimal ALN card whose faction label contains adjacent inline nodes for `Adeptus Astartes`, `Dark Angels`, and `Blood Angels`, without comma or semicolon separators. Assert the parsed faction keyword array contains the single value `"Adeptus Astartes Dark Angels Blood Angels"`.

- [x] **Step 3: Add a multi-faction failing test**

  Add a test named `combined chapter labels create roster-wide candidates and block generic Astartes fallback`. Use a generic `Adeptus Astartes` roster and two chapter labels in one unit keyword value. Inject the three standalone roots `dark-angels`, `blood-angels`, and `space-marines`. Have only the Dark Angels scan confidently match the generic unit. Assert the combined-label unit reports `ambiguous_chapter_keywords`, the generic unit is routed by `catalogue_signature` to Dark Angels, and the loader scanned all three roots.

- [x] **Step 4: Add a focused CI workflow**

  Trigger on pushes to `feat/all-factions-resolution-v2` and pull requests to `main` when any routing/parser source, its relevant tests, or the workflow itself changes. Run only:
  `node --test tests/catalogue-source.test.js tests/catalogue-multi-faction.test.js tests/converter.test.js`.

- [x] **Step 5: Run the focused workflow to verify RED**

  The new source-level test must fail because the current router returns the generic Space Marines fallback. The parser-shape test should pass if it confirms the current combined string; if it fails, inspect the fixture markup rather than changing the parser speculatively. The multi-faction test must fail because the roster currently sees no embedded chapter candidates. Do not run `npm test`.

### Task 2: Expose and consume complete chapter candidates

**Files:**
- Modify: `catalogue-source.js`
- Modify: `catalogue-multi-faction.js`
- Test: files from Task 1

**Interfaces:**
- Add `resolveFactionKeywordCandidates(value)`, returning `FactionCatalogue[]`.
- Keep `resolveFactionKeyword(value)` backward-compatible: return the sole candidate only when the candidate array length is exactly one; otherwise return `null`.
- Export `resolveFactionKeywordCandidates` from `catalogue-source.js`.

- [x] **Step 1: Implement the candidate helper**

  Exact aliases return one entry. Otherwise collect every complete chapter alias phrase in the normalized value and return the distinct matching chapter records. If no chapter phrase is present, preserve the current longest leading-prefix logic and return its distinct result. Return an empty array when there is no confident candidate.

- [x] **Step 2: Route unit keywords through all candidates**

  Update `resolveFactionForUnit()` to aggregate every candidate from each raw faction keyword. Preserve the existing exclusion of the library-only `unaligned-forces` identity. More than one chapter candidate must return `ambiguous_chapter_keywords` before any roster fallback is considered.

- [x] **Step 3: Route roster-wide keyword inference through all candidates**

  Update `resolveFactionCatalogue()` to collect chapter candidates from every raw value and retain its existing multi-chapter error. Export the candidate helper.

- [x] **Step 4: Update multi-faction chapter collection**

  Import/inject `resolveFactionKeywordCandidates` and make `collectChapterCandidates()` collect every chapter result from each raw keyword value. Keep the existing unique-chapter default and multi-chapter no-default behavior.

- [x] **Step 5: Run the focused workflow to verify GREEN**

  The complete source and multi-faction routing files, plus the named structural parser regression, must pass. Confirm the existing tests for a single embedded chapter, Plague Legions fallback, mixed factions, ambiguous chapter rosters, catalogue signature routing and incomplete catalogue scans remain green. The other converter loadout cases are outside this routing task and remain separately tracked. Do not run `npm test`.

### Task 3: Documentation and branch audit

**Files:**
- Modify: `README.md`
- Modify: `docs/branch-reconciliation-audit-2026-12-23.md`
- Modify: this plan and the design document

- [x] **Step 1: Record the resolver behavior**

  Document that chapter candidates embedded in one flattened ALN keyword value remain visible to unit routing and roster chapter inference, while non-chapter unknown ally values keep the concrete roster fallback.

- [x] **Step 2: Update static test inventory**

  Recalculate top-level test declarations across the 19 existing `tests/*.test.js` files and update README/audit counts. Distinguish the targeted CI result from the unrun full project suite.

- [x] **Step 3: Static audit**

  Re-read both changed source files, all three new tests, the workflow, and this plan. Verify that only targeted files were run, no 40k Auto Models path was introduced, and no deployment/live ALN/TTS operation occurred.

- [x] **Step 4: Final focused CI verification**

  Inspect the exact GitHub Actions run for the final commit, confirm the three named test files passed, and record the workflow URL and commit SHA in the audit.
