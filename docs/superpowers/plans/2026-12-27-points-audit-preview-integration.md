# Official Points Audit Preview Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Display independent Games Workshop points-audit results in ArmyBridge's automatic and uploaded catalogue previews without changing export behavior.

**Architecture:** Add a pure preview adapter that attaches resolved faction identity to source ALN units and delegates pricing to `points-audit.js`. Add exact catalogue-ID provenance to the two existing Titan references for uploaded-pack routing. Return the audit from both preview APIs and render summary/per-unit statuses in the existing browser report.

**Tech Stack:** Node.js CommonJS, built-in `node:test`, Express, browser JavaScript.

**Spec:** `docs/superpowers/specs/2026-12-27-points-audit-preview-design.md`

## Global Constraints

- Never use 40k Auto Models.
- Games Workshop official points remain the only external points authority.
- Never alter ALN unit points or ROSZ export costs.
- Never treat missing reference data as a verified match.
- Never allow audit status to change catalogue readiness or export eligibility.
- Preserve the existing ambiguity safeguards and current branch; do not merge to main or deploy.

## Review Focus

- A mixed roster containing the same Titan alias in Imperial and Chaos factions must route by per-unit faction ID.
- An uploaded catalogue must match an official reference by exact root catalogue ID only.
- An unsupported faction must be marked unverifiable, not as a routing failure or a match.
- A report-count mismatch must disable positional faction routing for every unit.
- A mismatch or unverifiable result must not mutate points or block a valid archive.

---

### Task 1: Preview audit adapter

**Files:**
- Create: `points-audit-preview.js`
- Create: `tests/points-audit-preview.test.js`
- Modify: `points-audit.js`
- Modify: `tests/points-audit.test.js`
- Modify: `data/official-points/11e-2026-12-27.json`

**Interfaces:**
- Consumes: `auditAlnRosterPoints(units, references)` and the aligned source-unit/report arrays.
- Produces: `buildRosterPointsAudit(units, reports, references, { catalogueId })`, returning the audit summary and index-aligned results.

- [x] **Step 1: Run the new preview-adapter tests and confirm they fail because the adapter does not exist.**
- [x] **Step 2: Correct audit status classification so a known faction without a pinned page is `unverifiable_missing_reference`, while an unidentified faction remains `unverifiable_missing_faction_reference`.**
- [x] **Step 3: Add exact root catalogue IDs to the two pinned Titan references.**
- [x] **Step 4: Implement the adapter with strict positional alignment and exact catalogue-ID lookup.**
- [x] **Step 5: Run `node --test tests/points-audit.test.js tests/points-audit-preview.test.js`. Expected: all tests pass.**

### Task 2: Server preview response

**Files:**
- Modify: `server.js`
- Create or modify: server preview tests as appropriate.

**Interfaces:**
- Consumes: `buildRosterPointsAudit`, source ALN units, multi-faction reports, and imported root catalogue ID.
- Produces: optional `pointsAudit` object on `/api/catalogue/auto-preview` and `/api/catalogue/preview` JSON responses.

- [x] **Step 1: Add failing adapter tests for automatic per-unit faction routing, exact uploaded root-catalogue lookup, and misaligned reports.**
- [x] **Step 2: Reuse the pure `buildRosterPointsAudit` adapter directly from both preview routes.**
- [x] **Step 3: Include `pointsAudit` in both preview responses without changing `ok`, `resolution.ready`, conversion endpoints, or archive serialization.**
- [x] **Step 4: Run focused preview and integration tests.**

### Task 3: Browser report

**Files:**
- Modify: `public/app.js`
- Modify: `public/styles.css`
- Modify: `tests` as appropriate for report rendering.

**Interfaces:**
- Consumes: `data.pointsAudit.summary` and index-aligned `data.pointsAudit.results`.
- Produces: a compact aggregate audit summary and per-unit verification line.

- [x] **Step 1: Review the browser rendering path for every audit status and confirm user-controlled text is inserted through `textContent`.**
- [x] **Step 2: Render verified, mismatch, and unverifiable states with explicit French labels.**
- [x] **Step 3: Keep download eligibility derived exclusively from `data.ok`.**
- [x] **Step 4: Run `node --check public/app.js` and the full test suite.**

### Task 4: Documentation and audit

**Files:**
- Modify: `docs/official-points-audit.md`
- Modify: `README.md`

- [x] **Step 1: Document preview fields, exact identity routing, and advisory-only behavior.**
- [x] **Step 2: Run the full `npm test` suite and inspect GitHub Actions logs for exact test count and zero failures.**
- [x] **Step 3: Review all changed files for source integrity, point-value immutability, and unchanged export gates.**
- [x] **Step 4: Record the verified run and commit in the README.**


## Implementation notes

- The existing repository has no DOM/browser test harness and the Express app is not exported for direct route tests. Preview routing is covered by the pure adapter tests; both server response paths were wired to that adapter and checked by the repository's server syntax check. Browser status rendering was reviewed for index alignment and safe `textContent` insertion, and `public/app.js` passed the syntax check. A live browser walkthrough was not performed.
- The source freshness review found that the current Titan Legions v1.7 MFM page has no unit-cost rows. The earlier v1.5 Imperial costs were removed, and the Chaos Titan Legions reference was updated to v1.7. This correction is covered by `tests/official-points-source-freshness.test.js`.
- Additional error audit: a red-first regression run confirmed that blank whitespace and non-numeric types were coerced into numbers, and duplicate references silently overwrote earlier references. `points-audit.js` now accepts only non-negative safe integers supplied as numbers or numeric strings, preserves padded numeric strings, and rejects duplicate faction references. The regression tests cover all three cases.
- Final verification: GitHub Actions run [52182701227](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52182701227), commit `3d0021650ebc486a4958950c20a4cf01e3bc4278`, 395 tests passed, 0 failed, 0 skipped.


### Follow-up integrity hardening

After the initial preview integration, a review found that matching array lengths alone did not prove that the report at each position belonged to the corresponding source ALN unit. The adapter now validates normalized unit-name identity and, for automatic mixed-faction reports, the preserved zero-based source index. Two regression cases cover a same-length reordered report array and duplicate unit names with swapped source indexes. The correction passed the full branch workflow [52369693655](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52369693655): 429 tests passed, 0 failed, 0 skipped.


A second follow-up test then exposed that an uploaded root-catalogue ID could be duplicated across official references, in which case a first-match lookup would silently select one faction. The adapter now accepts the catalogue fallback only when exactly one reference matches the ID. The regression was first observed failing against the old lookup, then passed after the fix. Latest verification is [run 52370223664](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52370223664): 430 tests passed, 0 failed, 0 skipped.


A third follow-up caught the audit engine's generic one-reference fallback: with one official faction snapshot available, an uploaded catalogue with an unrelated root ID could still have been marked as verified. The preview adapter now supplies explicit faction resolution so that only report faction IDs or a unique exact catalogue-ID match can certify a unit. The regression first failed against the previous behaviour, then passed after the guard. Latest full validation: [run 52370818118](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52370818118), 431 tests passed, 0 failed, 0 skipped.
