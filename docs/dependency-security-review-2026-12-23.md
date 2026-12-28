# Dependency security review — 2026-12-28

## Scope and reproducible dependency inspection

A GitHub Actions run generated a temporary npm lockfile, installed that exact tree with `npm ci`, reported parser dependency provenance and retained the lockfile as a seven-day review artifact. The inspected artifact is from full-suite run [52197229825](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52197229825), on commit `23083864a83837be62002e4f61f0263a2bf1b148`.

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

At the time of this review, the published npm `cheerio` latest tag is still `1.2.0`; its released dependency graph requires `domutils ^3.2.2`. The latest tagged Cheerio release is still `v1.2.0` (published 2026-01-23). The upstream repository has merged dependency updates from `domutils@3.2.2` to `4.1.1` and then `4.1.2` (Cheerio PRs [#5863](https://github.com/cheeriojs/cheerio/pull/5863) and [#5869](https://github.com/cheeriojs/cheerio/pull/5869)); the current `main` manifest now specifies `domutils ^4.1.2`, `domhandler ^6`, and `htmlparser2 ^12`. However, these updates have not yet appeared in a newer published Cheerio release. Do not treat an unreleased source manifest as a production package. Sources: [Cheerio releases](https://github.com/cheeriojs/cheerio/releases), [npm Cheerio package](https://www.npmjs.com/package/cheerio), [Cheerio main package manifest](https://github.com/cheeriojs/cheerio/blob/main/package.json), [GitHub advisory](https://github.com/advisories/GHSA-42h4-gpjh-8xhf).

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

The domutils advisory identifies Cheerio `.find()` as a path that can pass an array of context roots into `removeSubsets()`. The converter now routes its Cheerio `.find()` calls through `safeCheerioFind()`, which rejects any selection containing more than one root before invoking Cheerio. Empty and single-root selections remain supported.

A repository scan of `converter.js` confirmed that remaining `.find()` calls after this change are JavaScript array searches rather than Cheerio selection searches. The server's separate Cheerio usage does not call selection `.find()`.

These are workarounds, not a substitute for upgrading to a compatible, patched upstream release. They reduce the known vulnerable workload by bounding input shape and excluding multi-root search contexts; they do not justify declaring the npm audit clean.

## CI and test status

The full branch workflow runs these stages:

1. Generate a temporary dependency lock with scripts disabled.
2. Install exactly that generated tree with `npm ci`.
3. Report the installed versions of Cheerio, domutils and related parser packages.
4. Run the production dependency audit as a non-blocking, visible check while the upstream compatibility issue remains open.
5. Run syntax checks and the complete Node.js test suite.
6. Retain the generated lockfile as a short-lived review artifact.

The latest complete run for this parser hardening is [52279180711](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52279180711), commit `e16b98275d9150887d5f5abff19faf30f0c32cd9`: **413 tests passed, 0 failed, 0 skipped**. This green test result does not mean the separate npm audit is clean; the audit step still surfaces the five high-severity findings.

## Decision and next steps

- Do not use `npm audit fix --force`: npm proposes downgrading Cheerio to `0.22.0`, a major compatibility break.
- Do not force `domutils@4.1.x` under the published Cheerio 1.2.0 dependency graph.
- Keep the input limits and single-root guard, with tests, until a compatible upstream Cheerio release is published.
- Recheck the published Cheerio package metadata and changelog for a release depending on patched `domutils >=4.1.0`; then upgrade Cheerio and the related parser packages together and run the complete conversion suite.
- A committed lockfile is still desirable for production repeatability, but it should be committed only after reviewing the exact generated file and validating the same lock with `npm ci` in CI.

## Remaining warnings

The CI log still reports deprecations for `whatwg-encoding@3.1.1`, Node's `punycode` module, and Node's legacy `url.parse()` API. They are warnings rather than test failures; their import paths should be traced separately before changing parser dependencies.
