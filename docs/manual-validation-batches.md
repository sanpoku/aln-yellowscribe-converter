# Validation manuelle par lots de cinq unités

Le mode universel doit être vérifié dans YellowScribe et Tabletop Simulator par **lots de cinq entrées d'armée**. Chaque lot est une seule liste ALN et une seule conversion ROSZ. On ne demande pas à l'utilisateur de refaire une conversion après chaque unité.

Le convertisseur reste libre de traiter des listes de toute taille : la règle des cinq concerne uniquement notre campagne de validation manuelle.

## État des validations manuelles

| Unité | État | Remarque |
|---|---|---|
| Plague Marines | Validée | Champion, armes spéciales et équipements mixtes |
| Deathshroud Terminators | Validée | Champion et choix composite à deux Plaguespurt gauntlets |
| Foetid Bloat-Drone with Heavy Blight Launcher | Validée | Véhicule, Heavy Blight Launcher et Plague probe |

## Lot 01 — cinq entrées à tester ensemble

Référence publique pour les libellés ALN : [Death Guard : Test v11](https://40k.armylistnetwork.com/liste-2027473-test_v11.html). Cette page sert de référence pour les noms et équipements ; **ne colle pas directement cette liste complète dans le convertisseur**, car elle contient d'autres unités hors du lot. Crée une liste ALN de test avec seulement les cinq entrées ci-dessous.

| Nº | Nom affiché sur ALN | Nom catalogue | Quantité | Points ALN |
|---:|---|---|---:|---:|
| 1 | Véroleux (10) | Poxwalkers | 10 figurines | 65 |
| 2 | Rejeton du Chaos (2) | Chaos Spawn | 2 figurines | 80 |
| 3 | Chenillé Crachepeste | Plagueburst Crawler | 1 véhicule | 185 |
| 4 | Rhino du Chaos | Chaos Rhino | 1 véhicule | 85 |
| 5 | Biologus Putrifer | Biologus Putrifier | 1 personnage | 60 |

**Total attendu : 460 points, cinq unités ALN et quinze figurines/véhicules au total.**

Pour le Rhino, sélectionne **un seul exemplaire** : n'utilise pas l'entrée ALN marquée `[2X]`, car le parseur la développe en deux unités distinctes. Les libellés ALN `Combi-Bolter de la Peste` et `Combi-Bolter de la Peste additionnel` doivent tous deux pointer vers `Combi-bolter` ; le résolveur additionne leurs quantités pour identifier le choix composite `2x Combi-bolter, Havoc launcher). Si la liste ALN utilise `Plague Burst Crawler` (avec un espace), l'alias alternatif prévu dans le JSON le convertit vers le nom catalogue `Plagueburst Crawler). Pour Poxwalkers, le catalogue attend le modèle singulier `Poxwalker`, et non le modèle `Poxwalkers`. Dans la liste ALN actuelle, le nom est écrit `Biologus Putrifer` (une faute dans le libellé) et son coût est de 60 points ; il n'a pas d'amélioration sélectionnée.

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
    "Biologus Putréfacteur": "Biologus Putrifier",
    "Biologus Putrifer": "Biologus Putrifier",
    "Biologus Putrifier": "Biologus Putrifier",
    "Myphitic Blight-Haulers": "Myphitic Blight-haulers",
    "Myphitic Blight-Haulers": "Myphitic Blight-haulers"
  },
  "modelAliases": {
    "Véroleux": "Poxwalker",
    "Poxwalkers": "Poxwalker",
    "Rejeton du Chaos": "Chaos Spawn",
    "Chenillé Crachepeste": "Plagueburst Crawler",
    "Plague Burst Crawler": "Plagueburst Crawler",
    "Rhino du Chaos": "Chaos Rhino",
    "Biologus Putréfacteur": "Biologus Putrifier",
    "Biologus Putrifer": "Biologus Putrifier",
    "Biologus Putrifier": "Biologus Putrifier",
    "Myphitic Blight-Haulers": "Myphitic Blight-hauler",
    "Myphitic Blight-Haulers": "Myphitic Blight-hauler"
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
    "Combi-Bolter supp.": "Combi-bolter",
    "Combi-Bolter de la Peste additionnel": "Combi-bolter",
    "Lanceur Havoc": "Havoc launcher",
    "Hyper grenades buboniques": "Hyper blight grenades",
    "Hyper blight grenade": "Hyper blight grenades",
    "Pistolet Injector": "Injector pistol",
    "Couteaux de la Peste": "Plague knives",
    "Bile spurt": "Bile spurt",
    "Gnashing Maw": "Gnashing maw",
    "Missile launcher": "Missile launcher",
    "Multi-melta": "Multi-melta",
    "Giclée de bile": "Bile spurt",
    "Gueule grinçante": "Gnashing maw",
    "Gueule Grinçante": "Gnashing maw",
    "Lance-missiles": "Missile launcher",
    "Multi-fuseur": "Multi-melta"
  },
  "enhancementAliases": {
    "Essaim revigorant": "Rejuvenating Swarm"
  }
}
```

### Composition attendue dans le rapport ArmyBridge

1. **Poxwalkers** : 10 Poxwalkers, chacun avec une Improvised weapon.
2. **Chaos Spawn** : 2 Chaos Spawn, chacun avec Hideous mutations.
3. **Plagueburst Crawler** : Armoured tracks, Plagueburst mortar, 2 Entropy cannons et Heavy slugger.
4. **Chaos Rhino** : 1 véhicule avec Armoured tracks, 2 Combi-bolters et 1 Havoc launcher.
5. **Biologus Putrifier** : Hyper blight grenades, Injector pistol, Plague knives et Rejuvenating Swarm.

### Contrôle YellowScribe et Tabletop Simulator

Ne télécharge le ROSZ que si les cinq entrées sont en « Correspondance complète » et si le total est de 460 points.

Dans YellowScribe, vérifie les cinq fiches, les équipements et le profil du Biologus. Dans TTS, vérifie la génération des 10 Poxwalkers, des 2 Chaos Spawn, du Plagueburst Crawler, du Rhino et du Biologus Putrifier, soit 15 modèles/véhicules au total.

Le lot est validé uniquement lorsque :
- les cinq entrées sont présentes dans YellowScribe ;
- les quantités et équipements correspondent au tableau ;
- les 15 modèles/véhicules sont générés dans TTS ;
- le profil des armes et l'amélioration du Biologus sont visibles.

En cas d'échec, conserve le rapport d'association et une capture de l'erreur. On corrige le lot avant de passer au suivant.

## Lot 02 — à préparer après validation du lot 01

Candidats retenus pour diversifier les structures : Myphitic Blight-haulers, Blightlord Terminators, Plague Surgeon, Foul Blightspawn et Typhus. Leurs correspondances et configurations exactes seront fixées avant de demander le prochain test.
