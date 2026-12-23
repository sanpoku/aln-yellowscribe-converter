# Audit structurel ciblé du catalogue Death Guard

## Source et méthode

Cet audit porte sur les fichiers XML du commit source 40kdc-data `3020ada1eab676da822502293880cc0828835bc8`, correspondant à la version épinglée `bsdata-v1.6.2` utilisée par ArmyBridge.

| Fichier | ID catalogue | Révision | Git blob |
|---|---|---:|---|
| `Chaos - Death Guard.cat` | `5108-f98-63c2-53cb` | 10602 | `4e82bbc361a9a7e89a1ca837e1009ba0b5827872` |
| `Chaos - Death Guard Library.cat` | `fb4a-fea9-2e89-6fb0` | 10602 | `ba1e0c6720b61ca7f6ed4da3a5c66328c0b71fba` |

Les liens `entryLink` du catalogue racine ont été confrontés aux entrées XML présentes dans les catalogues dépendants. Les compositions de modèles ont été comptées à partir des entrées `model` et de leurs groupes de sélection imbriqués. Les compteurs de ce document décrivent la structure XML : ils ne signifient pas que les libellés français ALN ont déjà été associés ni que les choix d'équipement sont tous couverts.

## Résultat de résolution des liens racine

Le catalogue Death Guard contient **61 liens racine**. Les 61 identifiants cibles ont été retrouvés dans les fichiers du pack source consultés.

| Périmètre des cibles | Nombre | Catalogue source |
|---|---:|---|
| Entrées Death Guard et Nurgle | 36 | `Chaos - Death Guard Library.cat` |
| Entrées Chaos Knights | 20 | `Chaos - Chaos Knights Library.cat` |
| Entrées Titans du Chaos | 4 | `Library - Titans.cat` |
| Entrée de détachement | 1 | `Chaos - Death Guard Library.cat` |
| **Total** | **61** | |

Les 24 entrées Chaos Knights/Titans sont des dépendances transversales visibles depuis la racine Death Guard, mais elles ne sont pas incluses dans le périmètre des 36 entrées Death Guard/Nurgle de ce tableau. L'entrée `Detachment` est une amélioration, pas une unité.

## Inventaire des 36 entrées Death Guard/Nurgle

Les colonnes décrivent les éléments rencontrés dans la hiérarchie XML de chaque modèle :
- **Groupes** : nombre de `selectionEntryGroup`.
- **Liens** : nombre de références `entryLink` qui pointent vers des choix partagés.
- **Sélections inline** : nombre d'entrées `selectionEntry` présentes directement dans les arbres de modèles.
- **Profils** : nombre de profils déclarés dans ces arbres.
- **Contraintes** : nombre de contraintes XML dans ces arbres.

| Entrée catalogue | Modèle(s) | Type | Groupes | Liens | Sélections inline | Profils | Contraintes |
|---|---|---:|---:|---:|---:|---:|---:|
| Lord of Poxes | Lord of Poxes | Model | 1 | 4 | 2 | 4 | 8 |
| Defiler | Defiler | Model | 4 | 27 | 18 | 5 | 80 |
| Chaos Spawn | Chaos Spawn | Unit | 1 | 1 | 2 | 1 | 7 |
| Tallyman | Tallyman | Model | 1 | 4 | 2 | 4 | 8 |
| Poxwalkers | Poxwalker | Unit | 1 | 1 | 2 | 1 | 7 |
| Lord of Contagion | Lord of Contagion | Model | 1 | 3 | 2 | 5 | 6 |
| Chaos Predator Annihilator | Chaos Predator Annihilator | Model | 4 | 7 | 10 | 4 | 32 |
| Chaos Predator Destructor | Chaos Predator Destructor | Model | 4 | 7 | 10 | 4 | 32 |
| Foetid Bloat-Drone with Heavy Blight Launcher | Foetid Bloat-Drone with Heavy Blight Launcher | Model | 2 | 3 | 3 | 3 | 11 |
| Plagueburst Crawler | Plagueburst Crawler | Model | 3 | 6 | 6 | 4 | 24 |
| Biologus Putrifier | Biologus Putrifier | Model | 1 | 5 | 2 | 5 | 10 |
| Plague Marines | Plague Champion; Plague Marine | Unit | 4 | 18 | 19 | 2 | 74 |
| Plague Surgeon | Plague Surgeon | Model | 1 | 4 | 2 | 4 | 8 |
| Daemon Prince of Nurgle | Daemon Prince of Nurgle | Model | 1 | 4 | 2 | 5 | 8 |
| Deathshroud Terminators | Deathshroud Champion; Deathshroud Terminator | Unit | 3 | 7 | 7 | 2 | 29 |
| Lord of Virulence | Lord of Virulence | Model | 1 | 4 | 2 | 5 | 8 |
| Foetid Bloat-Drone | Foetid Bloat-Drone | Model | 2 | 4 | 4 | 3 | 14 |
| Noxious Blightbringer | Noxious Blightbringer | Model | 1 | 4 | 2 | 4 | 8 |
| Daemon Prince of Nurgle with Wings | Daemon Prince of Nurgle with Wings | Model | 1 | 4 | 2 | 5 | 8 |
| Miasmic Malignifier | Miasmic Malignifier | Model | 1 | 1 | 2 | 5 | 6 |
| Helbrute | Helbrute | Model | 2 | 112 | 49 | 4 | 275 |
| Myphitic Blight-haulers | Myphitic Blight-hauler | Unit | 1 | 4 | 2 | 1 | 13 |
| Mortarion | Mortarion | Model | 1 | 4 | 2 | 8 | 10 |
| Malignant Plaguecaster | Malignant Plaguecaster | Model | 1 | 5 | 2 | 4 | 10 |
| Chaos Rhino | Chaos Rhino | Model | 2 | 15 | 10 | 4 | 44 |
| Chaos Land Raider | Chaos Land Raider | Model | 3 | 6 | 7 | 4 | 25 |
| Foul Blightspawn | Foul Blightspawn | Model | 1 | 4 | 2 | 4 | 8 |
| Icon Bearer | Icon Bearer | Model | 1 | 4 | 2 | 4 | 8 |
| Typhus | Typhus | Model | 1 | 2 | 2 | 5 | 6 |
| Blightlord Terminators | Blightlord Champion; Blightlord Terminator | Unit | 3 | 16 | 12 | 2 | 60 |
| Beasts of Nurgle | Beast of Nurgle | Unit | 1 | 1 | 2 | 1 | 7 |
| Great Unclean One | Great Unclean One | Model | 3 | 6 | 6 | 7 | 22 |
| Nurglings | Nurgling Swarm | Unit | 1 | 1 | 2 | 1 | 7 |
| Plague Drones | Plaguebringer; Plague Drone | Unit | 3 | 8 | 7 | 2 | 35 |
| Plaguebearers | Plagueridden; Plaguebearer | Unit | 3 | 4 | 7 | 2 | 27 |
| Rotigus | Rotigus | Model | 1 | 2 | 2 | 7 | 8 |

