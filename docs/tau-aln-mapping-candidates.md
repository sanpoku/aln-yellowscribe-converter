# T'au Empire: source-backed ALN mapping candidates

## Scope and source

This report records the first end-to-end T'au Empire roster exercised by ArmyBridge against a pinned 11th-edition catalogue. It is a measured candidate mapping, not a declaration that the faction is complete.

- Public ALN list: [T'au Empire : Cadre v11](https://40k.armylistnetwork.com/liste-2086298-cadre_v11.html)
- Author shown by the page: Minuit.
- Source list size: 2,000 points and 18 displayed roster rows.
- Parser result: 21 distinct selections after expanding three `[2X]` markers, with 81 models in total.
- Archived HTML: `tests/fixtures/aln-tau-cadre-v11.html`.
- Source URL and author: `tests/fixtures/ALN-SOURCES.md`.

The ALN page carries a CC BY-NC-SA 3.0 notice. The archived fixture is retained as a parser regression input with its source and author attributed; it is not presented as ArmyBridge-authored army content.

## Pinned catalogue

The integration uses the same fixed source revision as the application's catalogue archive:

- Repository: [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data)
- Release: `bsdata-v1.6.2`
- Exact source revision: `3020ada1eab676da822502293880cc0828835bc8`
- Root file: `T'au Empire.cat`
- Root catalogue name: `Xenos - T'au Empire`
- Root catalogue ID: `d81a-61dd-6d27-a3ce`
- Root revision: `10602`
- Matching game-system file: `Warhammer 40,000.gst`

The files are stored under `tests/fixtures/tau-11e/`. Their CC BY 4.0 provenance and attribution to Alpaca Software and 40kdc community contributors are recorded in `tests/fixtures/tau-11e/ATTRIBUTION.md`.

## Automated outcome

The test suite in `tests/tau-catalogue.integration.test.js` validates the public page parser and resolves every expanded selection against the pinned catalogue.

**15 of 21 selections are ready; 6 remain blocked.** The 15 ready selections are two Devilfish, two Vespid Stingwing units, one Crisis Sunforge unit, Commander Farsight, two Crisis Fireknife units, two Ghostkeel Battlesuits, two Stealth Battlesuit units, two Piranhas and one Cadre Fireblade. The default-slot regression now validates the Cadre Fireblade's Shield Drone plus one catalogue `None` choice, and each Stealth Shas'vre's Marker Drone plus one `None` choice. The four Shas'ui in each Stealth unit retain their four Burst cannons and four Battlesuit fists, with the catalogue's declared `None` selection for the optional Homing Beacon slot.

The parser regression also asserts the 2,000-point list total, the 21 expanded selections, the 81-model roster total, both repeated Breacher selections, Pathfinder model records, and the named Broadside Shas'ui / Shas'vre breakdown. The three `[2X]` rows are intentionally treated as separate selections; the 21 count is not a correction to the source page's 18 displayed rows.

### Required group slots: explicit selections plus catalogue defaults

The Cadre Fireblade's `Wargear 2` group requires exactly two selections. ALN explicitly selects one `Shield Drone`; the catalogue's declared default is `None`, which fills the second slot without changing the chosen drone. For each Stealth Shas'vre, `Wargear 7` likewise requires exactly two selections; ALN identifies one `Marker Drone`, and the second slot is filled by the declared `None` default. The four Stealth Shas'ui per unit retain their four `Burst cannon` selections and four `Battlesuit fists`; their optional Homing Beacon slot remains at the catalogue `None` default.

The resolver now fills only the missing slots when the existing selections are clearly assigned to every affected model and the catalogue declares a default. The T'au integration regression checks the actual equipment arrays for the Fireblade, Shas'vre and Shas'ui models, rather than accepting a new readiness count alone.

## Blocked selections and evidence

The remaining six selections are preserved as blocked rather than receiving guessed catalogue paths or equipment allocations.

| ALN selection | Count | Observed catalogue conflict |
|---|---:|---|
| Équipe d'attaque | 1 | The ALN Shas'ui block includes `Système de missiles de tourelle d’appui`, but the pinned Fire Warrior Shas'ui model has no matching selectable equipment option. The catalogue's DS8 Support Turret wording is an ability/rule, not a valid substitute for this missing model option. |
| Équipe de Brècheurs | 2 | The same support-turret equipment line has no matching selectable option on the pinned Breacher Fire Warrior Shas'ui model. |
| Équipe de Cibleurs | 1 | Pulse carbine and rail-rifle model blocks are recognized, but the Shas'ui / Pathfinder equipment quantities cannot be split into a unique legal set under the catalogue's Wargear 1 and Wargear 4 limits. The resolver reports model-count and min/max constraint failures. |
| Commandant en Exo-armure Enforcer | 1 | The plasma-rifle choices, Shield Generator and Weapon Support System each lead to multiple candidate parent options. The ALN record does not provide enough evidence to choose one parent bundle uniquely. |
| Exo-armures Broadside | 1 | The two Broadside Shas'ui and one Shas'vre are recognized, as are the rail rifles, Seeker missiles, Weapon Support Systems and drones. The aggregate Wargear 1 selections still breach the catalogue's maximum of one; no model-specific redistribution is inferred. |

### Alias work included

The faction-scoped defaults in `faction-aliases.js` now cover the observed French-to-catalogue unit names for Strike Team, Breacher Team, Pathfinder Team, Crisis Sunforge, Crisis Fireknife and Broadside Battlesuits. They also map the named Fire Warrior, Breacher, Pathfinder, Stealth, Vespid and Broadside model variants.

Equipment aliases include the source's pulse rifles, pulse carbines, pulse blasters, pulse pistols, fusion blasters, plasma rifles, rail rifles, Seeker missiles, Battlesuit fists, support systems, drones and the Dawn Blade. The Stealth `Canon à induction` assignment is scoped to the Shas'ui because the list's model-level context and the pinned model options identify that bearer. These aliases are explicit, faction-scoped mappings; they do not relax catalogue constraints.

The initial attempt to map the support-turret phrase to `DS8 Support Turret` was removed after inspection of the pinned XML showed that it is not a selectable option on the relevant Fire Warrior or Breacher Shas'ui model. The Enforcer, Pathfinder and Broadside choices also remain blocked where the source does not identify a unique legal selection.

## ROSZ export boundary

The full 21-selection Cadre v11 roster is **not exportable** while six records remain blocked by missing selectable support-turret equipment, ambiguous Enforcer parent options, Pathfinder model-allocation limits and Broadside Wargear 1 constraints.

A deliberately selected diagnostic subset containing the **15 verified selections** serializes successfully into a ROSZ archive. The integration test reopens the archive, verifies its embedded ROS document and shared game-system metadata, checks the T'au root catalogue ID/revision, and compares each exported top-level selection with the ready resolver reports. This partial archive is a regression artefact, not a substitute for the complete submitted army.

## Status and next work

T'au Empire remains **In progress**. This report covers one 2,000-point list and its exercised unit/equipment combinations; it does not certify every unit, enhancement, option or list shape in the faction. The full branch workflow passed on code/test commit `d2ebe01bb9bbd00a7620ab4c47a0193ef6d7888e`: **316 tests passed, 0 failed** ([GitHub Actions #51871450586](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51871450586)).

The next T'au work should use another public roster to exercise unit families and equipment options absent from this sample, then add narrow regressions for any newly evidenced mappings. Manual YellowScribe and Tabletop Simulator acceptance remains deferred until the faction coverage campaign is complete; no production deployment or merge to `main` is part of this verification.
