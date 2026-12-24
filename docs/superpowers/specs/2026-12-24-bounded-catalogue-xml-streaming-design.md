# Bounded catalogue XML decompression

Date: 2026-12-24
Branch: `feat/all-factions-resolution-v2`
Starting commit: `3b904d72a17db16adc90fde3599b50ba5dd7d219`

## Problem

`loadCataloguePackArchive` previously read each `.cat` and `.gst` entry using `file.async("string")`, then checked the actual decoded byte length after the complete file had been decompressed and accumulated. A ZIP can understate its uncompressed size in both the local and central directory headers, so the declared-size preflight alone does not bound memory used by decompression.

JSZip 3.10.1's `async()` accumulates the complete result. Its pako-based `internalStream()` is pausable, but a highly compressed input block can be inflated synchronously before that pause takes effect. Its Node adapter is a Streams3 stream and does not provide a reliable asynchronous-iterator contract in the installed version.

## Goals

1. Preserve the existing upload, file-count, per-file XML and aggregate XML limits and their user-facing errors.
2. Enforce actual decompressed bytes during the inflate operation, before decoded XML is retained.
3. Stop the offending decompressor and its compressed input source as soon as either limit is crossed.
4. Keep reading XML entries sequentially and deliver a complete UTF-8 string to the existing XML parser only after the entry is accepted.
5. Preserve support for both DEFLATE and STORE ZIP entries.
6. Retain the declared-size preflight as an early rejection, and verify actual size equals the declaration after successful decompression.

## Non-goals

- Changing accepted ZIP layouts, root-catalogue selection, game-system matching, XML parsing, catalogue routing or the existing limits.
- Changing CRC verification policy.
- Running the complete `npm test`, faction-wide audits, live ALN conversions, deployment or YellowScribe/Tabletop Simulator acceptance during this development phase.

## Design

JSZip remains responsible for parsing the ZIP structure and isolating the compressed bytes for each entry. The bounded reader uses the loaded JSZip `CompressedObject` metadata (`_data.compressedContent`, `_data.compression.magic`, and `_data.uncompressedSize`) to select the extraction path.

For DEFLATE entries, a Node `Readable.from()` generator supplies the compressed byte range in 64 KiB slices to `node:zlib.createInflateRaw({ chunkSize: 16 * 1024 })`. The loader consumes the native zlib stream with `for await...of`. For STORE entries, the compressed-content byte range is already the original content and is read through the same bounded input stream without an inflater.

Each decompressed output chunk is checked against both `maxXmlFileBytes` and the remaining `maxTotalXmlBytes` allowance before decoding or appending it to the retained XML parts. If a limit is crossed, the input source and (when present) native inflater are destroyed and the error is propagated. A `StringDecoder("utf8")` preserves multi-byte characters split across output chunks. Only after normal end-of-stream is the XML string assembled and returned.

The archive still receives declared-size preflight checks. After a successful stream, the actual decompressed byte count must equal JSZip's declared uncompressed size, preserving mismatch detection. The loader updates the aggregate counter only after an XML entry has completed successfully.

This implementation relies on the JSZip 3.x `CompressedObject` shape exposed on the parsed file object. That is an internal package contract rather than a stable public API; keep the dependency version under review and retain the targeted compatibility/security tests when upgrading JSZip.

## Limits retained

- ZIP upload: 25 MiB maximum.
- Entries: 250 maximum.
- Each `.cat` or `.gst`: 20 MiB maximum actual uncompressed XML.
- All `.cat` and `.gst` entries combined: 50 MiB maximum actual uncompressed XML.

## Verification

- Adversarial ZIP fixture under-reports uncompressed size in both local and central headers while preserving the original compressed payload.
- Per-file test confirms the native inflate stream is destroyed before emitting the full XML body.
- Aggregate test confirms a second XML entry is stopped when the remaining pack-wide allowance is exceeded.
- Existing import test now uses STORE compression to verify that uncompressed entries still work; other loader tests cover malformed pack structure and game-system/root selection.
- Focused GitHub Actions workflow: [Focused archive streaming tests](https://github.com/sanpoku/aln-yellowscribe-converter/actions/workflows/focused-archive-tests.yml).
- Last verified run: [run 51544512963](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51544512963), 8/8 tests passed.
- The complete `npm test`, faction-wide catalogue audit, live ALN conversions, deployment and manual target-app validation remain deferred to the final project-wide phase.
