# Warhammer 40,000 faction coverage matrix

## Scope

The pinned 40kdc-data 11th-edition BattleScribe archive indexes 37 catalogue files:

- 36 standalone faction/force roots, including the two Titanicus auxiliary roots.
- 1 Unaligned Forces library catalogue, which cannot own a standalone force.

Automatic conversion routes each ALN unit to its own concrete faction root and serializes mixed lists as multiple forces inside one ROSZ roster. A broad roster heading such as `Imperium` or `Chaos` is never treated as proof that an untagged allied unit belongs to the majority faction. Such units must match exactly one standalone catalogue root; ambiguous matches or incomplete catalogue scans block export. The `.rosz` archive contains the serialized `.ros` roster; faction `.cat` and game-system `.gst` files remain catalogue dependencies managed separately by the target roster application. Each force therefore records its own root catalogue ID and revision, while all forces share the same Warhammer 40,000 game-system ID/revision and points cost type.

The root catalogue registry is implemented in `catalogue-source.js`. This matrix deliberately distinguishes catalogue availability from completed ALN conversion support. Space Marine chapters are treated as a related catalogue family: chapter lists keep their chapter root and resolve common units through the chapter catalogue's `importRootEntries` link to the shared Space Marines catalogue. Chapter-specific lists are selected from ALN faction keywords rather than borrowing another chapter's root paths. A row is not complete merely because its XML catalogue can be downloaded. A matching Unit statline is also not always unique: the Death Guard ALN sample shows several shared character/model profiles, so complete weapon profiles and model composition remain part of the proof. The shared parser/resolver now supports exact-name matching, stat-profile fallback, exact normalized model-name fallback only for missing Unit profiles/statlines, weapon-profile disambiguation when model names are not decisive, model-specific equipment, imported root entries, and non-blocking ALN enhancement notes. Catalogue target lookup is indexed once per conversion and reused across nested resolution; regression tests verify that indexing preserves the existing duplicate-ID precedence. The all-root structural audit is recorded in [docs/catalogue-structural-audit.md](catalogue-structural-audit.md): all 37 roots and 52 catalogue files were audited: 4,879/4,879 root links, 10,780 nested entry links and 8,334 category links resolved, with no broken catalogue dependencies or references. Twelve model entries have no direct Unit profile and require ALN statline fallback. This does not certify ALN alias or equipment coverage. A targeted raw-XML inventory of the Death Guard root is documented in [docs/death-guard-catalogue-audit.md](death-guard-catalogue-audit.md): it confirms the 36-entry Death Guard/Nurgle catalogue scope and separates the 24 Chaos Knights/Titan references and one detachment entry. This structural finding does not change the faction's In progress status. The Death Guard ALN candidate sheet now compares four additional public rosters and records the newly integrated unit/equipment aliases, including Biologus Putrifier, Malignant Plaguecaster, Foul Blightspawn, Icon Bearer and Plagueburst Crawler. These remain mapping candidates pending end-to-end resolution and the deferred final validation: see [docs/death-guard-aln-mapping-candidates.md](death-guard-aln-mapping-candidates.md). Per-faction mapping remains marked In progress until every unit, composition, and equipment option is mapped and regression-covered; final YellowScribe/TTS acceptance remains deferred to the end of the project.

## Faction and catalogue inventory

