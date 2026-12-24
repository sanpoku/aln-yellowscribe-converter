# Branch reconciliation audit — 2026-12-23

## Decision

Do not merge `feat/universal-catalogue-upload` wholesale into `feat/all-factions-resolution-v2` yet. The branches have materially diverged and contain overlapping changes to the resolver, pipeline, parser, fixtures, and tests.

## Verified branch relationship

Compared through GitHub's compare endpoint:

- Base: `feat/all-factions-resolution-v2`
- Head: `feat/universal-catalogue-upload`
- Status: `diverged`
- Head is 166 commits ahead of the merge base.
- Base is 106 commits ahead of the merge base.
- Merge base: `b42b36c72634eacba6e83c9f4ec8477d09b0a20f`
- At audit time, the all-factions branch points to `5b933772c83d692fb10b3d88416804a9d390b2c0`.

The compare summary lists 33 changed paths, including substantial edits to `catalogue-pipeline.js`, `catalogue-resolver.js`, `converter.js`, and `aln-list-merge.js`, plus new source-backed fixtures and integration tests.

## High-value work found on universal-catalogue-upload

1. Built-in French-to-English ALN aliases for Adeptus Custodes, Aeldari, Necrons, and Death Guard.
2. Scoped model and equipment aliases, including profile aliases for weapons with separate ranged/melee profiles.
3. Additional source-backed roster fixtures for Custodes, Aeldari, Death Guard, and Necrons.
4. Dedicated parser coverage for current and legacy Necron ALN layouts.
5. Tests for imported catalogue entries and nested catalogue links.
6. Explicit fail-closed behavior for ambiguous or catalogue-illegal loadouts.

These are valuable candidates for selective porting, not proof that the full branch is ready to merge.

## Coverage inventory correction

The faction matrix on `feat/universal-catalogue-upload` describes 37 root catalogues, not 36:

- 34 faction and Space Marine chapter roots;
- 2 Titanicus auxiliary roots;
- 1 Unaligned Forces root.

It also explicitly distinguishes catalogue availability from completed ALN conversion coverage. All rows remain In progress and final YellowScribe/TTS acceptance remains deferred.

The current documented source-backed slices include:
- Aeldari: the updated source-fixture assertion expects 15 of 17 roster records to resolve; Storm Guardians ambiguity and the unmatched Warp Spider Aspect Temple Token remain blocked. Wraithlord is now expected to resolve after the equipment-group quantity fix.
- Adeptus Custodes: source-backed fixtures cover 46 records across 20 unit types. Oversized selections remain blocked in the 2,000-point case, and the 970-point legacy page verifies parser/routing/equipment extraction while all five multi-model units remain blocked because per-model composition is unavailable.
- Death Guard: 32 of 34 entries resolve across two rosters; two Plague Marine squads are blocked by a catalogue wargear constraint.
- Necrons: all 18 entries are expected to resolve in the larger structural roster; the unsupported Tetrarch enhancement is retained as a visible note without blocking otherwise valid model import. The legacy 500-point case covers metadata and valid single-model Tetrarch variants, while multi-model squads without a reliable breakdown remain blocked.

These are documented fixture outcomes, not a claim that the entire faction is complete.

## Technical differences requiring careful porting

- The universal-catalogue branch adds built-in faction alias configuration directly to `catalogue-pipeline.js`; the all-factions branch currently has no equivalent built-in alias table in that file.
- The universal-catalogue branch changes resolver behavior and data structures as well as adding aliases. Copying only the pipeline file could therefore create incompatible assumptions.
- Both branches modify the converter and parser paths. Their changes must be compared by responsibility, not overwritten file-for-file.
- The all-factions branch has a dependency security review, but its exact transitive dependency exposure remains unverified because no lockfile is committed. Do not force an incompatible `domutils` major-version override under Cheerio.

## Safe integration sequence

1. Preserve both branch heads and the shared merge base.
2. Compare `catalogue-resolver.js` behavior and exported APIs first.
3. Map each pipeline change to the resolver API it depends on.
4. Port alias configuration and its tests as a coherent unit.
5. Port parser and list-merge changes separately, retaining the current branch's behavior where it is newer or more restrictive.
6. Bring over source-backed fixtures and integration tests without weakening expected fail-closed cases.
7. Update the faction coverage matrix only when the documented evidence supports it.
8. Defer automated regression execution and manual YellowScribe/TTS acceptance until the agreed validation phase.

## Validation status

The initial branch comparison was source-level only: no merge, cherry-pick, branch ref update, automated test run, or YellowScribe/TTS test was performed during that comparison. The selective alias implementation described below was added afterward as a separate, documented change.


## Selective alias integration progress

The verified built-in alias table from `feat/universal-catalogue-upload` has now been ported into the all-factions branch as `faction-aliases.js`. It contains explicit unit, model, equipment, profile, enhancement, and scoped unit-equipment mappings for Adeptus Custodes, Aeldari, Necrons, and Death Guard.

`catalogue-pipeline.js` now selects the defaults using the normalized root catalogue name and merges caller-provided mappings over the defaults, so explicit configuration retains precedence. The resolver's existing `getConfiguredAlias` behavior remains in use, preserving its normalized-collision checks and fail-closed behavior.

