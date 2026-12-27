# Official Points Audit Preview Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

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

- [ ] **Step 1: Run the new preview-adapter tests and confirm they fail because the adapter does not exist.**
- [ ] **Step 2: Correct audit status classification so a known faction without a pinned page is `unverifiable_missing_reference`, while an unidentified faction remains `unverifiable_missing_faction_reference`.**
- [ ] **Step 3: Add exact root catalogue IDs to the two pinned Titan references.**
- [ ] **Step 4: Implement the adapter with strict positional alignment and exact catalogue-ID lookup.**
- [ ] **Step 5: Run `node --test tests/points-audit.test.js tests/points-audit-preview.test.js`. Expected: all tests pass.**

### Task 2: Server preview response

**Files:**
- Modify: `server.js`
- Create or modify: server preview tests as appropriate.

**Interfaces:**
- Consumes: `buildRosterPointsAudit`, source ALN units, multi-faction reports, and imported root catalogue ID.
- Produces: optional `pointsAudit` object on `/api/catalogue/auto-preview` and `/api/catalogue/preview` JSON responses.

- [ ] **Step 1: Add failing tests for automatic per-unit faction routing and uploaded root-catalogue routing at the preview response boundary.**
- [ ] **Step 2: Add a shared server helper to construct the preview audit.**
- [ ] **Step 3: Include `pointsAudit` in both preview responses without changing `ok`, `resolution.ready`, conversion endpoints, or archive serialization.**
- [ ] **Step 4: Run focused preview and integration tests.**

### Task 3: Browser report

**Files:**
- Modify: `public/app.js`
- Modify: `public/styles.css`
- Modify: `tests` as appropriate for report rendering.

**Interfaces:**
- Consumes: `data.pointsAudit.summary` and index-aligned `data.pointsAudit.results`.
- Produces: a compact aggregate audit summary and per-unit verification line.

- [ ] **Step 1: Add a testable rendering helper or browser-level test for all audit statuses.**
- [ ] **Step 2: Render verified, mismatch, and unverifiable states with explicit French labels.**
- [ ] **Step 3: Keep download eligibility derived exclusively from `data.ok`.**
- [ ] **Step 4: Run browser syntax checks and the full test suite.**

### Task 4: Documentation and audit

**Files:**
- Modify: `docs/official-points-audit.md`
- Modify: `README.md`

- [ ] **Step 1: Document preview fields, exact identity routing, and advisory-only behavior.**
- [ ] **Step 2: Run the full `npm test` suite and inspect GitHub Actions logs for exact test count and zero failures.**
- [ ] **Step 3: Review all changed files for source integrity, point-value immutability, and unchanged export gates.**
- [ ] **Step 4: Record the verified run and commit in the README.**