| Faction / catalogue | Root catalogue file | Automatic root selection | ALN unit/model/equipment mapping | Final YellowScribe/TTS acceptance |
|---|---|---|---|---|
| Aeldari | `Aeldari - Craftworlds.cat` | Indexed | In progress | Deferred |
| Drukhari | `Aeldari - Drukhari.cat` | Indexed | In progress | Deferred |
| Chaos Daemons | `Chaos - Chaos Daemons.cat` | Indexed | In progress | Deferred |
| Chaos Knights | `Chaos - Chaos Knights.cat` | Indexed | In progress | Deferred |
| Chaos Space Marines | `Chaos - Chaos Space Marines.cat` | Indexed | In progress | Deferred |
| Death Guard | `Chaos - Death Guard.cat` | Indexed | In progress | Deferred |
| Emperor's Children | `Chaos - Emperor's Children.cat` | Indexed | In progress | Deferred |
| Thousand Sons | `Chaos - Thousand Sons.cat` | Indexed | In progress | Deferred |
| Chaos Titanicus Traitoris | `Chaos - Titanicus Traitoris.cat` | Indexed | In progress | Deferred |
| World Eaters | `Chaos - World Eaters.cat` | Indexed | In progress | Deferred |
| Genestealer Cults | `Genestealer Cults.cat` | Indexed | In progress | Deferred |
| Adepta Sororitas | `Imperium - Adepta Sororitas.cat` | Indexed | In progress | Deferred |
| Adeptus Custodes | `Imperium - Adeptus Custodes.cat` | Indexed | In progress | Deferred |
| Adeptus Mechanicus | `Imperium - Adeptus Mechanicus.cat` | Indexed | In progress | Deferred |
| Adeptus Titanicus | `Imperium - Adeptus Titanicus.cat` | Indexed | In progress | Deferred |
| Agents of the Imperium | `Imperium - Agents of the Imperium.cat` | Indexed | In progress | Deferred |
| Astra Militarum | `Imperium - Astra Militarum.cat` | Indexed | In progress | Deferred |
| Black Templars | `Imperium - Black Templars.cat` | Indexed | In progress | Deferred |
| Blood Angels | `Imperium - Blood Angels.cat` | Indexed | In progress | Deferred |
| Dark Angels | `Imperium - Dark Angels.cat` | Indexed | In progress | Deferred |
| Deathwatch | `Imperium - Deathwatch.cat` | Indexed | In progress | Deferred |
| Grey Knights | `Imperium - Grey Knights.cat` | Indexed | In progress | Deferred |
| Imperial Fists | `Imperium - Imperial Fists.cat` | Indexed | In progress | Deferred |
| Imperial Knights | `Imperium - Imperial Knights.cat` | Indexed | In progress | Deferred |
| Iron Hands | `Imperium - Iron Hands.cat` | Indexed | In progress | Deferred |
| Raven Guard | `Imperium - Raven Guard.cat` | Indexed | In progress | Deferred |
| Salamanders | `Imperium - Salamanders.cat` | Indexed | In progress | Deferred |
| Space Marines | `Imperium - Space Marines.cat` | Indexed | In progress | Deferred |
| Space Wolves | `Imperium - Space Wolves.cat` | Indexed | In progress | Deferred |
| Ultramarines | `Imperium - Ultramarines.cat` | Indexed | In progress | Deferred |
| White Scars | `Imperium - White Scars.cat` | Indexed | In progress | Deferred |
| Leagues of Votann | `Leagues of Votann.cat` | Indexed | In progress | Deferred |
| Necrons | `Necrons.cat` | Indexed | In progress | Deferred |
| Orks | `Orks.cat` | Indexed | In progress | Deferred |
| T'au Empire | `T'au Empire.cat` | Indexed | In progress | Deferred |
| Tyranids | `Tyranids.cat` | Indexed | In progress | Deferred |
| Unaligned Forces (library only) | `Unaligned Forces.cat` | Per-unit routing; not a force root | In progress | Deferred |

## Shared cross-faction resolution improvements

The shared resolver is being strengthened before faction-specific coverage is marked complete:

