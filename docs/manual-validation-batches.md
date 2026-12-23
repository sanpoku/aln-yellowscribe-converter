# Historique du pilote Death Guard et validation finale

Les lots de cinq décrivent le format de la **campagne finale d'acceptation**. Chaque lot sera une seule liste ALN et une seule conversion ROSZ. Aucune nouvelle validation manuelle YellowScribe / Tabletop Simulator ne sera demandée pendant le développement des factions. Les résultats déjà consignés ci-dessous sont conservés comme historique du pilote Death Guard.

Le convertisseur reste libre de traiter des listes de toute taille : la règle des cinq concerne uniquement la campagne finale.

## Résultats historiques du pilote Death Guard

| Unité | État | Remarque |
|---|---|---|
| Plague Marines | Validée | YellowScribe et TTS, Champion et armes spéciales |
| Deathshroud Terminators | Validée | YellowScribe et TTS, Champion et choix composite à deux Plaguespurt gauntlets |
| Foetid Bloat-Drone with Heavy Blight Launcher | Validée | YellowScribe et TTS, véhicule, Heavy Blight Launcher et Plague probe |
| Lot 01 — Poxwalkers, Chaos Spawn, Plagueburst Crawler, Chaos Rhino, Biologus Putrifier | Validé visuellement | Captures utilisateur : cinq entrées prévues reconnues dans YellowScribe et modèles générés dans TTS |

## Lot 01 — référence historique du pilote

