# Adepta Sororitas ALN mapping candidates

## Scope and provenance

This report records one source-backed Adepta Sororitas roster against the pinned 11th-edition catalogue. It is a mapping-progress report, not a declaration of complete faction support.

- ALN source: [2000 v11 soeur](https://40k.armylistnetwork.com/liste-2019903-2000_v11_soeur.html), author AVOIR.
- Captured fixture: `tests/fixtures/aln-sororitas-avoir-v11.html`.
- Fixture provenance and attribution: `tests/fixtures/ALN-SOURCES.md`.
- Pinned root catalogue: `tests/fixtures/sororitas-11e/Imperium - Adepta Sororitas.cat`.
- Root catalogue ID / revision: `b39e-4401-8f3e-fdf7` / `10602`.
- Shared catalogue dependencies: the pinned Agents of the Imperium, Imperial Knights and Titans libraries, plus the matching Warhammer 40,000 game-system catalogue.

The parsed page measures **1,995 points / 16 card records / 82 models**. The two Battle Sisters cards and two Arco-Flagellant cards remain separate selections. Four records are attached leaders and one record is a support attachment.

## Verified full-roster outcome

The roster routes all 16 selections to a unique catalogue entry. The current resolver result is **10 of 16 selections ready; 6 remain blocked**.

### Ready selections

| ALN selection | Catalogue target | Verified result |
|---|---|---|
| Arco-Flagellants (first card) | Arco-flagellants | Three Arco-flagellants with Arco-flails. |
| Arco-Flagellants (second card) | Arco-flagellants | Separate three-model card; same valid Arco-flails loadout. |
| Célestes Sacro-saintes | Celestian Sacresants | One Sacresant Superior and nine Celestian Sacresants, each with Bolt pistol and Hallowed mace. |
| Hospitalière | Hospitaller | One model with Bolt pistol and Chirurgeon's tools. |
| Escouade Repentia | Repentia Squad | One Repentia Superior with Bolt pistol and Neural whips; nine Sister Repentia with Penitent eviscerators. |
| Escouade Retributor | Retributor Squad | One Retributor Superior and four Retributors; the four standard models carry the four Multi-meltas. |
| Escouade Zéphyrine | Zephyrim Squad | One Zephyrim Superior and nine Zephyrim with the source-listed Bolt pistol and Power weapon loadout. |
| Exo-harnais Parangon | Paragon Warsuits | One Paragon Superior and two Paragons; Heavy bolters, Paragon storm bolters, Bolt pistols and Paragon war blades are preserved. |
| Morvenn Vahl | Morvenn Vahl | Fidelis, Paragon missile launcher and Lance of Illumination resolve through their catalogue profiles. Both launcher modes and both Lance of Illumination modes are represented by profile aliases. |
| Exorcist | Exorcist | Heavy bolter, Exorcist missile launcher and Armoured tracks resolve; the remaining optional catalogue slot uses its declared None default. |

## Blocked selections and evidence

The six remaining records are matched to catalogue entries but are not ready for export. The resolver preserves the specific catalogue conflict instead of manufacturing an equipment allocation.

| ALN selection | Blocker | Why it remains blocked |
|---|---|---|
| Escouade de Soeurs de Bataille (first card) | Mutually exclusive wargear groups | The aggregate list combines Boltgun, Ministorum flamer and Ministorum heavy flamer choices for the standard models, while the relevant catalogue Wargear group permits only one parent option per model. The Superior's listed equipment also exceeds its exclusive composite Wargear group. |
| Escouade de Soeurs de Bataille (second card) | Mutually exclusive wargear groups | The aggregate equipment includes several Wargear 1 options, including the Heavy bolter, Artificer-crafted storm bolter and two Ministorum flamer types. The catalogue group has a maximum of one parent selection, and the ALN totals do not prove a legal model-by-model partition. |
| Chanoinesse | No legal composite represents the complete source loadout | ALN lists Bolt pistol, Power weapon and Rod of Office. The pinned Canoness Wargear 1 group permits exactly one parent selection. The `Bolt Pistol, Power weapon` parent option contains the two matching weapon selections but omits Rod of Office; the only parent option containing Rod of Office is `Plasma pistol, Power weapon, Rod of Office`, which substitutes a Plasma pistol for the source Bolt pistol. No single legal parent option represents all three source items, so the loadout remains blocked. |
| Escouade Séraphine | Pistol quantity cannot be distributed safely | The ALN aggregate lists ten Pistolets bolters, while the catalogue uses two-pistol composite selections on the Seraphim models. The source count cannot be distributed evenly across the nine standard Seraphim without inventing a bearer or quantity. |
| Chanoinesse à réacteur dorsal | Exclusive weapon group | ALN lists both Arme énergétique and Hallebarde consacrée, but the Canoness with Jump Pack catalogue Wargear 1 group permits exactly one composite selection. The two source lines cannot both be imported into that one-choice group. |
| Sainte Célestine | Geminae Superia profile conflict | The parser now preserves the separate Célestine and Geminae Superia model sections, including each model's equipment. The source Geminae profile is W2 / LD6+, while the pinned catalogue Geminae Superia profile is W2 / LD7+. The Leadership contradiction blocks the two Geminae rather than being hidden by the exact model name. |

The first two Battle Sisters cards and the Seraphim card therefore remain blocked even though their model names and many individual equipment names are recognized. These are selection-constraint and quantity-allocation problems, not missing faction catalogue roots.

## Alias and parser work included

Faction-scoped aliases are registered under the normalized pinned catalogue name `imperium adepta sororitas`. They cover the observed French unit and model labels, including Canoness, Hospitaller, Battle Sister, Sacresant Superior, Celestian Sacresant, Seraphim Superior, Retributor Superior, Zephyrim Superior, Celestine and Geminae Superia.

Equipment aliases cover verified labels including Boltgun, Bolt pistol, Close combat weapon, Power weapon, Hallowed mace, the Ministorum flamer variants, Heavy bolter, Artificer-crafted storm bolter, Condemnor boltgun, Multi-melta, Neural whips, Arco-flails, Penitent eviscerator, Blessed halberd, Rod of Office and Chirurgeon's tools. Morvenn Vahl's Paragon missile launcher, Lance of Illumination and The Ardent Blade use explicit profile aliases so their distinct firing or melee modes are retained.

Model-specific unit assignments are deliberately narrow: the Battle Sisters' aggregate Boltgun / Bolt pistol / close-combat equipment is assigned to the standard Battle Sister model, while the Sacresant pistol and mace totals are assigned to the Celestian Sacresant model. These assignments do not relax the catalogue's mutually exclusive selection constraints.

The Saint Celestine fixture exposed a parser issue: ALN uses `<br/>` separators inside one flattened `.figs` block. Reading only the concatenated text joined the Célestine equipment with the following keywords and the Geminae Superia section. The parser now retains those separators when extracting the block, and a regression asserts the distinct model breakdown and the exact equipment counts for Célestine (one Ardent Blade) and Geminae Superia (two Bolt pistols and two Power weapons).

## ROSZ export boundary

The full 16-card AVOIR roster is **not exportable** while six records remain blocked by mutually exclusive wargear groups, pistol allocation and the Geminae Superia profile conflict. The production all-or-nothing gate rejects the full list rather than omitting those records silently.

A diagnostic subset containing the **10 verified selections** serializes successfully into a ROSZ archive. The integration test reopens the archive, verifies the embedded ROS document and shared game-system metadata, checks the Adepta Sororitas root catalogue ID/revision, and compares the exported top-level selections with the ten ready resolver reports. This partial archive is a regression artefact, not a substitute for the complete submitted army.

## Verification and completion boundary

The Sororitas suite is in `tests/sororitas-catalogue.integration.test.js`. It covers the page's 1,995-point / 16-card / 82-model structure, the pinned root and library dependencies, the ten ready records, the six blockers, and the Geminae Wounds/Leadership comparison. The full branch workflow passed on code/test commit `98eb3ea0c1a833ecd6dda357df078b2c7481d3be`: **318 tests passed, 0 failed** ([GitHub Actions #51871752921](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51871752921)).

Adepta Sororitas remains **In progress** in `docs/faction-coverage-matrix.md`. This single roster does not cover every Sororitas unit or equipment option. Faction-wide mapping, export/ROSZ audit and the final YellowScribe / Tabletop Simulator acceptance campaign remain open.