## Synthèse structurelle

| Indicateur | Valeur |
|---|---:|
| Entrées Death Guard/Nurgle | 36 |
| Types de modèles distincts | 41 |
| Groupes de sélection dans les arbres de modèles | 66 |
| Liens vers des choix partagés | 312 |
| Sélections inline | 217 |
| Profils XML dans les arbres de modèles | 135 |
| Contraintes XML | 953 |
| Modèles sans profil `Unit` propre dans ce périmètre | 0 |

Cinq entrées utilisent deux types de modèles distincts : **Plague Marines**, **Deathshroud Terminators**, **Blightlord Terminators**, **Plague Drones** et **Plaguebearers**. Ces compositions nécessitent de préserver les quantités par type de modèle et l'affectation de l'équipement au bon modèle.

Le point structurel le plus dense de cet échantillon est le **Helbrute**, avec deux groupes, 112 liens, 49 sélections inline et 275 contraintes. Cela en fait une priorité naturelle pour l'examen de ses combinaisons d'armes et restrictions, sans présumer que le résolveur les traite déjà toutes correctement.

## Limites et suites

Cet audit confirme l'intégrité des cibles et décrit la structure du catalogue épinglé. Il **ne valide pas** :
- les noms français ou variantes de libellés réellement rencontrés sur ALN ;
- chaque combinaison modèle/quantité pour les escouades ;
- les alias d'équipement et les profils d'armes traduits ;
- les choix par défaut, limites, exclusions et options mutuellement exclusives ;
- la sérialisation de toutes les compositions dans un ROSZ ;
- l'import final YellowScribe et la génération des modèles dans Tabletop Simulator.

La Death Guard reste donc **En cours** dans la matrice de couverture. Les données de cet audit servent à ordonner le travail de correspondance et à repérer les zones de forte complexité. Les tests automatisés et l'acceptation manuelle finale restent réservés à la phase de validation globale demandée pour ArmyBridge.


## ALN example: French labels and the PLAGUE LEGIONS keyword

