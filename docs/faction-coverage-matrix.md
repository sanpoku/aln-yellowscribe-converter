# Warhammer 40,000 faction coverage matrix

## Scope

The pinned 40kdc-data 11th-edition BattleScribe archive exposes 37 root catalogues:

- 34 faction and Space Marine chapter roots.
- 2 Titanicus auxiliary roots.
- 1 Unaligned Forces root.

The root catalogue registry is implemented in `catalogue-source.js`. This matrix deliberately distinguishes catalogue availability from completed ALN conversion support. Space Marine chapters are treated as a related catalogue family: chapter lists keep their chapter root and resolve common units through the chapter catalogue's `importRootEntries` link to the shared Space Marines catalogue. Chapter-specific lists are selected from ALN faction keywords rather than borrowing another chapter's root paths. A row is not complete merely because its XML catalogue can be downloaded. The shared parser/resolver now supports exact-name matching, stat-profile fallback, exact normalized model-name fallback only for missing Unit profiles/statlines, weapon-profile disambiguation when model names are not decisive, model-specific equipment, imported root entries, and non-blocking ALN enhancement notes. Catalogue target lookup is indexed once per conversion and reused across nested resolution; regression tests verify that indexing preserves the existing duplicate-ID precedence. The all-root structural audit is recorded in [docs/catalogue-structural-audit.md](catalogue-structural-audit.md): all 37 roots and 52 catalogue files were audited: 4,879/4,879 root links, 10,780 nested entry links and 8,334 category links resolved, with no broken catalogue dependencies or references. Twelve model entries have no direct Unit profile and require ALN statline fallback. This does not certify ALN alias or equipment coverage. Per-faction mapping remains marked In progress until every unit, composition, and equipment option is mapped and regression-covered; final YellowScribe/TTS acceptance remains deferred to the end of the project.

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
| Unaligned Forces | `Unaligned Forces.cat` | Indexed | In progress | Deferred |

## Current technical mapping slices

- **Aeldari:** one source-backed 11th-edition ALN roster covers 17 entries, 15 distinct unit types and 65 models. The ALN faction label `Asuryani` is verified to select the pinned `Xenos - Aeldari` root. Fourteen entries resolve, including Avatar of Khaine, two Spiritseers, Eldrad Ulthran, Warlock Conclave, Guardian Defenders with Heavy Weapon Platform, Lhykhis, both Wraithblade loadouts, Wraithguard, Rangers, Shroud Runners, Windriders and Farseer Skyrunner.
  Three entries remain deliberately blocked. Storm Guardians have ambiguous Wargear 2 choices because the ALN equipment summary does not uniquely pair the shuriken pistol and melee-weapon components with the catalogue's composite options. Warp Spiders retain an unresolved Aspect Shrine Token because the ALN token is not currently matched to a model equipment option. The Wraithlord's two Flamers and two Missile Launchers are identified, but the resolver still rejects its two catalogue weapon groups because their minimum-selection constraints are not satisfied by the current selection representation. The converter does not guess or silently drop any of these selections. Enhancements absent from the model-level catalogue are preserved as labelled notes. The faction remains **In progress**.
- **Adeptus Custodes:** five source-backed ALN fixtures cover 46 roster records across 20 distinct unit types, using both the newer structural card layout and the older table-based layout. A fifth 2000-point list adds the foot Shield-Captain, Shield-Captain in Allarus Terminator Armour, repeated `[2X]` units, and the Forge World Venatari lance. The pinned 11th-edition root catalogue and game-system file resolve all models and equipment in these rosters through built-in French ALN aliases. Coverage includes Sentinel Guard Sodality, Allarus with Guardian Spear and Castellan Axe loadouts, Trajann, Shield-Captain on Dawneagle Jetbike, Blade Champion, Custodian Guard Sodality, Aquilon Terminators with Solarite Power Gauntlets, Prosecutors, Witchseekers, Custodian Wardens, Venatari, Vertus Praetors, Caladius, Contemptor-Galatus, Contemptor-Achillus, Telemon, Knight-Centura and Vigilator Squad. The tests include three-profile Vaultswords, the ranged/melee Dreadspear, alternate Telemon wargear, repeated unit entries and explicit catalogue defaults. In the new 13-record roster, 10 entries resolve; two five-model Custodian Guard units and one six-model Allarus unit remain blocked because the pinned catalogue limits those Models groups to three, and the Allarus weapon bundle is ambiguous. The resolver does not trim or split those oversized units. The third fixture includes allied Anathema Psykana units; faction identification prefers the declared ALN army heading over the first unit's faction keywords. Multi-profile matching requires every ranged/melee profile for an ALN item to match the same catalogue option. Legacy equipment lines are split into counted items; trailing model counts are removed from legacy unit names while original source headings remain available. When legacy data has no explicit model breakdown, the resolver may use the sole model type in the selected catalogue unit, but continues to block when multiple catalogue model types are possible. Two enhancements absent from model-level catalogue options are preserved as notes. Some ALN cards omit characteristic-profile tables, so the parser reports missing source characteristics rather than inventing stats. This is still a first coverage slice; the faction remains **In progress**.
- **Death Guard:** two source-backed 11th-edition ALN rosters cover 34 entries after expanding `[2X]` markers, 18 distinct unit types and 115 models. Thirty-two entries resolve against the pinned Death Guard root and library catalogues. Coverage includes Lord of Virulence, Biologus Putrifier, Tallyman, Foul Blightspawn, Malignant Plaguecaster, Noxious Blightbringer, Typhus, Plague Marines, Deathshroud Terminators, Poxwalkers, Chaos Spawn, Chaos Rhino, Plagueburst Crawler, Foetid Bloat-Drone, Predator Destructor, Defiler and Myphitic Blight-haulers. Regression checks preserve dual Combi-bolters on Rhinos, the Deathshroud Champion's second Plaguespurt gauntlet and Icon of Despair, dual Excruciator cannons on the Defiler, two Heavy bolters on the Predator, and two-model Myphitic Blight-hauler units. Repeated Poxwalker headings expand to four separate entries with exact counts of 10, 10, 10 and 20.
  The two Plague Marine squads in the first roster are deliberately blocked because the ALN Champion loadout combines Plasma gun, Plague knives and Power fist, while the pinned catalogue's Wargear 2 permits only one selection. The resolver preserves the source equipment rather than silently deleting a weapon or violating the catalogue constraint. Enhancements absent from the pinned catalogue are retained as labelled notes and do not block otherwise valid units. The second roster also exposed and fixed an ALN heading edge case: `[Seigneur de Guerre]` placed after `Meneur :` is now retained, so attached Typhus remains correctly identified as the Warlord. Death Guard remains **In progress**.
