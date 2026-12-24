# Plan: bounded catalogue XML decompression

Design: [2026-12-24 bounded catalogue XML decompression](../specs/2026-12-24-bounded-catalogue-xml-streaming-design.md)
Starting commit: `3b904d72a17db16adc90fde3599b50ba5dd7d219`

## Task 1: Add a real under-reported ZIP-size regression

**Files:** `tests/catalogue-pack-archive.test.js`

- Add a helper that patches the uncompressed-size fields for one named ZIP entry in both its local header and central-directory record, leaving its compressed bytes untouched.
- Wrap the real `JSZip.loadAsync` result only to observe the real `nodeStream()` returned for the target entry and count bytes emitted; always restore the original method in `finally`.
- Build a valid archive with a large XML comment and deliberately under-report its size.
- Assert the archive load rejects at the configured per-file limit, the real entry stream was used and destroyed, and less than the entire decompressed body was emitted.
- Add a separate aggregate-limit case, or extend the same test with a second archive, to prove the running total is enforced while consuming the next XML file.
- Keep the test declaration count accurate in README and the branch audit after adding the regression.

## Task 2: Prove the regression fails on the current reader

- Add a focused CI workflow for pushes to `feat/all-factions-resolution-v2` and relevant pull-request changes.
- Install dependencies using the repository's existing `npm install` convention.
- Run only `node --test tests/catalogue-pack-archive.test.js`.
- Confirm the new regression fails against the old `async("string")` implementation because it never opens or aborts a bounded entry stream. Do not start the full test suite.

## Task 3: Implement bounded stream consumption

**Files:** `catalogue-pack-archive.js`

- Replace `file.async("string")` with `file.nodeStream("nodebuffer")` and async-iterator chunk consumption.
- Count actual bytes before retaining each chunk.
- Enforce both the per-file XML allowance and remaining aggregate XML allowance during decompression.
- Retain declared-size early checks, add declared aggregate preflight, and keep the existing user-facing error messages.
- Decode only after the bounded stream reaches EOF; preserve sequential read and parse order.

## Task 4: Focused verification and audit

- Wait for the focused GitHub Actions run and inspect its job steps and logs.
- Confirm all archive loader tests pass, including the adversarial metadata case and existing valid/malformed pack cases.
- Confirm no full `npm test`, faction-wide audit, live ALN conversion, deployment or YellowScribe/TTS acceptance was triggered.
- Audit the final diff, line-count/test-count references and docs. Report the exact CI status; if the runner does not trigger or fails, do not claim verification.
