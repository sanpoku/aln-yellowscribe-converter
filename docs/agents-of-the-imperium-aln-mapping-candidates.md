# Agents of the Imperium ALN mapping candidates

## Public ALN source cards

Thirteen public ALN snapshots now provide verified Agents of the Imperium card evidence:

| Source list | ALN context | Card under test | Source status |
|---|---|---|---|
| [Pandeus Grey Knights V11](https://40k.armylistnetwork.com/liste-2021797-gk_v11.html) | 1,975 pts / 46 models / 14 parsed card records | Eversor Assassin, 110 pts | Page date shown as 11 June; year not displayed |
| [Kevtor Meta GK](https://40k.armylistnetwork.com/liste-1944189-meta_gk.html) | 1,985 pts / 40 models / 10 footer units; parser retains 11 card records including an attached character | Callidus Assassin, 100 pts | Page date shown as 21 June; year not displayed |
| [Morrdred Test Imperial Agents V10 Codex](https://40k.armylistnetwork.com/liste-1662489-test_imperial_agents_v10_codex.html) | 2,005 pts (5 over) / 77 models / 20 footer units | Inquisitrice Draxus, 75 pts | Modified 2 September 2024 |
| [DreamIsCollapsing Sororitas AoP 2026](https://40k.armylistnetwork.com/liste-1969635-aop_2026.html) | 22 parsed card records / mixed Sororitas and Agents roster | Vindicare card-level export plus 22-card faction-routing regression | Modified 14 February; year not displayed |
| [Zitrus Amaguedon](https://40k.armylistnetwork.com/liste-2062246-amaguedon.html) | 455 pts / 4 models / 4 footer units; 545 pts remaining | Callidus 115 / Culexus 95 / Eversor 115 / Vindicare 130 pts | Modified 12 August; year not displayed |
| [Gnoblare Deathwatch](https://40k.armylistnetwork.com/liste-2102830-deathwatch.html) | 995 pts / 25 models / 8 footer units | Kroyle 100 pts (ready); Watch Captain Artemis 75 pts and Watch Master 105 pts (blocked on weapon profiles); two five-model Deathwatch Kill Teams at 115 pts each corroborate the Watch Sergeant and Bolter profile conflicts | Modified 3 November; year not displayed |
| [ANT-MAN Agents 500 pts](https://40k.armylistnetwork.com/liste-2105877-agent_de_l_039_imperium_500pts.html) | 500 pts / 43 models / 5 footer units; parser retains 8 card rows | Navigator 60 / Ministorum Priest 40 / Inquisitor 55 / Rogue Trader Entourage 75 pts ready; four other cards inspected but blocked | Modified 8 November; year not displayed |
| [Davout Agents 1000 pts](https://40k.armylistnetwork.com/liste-2085565-agents_1000_pts.html) | 1,000-point titled list; nine visible card rows | Coteaz (75) and Inquisitorial Chimera (60) ready; Imperial Rhino (65), Imperial Navy Breachers (90), Sisters of Battle Squad (100) and Grey Knights Terminator Squad (180) blocked by their documented catalogue boundaries | Captured 26 December 2026 |
| [Lucifer Abites](https://40k.armylistnetwork.com/liste-2060628-abites.html) | Agents roster; isolated Greyfax and Exaction cards | Inquisitrice Greyfax (65 pts) ready; Escouade d'Exaction (80 pts) blocked because its 12-model source exceeds the catalogue's 11-model cap | Captured 26 December 2026 |
| [Morzath Radicaux](https://40k.armylistnetwork.com/liste-2095651-radicaux.html) | 1,000-point Agents roster; isolated nine-model Sanctifiers card | Sanctificateurs / Sanctifiers (100 pts): exact model composition recovered; the two Missionary variants are split only when ALN's plasma gun, Ministorum flamer, two melee weapons and Holy fire profile all match the pinned catalogue's distinct bundles; full ROSZ export regression-tested | Captured 26 December 2026 |
| [Sius Silence](https://40k.armylistnetwork.com/liste-2079859-silence.html) | 260 pts / 2 models / 2 units; mixed Deathwatch and Agents roster | Corvus Blackstar (180 pts): recognized under Agents; blocked on two weapon-profile conflicts and the mutually exclusive launcher group | Captured 26 December 2026 |
| [Lolo Teste poins](https://40k.armylistnetwork.com/liste-2113537-teste_poins.html) | Public mixed Agents list; captured card-level source | Kill Team de la Deathwatch (10 models / 220 pts): exact 9 Veteran + 1 Watch Sergeant source breakdown; blocked on Sergeant profile and aggregate equipment ambiguity | Captured 26 December 2026 |
| [Hardal Deathwatch](https://40k.armylistnetwork.com/liste-1955352-deathwatch.html) | 2,000-point Agents roster with two Aquila cards, Rogue Trader Entourage and Inquisitor | Rogue Trader Entourage (95 pts, Fleetmaster) and Inquisitor (70 pts, Clandestine Operation) both export as complete Agents ROSZ cards; two Aquila Kill Teams (200 pts each) remain blocked on profile and cost-version differences | Captured 27 December 2026 |

Pandeus and Kevtor's first two cards are integrated into mixed Grey Knights rosters. Morrdred's 2024 list is retained only as a **historical profile-compatibility source**. DreamIsCollapsing's 22-card mixed roster now has a point-free routing regression: three Agents cards are routed to the dedicated Agents root and nineteen Sororitas cards to the Adepta Sororitas root. This verifies faction ownership only, not a full-roster export; the Vindicare remains the individually verified Agents card in that source. Zitrus's Amaguedon source list contains four Agents units (455 ALN points) and is validated as a complete list; the point total remains source metadata, not ROSZ content. Gnoblare's Deathwatch source now has a full-roster parser and routing regression covering all eight cards / 25 models, including its three separate five-, ten- and five-model Deathwatch Kill Teams; all eight cards route to the Agents root, but the complete roster remains blocked by its known profile conflicts. Inquisitor Kroyle is also tested separately as a card-level Agents export. The same list includes Watch Captain Artemis (75 points) and Watch Master (105 points); both route to the Agents root but remain deliberately blocked on ALN/catalogue weapon differences. ANT-MAN's 500-point source list provides four individually tested cards that export through the dedicated Agents root: Navigator (60 points), Ministorum Priest (40 points), generic Inquisitor (55 points) and Rogue Trader Entourage (75 points). The Rogue Trader test checks all four model loadouts and the resulting point-free ROSZ. The other four ANT-MAN cards are inspected but remain blocked by measured catalogue composition limits or ambiguous equipment allocations, so they are not exported. The captured source pages and authors are registered in `tests/fixtures/ALN-SOURCES.md`.

## Pinned catalogue

The dedicated root is `Imperium - Agents of the Imperium.cat`:

- Root catalogue ID: `b00-cd86-4b4c-97ba`
- Revision: `10602`
- Source repository: [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data)
- Pinned source commit: `3020ada1eab676da822502293880cc0828835bc8`
- Release: `bsdata-v1.6.2`
- Data licence: CC BY 4.0

The integration pack uses the dedicated Agents root and its complete matching library catalogue, both pinned to upstream revision `3020ada1eab676da822502293880cc0828835bc8`. The separate Grey Knights test pack continues to use its existing reduced Agents library subset.

## Verified mappings

The fourteen fully resolved datasheets and most blocked boundary cards route to stable faction ID `agents-of-the-imperium` by their per-unit `Agents de l'Imperium` keyword, not by inheriting the surrounding army's faction root. The Davout Grey Knights Terminator card is identified by its catalogue signature and remains blocked by the same ALN S4/AP0 versus catalogue S5/AP-1 Storm bolter profile conflict, the banner's composite-only selection, and a 10-point catalogue cost difference. The Sius Corvus Blackstar is an additional keyword-routed boundary case, blocked on weapon profiles and the catalogue's composite launcher group. Hardal's repeated Aquila Kill Teams now demonstrate a guarded legacy `.figs` recovery: the parser recovers the seven generic Deathwatch Veterans, one Kill Team Sergeant and two Gravis Veterans. Four source-specific composition aliases split the seven generic Veterans from their distinctive weapon counts into two Marksman Carbine Veterans, two Stalker Bolt Rifle Veterans, two Heavy Thunder Hammer Veterans and one Xenophase Blade Veteran. All five standard/sergeant catalogue models are identified, but ALN records Toughness 4 while each pinned catalogue model has Toughness 5. The Gravis model is correctly identified at Toughness 6, but its selectable three-piece composite is rejected because the ALN and catalogue weapon profiles disagree: Bolt pistol S4/AP 0 versus S5/AP -1; Frag cannon A D3 versus A 2; close-combat weapon S4 versus S5. The same source also validates two additional enhanced cards: the parser now recovers four individually named Rogue Trader Entourage models from a plain-text `.figs` paragraph with an aggregate `Autres figurines` profile, and extracts its Fleetmaster enhancement from that block; the 95-point Entourage and 70-point Inquisitor with Clandestine Operation both serialize as complete ROSZ selections.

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
| Inquisitrice Greyfax | Inquisitor Greyfax | Greyfax |
| Pieu Condemnor | Condemnor stake | Greyfax |
| Epée énergétique de maître | Master-crafted power sword | Greyfax |
| Castigation | Castigation | Greyfax |
| Chimera Inquisitorial | Inquisitorial Chimera | Chimera |
| Bolter lourd | Heavy bolter | Chimera |
| Bordée de fusils laser | Lasgun array | Chimera |
| Lance-flammes lourd Chimera | Heavy flamer | Chimera |
| Missile traqueur | Hunter-killer missile | Chimera |
| Mitrailleuse | Heavy stubber | Chimera |
| Chenilles blindées | Armoured tracks | Chimera |
| Sanctificateurs | Sanctifiers | Sanctifiers |
| Assassin du Culte de la Mort | Death Cult Assassin | Sanctifiers |
| Miraculiste | Miraculist | Sanctifiers |
| Missionnaire - Fusil à plasma | Missionary (plasma bundle) | Sanctifiers |
| Missionnaire - Lance-flammes | Missionary (flamer bundle) | Sanctifiers |
| Salvationniste | Salvationist | Sanctifiers |
| Lance-flammes léger du Ministorum | Ministorum hand flamer | Sanctifiers |
| Lance-flammes du Ministorum | Ministorum flamer | Sanctifiers |
| Fusil à plasma | Plasma gun | Sanctifiers |
| Arme de mêlée de Sanctificateur | Sanctifier melee weapon | Sanctifiers |
| Feu Sacré | Holy fire | Sanctifiers |
| Mains brûlantes | Burning hands | Sanctifiers |
| Lames du Culte de la Mort | Death Cult blades | Sanctifiers |
| Médikit de Salvationniste | Salvationist Medikit | Sanctifiers |
| Rhino Impérial | Imperial Rhino | Rhino |
| Corvus Blackstar | Corvus Blackstar | Sius, blocked: twin assault cannon and Blackstar rocket launcher profiles conflict with the pinned catalogue |
| Kill Team de la Deathwatch | Deathwatch Kill Team | Lolo, blocked: ten-model entry matches 220 pts but Sergeant profile and Veteran equipment allocation do not resolve |
| Kill Team Aquila | Aquila Kill Team | Hardal ×2, blocked: ALN 200 pts vs catalogue 210 pts at 10 models; mixed model composition recovered but model/equipment selections remain incomplete |\n| Sergent du Guet | Watch Sergeant | Lolo, blocked: ALN Toughness 4 differs from the catalogue model profile |
| Vétéran de la Deathwatch | No unique model entry | Hardal, seven models: catalogue offers several equipment-specific Veteran variants, so no single alias is safe |
| Sergent de Kill Team | Kill Team Sergeant | Hardal, blocked: ALN Toughness 4 vs catalogue Toughness 5 |
| Vétéran Gravis | Gravis Veteran | Hardal, two models recognized; ALN Bolt pistol / Frag cannon / close-combat bundle remains unmatched |\n| Escouade de Soeurs de Bataille | Sisters of Battle Squad | Davout, blocked: unmatched Close combat weapon on Sister Superior and unit-level equipment |\n| Sœur Supérieure | Sister Superior | Davout Sisters of Battle Squad, blocked |\n| Escouade de Terminators des Grey Knights | Grey Knights Terminator Squad | Davout, blocked: catalogue-signature match; unmatched Storm bolter and Ancient's banner |
| Bolter Storm | Storm bolter | Rhino; blocked by composite selection |
| Canon d'assaut jumelé | Twin assault cannon | Corvus, blocked: ALN AP 0 vs catalogue AP -2 |\n| Lance-roquettes Blackstar | Blackstar rocket launcher | Corvus, blocked: ALN A D6+1 vs catalogue A 4 |\n| Lance-Missiles Stormstrike | Stormstrike missile launcher | Corvus, profile matches but its 2x catalogue bundle conflicts with the simultaneous Blackstar launcher |\n| Coque blindée | Armoured hull | Corvus |
| Bolter | Boltgun | Lolo Deathwatch Kill Team, source count 6 |\n| Canon Frag | Frag cannon | Lolo Deathwatch Kill Team, blocked: no exact model equipment option selected |\n| Fusil à pompe Deathwatch | Deathwatch shotgun | Lolo Deathwatch Kill Team, blocked: no exact model equipment option selected |\n| Arme énergétique | Power weapon | Lolo Deathwatch Kill Team, ambiguous across two composite catalogue parents |\n| Arme combinée | Combi-weapon | Lolo Watch Sergeant, model-specific allocation blocked by source/catalogue statline mismatch |\n| Lame de Xenophase | Xenophase blade | Lolo Watch Sergeant, model-specific allocation blocked by source/catalogue statline mismatch |\n| Bolter lourd Infernus | Infernus heavy bolter | Lolo Deathwatch Kill Team |\n| Couteaux et poings | Knives and Fists | Lolo Deathwatch Kill Team, ambiguous across four composite catalogue parents |\n| Marteau Thunder Deathwatch | Heavy thunder hammer | Lolo Deathwatch Kill Team |
| Pistolet bolter | Bolt pistol | Hardal Aquila Gravis loadout, blocked in composite selection |
| Canon Frag | Frag cannon | Hardal Aquila Gravis loadout, blocked in composite selection |
| Arme de corps à corps | Knives and Fists | Hardal Aquila Gravis loadout, blocked in composite selection |
| Carabine Bolter d'élite Deathwatch | Deathwatch Marksman Bolt Carbine | Hardal Aquila, aggregate Veteran equipment not uniquely allocated |
| Fusil Bolter Stalker | Stalker bolt rifle | Hardal Aquila, aggregate Veteran equipment not uniquely allocated |
| Pistolet bolter spécialisé | Special-issue bolt pistol | Hardal Aquila, aggregate Veteran equipment not uniquely allocated |
| Marteau Thunder Lourd | Heavy thunder hammer | Hardal Aquila, aggregate Veteran equipment not uniquely allocated
| Adepte Réjuvénat | Rejuvenat Adept | Hardal Rogue Trader Entourage |
| Lectro-Maestro | Lectro-Maester | Hardal Rogue Trader Entourage |
| Libre-Marchand | Rogue Trader | Hardal Rogue Trader Entourage |
| Arme de mêlée inquisitoriale | Inquisitorial melee weapon | Hardal Inquisitor |
| Protections bénites | Blessed Wardings | Hardal Inquisitor |
| [Classis Imperialis] Maître de Flotte | Fleetmaster | Hardal Rogue Trader Entourage, 95 pts |
| [Classis Imperialis] Opération Clandestine | Clandestine Operation | Hardal Inquisitor, 70 pts |
| Entourage de Libre Marchand | Rogue Trader Entourage | Rogue Trader Entourage |
| Libre-Marchand | Rogue Trader | Rogue Trader Entourage |
| Adepte Réjuvénat | Rejuvenat Adept | Rogue Trader Entourage |
| Assassin du Culte de la Mort | Death Cult Assassin | Rogue Trader Entourage |
| Lectro-Maestro | Lectro-Maester | Rogue Trader Entourage |
| Sérum de soin | Healing serum | Rogue Trader Entourage |
| Masque à aiguilles | Dartmask | Rogue Trader Entourage |
| Lame énergétique du Culte de la Mort | Death Cult power blade | Rogue Trader Entourage |
| Pistolet voltaïque | Voltaic pistol | Rogue Trader Entourage |
| Pistolet familial | Household pistol | Rogue Trader Entourage |
| Canne-rapière monomoléculaire | Monomolecular cane-rapier | Rogue Trader Entourage |
| Arme de corps à corps | Close combat weapon | Rogue Trader Entourage |
| Capitaine du Guet Artemis | Watch Captain Artemis | Blocked: composite option / weapon profiles |
| Hellfire Extremis | Hellfire Extremis | Artemis, blocked |
| Arme énergétique de maître | Master-crafted power weapon | Artemis, blocked |
| Maître du Guet | Watch Master | Blocked: Vigil spear profiles |
| Lance de Veilleur | Vigil spear | Watch Master, blocked |
| Fusil Exitus | Exitus rifle | Vindicare |
| Pistolet Exitus | Exitus pistol | Vindicare |
| Couteau de combat de Vindicare | Vindicare combat knife | Vindicare |

The Eversor and Callidus tests compare their ALN model/weapon profiles with the pinned catalogue; their 110- and 100-point ALN values remain source metadata and are not included in separate multi-root partial ROSZ archives. The Draxus test verifies all three weapon mappings and the 75-point card cost. The Vindicare test verifies all three Exitus/knife weapon mappings and the 110-point card cost. The Zitrus Amaguedon integration adds the Culexus and resolves all four Assassin units at once; their ALN source values (115 / 95 / 115 / 130) are not serialized into the complete four-selection Agents ROSZ. Gnoblare's Deathwatch card-level test resolves Inquisitor Kroyle and all four linked weapons at 100 points under the Agents root. ANT-MAN's source fixture separately exports Navigator, Ministorum Priest, generic Inquisitor and Rogue Trader Entourage at 60 / 40 / 55 / 75 points. The Priest's single Vindictor catalogue option retains its two ranged and melee profiles; the generic Inquisitor's four equipment selections and the Rogue Trader's four individually equipped models are preserved in their respective loadouts. Separate negative regressions confirm that Watch Captain Artemis and Watch Master are recognized under the same Agents root but are not exportable from this source: Artemis has a composite catalogue option and weapon-stat discrepancies, while the Vigil spear's two ALN profiles do not match the pinned catalogue.

### Explicitly blocked Deathwatch Agents cards

The Gnoblare source also lists Watch Captain Artemis and Watch Master with the Agents de l'Imperium faction keyword. Both route to the dedicated Agents root, but tests deliberately keep them unresolved:

| ALN card / weapon | ALN profile | Pinned catalogue profile | Result |
|---|---|---|---|
| Artemis: Hellfire Extremis | A = D6 | A = 3 | Blocked |
| Artemis: master-crafted power weapon | S = 5 | S = 6 | Blocked |
| Watch Master: Vigil spear, melee | D = D3 | D = 2 | Blocked |
| Watch Master: Vigil spear, ranged | S = 4 | S = 5 | Blocked |

Artemis also presents the two weapons through a combined catalogue selection, not two independent selectable options. The name aliases are therefore not sufficient to make either card ready. The Watch Master's single Vigil spear selection is explicitly linked to both ALN profiles through `equipmentProfileAliases`, ensuring both characteristic differences are evaluated. Neither card is included in any ROSZ.
### Other explicitly blocked Agents cards

The pinned Agents library allows these cards to be routed to their correct top-level entries and exposes the specific blockers rather than stopping at missing catalogue data:

| ALN card | Resolution evidence | Export status |
|---|---|---|
| Escouade Vigilant (85 pts) | Cyber-mastiff, Proctor-Vigilant and Vigilant models resolve with their named equipment. The source lists ten ordinary Vigilants and twelve total models, exceeding the pinned catalogue limits of nine Vigilants and eleven models. | Blocked by catalogue selection/composition constraints |
| Agents Inquisitoriaux (50 pts) | One Gun Servitor and five Inquisitorial Agents resolve. The ALN card reports four Agent Firearms, three Agent melee weapons, one Eviscerator, one Mystic stave and one Plasma pistol; the pinned catalogue represents these through four composite Wargear 2 parents. The shared firearm/melee child options remain ambiguous, and the candidate bundles do not provide a verified one-to-one loadout for all five models. | Blocked by ambiguous composite equipment |
| Cosmomarins en armes (50 pts) | Canid, Voidmaster and four Voidsmen resolve. The Voidmaster's named shotgun/pistol bundle also includes a Close combat weapon; the unit-level totals overlap this named composite. More importantly, ALN reports four Lasguns plus one rotor cannon for only four Voidsmen, while the catalogue's Wargear 3 choices are mutually exclusive bundles. The resolver blocks the over-limit selection rather than dropping or duplicating a weapon. | Blocked by ambiguous equipment and four-model catalogue constraint |
| Escouade Subductor (85 pts) | The named Proctor is separated from the merged ALN model row, yielding ten Subductors, one Proctor-Subductor and one Cyber-mastiff. The source exceeds the pinned limits of nine Subductors and eleven total models. | Blocked by catalogue selection/composition constraints |
| Sapeurs de la Marine Impériale (90 pts) | The card routes to Imperial Navy Breachers. ALN provides one named Navis Sergeant-at-Arms plus nine generic Sapeurs. The pinned catalogue has three distinct Navis Armsman entries with identical names but separate fixed model limits (1 / 1 / 7); the resolver cannot uniquely assign the nine-model aggregate row to those duplicate entries. The unit-level weapon totals are not reassigned to the named Sergeant to force an export. | Blocked by ambiguous model composition; no ROSZ export |
| Escouade d'Exaction (80 pts) | ALN resolves one Proctor-Exactant and eleven generic Exaction Vigilants, for twelve source models. The pinned catalogue's Models group is capped at eleven (one Proctor, nine Exaction Vigilants and one Cyber-mastiff); the aggregate ALN row cannot be reshaped into that composition without inventing a model allocation. | Blocked by the eleven-model catalogue cap |
| Rhino Impérial (65 pts) | The Hunter-killer missile and Armoured tracks resolve. The ALN Storm bolter profile is A2 / BS3+ / S4 / AP0 / D1, while the pinned catalogue Storm Bolter is A2 / BS3+ / S5 / AP-1 / D1. The source weapon is therefore rejected even though it appears inside the catalogue's composite Wargear choice; no name alias can override the profile conflict. | Blocked by incompatible Storm bolter profile; no ROSZ export |
| Corvus Blackstar (180 pts) | The Sius card routes by its Agents de l'Imperium keyword and resolves to the 180-point Corvus Blackstar entry. ALN's Twin assault cannon has AP 0 while the pinned catalogue has AP -2; ALN's Blackstar rocket launcher has A D6+1 while the catalogue profile has A 4. The Stormstrike missile profile matches, but the catalogue's Wargear 3 requires a two-launcher composite and permits either Blackstar rockets or Stormstrike launchers, not both. | Blocked by two profile conflicts and the mutually exclusive composite launcher group; no ROSZ export |
| Kill Team de la Deathwatch (220 pts) | The ten-model Lolo source breaks into nine generic Deathwatch Kill Team models and one named Watch Sergeant, matching the catalogue's 10-model / 220-point entry. The ALN Sergeant profile is Toughness 4 while the pinned Watch Sergeant profile is Toughness 5. Gnoblare's same-catalogue list independently contains two five-model / 115-point Kill Teams with the same T4 Sergeant and Bolter profile, confirming that this is not isolated to one source list. Three aggregate weapon profiles also contradict the pinned catalogue: Bolter (ALN A2 / S4 / AP0; catalogue Boltgun A1 / S5 / AP-1), Frag cannon (ALN A D3 / BS4+ / AP-1; catalogue A2 / BS3+ / AP-2), and Deathwatch shotgun (ALN BS4+ / AP0; catalogue BS3+ / AP-1). Power weapon and Knives and Fists match several composite catalogue parents, so the aggregate loadout cannot be allocated safely while those profile conflicts remain. | Blocked by Sergeant profile conflict, three weapon-profile conflicts and ambiguous composite allocation; no ROSZ export |
| Escouade de Soeurs de Bataille (100 pts) | The ten-model card matches `Sisters of Battle Squad` (catalogue cost modifier: 110 pts). The source lists a Close combat weapon on Sister Superior and an additional unit-level Close combat weapon, neither of which matches a selectable catalogue equipment option for this card. | Blocked by two unmatched Close combat weapon records; no ROSZ export |
| Escouade de Terminators des Grey Knights (180 pts) | The five-model card matches `Grey Knights Terminator Squad` through catalogue-signature routing (catalogue cost modifier: 190 pts). ALN Storm bolter is S4 / AP0, versus the pinned catalogue's S5 / AP-1; the Ancient's banner is only selectable inside the composite `Ancient's banner, Storm bolter` option. The catalogue's 190-point tenable model-count modifier also differs from the ALN card's 180 points. | Blocked by Storm bolter profile, composite banner and 10-point cost differences; no ROSZ export |

These cards remain deliberately excluded from ROSZ exports. Matching an entry name is not sufficient when the pinned catalogue's model counts or equipment groups cannot represent the source card exactly.

## Export boundaries

The Eversor and Callidus source lists contain other unresolved Grey Knights cards. Their tests serialize only the resolver-approved selections and assert that the production all-or-nothing gate rejects the incomplete full rosters. These partial archives are diagnostic subsets, not the complete submitted armies.

The Morrdred Draxus case is narrower: it isolates Draxus from a 2024 2,005-point Agents list. It proves that this historical card's Unit profile and three weapon profiles map to the pinned catalogue, but it does not claim that the rest of that old Agents roster is resolved or suitable for V11 export. By contrast, the Zitrus Amaguedon source list contains exactly four Assassin card records and the full four-card resolution passes the all-or-nothing export gate. The generated ROSZ has one Agents force with four selections and no point-cost nodes; source costs remain separate ALN metadata.

## Automated validation

The regressions are implemented in `tests/agents-of-the-imperium-catalogue.integration.test.js`. They cover per-unit faction routing, profile-accurate equipment selection, separate Agents-root serialization, optional ALN point metadata and point-free ROSZ serialization, the complete eight-card / 25-model Gnoblare source-routing check, and the all-or-nothing gate for incomplete mixed lists. The Sius Corvus Blackstar case also exercises a classless legacy ALN page: normalization is enabled only when every structurally valid card on that page is single-model, leaving mixed-model legacy rosters on the conservative parser path.

- Focused catalogue pipeline: **49/49 tests passed**, [latest run #52000714139](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52000714139).
- Focused ALN converter suite: **61/61 tests passed**.
- Focused catalogue pipeline: **49/49 tests passed**, [run #51952465424](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51952465424).
- Focused catalogue pipeline: **49/49 tests passed**, [run #51954655068](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51954655068).
- Complete branch suite: **370/370 tests passed, 0 failures**, [run #52110781521](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52110781521), on test commit [`c6c8426`](https://github.com/sanpoku/aln-yellowscribe-converter/commit/c6c842616c2a38cdf0674692da9667e120d1bba3).
- Morzath Sanctifiers: the integration test verifies the exact nine-model composition, both distinct Missionary loadouts, nested parent-group counts, and a complete point-free ROSZ export.
- Lolo Deathwatch Kill Team: the integration test verifies the 10-model / 220-point catalogue match, the 9 Veteran + 1 Watch Sergeant source split, the Sergeant Toughness conflict and unresolved/ambiguous composite equipment; no ROSZ is emitted.
- Gnoblare full Deathwatch list: the source regression preserves eight card records / 25 models and confirms that every card routes to the Agents catalogue. The three Kill Teams remain blocked on the Watch Sergeant profile conflict; Artemis and Watch Master remain blocked on their documented weapon-profile differences, so the complete roster cannot export.
- Gnoblare five-model Deathwatch Kill Team: an independent five-model card confirms the same T4 ALN Watch Sergeant vs T5 catalogue profile conflict; export remains blocked.
- Repeated named-model composite regression: a compatible two-model synthetic loadout verifies that composite parent selections are allocated across every copy and that per-model catalogue constraints are counted once. This covers the general resolver fix; Hardal's Gravis bundle remains blocked separately by real profile conflicts.
- Hardal Aquila Kill Team: two separate 10-model / 200-point cards are retained. Four explicit composition aliases split the seven generic Veterans into 2 Marksman Carbine, 2 Stalker Bolt Rifle, 2 Heavy Thunder Hammer and 1 Xenophase Blade catalogue variants. Those four variants and the Kill Team Sergeant all have T5 in the pinned catalogue, versus ALN T4. The Gravis profile matches at T6, but its selectable three-piece composite is blocked by Bolt pistol (S4/AP 0 vs S5/AP -1), Frag cannon (A D3 vs A 2) and close-combat weapon (S4 vs S5) profile conflicts. The catalogue costs ten models at 210 points versus the ALN card's 200 points. No ROSZ is emitted.
- Hardal Rogue Trader Entourage and Inquisitor: both enhanced cards export in one isolated Agents-root ROSZ. The Entourage preserves four model-specific loadouts and the Fleetmaster enhancement; the Inquisitor preserves Bolt pistol, Inquisitorial melee weapon, Blessed Wardings and the Clandestine Operation enhancement. The ALN source card values (95 and 70 points) are not written into the ROSZ. The Rogue Trader `.figs` parser accepts the exact four source model labels only when their counts total the four-model card, ignores the explicit `Autres figurines` aggregate profile, and retains the enhancement metadata following the final model.

No manual YellowScribe or Tabletop Simulator acceptance is claimed.

## Remaining scope

Fourteen datasheets now have source-backed, fully resolved coverage: Eversor, Callidus, Culexus, Vindicare, Inquisitor Draxus, Inquisitor Kroyle, Inquisitor Greyfax, Inquisitor Coteaz, Navigator, Ministorum Priest, the generic Inquisitor, Rogue Trader Entourage, Inquisitorial Chimera and Sanctifiers. Watch Captain Artemis and Watch Master remain blocked on the weapon conflicts above. Four other ANT-MAN cards (Vigilant, Inquisitorial Agents, Voidsmen-at-Arms and Subductor) are mapped to their catalogue entries but not exportable due to the source/catalogue constraints documented above. The Imperial Navy Breachers remain blocked by duplicate Navis Armsman model entries; the Exaction Squad exceeds the pinned eleven-model limit; the Imperial Rhino remains blocked because its ALN Storm bolter profile is weaker than the pinned catalogue profile. Inquisitor Greyfax is validated as a complete 65-point card; Inquisitor Coteaz exports at his 75-point base cost with all four composite Wargear 1 selections; and the 60-point Inquisitorial Chimera exports with all six equipment selections preserved. Coteaz's catalogue also carries a conditional 95-point modifier for specified roster contexts, which does not apply to the isolated ALN card test. The Sanctifiers parser uses a guarded, source-specific split for the two Missionary loadouts, and the resolver now counts nested model-selection groups toward their ancestor composition constraints. Further Inquisitors, Arbites, Sisters of Silence and remaining Agents units and wargear remain in progress.