- Catalogue names normalize French diacritics, ligatures (œ/æ), apostrophe variants, punctuation and spacing.
- Explicit user-supplied aliases for units, models, equipment, enhancements and per-unit settings use the same normalized lookup, so case, accent and punctuation differences do not silently disable a mapping. If two configured keys collapse to the same normalized ALN label but point to different targets, resolution rejects the conflict instead of choosing one by insertion order.
- ALN card extraction recognizes current French labels and common legacy/alternate labels for equipment, abilities, faction keywords and enhancements, including `Etiquettes` where older lists use it instead of `Mots-clés de faction`. Every recognized section label also terminates the preceding field, so equipment, abilities, keywords, faction keywords and enhancements remain separate even when ALN presents them in a different order.
- Faction-keyword extraction stops at the next card section label, preventing attached-model equipment text from being absorbed into the faction name. Faction resolution also recognizes a complete faction alias at the start of a combined keyword string (for example, `Asuryani` followed by subfaction/model keywords) and prioritizes a chapter-specific identity when it appears after a generic Space Marines label; the Drukhari registry recognizes the French `Eldars Noirs` label.
- Automatic conversion resolves the owning faction per ALN unit, then groups resolved selections into separate forces inside one ROSZ roster. A recognized chapter keyword takes precedence over generic Adeptus Astartes; generic Astartes units inherit an identified chapter roster default. Ambiguous or unrecognized units stop export rather than being pushed into the Unaligned Forces library.
- A single-model catalogue entry may use its parent unit's Unit profile for matching when the child model has no Unit profile of its own. This fallback is deliberately disabled for multi-model compositions to avoid copying a squad profile onto unlike models.
- When several model types share a Unit statline, ALN weapon profiles must independently confirm the candidate before the resolver accepts an ambiguous model composition.
- Statline evidence is tri-state: a contradiction rejects a candidate, a sufficiently complete match confirms it, and an incomplete profile remains unknown so exact names, model equipment or complete weapon profiles can supply the missing evidence.
- When a model row has neither a usable Unit profile nor an exact translated label, its own ALN `.figs` equipment block can identify the catalogue model, with weapon-profile matching used to reconcile translated equipment names.
- Exact ALN model labels take precedence when they agree with the statline; translated labels continue through profile-based matching.
- Matching-only fallback profile data is kept separate from the model profiles serialized into ROSZ, so it cannot silently duplicate or rewrite catalogue datasheets.

These are shared resolver capabilities, not a declaration that any faction is complete. All 37 faction rows remain In progress until their own ALN unit, model, equipment and option coverage is accounted for.

## ALN faction-label normalization

- Resolver configuration supports shared defaults plus faction-specific overrides keyed by stable catalogue ID. Unit-name aliases, model aliases, equipment aliases, equipment-profile aliases, model composition aliases, unit equipment assignments and unit-scoped options remain isolated between factions even when ALN reuses the same unit label.
- The structural ALN parser keeps faction keywords on each unit card and never promotes the first or last card keyword to a roster-wide faction. The merged structural/legacy parser likewise sets the roster-level faction to `Non spécifiée`; the per-unit `factionKeywords` arrays are the authoritative faction evidence. The Death Guard ALN label `Legions de la Peste` is the `PLAGUE LEGIONS` ally keyword, not an army-root alias: it uses the Death Guard roster default when available and remains unresolved without reliable army context. The source example and regression boundary are documented in [docs/death-guard-catalogue-audit.md](death-guard-catalogue-audit.md).
The automatic registry recognizes the current ALN naming variants that do not exactly match the catalogue root names:

- `Asuryani`, `Arlequins`, `Harlequins` and `Ynnari` select the Aeldari catalogue.
- `Fortifications et Non Alignés` identifies an ALN mixed/unaligned list category, not a standalone army root. Unit faction keywords are routed to their concrete faction catalogues; unresolved or contradictory unit keywords block export rather than being assigned to the empty Unaligned Forces library.
- Chaos unit faction labels include `Legiones Daemonica` for Chaos Daemons and `Hereticus Astartes` for Chaos Space Marines.
- `[FW] Titan Legions` selects Adeptus Titanicus.
- `[FW] Chaos Titan Legions` selects Chaos Titanicus Traitoris.
- The generic Space Marines root is selected when no chapter-specific faction keyword is present; chapter-specific lists select their own root and import common entries from the shared Space Marines root.

