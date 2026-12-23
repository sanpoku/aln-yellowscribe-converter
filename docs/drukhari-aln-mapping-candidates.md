# Drukhari ALN mapping candidates

## Scope and status

This document records source-backed candidate mappings for the pinned Drukhari catalogue. It is an investigation record, not a declaration of completed faction support. The ALN HTML has not yet been added as a repository fixture, the resolver assertions have not been executed, and the YellowScribe/Tabletop Simulator acceptance campaign remains deferred.

The first sample is a 1,995-point Drukhari roster with 78 models and 20 unit selections. It provides useful coverage of character models, Kabalite squads, Scourges, Incubi, Mandrakes, Cronos, and several vehicle selections. A second public roster supplies additional evidence for Wyches, Wracks, Haemonculus, Succubus, Reavers and Hellions. A structured integration regression now constructs seven representative unit records from the first source page against the pinned Drukhari catalogue: Lady Malys, Archon, Raider, Venom, two Cronos, and both Ravager loadout variants. This does not yet test the raw ALN HTML parser.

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
| Ecumeurs | Reavers | unit | Confirmed as a unit link in the second ALN sample. |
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
| Guerriers Kabalites | Arme énergétique | Power weapon | Sybarite option. |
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

## Composition and resolver work still open

The pinned XML makes several composition details explicit, but the ALN-to-model bridge still needs fixture-backed proof:

- **Kabalite Warriors:** the catalogue forces one Sybarite and nine Kabalite Warriors. The ALN card also appends a Sybarite equipment block after the faction-keyword text. The parser must be checked to ensure it exposes that as model-specific equipment rather than flattening it into squad equipment.
- **Scourges with Heavy Weapons:** the catalogue forces one Solarite and four Scourges. The ALN card lists four Dark lances and a separate Solarite equipment block. The Solarite's Blast pistol and Power weapon must be allocated to the Solarite only.
- **Incubi:** the catalogue requires one Klaivex plus four to nine Incubi. The two ALN squads have sizes five and ten and list one or two Incubi Shrine Tokens. The Klaivex Demiklaives profile set and the token quantity must both be retained.
- **Mandrakes:** the catalogue requires one Nightfiend plus four to nine Mandrakes. The source lists five Baleblasts and five Glimmersteel blades; the parser must preserve the Nightfiend / Mandrake split.
- **Cronos:** the source has two models, two Spirit syphons and two Spirit-leech tentacles, but only one Spirit vortex. The model-level Wargear 1 group defaults to None. This roster is a useful real-world check for assigning one vortex to one Cronos and the catalogue default to the other.
- **Enhancements:** the Archon's `[Assaut Fêleciel] Linceul de Cauchemar` must be checked against the pinned selectable options. If it is not present as a real catalogue option, preserve the original ALN text as an informational note; do not fabricate a selection ID or claim to apply the enhancement.
- **Model-level categories and Warlord:** preserve root model tags, model composition categories and the Warlord selection on the exact character entry. Do not copy model categories onto the whole unit.

The initial source uses top-level model entries for Lady Malys, Archon, Raider, Venom and Ravager. Their serializer route is therefore different from the nested model-group route used by Kabalite Warriors, Scourges, Incubi, Mandrakes and Cronos.

## Validation boundary

No raw Drukhari ALN HTML fixture has been added yet. The new defaults and `tests/drukhari-catalogue.integration.test.js` are authored source-backed regression coverage, but have not been executed. The structured case checks the two-model Cronos split (one Spirit vortex and one catalogue default), model-scoped bladevanes on Raider/Venom/Ravager, and both Ravager heavy-weapon configurations. The parser's extraction of Kabalite Sybarite, Scourge Solarite, Klaivex and Nightfiend model blocks, plus the full ROSZ/Yellowscribe/TTS path, remain open. Drukhari remains **In progress** in `docs/faction-coverage-matrix.md` until those compositions, remaining equipment allocations and final application imports have been checked.
