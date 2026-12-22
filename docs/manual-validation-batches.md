# Validation manuelle par lots de cinq unités

Le mode universel doit être vérifié dans YellowScribe et Tabletop Simulator par **lots de cinq entrées d'armée**. Chaque lot est une seule liste ALN et une seule conversion ROSZ. On ne demande pas à l'utilisateur de refaire une conversion après chaque unité.

Le convertisseur reste libre de traiter des listes de toute taille : la règle des cinq concerne uniquement notre campagne de validation manuelle.

## État des validations manuelles

| Unité | État | Remarque |
|---|---|---|
| Plague Marines | Validée | YellowScribe et TTS, Champion et armes spéciales |
| Deathshroud Terminators | Validée | YellowScribe et TTS, Champion et choix composite à deux Plaguespurt gauntlets |
| Foetid Bloat-Drone with Heavy Blight Launcher | Validée | YellowScribe et TTS, véhicule, Heavy Blight Launcher et Plague probe |
| Lot 01 — Poxwalkers, Chaos Spawn, Plagueburst Crawler, Chaos Rhino, Biologus Putrifier | Validé visuellement | Captures utilisateur : cinq entrées prévues reconnues dans YellowScribe et modèles générés dans TTS |

## Lot 01 — cinq entrées à tester ensemble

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

En cas d'échec lors des prochains lots, conserve le rapport d'association et une capture de l'erreur. On corrige le lot avant de passer au suivant.

## Lot 02 — à préparer après validation du lot 01

Le rapport ALN actuel contient déjà un **Myphitic Blight-Haulers** à 105 points, mais cette unité est volontairement réservée au deuxième lot pour conserver cinq unités au premier passage. Dans le catalogue, l'entrée d'armée s'appelle `Myphitic Blight-haulers`, tandis que le modèle à l'intérieur s'appelle `Myphitic Blight-hauler` au singulier. Les quatre équipements qui composent son choix catalogue sont `Bile spurt`, `Gnashing maw`, `Missile launcher` et `Multi-melta`. Le lot 02 utilisera donc ces correspondances : Le résolveur accepte désormais aussi automatiquement le passage du pluriel ALN au modèle singulier du catalogue lorsqu'il n'existe qu'une seule correspondance ; la ligne `modelAliases` ci-dessous reste utile pour rendre l'intention explicite.

```json
{
  "unitAliases": {
    "Myphitic Blight-Haulers": "Myphitic Blight-haulers"
  },
  "modelAliases": {
    "Myphitic Blight-Haulers": "Myphitic Blight-hauler"
  },
  "equipmentAliases": {
    "Giclée de bile": "Bile spurt",
    "Gueule grinçante": "Gnashing maw",
    "Lance-missiles": "Missile launcher",
    "Multi-fuseur": "Multi-melta"
  }
}
```

Autres candidats retenus pour diversifier les structures : Blightlord Terminators, Plague Surgeon, Foul Blightspawn et Typhus. Leurs configurations exactes seront fixées avant le prochain test.
