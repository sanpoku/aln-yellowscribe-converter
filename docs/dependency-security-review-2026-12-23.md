# Dependency security review — 2026-12-30

## Scope and reproducible dependency inspection

A GitHub Actions run generated a temporary npm lockfile, installed that exact tree with `npm ci`, reported parser dependency provenance, ran the production dependency audit and retained the lockfile as a seven-day review artifact. The latest full-branch verification is [run #52846391715](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52846391715), on merge commit `473121f90a495120dc50305bc22e27447e06c4be`: **509 tests passed, 0 failed, 0 skipped**. The new real-DOM boundary test confirms 1,024 direct children are accepted and 1,025 are rejected. The CI log still reports five high-severity production dependency findings. It retained lockfile artifact [18280776611](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52846391715/artifacts/18280776611) (`dependency-lock-review`). The actual generated lockfile was inspected for this review; it is not committed to the application branch.

The resolved production parser tree is:

- `cheerio@1.2.0`
- `cheerio-select@2.1.0`
- `css-select@5.2.2`
- `htmlparser2@10.1.0`
- `domutils@3.2.2`
- `whatwg-encoding@3.1.1`

The lockfile is currently generated in CI rather than committed to the branch. This makes the captured tree inspectable and the run internally reproducible, but does not yet make future installs deterministic. Keep the artifact as provenance for this audit; do not infer that a lockfile is committed.

## Known upstream parser advisories

The npm audit step `npm audit --omit=dev --audit-level=moderate` reports **five high-severity vulnerabilities** in the production dependency tree, associated with `domutils`. Its audit block names six GitHub Security Advisories; all apply through the affected `domutils <=4.0.2` dependency range, with remediation in `4.1.0`:

| Advisory | Affected behavior described by the audit |
|---|---|
| [GHSA-42h4-gpjh-8xhf](https://github.com/advisories/GHSA-42h4-gpjh-8xhf) / CVE-2026-145165 | Excessive CPU in `removeSubsets()` for many DOM roots from wide or deeply nested documents. |
| [GHSA-qx47-vpjg-465w](https://github.com/advisories/GHSA-qx47-vpjg-465w) | Quadratic `find()` / `findAll()` work on deeply nested documents. |
| [GHSA-f3vc-4w2g-4762](https://github.com/advisories/GHSA-f3vc-4w2g-4762) | Stack overflow during text extraction from deeply nested documents. |
| [GHSA-5pwf-qwq7-cwxj](https://github.com/advisories/GHSA-5pwf-qwq7-cwxj) | Stack overflow in `findOne()`, `existsOne()` and `getElementById()` on deeply nested documents. |
| [GHSA-pvqx-4ghw-x6gp](https://github.com/advisories/GHSA-pvqx-4ghw-x6gp) | Quadratic node-position comparisons for deeply nested trees. |
| [GHSA-67qx-9g9r-35qr](https://github.com/advisories/GHSA-67qx-9g9r-35qr) / CVE-2026-145164 | Nested feed items can multiply media objects during `getFeed()` processing. |

The audit aggregates those advisory records into five high-severity dependency findings. The first advisory specifically affects `domutils >=1.3.0 <=4.0.2`, with a fix in `4.1.0`; its reviewed description includes a Cheerio 1.2.0 example. It explicitly states that Cheerio 1.2.0 depends on domutils 3.x and does not work with domutils 4.x. The remaining five advisories in the same audit block cover selector traversal, stack-depth and feed expansion.

As of 30 December 2026, the latest published npm `cheerio` release is still `1.2.0` (tagged `v1.2.0`, published 2026-01-23), and the latest published `cheerio-select` release remains `2.1.0`. The published Cheerio 1.2.0 manifest depends on `cheerio-select ^2.1.0`, `domutils ^3.2.2` and `htmlparser2 ^10.1.0`. The published `cheerio-select@2.1.0` manifest in turn depends on `css-select ^5.1.0` and `domutils ^3.0.1`; `css-select@5.2.2` also depends on `domutils ^3.0.1`. In the application's generated production lockfile, npm deduplicates these ranges to a single `node_modules/domutils@3.2.2` installation, shared by Cheerio, `cheerio-select`, `css-select` and `htmlparser2`.

Upstream is moving toward a coordinated migration, but the released dependency graph is not yet clean. The current Cheerio `main` manifest declares `domutils ^4.1.2`, `domhandler ^6.0.1` and `htmlparser2 ^12.0.0`. The current `cheerio-select` `master` manifest declares `css-select ^7.0.0`, `domhandler ^6.0.1` and `domutils ^4.1.2`, and its own master lock resolves the newer selector stack.

However, the current Cheerio `main` lockfile still resolves the published `cheerio-select@2.1.0` and `css-select@5.2.2`. Those two packages each pull a nested `domutils@3.2.2`, even though the Cheerio main manifest itself now has a direct `domutils@4.1.2` dependency. The upstream lock therefore still contains vulnerable 3.x copies and is not a clean end-to-end resolution. The `cheerio-select` release workflow PR [#1323](https://github.com/cheeriojs/cheerio-select/pull/1323) was merged on 30 December 2026. Its current GitHub `master` manifest now declares `css-select ^7.0.0`, `domhandler ^6.0.1` and `domutils ^4.1.2`, while retaining package version `2.1.0`. The [published npm `cheerio-select` package](https://www.npmjs.com/package/cheerio-select) still lists version `2.1.0` with the old selector dependency family; the [published Cheerio package](https://www.npmjs.com/package/cheerio) still lists version `1.2.0`, whose release-tag manifest uses `domutils ^3.2.2`, `htmlparser2 ^10.1.0` and `cheerio-select ^2.1.0`. Cheerio's current `main` manifest has moved to `domutils ^4.1.2`, `domhandler ^6.0.1` and `htmlparser2 ^12.0.0`, but its current `main` lockfile still resolves `cheerio-select@2.1.0`, `css-select@5.2.2` and a nested `domutils@3.2.2`. Therefore the source-side upgrade is progressing, but no released, fully patched npm dependency graph has been verified. Do not upgrade only the direct `domutils` dependency, substitute unreleased GitHub branches, or force a mixed major-version dependency tree.

Sources: [Cheerio releases](https://github.com/cheeriojs/cheerio/releases), [npm Cheerio package](https://www.npmjs.com/package/cheerio), [npm cheerio-select package](https://www.npmjs.com/package/cheerio-select), [Cheerio main package manifest](https://github.com/cheeriojs/cheerio/blob/main/package.json), [Cheerio main lockfile](https://github.com/cheeriojs/cheerio/blob/main/package-lock.json), [cheerio-select master manifest](https://github.com/cheeriojs/cheerio-select/blob/master/package.json), [cheerio-select release work](https://github.com/cheeriojs/cheerio-select/pull/1323), [GitHub advisory](https://github.com/advisories/GHSA-42h4-gpjh-8xhf).

The application's generated lockfile confirms one deduplicated vulnerable `domutils@3.2.2` package node in the production dependency tree. Cheerio main's newer source manifest alone does not establish a safe upgrade because its current lock still contains two nested 3.2.2 copies under the unreleased selector dependency path. The audit finding itself remains open.

## Application-side mitigations now in place

### 1. Bound the ALN response while it is still streaming

The earlier implementation checked the response length only after `response.text()` had buffered the complete body. That check was too late to protect memory from an oversized response. `server.js` now uses `readResponseTextLimited()` from `bounded-response-body.js`, which reads the Fetch `ReadableStream` in chunks, counts decoded response bytes, and cancels the stream as soon as the cumulative size would exceed 3,000,000 bytes. Cheerio is not called until the bounded read has completed.

The focused tests cover exact-limit reads, split multi-byte UTF-8 characters, empty bodies, invalid limits, non-stream bodies, cancellation on overflow, and the server's read-before-scan-before-parse order. The server no longer calls `response.text()` for ALN HTML.

### 2. Bound untrusted ALN HTML before Cheerio parses it

The request path still validates the ALN host and URL, refuses redirects, applies a 15-second timeout and calls `assertSafeAlnHtml()` before `cheerio.load()`.

The scanner in `aln-html-safety.js` now:

- limits the document to 10,000 start elements, including void and raw-text elements;
- limits nesting to 128 open elements;
- ignores tag-like strings inside comments and raw-text contents while still counting the raw-text element itself;
- ignores unmatched closing tags instead of allowing them to lower the measured depth;
- treats the self-closing slash on non-void HTML tags according to HTML parsing rules, while respecting self-closing SVG/MathML elements and foreign-content integration points.

### 3. Prevent multi-root Cheerio `.find()` calls

The domutils advisory identifies Cheerio `.find()` as a path that can pass an array of context roots into `removeSubsets()`. The converter now routes its Cheerio `.find()` calls through `safeCheerioFind()`. It rejects any selection containing more than one root and also caps the number of direct child nodes that Cheerio would expand into its selector context array at **1,024 per root**. That second limit matters because Cheerio 1.2.0's normal `.find()` path passes `this.children().toArray()` to the selector engine even when the original selection contains just one root. Empty and single-root selections with no more than 1,024 direct children remain supported. Dedicated tests now exercise both sides of the actual Cheerio DOM boundary: a 1,024-child root is accepted and all results are returned in order, while a 1,025-child root is rejected before the selector engine is called. The multi-root and 2,200-root stress cases are also covered with actual Cheerio selections.

A repository scan of `converter.js` confirmed that remaining `.find()` calls after this change are JavaScript array searches rather than Cheerio selection searches. The server's separate Cheerio usage does not call selection `.find()`. The full branch suite confirms that the current ALN fixtures still parse, resolve and export with the 1,024-child guard.

### 4. Regression against advisory-shaped inputs

The tests now exercise the concrete workload shapes described in the domutils advisories before any Cheerio traversal occurs: 5,000 nested elements are rejected by the 128-level scanner limit; 40,000 sibling elements are rejected by the 10,000-element limit; and an actual Cheerio selection containing 2,200 nested `<i><span>` roots is rejected by `safeCheerioFind()` before the multi-root `.find()` call can reach `domutils`. These are regression checks for the existing guards, not a patch to the third-party dependency.

These are workarounds, not a substitute for upgrading to a compatible, fully patched upstream release. They reduce the known vulnerable workload by bounding both input size and selector context arrays; they do not justify declaring the npm audit clean.

## CI and test status

The full branch workflow runs a reproducible dependency installation, reports the resolved parser packages, checks production dependency advisories, executes syntax checks and the complete Node.js test suite, then retains the generated lockfile as a short-lived review artifact.

The latest complete full-branch run is [#52846391715](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52846391715), merge commit `473121f90a495120dc50305bc22e27447e06c4be`: **509 tests passed, 0 failed, 0 skipped**. The real-DOM Cheerio guard now verifies both 1,024-child acceptance and 1,025-child rejection. Its dependency-lock artifact is [18280776611](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52846391715/artifacts/18280776611). The full-run dependency provenance confirms `cheerio@1.2.0`, `cheerio-select@2.1.0`, `css-select@5.2.2`, `htmlparser2@10.1.0` and `domutils@3.2.2`. Its `npm audit --omit=dev --audit-level=moderate` step still reports **five high-severity vulnerabilities** in the domutils dependency family, including inefficient selector traversal and deep-document recursion cases. The workflow uploaded generated lockfile artifact [18279825640](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52843421864/artifacts/18279825640), named `dependency-lock-review`. The file is not committed to the branch. The advisory-shaped regression tests remain green in this run.

The audit still proposes `npm audit fix --force` as one automated remedy, but that command would install `cheerio@0.22.0`, a breaking downgrade. The audit step remains visible and non-blocking while the upstream compatibility issue is open. A passing test suite does not mean the separate dependency audit is clean.

## Decision and next steps

- Do not use `npm audit fix --force`: npm proposes downgrading Cheerio to `0.22.0`, a major compatibility break.
- Do not force `domutils@4.1.x` under the published Cheerio 1.2.0 dependency graph.
- Keep the input limits, the single-root Cheerio guard and the 1,024 direct-child context cap, with tests, until a compatible upstream Cheerio release publishes a fully patched transitive tree.
- Recheck the published Cheerio package metadata and changelog for a release depending on patched `domutils >=4.1.0`; then upgrade Cheerio and the related parser packages together and run the complete conversion suite.
- A committed lockfile is still desirable for production repeatability, but it should be committed only after reviewing the exact generated file and validating the same lock with `npm ci` in CI.

## Remaining warnings

The lockfile still includes deprecated `whatwg-encoding@3.1.1`, pulled by `encoding-sniffer@0.2.1` beneath Cheerio 1.2.0. The most recent CI run no longer emits the previous Node `punycode` or `url.parse()` runtime warnings after the workflow actions were upgraded. Do not replace `whatwg-encoding` with an unrelated package override; wait for a compatible upstream Cheerio/encoding-sniffer release or perform a deliberate parser migration.

