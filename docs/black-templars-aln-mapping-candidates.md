# Black Templars ALN mapping candidates

## Source roster

- Public list: [Dark Crusade](https://40k.armylistnetwork.com/liste-2111292-dark_crusade.html)
- ALN author: Thitho
- Displayed total: **1,995 points / 50 models / 11 ALN units**
- The parser produces **16 card records** because attached leaders and repeated selections are retained as separate records.
- The fixture and source-page attribution are recorded in `tests/fixtures/ALN-SOURCES.md`.

## Pinned catalogue inputs

- Chapter root: `tests/fixtures/black-templars-11e/Imperium - Black Templars.cat`
  - Parsed root name: `Imperium - Adeptus Astartes - Black Templars`
  - Catalogue ID: `36d3-36bc-68dd-40ac`
- Shared entries: `tests/fixtures/black-templars-11e/Imperium - Space Marines shared subset.cat`
- Game system: `tests/fixtures/black-templars-11e/Warhammer 40,000.gst`
- Community source: `wn-mitch/40kdc-data`, release `bsdata-v1.6.2`, commit `3020ada1eab676da822502293880cc0828835bc8`, CC BY 4.0.
- The Space Marines shared file is a reduced working subset, not the complete Space Marines catalogue. Its provenance and reuse boundary are documented in `tests/fixtures/black-templars-11e/ATTRIBUTION.md`.

## Chapter routing and alias coverage

The ALN roster's Black Templars keyword routes all 16 parsed card records to the Black Templars chapter root. The routing regression checks both direct chapter-keyword matches and the chapter-roster default for cards that carry only shared Adeptus Astartes keywords.

The scoped alias table covers the roster's French unit, model and equipment labels, including Sword Brethren, Emperor's Champion, Judiciar, Bladeguard Veterans, High Marshal Helbrecht, Scouts, Incursors, Reivers, Captain in Phobos Armour, Impulsor and Repulsor Executioner. Chapter-owned vehicle entries are preferred to same-named shared Space Marine entries.

## Resolver outcome

**Dark Crusade: 15 of 16 card records are ready.** The one deliberately blocked card is `[BT] Escouade de Frères d'Epée`, which resolves to `Sword Brethren Squad` but does not have a safely inferable per-model loadout. The other 15 records resolve their model and equipment selections. A separate Coldush source now supplies two nine-model Sword Brethren cards whose composite loadouts are uniquely recoverable and validated independently; this does not retroactively resolve the ambiguous five-model Dark Crusade card.

The parser sees five Sword Brothers as one aggregate model row and these roster-wide equipment quantities:

| ALN equipment label | Count |
|---|---:|
| Pistolet bolter Lourd | 2 |
| Lance-flammes léger | 2 |
| Pistolet à plasma | 1 |
| Arme énergétique de maître | 4 |
| Marteau Tonnerre | 1 |

The ALN card does provide six weapon-profile rows, and the parser extracts all six. The scoped profile alias for `Pistolet à plasma` explicitly validates both the `Standard` and `Surcharge` modes against the matching catalogue profiles. What the card does not provide is a model-specific `.figs` equipment block: the five Sword Brothers remain one aggregate model row with no named per-model loadouts. In the pinned catalogue, the Sword Brethren `Wargear 1` options contain multiple legal paired-weapon parents. Even after checking the weapon profiles, at least two different five-model partitions satisfy all five aggregate counts:

1. Two Heavy bolt pistol + Master-crafted power weapon; two Hand flamer + Master-crafted power weapon; one Plasma pistol + Thunder hammer.
2. One Heavy bolt pistol + Master-crafted power weapon; one Heavy bolt pistol + Thunder hammer; two Hand flamer + Master-crafted power weapon; one Master-crafted power weapon + Plasma pistol.

Because the ALN source does not identify which model carries which pair, choosing either partition would invent model-level information. The resolver therefore leaves the Sword Brethren card blocked with `ambiguous_equipment`; it must not select a bundle by arbitrary ordering. Additional per-model ALN detail or a corrected source list is needed to resolve it.

A few unattached enhancement labels are preserved as notes where the catalogue does not provide a matching enhancement selection. They do not block the corresponding unit equipment mappings.

## ROSZ export boundary

The complete 16-card Dark Crusade roster is **not exportable** while the Sword Brethren equipment totals admit multiple legal-looking per-model partitions. The converter keeps this single card blocked rather than inventing which Brother carries each weapon pair.

A diagnostic subset containing the **15 verified selections** serializes successfully into a ROSZ archive. The integration test reopens the ZIP, verifies the embedded `.ros` document and shared game-system metadata, checks the Black Templars root catalogue ID/revision, and compares exported top-level selections with the fifteen ready resolver reports. The full-list gate rejects all sixteen source cards as a complete export until the Sword Brethren allocation is resolved.

The temporary catalogue and source console diagnostics have also been removed; chapter-routing, source totals and the five explicit Sword Brethren ambiguities remain covered by assertions.

## Second source: Coldush Sword Brethren

The public [Coldush "Sword brethern" list](https://40k.armylistnetwork.com/liste-2114268-sword_brethern.html) contains two separate nine-model `[BT] Escouade de Frères d'Epée` cards. Unlike the five-model Dark Crusade card above, these cards provide aggregate equipment quantities that identify one unique partition of the pinned catalogue's `Wargear 1` composite choices.

| Card | Verified catalogue composite choices | Result |
|---|---|---|
| First nine-model card | 5 `Chainsword, Heavy bolt pistol`; 2 `Heavy bolt pistol, Thunder hammer`; 2 `Twin lightning claws` | Ready |
| Second nine-model card | 5 `Heavy bolt pistol, Master-crafted power weapon`; 2 `Heavy bolt pistol, Thunder hammer`; 2 `Twin lightning claws` | Ready |

The integration regression runs both records through the production parser and resolver, confirms the exact parent-option partition and then exports a focused ROSZ with **2 selections / 18 models**. In the embedded XML, each selected composite is represented by its linked child equipment entries and their catalogue paths, as required by the ROS format. The test verifies the exact serialized weapon totals and confirms that the archive contains no roster- or unit-level point-cost nodes. ALN's 1,995-point list total remains source metadata and is not included in the export.

This is a card-level validation of two Sword Brethren entries, not a full export of the surrounding eight-unit list. The other units on that page have not been claimed as ready by this test. The original Dark Crusade five-model card remains deliberately blocked because its aggregate counts still admit multiple valid-looking partitions.

## Third source: Eamonn four-model Sword Brethren

The public [Eamonn "FOR THE EMPERORLKVKHKTKKL" list](https://40k.armylistnetwork.com/liste-2109790-for_the_emperorlkvkhktkkl.html) contains one four-model Sword Brethren card with exactly four Heavy bolt pistols and four Master-crafted power weapons. Both equipment labels and their quantities match the same single catalogue composite option: `Heavy bolt pistol, Master-crafted power weapon`.

The production test confirms that the resolver selects that parent option four times, creates one four-model `Sword Brother` model selection, serializes both linked child weapons at quantity four, and writes no point-cost nodes to the ROSZ. This is another focused card-level export, not a full export of Eamonn's surrounding list.

## Fourth source: Oursdele five-model Sword Brethren

The public [Oursdele "LA DERNIERE CROISADE" list](https://40k.armylistnetwork.com/liste-2095067-la_derniere_croisade.html), modified on 20 November 2026, contains a five-model Sword Brethren card with the nickname `"ELITE"`. Its heading places the nickname after the model count, in the form `(5) : "ELITE"`. The ALN parser previously missed that trailing-count pattern and therefore interpreted the card as one model. The parser now recognises a numeric model count immediately before an optional colon-and-nickname suffix, strips the nickname from the normalized unit name for catalogue routing, and preserves the full source heading in `sourceName`.

The card's aggregate equipment is two Heavy Bolt Pistols, two Plasma Pistols, four Master-crafted Power Weapons, one Thunder Hammer and one pair of Lightning Claws. The resolver uniquely identifies the Twin Lightning Claws option but finds multiple catalogue composite parents for the Heavy Bolt Pistol, Plasma Pistol, Master-crafted Power Weapon and Thunder Hammer rows. The integration test confirms the correct five-model count and the retained source nickname, then verifies that the card remains blocked with `ambiguous_equipment`. This extra source therefore does **not** resolve the original Dark Crusade five-model ambiguity and is not exported as a ROSZ selection.

## Fifth source: Lordstseb ten-model Sword Brethren

The public [Lordstseb "Black kastor chanpiona 2026" list](https://40k.armylistnetwork.com/liste-2113176-black_kastor_chanpiona_2026.html), modified on 28 November 2026, contains a ten-model Sword Brethren card with ten Heavy Bolt Pistols, six Master-crafted Power Weapons, two Thunder Hammers and two pairs of Lightning Claws. This source gives enough aggregate information to identify the relevant composite Wargear 1 choices, but its totals do not close into one complete legal partition: six Heavy Bolt Pistol + Master-crafted Power Weapon pairs, two Heavy Bolt Pistol + Thunder Hammer pairs and two Twin Lightning Claws account for only eight Heavy Bolt Pistols, while ALN declares ten. The resolver also finds multiple same-named composite parents for the pistol, power weapon and hammer rows. Because the ALN card has no per-model `.figs` block for this squad, the missing distinction cannot be inferred safely. The new production test verifies that the ten-model composition and exact source totals are preserved, then confirms that the card remains blocked with `ambiguous_equipment` and is rejected by the all-or-nothing ROSZ gate.

This independent source does **not** resolve the original Dark Crusade five-model Sword Brethren card; it documents a second aggregate-loadout case that must also remain blocked.

## Validation boundary

- Chapter routing and the 16-card source total are covered by `tests/black-templars-faction-routing.test.js`.
- Unit, model and equipment resolution, including the Dark Crusade ambiguity, the two uniquely partitioned Coldush nine-model cards, Eamonn's four-model paired-weapon card, Oursdele's nickname-bearing five-model card and Lordstseb's ten-model aggregate-count mismatch, are covered by `tests/black-templars-catalogue.integration.test.js`.
- The generic composite-equipment matcher now ignores same-named options in unrelated imported groups, but only accepts a unique integer partition of the requested counts. Its regression is covered in `tests/converter.test.js`.
- Latest full branch workflow: **493 tests passed, 0 failed, 0 skipped** ([GitHub Actions #52628126070](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52628126070), code/test commit `6516728545463a10fa76040c1e8c6ab62dc72838`). The Freepolo Crusader regression now resolves the Black Templars chapter link to the shared `Crusader Squad` selection entry, verifies the five-Initiate / four-Neophyte / one-Sword-Brother composition, and confirms that the Initiate and Neophyte composite wargear is resolved without ambiguity or Wargear 1/2 constraint warnings. The Sword Brother's `Master-crafted power weapon` remains blocked because ALN records WS3+ while the pinned catalogue records WS2+; the card is therefore not exportable. The run also preserves the Deathwatch Spectrus seven-Infiltrator / three-sniper-Infiltrator source composition. The Arnagol and Lordstseb Sword Brethren aggregate mismatches remain blocked, while Coldush and Eamonn continue to validate their three source-backed composite-card exports.
- A full 16-card ROSZ export is not yet possible because the all-or-nothing conversion gate correctly rejects the remaining ambiguous Sword Brethren card.
- YellowScribe import and model generation in Tabletop Simulator have not been manually tested. The faction remains **In progress** until the source ambiguity is resolved and the five-unit manual acceptance batches are completed.


## Sixth source: Arnagol five-model Sword Brethren cards

La liste publique [Arnagol « Frère épée »](https://40k.armylistnetwork.com/liste-2120662-frere_epee.html) affiche **1 985 points / 56 figurines / 11 unités** au pied de page. Le parseur conserve 16 cartes : les entrées de personnages attachés et les sélections répétées restent séparées du compte agrégé des unités ALN. La liste contient deux cartes distinctes de cinq Sword Brethren avec les mêmes quantités : deux Pistolets bolter lourds, deux Lance-flammes légers, un Pistolet à plasma, trois Armes énergétiques de maître, un Marteau Tonnerre et une Paire de Griffes Eclair.

Les deux cartes sont bien associées à l'entrée catalogue `Sword Brethren Squad`, mais le résolveur trouve plusieurs choix composites parents pour cinq équipements : Pistolet bolter lourd, Lance-flammes léger, Pistolet à plasma, Arme énergétique de maître et Marteau Tonnerre. Les Griffes Lightning sont reconnues, mais cela ne suffit pas à démontrer l'affectation des quatre autres figurines. La régression vérifie les totaux d'origine, la présence des deux cartes, les cinq ambiguïtés et le refus explicite de l'archive ROSZ complète. Les cartes restent bloquées, sans nouvel alias ni attribution arbitraire.

Cette source ne modifie pas le résultat Dark Crusade de 15 cartes prêtes sur 16 et ne débloque aucune nouvelle carte Sword Brethren. Elle ajoute un cas indépendant où les totaux d'une carte de cinq figurines ne suffisent pas à déterminer sans ambiguïté les choix composites par modèle.


## Seventh source: Freepolo Crusader Squad named-model groups

La liste publique [Freepolo « Liste Cac »](https://40k.armylistnetwork.com/liste-2122132-liste_cac.html), modifiée le 21 décembre 2026, affiche **2 000 points / 66 figurines / 12 unités** dans son pied de page. Sa carte **Escouade Crusader (10)** contient un bloc `.figs` structuré par étiquettes `.libelle` : un Frère d'Épée équipé d'un Pistolet bolter lourd et d'une Arme énergétique de maître, puis un groupe `Novice (4)` équipé de quatre Pistolets bolter et de quatre Épées tronçonneuses de novice. La table de profils laisse un unique groupe d'Initiés pour le reliquat de cinq figurines.

La branche `.libelle` du parseur conservait auparavant le suffixe numérique dans le nom (`Novice (4)`) et comptait le groupe comme une seule figurine. Elle extrait désormais le nom `Novice` et le compte explicite `4`, sans ajouter de champ de comptage artificiel aux étiquettes sans suffixe numérique. La régression de `tests/black-templars-crusader-figs-counts.test.js` vérifie la composition **5 Initiés + 4 Novices + 1 Frère d'Épée**, les équipements individuels des deux groupes nommés et les totaux d'escouade. Le même comportement corrige la carte Deathwatch Spectrus de la liste Elshaddais : les deux groupes Infiltrators sont désormais correctement comptés **7 + 3**, au lieu d'être traités comme deux types de figurine uniques.

Cette carte est désormais couverte par le résolveur catalogue, et non plus uniquement par le test de parseur. Le lien du catalogue Black Templars pointe vers l'entrée partagée `Crusader Squad` (`8bbe-e7fc-44b7-ed94`) du catalogue Space Marines ; le fixture réduit a été complété avec cette entrée et ses dépendances directement depuis le commit amont épinglé `3020ada1eab676da822502293880cc0828835bc8`. Les alias ciblés relient les cinq Initiés, les quatre Néophytes et le Frère d'Épée aux trois types de modèles du catalogue. Les lignes d'équipement des Initiés et des Néophytes sont résolues en choix composites uniques. Le Frère d'Épée reste bloqué : le profil ALN de son Arme énergétique de maître indique WS3+, contre WS2+ dans le profil catalogue `Master-crafted power weapon`. Le résolveur conserve donc la carte comme non exportable au lieu de neutraliser cette différence.
