# Dependency security review — 2026-12-23

## Scope

This is a source-level review of the `feat/all-factions-resolution-v2` branch. It does not claim that `npm audit` or the test suite was executed. The branch has no committed `package-lock.json`, so the exact installed transitive dependency tree cannot be reconstructed from the repository snapshot alone.

The current `package.json` declares:

- `cheerio: ^1.0.0`
- `express: ^4.21.2`
- `jszip: ^3.10.1`
- overrides for `parse5`, `parse5-htmlparser2-tree-adapter`, `parse5-parser-stream`, and `css-what`
- Node.js `>=20.19.0 <25.0.0`

## Newly disclosed advisory

GitHub published [GHSA-42h4-gpjh-8xhf / CVE-2026-145165](https://github.com/advisories/GHSA-42h4-gpjh-8xhf) on 2026-12-22. It describes excessive CPU use in `domutils.removeSubsets()` when many nodes from deeply nested or wide untrusted documents are passed to it. The affected range is `domutils >=1.3.0 <=4.0.2`; the fix is in `4.1.0`. The advisory explicitly notes that Cheerio 1.2.0 depends on domutils 3.x and is not compatible with forcing domutils 4.x underneath it.

Because ArmyBridge declares a floating Cheerio range and does not commit a lockfile, the exact resolved `domutils` version must be confirmed from a reproducible install before assigning a definitive dependency status.

## Existing application-side mitigation

The production ALN fetch path in `server.js`:

1. accepts only HTTPS URLs on `40k.armylistnetwork.com` matching the public-list path shape;
2. rejects redirects and applies a 15-second request timeout;
3. rejects responses larger than 3 MB;
4. calls `assertSafeAlnHtml()` before loading the response into Cheerio.

The linear pre-scan in `aln-html-safety.js` limits the document to 10,000 elements and a nesting depth of 128. This materially constrains the advisory's wide/deep input shape, but it is a mitigation rather than proof that the vulnerable transitive code is absent or that every selector workload is harmless.

## Decision

- Do not add a blanket `domutils: ^4.1.x` override to the current Cheerio dependency graph. The advisory states that Cheerio 1.2.0 is not compatible with domutils 4, and the project history records selector regressions from an earlier override attempt.
- Do not loosen the existing ALN HTML limits.
- Before changing parser dependencies, establish a reproducible dependency tree with a committed lockfile and confirm which Cheerio/domutils versions are actually installed.
- Prefer an upstream Cheerio release whose declared dependency range includes patched domutils 4.1.x. If no compatible release is available, evaluate a deliberate parser/selector migration rather than overriding an incompatible major version.
- After the dependency path is selected, add focused hostile-markup coverage for both maximum allowed breadth and nesting. Do not execute the full automated suite or YellowScribe/TTS acceptance campaign during the faction-development phase.

## Status

Source-level review complete; exact transitive dependency exposure remains unverified because the branch has no lockfile. No dependency versions, runtime code, deployment settings, or tests were changed as part of this review.


## Follow-up review — 2026-12-27

The current full-suite CI run completed successfully, but its install still emits a deprecation warning for `whatwg-encoding@3.1.1` and Node.js emits `DEP0040` for the deprecated built-in `punycode` module. These are warnings, not test failures, and the logs do not identify the importing package.

A source-path review of the current ALN parser found that every `.find()` call in `converter.js` is made from a single-root Cheerio selection: an individual table, row, card ancestor, detached card scope, or other single DOM node. No current call was found that invokes `.find()` on a large multi-root selection, which is the specific context-array pattern described by the domutils advisory. The request path also calls `assertSafeAlnHtml()` before Cheerio parsing, with 10,000-element and 128-depth defaults.

This narrows the presently visible application path to the advisory's problematic `removeSubsets()` workload, but it does not prove the transitive dependency is patched. The repository still has no committed lockfile, so the exact installed `cheerio` and `domutils` versions remain unverified. Keep this as an open dependency-provenance task; do not force `domutils@4` under a Cheerio release that declares domutils 3.x.
