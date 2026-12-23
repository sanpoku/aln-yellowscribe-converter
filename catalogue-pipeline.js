const {
  resolveTopLevelEntry,
  resolveModelEntries,
  resolveAlnModelLoadout,
  matchModelEquipmentOptions,
  buildCatalogueEntryIndex,
  normalizeCatalogueName
} = require("./catalogue-resolver");

const DEFAULT_FACTION_ALIASES = {
  "imperium adeptus custodes": {
    unitAliases: {
      "Custodiens Allarus": "Allarus Custodians",
      "Escouade de Prosecutors": "Prosecutor Squad",
      "Escouade de Répurgatrices": "Witchseeker Squad",
      "Venatari avec lances verutum": "Venatari with Verutum Lances",
      "Char antigrav Caladius Annihilator": "Caladius Annihilator Grav-Tank",
      "Dreadnought Contemptor-Galatus": "Contemptor-Galatus Dreadnought",
      "Dreadnought Lourd Telemon": "Telemon Heavy Dreadnought",
      "Sodalité de Gardes Sentinelles": "Sentinel Guard Sodality",
      "Veilleurs Custodiens": "Custodian Wardens",
      "Praetors Vertus": "Vertus Praetors",
      "Chevalière-Centura": "Knight-Centura",
      "Escouade de Vigilators": "Vigilator Squad",
      "Capitaine-Rempart": "Shield-Captain",
      "Capitaine-Rempart en Armure Terminator Allarus": "Shield-Captain in Allarus Terminator Armour",
      "Gardes Custodiens": "Custodian Guard Sodality",
      "Prosecutors": "Prosecutor Squad",
      "Venatari Custodiens": "Venatari with Verutum Lances",
      "Vigilators": "Vigilator Squad",
      "Capitaine-Rempart sur Motojet Dawneagle": "Shield-Captain on Dawneagle Jetbike",
      "Champion des Lames": "Blade Champion",
      "Sodalité de Gardes Custodiens": "Custodian Guard Sodality",
      "Terminators Aquilon avec gantelets énergétiques solarites": "Aquilon Terminators with Solarite Power Gauntlets",
      "Dreadnought Contemptor-Achillus": "Contemptor-Achillus Dreadnought"
    },
    modelAliases: {
      "Custodiens Allarus": "Allarus Custodians",
      "Escouade de Prosecutors": "Prosecutors",
      "Escouade de Répurgatrices": "Witchseekers",
      "Venatari avec lances verutum": "Venatari",
      "Praetors Vertus": "Vertus Praetors",
      "Chevalière-Centura": "Knight-Centura",
      "Escouade de Vigilators": "Vigilators",
      "Capitaine-Rempart": "Shield-Captain",
      "Capitaine-Rempart en Armure Terminator Allarus": "Shield-Captain in Allarus Terminator Armour",
      "Gardes Custodiens": "Custodian Guard",
      "Prosecutors": "Prosecutors",
      "Venatari Custodiens": "Venatari",
      "Vigilators": "Vigilators",
      "Capitaine-Rempart sur Motojet Dawneagle": "Shield-Captain on Dawneagle Jetbike",
      "Champion des Lames": "Blade Champion",
      "Sodalité de Gardes Custodiens": "Custodian Guard",
      "Terminators Aquilon avec gantelets énergétiques solarites": "Aquilon Custodians",
      "Dreadnought Contemptor-Achillus": "Contemptor-Achillus Dreadnought",
      "Dreadnought Contemptor-Galatus": "Contemptor-Galatus Dreadnought",
      "Dreadnought Lourd Telemon": "Telemon Heavy Dreadnought"
    },
    equipmentAliases: {
      "Arme de corps à corps": "Gun Stock",
      "[FW] Venatari lance": "Verutum Lance",
      "Lance-grenades Balistus": "Balistus grenade launcher",
      "Lance de gardien": "Guardian spear",
      "Cri d'Aigle": "Eagle's Scream",
      "Hache du Guetteur": "Watcher's Axe",
      "Bolter": "Boltgun",
      "Crosse": "Gun Stock",
      "Lance-flammes": "Flamer",
      "Lance Verutum": "Verutum Lance",
      "Lame guerrière": "Warblade",
      "Projecteur à Cascade de Neutronium Jumelé": "Twin Neutronium Cascade Projectors",
      "Lanceur de Bolts Spiculus": "Spiculus bolt launcher",
      "Paire de Cestes": "Dual Caestus Fists",
      "Lame de sentinelle": "Sentinel blade",
      "Bouclier Praesidium": "Praesidium Shield",
      "Hache de Castellan": "Castellan axe",
      "Multibolter Ouragan": "Hurricane bolter",
      "Lance d'intercepteur": "Interceptor lance",
      "Espadon d'éxécutrice": "Executioner greatblade",
      "Désolateur Adrathique": "Adrathic Desolator",
      "Ceste": "Caestus Fist",
      "Lanceur à salves": "Salvo launcher",
      "Epées du trésor": "Vaultswords",
      "Combi-destructeur adrathique": "Adrathic Combi-destructor",
      "Gantelet énergétique Solarite": "Solarite Power Gauntlet",
      "Incinérateur Infernus Jumelé": "Twin Infernus Incinerator",
      "Affrelance": "Dreadspear"
    },
    equipmentProfileAliases: {
      "Lance de gardien": ["Lance de gardien - Tir", "Lance de gardien - Mêlée"],
      "Venatari lance": ["Venatari lance - Tir", "Venatari lance - Mêlée"],
      "Lance Verutum": ["Lance Verutum - Tir", "Lance Verutum - Mêlée"],
      "Lame guerrière": ["Lame guerrière - Mêlée", "Lame guerrière - Tir"],
      "Lame de sentinelle": ["Lame de sentinelle - tir", "Lame de sentinelle - mêlée"],
      "Hache de Castellan": ["Hache de Castellan - Tir", "Hache de Castellan - Mêlée"],
      "Epées du trésor": ["Epées du trésor - Victus", "Epées du trésor - Ouraganis", "Epées du trésor - Béhémor"],
      "Affrelance": ["Affrelance - Mêlée", "Affrelance - Tir"]
    }
  },
  "xenos aeldari": {
    unitAliases: {
      "Avatar de Khaine": "Avatar of Khaine",
      "Spirite": "Spiritseer",
      "Gardiens de Choc": "Storm Guardians",
      "Conclave de Psycharques": "Warlock Conclave",
      "Gardiens Défenseurs": "Guardian Defenders",
      "Araignées Spectrales": "Warp Spiders",
      "Guerriers Fantômes": "Wraithblades",
      "Gardes Fantômes": "Wraithguard",
      "Coureurs Mirages": "Shroud Runners",
      "Gardiens du Vent": "Windriders",
      "Grand Prophète Coureur Celeste": "Farseer Skyrunner",
      "Seigneur Fantôme": "Wraithlord"
    },
    modelAliases: {
      "Avatar de Khaine": "Avatar of Khaine",
      "Spirite": "Spiritseer",
      "Gardiens de Choc": "Storm Guardian",
      "Plateforme écailles de serpent": "Serpent's Scale Platform",
      "Conclave de Psycharques": "Warlock",
      "Gardiens Défenseurs": "Guardian Defender",
      "Plate-forme d'Arme Lourde": "Heavy Weapon Platform",
      "Araignées Spectrales": "Warp Spider",
      "Exarque Araignée Spectrale": "Warp Spider Exarch",
      "Guerriers Fantômes": "Wraithblade",
      "Gardes Fantômes": "Wraithguard",
      "Rangers": "Ranger",
      "Coureurs Mirages": "Shroud Runner",
      "Gardiens du Vent": "Windrider",
      "Grand Prophète Coureur Celeste": "Farseer Skyrunner",
      "Seigneur Fantôme": "Wraithlord"
    },
    equipmentAliases: {
      "Mort Hurlante": "The Wailing Doom",
      "Pistolet shuriken": "Shuriken pistol",
      "Bâton sorcier": "Witch staff",
      "Fusil à fusion de Gardien": "Fusion gun",
      "Lance-flammes": "Flamer",
      "Arme de mélée de Gardien": "Close combat weapon",
      "Bouclier Serpent": "Serpent shield",
      "Guerre Mentale": "Mind War",
      "Bâton d'Ulthamar et Lame Sorcière": "The Staff of Ulthamar and witchblade",
      "Le Destructeur": "Destructor",
      "Lance chantante": "Singing Spear",
      "Catapulte shuriken": "Shuriken catapult",
      "Armes de mêlée": "Close combat weapon",
      "File-mort": "Death spinner",
      "Panoplie de Lames énergétiques": "Powerblade array",
      "Épées Spectrales": "Ghostswords",
      "Canon Fantôme": "Wraithcannon",
      "Hache Spectrale": "Ghostaxe",
      "Bouclier de force": "Forceshield",
      "Long fusil de ranger": "Long rifle",
      "Rayonneur laser": "Scatter laser",
      "Canon shuriken": "Shuriken cannon",
      "Arme de corps à corps": "Close combat weapon",
      "Catapultes shuriken jumelées": "Twin shuriken catapult",
      "Tempête Surnaturelle": "Eldritch Storm",
      "Lame sorcière": "Witchblade",
      "Lance-flammes Aeldari": "Flamer",
      "Lance-missiles Aeldari": "Missile launcher",
      "Poings de moelle spectrale": "Wraithbone fists",
      "Sabre spectral": "Ghostglaive",
      "Soeurs Filières": "Brood Twain",
      "Chélicères": "Spider's Fangs",
      "Tranche-Fil": "Weaverender",
      "Pion de Temple Aspect": "Aspect Shrine Token",
      "Lance-missiles": "Missile launcher"
    },
    equipmentProfileAliases: {
      "Lance-missiles": ["Lance-missiles Aeldari - Trait stellaire", "Lance-missiles Aeldari - Eruption solaire"],
      "Lance-missiles Aeldari": ["Lance-missiles Aeldari - Trait stellaire", "Lance-missiles Aeldari - Eruption solaire"],
      "Lance chantante": ["Lance chantante - Tir", "Lance chantante - Mêlée"]
    },
    units: {
      "Araignées Spectrales": {
        unitOptionAliases: {
          "Pion de Temple Aspect": "Aspect Shrine Token"
        }
      }
    }
  },
  "xenos necrons": {
    unitAliases: {
      "Imotekh le Seigneur des Tempêtes": "Imotekh the Stormlord",
      "Seigneur Skorpekh": "Skorpekh Lord",
      "Dépeceurs": "Flayed Ones",
      "Destroyers Ophydiens": "Ophydian Destroyers",
      "Destroyers Skorpekhs": "Skorpekh Destroyers",
      "Factionnaires": "Lychguard",
      "Immortels": "Immortals",
      "Tétrarque": "Overlord",
      "Tétrarque avec linceul de translocalisation": "Overlord with Translocation Shroud",
      "Nuées de Scarabées Canoptek": "Canoptek Scarab Swarms",
      "Destroyers Lokhusts": "Lokhust Destroyers",
      "Seigneur Lokhust": "Lokhust Lord",
      "Destroyers Lourds Lokhusts": "Lokhust Heavy Destroyers",
      "Plasmancien": "Plasmancer",
      "Réanimateur Canoptek": "Canoptek Reanimator"
    },
    modelAliases: {
      "Imotekh le Seigneur des Tempêtes": "Imotekh the Stormlord",
      "Nekrosor Ammentar": "Nekrosor Ammentar",
      "Seigneur Skorpekh": "Skorpekh Lord",
      "Dépeceurs": "Flayed One",
      "Destroyers Ophydiens": "Ophydian Destroyer",
      "Destroyers Skorpekhs": "Skorpekh Destroyer",
      "Factionnaires": "Lychguard",
      "Immortels": "Immortal",
      "Tétrarque": "Overlord",
      "Tétrarque avec linceul de translocalisation": "Overlord with Translocation Shroud",
      "Nuées de Scarabées Canoptek": "Canoptek Scarab Swarm",
      "Destroyers Lokhusts": "Lokhust Destroyer",
      "Seigneur Lokhust": "Lokhust Lord",
      "Destroyers Lourds Lokhusts": "Lokhust Heavy Destroyer",
      "Plasmancien": "Plasmancer",
      "Réanimateur Canoptek": "Canoptek Reanimator"
    },
    equipmentAliases: {
      "Gantelet de Feu": "Gauntlet of Fire",
      "Bâton du Destroyer": "Staff of the Destroyer",
      "Désintégrateurs d'hostiles": "Enmitic disintegrators",
      "Gantelet du Destructeur": "Unmaker Gauntlet",
      "Lame caudale et câbles constricteurs": "Blade tail and whip coils",
      "Générateur de Champ à Négalithe (Aura)": "Nullstone Field Generator (Aura)",
      "Annihilateur d'hostiles": "Enmitic annihilator",
      "Griffe de dépeçage": "Flensing claw",
      "Moissonneuse d'hyperphase": "Hyperphase harvester",
      "Griffes de Dépeceur": "Flayer claws",
      "Armes d'hyperphase ophydiennes": "Ophydian hyperphase weapons",
      "Armes d'hyperphase skorpekhs": "Skorpekh hyperphase weapons",
      "Epée d'hyperphase": "Hyperphase sword",
      "Bouclier à dispersion": "Dispersion Shield",
      "Arbalète à tachyons": "Tachyon arrow",
      "Lame de Tétrarque": "Overlord's blade",
      "Carabine Tesla": "Tesla carbine",
      "Fauchard": "Warscythe",
      "Faux du Néant": "Voidscythe",
      "Orbe de résurrection": "Resurrection Orb",
      "Mandibules": "Feeder mandibles",
      "Canon Gauss": "Gauss cannon",
      "Arme de corps à corps": "Close combat weapon",
      "Lame de Seigneur": "Lord's blade",
      "Exterminateur d'hostiles": "Enmitic exterminator",
      "Lance plasmique": "Plasmic lance",
      "Faisceau atomiseur": "Atomiser beam",
      "Griffes de Réanimateur": "Reanimator's claws",
      "Plasmacyte": "Plasmacyte"
    },
    equipmentProfileAliases: {
      "Bâton du Destroyer": ["Bâton du Destroyer - tir", "Bâton du Destroyer - mêlée"],
      "Lance plasmique": ["Lance plasmique - tir", "Lance plasmique - mêlée"]
    },
    enhancementAliases: {
      "[Phalange d'obéissance] Conquérant éternel": "Eternal Conqueror",
      "[Phalange d'obéissance] Volonté inflexible": "Unflinching Will"
    }
  },
  "chaos death guard": {
    unitAliases: {
      "Seigneur de la Virulence": "Lord of Virulence",
      "Biologus Putréfacteur": "Biologus Putrifier",
      "Intendant": "Tallyman",
      "Marines de la Peste": "Plague Marines",
      "Corrupteur Nidoreux": "Foul Blightspawn",
      "Essaimeur Répugnant": "Malignant Plaguecaster",
      "Rhino du Chaos": "Chaos Rhino",
      "Terminators du Linceul": "Deathshroud Terminators",
      "Seigneur de la Contagion": "Lord of Contagion",
      "Véroleux": "Poxwalkers",
      "Rejeton du Chaos": "Chaos Spawn",
      "Chenillé Crachepeste": "Plagueburst Crawler",
      "Drone fétide avec Lance-peste lourd": "Foetid Bloat-Drone with Heavy Blight Launcher",
      "Délabreur Délétère": "Noxious Blightbringer",
      "Predator Destructor du Chaos": "Chaos Predator Destructor",
      "Profanateur": "Defiler",
      "Semi-chenillé méphitique": "Myphitic Blight-haulers"
    },
    modelAliases: {
      "Seigneur de la Virulence": "Lord of Virulence",
      "Biologus Putréfacteur": "Biologus Putrifier",
      "Intendant": "Tallyman",
      "Champion de la Peste": "Plague Champion",
      "Marine de la Peste": "Plague Marine",
      "Marines de la Peste": "Plague Marine",
      "Corrupteur Nidoreux": "Foul Blightspawn",
      "Essaimeur Répugnant": "Malignant Plaguecaster",
      "Terminators du Linceul": "Deathshroud Terminator",
      "Champion du Linceul": "Deathshroud Champion",
      "Seigneur de la Contagion": "Lord of Contagion",
      "Véroleux": "Poxwalker",
      "Rejeton du Chaos": "Chaos Spawn",
      "Chenillé Crachepeste": "Plagueburst Crawler",
      "Drone fétide avec Lance-peste lourd": "Foetid Bloat-Drone with Heavy Blight Launcher",
      "Rhino du Chaos": "Chaos Rhino",
      "Délabreur Délétère": "Noxious Blightbringer",
      "Predator Destructor du Chaos": "Chaos Predator Destructor",
      "Profanateur": "Defiler",
      "Semi-chenillé méphitique": "Myphitic Blight-hauler"
    },
    equipmentAliases: {
      "Arme improvisée": "Improvised weapon",
      "Hideuses Mutations": "Hideous mutations",
      "Chenilles blindées": "Armoured tracks",
      "Canon Entropie": "Entropy cannon",
      "Mortier Crachepeste": "Plagueburst mortar",
      "Sulfateuse": "Heavy slugger",
      "Lance-peste lourd": "Heavy blight launcher",
      "Sonde de la Peste": "Plague probe",
      "Faucheuse d'Hommes": "Manreaper",
      "Gantelet Gicle-peste": "Plaguespurt gauntlet",
      "Lame de la Peste": "Manreaper",
      "Couteaux de la Peste": "Plague knives",
      "Couteau de la Peste": "Plague knives",
      "Fusil à plasma": "Plasma gun",
      "Fuseur": "Meltagun",
      "Arme lourde de la Peste": "Heavy plague weapon",
      "Armes buboniques": "Bubotic weapons",
      "Gerbe-peste": "Plague spewer",
      "Lance-peste": "Blight launcher",
      "Pistolet Injector": "Injector pistol",
      "Hyper grenades buboniques": "Hyper blight grenades",
      "Pistolet à plasma": "Plasma pistol",
      "Arme de corps à corps": "Close combat weapon",
      "Lance à Peste": "Plague sprayer",
      "Pistolet bolter": "Bolt pistol",
      "Combi-Bolter de la Peste": "Combi-bolter",
      "Combi-Bolter supp.": "Combi-bolter",
      "Lanceur Havoc": "Havoc launcher",
      "Bâton corrompu": "Corrupted staff",
      "Vent de la Peste": "Plague Wind",
      "Giclée de bile": "Bile spurt",
      "Gueule grinçante": "Gnashing maw",
      "Multi-fuseur": "Multi-melta",
      "Lance-missiles": "Missile launcher",
      "Gantelet Gicle-peste supplémentaire": "Plaguespurt gauntlet",
      "Icône du Désespoir (Aura)": "Icon of Despair (Aura)",
      "Combi-Bolter de la Peste additionnel": "Combi-bolter",
      "Cloche de Malepeste": "Cursed plague bell",
      "Autocanon Predator": "Predator autocannon",
      "Bolter lourd de la Peste": "Heavy bolter",
      "Canon Excruciator": "Excruciator cannon",
      "Conflagrateur lourd": "Heavy baleflamer",
      "Obusier Hades": "Hades battle cannon",
      "Pinces cisailleuses": "Shearing claws",
      "Electrofléau": "Electroscourge"
    },
    equipmentProfileAliases: {
      "Lance-missiles": ["Lance-missiles - Frag", "Lance-missiles - Krak"]
    },
    units: {
      "Marines de la Peste": {
        unitEquipmentAssignments: {
          "Armes buboniques": "Plague Marine"
        }
      }
    }
  }
};

function plainRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function mergeRecords(...values) {
  return Object.assign({}, ...values.map(plainRecord));
}

// Alias keys are user-facing ALN labels, so differences in accents, case,
// apostrophes and punctuation must not silently disable an otherwise valid map.
function lookupAlias(record, sourceName) {
  const aliases = plainRecord(record);
  if (Object.prototype.hasOwnProperty.call(aliases, sourceName)) return aliases[sourceName];
  const key = normalizeCatalogueName(sourceName);
  if (!key) return undefined;
  const matches = Object.entries(aliases).filter(([alias]) => normalizeCatalogueName(alias) === key);
  const targets = new Set(matches.map(([, value]) => normalizeCatalogueName(value)));
  if (targets.size > 1) {
    throw new Error('Ambiguous alias configuration for "' + sourceName + '". Multiple normalized aliases point to different catalogue entries.');
  }
  return matches.length ? matches[0][1] : undefined;
}

function collectOptionNames(model) {
  const names = new Map();
  for (const option of model?.directOptions || []) names.set(option.entryId, option.name);
  function visit(groups) {
    for (const group of groups || []) {
      for (const option of group.options || []) names.set(option.entryId, option.name);
      visit(group.selectionGroups || []);
    }
  }
  visit(model?.selectionGroups || []);
  return names;
}

