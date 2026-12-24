# Ambiguous Space Marine chapter keywords in combined ALN values

Date: 2026-12-24
Branch: `feat/all-factions-resolution-v2`
Starting commit: `57ab6daf446b154c2a12cededf44c8414dd1fcf5`

## Problem

The structural ALN parser flattens nested HTML text nodes with spaces and then splits faction keywords only at commas or semicolons. Adjacent inline faction labels can therefore become one array value, for example:

`["Adeptus Astartes Dark Angels Blood Angels"]`

The current `resolveFactionKeyword()` detects chapter aliases anywhere in a combined value, but returns `null` when more than one chapter is present. Both `resolveFactionForUnit()` and `collectChapterCandidates()` treat that `null` as an ordinary unrecognized keyword. With a generic `Adeptus Astartes` roster default, the unit can consequently fall back to the shared Space Marines catalogue instead of remaining explicitly ambiguous. The same missing evidence can prevent the roster-level chapter context from recognizing the two chapter candidates, allowing generic Astartes units to bypass the existing cross-catalogue ambiguity safeguards.

## Goal

Treat every complete Space Marine chapter alias found in a single combined ALN faction-keyword value as a distinct candidate. A value containing two or more chapter identities must remain ambiguous; it must never be treated as an unknown keyword eligible for a generic roster fallback.

## Approaches considered

1. **Change HTML flattening to insert commas between adjacent inline nodes.** Rejected: the same flattening helper feeds equipment, ability and ordinary keyword parsing. Changing its separators would alter unrelated parser output and would still depend on ALN markup shape.
2. **Expose the chapter candidates detected inside a combined keyword value to the faction resolver.** Chosen: keep the existing parser output and ally-keyword fallback behavior, but add an explicit candidate-returning resolver helper. Exact aliases and the current longest leading-alias rule remain unchanged; chapter aliases found anywhere in a combined value retain their existing priority over the generic Space Marines alias.
3. **Treat every non-empty but unrecognized faction keyword as a conflict.** Rejected: known ally labels such as `Plague Legions` intentionally rely on a concrete Death Guard roster context and must keep their current fallback behavior.

## Required behavior

- Exact registered faction aliases still resolve to their one catalogue.
- A combined value with one chapter alias resolves to that chapter, preserving the existing `Adeptus Astartes Dark Angels` behavior.
- A combined value with multiple chapter aliases returns all those chapters as candidates.
- Unit routing reports `ambiguous_chapter_keywords` and does not apply the roster fallback when multiple chapter candidates occur in one raw keyword value.
- Roster chapter inference collects every chapter candidate from every raw keyword value. A generic Astartes unit in a roster with multiple chapter candidates must continue through the complete standalone-catalogue signature scan rather than defaulting to the shared Space Marines root.
- A unique complete catalogue signature may still resolve a generic unit; multiple matches or incomplete catalogue scans continue to block export.
- An unrecognized single ally keyword in a concrete roster context keeps the existing roster-default behavior.

## Non-goals

- Changing ALN HTML flattening or keyword delimiters.
- Redesigning non-chapter faction keyword matching.
- Changing explicit faction overrides, ordinary known mixed-faction detection, catalogue signature matching, or force serialization.
- Running the complete `npm test`, faction-wide audit, live ALN conversions, deployment or YellowScribe/Tabletop Simulator acceptance campaign during this scoped development task.

## Implementation boundary

Add `resolveFactionKeywordCandidates(value)` to `catalogue-source.js`. It returns an array: exact aliases return one faction; when complete chapter aliases are present inside the value, it returns all distinct chapter factions found; otherwise it returns the same unique longest leading-prefix result as the current resolver, or an empty array. Keep `resolveFactionKeyword(value)` as the compatibility wrapper that returns a faction only when there is exactly one candidate.

Use the candidate helper in unit-level routing and roster-level inference. Export it for `catalogue-multi-faction.js`, whose `collectChapterCandidates()` must aggregate every chapter candidate rather than relying on the single-result wrapper.

## Verification

- A source-level regression proves a combined two-chapter value is ambiguous even with a generic Space Marines fallback.
- A parser-shape regression proves adjacent inline faction labels are preserved as one combined raw keyword value.
- A multi-faction regression proves the roster collects multiple chapter candidates and sends generic Astartes units through the catalogue signature scan instead of the shared-root fallback.
- A dedicated GitHub Actions workflow runs the complete `tests/catalogue-source.test.js` and `tests/catalogue-multi-faction.test.js` files, then runs only the named structural parser regression from `tests/converter.test.js` via `--test-name-pattern`.
- The full project test suite and final manual acceptance campaign remain deferred.
