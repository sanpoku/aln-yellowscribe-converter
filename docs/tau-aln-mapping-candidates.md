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

**12 of 21 selections are ready; 9 remain blocked.** The 12 ready selections are two Devilfish, two Vespid Stingwing units, one Crisis Sunforge unit, Commander Farsight, two Crisis Fireknife units, two Ghostkeel Battlesuits and two Piranhas. This confirms that the resolver can preserve the source's repeated selections and mixed model-level structures while matching several distinct T'au unit families.

The parser regression also asserts the 2,000-point list total, the 21 expanded selections, the 81-model roster total, both repeated Breacher selections, Pathfinder model records, and the named Broadside Shas'ui / Shas'vre breakdown. The three `[2X]` rows are intentionally treated as separate selections; the 21 count is not a correction to the source page's 18 displayed rows.

## Blocked selections and evidence

The remaining nine selections are preserved as blocked rather than receiving guessed catalogue paths or equipment allocations.

| ALN selection | Count | Observed catalogue conflict |
|---|---:|---|
| Équipe d'attaque | 1 | The ALN Shas'ui block includes `Système de missiles de tourelle d’appui`, but the pinned Fire Warrior Shas'ui model has no matching selectable equipment option. The catalogue's DS8 Support Turret wording is an ability/rule, not a valid substitute for this missing model option. |
| Équipe de Brècheurs | 2 | The same support-turret equipment line has no matching selectable option on the pinned Breacher Fire Warrior Shas'ui model. |
| Sabre de Feu | 1 | The ALN loadout records one Shield Drone, while the Cadre Fireblade catalogue Wargear 2 group requires two selections. The missing selection is not inferred. |
| Équipe de Cibleurs | 1 | Pulse carbine and rail-rifle model blocks are recognized, but the Shas'ui / Pathfinder equipment quantities cannot be split into a unique legal set under the catalogue's Wargear 1 and Wargear 4 limits. The resolver reports model-count and min/max constraint failures. |
| Exo-armures Stealth | 2 | The Shas'vre and Shas'ui model identities and their equipment are now mapped, including the Shas'ui burst cannons. However, Wargear 7 still fails its catalogue minimum of two selections for each roster entry. |
| Commandant en Exo-armure Enforcer | 1 | The plasma-rifle choices, Shield Generator and Weapon Support System each lead to multiple candidate parent options. The ALN record does not provide enough evidence to choose one parent bundle uniquely. |
| Exo-armures Broadside | 1 | The two Broadside Shas'ui and one Shas'vre are recognized, as are the rail rifles, Seeker missiles, Weapon Support Systems and drones. The aggregate Wargear 1 selections still breach the catalogue's maximum of one; no model-specific redistribution is inferred. |

### Alias work included

The faction-scoped defaults in `faction-aliases.js` now cover the observed French-to-catalogue unit names for Strike Team, Breacher Team, Pathfinder Team, Crisis Sunforge, Crisis Fireknife and Broadside Battlesuits. They also map the named Fire Warrior, Breacher, Pathfinder, Stealth, Vespid and Broadside model variants.

Equipment aliases include the source's pulse rifles, pulse carbines, pulse blasters, pulse pistols, fusion blasters, plasma rifles, rail rifles, Seeker missiles, Battlesuit fists, support systems, drones and the Dawn Blade. The Stealth `Canon à induction` assignment is scoped to the Shas'ui because the list's model-level context and the pinned model options identify that bearer. These aliases are explicit, faction-scoped mappings; they do not relax catalogue constraints.

The initial attempt to map the support-turret phrase to `DS8 Support Turret` was removed after inspection of the pinned XML showed that it is not a selectable option on the relevant Fire Warrior or Breacher Shas'ui model. The Enforcer, Pathfinder and Broadside choices also remain blocked where the source does not identify a unique legal selection.

## Status and next work

T'au Empire remains **In progress**. This report covers one 2,000-point list and its exercised unit/equipment combinations; it does not certify every unit, enhancement, option or list shape in the faction. The branch-wide test suite passed **246/246 tests across 27 test files** in [GitHub Actions run #51665718853](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51665718853), on the code/test commit recorded in the branch history.

The next T'au work should use another public roster to exercise unit families and equipment options absent from this sample, then add narrow regressions for any newly evidenced mappings. Manual YellowScribe and Tabletop Simulator acceptance remains deferred until the faction coverage campaign is complete; no production deployment or merge to `main` is part of this verification.
