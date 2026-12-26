# Drukhari ALN mapping candidates

## Scope and status

This document records source-backed candidate mappings for the pinned Drukhari catalogue. It is an investigation record, not a declaration of completed faction support. The public ALN table for Narzalion's 1,995-point list is now retained as `tests/fixtures/aln-drukhari-2000pt-v11.html` with its source and CC BY-NC-SA 3.0 attribution. The parser regressions verify the first list's 20 roster entries / 78 models and the second list's 23 entries / 91 models, including named Sybarite, Solarite, Klaivex, Hekatrix, Acothyste, Arena Champion and Helliarch records. The complete lists are also passed through the pinned Drukhari resolver. The Narzalion fixture has 15/20 roster selections ready; the four Kabalite selections remain blocked because the Sybarite's catalogue `Power weapon` has WS 3+ while the ALN profile has WS 2+, and one Incubi selection exceeds the max-one Shrine Token constraint. The Grioshka fixture has 14/23 selections ready; all three Wracks selections now resolve, while Cérastes compositions resolve as one Hekatrix plus nine Wyches but their ALN weapon totals remain incompatible with the catalogue's composite Wargear 3 choices. The latest full branch CI run passes 263/263 tests ([run #51691879261](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51691879261), code/test commit `b790cc079c65026ccf92b1a3850b76bc14e01e72`); YellowScribe/Tabletop Simulator acceptance remains deferred.

The first sample is a 1,995-point Drukhari roster with 78 models and 20 unit selections. Its public list table is archived as a parser fixture, preserving the original card markup for all 20 selections. The second sample is also a 1,995-point roster, with 91 models across 23 selections; its public table is archived separately and supplies direct parser evidence for Wyches, Wracks, Haemonculus, Succubus, Lelith Hesperax, Reavers and Hellions. Structured integration coverage against the pinned Drukhari catalogue exercises Lady Malys, Archon, Raider, Venom, Cronos, both Ravager loadouts and the major mixed-squad composition cases. Separate source-shaped parser-to-catalogue tests continue to isolate Kabalite/Sybarite and Scourge/Solarite loadout behavior.

## Pinned catalogue evidence

ArmyBridge's current source pin is 40kdc-data release `bsdata-v1.6.2`, commit `3020ada1eab676da822502293880cc0828835bc8`. The Drukhari root is:

- File: `Aeldari - Drukhari.cat`
- Catalogue name: `Xenos - Drukhari`
- Catalogue ID: `38de-521f-1ce0-44a0`
- Revision: `10602`
- Game system: `sys-352e-adc2-7639-d610`, revision `10602`
- Root file SHA from the pinned Git object: `8e47308ceee3f1cf13040d3b3b2c1a3a65ad40bb`

The root contains direct model selections as well as unit entries. This distinction matters for the vehicles and characters below: Raider, Venom, Ravager, Lady Malys and Archon are catalogue model entries, not unit entries with a nested Models group. Cronos, Kabalite Warriors, Scourges with Heavy Weapons, Incubi, Mandrakes, Wyches, Wracks, Reavers and Hellions are unit entries.

## ALN source lists

