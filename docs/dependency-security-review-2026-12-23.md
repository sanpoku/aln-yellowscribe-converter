# Dependency security review — 2026-12-28

## Scope and reproducible dependency inspection

A GitHub Actions run generated a temporary npm lockfile, installed that exact tree with `npm ci`, reported parser dependency provenance and retained the lockfile as a seven-day review artifact. The most recent inspected artifact is from full-suite run [52280558569](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52280558569), on commit `420e3fe2016c13b1f849750cb7b441b24f04ec66`.

The resolved production parser tree is:

- `cheerio@1.2.0`
- `cheerio-select@2.1.0`
- `css-select@5.2.2`
- `htmlparser2@10.1.0`
- `domutils@3.2.2`
- `whatwg-encoding@3.1.1`

The lockfile is currently generated in CI rather than committed to the branch. This makes the captured tree inspectable and the run internally reproducible, but does not yet make future installs deterministic. Keep the artifact as provenance for this audit; do not infer that a lockfile is committed.

## Known upstream parser advisories

The npm audit step `npm audit --omit=dev --audit-level=moderate` reports **five high-severity vulnerabilities** in the production dependency tree, associated with the `domutils` dependency family. GitHub's reviewed [GHSA-42h4-gpjh-8xhf / CVE-2026-145165](https://github.com/advisories/GHSA-42h4-gpjh-8xhf) affects `domutils >=1.3.0 <=4.0.2`, with a fix in `4.1.0`. The advisory describes quadratic work in `removeSubsets()` when many DOM roots are passed to selector operations, and also records a Cheerio 1.2.0 example. It explicitly states that Cheerio 1.2.0 depends on domutils 3.x and does not work with domutils 4.x. The other domutils advisories in the same npm report cover expensive traversal and stack-depth cases.