Référence publique pour les libellés ALN : [Death Guard : Test v11](https://40k.armylistnetwork.com/liste-2027473-test_v11.html). Cette page sert de référence pour les noms et équipements ; **ne colle pas directement cette liste complète dans le convertisseur**, car elle contient d'autres unités hors du lot. Crée une liste ALN de test avec seulement les cinq entrées ci-dessous.

| Nº | Nom affiché sur ALN | Nom catalogue | Quantité | Points ALN |
|---:|---|---|---:|---:|
| 1 | Véroleux (10) | Poxwalkers | 10 figurines | 65 |
| 2 | Rejeton du Chaos (2) | Chaos Spawn | 2 figurines | 80 |
| 3 | Plague Burst Crawler | Plagueburst Crawler | 1 véhicule | 170 |
| 4 | Rhino du Chaos | Chaos Rhino | 1 véhicule | 85 |
| 5 | Biologus Putrifer | Biologus Putrifier | 1 personnage | 60 |

**Total attendu : 460 points, cinq unités ALN et quinze figurines/véhicules au total.**

Pour le Rhino, sélectionne **un seul exemplaire** : n'utilise pas l'entrée ALN marquée `[2X]`, car le parseur la développe en deux unités distinctes. Les libellés ALN `Combi-Bolter de la Peste` et `Combi-Bolter de la Peste additionnel` doivent tous deux pointer vers `Combi-bolter` ; le résolveur additionne leurs quantités pour identifier le choix composite `2x Combi-bolter, Havoc launcher`. Le Plague Burst Crawler coûte 170 points dans cette liste. Pour les Poxwalkers, le catalogue attend le modèle singulier `Poxwalker`. Le nom du personnage est écrit `Biologus Putrifer` sur ALN (une faute dans le libellé) et son coût est de 60 points ; il n'a pas d'amélioration sélectionnée.

### Correspondances à coller dans « Correspondances manuelles »

```json
{
  "unitAliases": {
    "Véroleux": "Poxwalkers",
    "Poxwalkers": "Poxwalkers",
    "Rejeton du Chaos": "Chaos Spawn",
    "Chenillé Crachepeste": "Plagueburst Crawler",
    "Plague Burst Crawler": "Plagueburst Crawler",
    "Rhino du Chaos": "Chaos Rhino",
    "Biologus Putrifer": "Biologus Putrifier"
  },
  "modelAliases": {
    "Véroleux": "Poxwalker",
    "Poxwalkers": "Poxwalker",
    "Rejeton du Chaos": "Chaos Spawn",
    "Chenillé Crachepeste": "Plagueburst Crawler",
    "Plague Burst Crawler": "Plagueburst Crawler",
    "Rhino du Chaos": "Chaos Rhino",
    "Biologus Putrifer": "Biologus Putrifier"
  },
  "equipmentAliases": {
    "Arme improvisée": "Improvised weapon",
    "Hideuses Mutations": "Hideous mutations",
    "Canon Entropie": "Entropy cannon",
    "Mortier Crachepeste": "Plagueburst mortar",
    "Sulfateuse": "Heavy slugger",
    "Chenilles blindées": "Armoured tracks",
    "Combi-Bolter de la Peste": "Combi-bolter",
    "Combi-Bolter de la Peste additionnel": "Combi-bolter",
    "Lanceur Havoc": "Havoc launcher",
    "Hyper blight grenade": "Hyper blight grenades",
    "Hyper grenades buboniques": "Hyper blight grenades",
    "Pistolet Injector": "Injector pistol",
    "Couteaux de la Peste": "Plague knives",
    "Giclée de bile": "Bile spurt",
    "Gueule grinçante": "Gnashing maw",
    "Lance-missiles": "Missile launcher",
    "Multi-fuseur": "Multi-melta"
  }
}
```

### Composition attendue dans le rapport ArmyBridge

1. **Poxwalkers** : 10 Poxwalkers, chacun avec une Improvised weapon.
2. **Chaos Spawn** : 2 Chaos Spawn, chacun avec Hideous mutations.
3. **Plagueburst Crawler** : Armoured tracks, Plagueburst mortar, 2 Entropy cannons et Heavy slugger.
4. **Chaos Rhino** : 1 véhicule avec Armoured tracks, 2 Combi-bolters et 1 Havoc launcher.
5. **Biologus Putrifier** : Hyper blight grenades, Injector pistol et Plague knives ; aucun enhancement n'est sélectionné dans cette liste.

### Contrôle YellowScribe et Tabletop Simulator

Ne télécharge le ROSZ que si les cinq entrées sont en « Correspondance complète » et si le total est de 460 points.

Dans YellowScribe, vérifie les cinq fiches, les équipements et le profil du Biologus. Dans TTS, vérifie la génération des 10 Poxwalkers, des 2 Chaos Spawn, du Plagueburst Crawler, du Rhino et du Biologus Putrifier, soit 15 modèles/véhicules au total.

### Résultat réel du premier passage — captures du 22 décembre 2026

Les captures envoyées montrent les cinq entrées du lot 01 dans YellowScribe avec les équipements attendus, ainsi que leur génération visuelle dans Tabletop Simulator. Le Foetid Bloat-Drone apparaît également dans cette conversion comme **unité témoin supplémentaire déjà validée** ; il ne fait pas partie des cinq entrées du lot. La conversion contient donc six entrées ALN, 16 modèles/véhicules au total, dont les 15 attendus pour le lot 01.

Éléments visibles et conformes :
- Biologus Putrifier : Hyper blight grenades, Injector pistol, Plague knives.
- Chaos Rhino : Armoured tracks, 2 Combi-bolters, Havoc launcher.
- Poxwalkers : 10 modèles, 10 Improvised weapons.
- Chaos Spawn : 2 modèles, Hideous mutations.
- Plagueburst Crawler : Armoured tracks, Plagueburst mortar, 2 Entropy cannons, Heavy slugger.
- Foetid Bloat-Drone témoin : Heavy blight launcher et Plague probe.

Le **test d'importation YellowScribe et de génération visuelle TTS du lot 01 est validé**. Les captures générales ne montrent toutefois pas toutes les fiches de caractéristiques individuelles dans TTS ; ce niveau de vérification des profils d'armes n'est pas revendiqué comme effectué pour chacune des cinq unités.

Lors de la campagne finale, conserver le rapport d'association et une capture de toute erreur ; corriger le lot avant de le déclarer accepté.

## Lot 02 — réservé à la campagne finale

Ce lot diversifie les structures catalogue : un véhicule collectif à quatre armes liées, une escouade avec deux types de modèles, puis trois personnages dont l'équipement est fourni par des choix composites par défaut.

| Nº | Nom ALN conseillé | Nom catalogue | Quantité | Équipement de référence |
|---:|---|---|---:|---|
| 1 | Myphitic Blight-Haulers | Myphitic Blight-haulers | 1 | Bile spurt, Gnashing maw, Missile launcher, Multi-melta |
| 2 | Terminators Rouillarques (3) | Blightlord Terminators | 3 | Champion + 2 Terminators, équipement standard par défaut |
| 3 | Plague Surgeon | Plague Surgeon | 1 | Balesword, Bolt pistol |
| 4 | Corrupteur Nidoreux | Foul Blightspawn | 1 | Close combat weapon, Plague sprayer |
| 5 | Typhus | Typhus | 1 | Lakrimae |

Le catalogue actuel attribue les coûts suivants : Myphitic Blight-haulers 105 pts, Blightlord Terminators 115 pts pour la composition minimale de trois modèles, Plague Surgeon 50 pts, Foul Blightspawn 60 pts et Typhus 105 pts, soit **435 points attendus selon le pack catalogue fourni**. Le total affiché par ALN doit être contrôlé avant l'export ; si ALN présente un coût différent, conserve le rapport et ne corrige pas les points manuellement dans le JSON.

Pour les Blightlord Terminators, sélectionne trois modèles au total : un Blightlord Champion et deux Blightlord Terminators. La liste ALN publique de test utilise les libellés exacts `Plague combi-bolter (2)` et `Bubotique blade (2)` pour les deux Terminators standards, puis répète ces deux équipements sur la fiche du Champion. Les alias du JSON convertissent ces libellés vers les noms catalogue `Combi-bolter` et `Bubotic blade`. Le Champion possède deux groupes d'équipement distincts, tandis que le modèle standard possède un choix composite `Bubotic blade, Combi-bolter` ; le test vérifie les deux structures dans la même escouade.

Pour Plague Surgeon, Foul Blightspawn et Typhus, garde les équipements catalogue par défaut et n'ajoute aucun enhancement. Le but de ce lot est de vérifier les sélections composites automatiques de ces trois personnages.

Le nom français `Terminators Rouillarques` est attesté dans une ancienne liste ALN ; si ta version d'ALN affiche un autre libellé, utilise le nom réellement affiché et ajoute-le dans `unitAliases` sans modifier le nom catalogue cible. `Corrupteur Nidoreux` est le nom français trouvé pour Foul Blightspawn dans une liste ALN Death Guard récente. Pour Plague Surgeon, le nom anglais catalogue est proposé en attendant de confirmer le libellé affiché par ta liste ALN.

### Correspondances à coller dans « Correspondances manuelles »

```json
{
  "unitAliases": {
    "Myphitic Blight-Haulers": "Myphitic Blight-haulers",
    "Terminators Rouillarques": "Blightlord Terminators",
    "Blightlord Terminators": "Blightlord Terminators",
    "Plague Surgeon": "Plague Surgeon",
    "Chirurgien de la Peste": "Plague Surgeon",
    "Corrupteur Nidoreux": "Foul Blightspawn",
    "Foul Blightspawn": "Foul Blightspawn",
    "Typhus": "Typhus"
  },
  "modelAliases": {
    "Myphitic Blight-Haulers": "Myphitic Blight-hauler"
  },
  "equipmentAliases": {
    "Giclée de bile": "Bile spurt",
    "Gueule grinçante": "Gnashing maw",
    "Lance-missiles": "Missile launcher",
    "Multi-fuseur": "Multi-melta",
    "Combi-Bolter": "Combi-bolter",
    "Plague combi-bolter": "Combi-bolter",
    "Bubotique blade": "Bubotic blade",
    "Bubotic blade": "Bubotic blade",
    "Hache de la Peste": "Bubotic blade",
    "Lance à Peste": "Plague sprayer",
    "Arme de corps à corps": "Close combat weapon",
    "Pistolet bolter": "Bolt pistol",
    "Lakrimae": "Lakrimae"
  }
}
```

### Composition attendue dans le rapport ArmyBridge

1. **Myphitic Blight-haulers** : 1 modèle, avec les quatre équipements liés sélectionnés ensemble.
2. **Blightlord Terminators** : 1 Blightlord Champion et 2 Blightlord Terminators, sans option d'arme spéciale ; le Champion reçoit Bubotic blade + Combi-bolter et les deux Terminators leur choix standard Bubotic blade + Combi-bolter.
3. **Plague Surgeon** : 1 modèle, choix composite par défaut Balesword + Bolt pistol.
4. **Foul Blightspawn** : 1 modèle, choix composite par défaut Close combat weapon + Plague sprayer.
5. **Typhus** : 1 modèle, choix par défaut Lakrimae.

**Total de modèles attendu : 7** (1 + 3 + 1 + 1 + 1). Le total des points doit être comparé au coût courant affiché par ALN avant de lancer l'export.

### Résultat de l'association ALN — captures utilisateur du 22 décembre 2026

Les cinq entrées du lot 02 sont maintenant en « Correspondance complète » : Typhus, Foul Blightspawn, Plague Surgeon, Blightlord Terminators et Myphitic Blight-haulers. Le rapport affiche aussi un Chaos Rhino complet, mais il s'agit d'une unité témoin supplémentaire déjà validée au lot précédent. L'association est donc validée ; le passage réel du ROSZ dans YellowScribe et la génération des sept modèles dans TTS restent à vérifier.

Pour le test manuel par lot de cinq, retire le Rhino de la liste de test avant l'export. La liste de validation doit contenir exactement les cinq entrées ci-dessus, **435 points d'après le catalogue fourni et 7 modèles**. Si le Rhino est conservé comme contrôle, la liste affiche six entrées et 520 points : cela ne respecte plus le lot de cinq, même si sa présence n'empêche pas techniquement l'import.


### Contrôle YellowScribe et Tabletop Simulator

Ne télécharge le ROSZ que si les cinq entrées sont en « Correspondance complète » et si le compte des modèles est de 7. Dans YellowScribe, vérifie les cinq fiches, les trois sélections composites par défaut des personnages et les armes liées du Myphitic. Dans TTS, vérifie l'apparition de 7 modèles, dont les trois Blightlord Terminators avec le Champion distinct.

Le lot est validé lorsque les cinq entrées sont présentes dans YellowScribe, que les quantités et équipements correspondent au tableau et que les sept figurines sont générées dans TTS. Les profils d'armes individuels seront contrôlés sur les fiches TTS visibles.

Le contrôle de l'association ALN est consigné comme résultat historique. La vérification YellowScribe / TTS de ce lot reste réservée à la campagne finale, après couverture de toutes les factions.

### Résultat YellowScribe / TTS — captures utilisateur du 22 décembre 2026

Le ROSZ a bien été accepté par YellowScribe. Les captures montrent maintenant les cinq fiches du lot 02 : Typhus, Foul Blightspawn, Plague Surgeon, Blightlord Terminators et Myphitic Blight-haulers. Le Rhino apparaît également comme unité témoin du lot précédent.

Profils et équipements visibles :
- **Typhus** : Lakrimae - Sweep et Lakrimae - Strike.
- **Foul Blightspawn** : Close combat weapon et Plague sprayer.
- **Plague Surgeon** : Balesword et Bolt pistol.
- **Blightlord Terminators** : le Champion distinct et les deux Terminators standards ont chacun Bubotic blade et Combi-bolter.
- **Myphitic Blight-hauler** : le lanceur de missiles possède deux profils de tir, Krak et Frag ; ils correspondent aux deux modes de la même arme.

La vue du plateau TTS montre quatre figurines individuelles et le Rhino témoin, soit cinq éléments visibles. Elle ne permet pas de confirmer les sept figurines attendues pour le lot 02 (Myphitic 1, Blightlords 3, personnages 3). Le lot a donc passé l'import YellowScribe, et la génération TTS est partiellement observée, mais **le décompte final des modèles reste ouvert**.

### Vérification TTS réservée à la campagne finale

Dans TTS, affiche une vue rapprochée du plateau avec tous les modèles du lot 02, sans le Rhino témoin si possible. Nous devons compter les sept modèles séparément, notamment les trois Blightlord Terminators (un Champion et deux standards), le Myphitic et les trois personnages. Si certains modèles se trouvent sous un autre objet ou sont restés dans le sac de génération, déplace-les sur le plateau pour vérifier leur présence.

Lors de la campagne finale, conserver le rapport et une capture de toute erreur d'importation ou de génération, puis corriger avant validation.


## Périmètre Death Guard complet

Le catalogue 11e public utilisé dans les fixtures est figé au commit `3020ada1eab676da822502293880cc0828835bc8` de [40kdc-data](https://github.com/wn-mitch/40kdc-data). Son catalogue Death Guard contient les unités Death Guard et les choix Nurgle associés, ainsi que des entrées de Chevaliers/Titans qui nécessitent d'autres catalogues.

Le contrôle automatisé charge les trois fichiers XML réels et vérifie que les **36 entrées Death Guard/Nurgle du périmètre** résolvent vers des modèles. Les 24 entrées Chevaliers, War Dogs et Titans restent hors de ce périmètre. Ce contrôle valide la lecture du catalogue et les chemins de modèles; il ne remplace pas les essais ALN, YellowScribe et TTS par équipement.

### Couverture automatisée réelle

Les lots 01 et 02 passent par le pipeline complet avec le catalogue XML 11e figé :
- Lot 01 : cinq unités, équipements regroupés, ROSZ généré et 15 modèles sérialisés.
- Lot 02 : cinq unités, choix composites et options par défaut, ROSZ généré et 7 modèles sérialisés.

Les lots 03 à 07 ont un contrôle automatisé de résolution avec les options par défaut du vrai catalogue. Les lots 06 et 07 vérifient aussi respectivement 18 modèles Nurgle et l'équipement par défaut des trois entrées du lot. Ces tests vérifient les associations de modèles et d'équipements côté convertisseur; ils ne vérifient pas l'apparition visuelle dans YellowScribe ou TTS et ne remplacent pas un ROSZ de liste ALN réelle pour chaque unité.

### État par unité

Déjà couvertes dans les lots ou essais précédents :

- Plague Marines
- Deathshroud Terminators
- Foetid Bloat-Drone with Heavy Blight Launcher
- Poxwalkers
- Chaos Spawn
- Plagueburst Crawler
- Chaos Rhino
- Biologus Putrifier
- Typhus
- Foul Blightspawn
- Plague Surgeon
- Blightlord Terminators
- Myphitic Blight-haulers

Les lots 03 à 07 réunissent 23 entrées de catalogue, et non 23 entrées encore entièrement non validées : Rotigus est déjà marqué comme validé sur la base de la confirmation utilisateur ; les 22 autres entrées restent à examiner lors de la campagne finale. Des cas de régression de résolution avec les choix par défaut ont été écrits pour ces lots, mais ils n'ont pas été exécutés, conformément au report de la campagne automatisée globale. Le lot 02 reste incomplet tant que le décompte des sept figurines TTS n’est pas confirmé.

### Lot 03 — réservé à la campagne finale

1. Lord of Poxes
2. Lord of Contagion
3. Lord of Virulence
4. Tallyman
5. Noxious Blightbringer

### Lot 04 — réservé à la campagne finale et princes démons

1. Malignant Plaguecaster
2. Icon Bearer
3. Mortarion
4. Daemon Prince of Nurgle
5. Daemon Prince of Nurgle with Wings

### Lot 05 — véhicules et marcheurs

1. Chaos Predator Annihilator
2. Chaos Predator Destructor
3. Chaos Land Raider
4. Defiler
5. Helbrute

### Lot 06 — alliés de Nurgle

1. Beasts of Nurgle
2. Great Unclean One
3. Nurglings
4. Plague Drones
5. Plaguebearers

### Lot 07 — fortification et variantes

| Entrée | État manuel | Note |
|---|---|---|
| Foetid Bloat-Drone | À vérifier | — |
| Miasmic Malignifier | À vérifier | — |
| Rotigus | Validé | Confirmation utilisateur : conversion et import TTS réussis |

Les 36 entrées du périmètre résolvent maintenant vers des modèles dans le catalogue épinglé, et les 23 entrées des lots 03 à 07 passent les contrôles automatisés de valeurs par défaut. Rotigus a également été validé dans YellowScribe et TTS d'après le retour utilisateur. Les autres validations manuelles des lots 03 à 07 restent à faire; les profils et équipements visibles devront être vérifiés avant de déclarer la Death Guard complète.