- **Necrons:** source-backed ALN fixtures cover an 18-record roster across 14 unit types and a 500-point legacy-layout roster. The parser recognizes four `Meneur` entries, one `Appui` support entry, and a `[Seigneur de Guerre]` marker that ALN places on a separate text line. Seventeen of the 18 records in the larger roster resolve against the pinned 11th-edition catalogue. Plasmacyte is matched as a selectable wargear option for Ophydian and Skorpekh Destroyers, preserving counts of one and two. The larger roster's Tetrarch is deliberately blocked: it combines Tachyon arrow, Voidscythe and Resurrection Orb in mutually exclusive Wargear 1 choices, while its Ankh of the Destroyer enhancement is retained as a labelled note. No false alias maps Voidscythe to Overlord's blade. A separate resolver regression using the legacy 500-point list verifies that a standard Tetrarch resolves to Overlord with Tachyon arrow + Overlord's blade, while the Translocation Shroud variant resolves to its distinct catalogue entry with Overlord's blade + Resurrection Orb. This demonstrates both fail-closed handling and positive mapping of valid variants. The faction remains **In progress**.

## ALN faction-label normalization

The automatic registry recognizes the current ALN naming variants that do not exactly match the catalogue root names:

- `Asuryani`, `Arlequins`, `Harlequins` and `Ynnari` select the Aeldari catalogue.
- `Fortifications et Non Alignés` selects Unaligned Forces.
- `[FW] Titan Legions` selects Adeptus Titanicus.
- `[FW] Chaos Titan Legions` selects Chaos Titanicus Traitoris.
- The generic Space Marines root is selected when no chapter-specific faction keyword is present; chapter-specific lists select their own root and import common entries from the shared Space Marines root.

## Completion criteria for each faction

A faction can be marked complete only when all of the following are true:

1. Every root entry and linked catalogue dependency is indexed without unresolved target IDs.
2. Every ALN unit resolves to exactly one catalogue unit, using exact names or a unique stat-profile match.
3. Every model type and quantity resolves, including mixed squads, specialist models, leaders and attached units.
4. Every weapon and equipment choice resolves to the correct model and catalogue option, using exact names or a unique weapon-profile match.
5. Enhancements, upgrades, restrictions, minimum/maximum selections and mutually exclusive options are preserved.
6. ROSZ serialization preserves the catalogue hierarchy and the ownership of model-specific equipment.
7. Automated regression coverage is added for the faction's distinctive structures and edge cases.
8. The ALN parser must expose a reliable per-model composition for multi-model units; incomplete aggregate data must block export unless the selected catalogue unit exposes exactly one model type, in which case that unique catalogue structure is sufficient to resolve the homogeneous group safely.
9. ALN enhancements missing from the BattleScribe catalogue are preserved as labelled unit-note profiles; they must never fabricate selection IDs or block otherwise valid model import.

## Final acceptance phase

Manual YellowScribe and Tabletop Simulator testing is intentionally postponed until all rows have reached technical completion. At that point, the final validation campaign will use ALN lists grouped in batches of five entries, then verify the imported models, model counts, weapons and equipment in the target applications.

Automated tests run during development to prevent regressions; they do not count as final faction acceptance.
