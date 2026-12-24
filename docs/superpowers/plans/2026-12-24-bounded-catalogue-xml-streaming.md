# Plan: bounded catalogue XML decompression

Design: [2026-12-24 bounded catalogue XML decompression](../specs/2026-12-24-bounded-catalogue-xml-streaming-design.md)
Starting commit: `3b904d72a17db16adc90fde3599b50ba5dd7d219`

## Task 1: Add adversarial archive regressions

**File:** `tests/catalogue-pack-archive.test.js`

- [x] Patch both local and central ZIP headers to under-report one entry's uncompressed size while leaving the compressed payload intact.
- [x] Exercise the per-file and aggregate byte limits against the actual decompressed stream.
- [x] Observe the real Node zlib stream and assert it is destroyed before the complete XML body is emitted.
- [x] Keep a valid STORE-compressed pack import in the existing archive test.

## Task 2: Prove the original reader was unsafe

- [x] Add `.github/workflows/focused-archive-tests.yml` for pushes to `feat/all-factions-resolution-v2` and scoped pull requests.
- [x] Run only `node --test tests/catalogue-pack-archive.test.js`.
- [x] Confirm the new regression fails with the original buffered reader because no bounded native inflate stream is used.

## Task 3: Implement bounded decompression

**File:** `catalogue-pack-archive.js`

- [x] Keep JSZip for ZIP parsing and compressed-entry isolation.
- [x] Stream DEFLATE entries through Node's native `zlib.createInflateRaw()`, feeding compressed input in 64 KiB slices.
- [x] Consume STORE entries through the same bounded input source without an inflater.
- [x] Check every decompressed chunk against the remaining per-file and aggregate budgets before retaining decoded XML.
- [x] Destroy the input source and native inflater immediately when a limit is exceeded.
- [x] Decode with `StringDecoder`, retain sequential processing and verify the actual count matches the declared size.

## Task 4: Focused verification and audit

- [x] Inspect the focused GitHub Actions job steps and logs.
- [x] Confirm all eight archive tests pass, including the adversarial metadata cases, a valid STORE pack and the pre-existing structural/game-system cases.
- [x] Confirm no full `npm test`, faction-wide audit, live ALN conversion, deployment or YellowScribe/TTS acceptance was triggered.
- [x] Update the design, plan, README and branch audit with the final implementation and verified scope.

**Verified run:** [GitHub Actions 51544821666](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51544821666), 8/8 passing.