At the time of this review, the latest published npm `cheerio` release is still `1.2.0` (tagged `v1.2.0`, published 2026-01-23). Its dependency tree pins `cheerio-select@2.1.0` and `css-select@5.2.2`, both of which pull their own `domutils@3.2.2`, in addition to the direct `domutils@3.2.2` path. The current Cheerio `main` manifest has moved to `domutils ^4.1.2`, `domhandler ^6`, and `htmlparser2 ^12`; the current `cheerio-select` `master` manifest also moves to `css-select ^7` and `domutils ^4.1.2`. However, the Cheerio source lockfile and published npm tarballs do not yet establish a fully patched, released tree: the latest Cheerio lockfile still contains nested `domutils@3.2.2` beneath the published `cheerio-select@2.1.0` and `css-select@5.2.2`. The upstream `cheerio-select` package changes remain under active release work (including [PR #1323](https://github.com/cheeriojs/cheerio-select/pull/1323)); do not treat an unreleased source manifest as a production package. Do not upgrade only the direct `domutils` dependency and assume the transitive tree is clean. Sources: [Cheerio releases](https://github.com/cheeriojs/cheerio/releases), [npm Cheerio package](https://www.npmjs.com/package/cheerio), [Cheerio main package manifest](https://github.com/cheeriojs/cheerio/blob/main/package.json), [Cheerio main lockfile](https://github.com/cheeriojs/cheerio/blob/main/package-lock.json), [cheerio-select master manifest](https://github.com/cheeriojs/cheerio-select/blob/master/package.json), [cheerio-select release work](https://github.com/cheeriojs/cheerio-select/pull/1323), [GitHub advisory](https://github.com/advisories/GHSA-42h4-gpjh-8xhf).

The current lockfile inspection therefore confirms the vulnerable `domutils@3.2.2` version; the earlier uncertainty about the transitive version is resolved. The audit finding itself remains open.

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

The domutils advisory identifies Cheerio `.find()` as a path that can pass an array of context roots into `removeSubsets()`. The converter now routes its Cheerio `.find()` calls through `safeCheerioFind()`. It rejects any selection containing more than one root and also caps the number of direct child nodes that Cheerio would expand into its selector context array at **1,024 per root**. That second limit matters because Cheerio 1.2.0's normal `.find()` path passes `this.children().toArray()` to the selector engine even when the original selection contains just one root. Empty and single-root selections with no more than 1,024 direct children remain supported. Dedicated tests exercise the guard with actual Cheerio selections, including a 1,025-child DOM, rather than only mock selections.

A repository scan of `converter.js` confirmed that remaining `.find()` calls after this change are JavaScript array searches rather than Cheerio selection searches. The server's separate Cheerio usage does not call selection `.find()`. The full branch suite confirms that the current ALN fixtures still parse, resolve and export with the 1,024-child guard.

These are workarounds, not a substitute for upgrading to a compatible, fully patched upstream release. They reduce the known vulnerable workload by bounding both input size and selector context arrays; they do not justify declaring the npm audit clean.

## CI and test status

The full branch workflow runs these stages:

1. Generate a temporary dependency lock with scripts disabled.
2. Install exactly that generated tree with `npm ci`.
3. Report the installed versions of Cheerio, domutils and related parser packages.
4. Run the production dependency audit as a non-blocking, visible check while the upstream compatibility issue remains open.
5. Run syntax checks and the complete Node.js test suite.
6. Retain the generated lockfile as a short-lived review artifact.

The latest complete full-branch run is [52356695577](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52356695577), commit `387e5ed4f3a2548da909a99a5e342d45d9b0382e`: **427 tests passed, 0 failed, 0 skipped**. It includes the streaming ALN body limit and Cheerio context-limit regressions, the production resolver tests for all four Space Marines batches, separate Deathwatch routing, the weapon-profile checks, the 17-card full-roster test, and the guarded seven-card / 535-point partial ROSZ export. The run generated and installed its temporary lockfile, then uploaded it as artifact [18076076462](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52356695577). I downloaded and inspected that exact artifact: its lockfile version is 3 and it confirms `cheerio@1.2.0`, `domutils@3.2.2`, `cheerio-select@2.1.0`, `css-select@5.2.2`, and `htmlparser2@10.1.0`; the generated lockfile is not committed to the branch. The `npm audit --omit=dev --audit-level=moderate` step in the same run still reports **five high-severity vulnerabilities** for the `domutils` dependency family, including quadratic selector traversal and deep-document recursion cases. Its suggested `npm audit fix --force` would install `cheerio@0.22.0`, a breaking downgrade, so it remains rejected. A green test result does not mean the separate npm audit is clean.



### Latest verification — 28 December 2026

The full suite has since grown from 423 to **427 passing tests** without changing the parser dependency tree. The generated lockfile from run `52356695577` was downloaded and inspected: it pins the same vulnerable `domutils@3.2.2` beneath Cheerio, so the finding is current and reproducible. The workflow retains the file as a seven-day artifact rather than committing it; repository installs therefore still generate a fresh lockfile from the manifest. The input-size, DOM-depth and selector-context protections remain active and covered by the green suite, but the upstream dependency advisory is still **open**.

## Decision and next steps

- Do not use `npm audit fix --force`: npm proposes downgrading Cheerio to `0.22.0`, a major compatibility break.
- Do not force `domutils@4.1.x` under the published Cheerio 1.2.0 dependency graph.
- Keep the input limits, the single-root Cheerio guard and the 1,024 direct-child context cap, with tests, until a compatible upstream Cheerio release publishes a fully patched transitive tree.
- Recheck the published Cheerio package metadata and changelog for a release depending on patched `domutils >=4.1.0`; then upgrade Cheerio and the related parser packages together and run the complete conversion suite.
- A committed lockfile is still desirable for production repeatability, but it should be committed only after reviewing the exact generated file and validating the same lock with `npm ci` in CI.

## Remaining warnings

The CI log still reports the deprecated `whatwg-encoding@3.1.1`, pulled by `encoding-sniffer@0.2.1` beneath Cheerio 1.2.0. It also reports Node `punycode` and `url.parse()` deprecations while GitHub Actions sets up Node and uploads the lockfile artifact; these occur in action/runner tooling, not in ArmyBridge's ALN parser path. The workflow enables `NODE_OPTIONS=--trace-deprecation` for install, audit and test commands, but the action-runtime warnings are outside those step environments. Do not replace `whatwg-encoding` with an unrelated package override; wait for the compatible upstream Cheerio/encoding-sniffer release or perform a deliberate parser migration.
