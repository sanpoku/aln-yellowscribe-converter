# Bounded catalogue XML decompression

Date: 2026-12-24
Branch: `feat/all-factions-resolution-v2`
Starting commit: `3b904d72a17db16adc90fde3599b50ba5dd7d219`

## Problem

`loadCataloguePackArchive` checks the ZIP central-directory `uncompressedSize` before reading a `.cat` or `.gst` file, but obtains the actual contents with `file.async("string")` and measures the decoded byte length only after the complete file has been decompressed and accumulated. A ZIP can understate the size in its directory metadata. In that case the preflight check does not bound the decompression work or memory accumulated before the actual limit is enforced.

JSZip documents that `async()` retains the full result in memory and exposes `nodeStream("nodebuffer")` for chunked Node.js consumption. ArmyBridge already runs on Node.js 20.19 or later, so its Node stream async iterator can be used without adding a dependency.

## Goals

1. Preserve the existing archive, file-count, per-file XML and aggregate XML limits and their existing error messages.
2. Reject a file as soon as its actual decompressed bytes cross `maxXmlFileBytes`.
3. Reject an archive as soon as actual decompressed XML bytes across all catalogue and game-system files cross `maxTotalXmlBytes`.
4. Stop consuming the offending JSZip entry stream immediately on either failure.
5. Keep reading entries sequentially and pass complete, bounded UTF-8 strings to the existing XML parsers.
6. Retain the declared-size preflight checks as an inexpensive early rejection for ordinary well-formed archives.

## Non-goals

- Changing accepted ZIP formats, catalogue-root selection, game-system matching, XML parsing, catalogue routing or the existing limits.
- Changing CRC verification policy.
- Running the complete test suite or the final ALN / YellowScribe / Tabletop Simulator acceptance campaign during this development phase.

## Design

A small internal helper consumes a JSZip Node buffer stream using `for await...of`. It counts each chunk before retaining it. If the next chunk would exceed either the per-file allowance or the remaining aggregate allowance, it throws the same established limit error. Exiting a Node readable async-iterator loop by throwing destroys the readable stream, so decompression stops instead of running to completion. Only accepted chunks are kept; after normal EOF they are joined into one Buffer and decoded as UTF-8 for the existing parser.

Before opening a stream, the loader keeps its current declared per-file-size check and also rejects a declared aggregate size that is already above the total allowance. The actual byte counter remains authoritative because ZIP metadata is untrusted.

The aggregate counter is updated only after an XML file has been fully accepted. A file that crosses the aggregate limit is rejected before its chunks are appended to the retained document.

## Verification

- Add a regression archive whose local and central ZIP headers understate the uncompressed size while the actual XML body is much larger than the configured limit.
- Observe the real JSZip readable stream in the test and assert that it is destroyed after the limit is reached, with fewer bytes emitted than the full document.
- Cover the aggregate limit across more than one accepted XML file.
- Run the targeted archive test file in a dedicated feature-branch GitHub Actions workflow. The full `npm test`, faction audit, live ALN conversions and manual target-app validation remain deferred to the final project-wide phase.