## Source-backed ALN fixture suites added to the development branch

The branch now contains additional source-backed ALN HTML and pinned 11th-edition catalogue fixtures, paired with executable test files. These are development regression inputs, not a declaration that the factions are complete.

- **Adeptus Custodes:** five ALN lists cover 46 roster records across 20 distinct unit types and both structural and legacy card layouts. The test assertions cover Sentinel Guard, Allarus, Trajann, Shield-Captains, Blade Champion, Prosecutors, Witchseekers, Wardens, Venatari, Vertus Praetors, Caladius, Contemptor variants, Telemon, Knight-Centura and Vigilators. The 970-point legacy-layout case verifies parsing, faction routing and equipment counts but deliberately keeps all five multi-model squads blocked because that old ALN page does not provide a reliable per-model breakdown. The 2,000-point variant case separately expects two oversized Custodian Guard squads and one oversized Allarus squad to remain blocked by catalogue limits or ambiguous wargear.
- **Aeldari:** the public 1,915-point source list contains 17 selections and is now parsed and passed through the pinned Craftworlds catalogue resolver by `tests/aeldari-catalogue.integration.test.js`. The verified outcome is now 13 ready and four blocked: two Spiritseer leaders (enhancement and Shuriken pistol options absent from the pinned pack), Warp Spiders (unmatched Aspect Temple Token), and Shroud Runners (ambiguous enhancement owner plus unmatched Shuriken pistol). Guardian Defenders now resolve with ten close-combat weapons assigned to the ten infantry models and the Heavy Weapon Platform kept separate. Storm Guardians and Wraithlord also resolve successfully; Wraithlord's two Missile launchers and two Flamers satisfy their catalogue groups. The current report retains a non-blocking ambiguous enhancement-owner warning on Rangers.
- **Necrons:** the 1,995-point public list contains 18 selections / 54 models across 14 unit types and resolves **17/18** against the pinned 11th-edition catalogue. The Tetrarch remains blocked because its Tachyon arrow, Voidscythe and Resurrection Orb combination conflicts with mutually exclusive Wargear 1 parent choices; its unsupported Ankh de Destroyer enhancement is retained as a visible note. The test verifies Ophydian and Skorpekh Plasmacyte bearer splits and their conditional quantities. The 500-point legacy list resolves **3/5** selections: both Tetrarch variants and the Plasmancer resolve, while Immortals and Lychguard remain blocked because the old page lacks reliable per-model loadout breakdowns. Details are recorded in [docs/necrons-aln-mapping-candidates.md](necrons-aln-mapping-candidates.md).
- **Death Guard:** four source-backed public rosters cover 54 card records across the pinned catalogue fixtures. The 18-card reference roster resolves 13/18, the 16-card second roster 16/16, the 1,000-point roster 6/7, and Mortar et Ions 11/13, for **46/54 ready** overall. The 1,000-point Prince Démon resolves its Hellforged weapons composite and Revolting Regeneration enhancement; its five Blightlords resolve as one Blightlord Champion plus four standard Blightlord Terminators. Its Plague Marines resolve as one Champion plus nine standard Marines, with squad-level Bolter and Plague knives allocated to the nine standard models, while the Champion's A4 `Couteaux de la Peste` remains unmatched against the catalogue's A3 Plague knives. In Mortar et Ions, Typhus's two Faucheuse profiles now resolve to `Lakrimae` after normalizing ALN's `Mélée` spelling; the Rhino, Deathshroud, both separate Plagueburst Crawler cards and other compatible units resolve. Its Plague Marines and Blightlords remain blocked where the aggregate equipment totals do not identify a unique, constraint-valid model allocation. The five reference-roster blockers also remain intentional because older ALN melee profiles differ from the pinned 11th-edition catalogue profiles.
- **T'au Empire:** the public 2,000-point Minuit roster contains 18 displayed rows; the parser expands three `[2X]` rows into **21 selections / 81 models**. Against the pinned T'au Empire catalogue, **12/21 selections resolve**. Nine remain blocked: two Fire Warrior/Breacher turret-option mismatches, Cadre Fireblade's one Shield Drone against a two-selection minimum, Pathfinder per-model equipment/constraint conflicts, two Stealth Wargear 7 minimum failures, ambiguous Enforcer parent options, and Broadside Wargear 1 maximum conflict. Unit/model/equipment aliases and each blocker are recorded in [docs/tau-aln-mapping-candidates.md](tau-aln-mapping-candidates.md).
- **Adeptus Mechanicus:** the public Ebarse V11 roster contains **2,000 points / 15 selections / 60 models**. All 15 cards route to the pinned catalogue; **14/15 are ready** after faction-scoped unit/model/equipment aliases and explicit Ranger model-level allocation. The one blocked card is Kataphron Destroyers: ALN selects both Cognis flamer and Phosphor blaster for all six models, while the catalogue's Wargear 2 group permits only one. The contradiction remains blocked. See [docs/admech-aln-mapping-candidates.md](admech-aln-mapping-candidates.md).
- **Tyranids:** the public Areath V11 roster contains **2,000 points / 19 selections / 66 models**. All 19 selections route to the pinned Tyranids catalogue, and **18/19 are fully ready** after faction-scoped French unit/model/equipment aliases. The remaining Genestealers entry stays blocked because its ALN melee profile has Strength 4 while the pinned `Genestealers claws and talons` profile has Strength 6; the alias is deliberately omitted. The Winged Hive Tyrant's unmatched Neuronodule enhancement is retained as a non-blocking note. See [docs/tyranids-aln-mapping-candidates.md](tyranids-aln-mapping-candidates.md) for source provenance, exact-profile alias mappings and the single blocker.
- **Orks:** two public source lists are now exercised against the pinned catalogue. The Vulkan48 list is headed “Liste 2000 point” but totals **1,980 points**; its 11 displayed rows expand to **15 selections / 69 models**, with **13/15 ready**. The Cocotier62 list contains **1,960 points / 94 models / 21 selections**; all 21 route to a catalogue unit, but only **1/21 is fully ready** (Zodgrod Wortsnagga). The second list retains profile/composition blockers for Mozrog, Warboss, Big Mek, Boyz, Trukk, Gretchins with Runtherd, Squighog Boyz, Killa Kans, Deff Dread and Deffkoptas rather than forcing old ALN profiles into the pinned V11 options. Exact-profile aliases were added for Saddlegit's Shiv, Squig's Jaws and the Killa Kan's Kan klaw. See [docs/orks-aln-mapping-candidates.md](orks-aln-mapping-candidates.md) for both lists and their blocker evidence.