function resolveAlnCatalogueUnits(data, pack, config = {}) {
  if (!data || !Array.isArray(data.units) || data.units.length === 0) {
    throw new Error("The ALN list does not contain any units to resolve.");
  }
  if (!pack?.rootCatalogue || !Array.isArray(pack.catalogues) || !pack?.gameSystem) {
    throw new Error("A complete imported catalogue pack is required.");
  }

  const suppliedSettings = plainRecord(config);
  const defaults = plainRecord(DEFAULT_FACTION_ALIASES[normalizeCatalogueName(pack.rootCatalogue.name)]);
  // Ship verified ALN-to-catalogue aliases with the faction resolver while
  // allowing a caller's explicit mappings to override them.
  const settings = {
    ...defaults,
    ...suppliedSettings,
    unitAliases: mergeRecords(defaults.unitAliases, suppliedSettings.unitAliases),
    modelAliases: mergeRecords(defaults.modelAliases, suppliedSettings.modelAliases),
    equipmentAliases: mergeRecords(defaults.equipmentAliases, suppliedSettings.equipmentAliases),
    equipmentProfileAliases: mergeRecords(defaults.equipmentProfileAliases, suppliedSettings.equipmentProfileAliases),
    enhancementAliases: mergeRecords(defaults.enhancementAliases, suppliedSettings.enhancementAliases),
    units: mergeRecords(defaults.units, suppliedSettings.units)
  };
  // Nested model/wargear links may target entries owned by the selected root
  // faction catalogue itself, so every resolver receives the complete pack.
  const catalogueContext = [
    pack.rootCatalogue,
    ...(pack.catalogues || []).filter(catalogue => catalogue.id !== pack.rootCatalogue.id)
  ];
  const catalogueEntryIndex = buildCatalogueEntryIndex(catalogueContext);
  const unitAliases = plainRecord(settings.unitAliases);
  const scopedUnits = plainRecord(settings.units);
  const resolvedUnits = [];
  const reports = [];
  const issues = [];

  for (const alnUnit of data.units) {
    const sourceName = String(alnUnit.sourceName || alnUnit.name || "").trim();
    const unitName = String(alnUnit.name || sourceName).trim();
    const catalogueUnitName = String(
      lookupAlias(unitAliases, sourceName) || lookupAlias(unitAliases, unitName) || unitName
    ).trim();
    const scoped = plainRecord(scopedUnits[sourceName] || scopedUnits[unitName]);

    const resolvedEntry = resolveTopLevelEntry(
      pack.rootCatalogue,
      catalogueContext,
      catalogueUnitName,
      alnUnit,
      pack.topLevelCatalogues,
      catalogueEntryIndex
    );
    if (!resolvedEntry) {
      const issue = {
        code: "unit_not_found",
        unit: unitName,
        catalogueUnitName,
        message: "No unique top-level catalogue entry matches this ALN unit."
      };
      issues.push(issue);
      reports.push({ unit: unitName, catalogueUnitName, matched: false, issues: [issue] });
      continue;
    }

    const matchedCatalogueUnitName = resolvedEntry.name || catalogueUnitName;
    const models = resolveModelEntries(
      resolvedEntry.entryId,
      resolvedEntry.target,
      catalogueContext,
      catalogueEntryIndex
    );
    if (!models.length) {
      const issue = {
        code: "models_not_found",
        unit: unitName,
        catalogueUnitName: matchedCatalogueUnitName,
        message: "The catalogue entry contains no resolvable model selections."
      };
      issues.push(issue);
      reports.push({ unit: unitName, catalogueUnitName: matchedCatalogueUnitName, matched: true, ready: false, issues: [issue] });
      continue;
    }

    const loadout = resolveAlnModelLoadout(models, alnUnit, {
      modelAliases: mergeRecords(settings.modelAliases, scoped.modelAliases),
      equipmentAliases: mergeRecords(settings.equipmentAliases, scoped.equipmentAliases),
      equipmentProfileAliases: mergeRecords(settings.equipmentProfileAliases, scoped.equipmentProfileAliases),
      unitEquipmentAssignments: plainRecord(scoped.unitEquipmentAssignments),
      modelCompositionAliases: plainRecord(scoped.modelCompositionAliases)
    });

    // Enhancements are selected through the catalogue too. Resolve each named
    // enhancement against the actual model options and accept it only when one
    // and only one model in the ALN unit can own that selection.
    const enhancementAliases = mergeRecords(settings.enhancementAliases, scoped.enhancementAliases);
    const enhancementWarnings = [];
    const unresolvedEnhancements = [];
    for (const rawEnhancement of alnUnit.enhancements || []) {
      const enhancementName = String(rawEnhancement || "").trim();
      if (!enhancementName) continue;

      const matchedModels = [];
      const ambiguousModels = [];
      for (const record of loadout.models) {
        const match = matchModelEquipmentOptions(
          record.model,
          [{ name: enhancementName, count: 1 }],
          enhancementAliases
        );
        if (match.matches.length === 1 && !match.unmatched.length && !match.ambiguous.length) {
          matchedModels.push({ record, option: match.matches[0].option });
        } else if (match.ambiguous.length) {
          ambiguousModels.push(record.model.name);
        }
      }

      if (matchedModels.length === 1 && ambiguousModels.length === 0) {
        const { record, option } = matchedModels[0];
        if (!record.selectedOptionIds.includes(option.entryId)) {
          record.selectedOptionIds.push(option.entryId);
          record.selectedOptionCounts[option.entryId] =
            (record.selectedOptionCounts[option.entryId] || 0) + 1;
        } else {
          enhancementWarnings.push({
            code: "duplicate_enhancement",
            unit: unitName,
            enhancement: enhancementName,
            model: record.model.name,
            message: "The enhancement is already selected through another ALN equipment field."
          });
        }
      } else if (matchedModels.length > 1 || ambiguousModels.length > 0) {
        unresolvedEnhancements.push(enhancementName);
        enhancementWarnings.push({
          code: "ambiguous_enhancement",
          unit: unitName,
          enhancement: enhancementName,
          candidateModels: [
            ...matchedModels.map(item => item.record.model.name),
            ...ambiguousModels
          ],
          message: "The enhancement matches more than one possible model or catalogue option."
        });
      } else {
        unresolvedEnhancements.push(enhancementName);
        enhancementWarnings.push({
          code: "unmatched_enhancement",
          unit: unitName,
          enhancement: enhancementName,
          message: "No model in this unit exposes a matching catalogue enhancement option."
        });
      }
    }

    loadout.unresolvedEnhancements = [...new Set(unresolvedEnhancements)];
    loadout.enhancementWarnings = enhancementWarnings;
    const unitIssues = [];
    const displayIssues = [...enhancementWarnings];
    if (!loadout.ready) {
      if (loadout.unresolvedModels.length) {
        unitIssues.push({
          code: "unresolved_models",
          unit: unitName,
          details: loadout.unresolvedModels
        });
      }
      if (loadout.unmatchedEquipment.length) {
        unitIssues.push({
          code: "unmatched_equipment",
          unit: unitName,
          details: loadout.unmatchedEquipment
        });
      }
      if (loadout.ambiguousEquipment.length) {
        unitIssues.push({
          code: "ambiguous_equipment",
          unit: unitName,
          details: loadout.ambiguousEquipment
        });
      }
      if (loadout.warnings.length) {
        unitIssues.push({
          code: "catalogue_constraints_or_warnings",
          unit: unitName,
          details: loadout.warnings
        });
      }
      if (!unitIssues.length) {
        unitIssues.push({
          code: "loadout_not_ready",
          unit: unitName,
          message: "The catalogue resolver did not mark this loadout as safe to export."
        });
      }
    }

    const warlordWarnings = [];
    if (alnUnit.isWarlord) {
      const matchedWarlordModels = [];
      const ambiguousWarlordModels = [];
      for (const record of loadout.models) {
        const match = matchModelEquipmentOptions(record.model, [{ name: "Warlord", count: 1 }], {});
        if (match.matches.length === 1 && !match.unmatched.length && !match.ambiguous.length) {
          matchedWarlordModels.push({ record, option: match.matches[0].option });
        } else if (match.ambiguous.length) {
          ambiguousWarlordModels.push(record.model.name);
        }
      }
      if (matchedWarlordModels.length === 1 && ambiguousWarlordModels.length === 0) {
        const { record, option } = matchedWarlordModels[0];
        if (!record.selectedOptionIds.includes(option.entryId)) {
          record.selectedOptionIds.push(option.entryId);
          record.selectedOptionCounts[option.entryId] =
            (record.selectedOptionCounts[option.entryId] || 0) + 1;
        }
      } else {
        const issue = {
          code: ambiguousWarlordModels.length || matchedWarlordModels.length > 1
            ? "ambiguous_warlord"
            : "unmatched_warlord",
          unit: unitName,
          candidateModels: [
            ...matchedWarlordModels.map(item => item.record.model.name),
            ...ambiguousWarlordModels
          ],
          message: "The ALN Warlord marker does not resolve to exactly one catalogue model with a Warlord selection."
        };
        warlordWarnings.push(issue);
        displayIssues.push(issue);
        unitIssues.push(issue);
      }
    }

    const optionNames = new Map();
    for (const model of models) {
      for (const [id, name] of collectOptionNames(model)) optionNames.set(id, name);
    }
    const modelReport = loadout.models.map(record => ({
      name: record.model.name,
      count: record.number,
      equipment: record.selectedOptionIds.map(id => ({
        entryId: id,
        name: optionNames.get(id) || id,
        count: record.selectedOptionCounts[id] || 1
      }))
    }));

    const ready = unitIssues.length === 0 && loadout.ready;
    reports.push({
      unit: unitName,
      catalogueUnitName: matchedCatalogueUnitName,
      matched: true,
      ready,
      models: modelReport,
      enhancements: {
        importedAsCatalogueSelections: (alnUnit.enhancements || []).length - loadout.unresolvedEnhancements.length,
        preservedAsNotes: loadout.unresolvedEnhancements
      },
      warnings: [...enhancementWarnings, ...warlordWarnings],
      issues: [...displayIssues, ...unitIssues]
    });

    if (ready) {
      resolvedUnits.push({ alnUnit, resolvedEntry, loadout });
    } else {
      issues.push(...unitIssues);
    }
  }

  return {
    ready: issues.length === 0 && resolvedUnits.length === data.units.length,
    resolvedUnits,
    reports,
    issues
  };
}

module.exports = { resolveAlnCatalogueUnits };