A focused test file, `tests/faction-aliases.test.js`, covers the four root catalogue names, a Necron wargear distinction (Voidscythe must not be treated as Overlord's blade), and unknown-faction behavior.

The four catalogue root names were checked against the source XML headers on the universal-catalogue branch:
- `Imperium - Adeptus Custodes`
- `Xenos - Aeldari`
- `Xenos - Necrons`
- `Chaos - Death Guard`

No automated tests have been executed, in accordance with the current development-phase instruction. The integration is source-reviewed only and remains pending regression validation.

## Pipeline alias regression coverage prepared

The existing pipeline test helper now accepts a synthetic faction root name and catalogue entry name. Two focused cases were added to `tests/catalogue-pipeline.test.js`:

- A recognized Adeptus Custodes root must apply the built-in French ALN alias `Custodiens Allarus` to the catalogue entry `Allarus Custodians`.
- An explicit caller-provided alias for the same French label must override the built-in default, and a nonexistent target must remain unresolved rather than silently falling back.

The tests were added in commit `359df51e3955d72822a6845565e9cbb0d3221d97`. They have not been executed. This is additional regression coverage, not a test-pass claim.
## Selective ALN legacy-parser hardening

A further source-level comparison of `aln-list-merge.js` and its tests identified three useful changes from `feat/universal-catalogue-upload` that were compatible with the current branch:

- Split comma- or semicolon-separated legacy equipment text into individual selections before parsing quantities, while retaining object-shaped equipment records.
- Remove only a trailing parenthesized model-count annotation from the normalized unit display name, while preserving the original heading in `sourceName` for diagnostics and exact alias lookup.
- Enrich structural cards from legacy parser data only when both parsers found the same number of cards with that normalized source name. A single legacy card is no longer copied onto multiple structural cards with identical names.

These changes were ported into `aln-list-merge.js` and covered by three focused tests in `tests/aln-list-merge.test.js`. The current branch's stricter roster-faction behavior was deliberately retained: `mergeAlnParserResults` continues to return `Non spécifiée` rather than promoting one parser's page-level faction guess to a mixed roster.

Commits: `707dfb2` (merge safety and legacy normalization), `050ee7d` (corrected trailing-count matcher), and `6bcbacb` (regression cases). The source was re-fetched from GitHub and checked for the three intended code paths and test cases. Automated tests remain unexecuted.
## Resolver comparison: retain the all-factions implementation

A symbol/export comparison of `catalogue-resolver.js` confirms that the current all-factions branch is not a simple older copy of the universal branch. It includes the additional `getConfiguredAlias`, `matchCountedCompositeModelGroup`, and `compareUnitProfile` helpers, and exports `getConfiguredAlias` for normalized alias lookup. The universal branch instead has the older `lookupAlias` helper and does not export the newer alias API.

Decision: do not replace or wholesale port `catalogue-resolver.js` from the universal branch. The current branch's additional resolver behavior is required by its existing pipeline and more recent Death Guard/model-composition regression cases. Future resolver changes must be compared at the individual behavior and test level, preserving the current API and its fail-closed matching.

## Converter comparison: retain current-branch parser and coverage

A source-level comparison of `converter.js` and `tests/converter.test.js` was completed against `feat/universal-catalogue-upload`.

- The current branch's converter is 49,205 characters versus 49,022 on the universal branch. The current branch contains three additional helpers for the explicitly modelled Miasmic Malignifier / Pox Furnace non-model component rule: `normalizeAlnComponentLabel`, `removeAlnComponentFactionSuffix`, and `resolveAlnNonModelComponentRule`. The universal branch has no converter-only helper absent from the current branch.
- The current branch has 55 converter tests versus 44 on the universal branch. The universal branch's one converter test not present by title on the current branch, `Death Guard ALN composition aliases split generic Plague Marines into exact specialist model groups`, is already covered by the current branch's more general `model-composition aliases split a generic source row into configured catalogue variants`, alongside additional Death Guard-specific coverage for Plague Marine Wargear 3 choices, Champion equipment, Deathshroud and Blightlord partitions, vehicle wargear separation, and Miasmic Malignifier handling.
- The current branch also carries structural-parser protections and coverage for mixed faction keywords, per-unit faction labels, role labels, card label ordering, attached equipment, and ambiguous model compositions. These are retained rather than replaced by the smaller universal-branch test set.

Decision: no converter source or test changes were ported from the universal branch in this pass. The current converter implementation and its broader regression suite are retained. This is a source/test inventory only; automated tests, live ALN conversions, YellowScribe imports, and Tabletop Simulator validation have not been run as part of this comparison.

## Selective alias-regression coverage ported from the universal branch

The universal branch's pipeline tests exposed useful edge-case coverage for normalized aliases that was not represented by equivalent test names in the current branch. The current resolver already implements normalized lookup through `getConfiguredAlias`, including fail-closed handling for conflicting normalized keys, so these behaviors were added as tests rather than by importing the older resolver implementation.

Added to `tests/catalogue-pipeline.test.js`:

- Unit aliases resolve despite differences in case, accents, apostrophes, and punctuation.
- Model aliases use the same normalized matching.
- Equipment aliases use normalized matching.
- Conflicting equipment alias keys that normalize to the same source are rejected rather than selected by insertion order.
- A single equipment-profile alias can map both ranged and melee ALN weapon rows to the same catalogue weapon option.
- An additional-model composition alias adds a Plasmacyte while preserving the full Ophydian Destroyer model count.

The tests were authored and committed, but have not been executed. No runtime behavior or live roster outcome is claimed until the agreed regression-test phase.

## Multi-faction routing and source registry: retain current implementation

A further source-level comparison covered `catalogue-multi-faction.js`, `catalogue-source.js`, `catalogue-roster-xml.js`, and their tests.

- The current branch has a dedicated multi-faction resolver and 24 multi-faction tests; the universal branch has neither `catalogue-multi-faction.js` nor its test suite. The current implementation includes per-unit routing, Unaligned list splitting, chapter context, safe handling of unknown/contradictory unit faction labels, incomplete cross-catalogue scan protection, stable catalogue-ID scoped resolver settings, and scoped alias precedence.
- The current source registry has two additional routing helpers, `resolveFactionKeyword` and `resolveFactionForUnit`, and 23 source-registry tests versus 14 on the universal branch. Current tests explicitly cover combined faction keyword strings, current Chaos labels, the distinction between the Death Guard ally keyword `PLAGUE LEGIONS` and a standalone army root, chapter identity precedence, and the library-only Unaligned Forces catalogue.
- The universal branch's test named `every registered faction name and ALN alias resolves to its own catalogue root` is superseded in the current branch by `every standalone catalogue faction name and registered alias routes to its own root`, together with a separate test that Unaligned Forces cannot own a force. No test gap was identified there.
- The current `catalogue-roster-xml.js` is longer than the universal version and is exercised by current multi-force serialization tests. It was retained; no XML serializer replacement was justified.

Decision: retain the current multi-faction router, faction source registry, and ROSZ serializer. Their additional safety behavior and regression coverage are material advancements, not candidates for wholesale porting from the universal branch.

## Fixture inventory difference and follow-up boundary

The universal branch contains dedicated executable fixture tests that were not included in the initial comparison of the two shared test files. The universal test directory includes:
- Custodes parser and integration tests covering the source-backed 1,860-point list, 970-point legacy list, 1,000-point Knight-Centura list, 2,000-point variants list, and 3,000-point roster.
- A combined Death Guard/Aeldari integration file covering two Death Guard source rosters and one Aeldari source roster.
- Necron parser and catalogue integration tests covering the 1,995-point structural roster and 500-point legacy variants.
- Separate fixture directories with pinned Custodes, Aeldari, and Necrons catalogue data and attribution notes.

The current branch does not yet contain those dedicated test files or their Custodes/Aeldari/Necrons fixture packs. Its own `tests/catalogue-integration.test.js` contains the pinned Death Guard catalogue tests and additional synthetic/inline integration cases; it does not yet include the dedicated source-backed Custodes/Aeldari/Necrons cases listed above.

Correction to the earlier narrow scan: the extra ALN HTML and catalogue snapshots are in fact wired into dedicated executable test files on the universal branch (`aln-custodes-fixture.test.js`, the `custodes-*.integration.test.js` files, `death-guard-catalogue.integration.test.js`, and `necrons-parser.test.js`). They are not orphaned assets. The earlier scan had examined only `converter.test.js` and `catalogue-integration.test.js`, which was insufficient to establish that conclusion.

Decision: these dedicated fixture tests are now a high-priority selective-port candidate. Port them together with their exact ALN HTML, catalogue snapshots, game-system file and attribution notes, then reconcile any assumptions against the newer current-branch resolver rather than assuming they will pass unchanged. No test execution or deployment was performed during this source audit.

## CI status check: distinguish the open PR from the active branch

The repository's current `.github/workflows/test.yml` runs on pull requests and pushes to `main`; it does not run on ordinary pushes to `feat/all-factions-resolution-v2`. The current active branch head at this audit point is `5a95548b3079cd75dda468ba42e87db8b3670ef3`, and GitHub reports no workflow runs for that commit's `push` event.

The repository has one open pull request, PR #1, whose head is `feat/universal-catalogue-upload` at `010b6832e1c01cf1e98ee000162c1bbcd649336d`, not the active all-factions branch. GitHub reports successful completed Actions runs for that PR head:
- Converter tests: the `npm test` step completed successfully.
- Faction catalogue audit: the `npm run audit:factions` step completed successfully.

These green runs belong to the universal branch's PR head. They do not validate the current `feat/all-factions-resolution-v2` commits or the new tests authored there. The PR description separately claims 147/147 tests passed, but this audit relies only on the observable successful workflow-step conclusions and does not transfer that test count to the current branch.

Decision: keep the current branch's test suite and faction audit deferred as planned; do not treat PR #1's CI as validation of this branch. Before final acceptance, run the workflows against the reconciled branch (normally by opening/updating its pull request) and then perform the five-entry YellowScribe/TTS manual batches.

## Source-backed fixture suites selectively ported

The dedicated fixture suite and its inputs have now been copied into the current branch without replacing the current parser, resolver, routing, or serializer implementation.

Added test files:
- `tests/aln-custodes-fixture.test.js`
- `tests/custodes-catalogue.integration.test.js`
- `tests/custodes-legacy-layout.test.js`
- `tests/custodes-knight-centura.integration.test.js`
- `tests/custodes-2000pt-variants.integration.test.js`
- `tests/custodes-3000pt.integration.test.js`
- `tests/death-guard-catalogue.integration.test.js` (also contains the source-backed Aeldari integration case)
- `tests/necrons-parser.test.js`

Added inputs:
- Five Custodes ALN HTML snapshots, plus the pinned Custodes catalogue and game-system file.
- One Aeldari ALN HTML snapshot, its pinned root catalogue, minimal linked library, and game-system file.
- Two Necrons ALN HTML snapshots, plus the pinned Necrons catalogue and game-system file.
- Two additional Death Guard ALN HTML snapshots, reusing the existing pinned Death Guard catalogue pack.
- `tests/fixtures/ALN-SOURCES.md` records the original public ALN page URLs; each catalogue folder retains its source attribution note.

The port adds 13 test declarations: one Custodes parser case, five Custodes catalogue integration cases, three Death Guard/Aeldari source-roster cases, and four Necron parser/catalogue cases. A static source scan now finds 213 line-start `test(...)` declarations across the current branch's test files. This is a count of authored test cases only, not a passing test result.

The new cases preserve deliberate negative outcomes as part of the expected behavior: oversized Custodes Guard/Allarus selections, two Death Guard Plague Marine constraint violations, two unresolved Aeldari selections, and the unsupported Necron Tetrarch enhancement is expected to remain visible as a note without blocking valid model import. The 500-point Necron legacy fixture expects valid single-model Tetrarch variants to resolve, while its multi-model Immortals and Lychguard are deliberately blocked because the older ALN layout supplies no reliable per-model breakdown.

The test files and their fixture inputs were copied from the universal branch at its current PR head. They have not been executed against the current branch. In particular, the newer current-branch parser/resolver may expose expectation differences; those must be reconciled in the final automated validation phase, not assumed away. No YellowScribe/TTS or production deployment validation was performed.


## Static compatibility audit of the ported fixture suites

A source-level compatibility pass was completed after the fixture port. This pass deliberately did not execute Node tests or invoke the live catalogue loader.

- All eight newly added test files import modules and named exports that exist on the active branch: the ALN parser/legacy merge, catalogue XML parser, catalogue pipeline, and faction source registry.
- Every fixture path referenced by the new test helpers is present in the active branch. The Custodes, Aeldari, Necrons, and Death Guard packs each include the root catalogue and game-system file expected by their respective loaders; the Aeldari test also references the included Aeldari library catalogue.
- The root catalogue names in the pinned XML files normalize to the exact built-in alias registry keys used by `getDefaultFactionAliases`: `Imperium - Adeptus Custodes`, `Xenos - Aeldari`, `Xenos - Necrons`, and `Chaos - Death Guard`. This confirms that the intended French ALN aliases are selected by the current pipeline for all four fixture packs.
- The Aeldari test's `Asuryani` faction label is registered as an alias of the Aeldari catalogue in the current source registry. The Necron legacy tests use the current branch's retained `normalizeLegacyAlnList` / `mergeAlnParserResults` API, and the Death Guard scoped Plague Marine assignment is present in the default alias configuration.
- The negative assertions are consistent with the resolver's fail-closed design: unresolved or ambiguous equipment, unsupported enhancements, and catalogue constraint warnings make a report not ready rather than being silently discarded. This confirms the intent of the tests, not the exact runtime outcome of each fixture.

No definite import, fixture-path, root-catalogue-key, or source-registry mismatch was found in this static pass. The detailed expected counts and exact per-model equipment selections still require the deferred automated test phase; source inspection alone cannot establish that they pass. No code changes were justified by this audit, and no test, deployment, YellowScribe, or Tabletop Simulator validation was performed.


## Follow-up fixture compatibility corrections

The detailed static pass identified nine assertions in six ported test files that expected the structural parser or merged parser to populate a roster-wide faction name. That expectation conflicts with the active branch's deliberate multi-faction contract: `extractAlnListJson` and `mergeAlnParserResults` retain `faction: "Non spécifiée"`, while unit-level `factionKeywords` carry the evidence used by the source registry.

Those assertions were corrected in the Custodes parser/variant/3,000-point/Knight-Centura tests, the Death Guard/Aeldari source-roster tests, and the Necron structural/legacy parser tests. Each now checks the neutral roster field and separately verifies that `resolveFactionCatalogue(parsed.faction, parsed.units)` identifies the expected catalogue. This preserves and exercises the current branch's mixed-faction-safe design rather than reintroducing a roster-wide guess.

A second fixture-specific issue was found in the Typhus card heading `Meneur : [Seigneur de Guerre] Typhus`. The current parser previously removed the leader prefix first and then failed to recognize the Warlord marker exposed behind it. `converter.js` now strips recognized leading role and Warlord markers iteratively, so both `Meneur : [Seigneur de Guerre] Typhus` and `[Seigneur de Guerre] Meneur : Lord of Contagion` are normalized correctly. A focused regression test was added to `tests/converter.test.js`.

Commits for these corrections:
- `ff7f2c08`, `e198464c`, `177bd9a8`, `bef01b09`: Custodes faction-routing expectations.
- `b6f76a85`: Death Guard and Aeldari faction-routing expectations.
- `f3ad0877`: Necron structural/legacy faction-routing expectations.
- `00b60cbf`: parser fix for Warlord and leader prefix ordering.
- `7a221b16`: regression test for both prefix orders.

The current test directory contains 18 test files and 213 line-start `test(...)` declarations. This count is static source inventory only. None of the automated tests, live ALN conversions, YellowScribe imports, Tabletop Simulator imports, or deployment steps have been run as part of this phase.


A final pass over the Necron fixture also showed that the structural parser did not yet recognize the `Appui :` heading prefix used by the Plasmancer card. The parser now recognizes `Appui` and `Support` independently from `Meneur` / `Leader`, exposes `isSupport` on parsed unit records, and retains the original role label. The focused converter regression test now covers the Plasmancer support role alongside both Warlord/leader prefix orders. This closes the parser-level assumption used by the Necron fixture; the full parser and catalogue test suites remain unexecuted.


## Legacy Necron layout reconciliation

The 500-point Necron fixture uses the older ALN page layout and contains no structural `.nom` unit-card elements, so it is parsed through `parseAlnHtml` and `normalizeLegacyAlnList`. A further static compatibility pass found that this path did not retain the leading `[Seigneur de Guerre]` marker as metadata and did not collect the `Optimisations` field. The legacy normalizer also left the Warlord marker attached to the unit name, preventing the clean French unit alias from being selected.

Corrections made:
- `normalizeLegacyAlnList` now strips leading Warlord and role prefixes from the normalized unit name while preserving the original heading as `sourceName`; it restores `warlordLabel`, `isWarlord`, `roleLabel`, `isLeader`, and `isSupport` when those markers are present.
- The legacy `parseAlnHtml` path now collects `Optimisations` / `Enhancements` lines into the parsed unit's enhancement metadata.
- The legacy Necron test now distinguishes resolved single-model characters from the two multi-model squads whose composition is not explicitly provided. It expects both Tetrarch variants and the Plasmancer to resolve, but expects Immortals and Lychguard to remain blocked by the existing reliable-model-breakdown safeguard. Their equipment is still asserted as correctly parsed input; it is not exported using guessed model composition.
- The Tetrarch Warlord flag is checked on the actual `resolvedUnits[].alnUnit` record. It is not incorrectly asserted as an equipment selection; the serializer handles Warlord through the BattleScribe category link.

Commits:
- `40c9714e`: preserve Warlord and role markers in legacy ALN cards.
- `0506f3f5`: retain enhancements from legacy ALN cards.
- `fc237be0`: align the legacy Necron resolver test with fail-closed multi-model behavior.

These are source and assertion corrections only. The legacy parser, catalogue resolution, generated ROSZ, and manual YellowScribe/TTS import have not been executed in this phase.


## Necron enhancement readiness expectation corrected

The imported Necron structural test originally treated the unmatched `Ankh de Destroyer` enhancement as a unit-blocking failure. That expectation contradicted the current pipeline contract and the existing ROSZ regression test: unmatched ALN enhancements are surfaced through `unmatched_enhancement` and `preservedAsNotes`, but they do not make a valid model loadout unready.

The Necron structural fixture now expects all 18 entries to remain ready when their model wargear resolves, including the Overlord carrying the unsupported enhancement note. The test continues to assert that the note and warning remain visible. This does not claim that the enhancement has catalogue/gameplay effects; it is retained as source metadata only.

Commit: `e52592bd` (align Necron enhancement readiness with the non-blocking-note contract).


## Legacy Custodes layout reconciled with fail-closed model composition

The 970-point Custodes legacy fixture, like the 500-point legacy Necron page, has no structural `.nom` unit-card elements and enters through the legacy text parser. It contains five multi-model squads (15 models total) but no per-model breakdown. The previous imported test expected all five to resolve, which contradicted the active resolver's explicit safeguard against guessing multi-model composition.

The test `tests/custodes-legacy-layout.test.js` was changed to verify:
- the five ALN units, points total and model count are parsed;
- the faction is identified as Adeptus Custodes by the legacy parser;
- all five unit names route to the intended catalogue entries;
- each unit remains blocked with the missing reliable per-model breakdown warning;
- model-level equipment counts from the legacy page are retained in the parsed input.

This is a deliberate safety boundary, not a catalogue alias failure. It does not claim that those five squads are exportable from the legacy page. Commit: `042684b4`.


The legacy normalizer's marker recovery also received its own focused regression test in `tests/aln-list-merge.test.js`. It covers both Warlord/leader prefix orders, preservation of the verbatim source heading, the Warlord metadata flag, and the distinction between `Meneur` and `Appui`. This raises the static inventory to 213 line-start test declarations across 18 files; the test remains authored but unexecuted.


## Death Guard Typhus Warlord assertion aligned with roster serialization

The second source-backed Death Guard roster test had asserted that Typhus received a model equipment selection named `Warlord`. In the active serializer, Warlord is represented as a roster category (as verified by the existing serializer regression), while the source metadata remains `alnUnit.isWarlord`. The test now checks the flag on the resolved Typhus unit instead of treating it as wargear. Commit: `cce735b0`.


## Parser merge preserves role and Warlord metadata

The structural/legacy merge previously spread structural fields over the legacy record without distinguishing meaningful values from empty defaults. That could erase a role or Warlord marker recovered by the legacy parser when the structural card parser had left those fields blank. The merge now prefers non-empty structural labels, falls back to legacy labels, and recomputes `isLeader` / `isSupport` from the selected role. Warlord state is retained from either parser.

The existing merge regression case now checks both a Warlord leader recovered from the legacy record and an `Appui` support role recovered from a second legacy record, while confirming that structural model breakdowns and legacy equipment enrichment remain intact. Commits: `dcb98dd2` (merge correction) and `d0c7db1a` / `1246f05d` (regression coverage). No automated test was executed.


## Custodes Caladius equipment alias gap closed

The ALN Caladius card requests `Coque blindée`, while the pinned Custodes catalogue exposes the linked option as `Armoured hull`. Unlike its two weapon components, the hull has no ALN weapon profile to use for characteristic-based matching, and there was no explicit alias. Added the source-backed mapping `Coque blindée` → `Armoured hull` to the Custodes default equipment aliases and asserted it in `tests/faction-aliases.test.js`. The existing Caladius integration assertion already checks that `Armoured hull` appears in the resolved equipment report.

The two Caladius weapon labels remain handled by exact weapon-profile comparison against the catalogue's `Arachnus Blaze Carronade` and `Twin lastrum bolt cannon`; no fuzzy name matching was introduced. Commit: `f2f4ac75` (alias), `5e1efb71` (alias regression assertion).


## Death Guard Lord of Virulence gear verified by model-scoped profiles

A source-label scan found no explicit alias for ALN's `Gantelet de la Peste lourd` or `Gerbe-peste jumelé`. No global alias was added. Inspection of the actual Lord of Virulence model's linked options in the pinned Death Guard library confirms that its own linked `Power fist` profile exactly matches the ALN melee profile (Melee, 5 attacks, 2+, Strength 8, AP -2, Damage 2), and `Twin plague spewer` matches the ALN ranged profile (12", D6, N/A, Strength 5, AP -1, Damage 1). The library also contains generic `Power fist` entries for other model types with different profiles, so relying on the model-scoped profile match is materially safer than adding a global name alias.

The second Death Guard source-roster integration test now asserts that the Lord of Virulence resolves with exactly `Power fist` and `Twin plague spewer`. This remains an authored assertion, not an executed result. No additional code mapping was necessary. Commit: `627fefcf`.


## Test-source coherence and equipment reconciliation pass

The Death Guard source-roster integration test referenced `equipmentNames(report)` after the profile-matching assertion was added, but the helper had not yet been declared in that file. Added the same report-flattening helper already used by the Custodes and Necron tests. Commit: `d21fdbcd`. This was a static source defect; no test was run.

A further cross-check of the source fixture labels against the pinned faction catalogues and the built-in alias tables found the following remaining labels without direct name aliases:
- Custodes: `Vexilla`, plus Caladius weapon labels that have explicit catalogue entries and ALN weapon profiles.
- Death Guard: `Gerbe-peste jumelé`, `Gantelet de la Peste lourd`, `Gantelet énergétique`, and `Lakrimae`. The latter two have direct catalogue/alias paths; the first two are covered by model-scoped weapon profiles on the exact character models.
- Aeldari and Necrons: no remaining source equipment labels in the scanned roster fixtures lacked either an alias or a catalogue/profile candidate.

The Caladius hull gap was already closed with the explicit `Coque blindée` alias. The remaining labels were checked against catalogue contents; no speculative global aliases were added. Exact model/profile matching is retained where the same generic weapon name appears on models with different statistics. This is a text-level inventory only, not a resolution result or test pass.


## Quantity-aware catalogue wargear validation

The Aeldari Wraithlord fixture exposed a false negative in `validateEquipmentGroups`. The BattleScribe group for Wraithlord Wargear 3 and Wargear 4 each requires exactly two selections. ALN explicitly lists two Missile launchers and two Flamers, but the validator counted unique selected option IDs, so each repeated option was incorrectly counted once and failed the minimum of two.

A direct switch to `selectedOptionCounts` would have introduced a different bug: those values are squad-wide quantities, so three Guardians each carrying one Shuriken catapult would appear to violate a per-model max-one rule. The resolver now carries a separate `selectedOptionConstraintCounts` map alongside the unchanged serialized `selectedOptionCounts`:
- requested item totals remain available for ROSZ serialization;
- per-model counts (the `constraintCount` used during matching) are used for model-level min/max validation;
- composite parent choices count once per parent, even when multiple linked child entries are selected;
- catalogue defaults inherit the quantity needed to satisfy the declared minimum for their group.

The Aeldari source-roster test now expects 15/17 entries to be ready and verifies the Wraithlord's two Missile launchers and two Flamers. Storm Guardians and Warp Spiders remain deliberately unresolved. A focused converter regression covers repeated single-option quantities, a three-model squad carrying one option per model, over-selection beyond max two, and a composite parent with two linked pieces of equipment.

Commits:
- `ffbd8aab`: initial quantity-aware group validation.
- `d6932255`: preserve per-model counts separately from squad-wide export quantities.
- `f7ac002c`: Wraithlord and over-selection regression cases.
- `929865fa` and `2b6ba1d7`: squad-total and composite-parent regression cases, plus updated Aeldari source-roster expectation.

This is a source-level correction and updated test expectation only. Automated tests remain deferred to the agreed final validation phase.


The validator also converts child-item quantities back into parent-selection quantities using each linked option's exact min/max amount when available. Thus a single composite parent containing two copies of one item and one of another still occupies one parent selection, while a standalone option selected twice occupies two selections. The mixed-variant splitter now uses the same per-model quantities to derive variant model counts and preserve squad-wide serialized quantities. This prevents a fix for repeated standalone items from miscounting composite bundles such as the Deathshroud Champion's double gauntlets.


## Repeated named-model loadouts and mixed composite quantities

The quantity-aware validator received one more static edge-case pass. ALN's named `.figs` blocks describe individual physical models, while the resolver groups identical catalogue model entries together before export. Summing each block's constraint quantity would incorrectly make three models carrying one copy of the same weapon each look like a single model carrying three copies. The resolver now aggregates those constraint quantities by their maximum per-model amount while continuing to sum the full equipment totals for ROSZ serialization.

When repeated same-model blocks assign different quantities of the same catalogue option, the resolver cannot safely represent those variants using one aggregate model record. It now emits an explicit inconsistency warning and blocks the loadout rather than taking the maximum and silently losing the difference.

The focused quantity regression now covers:
- one Wraithlord with two Missile launchers and two Flamers;
- over-selection beyond the Wraithlord's max-two groups;
- three Guardian Defenders each carrying one Shuriken catapult, with total export quantity three but per-model constraint quantity one;
- three repeated named-model equipment blocks with consistent quantities, and a deliberately inconsistent quantity pattern that must remain blocked;
- one composite parent containing two Plaguespurt gauntlets and one Manreaper, counted as one parent choice;
- a mixed three-model Blightlord group split into one double-gauntlet/Manreaper variant and two Combi-bolter/Manreaper variants, while preserving the total quantities;
- a required default option in a group with min/max two, which must create two default copies.

The change also removes a redundant overwrite in the variant splitter so the per-model quantities calculated for each split record are preserved. The current static inventory remains 213 line-start `test(...)` declarations across 18 files. These new assertions are authored only; no automated tests have been executed.

Additional commits:
- `d8a1753d`: keep repeated named-model rows from inflating per-model constraint counts; remove the redundant variant-map overwrite.
- `cb407933`: regression for repeated named-model blocks.
- `092d3309`: block inconsistent same-model per-model quantities.
- `583de25d`: regression for inconsistent named-model quantities.
- `a7a000d7`: mixed composite bundle quantities across a split multi-model group.
- `2c0c1dbe` and `88336e20`: required defaults with multi-slot group minimums and regression coverage.

The separate `selectedOptionConstraintCounts` map is internal to resolution and is not serialized by `catalogue-roster-xml.js`; serialized item quantities continue to use `selectedOptionCounts`.


## Equipment profile aliases now resolve complete ALN weapon-profile sets

A static review of `equipmentProfileAliases` found that the resolver looked up the configured alias using each weapon-row name, although the configuration keys are equipment labels and their values identify one or more ALN weapon-profile row names. This left the array mappings used for Custodes multi-mode weapons and Aeldari missile launchers disconnected from the profile rows they were meant to reference.

The resolver now builds the profile set for each configured equipment label from the named ALN weapon rows. It accepts both a single profile name and an array of profile names, and only installs the mapping when every configured row exists and is individually unambiguous. When name matching does not uniquely identify catalogue wargear, the candidate option must match every profile in the configured set, not just one of the modes. This prevents a catalogue option that only resembles the ranged mode of a two-mode weapon from being selected when its melee profile does not match.

The existing Custodian Guard profile-alias regression now includes a decoy weapon with only the ranged profile. The `Lance de gardien` alias must still resolve to `Guardian spear`, whose catalogue option matches both ALN ranged and melee rows. The existing singular/plural Death Guard profile-alias fixture continues to exercise the one-profile mapping form.

Commits:
- `a209eabd`: resolve equipment profile aliases from item labels to complete ALN profile sets.
- `9eacc318`: ensure all configured weapon modes identify the same catalogue option.

These are source and regression-test changes only. The 213 authored test declarations remain unexecuted.

## Coverage statique des profils d'armes configurés

Une vérification croisée des valeurs de `equipmentProfileAliases` avec les instantanés HTML ALN référencés dans `tests/fixtures/ALN-SOURCES.md` confirme la présence textuelle de chaque nom de profil configuré dans au moins une fixture de sa faction :
- Adeptus Custodes : 8 alias, 17 références de lignes de profil, réparties entre les cinq fixtures Custodes.
- Aeldari : 3 alias, 6 références configurées ; les deux alias de lance-missiles partagent volontairement les mêmes deux lignes ALN.
- Necrons : 2 alias, 4 références de profils.
- Death Guard : 1 alias, 2 références de profils.

Cela représente 14 alias et 29 références configurées couvrant 27 noms de profils distincts. Le contrôle a porté sur la présence des chaînes dans les fichiers sources, sans exécuter le parseur ni vérifier une conversion. Il ne prouve donc ni l'unicité de chaque profil dans un roster précis ni la réussite de la résolution ; le code continue de refuser l'installation d'un alias si une ligne est absente ou ambiguë au moment du traitement.

## Composite parent selections now reject inconsistent child quantities

A further static edge-case review found that `validateEquipmentGroups` converted every selected child entry back into a parent-selection count, then used the maximum count for all children sharing one composite parent. That was correct for bundles whose linked quantities all imply the same number of parent selections, but it could hide a malformed bundle when two selected children implied different parent counts.

The validator now compares the derived parent-selection count for every selected child under the same parent ID. If the counts disagree, it emits an `equipment constraint` warning and marks the loadout unready rather than allowing the maximum to conceal the mismatch. The existing top-level quantity regression now includes a composite parent with two copies of child A and one copy of child B; that case must remain blocked. The existing valid double-gauntlet plus one-Manreaper bundle remains covered separately.

This is a source-level correction and an authored regression assertion. The automated test suite has not been run; the static test inventory remains 213 declarations across 18 files.

## Ambiguous squad-equipment allocation no longer relies on a matching subgroup count

The multi-model equipment allocator previously treated an equipment quantity equal to exactly one candidate model type's headcount as sufficient evidence to assign all those copies to that type. Static review showed this was not unique evidence: the same catalogue item could also be carried by a subset of another eligible model type, and the ALN unit-level total alone does not distinguish those allocations.

The resolver now retains the automatic multi-candidate allocation only when the quantity equals the combined headcount of every eligible model type. When it matches one subgroup but not all eligible models, the equipment remains ambiguous and the roster must provide an explicit `unitEquipmentAssignments` mapping. The existing squad-allocation regression now covers both an eight-copy ambiguous case and a nine-copy case that exactly equals the Plague Marine subgroup size; both remain blocked without the explicit mapping and resolve when the mapping is supplied.

This is a source-level safeguard plus additional assertions inside an existing test declaration. The 213 test declaration inventory is unchanged, and no automated test has been executed.

## Profile aliases now validate unique name-alias matches too

A review of the real Custodes defaults showed that `Lance de gardien` has both an equipment-name alias to `Guardian spear` and a two-row profile alias for its ranged and melee modes. The matcher previously consulted ALN profiles only when the equipment name produced zero or multiple catalogue candidates. Because the name alias produced one candidate, the configured complete profile set was skipped in this real path; the earlier focused regression did not include both alias maps together.

The matcher now treats configured ALN profile rows as a verification constraint even when a name alias resolves to exactly one catalogue option. When a name candidate exists, it must also match every configured ALN weapon row; when no name candidate exists, complete profile matching can still discover the catalogue option. The regression now supplies both aliases together and confirms that a misleading single-mode `Guardian spear` profile is rejected because it does not match the ALN melee row.

This is a source-level correction and expanded assertions inside the existing profile-alias test. No test was executed.

## Additional-model composition aliases now preserve the source squad and consume their marker

A static review of the existing Plasmacyte regression exposed a mismatch between its explicit configuration and the resolver implementation. The fixture marks `Plasmacyte` as `additional: true` and `skipEquipment: true`, expecting three Ophydian Destroyers plus one Plasmacyte. The resolver previously ignored both flags: it subtracted the Plasmacyte count from the Destroyer row and later attempted to match the Plasmacyte marker as equipment. That behavior contradicted the existing assertion.

The resolver now retains the generic source-row count for `additional: true`, appends the requested catalogue model, and includes explicitly additional models in the expected resolved total. For `skipEquipment: true`, the source line is consumed as a composition marker and filtered out before the equipment resolver runs. Repeated aliases for the same source/target pair must also agree on count and both flags.

The Plasmacyte assertion checks that the Destroyer count remains three and the additional Plasmacyte count is one. The same existing test declaration now also covers the replacement form: a specialist model is split out of the generic source row, and its composition marker is skipped by wargear matching. The implementation and README now describe both forms. No automated test was executed.

## Incomplete explicit weapon-profile aliases cannot fall back to name-only matching

The profile-alias verification pass revealed one remaining fail-open path: if an explicitly configured multi-row profile alias could not be constructed because one source row was missing or ambiguous, the matcher simply had no profile data and could still accept a unique equipment-name alias. For a two-mode weapon, that could let a ranged-only source record pass even though the required melee row was unavailable.

The resolver now records an unresolved sentinel for explicit profile aliases that cannot be assembled, unless a valid raw profile for the same equipment label is already available. When a requested equipment label hits that sentinel, the candidate is rejected instead of reverting to name-only matching. The existing profile-alias test now also covers a missing melee row and expects the weapon to remain unresolved.

This is source and regression-assertion work only. No test was executed.

## Contradictory ALN statlines cannot collapse into one catalogue model selection

The model aggregation path grouped ALN breakdown rows by resolved catalogue model entry ID. If two rows resolved to the same model but supplied different stat profiles, the prior code kept the first row's stats, added a warning, and continued to mark the loadout ready. That could hide a genuine composition conflict when an exact name resolved to a model without its own Unit profile or when the source statlines were too incomplete to reject the name earlier.

The resolver now compares overlapping stat characteristics by normalized key and value, ignoring harmless object-property order and treating missing characteristics as unknown. If two rows assigned to the same catalogue model disagree on an actual shared characteristic, the later row is recorded in `unresolvedModels` and the loadout is blocked. The existing model-allocation regression now includes two identically named rows with conflicting Toughness values and expects a fail-closed result.

This is a source-level correction and additional assertions inside an existing test declaration. No automated test was executed.

## Variable linked quantities are no longer treated as one default child per parent

A consistency audit compared the two composite-resolution paths. The multi-model composite solver already refuses to infer a child-per-parent quantity when a link has non-exact min/max constraints. The per-model group validator, however, fell back to `option.number` (usually 1) for the same variable link. A selected item count could therefore be converted into a guessed number of parent selections. Catalogue defaults could be affected by the same fallback.

The resolver now uses one shared helper for both paths. A linked amount is considered exact only when every applicable parent-selection min and max constraint agrees on one value; contradictory duplicate constraints, a one-sided range or a variable range return unknown. Selected variable-quantity links now produce a blocking equipment-constraint warning. A default option with an unknowable linked amount is not silently assigned a guessed count and the required group remains blocked.

The existing quantity regression now includes both a selected option with a 1-to-2 linked quantity and a required default with the same variable range; both are expected to remain unready. No automated test was executed.

## Child-model category links are preserved in ROSZ selections

A serializer audit counted catalogue category links on model entries in the pinned fixtures. The Custodes catalogue has 16 model entries with categories, the Necron catalogue 33, the Death Guard library 26, and the Aeldari Craftworlds catalogue 46. These include classifications and roles such as Character, Epic Hero, Leader, Vehicle, Walker and faction keywords.

The resolver already retained `model.categoryLinks`, but `serializeResolvedModel` omitted them when emitting child model selections inside a unit. Parent unit categories were present, which could conceal the loss when only inspecting the force-level selection. The model serializer now accepts a category-rendering callback, and the unit serializer passes the existing GST-aware category renderer for each child model. The top-level model-entry path continues to write its categories once at the top-level selection.

The existing generic ROSZ integration test now gives the Plague Marine child model an Infantry category and asserts that the category appears on the generated roster. No automated test was executed.

## Partial model-group wargear now fills defaults or blocks incomplete assignments

A static walkthrough of the Drukhari ALN examples exposed a general model-composition case in the shared resolver: one special weapon may be assigned to only one model in a multi-model group, while the catalogue defines a default weapon for the remaining models. Previously, `applyDefaultSelections` added a default only when no option at all had been selected in that group. A partial selection therefore suppressed the default for every other model. Conversely, when a required group had no default, the validator checked the representative per-model quantity but did not prove that the selected option accounted for every physical model.

The resolver now derives the number of model instances covered by each selected parent option from the total serialized count and its per-model constraint quantity. In a max-one group, different parent choices are treated as disjoint model variants; an exact catalogue default is filled for the remaining model copies and the existing exclusive-group splitter serializes them as separate selections. If a required group has no default and its options do not cover every model, the loadout is blocked. Where multiple non-exclusive parent selections do not prove which models are covered, the resolver fails closed rather than assuming an allocation.

The existing quantity regression now covers one Dark lance plus one default Splinter rifle across two Kabalite Warriors, expecting two separate one-model selections. It also covers the same partial assignment in a required group without a default and expects the loadout to remain unready. These are authored assertions; no automated test was executed.

## Drukhari candidate mappings started

Added a source-backed Drukhari candidate mapping sheet at `docs/drukhari-aln-mapping-candidates.md`. It compares the pinned Drukhari root catalogue against two public ALN lists, records model-entry versus unit-entry routing, and documents the French equipment labels that have concrete catalogue targets. The first roster reports 1,995 points, 78 models and 20 unit selections; the second supplies additional evidence for Wyches, Wracks, Succubus, Haemonculus, Reavers and Hellions.

Built-in top-level unit aliases and per-unit equipment aliases for the first roster have been added under the normalized `xenos drukhari` catalogue key in `faction-aliases.js`. The aliases intentionally keep context-dependent labels such as `Ailerons acérés` scoped to Raider, Venom or Ravager rather than forcing one faction-wide target. Model composition and the Solarite/Sybarite/Klaivex/Nightfiend special-role assignments remain open until an ALN source fixture is committed and parsed in regression coverage. Drukhari remains In progress. No tests have been executed.

The existing built-in faction-alias test now also checks the Drukhari root key, representative unit aliases, the Raider/Venom/Ravager-specific `Ailerons acérés` targets, the complete two-row Demiklaives profile alias, the Cronos tentacle target, and the scoped Kabalite/Solarite model allocations. A structured integration test loads the pinned Drukhari root with the existing Aeldari dependencies and builds seven roster records from source-observed values. It covers Lady Malys, Archon, Raider, Venom, two Cronos, and both Ravager heavy-weapon variants; the Cronos case requires one Spirit vortex and one default `None` selection across two models. A second parser-to-catalogue test uses synthetic ALN-shaped HTML cards to verify the Kabalite ten-model split (Sybarite plus nine Kabalite Warriors), the Sybarite's separate equipment, and the four-Scourge plus one-Solarite split with the Solarite's separate loadout. These are parser-shape regressions built from observed source labels, not tests of an archived raw ALN page. Incubi Klaivex/Nightfiend composition, the original public-page HTML parser path, full ROSZ/Yellowscribe/TTS acceptance, and all test execution remain open.

## Drukhari pinned-catalogue integration regression authored

The pinned Drukhari root and attribution note are now stored under `tests/fixtures/drukhari-11e/`, reusing the existing Aeldari shared catalogue, library and Warhammer 40,000 game-system fixture. The new `tests/drukhari-catalogue.integration.test.js` structured regression supplies seven source-derived unit records: Lady Malys, Archon, Raider, Venom, two Cronos, and two Ravagers with separate heavy-weapon choices. It checks the context-dependent `Ailerons acérés` mappings, the two-cannon Venom composite choice, the three-count Dark lance and Disintegrator cannon Ravager options, and the partial Cronos wargear allocation across two models (one Spirit vortex, one default `None`).

The test uses structured ALN-equivalent records based on the public roster's labels, model counts and profiles; it does not yet feed the raw public HTML through the ALN parser, nor does it test the Kabalite Sybarite, Scourge Solarite, Incubi Klaivex or Mandrake Nightfiend blocks. All assertions remain unexecuted. Drukhari stays In progress. The current static test declaration inventory is 214 declarations across 19 test files.

## Drukhari parser-to-catalogue composition regressions authored

The existing Drukhari integration test file now contains a second top-level test. Its Kabalite card checks that a single generic profile row plus one named Sybarite `.figs` block becomes a Sybarite and nine Kabalite Warriors. It verifies separate Sybarite equipment, the explicit four Splinter rifles and four special weapons, nine Close combat weapons assigned to regular Warriors, and the fifth Splinter rifle added from the catalogue default. A second source-shaped card verifies one Solarite plus four regular Scourges, with four Dark lances and Close combat weapons assigned to Scourges and Blast pistol / Power weapon assigned to the Solarite.

Built-in per-unit settings now include the two model-name aliases and explicit assignments required by those structures. The test markup is synthetic and source-shaped; the raw ALN public-page HTML has not been saved as a fixture. The remaining Drukhari mixed squad cases include the Incubi Klaivex and Mandrake Nightfiend. The current static test declaration inventory is now 215 declarations across 19 test files. All remain unexecuted.

## Unit-level selection groups now resolve and serialize separately from model wargear

The Incubi catalogue exposes `Wargear 3` directly on the unit entry, not on the Klaivex or ordinary Incubi model entries. It offers a default `None`, one Incubi Shrine Token, or a linked 2x Incubi Shrine Token option. Before this change, the shared resolver only accepted equipment against model entries, and the ROSZ serializer only wrote child model selections. The unit-level choice was therefore omitted from the conversion path.

Added `resolveUnitSelectionOptions` to build a separate selectable-options tree from a unit entry while excluding its Models group. The pipeline now identifies unit-only ALN equipment labels, rejects labels that also match model-level options, resolves the unit options using the same quantity and default constraints as model gear, exposes the selections in the resolution report, and passes the separate unit selection loadout to the serializer. The serializer now exports a reusable `serializeResolvedOptions` routine so the selected unit options are written directly under the unit selection in ROSZ, alongside but outside the child model selections.

The Drukhari integration regression now covers one Incubi Shrine Token, the double-token option with count two, and default `None` when no token is listed. It also checks the Klaivex Demiklaives against the two ALN weapon modes and explicitly assigns the four Klaives to the four ordinary Incubi. The ROSZ string assertions verify the unit-level token appears before child model selections and is not attached to any model. These cases are authored only; no test has been executed.

## Shared linked selection-entry groups are now resolved on unit and model entries

A structural scan of the pinned faction catalogues found shared enhancement groups referenced by \`entryLink type="selectionEntryGroup"\` on unit/model entries. The pinned Custodes, Necrons, Death Guard and Aeldari catalogues contain 19, 18, 18 and 25 such links respectively. Before this correction, a model-level group link was incorrectly represented as a single direct equipment option named after the group (for example, "Enhancements"), while unit-level group links were excluded from the unit selection tree. The actual choices inside the shared group were therefore unavailable to the resolver.

The resolver now follows linked selection-entry-group targets for both model entries and unit entries, recursively includes nested inline or shared groups, preserves the entry-link and target-group path in \`entryGroupId\`, and keeps child selection paths under the linked parent. Model-level groups remain attached to their model selection; unit-level groups are resolved separately and serialized on the parent unit. The unit resolver continues to exclude the Models group so child models are not serialized twice. A per-recursion ancestry set prevents cyclic shared-group references from recursing indefinitely.

The existing pipeline enhancement regression now uses a shared linked group rather than an inline selection entry and checks the linked option path. The same test declaration also covers a unit-level shared upgrade group and confirms that the resulting option is reported separately from model equipment. These are authored static assertions only; no automated test has been executed.

## Raw equipment-name profiles cannot bypass an incomplete explicit profile alias

A follow-up check found a narrow fallback path in the equipment-profile index: when an explicit multi-profile alias was incomplete, the unresolved marker was only written if no raw weapon row existed under the equipment label. A raw row with that label could therefore mask a missing configured mode and allow the option to pass on partial profile evidence.

The resolver now installs the unresolved marker even when a raw row with the equipment label is present. A valid explicit profile set still takes precedence; an invalid or ambiguous configured set blocks name-only fallback. The existing profile-alias regression now includes a raw row named exactly like the equipment label while omitting its configured melee row, and expects the option to remain unresolved.

Source and assertion changes only; no automated tests have been executed.

## Enhancements resolve on unit or model scope and revalidate catalogue constraints

The shared linked-group work also exposed a scope mismatch in the enhancement pipeline. It searched only child-model options, even though the resolver can now expose selection groups attached directly to a unit entry. An enhancement linked at unit scope would therefore remain a note despite having one valid unit-level catalogue option.

Enhancement matching now searches both resolved child-model records and the separate unit-selection record. A unique match is attached to exactly one scope, while matches in both scopes remain ambiguous and are preserved as notes. When an enhancement is added, both serialized and per-model constraint quantities are updated and the affected selection groups are validated again. This prevents a post-resolution enhancement from silently creating a second selection in a max-one group.

The existing shared-group pipeline regression now covers a model-level enhancement, a unit-level enhancement alongside a unit-level equipment option, and a conflicting model-level enhancement that must fail a max-one group. These assertions are authored only; no automated test was executed.

## Model-level enhancements do not attach to an unidentified member of an aggregated model group

A final enhancement-scope check found that a unique catalogue option on a model type does not necessarily identify which physical copy owns that enhancement when ALN has aggregated several identical models into one model record. Adding a one-character enhancement to that record without splitting or identifying the physical owner could attach it to the whole model selection.

The pipeline now treats a model-level enhancement as ambiguous when its resolved model record represents more than one physical model. It is preserved as an ALN note rather than being serialized against the aggregate. Unit-level enhancement groups remain eligible because their separate unit selection is a single parent record. The existing enhancement pipeline test now covers the aggregated two-model case and expects the enhancement to remain a note.

This is source and assertion work only; no automated test was executed.

## Explicit enhancements replace automatically inserted default options in the same group

The shared enhancement regression now includes a linked `Enhancements` group whose catalogue default is `None` and whose selection limit is one. The loadout resolver inserts `None` while processing defaults, before the pipeline maps ALN enhancement labels. Without retaining default provenance, the later enhancement step would add the real enhancement beside `None` and falsely fail the group's max-one rule.

Model records now retain the IDs of options inserted automatically as catalogue defaults. When a uniquely mapped ALN enhancement targets that same group, the pipeline removes only those automatic default children and their counts before adding the enhancement, then reruns the group validator. Explicitly selected ALN equipment is not marked as an automatic default and is never silently removed. The existing enhancement regression now exercises this replacement path by requiring the default `None` before the enhancement is processed.

The change affects source and regression assertions only; no automated tests have been executed.

## Static validation of catalogue default-selection references

A structural scan of the pinned XML fixtures checked every `defaultSelectionEntryId` against the direct options of its owning inline or shared selection group. The scan found no orphaned default IDs in the current fixture catalogue set:
- Adeptus Custodes: 34 groups with defaults, zero missing targets.
- Aeldari Craftworlds: 161 groups with defaults, zero missing targets.
- Necrons: 75 groups with defaults, zero missing targets.
- Death Guard shared library: 66 groups with defaults, zero missing targets.
- Drukhari: 61 groups with defaults, zero missing targets.

This covers 397 group defaults across the five fixture roots/libraries. Linked `selectionEntryGroup` default references were also checked against the referenced shared group's own direct options. This is a static XML reference check for the catalogue fixtures available in this repository; it does not certify defaults across all 36 indexed faction roots or prove application import behavior. The full automated test run and YellowScribe/TTS acceptance remain deferred.

## Unique catalogue constraints can recover an ALN aggregate model composition

The public Drukhari roster `Drukhari : 2000 v11` lists five Mandrakes with five Baleblasts and five Glimmersteel blades, but the ALN card has no named Nightfiend equipment block. The pinned catalogue nevertheless requires exactly one Nightfiend and four to nine Mandrakes in the same Models group. Both models share the ALN statline and the same two linked equipment choices, so names and weapon profiles alone cannot distinguish the two model types.

The resolver now has a narrow fallback for a single aggregate ALN model row: if every candidate catalogue model belongs to the same selection group, all group and per-model min/max bounds are valid, the ALN statline does not contradict a candidate, and the total model count has exactly one integer solution across the candidate model ranges, it expands the row into that one catalogue composition. If there are zero or multiple solutions, it retains the existing unresolved-model block. This lets the Drukhari sample resolve as one Nightfiend plus four Mandrakes without guessing; both models then receive their five-count squad-level equipment through the existing allocation path.

The existing Drukhari integration regression now includes the aggregate five-model ALN record and asserts the exact model split and both weapons on each model type. It also removes the per-model min/max bounds in a cloned catalogue and verifies that the now-ambiguous composition remains blocked. The tests are authored but have not been executed. This remains a source-level expectation until the final automated and YellowScribe/TTS validation campaign.

## Drukhari leader compositions expanded with Wyches and Wracks

The second public Drukhari ALN roster provides additional source evidence for Wyches, Wracks, Succubus, Lelith Hesperax and Haemonculus. The pinned catalogue shows that the ten-model Wyches composition must be one Hekatrix plus nine Wyches; the five-model Wracks composition must be one Acothyst plus four Wracks. Both pairs share their unit statlines, so names/stat profiles alone do not identify the physical split, but the model-level min/max constraints give one integer composition for each total.

The existing Drukhari integration regression now includes structured cases for both squads. The Wyches case checks the Hekatrix's named Blast pistol / Power weapon loadout and the regular Wyches' default Hekatarii blade / Splinter pistol selections. The Wracks case uses per-unit aliases and explicit `unitEquipmentAssignments` for the four standard Wrack loadouts, exercising the composite matcher against three special-weapon + Torturer's tool bundles and one Twin torturer's tools choice; the Acothyst receives Stinger pistol + Power weapon. These are structured source-derived records, not archived HTML snapshots, and remain unexecuted.

The same regression now resolves the Succubus and Lelith Hesperax direct model entries through their matching Unit profiles and catalogue default melee selections. It separately asserts that the Haemonculus from the second source list remains unresolved: ALN reports W6, while the pinned catalogue Unit profile is W5. The exact translated alias is not allowed to override that contradiction. The ten-model Wracks variant, the remaining unit-level Wych weapon counts, Reavers and Hellions remain open.

## Reavers: exact leader composition, squad weapon allocation still open

The second public ALN list records a three-model Reavers squad with an `Arena Champion` named equipment block. The pinned catalogue's Models group requires one Arena Champion and two Reavers for a total of three models: the Arena Champion has a one-model bound, while Reavers have a minimum of two. The shared Unit statline alone does not distinguish them, so the existing unique catalogue-constraint composition inference is used.

The structured integration regression now constructs the three-model aggregate ALN row, supplies the named Champion block with Splinter rifle, Splinter pistol and Bladevanes, and asserts one Arena Champion plus two Reavers with the Champion's three catalogue selections. The squad-level quantities for the two regular Reavers (Splinter rifles/pistols, one Heat lance, two Bladevanes and one Cluster caltrops choice) are intentionally not forced into an individual assignment yet; their physical pairing is a separate allocation question. The test is authored, not executed.

## Hellions: unique Helliarch composition covered, special wargear remains open

The second public ALN list includes five Hellions, with a named Helliarch equipment block. The pinned catalogue's Models group requires one Helliarch and at least four ordinary Hellions, so a five-model aggregate row has one unique integer composition: one Helliarch plus four Hellions. The existing unique catalogue-constraint composition inference is used; no model-specific equipment inference is involved in this case.

The existing Drukhari integration regression now adds a five-model Hellions aggregate row and asserts the exact Helliarch/Hellion split. It also checks the Reavers default loadouts for the two standard models after inferring one Arena Champion plus two Reavers. The Helliarch's Stunclaw / Phantasm Grenade Launcher selections and the Reavers squad-level weapon distribution remain open. The structured test is authored but unexecuted.

## Aggregate plural labels are checked before weak singular model fallback

The new Hellions regression exposed an ordering trap in the composition resolver. `resolveModelName` can turn an ALN row such as `Hellions` into the singular catalogue model `Hellion`. Because the composition fallback previously ran only when name/stat/equipment resolution returned no model, the weak singularized match could assign all five models to the ordinary Hellion entry and bypass the catalogue's required Helliarch.

The composition inference gate now distinguishes exact model-name evidence from a plural-to-singular fallback. An exact ALN model label remains authoritative, but an aggregate row without an exact model label is checked against the unique catalogue group composition before any weak singular fallback can flatten the group. The existing Hellions regression asserts one Helliarch plus four Hellions from the five-model aggregate row. If constraints permit several splits, the resolver still refuses to infer one.

This is a source-level safeguard and an authored assertion; no automated test has been executed.

## Required empty unit-level selection groups are no longer discarded

A static review of `resolveUnitSelectionOptions` found that `resolveUnitGroups` discarded every group that had no currently resolvable options and no child groups. This was safe for an empty optional container, but unsafe when the group still declared a positive minimum selection count or a default selection ID: the group disappeared before default insertion and constraint validation, allowing a unit to look ready despite an impossible or broken catalogue requirement.

The unit-group resolver now retains empty groups that declare a required selection or a default. The existing unit-level upgrade integration test now also covers a unit with an empty `selectionEntryGroups` group requiring one selection; resolution must remain blocked and identify the required group in its unit-level constraint issue. Truly empty optional groups continue to be omitted.

This is a source-level safeguard and an additional assertion inside an existing test declaration. Automated tests remain deferred.

## Model discovery follows shared linked selection-entry groups

The model-composition walker previously traversed direct `selectionEntryGroups` beneath a unit but did not follow `entryLinks` whose type was `selectionEntryGroup`. Other resolver paths already supported shared group links for unit-level and model-level equipment, so a catalogue that stored its Models group as a shared linked group could expose its options without exposing any model records to the unit resolver.

Model discovery now follows nested groups, linked shared groups and direct model entry links recursively. Linked group IDs and target group IDs are both retained in the composite selection path, and the linked group's own constraints plus the link's constraints are attached to the discovered model records. Direct model links also retain the link/target composite path, and link-level model quantity constraints are merged with target-entry constraints before validation. An ancestor-ID guard prevents recursive catalogue group references from looping. The existing unit-level pipeline test now adds a unit whose only model composition is a linked shared Models group and asserts its resolved model path and count.

This is source and regression-assertion work only. No automated test was executed.

## Constraints attached directly to model and unit entries are enforced

A static pass over the resolved model record shape found that entry-level `constraints` were retained by `resolveModelEntries` and `resolveUnitSelectionOptions`, but the final quantity validator only checked the containing model-group constraints and the nested wargear-group constraints. A minimum or maximum attached directly to a model/unit selection entry could therefore be omitted from readiness checks.

The resolver now aggregates model records by their exact composite entry path and checks each entry's parent-scoped `selections` min/max constraints against that aggregate quantity. Aggregating before validation is important because one catalogue model entry can be emitted as multiple split loadout records while still representing the same selected catalogue entry. New assertions inside the existing unit-level pipeline test cover both a model entry requiring two selections when ALN supplies one, and a unit entry with the same mismatch.

This is source and regression-assertion work only. Tests have not been executed.

## Model-link constraints are preserved for direct and shared-linked models

The expanded model-discovery path also needed to preserve constraints declared on the `entryLink` itself. The target model entry can be valid while the specific link that exposes it imposes a stricter selection minimum or maximum. The model record now combines target-entry constraints with the link's constraints for both unit-level direct model links and model links nested inside shared selection groups.

The existing linked-model regression now covers a valid shared group link, then a linked model whose link-level minimum is two while ALN selects one. It separately covers a direct model entry link with the same mismatch. Both malformed selections must be blocked by the model-entry quantity validator.

This is source and regression-assertion work only. Tests have not been executed.

## Drukhari Wych equipment totals are retained as a blocked source/catalogue mismatch

The public Grioshka ALN list reports the ten-model Cérastes unit as one Hekatrix plus nine Wyches, with nine Splinter pistols, six Hekatarii blades and three Gladiatorial weapons. The pinned Drukhari catalogue requires each regular Wych to choose exactly one Wargear 3 parent: either the linked `Hekatarii blade, Splinter pistol` bundle or `Gladiatorial weapons`. These source totals do not reconcile to a unique valid selection: the nine pistols imply nine copies of the composite bundle's pistol child, while the six blades imply six copies of its blade child. The mismatch cannot be converted into a guessed six-plus-three split.

The existing Drukhari structured integration test now includes the source quantities and explicit candidate aliases/ownership to the regular Wych model, then asserts that the unit remains unready. The simpler default-only composition case remains separately covered; it is not presented as a complete import of the public roster's Wych equipment. The public ALN page was checked directly, and the pinned XML group structure was inspected. No automated test was executed.

## Required sibling links are serialized when a composite catalogue choice is selected

The ten-model Drukhari Wracks source lists two Hexrifles, two Liquifier guns, two Ossefactors and three Twin torturer's tools, while the pinned catalogue stores each special weapon + Torturer's tool as one composite parent option. The ALN equipment text does not repeat the mandatory Torturer's tool child for each special weapon. The matcher previously selected only the child explicitly named by ALN, which could serialize an incomplete version of the chosen catalogue parent.

The matcher now expands a uniquely selected composite parent to include sibling links only when each sibling itself has explicit, exact parent-scoped min/max constraints with a positive amount. The expected squad total and per-model constraint quantity are derived separately from the already matched child. Optional links and variable/contradictory link quantities are not inferred. If a sibling was explicitly selected with a conflicting quantity, the result remains ambiguous.

Regression coverage was added inside existing tests: the common converter test proves a required sibling is included while an optional sibling remains absent; the Drukhari integration test covers the public ten-model Wracks loadout and expects the required six Torturer's tools to accompany the six special weapons. These assertions are authored only; no automated test was executed.

## Current continuation status: composite siblings and Drukhari Wracks

The composite-sibling matcher and the new Drukhari ten-model Wracks assertions are now part of the development branch. The common converter regression selects only a main child, expects its sibling with exact positive min=max constraints to be included, and confirms an optional sibling remains absent. The Drukhari fixture then expects the 10-model Gorgones sample to resolve as one Acothyst plus nine Wracks, splitting the nine regular models into two Hexrifle/Torturer's tool, two Liquifier gun/Torturer's tool, two Ossefactor/Torturer's tool, and three Twin torturer's tools variants.

The same Drukhari fixture now keeps the 10-model Cérastes source totals unresolved where the nine Splinter pistol, six Hekatarii blade and three Gladiatorial weapon quantities contradict the catalogue's mutually exclusive Wargear 3 choices. This is intentionally a blocked case, not an incomplete alias to paper over.

The current README inventory remains 215 authored test declarations across 19 test files. All new assertions are unexecuted. No test, catalogue audit command, live ALN conversion, deployment, YellowScribe import or TTS generation has been run in this phase.

## Drukhari Hellion and Helliarch source equipment mappings added

The Grioshka ALN source records four regular Hellions with `Modules éclateurs` and `Vouge infernal`, and a named Helliarch equipment block with `Modules éclateurs`, `Griffe étourdissante` and `Lance-grenades phantasme`. The built-in Drukhari per-unit aliases now map those labels to `Splinter pods`, `Hellglaive`, `Stunclaw` and `Phantasm Grenade Launcher`; the two squad-level equipment rows are explicitly assigned to regular `Hellion` models.

The existing Drukhari integration test now includes a source-shaped Hellion variant with one Helliarch and four regular Hellions. Its expected result asserts the four regular models' Hellglaive + Splinter pods bundle, and the Helliarch's Stunclaw composite plus Splinter pods and Phantasm Grenade Launcher. Required Hellglaive and Splinter pistol sibling links are expected to follow the selected Stunclaw parent. These assertions are not yet executed.

The required-sibling regression also covers a linked child whose exact parent amount is two: selecting two copies of that child infers one copy of its mandatory companion, rather than copying the child quantity blindly. The authored case checks serialized counts and per-model constraint counts separately. It remains unexecuted.

## Drukhari Reaver special-gear ownership remains blocked without model evidence

The Grioshka ALN Reavers line lists `Lance de feu` and `Chapelets de caltrops`, while the named Arena Champion block identifies only Splinter rifle, Splinter pistol and Bladevanes. The pinned catalogue exposes Heat lance and Cluster caltrops as choices on both Arena Champion and regular Reaver model entries, with a unit-wide maximum of one for each special choice. The ALN aggregate line does not identify which model owns either selection.

The Drukhari defaults now include scoped name aliases for those two labels, but no unitEquipmentAssignments are invented. The existing Drukhari structured regression now feeds the source aggregate counts and expects the report to remain blocked with both items listed as ambiguous between Arena Champion and Reaver. This keeps the known model-specific Champion loadout distinct from the unit-wide unknown special-gear owner. The raw public ALN HTML is still not stored as a repository fixture, and this new expectation is unexecuted.

## Unit-scoped equipment limits are aggregated across model types

The catalogue audit of Drukhari Reavers exposed selection-option constraints with `scope="unit"` and `includeChildSelections="true"`, including one-per-unit restrictions for Cluster caltrops, Grav-talon, Blaster and Heat lance. The previous validator checked parent-scoped equipment groups but did not aggregate these unit-scoped limits. A roster could therefore select the same restricted option once on an Arena Champion and again on a regular Reaver without the loadout validator noticing the unit-wide maximum.

Resolved equipment options now retain the provenance of constraints attached to the parent selection entry, linked target entry and link itself. Model records also retain their underlying target entry ID. The resolver aggregates unit-scoped selection quantities across every resolved model record, deduplicating repeated sibling links within one composite parent while summing distinct models. Parent-level limits are counted as parent selections; target/link limits count the selected target quantities; unit-scoped constraints attached directly to a selected model entry count its model quantity. The same provenance is preserved for unit-level direct options and entry links. Violated min/max constraints create an equipment-constraint warning and block readiness.

The existing squad-equipment allocation regression now contains a small Champion/Reaver catalogue with the same shared Cluster caltrops target on both model types. One copy on the Champion remains valid; one on each model must fail the max-one unit constraint. This is authored regression coverage only; no automated test has been executed.

## Ten-model Wracks expectation corrected for unit-wide catalogue maxima

The new unit-scope validator exposed that the public ten-model Wracks ALN entry lists two Hexrifles, two Liquifier guns and two Ossefactors, but the pinned Drukhari XML marks each corresponding composite parent option with `scope="unit" type="max" value="1"`. The mandatory Torturer's tool sibling inference remains useful for reconstructing the exact composite children, but it does not make those ALN quantities legal under the pinned catalogue.

The ten-model Wracks regression has therefore been corrected: it still asserts the expected one-Acothyst + nine-Wrack composition and all inferred equipment totals in the resolution report, but now expects the unit to be unready and checks for unit-scope max-one warnings. The five-model Wracks expectation remains separate and uses one each of the three special weapon composites, within the catalogue's limits. No test has been executed.

A small additional assertion covers a unit-scoped maximum attached directly to the model entry rather than to an equipment option. A one-model selection violates a model-entry unit maximum of zero and must remain unready. The unit-entry selection path also now preserves parent, target and link constraint provenance so the same validator can inspect direct unit upgrades.

The existing unit-level upgrade pipeline fixture now also exercises an actual unit catalogue entry carrying a `scope="unit"` maximum. With one unit selected against a maximum of zero, the separate unit-selection loadout must be marked unready and return a unit-level constraint issue. This confirms that the new shared unit-scope validator is reached through the independent unit-upgrade selection path, not only model wargear.

For option-attached unit-scope minimum constraints, validation is conditional on the option being selected: the minimum constrains a chosen option but does not make every available optional option mandatory. Unit-scope maxima are still checked with a zero count when the option is absent. The shared unit-limit regression now includes an unselected optional entry with a unit minimum and expects the otherwise-valid one-Caltrops loadout to remain ready.

## Catalogue ZIP XML decompression is bounded by actual bytes

The catalogue upload reader previously used JSZip's `file.async("string")` and checked the uncompressed length only after the complete XML entry had been accumulated. A ZIP could understate its uncompressed size in its headers, so the existing declared-size preflight was not an effective memory bound.

The reader now uses JSZip to parse the archive and isolate each entry's compressed content, then streams DEFLATE entries through Node's native `zlib.createInflateRaw()` using a 64 KiB compressed-input source and 16 KiB inflate chunks. STORE entries use the same bounded source without an inflater. Actual decompressed bytes are counted before decoding/retaining them; exceeding either the 20 MiB per-entry budget or the 50 MiB aggregate XML budget destroys the input and inflater streams. The existing 25 MiB archive limit and 250-entry limit remain unchanged. The reader also preserves UTF-8 decoding across chunk boundaries and checks actual size against the ZIP declaration after a successful read.

The implementation uses the parsed JSZip 3.x `CompressedObject` metadata (`compressedContent`, `compression.magic`, and `uncompressedSize`) to obtain the isolated compressed byte range; this internal dependency is recorded in the design doc and guarded by the focused archive tests.

Two adversarial tests under-report XML size in both local and central ZIP headers and assert the actual Node inflate stream stops before the complete body is emitted. The existing full-import archive test now also uses STORE compression to retain coverage for uncompressed entries. The dedicated workflow `.github/workflows/focused-archive-tests.yml` runs only `node --test tests/catalogue-pack-archive.test.js` on the feature branch and relevant pull requests.

Verified focused run: [GitHub Actions 51544821666](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51544821666). The log reports 8 tests, 8 passed, 0 failed. This is targeted archive-loader verification only; the full project suite, faction audit, ALN live conversions, deployment and YellowScribe/Tabletop Simulator acceptance remain deferred.

The current static test inventory is 217 top-level `test(...)` declarations across 19 test files. Earlier 213- and 215-test figures in this audit are historical snapshots from preceding development points.

## Combined chapter keyword routing verification (2026-12-24)

The follow-up review of the ALN parser and faction router identified a specific ambiguity that was not represented by the existing single-result API: adjacent inline ALN faction labels can be flattened into one value such as `Adeptus Astartes Dark Angels Blood Angels`. The previous resolver returned `null` when more than one chapter alias appeared inside that value, which allowed callers to treat the value as an ordinary unknown keyword and consider a generic Space Marines fallback.

The correction is implemented on `feat/all-factions-resolution-v2`:

- `catalogue-source.js` adds `resolveFactionKeywordCandidates(value)`. Exact aliases still return one faction, complete embedded chapter aliases return all distinct chapter candidates, and non-chapter values retain the existing unique longest-leading-prefix rule. The original `resolveFactionKeyword(value)` remains a compatibility wrapper that returns a faction only for exactly one candidate.
- `resolveFactionForUnit()` and `resolveFactionCatalogue()` now aggregate all candidates. Multiple chapter identities in one raw unit keyword remain explicitly ambiguous before roster fallback can apply.
- `catalogue-multi-faction.js` uses the candidate API during roster chapter inference. Generic Astartes units in multi-chapter rosters continue through the complete standalone-catalogue signature scan rather than defaulting to the shared Space Marines root.
- The multi-faction group assembly now derives force settings from the faction-scoped configuration at serialization time. The cross-catalogue scan also reuses an imported pack when that faction already has a tagged bucket, and failed catalogue metadata retains the expected `id` and `name` fields.

The targeted workflow was narrowed to the exact routing scope: the complete source and multi-faction routing files, followed by the single structural parser regression selected by its test name. This avoids conflating the chapter-routing check with unrelated model-loadout assertions in the large converter test file.

**Verified GitHub Actions run:** [Focused faction-routing tests #2](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51572468285), on workflow/code commit `3e0bbe9b250880e66541134340183ca6e8b37894`.

- `tests/catalogue-source.test.js` and `tests/catalogue-multi-faction.test.js`: 49 tests passed, 0 failed.
- Structural parser regression in `tests/converter.test.js`: 1 test passed, 0 failed.
- Focused total: **50 passed, 0 failed**.

A broader attempt on commit `e1d57248108b11390c33dc93a5f72a4739775cf7` ran all of `converter.test.js` and produced 105/107 passing tests. Two loadout cases remain open: the Deathshroud Champion double-gauntlet allocation and the ambiguous squad-equipment allocation case. They are outside the chapter keyword routing files and are deliberately not counted as green by the focused workflow. Their status must be resolved separately before the project-wide test campaign can be called green.

A fresh static inventory at branch head `70182cc43d5994127750de5cc8f07d83be2a920a` finds **220 top-level `test(...)` declarations across 19 test files**. This is an authored-test count, not a pass count. The complete `npm test`, faction-wide catalogue audit, live ALN conversions, Render deployment, YellowScribe import and Tabletop Simulator campaign remain unrun in this scoped phase. No 40K Auto Models workflow was used.

## Adeptus Custodes parser and loadout verification (2026-12-24)

The Custodes-focused integration pass exposed and corrected an ALN HTML card-boundary defect. Some archived ALN snapshots omit the table wrappers around card rows; HTML5 parsing then moves multiple cards under one parent. The old extractor selected an outer parent and reused its first `.cout` block, duplicating one unit's points across the roster. `converter.js` now explicitly chooses the smallest valid card scope and, when table wrappers are absent, reconstructs a detached scope from the current `.nom` heading up to the next unit heading. The reference parser fixture now verifies its individual unit points. The duplicated `structuralCounts` declaration in `aln-list-merge.js` was also removed.

The loadout resolver received two general corrections:

- `normalizeWeaponHitValue()` treats ALN's `-` and catalogue `N/A` as equivalent only for the BS/WS characteristic. Range, attacks, strength, AP and damage remain exact comparisons; the regression confirms a damage mismatch still refuses the option.
- Negative BattleScribe selection bounds such as `max = -1` are treated as non-limiting sentinels across the model, unit and parent-selection validation paths. Zero and positive bounds retain their normal meaning.
- Squad-level composite wargear is now resolved for a single model type as well as mixed model groups. The matcher solves the complete integer partition across mutually exclusive parent choices, then exports distinct model records for each uniquely inferred loadout. The reference three-Allarus case resolves as two standard models plus one Vexilla bearer; the six-model archived case resolves its three Castellan-axe and three Guardian-spear variants without inventing a model allocation.

The source-backed fixture review also found that the archived ALN pages labelled as V11 do not all contain profiles matching the pinned 11th-edition catalogue. The resolver deliberately leaves those options unresolved rather than accepting a name-only alias: the archived 2,000-point list has two profile-consistent Venatari records, while several older Custodes weapons remain blocked; the 3,000-point list has eleven compatible records and blocks Trajann's stale `Cri d'Aigle` profile; the ten-record reference list has nine compatible records and blocks Trajann's two incompatible weapon profiles. The two oversized Custodian Guard units and the six-model Allarus unit are independently blocked by the catalogue's maximum-three constraints. The integration tests assert these outcomes so future changes cannot silently turn stale weapon data into valid exports.

**Verified GitHub Actions run:** [Focused Adeptus Custodes integration tests #51575757339](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51575757339), code/test commit `782bef5691e0fdc00214b0645e9457beb773e54c).

- Source-backed Custodes parser and integration suite: **6 passed, 0 failed**.
- Shared resolver regressions: **2 passed, 0 failed**.
- Focused total: **8 passed, 0 failed**.

This remains faction-specific verification, not full Custodes completion. The broader `tests/catalogue-pipeline.test.js` run on commit `7fdd8e0` showed three separate failures (French enhancement mapping, Deathshroud Champion double-gauntlet allocation, and indexed faction-root equipment target resolution); a previous broad `converter.test.js` run showed two loadout failures. These suites are still open and have not been rerun against the latest branch. No full `npm test`, faction-wide catalogue audit, live ALN conversion, Render deployment, YellowScribe import or Tabletop Simulator acceptance was performed in this phase. No 40K Auto Models workflow was used.

## Full branch verification and conditional equipment limits (2026-12-24)

The complete branch workflow now runs `npm test` plus the configured JavaScript syntax checks on Node.js 22. The latest full verification is [GitHub Actions #51584310935](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51584310935), on commit `36d3c080067abecea156e107eb70ffa4ae0d31a8b`: **225 tests, 225 passed, 0 failed**.

Focused suites on the same commit also passed:

- [Catalogue pipeline #51584310824](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51584310824): 47/47.
- [ALN converter #51584310893](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51584310893): 58/58.
- [Custodes parser/integration and shared resolver #51584310823](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51584310823): 6 source-backed integration tests plus 2 resolver regressions, 8/8.
- Earlier focused chapter routing: [#51572468285](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51572468285), 50/50. The archive loader also retains its separately verified 8/8 run, [#51544821666](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51544821666).

Additional behavior exercised by the complete suite:

- `catalogue-xml.js` parses BattleScribe modifiers, conditions and nested condition groups. The unit resolver evaluates supported conditional `set` modifiers against the resolved model count and owning catalogue unit. This is required for catalogue rules such as the Wracks special-weapon caps, which rise from one to two for a ten-model unit.
- The ten-model Wracks source fixture now resolves the two Hexrifles, two Liquifier guns and two Ossefactors with the required Torturer's tool siblings. The smaller-unit caps remain enforced; the test no longer reports the valid ten-model composition as blocked.
- ALN's numeric melee hit notation is compared to the catalogue's WS format (`4` to `4+`) only for the hit characteristic. Melee profiles do not carry a ranged `Range` characteristic, so that comparison is omitted for melee; all supplied attacks, hit, strength, AP and damage values remain checked.
- The Drukhari source suite preserves the Hellion/Stunclaw ambiguity, rejects a Kabalite Sybarite weapon-profile mismatch, rejects more than one Incubi Shrine Token where the catalogue caps Wargear 3 at one, and keeps Reaver equipment unresolved when the ALN source does not identify a safe matching catalogue option.
- The Necron parser preserves standalone legacy Warlord and role labels, evaluates the six-model Skorpekh conditional Plasmacyte allowance, and exports separate model records for bearer/non-bearer loadouts. Unsupported Tetrarch equipment combinations remain blocked.
- The Death Guard and Aeldari tests preserve profile mismatches and ambiguous equipment ownership as explicit unresolved reports, rather than weakening checks to make the fixtures appear fully supported.

This is complete automated verification of the **current repository test suite**, not full faction completion. The 37 catalogue roots still remain marked In progress until the remaining ALN name/composition/equipment mapping coverage and a faction-wide source-link audit are complete. No production Render deployment, live ALN conversion acceptance, YellowScribe import or Tabletop Simulator manual campaign was performed in this phase. No 40K Auto Models workflow was used.

## Public Drukhari ALN parser fixtures and full-suite verification (2026-12-24)

Two public Drukhari ALN army-list tables are now retained as parser fixtures, with provenance and the source site's CC BY-NC-SA 3.0 licence recorded in `tests/fixtures/ALN-SOURCES.md`:

- Narzalion's 1,995-point list: 20 selections and 78 models. Its fixture verifies Kabalite/Sybarite and Scourge/Solarite model equipment, Incubi/Klaivex composition, and Cronos weapon quantities.
- Grioshka's 1,995-point list: 23 selections and 91 models. Its fixture verifies three ten-model Cérastes cards, five- and ten-model Gorgones, a three-model Reavers squad, and two five-model Hellions cards, retaining the named Hekatrix, Acothyste, Arena Champion and Helliarch records.

The public parser regressions are now executed as part of the full branch suite. Verified GitHub Actions run [#51592315396](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51592315396), on test commit `64f0eceeb4ce0ccad2f79ac7ea1c9a48d3c07b86`, reports **227 tests passed, 0 failed**. The earlier run on the first fixture alone passed 226/226. These parser tests strengthen source-faithful input coverage but do not complete Drukhari catalogue resolution: unresolved Wych equipment totals, Reaver special-gear ownership, the Haemonculus statline mismatch and Hellion/Stunclaw ambiguity remain fail-closed. All 37 faction rows remain in progress. No Render deployment, PR merge, YellowScribe import or Tabletop Simulator acceptance was performed, and no 40K Auto Models workflow was used.

## Drukhari model aliases and full-roster resolver checks (2026-12-24)

The Drukhari faction defaults now map the source ALN model labels `Cérastes`, `Gorgones`, `Ecumeurs` and `Hellions` to the pinned catalogue model entries `Wych`, `Wrack`, `Reaver` and `Hellion`. The per-unit mapping for Cérastes also records the source labels for Splinter pistol, Hekatarii blade and Gladiatorial weapons, with all three assigned to regular Wyches. This resolves the model composition ambiguity without asserting that incompatible equipment quantities are valid.

Both public Drukhari lists are now parsed and passed through the complete pinned-catalogue resolver as integration tests. Current measured outcomes are 15/20 ready for Narzalion and 14/23 ready for Grioshka. All three Gorgones selections in the second list now resolve. The Cérastes cards resolve their physical composition as one Hekatrix plus nine Wyches, but remain blocked because the ALN equipment totals do not reconcile to the catalogue's composite Wargear 3 parent choices. Kabalite Sybarite Power weapon requests remain blocked because the pinned model has no matching Power weapon option; one ten-model Incubi squad remains blocked by the max-one Shrine Token constraint.

Other source-driven blockers retained by the full-list checks include the Haemonculus profile/equipment mismatch, Solarite Power weapon parent ambiguity, Reaver special-gear ownership, Helliarch/Stunclaw parent ambiguity and the two-model Cronos composite allocation. No model assignment or catalogue path is invented to remove these blockers. The latest full branch verification is [run #51593567323](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51593567323): **227 tests passed, 0 failed**.

Temporary diagnostic console output has been removed. The integration tests now assert the expected resolver boundary explicitly, including the 14/23 Grioshka readiness count, successful resolution of all three Wracks entries, and fail-closed handling for the known catalogue/source contradictions. All 37 faction rows remain In progress; no Render deployment, PR merge, YellowScribe import or Tabletop Simulator acceptance was performed.

## Aeldari initial full-roster integration baseline (2026-12-24)

Added `tests/aeldari-catalogue.integration.test.js` to parse the public Dopeulien ALN Aeldari list (`tests/fixtures/aln-aeldari-2000pt-v11.html`) and pass all 17 selections through the pinned `Xenos - Aeldari` / Craftworlds catalogue pack.

The source list totals 1,915 points. The initial full-roster resolver baseline marked 12/17 selections ready and temporarily blocked Guardian Defenders because the ten aggregate close-combat weapons could match either the ten infantry models or the separate platform. That initial ambiguity was later resolved with explicit source-supported unit assignment; see the subsequent Guardian Defender allocation section. The remaining blockers are the two Spiritseer leaders (unmatched enhancements and Shuriken pistol equipment), Warp Spiders (unmatched Aspect Temple Token), and Shroud Runners (ambiguous enhancement owner and unmatched Shuriken pistol). Storm Guardians and Wraithlord are ready; Wraithlord's two Missile launchers and two Flamers pass catalogue quantity validation. Rangers retain a non-blocking ambiguous enhancement-owner warning.

The result is asserted directly in the integration test. Full branch GitHub Actions [run #51594445652](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51594445652) reports **228 tests passed, 0 failed** across 20 test files. The first Aeldari test attempt exposed an incorrect expected root-catalogue label and a stale unit-name string in the test itself; both were corrected before this passing run. No product code or faction mapping was changed for Aeldari during this audit. All 37 faction rows remain In progress; no Render deployment, PR merge, YellowScribe import or Tabletop Simulator acceptance was performed.

## Guardian Defender allocation and latest Aeldari verification (2026-12-24)

The public Aeldari list's aggregate `Arme de corps à corps (10)` line now has an explicit per-unit assignment to `Guardian Defender`. This is supported by the source composition: ten Guardian Defender infantry models plus one separately listed Heavy Weapon Platform. The platform is not given the ten infantry weapons and retains its own catalogue default.

The full-roster test now confirms **13/17 Aeldari selections ready**. Four remain blocked: the two Spiritseer entries (their enhancements and Shuriken pistol are absent from this pinned model/options set), Warp Spiders (unmatched Aspect Temple Token), and Shroud Runners (ambiguous enhancement owner plus unmatched Shuriken pistol). Guardian Defenders are no longer in the blocked set. The test also checks the infantry/platform model counts and ensures the ten explicit ALN melee weapons are not duplicated onto the platform; the platform's separate catalogue default is preserved.

Full branch GitHub Actions [run #51597518931](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51597518931), on commit `67d7f224ba165431c0d1d64873ed97849d29e01a`, reports **228 tests passed, 0 failed** across 20 files. This is the latest clean full-suite verification after the Aeldari and Death Guard assertion updates. The focused catalogue pipeline on the code commit `a56837ff37b78271dcf6f9a87af645ca50a76b87` also passed **47/47**. The first complete run after the mapping change exposed stale assertions and an overly strict expectation that the Heavy Weapon Platform had no default melee option; those test expectations were corrected to validate the actual model separation. All 37 faction rows remain In progress; no Render deployment, PR merge, YellowScribe import or Tabletop Simulator acceptance was performed.

## Drukhari Cronos source comparison and composite assertions (2026-12-24)

The public Narzalion list and Grioshka list contain different Cronos equipment counts, so the two cases must not be conflated.

- **Narzalion:** two Cronos, two Spirit syphons, two Spirit-leech tentacles and one Spirit vortex. The integration test asserts a valid split: one model selects Spirit vortex; the other retains Wargear 1 default `None`; both receive one Spirit syphon and one Spirit-leech tentacles.
- **Grioshka:** two Cronos and two Spirit syphons, but only one Spirit-leech tentacle is listed. The pinned catalogue's Wargear 2 composite requires both Spirit syphon and Spirit-leech tentacles on each Cronos. The integration test explicitly keeps this row blocked rather than inferring the missing copy.

Temporary `CRONOS_DEBUG` output was removed and replaced with assertions for the two different source outcomes. The latest full GitHub Actions [run #51597518931](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51597518931), on commit `67d7f224ba165431c0d1d64873ed97849d29e01a`, reports **228 tests passed, 0 failed**. The first public roster is now demonstrably resolved for Cronos; only the incomplete second roster remains blocked on that equipment pair. All 37 faction rows remain In progress; no Render deployment, PR merge, YellowScribe import or Tabletop Simulator acceptance was performed.

## Death Guard first-roster melee profile mismatch audit (2026-12-24)

A temporary full-report diagnostic was used to inspect the five blocked records in the first public Death Guard roster. It confirmed the current model/equipment selections and the exact unmatched source rows, after which all diagnostic logging was removed and replaced with executable profile assertions in `tests/death-guard-catalogue.integration.test.js`.

The five blocked records are two Biologus Putrifiers, two Plague Marines squads and one Foul Blightspawn. The ALN source list uses old melee profiles: Biologus `Couteaux de la Peste` A4 / WS3+ / S4 / AP0 / D1; standard Marine `Couteau de la Peste` A3 / WS3+ / S4 / AP0 / D1; Foul Blightspawn `Arme de corps à corps` A4 / WS3+ / S4 / AP0 / D1. The pinned catalogue profiles are Plague knives A4 or A3 / WS3+ / S5 / AP-1 / D1, and Foul Blightspawn Close combat weapon A4 / WS3+ / S5 / AP0 / D1. The source values therefore conflict on Force and sometimes AP / attacks. The Champion also lists Plague knives and Power fist together even though the pinned catalogue places them in the mutually exclusive Wargear 2 group.

The aliases remain candidate name mappings only. No override was added to force these stale weapon profiles into the 11th-edition catalogue. The second source-backed Death Guard list still resolves all 16 entries; the first resolves 13/18, giving 29/34 ready across the two public lists and five deliberately blocked records. The assertion-only test commit is verified by full GitHub Actions [run #51597518931](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51597518931), on commit `67d7f224ba165431c0d1d64873ed97849d29e01a`: **228 tests passed, 0 failed**. The temporary diagnostic output is absent from the committed test file. Death Guard remains In progress and manual YellowScribe/TTS acceptance remains deferred.

## Current branch validation snapshot (2026-12-24)

The latest code/test commit validated by CI is `67d7f224ba165431c0d1d64873ed97849d29e01a`; the documentation updates in this section were committed afterward and do not alter the tested code. Full GitHub Actions [run #51597518931](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51597518931) completed successfully with **228 tests passed, 0 failed** across 20 test files. The temporary Drukhari Cronos and Death Guard blocker diagnostics have been removed; their outcomes are now represented by assertions. The Aeldari roster stands at 13/17 ready after explicit Guardian Defender allocation, while the two Spiritseers, Warp Spiders and Shroud Runners remain blocked. Across the two public Death Guard rosters, 29/34 entries resolve; the remaining five first-roster records are blocked by old ALN melee profiles that differ from the pinned 11th-edition catalogue. Drukhari's full-roster results remain 15/20 for Narzalion and 14/23 for Grioshka, with source/catalogue ambiguities retained.

This is continuous regression verification of the fixtures and code paths that exist today. It is not a declaration that all 37 faction rows are complete. No full faction-wide source-link audit, production Render deployment, merge to `main`, YellowScribe import or Tabletop Simulator manual acceptance has been performed. The final manual acceptance campaign remains a separate future phase, organized in batches of five units.

## Necron full-roster catalogue verification (2026-12-24)

The existing `tests/necrons-parser.test.js` exercises both public Necron fixtures against the pinned `Necrons.cat` catalogue. The modern Bigbess list contains 18 selections, 54 models and 1,995 points across 14 unit types; **17/18 selections resolve**. The one blocked Overlord/Tetrarch selection combines Tachyon arrow, Voidscythe and Resurrection Orb even though the pinned catalogue exposes mutually exclusive Wargear 1 parent bundles. The unsupported Ankh de Destroyer enhancement is preserved as a visible note rather than converted to a fabricated selection.

The resolver tests also verify the three-model Ophydian squad split into one Plasmacyte bearer and two ordinary Destroyers, and the two Skorpekh squads with their distinct one- and two-Plasmacyte quantities. The legacy Champêtre 500-point fixture contains five selections and 18 models; **3/5 resolve** (both Tetrarch variants and the Plasmancer). The ten-model Immortals and five-model Lychguard squads remain blocked because the old ALN page gives aggregate equipment only and no reliable per-model composition.

The measured outcomes are recorded in [docs/necrons-aln-mapping-candidates.md](necrons-aln-mapping-candidates.md) and summarized in [docs/faction-coverage-matrix.md](faction-coverage-matrix.md). Full branch GitHub Actions [run #51597518931](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51597518931), on test commit `67d7f224ba165431c0d1d64873ed97849d29e01a`, reports **228 tests passed, 0 failed**. Necrons remains In progress because this evidence covers two rosters, not every unit/equipment option. No production deployment, PR merge, YellowScribe import or Tabletop Simulator acceptance was performed.


## T'au Empire source-backed roster verification (2026-12-24)

A public 2,000-point T'au Empire roster by Minuit has been archived from [its ALN source page](https://40k.armylistnetwork.com/liste-2086298-cadre_v11.html) in `tests/fixtures/aln-tau-cadre-v11.html`. The source page displays 18 roster rows; three `[2X]` markers expand to 21 distinct selections. The parsed roster contains 81 models. Its source URL and author are recorded in `tests/fixtures/ALN-SOURCES.md`.

The test uses the pinned `T'au Empire.cat` and matching `Warhammer 40,000.gst` from 40kdc-data release `bsdata-v1.6.2`, source revision `3020ada1eab676da822502293880cc0828835bc8`. The root catalogue is `Xenos - T'au Empire`, ID `d81a-61dd-6d27-a3ce`, revision `10602`. The fixture pack and its CC BY 4.0 attribution are stored in `tests/fixtures/tau-11e/`.

Faction-scoped unit, model and equipment aliases were added to `faction-aliases.js`. They map the observed French ALN labels to the pinned English catalogue vocabulary, including Strike Team, Breacher Team, Pathfinder Team, Crisis Sunforge, Crisis Fireknife, Broadside Battlesuits, Stealth models, Vespids, pulse weapons, rail weapons, drones and support systems. Explicit model-level assignment now directs the Stealth burst-cannon row to the Shas'ui where the ALN composition supports it. A proposed DS8 turret alias was removed after inspection showed that the catalogue does not expose a matching selectable equipment option on the relevant Fire Warrior or Breacher Shas'ui model.

The complete roster resolver outcome is **12/21 selections ready and 9/21 blocked**. Ready entries cover two Devilfish, two Vespid units, one Crisis Sunforge unit, Commander Farsight, two Crisis Fireknife units, two Ghostkeel Battlesuits and two Piranhas. The remaining records are blocked for source/catalogue reasons: the missing Fire Warrior/Breacher turret option; one Shield Drone where Cadre Fireblade's catalogue group requires two selections; Pathfinder model/equipment quantities that do not yield a unique valid allocation under catalogue min/max constraints; two Stealth entries that fail the pinned Wargear 7 minimum; Enforcer plasma-rifle, Shield Generator and Weapon Support System parent-option ambiguity; and Broadside Wargear 1 maximum constraints. These blockers are asserted as blocked outcomes, not repaired with invented selections.

The integration tests are in `tests/tau-catalogue.integration.test.js`. The final test file contains no temporary diagnostic logging and no duplicate report-count assertion. Full branch GitHub Actions [run #51613524706](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51613524706), on code/test commit `0a24e8442b03f0d7bb7e0c5272266de1c49bb55f`, completed successfully with **230 tests passed, 0 failed** across 21 test files. The documentation commits that follow update only Markdown; they do not change the tested source or tests.

The full outcome and remaining work are recorded in [the T'au mapping report](tau-aln-mapping-candidates.md) and [the faction coverage matrix](faction-coverage-matrix.md). T'au Empire remains **In progress** because the evidence covers one source list, not the faction's complete unit and equipment space. No production Render deployment, merge to `main`, YellowScribe import or Tabletop Simulator acceptance was performed.

## Current branch validation snapshot (2026-12-24, after T'au integration)

The latest full-suite-verified code/test commit is `0a24e8442b03f0d7bb7e0c5272266de1c49bb55f`. Full GitHub Actions [run #51613524706](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51613524706) reports **230/230 tests passed** across 21 test files. The final T'au test has no diagnostic console output. Markdown-only report, matrix and README updates were committed afterward.

The source-backed fixture results currently recorded on the branch are: Adeptus Custodes five lists covering 46 roster records across 20 unit types; Aeldari 13/17; Drukhari 15/20 and 14/23 across two lists; Death Guard 29/34 across two lists; Necrons 17/18 on the 1,995-point list and 3/5 on the legacy 500-point list; and T'au Empire 12/21 on one 2,000-point list. These are fixture-specific regression results, not faction-completion percentages. All 37 catalogue rows remain **In progress** until each faction's full ALN unit, model, equipment, option and quantity coverage has been demonstrated.

No full faction-wide source-link audit, production Render deployment, merge to `main`, YellowScribe import or Tabletop Simulator manual acceptance has been performed. The final manual acceptance campaign remains a separate phase and will be organized in batches of five units.


## Orks source-backed roster verification (2026-12-24)

A public Orks ALN roster by Vulkan48 has been archived from [its source page](https://40k.armylistnetwork.com/liste-2121227-liste_2000_point.html) in `tests/fixtures/aln-orks-vulkan48-v11.html`. Although the page heading says “Liste 2000 point”, the actual roster total is **1,980 points**. The source has 11 displayed unit rows and 69 models; the parser expands the `[4X]` Gretchins row into **15 distinct selections / 69 models**. The source URL and author are recorded in `tests/fixtures/ALN-SOURCES.md`.

The test uses the pinned `Orks.cat` and matching `Warhammer 40,000.gst` from 40kdc-data release `bsdata-v1.6.2`, source revision `3020ada1eab676da822502293880cc0828835bc8`. The root catalogue is `Xenos - Orks`, ID `a55f-b7b3-6c65-a05f`, revision `10602`. The fixture pack and its CC BY 4.0 attribution are stored in `tests/fixtures/orks-11e/`.

Faction-scoped aliases were added in `faction-aliases.js` for the observed French ALN units and equipment, including Big Mek with Shokk Attack Gun, Mork's Roar, Grot Blasta, Kombi-weapon, Killsaw / Twin Killsaws, Kustom Blasta X, Busta Rokkit Launcha, Gitstikka and Smash Hammer. Multi-profile aliases cover Mork's Roar's Aimed / Point Blank rows, Kombi-weapon's three catalogue profiles, the Kustom Blasta X modes, and the Standard / Hunter Busta Rokkit Launcha profiles. The mappings are restricted to the Orks faction scope; they do not relax catalogue constraints.

The full-roster resolver outcome is **13/15 selections ready and 2/15 blocked**. Ready entries cover Ghazghkull Thraka, Boss Snikrot, four separate Gretchin selections, two Meganobz units, Nazdreg, Warboss in Mega Armour, two Tankbusta / Kass'Tanks units and one Battlewagon. The two blocked rows are Gros Mek avec Kanon Shokk (matched to Big Mek with Shokk Attack Gun) and Mek. Each retains the explicit ALN equipment row `Outils de Gros Mek` as unmatched; although the catalogue default composite includes the relevant Toolz and weapon, the explicit French source row has not been mapped uniquely and is not silently discarded. Two unmatched enhancement notes on Warboss in Mega Armour and Battlewagon remain non-blocking.

The integration tests are in `tests/orks-catalogue.integration.test.js`. They assert the 1,980-point total, all 15 expanded selections / 69 models, the four Gretchin copies, both five-model Meganobz squads, both six-model Kass'Tanks squads and their five-Tankbusta / one-Boss-Nob model split. The resolver test asserts exactly 13 ready selections and the two named unmatched-equipment blockers. Temporary diagnostic console output has been removed.

Full branch GitHub Actions [run #51615496407](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51615496407), on code/test commit `0a89c021c0f63d16f337a46add8adf10b98535f6`, completed successfully with **232 tests passed, 0 failed** across 22 test files. The documentation commits that follow update only Markdown; they do not change the tested source or tests.

The full outcome and remaining work are recorded in [the Orks mapping report](orks-aln-mapping-candidates.md) and [the faction coverage matrix](faction-coverage-matrix.md). Orks remains **In progress** because this evidence covers one 1,980-point public roster, not all unit and equipment options. No production Render deployment, merge to `main`, YellowScribe import or Tabletop Simulator acceptance was performed.

## Current branch validation snapshot (2026-12-24, after T'au and Orks integration)

The latest full-suite-verified code/test commit is `0a89c021c0f63d16f337a46add8adf10b98535f6`. Full GitHub Actions [run #51615496407](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51615496407) reports **232/232 tests passed** across 22 test files. Both the T'au and Orks integration tests contain no temporary diagnostic console output. Markdown-only reports, matrix and README updates were committed afterward.

The source-backed fixture results currently recorded on the branch are: Adeptus Custodes five lists covering 46 roster records across 20 unit types; Aeldari 13/17; Drukhari 15/20 and 14/23 across two lists; Death Guard 29/34 across two lists; Necrons 17/18 on the 1,995-point list and 3/5 on the legacy 500-point list; T'au Empire 12/21 on one 2,000-point list; and Orks 13/15 on one 1,980-point list. These are fixture-specific regression results, not faction-completion percentages. All 37 catalogue rows remain **In progress** until each faction's full ALN unit, model, equipment, option and quantity coverage has been demonstrated.

No full faction-wide source-link audit, production Render deployment, merge to `main`, YellowScribe import or Tabletop Simulator manual acceptance has been performed. The final manual acceptance campaign remains a separate phase and will be organized in batches of five units.


## Second Orks public roster and exact-profile equipment mappings (2026-12-24)

A second public Orks list by Cocotier62 is archived from [its ALN source page](https://40k.armylistnetwork.com/liste-2025055-2000_v11.html) in `tests/fixtures/aln-orks-cocotier62-v11.html`. The source records **1,960 points, 94 models and 21 units**. Its author and URL are in `tests/fixtures/ALN-SOURCES.md`; no additional licence assertion is made for this snapshot because the captured source metadata did not expose a clear licence statement.

The integration uses the same pinned `Orks.cat` / `Warhammer 40,000.gst` pack (40kdc-data `bsdata-v1.6.2`, source revision `3020ada1eab676da822502293880cc0828835bc8`). All 21 source entries route to a catalogue unit, but only **Zodgrod Wortsnagga is fully ready (1/21)**. The other 20 retain model, statline or equipment blockers. This includes three Warboss entries with an ALN model profile that conflicts with the pinned Warboss profile; three Boyz squads with an unresolved Boss Nob model and older weapon profiles; three Trukks with non-matching Gros fling' / Roues kloutées profiles; two Gretchin-with-Runtherd lists whose Gretchin profile says SV 7+ / OC 2 rather than the pinned Gretchin SV 6+ / OC 1 and whose separate Fouettard row has no corresponding selectable child model; three Squighog Boyz squads whose source model profiles conflict with the pinned T6 model entries; one Killa Kans squad whose source Toughness conflicts with the pinned Killa Kan; one Deff Dread with old weapon profiles and an ambiguous Gros fling' parent; and two Deffkopta squads with ambiguous Kalibr' parent options and legacy weapon profiles. Mozrog and the Big Mek with Shokk Attack Gun are also retained as blocked because their source profiles do not establish a safe catalogue match.

Three narrow Orks equipment aliases were added where the ALN and pinned catalogue profiles agree exactly: `Armes de grot de selle` → `Saddlegit's Shiv`, `Mâchoires de Squiglier` → `Squig's Jaws`, and the Killa Kan-scoped `Pince de Boit'` → `Kan klaw`. They do not make a whole unit ready when another model profile or piece of equipment remains incompatible. The unsuccessful Gretchin model alias experiment was removed; profile contradictions remain authoritative.

The second-list assertions are in `tests/orks-second-catalogue.integration.test.js`. They cover the 1,960-point total, 21 selections / 94 models, repeated Warboss and Deffkopta selections, the two Gretchin-with-Runtherd compositions, the profile-verified aliases, and the final resolver result of one ready selection with no unit-routing failures. All temporary diagnostic logging has been removed.

Full branch GitHub Actions [run #51624548337](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51624548337), on code/test commit `270aa6669c3514842bd0dbeac64e153c40ae2f70`, completed successfully with **236 tests passed, 0 failed** across 24 test files. The documentation commits that follow update only Markdown; they do not change the tested source or tests.

## Current branch validation snapshot (2026-12-24, after second Orks roster)

The latest full-suite-verified code/test commit is `270aa6669c3514842bd0dbeac64e153c40ae2f70`. Full GitHub Actions [run #51624548337](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51624548337) reports **236/236 tests passed** across 24 test files. The second Orks integration contains no temporary diagnostic output.

The source-backed fixture results currently recorded on the branch are: Adeptus Custodes five lists covering 46 roster records across 20 unit types; Aeldari 13/17; Drukhari 15/20 and 14/23 across two lists; Death Guard 29/34 across two lists; Necrons 17/18 on the 1,995-point list and 3/5 on the legacy 500-point list; T'au Empire 12/21; Orks 13/15 on the Vulkan48 list and 1/21 on the Cocotier62 list. These are fixture-specific regression results, not faction-completion percentages. All 37 catalogue rows remain **In progress** until each faction's full ALN unit, model, equipment, option and quantity coverage has been demonstrated.

No full faction-wide source-link audit, production Render deployment, merge to `main`, YellowScribe import or Tabletop Simulator manual acceptance has been performed. The final manual acceptance campaign remains a separate phase and will be organized in batches of five units.


## Tyranids source-backed catalogue integration (2026-12-24)

A public Areath ALN V11 roster was added with its pinned Tyranids catalogue pack and a source-attributed HTML fixture. The roster contains 2,000 points, 19 selections and 66 models. Its pinned root is `Xenos - Tyranids`, ID `b984-7317-81cc-20f`, revision `10602`; the pack includes the two linked library catalogues and the matching Warhammer 40,000 game-system file.

Seven French unit/model aliases and unit-scoped equipment aliases now cover the selected roster's translated display labels. The Norn Emissary's Psychic Tendril is validated against all three ALN ranged profile rows. The resolver routes all 19 entries and marks 18/19 ready. The only remaining blocked entry is Genestealers: the source ALN melee weapon is Strength 4, while the pinned catalogue's Genestealers claws and talons profile is Strength 6. The mismatch is deliberately not hidden by a name alias. The Winged Hive Tyrant's unmatched Neuronodule enhancement remains a non-blocking note.

The integration assertions and mapping evidence are in `tests/tyranids-catalogue.integration.test.js` and [docs/tyranids-aln-mapping-candidates.md](tyranids-aln-mapping-candidates.md). Full GitHub Actions [run #51634689031](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51634689031), on test commit `86e440ab16f1c9117b587b0ff0b161ca221131e9`, passed **238/238 tests** across 24 test files. The focused catalogue pipeline run [#51634531651](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51634531651) passed **47/47**.

This remains one-fixture Tyranids coverage, not faction completion. No production deployment, merge to `main`, YellowScribe import or Tabletop Simulator manual acceptance has been performed. All 37 catalogue roots remain In progress until their complete unit/model/equipment coverage is established; final manual acceptance remains deferred to batches of five units.


## Adeptus Mechanicus source-backed catalogue integration (2026-12-24)

A public Adeptus Mechanicus V11 ALN roster by Ebarse was added with its archived list table, pinned root catalogue, four linked catalogue libraries and matching game-system file. The roster contains **2,000 points, 15 cards and 60 models**. The root is `Imperium - Adeptus Mechanicus`, ID `77b9-2f66-3f9b-5cf3`, revision `10602`, from 40kdc-data commit `3020ada1eab676da822502293880cc0828835bc8`.

Faction-scoped unit/model aliases and unit-scoped equipment aliases now cover the translated entries in this roster. Two Skitarii Alpha model aliases were added; the generic Galvanic rifle and close-combat-weapon lines on the Ranger cards are explicitly assigned to ordinary `Skitarii Ranger` models while their ALN `.figs` Alpha loadouts remain model-specific. Thulia Ghuld's two multi-profile weapons and the plasma caliver options are checked against their complete profile sets. The Manipulus's Martial Signatum Amplificator and Datasmith's Necromechanic enhancements import as catalogue selections.

All **15/15** cards route to a catalogue entry; **14/15** are fully ready. The only remaining blocked card is `Destructeurs Kataphron`: the ALN card requests six Phosphor blasters and six Cognis flamers, but the pinned model's `Wargear 2` group has a maximum of one option per model. The conflict is enforced by integration assertions and no alias or forced model composition is used to suppress it. See [docs/admech-aln-mapping-candidates.md](admech-aln-mapping-candidates.md) and `tests/admech-catalogue.integration.test.js`.

The test cleanup removed temporary coverage logging from both the AdMech and Tyranids integration tests. Full GitHub Actions [run #51638501524](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51638501524), on code/test commit `18775c644c8b5a1b3ea5780d85410cf330c8beef`, passed **240/240 tests** across **25 test files**, with syntax checks successful.

Adeptus Mechanicus remains **In progress** because one source-backed roster does not establish full faction coverage. All 37 catalogue roots remain In progress until their unit, model, equipment, option, enhancement and quantity coverage is demonstrated. No production deployment, merge to `main`, YellowScribe import or Tabletop Simulator manual acceptance has been performed; final manual acceptance remains deferred to batches of five units.
