# World Eaters second ALN source regression — implementation plan

**Goal:** Add a second public V11 World Eaters roster to validate parser and catalogue behavior beyond the existing Hull 1,800-point list.

**Architecture:** Reuse the current ALN structural/legacy parser, pinned World Eaters catalogue pack, faction-scoped aliases and ROSZ serializer. Add a source snapshot and integration assertions for the 13-card Alexandre63 roster, including three separate Berzerker cards and two Rhinos. Do not weaken profile matching or catalogue constraints to increase the ready count.

**Tech Stack:** Node.js 20.19+, node:test, Cheerio, JSZip, existing catalogue pipeline.

**Scope:** Fixture, source attribution, integration test and mapping report/matrix/README updates only, unless the regression exposes a genuine parser/resolver defect.

## Tasks

### Task 1: Capture and characterize the source
- Add tests/fixtures/aln-world-eaters-alexandre63-v11.html from the public ALN page.
- Record URL, author, capture date and ALN CC BY-NC-SA 3.0 notice in tests/fixtures/ALN-SOURCES.md.
- Add a parser regression for the measured card count, point sum, model count, repeated Berzerker cards, and separate Rhino cards.

### Task 2: Resolve against the pinned catalogue
- Run all 13 cards through the existing World Eaters pack and faction aliases.
- Assert every card's routing result, the exact ready/blocked count, and representative model/equipment details.
- Export a ROSZ only if all 13 cards are ready; otherwise verify the all-or-nothing gate rejects the complete list and optionally serialize only a clearly labelled diagnostic subset if that matches established test patterns.
- Never add aliases that bypass source/catalogue profile differences or ambiguous bearer allocations.

### Task 3: Reconcile project documentation
- Update the World Eaters report, faction matrix and README with the second source's measured outcome.
- Keep World Eaters marked In progress until broader coverage and manual acceptance are complete.

## Verification
- Run focused World Eaters tests and the complete npm test GitHub Actions workflow.
- Inspect the final commit diff and workflow result.
- Do not deploy or merge.
## Completion record — 27 December 2026

**Status: Completed.**

- Captured Alexandre63's public ALN page as a fixture and recorded its source URL and CC BY-NC-SA 3.0 attribution.
- Parser regression confirms 13 cards, 54 models, 1,990 ALN points, three separate ten-model Berzerker squads and two separate Rhinos.
- All 13 cards route to the pinned World Eaters catalogue. Eight are loadout-ready; five remain blocked: three Berzerker squads, Master of Executions and Defiler.
- Added exact mappings for Angron's two-profile weapon bundle, both Chaos Rhinos, the Jakhal Icon, Slaughterbound's Archslaughterer enhancement and Master of Executions' catalogue model/equipment labels. The Master remains blocked on its Bolt pistol profile mismatch.
- Preserved fail-closed behavior for the Berzerker aggregate/model-level equipment conflicts and the Defiler's ambiguous composite parent choices.
- No complete or partial ROSZ was emitted for this second roster. The original Hull 12-card / 1,800-point roster remains the only complete World Eaters ROSZ acceptance fixture.
- The Alexandre63 source's 1,990 ALN points differ from pinned catalogue costs on Angron, Berzerkers and Rhinos; these known changes add 60 points. The resolver currently does not validate ALN/catalogue point equality, so this source is not an exact point-preserving export.
- Verification: full branch suite **372/372 passed, 0 failed**, [GitHub Actions #52114030161](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52114030161), commit e2ba8c97cf4599dfc663bbab651b6c2904eacec7; focused catalogue pipeline **48/48 passed**, [run #52113587523](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52113587523).
- No deployment or merge performed; manual YellowScribe/Tabletop Simulator acceptance remains deferred.