1. Narzalion, [Drukhari : 2000 v11](https://40k.armylistnetwork.com/liste-2026483-2000_v11.html). The source page reports 1,995 points, 78 models and 20 unit selections. The page carries a Creative Commons Attribution-NonCommercial-ShareAlike 3.0 notice. This document records short factual labels and candidate mappings only; it does not reproduce the page's rules prose.
2. Grioshka, [Drukhari : 2000 v11](https://40k.armylistnetwork.com/liste-2101131-2000_v11.html). Used as a second vocabulary sample for Wyches, Wracks, Haemonculus, Succubus, Lelith Hesperax, Reavers and Hellions.

## Unit-name mappings

| ALN label | Pinned catalogue target | Catalogue entry type | Evidence / qualification |
|---|---|---|---|
| Dame Malys | Lady Malys | model | Exact root link target. |
| Archonte | Archon | model | French-to-English root link alias. |
| Guerriers Kabalites | Kabalite Warriors | unit | Unit has a Sybarite plus nine Kabalite Warrior model slots. |
| Saccageur | Raider | model | French-to-English root link alias. |
| Venom | Venom | model | Exact root link target. |
| Fléaux avec armes lourdes | Scourges with Heavy Weapons | unit | Unit has a Solarite plus four Scourge model slots. |
| Incubes | Incubi | unit | Unit contains a Klaivex and regular Incubi; model group supports sizes 5–10. |
| Mandragores | Mandrakes | unit | Unit contains a Nightfiend and regular Mandrakes; model group supports sizes 5–10. |
| Cronos | Cronos | unit | Exact unit link; the source roster has two models. |
| Ravageur | Ravager | model | French-to-English root link alias. |
| Cérastes | Wyches | unit | Confirmed as a unit link in the second ALN sample. |
| Succube | Succubus | model | Confirmed as a root model link in the second ALN sample. |
| Lelith Hesperax | Lelith Hesperax | model | Exact root model link in the second ALN sample. |
| Gorgones | Wracks | unit | Confirmed as a unit link in the second ALN sample. |
| Hémoncule | Haemonculus | model | Confirmed as a root model link in the second ALN sample. |
| Ecumeurs | Reavers | unit | Confirmed as a unit link in the second ALN sample; structured regression infers one Arena Champion plus two Reavers and resolves the named Champion equipment block. `Lance de feu` and `Chapelets de caltrops` are mapped to Heat lance and Cluster caltrops, but their model ownership remains ambiguous and is explicitly blocked. |
| Hellions | Hellions | unit | Exact unit link in the second ALN sample. |

The initial source-backed aliases for these unit names have been added to the `xenos drukhari` defaults in `faction-aliases.js`. The existing built-in-alias regression now checks the Drukhari root selection, three context-specific `Ailerons acérés` mappings, the two-row Demiklaives profile alias, and a Cronos equipment target. This verifies configuration retrieval only; it does not prove that the ALN parser's model breakdown or every equipment allocation is ready.

## Equipment candidates checked against catalogue options

The following mappings are modelled in per-unit settings because several French labels describe different catalogue options on different models. In particular, `Ailerons acérés` is not safe as a faction-wide equipment alias: the Raider option is `Bladevanes and chainsnares`, while Venom and Ravager use `Bladevanes`.

| ALN unit | ALN equipment label | Catalogue candidate | Evidence / constraint |
|---|---|---|---|
| Dame Malys | Eventail Rasoir | Razor fan | Exact melee profile match. |
| Dame Malys | Lame de la Dame | Lady's Blade | Exact melee profile match. |
| Archonte | Pistolet éclateur | Splinter pistol | Model-scoped ranged option. |
| Archonte | Lame dessicante | Huskblade | ALN profile matches 4 attacks, 2+, Strength 3, AP -2, Damage 3. |
| Archonte | Générateur d'Ombre | Shadowfield | Catalogue ability option, not a weapon profile. |
| Guerriers Kabalites | Fusil éclateur | Splinter rifle | Model-scoped rifle option. |
| Guerriers Kabalites | Canon éclateur | Splinter cannon | The Kabalite profile is distinct from the Venom profile; keep the scope local. |
| Guerriers Kabalites | Disloqueur | Blaster | Ranged profile candidate. |
| Guerriers Kabalites | Lacérateur | Shredder | Ranged profile candidate. |
| Guerriers Kabalites | Lance de Ténèbres | Dark lance | Ranged profile; its ballistic skill differs by catalogue model. |
| Guerriers Kabalites | Arme de corps à corps | Close combat weapon | Sybarite / Kabalite model options. |
| Guerriers Kabalites | Pistolet disloqueur | Blast pistol | Sybarite option. |
| Guerriers Kabalites | Arme énergétique | Power weapon | The Sybarite has a real `Wargear 5` option, but the source profile is A3 / WS2+ / S3 / AP-2 / D1 while the linked catalogue profile is A3 / WS3+ / S3 / AP-2 / D1; keep the mismatch blocked. |
| Guerriers Kabalites | Lance-grenades phantasme | Phantasm Grenade Launcher | Sybarite non-weapon option. |
| Saccageur | Lance de Ténèbres | Dark lance | Raider model option. |
| Saccageur | Ailerons acérés | Bladevanes and chainsnares | Exact melee profile distinguishes this from the other vehicle entries. |
| Venom | Canon éclateur | Splinter cannon | Source count is two; catalogue has a composite option linking two cannons with Bladevanes. |
| Venom | Ailerons acérés | Bladevanes | Exact melee profile on the Venom model. |
| Fléaux avec armes lourdes | Lance de Ténèbres | Dark lance | Four copies are listed for the four standard Scourges. |
| Fléaux avec armes lourdes | Arme de corps à corps | Close combat weapon | Standard Scourge option. |
| Fléaux avec armes lourdes | Pistolet disloqueur | Blast pistol | Solarite option; requires model-specific allocation. |
| Fléaux avec armes lourdes | Arme énergétique | Power weapon | Solarite option; requires model-specific allocation. |
| Incubes | Klaive | Klaive | Regular Incubi / Klaivex model options. |
| Incubes | Demiklaives | Demiklaives | ALN provides single-blade and dual-blade profile rows; the alias is configured against both rows. |
| Incubes | Pion de Temple Incube | Incubi Shrine Token | Unit-level option; catalogue offers one token or a linked two-token option. |
| Mandragores | Ombreflamme | Baleblast | Exact ranged profile candidate. |
| Mandragores | Lame d'acier-miroir | Glimmersteel blade | Exact melee profile candidate. |
| Cronos | Siphon mental | Spirit syphon | Exact ranged profile candidate. |
| Cronos | Vortex mental | Spirit vortex | Exact ranged profile candidate. |
| Cronos | Tentacules psychophages | Spirit-leech tentacles | Exact melee profile candidate. |
| Ravageur | Lance de Ténèbres | Dark lance | The source shows a three-copy weapon choice on two Ravagers. |
| Ravageur | Canon désintégrateur | Disintegrator cannon | The source shows a three-copy weapon choice on one Ravager. |
| Ravageur | Ailerons acérés | Bladevanes | Exact melee profile on the Ravager model. |

### Sybarite Power weapon: catalogue option present, profile incompatible

The Sybarite's `Wargear 5` group contains a selectable `Power weapon` entry. Its linked catalogue profile is A3 / WS3+ / S3 / AP-2 / D1, with Anti-Infantry 3+. The source-shaped ALN Kabalite card reports `Arme énergétique` as A3 / WS2+ / S3 / AP-2 / D1. The option therefore exists, but it is not a profile match: WS is different. The integration regression follows the nested `Wargear 5` selection to the exact linked catalogue profile and confirms the mismatch; the resolver must keep the weapon unresolved rather than treating the matching name as sufficient evidence.

### Haemonculus: wound-count conflict in the second public roster

The Grioshka list contains a separate `Meneur : Hémoncule` card with M7 / T4 / Sv5+ / 6++ / W6 / LD7+ / OC1. The pinned Drukhari catalogue entry `Haemonculus` (ID `32ff-aec4-9669-c8a2`) has M7 / T4 / Sv5+ / W5 / LD7+ / OC1, with a 6+ invulnerable save recorded separately. Movement, Toughness, save, Leadership and Objective Control agree, but the Wounds characteristic differs by one. The regression explicitly compares the source W6 value to the pinned catalogue W5 value and confirms that the resolver keeps the entry unresolved. This is a profile conflict, not a missing translated name or missing catalogue root entry.

## Composition and resolver work still open

The pinned XML makes several composition details explicit, but the ALN-to-model bridge still needs fixture-backed proof:

- **Kabalite Warriors:** the catalogue forces one Sybarite and nine Kabalite Warriors. A source-shaped parser regression checks that a named Sybarite equipment block is separated from the unit-level rows, that the generic ALN profile row becomes nine Kabalite Warriors, and that the fifth Splinter rifle is supplied by the catalogue default after four are explicitly listed. The Sybarite's `Power weapon` is a real option in `Wargear 5`, but its linked catalogue profile is A3 / WS3+ / S3 / AP-2 / D1; the source ALN row is A3 / WS2+ / S3 / AP-2 / D1. The resolver therefore preserves the Blast pistol and Phantasm Grenade Launcher while leaving `Arme énergétique` unmatched instead of overriding the WS conflict.
- **Scourges with Heavy Weapons:** the catalogue forces one Solarite and four Scourges. A source-shaped parser regression checks the separate Solarite equipment block, four squad-level Dark lances, and four Close combat weapons assigned to the four regular Scourges; the Solarite receives the Blast pistol and Power weapon. These tests use constructed card markup, not an archived copy of the original ALN HTML.
- **Incubi:** the catalogue requires one Klaivex plus four to nine Incubi. The two ALN squads have sizes five and ten and list one or two Incubi Shrine Tokens. The Klaivex Demiklaives profile set and the token quantity must both be retained. Unit-level Wargear 3 is now resolved separately from model selections, including the single-token and 2x-token catalogue options and the default `None` choice when no token is selected.
- **Mandrakes:** the catalogue requires one Nightfiend plus four to nine Mandrakes. The public ALN card shows five Baleblasts and five Glimmersteel blades but no named Nightfiend block. The structured Drukhari integration regression covers that aggregate row and expects a unique catalogue-constrained split of one Nightfiend plus four Mandrakes, with both weapons on each model type; a cloned catalogue with the per-model bounds removed must stay unresolved because multiple splits become possible. These resolver assertions are included in the passing full branch suite, while the archived public-list parser fixture independently preserves the source card structure.
- **Wyches:** the catalogue forces one Hekatrix plus nine Wyches in the ten-model sample. The structured integration regression infers that unique split from the Models-group and per-model bounds and assigns the named Hekatrix block's Blast pistol and Power weapon. A second assertion now records the actual Grioshka ALN quantities (nine Splinter pistols, six Hekatarii blades and three Gladiatorial weapons) and deliberately expects the equipment allocation to remain blocked. The pinned catalogue gives each Wych one exclusive Wargear 3 choice: either the composite Hekatarii blade + Splinter pistol option or Gladiatorial weapons. The ALN pistol total implies nine copies of the composite child while the blade total implies only six, so the parent-selection counts disagree; no safe per-model allocation is justified by the aggregate source lines alone.
- **Wracks:** both public-list sizes now have structured regression assertions and pass the current test suite. The five-model sample resolves as one Acothyst plus four Wracks, with three special-weapon + Torturer's tool composites and one Twin torturer's tools choice. The ten-model sample's nine Wracks resolve as two Hexrifle composites, two Liquifier gun composites, two Ossefactor composites and three Twin torturer's tools choices, with mandatory Torturer's tool siblings inferred. The earlier apparent unit-wide maximum of one was incomplete: the pinned catalogue contains conditional `set` modifiers that raise the Hexrifle, Liquifier gun and Ossefactor caps to two for units of at least ten models. The resolver now evaluates those supported conditions against the resolved unit size, while smaller squads remain subject to the lower limits. Reavers are covered for the unique Arena Champion + two Reavers composition and the named Champion equipment block. The squad-level Lance de feu and Chapelets de caltrops map to Heat lance and Cluster caltrops, but ALN does not identify whether either belongs to the Arena Champion or a standard Reaver; both model entries expose both choices in the pinned catalogue, and the structured regression keeps both assignments ambiguous instead of guessing.
- **Succubus and Lelith Hesperax:** the second sample confirms both direct model entries. The integration regression now resolves their Unit profiles and selects the catalogue's default Archite glaive and agoniser / Lelith's blades options. Their original ALN HTML is not archived in the repository.
- **Haemonculus:** the translated unit/model name is configured, but the Grioshka ALN entry gives W6 while the pinned catalogue `Haemonculus` Unit profile gives W5. A regression now reads both values from the fixture-shaped source model and exact catalogue entry ID `32ff-aec4-9669-c8a2`; the resolver intentionally leaves the translated-name candidate unresolved rather than allowing an exact alias to override the contradictory statline.
- **Hellions:** the five-model Grioshka source case now has a structured regression for one Helliarch plus four Hellions. Source labels map to Splinter pods, Hellglaive, Stunclaw and Phantasm Grenade Launcher. The four standard Hellions receive the two required children of their Hellglaive + Splinter pods composite option; the Helliarch receives the Stunclaw bundle's required Hellglaive and Splinter pistol siblings plus Splinter pods and the Phantasm Grenade Launcher. These expected outcomes are represented in the structured integration regression suite; the raw ALN HTML is not archived.
- **Cronos:** the Narzalion list has two models, two Spirit syphons, two Spirit-leech tentacles and one Spirit vortex. The integration test confirms a unique split: one Cronos selects Spirit vortex, while the other retains the Wargear 1 default `None`; both receive the required Spirit syphon / Spirit-leech tentacles pair. The Grioshka list is deliberately blocked: it records two Spirit syphons but only one Spirit-leech tentacle for two Cronos, while the catalogue composite requires one of each on both models. ArmyBridge does not invent the missing tentacle.
- **Enhancements:** the Archon's `[Assaut Fêleciel] Linceul de Cauchemar` must be checked against the pinned selectable options. If it is not present as a real catalogue option, preserve the original ALN text as an informational note; do not fabricate a selection ID or claim to apply the enhancement.
- **Model-level categories and Warlord:** preserve root model tags, model composition categories and the Warlord selection on the exact character entry. Do not copy model categories onto the whole unit.

### Reavers: special weapon choices have no source-model owner

The Grioshka ALN card `Ecumeurs (3)` lists one `Lance de feu` and one `Chapelets de caltrops` at squad level. Its `.figs` block identifies the Arena Champion's Splinter rifle, Splinter pistol and Bladevanes, but does not place either special item on that Champion or on a standard Reaver. The pinned catalogue exposes `Heat lance` and `Cluster caltrops` as selectable options on both the `Arena Champion` model (ID `1158-a512-ebd1-f7c9`) and the standard `Reaver` model (ID `0287-e3fd-38d5-c34d`).

The regression now checks the source-level counts, confirms that the named Champion block does not contain either special item, and walks each model's actual catalogue selection groups to prove that both candidate models expose both options. The resolver consequently reports both assignments as `ambiguous_equipment`, with both `Arena Champion` and `Reaver` retained as candidate owners. Neither weapon is assigned to a model until ALN provides model-level evidence.

The initial source uses top-level model entries for Lady Malys, Archon, Raider, Venom and Ravager. Their serializer route is therefore different from the nested model-group route used by Kabalite Warriors, Scourges, Incubi, Mandrakes and Cronos.

## Validation boundary

Both public ALN table fixtures are archived as `tests/fixtures/aln-drukhari-2000pt-v11.html` and `tests/fixtures/aln-drukhari-grioshka-2000pt-v11.html`, with sources and CC BY-NC-SA 3.0 attribution recorded in `tests/fixtures/ALN-SOURCES.md`. They exercise the real `.vue_liste` card markup and verify the roster totals plus representative Kabalite/Sybarite, Scourge/Solarite, Incubi/Klaivex, Cronos, Hekatrix, Acothyste, Arena Champion and Helliarch extraction. The structured Drukhari resolver suite also runs in CI: it verifies catalogue-constrained Mandrake composition, conditional ten-model Wracks equipment, Incubi token limits/defaults, full-list outcomes for both public ALN fixtures, and the two different Cronos outcomes (Narzalion resolves; Grioshka remains blocked by its incomplete equipment count). Both complete rosters are now also exercised through the production ROSZ gate: Narzalion serializes a diagnostic subset of 15/20 ready selections, and Grioshka serializes 14/23. Each full roster remains rejected while its blocked records remain unresolved. Model aliases now resolve the Cérastes, Gorgones, Ecumeurs and Hellions roster rows to Wych, Wrack, Reaver and Hellion catalogue models. Remaining blocked full-roster cases include Cérastes composite-weapon totals, the Haemonculus profile/equipment mismatch, ambiguous Solarite Power weapon parent selection, Reaver special-gear ownership, Helliarch/Stunclaw parent selection and the Grioshka Cronos's incomplete tentacle count. These are deliberately retained as fail-closed cases. The full branch workflow passed on code/test commit `dadabe5b1bd48fa37bfed1126b23000a68310732`: **313 tests passed, 0 failed** ([GitHub Actions #51870996169](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51870996169)). The new archive regression verifies both partial `.rosz` files, their Drukhari root catalogue metadata, and the all-or-nothing rejection of the 20-card and 23-card full rosters. Remaining faction-wide unit/equipment mapping and complete YellowScribe/TTS acceptance remain open. Drukhari remains **In progress** in `docs/faction-coverage-matrix.md`.