The source-page URLs are recorded in [tests/fixtures/ALN-SOURCES.md](../tests/fixtures/ALN-SOURCES.md), and each pinned catalogue pack carries its own attribution note. The latest full GitHub Actions run executes **248 tests across 27 files and passes 248/248** (run [#51666751720](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51666751720), job `full-tests`, on code/test commit `972aaf4c14fb271495a8804cd62bd63fa1c4d2f3`). T'au's 12/21 and the two Orks outcomes (13/15 and 1/21 ready) are specific to the source lists documented above. The two Drukhari parser fixtures cover public 1,995-point lists: the Narzalion table has 20 selections / 78 models, and the Grioshka table has 23 selections / 91 models. Full-roster resolver checks record 15/20 ready for Narzalion and 14/23 ready for Grioshka; unresolved model/equipment and catalogue-constraint cases remain blocked rather than guessed. The current model alias defaults resolve Cérastes, Gorgones, Ecumeurs and Hellions to their catalogue model entries. The branch README records the source-backed Death Guard, Aeldari, Drukhari, Necron, T'au, Orks and Tyranids integration cases among the passing regression coverage. Aeldari's full-roster resolver outcome is documented in [docs/aeldari-aln-mapping-candidates.md](aeldari-aln-mapping-candidates.md). The per-faction counts above remain expected outcomes for the listed fixtures, not a declaration that every unit and equipment option in those factions is covered. All affected factions therefore remain **In progress**, and YellowScribe/TTS acceptance remains deferred.



## Additional faction mapping candidates under inspection

Drukhari has a source-backed mapping candidate sheet at [docs/drukhari-aln-mapping-candidates.md](drukhari-aln-mapping-candidates.md). It records candidate unit/equipment aliases from two public ALN lists against the pinned Drukhari catalogue. The public table fixtures from both lists are archived and parsed by regression tests; their sources and CC BY-NC-SA 3.0 attribution are recorded in `tests/fixtures/ALN-SOURCES.md`. The top-level aliases, pinned-catalogue resolver tests, parser-to-catalogue regressions for Kabalite/Sybarite and Scourge/Solarite compositions, Incubi token/default cases, and catalogue-constrained Mandrake composition are included in the passing suite. The three Gorgones selections now resolve through the Wrack model alias, while Cérastes model composition resolves to one Hekatrix plus nine Wyches. Wych equipment totals that conflict with mutually exclusive catalogue bundles, Reaver special-weapon ownership without per-model evidence, the Haemonculus statline mismatch, ambiguous Solarite parent selection and Hellion/Stunclaw selection remain deliberately unresolved. The Narzalion two-model Cronos allocation resolves as one Spirit vortex plus one None default, with both models receiving their required Spirit syphon / Spirit-leech tentacles pair; the Grioshka Cronos stays blocked because its ALN list records only one set of Spirit-leech tentacles for two models. Further faction mapping and final YellowScribe/TTS acceptance remain open. Drukhari therefore remains **In progress**.

## Completion criteria for each faction

A faction can be marked complete only when all of the following are true:

1. Every root entry and linked catalogue dependency is indexed without unresolved target IDs.
2. Every ALN unit resolves to exactly one catalogue unit, using exact names or a unique stat-profile match.
3. Every model type and quantity resolves, including mixed squads, specialist models, leaders and attached units.
4. Every weapon and equipment choice resolves to the correct model and catalogue option, using exact names or a unique weapon-profile match.
5. Enhancements, upgrades, restrictions, minimum/maximum selections and mutually exclusive options are preserved.
6. ROSZ serialization preserves the catalogue hierarchy and the ownership of model-specific equipment.
7. Automated regression coverage is added for the faction's distinctive structures and edge cases.
8. The ALN parser must expose a reliable per-model composition for multi-model units; incomplete aggregate data must block export rather than be flattened into a guessed model type.
9. ALN enhancements missing from the BattleScribe catalogue are preserved as labelled unit-note profiles; they must never fabricate selection IDs or block otherwise valid model import.

## Final acceptance phase

Manual YellowScribe and Tabletop Simulator testing is intentionally postponed until all rows have reached technical completion. At that point, the final validation campaign will use ALN lists grouped in batches of five entries, then verify the imported models, model counts, weapons and equipment in the target applications.

Automated regressions run continuously on pushes to `feat/all-factions-resolution-v2` and on pull requests into `main` through the Full branch test suite workflow. The current verified run reports **248/248 passing tests** across 27 test files (GitHub Actions run [#51666751720](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51666751720), code/test commit `972aaf4c14fb271495a8804cd62bd63fa1c4d2f3`). This continuous suite validates the implemented fixtures and resolver paths; it is not the final faction-wide completion audit. The final acceptance phase remains reserved for that broader audit and the manual YellowScribe / Tabletop Simulator campaign, organized in batches of five units after all faction mappings are technically complete.
