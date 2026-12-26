# Agents of the Imperium ALN mapping candidates

## Public ALN source cards

Seven public ALN snapshots now provide verified Agents of the Imperium card evidence:

| Source list | ALN context | Card under test | Source status |
|---|---|---|---|
| [Pandeus Grey Knights V11](https://40k.armylistnetwork.com/liste-2021797-gk_v11.html) | 1,975 pts / 46 models / 14 parsed card records | Eversor Assassin, 110 pts | Page date shown as 11 June; year not displayed |
| [Kevtor Meta GK](https://40k.armylistnetwork.com/liste-1944189-meta_gk.html) | 1,985 pts / 40 models / 10 footer units; parser retains 11 card records including an attached character | Callidus Assassin, 100 pts | Page date shown as 21 June; year not displayed |
| [Morrdred Test Imperial Agents V10 Codex](https://40k.armylistnetwork.com/liste-1662489-test_imperial_agents_v10_codex.html) | 2,005 pts (5 over) / 77 models / 20 footer units | Inquisitrice Draxus, 75 pts | Modified 2 September 2024 |
| [DreamIsCollapsing Sororitas AoP 2026](https://40k.armylistnetwork.com/liste-1969635-aop_2026.html) | 2,600 pts (600 over) / 99 models / 22 footer units | Vindicare Assassin, 110 pts | Modified 14 February; year not displayed |
| [Zitrus Amaguedon](https://40k.armylistnetwork.com/liste-2062246-amaguedon.html) | 455 pts / 4 models / 4 footer units; 545 pts remaining | Callidus 115 / Culexus 95 / Eversor 115 / Vindicare 130 pts | Modified 12 August; year not displayed |
| [Gnoblare Deathwatch](https://40k.armylistnetwork.com/liste-2102830-deathwatch.html) | 995 pts / 25 models / 8 footer units | Kroyle 100 pts (ready); Watch Captain Artemis 75 pts and Watch Master 105 pts (blocked on weapon profiles) | Modified 3 November; year not displayed |
| [ANT-MAN Agents 500 pts](https://40k.armylistnetwork.com/liste-2105877-agent_de_l_039_imperium_500pts.html) | 500 pts / 43 models / 5 footer units; parser retains 8 card rows | Navigator 60 / Ministorum Priest 40 / Inquisitor 55 pts | Modified 8 November; year not displayed |

Pandeus and Kevtor's first two cards are integrated into mixed Grey Knights rosters. Morrdred's 2024 list is retained only as a **historical profile-compatibility source**, and DreamIsCollapsing's 2,600-point list is used only for the 110-point Vindicare card because it exceeds the nominal limit by 600 points. Zitrus's Amaguedon list is a four-unit, 455-point Agents roster and is validated as a complete list. Gnoblare's Deathwatch list supplies a 100-point Inquisitor Kroyle card, tested separately as a card-level Agents export. The same list includes Watch Captain Artemis (75 points) and Watch Master (105 points); both route to the Agents root but remain deliberately blocked on ALN/catalogue weapon differences. ANT-MAN's 500-point source list provides three further single-model cards, Navigator (60 points), Ministorum Priest (40 points) and generic Inquisitor (55 points), each tested through an individual complete Agents-root ROSZ. The other ANT-MAN roster entries are not included in these single-card exports. The captured source pages and authors are registered in `tests/fixtures/ALN-SOURCES.md`.

## Pinned catalogue

The dedicated root is `Imperium - Agents of the Imperium.cat`:

- Root catalogue ID: `b00-cd86-4b4c-97ba`
- Revision: `10602`
- Source repository: [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data)
- Pinned source commit: `3020ada1eab676da822502293880cc0828835bc8`
- Release: `bsdata-v1.6.2`
- Data licence: CC BY 4.0

The integration pack uses the dedicated Agents root and a deliberately reduced library subset. It contains only the shared catalogue entries and dependencies required by the verified cards; it is not the complete upstream Agents library.

## Verified mappings

All six fully resolved datasheets, plus the two blocked Deathwatch boundary cards, route to stable faction ID `agents-of-the-imperium` by their per-unit `Agents de l'Imperium` keyword, not by inheriting the surrounding army's faction root.

| ALN label | Catalogue entry | Verified card |
|---|---|---|
| Assassin Eversor | Eversor Assassin | Eversor |
| Pistolet Executioner | Executioner pistol | Eversor |
| Épée énergétique et neuro-gantelet | Power sword and neuro gauntlet | Eversor |
| Assassin Callidus | Callidus Assassin | Callidus |
| Neuro-lacérateur | Neural shredder | Callidus |
| Épée de phase et lames empoisonnées | Phase sword and poison blades | Callidus |
| Inquisitrice Draxus | Inquisitor Draxus | Draxus |
| Chantedeuil | Dirgesinger | Draxus |
| Tempête psychique | Psychic Tempest | Draxus |
| Gantelet énergétique | Power fist | Draxus |
| Assassin Vindicare | Vindicare Assassin | Vindicare |
| Assassin Culexus | Culexus Assassin | Culexus |
| Animus Speculum | Animus speculum | Culexus |
| Drain de vie | Life-draining touch | Culexus |
| Inquisiteur Kroyle | Inquisitor Kroyle | Kroyle |
| Mitraillette | Stubcarbine | Kroyle |
| Toxocycleur jindarien | Jindarii tox-cycler | Kroyle |
| Griffes et dents de Garralisk | Garralisk's claws and teeth | Kroyle |
| Lame de boucher | Butcher blade | Kroyle |
| Navigateur | Navigator | Navigator |
| Pistolet laser | Laspistol | Navigator |
| Canne à orbe de force | Force-orb cane | Navigator |
| Prêtre du Ministorum | Ministorum Priest | Ministorum Priest |
| Vindictor | Zealot's vindictor | Ministorum Priest |
| Inquisiteur | Inquisitor | Inquisitor |
| Arme combinée | Combi-weapon | Inquisitor |
| Onde de Choc Psychique | Psychic Shock Wave | Inquisitor |
| Arme de force | Force weapon | Inquisitor |
| Dons Psychiques | Psychic Gifts | Inquisitor |
| Capitaine du Guet Artemis | Watch Captain Artemis | Blocked: composite option / weapon profiles |
| Hellfire Extremis | Hellfire Extremis | Artemis, blocked |
| Arme énergétique de maître | Master-crafted power weapon | Artemis, blocked |
| Maître du Guet | Watch Master | Blocked: Vigil spear profiles |
| Lance de Veilleur | Vigil spear | Watch Master, blocked |
| Fusil Exitus | Exitus rifle | Vindicare |
| Pistolet Exitus | Exitus pistol | Vindicare |
| Couteau de combat de Vindicare | Vindicare combat knife | Vindicare |

The Eversor and Callidus tests compare their ALN model/weapon profiles with the pinned catalogue and preserve their 110- and 100-point card costs in separate multi-root partial ROSZ archives. The Draxus test verifies all three weapon mappings and the 75-point card cost. The Vindicare test verifies all three Exitus/knife weapon mappings and the 110-point card cost. The Zitrus Amaguedon integration adds the Culexus and resolves all four Assassin units at once, preserving their ALN costs (115 / 95 / 115 / 130) in a complete 455-point Agents ROSZ. Gnoblare's Deathwatch card-level test resolves Inquisitor Kroyle and all four linked weapons at 100 points under the Agents root. ANT-MAN's source fixture separately resolves Navigator, Ministorum Priest and generic Inquisitor at 60 / 40 / 55 points. The Priest's single Vindictor catalogue option retains its two ranged and melee profiles; the generic Inquisitor's four equipment selections are preserved in its matching loadout. Separate negative regressions confirm that Watch Captain Artemis and Watch Master are recognized under the same Agents root but are not exportable from this source: Artemis has a composite catalogue option and weapon-stat discrepancies, while the Vigil spear's two ALN profiles do not match the pinned catalogue.

### Explicitly blocked Deathwatch Agents cards

The Gnoblare source also lists Watch Captain Artemis and Watch Master with the Agents de l'Imperium faction keyword. Both route to the dedicated Agents root, but tests deliberately keep them unresolved:

| ALN card / weapon | ALN profile | Pinned catalogue profile | Result |
|---|---|---|---|
| Artemis: Hellfire Extremis | A = D6 | A = 3 | Blocked |
| Artemis: master-crafted power weapon | S = 5 | S = 6 | Blocked |
| Watch Master: Vigil spear, melee | D = D3 | D = 2 | Blocked |
| Watch Master: Vigil spear, ranged | S = 4 | S = 5 | Blocked |

Artemis also presents the two weapons through a combined catalogue selection, not two independent selectable options. The name aliases are therefore not sufficient to make either card ready. The Watch Master's single Vigil spear selection is explicitly linked to both ALN profiles through `equipmentProfileAliases`, ensuring both characteristic differences are evaluated. Neither card is included in any ROSZ.
## Export boundaries

The Eversor and Callidus source lists contain other unresolved Grey Knights cards. Their tests serialize only the resolver-approved selections and assert that the production all-or-nothing gate rejects the incomplete full rosters. These partial archives are diagnostic subsets, not the complete submitted armies.

The Morrdred Draxus case is narrower: it isolates Draxus from a 2024 2,005-point Agents list. It proves that this historical card's Unit profile and three weapon profiles map to the pinned catalogue, but it does not claim that the rest of that old Agents roster is resolved or suitable for V11 export. By contrast, the Zitrus Amaguedon source list contains exactly four Assassin card records and the full four-card resolution passes the all-or-nothing export gate. The generated ROSZ has one Agents force with four selections and the source costs preserved.

## Automated validation

The regressions are implemented in `tests/agents-of-the-imperium-catalogue.integration.test.js`. They cover per-unit faction routing, profile-accurate equipment selection, separate Agents-root serialization, preserved ALN points and the all-or-nothing gate for incomplete mixed lists.

- Focused catalogue pipeline: **49/49 tests passed**.
- Focused ALN converter suite: **61/61 tests passed**.
- Focused catalogue pipeline: **49/49 tests passed**, [run #51952465424](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51952465424).
- Focused catalogue pipeline: **49/49 tests passed**, [run #51954655068](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51954655068).
- Complete branch suite: **352/352 tests passed, 0 failures**, [run #51956856672](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51956856672), on test commit [`7473c88`](https://github.com/sanpoku/aln-yellowscribe-converter/commit/7473c881dab8c644851bb05a920335420eae150a).

No manual YellowScribe or Tabletop Simulator acceptance is claimed.

## Remaining scope

Nine datasheets now have source-backed, fully resolved coverage: Eversor, Callidus, Culexus, Vindicare, Inquisitor Draxus, Inquisitor Kroyle, Navigator, Ministorum Priest and the generic Inquisitor. Watch Captain Artemis and Watch Master are also tested but remain blocked on the weapon conflicts above. Other Inquisitors, Rogue Traders, Imperial Navy, Arbites, Sisters of Silence, and the remaining Agents units and wargear remain in progress.