The public ALN list [Death Guard - Vectorium](https://40k.armylistnetwork.com/liste-2091130-liste_complete_death_guard.html) provides a useful source-label sample. It uses French labels including `Intendant`, `Prince Démon de Nurgle`, `Marines de la Peste`, `Rhino du Chaos`, `Terminators du Linceul`, `Seigneur de la Contagion`, `Terminators Rouillarques`, `Seigneur de la Virulence`, `Véroleux`, `Profanateur` and `Semi-chenillé méphitique`. It also shows attached `Meneur` entries and a `[2X]` duplicate marker. ALN reports 11 units and 39 models for this list. It is a useful extraction/mapping reference, but it is not a five-unit final acceptance batch.

The ALN label `Intendant` is a candidate for `Tallyman`, but its Unit statline alone is not unique. The profile M 5", T 6, Sv 3+, W 4, LD 6+, OC 1 matches six model entries in the Death Guard Library: Tallyman, Biologus Putrifier, Plague Surgeon, Noxious Blightbringer, Malignant Plaguecaster and Foul Blightspawn. The ALN weapon rows for the plasma pistol (standard and overcharged) and melee weapon match the Tallyman's linked `Plasma pistol` and `Close combat weapon` profiles. The full weapon-profile evidence is therefore what identifies the Tallyman; the statline by itself must not select it.



### Correspondances ALN candidates contrôlées par profil

Le relevé ci-dessous compare les caractéristiques de la liste Vectorium aux profils `Unit` des modèles du catalogue épinglé. « Profil unique » signifie que le profil de caractéristiques n'a qu'un seul modèle candidat dans le catalogue Death Guard/Nurgle. Lorsque plusieurs modèles partagent ce profil, les armes, les quantités et la composition doivent fournir la preuve supplémentaire.

| Libellé ALN | Cible catalogue candidate | Résultat du profil |
|---|---|---|
| Intendant | Tallyman | Profil partagé par 6 personnages ; le couple Plasma pistol + Close combat weapon et les profils de tir du plasma départagent le Tallyman. |
| Prince Démon de Nurgle | Daemon Prince of Nurgle | Profil unique dans le périmètre Death Guard/Nurgle. |
| Marines de la Peste | Plague Marines | Le profil est partagé par Plague Champion et Plague Marine ; composition et équipements par modèle nécessaires. |
| Rhino du Chaos | Chaos Rhino | Profil unique. |
| Terminators du Linceul | Deathshroud Terminators | Même profil pour Deathshroud Champion et Deathshroud Terminator ; composition et quantités d'équipement nécessaires. |
| Seigneur de la Contagion | Lord of Contagion | Profil partagé avec Lord of Virulence et Typhus ; les profils d'armes doivent confirmer le choix. |
| Terminators Rouillarques | Blightlord Terminators | Même profil pour Blightlord Champion et Blightlord Terminator ; composition et équipement nécessaires. |
| Seigneur de la Virulence | Lord of Virulence | Profil partagé avec Lord of Contagion et Typhus ; les profils d'armes doivent confirmer le choix. |
| Véroleux | Poxwalkers | Profil unique. |
| Profanateur | Defiler | Profil unique. |
| Semi-chenillé méphitique | Myphitic Blight-haulers | Profil partagé avec les deux variantes Foetid Bloat-Drone ; les profils d'armes identifient le Myphitic. |

Les onze correspondances constituent un premier jeu de noms ALN à intégrer au travail de mapping. Elles ne sont pas déclarées prêtes à l'export uniquement sur la base de cette table : les entrées à composition multiple doivent encore démontrer la répartition des modèles et l'affectation de l'équipement. Le résolveur doit continuer à refuser les candidats ambigus lorsqu'il manque les profils d'armes ou la composition nécessaires.

A separate ALN list, [Dgh](https://40k.armylistnetwork.com/liste-2092004-dgh.html), displays `Mots-clés de faction : Legions de la Peste` on Rotigus. The 11th-edition Death Guard rules use the `PLAGUE LEGIONS` keyword for eligible Nurgle daemon allies and explicitly state that those units do not have the `DEATH GUARD` Faction keyword; the same rules list Rotigus among them ([rules reference](https://wahapedia.ru/wh40k11ed/factions/death-guard/datasheets-tooltips.html)). The Death Guard catalogue also exposes the Nurgle daemon entries through its ally structure.

**Routing rule:** `Legions de la Peste` / `Plague Legions` must not be registered as an alias for the `Chaos Daemons` army root or for a new standalone faction. When the ALN roster identifies Death Guard, these units can use the Death Guard roster default and resolve against the Death Guard root's ally entries. When no army-root context exists, ArmyBridge must retain an unresolved/ambiguous result rather than infer an army from this ally keyword alone. A regression case now records both outcomes; it has been authored but, like the rest of the automated suite, has not been executed.


A unit-by-unit candidate ALN-to-catalogue map, including the French weapon aliases and unresolved quantity caveats, is recorded in [docs/death-guard-aln-mapping-candidates.md](death-guard-aln-mapping-candidates.md).


## Cas de composition : Miasmic Malignifier (1 + 1)

ALN présente le Miasmic Malignifier avec deux éléments physiques et une seule unité. La source 11e édition confirme que les deux parties de la fortification sont traitées comme un seul modèle après leur déploiement. Le catalogue Death Guard épinglé expose une seule entrée `Miasmic Malignifier`, avec un choix `Miasmic gouts`; le profil de cette arme correspond numériquement à la ligne ALN `Puanteur toxique`. ArmyBridge réduit donc ce cas précis à une seule sélection modèle, conserve `Pox Furnace` comme composant physique associé et ajoute une note dans le ROSZ au lieu de créer une seconde sélection de modèle. Voir [la fiche de mapping ALN](death-guard-aln-mapping-candidates.md#miasmic-malignifier-et-pox-furnace).
