// Verified French ALN labels mapped to the pinned English catalogue vocabulary.
// Keep these mappings explicit: unresolved or ambiguous equipment must still fail closed.
const { normalizeCatalogueName } = require("./catalogue-resolver");

const DEFAULT_FACTION_ALIASES = {
  "imperium adepta sororitas": {
    unitAliases: {
      "Chanoinesse": "Canoness",
      "Hospitalière": "Hospitaller",
      "Escouade Retributor": "Retributor Squad",
      "Escouade Zéphyrine": "Zephyrim Squad",
      "Sainte Célestine": "Saint Celestine"
    },
    modelAliases: {
      "Sœur Supérieure": "Sister Superior",
      "Escouade de Soeurs de Bataille": "Battle Sister",
      "Sacro-Sainte Supérieure": "Sacresant Superior",
      "Célestes Sacro-saintes": "Celestian Sacresant",
      "Séraphine Supérieure": "Seraphim Superior",
      "Escouade Séraphine": "Seraphim",
      "Chanoinesse": "Canoness",
      "Chanoinesse à réacteur dorsal": "Canoness with Jump Pack",
      "Hospitalière": "Hospitaller",
      "Retributor Supérieure": "Retributor Superior",
      "Escouade Retributor": "Retributor",
      "Zéphyrine Supérieure": "Zephyrim Superior",
      "Escouade Zéphyrine": "Zephyrim",
      "Célestine": "Celestine",
      "Geminae Superia": "Geminae Superia"
    },
    equipmentAliases: {
      "Bolter": "Boltgun",
      "Pistolet bolter": "Bolt pistol",
      "Décharge Psychique": "Psychic Blast",
      "Marteau tueur de Démons Némésis": "Nemesis daemon hammer",
      "Psyber-aigle Glovodéen": "Glovodan Psyber-eagle",
      "Arme de corps à corps": "Close combat weapon",
      "Armes de corps à corps": "Close combat weapon",
      "Arme énergétique": "Power weapon",
      "Épée énergétique": "Power weapon",
      "Epée énergétique": "Power weapon",
      "Masse sanctifiée": "Hallowed mace",
      "Lance-flammes du Ministorum": "Ministorum flamer",
      "Lance-flammes lourd du Ministorum": "Ministorum heavy flamer",
      "Lance-flammes léger du Ministorum": "Ministorum hand flamer",
      "Bolter lourd": "Heavy bolter",
      "Bolter storm d'Artificier": "Artificer-crafted storm bolter",
      "Bolter condemnor": "Condemnor boltgun",
      "Multi-fuseur": "Multi-melta",
      "Fouets Neuraux": "Neural whips",
      "Arco-fléaux": "Arco-flails",
      "Eviscerator de Pénitent": "Penitent eviscerator",
      "Hallebarde consacrée": "Blessed halberd",
      "Sceptre d'office": "Rod of Office",
      "Outils Chirurgicaux": "Chirurgeon's tools",
      "Lance d'Illumination": "Lance of Illumination",
      "Lance-missiles Parangon": "Paragon missile launcher",
      "La Lame Ardente": "The Ardent Blade"
    },
    equipmentProfileAliases: {
      "Lance d'Illumination": [
        "➤ Lance of Illumination - Strike",
        "➤ Lance of Illumination - Sweep"
      ],
      "Lance-missiles Parangon": [
        "➤ Paragon missile launcher - Prioris",
        "➤ Paragon missile launcher - Sanctorum"
      ],
      "La Lame Ardente": [
        "➤ The Ardent Blade - Ranged",
        "➤ The Ardent Blade - Melee"
      ]
    },
    units: {
      "Célestes Sacro-saintes": {
        unitEquipmentAssignments: {
          "Pistolet bolter": "Celestian Sacresant",
          "Masse sanctifiée": "Celestian Sacresant"
        }
      },
      "Escouade de Soeurs de Bataille": {
        unitEquipmentAssignments: {
          "Bolter": "Battle Sister",
          "Pistolet bolter": "Battle Sister",
          "Arme de corps à corps": "Battle Sister"
        }
      },
      "Escouade Séraphine": {
        unitEquipmentAssignments: {
          "Arme de corps à corps": "Seraphim"
        }
      }
    }
  },
  "imperium astra militarum": {
    unitAliases: {
      "Fantômes de Gaunt": "Gaunt's Ghosts",
      "Commandant de Leman Russ": "Leman Russ Commander",
      "Commandant de Rogal Dorn": "Rogal Dorn Commander",
      "Psyker Primaris": "Primaris Psyker",
      "Taurox Primus": "Taurox Prime",
      "Troupes de Choc Cadiennes": "Cadian Shock Troops",
      "Escouade d'état-major du Militarum Tempestus": "Militarum Tempestus Command Squad",
      "Pupilles du Tempestus": "Tempestus Scions",
      "Sapeurs de Krieg": "Krieg Combat Engineers"
    },
    modelAliases: {
      "Colonel Colm Corbec": "Colm Corbec",
      "Colonel-Commisaire Ibram Gaunt": "Ibram Gaunt",
      "Maitre sniper Hlaine Larkin": "Hlaine Larkin",
      "Major Elim Rawne": "Elim Rawne",
      "Sergent scout Dan Mkoll": "Oan Mkoll",
      "Soldat Bragg \"Essaye encore\"": "'Try Again' Bragg",
      "Commandant de Leman Russ": "Leman Russ Commander",
      "Commandant de Rogal Dorn": "Rogal Dorn Commander",
      "Psyker Primaris": "Primaris Psyker",
      "Taurox Primus": "Taurox Prime",
      "Sergent de Choc": "Shock Trooper Sergeant",
      "Troupes de Choc Cadiennes": "Shock Trooper",
      "Fils du Tempestus": "Tempestus Scion",
      "Pupilles du Tempestus": "Tempestus Scion",
      "Tempestor Primus": "Tempestor Prime",
      "Tempestor": "Tempestor",
      "Maître du Guet Ingénieur": "Krieg Engineer Watchmaster",
      "Sapeurs de Krieg": "Krieg Combat Engineer"
    },
    equipmentAliases: {
      "Canon laser": "Lascannon",
      "Autocanon Exterminator": "Exterminator autocannon",
      "Bolter lourd": "Heavy bolter",
      "Missile traqueur": "Hunter-killer missile",
      "Mitrailleuse": "Heavy stubber",
      "Chenilles blindées": "Armoured tracks",
      "Autocanon Coaxial": "Coaxial autocannon",
      "Canon Opressor": "Oppressor cannon",
      "Canon Pulveriser": "Pulveriser cannon",
      "Fuseur": "Meltagun",
      "Multi-fuseur": "Multi-melta",
      "Masse de Taurogryn": "Bullgryn maul",
      "Bouclier de Brute": "Brute Shield",
      "Fusil laser": "Lasgun",
      "Fusil à plasma": "Plasma gun",
      "Arme de corps à corps": "Close combat weapon",
      "Emetteur vox": "Vox-caster",
      "Pistolet bolter": "Bolt pistol",
      "Dague du Tempestus": "Tempestus dagger",
      "Fusil radiant à salves": "Hot-shot volley gun",
      "Lance-flammes": "Flamer",
      "Pistolet laser": "Laspistol",
      "Arme de Force": "Force weapon",
      "Maelstrom Psychique": "Psychic Maelstrom",
      "Canon Gatling Taurox": "Taurox gatling cannon",
      "Bolter Storm": "Storm bolter",
      "Autocanon jumelé": "Twin autocannon",
      "Epée tronçonneuse": "Chainsword",
      "Épée tronçonneuse": "Chainsword",
      "Arme énergétique": "Power weapon"
    },
    units: {
      "Escouade d'état-major du Militarum Tempestus": {
        equipmentAliases: {
          "Sceptre de commandement": "Command Rod",
          "Medipac": "Medi-pack",
          "Pistolet Radiant Laser": "Hot-shot laspistol"
        },
        unitEquipmentAssignments: {
          "Medipac": "Tempestus Scion",
          "Pistolet Radiant Laser": "Tempestus Scion"
        }
      },
      "Pupilles du Tempestus": {
        equipmentAliases: {
          "Pistolet à plasma": "Plasma pistol",
          "Fusil radiant laser": "Hot-shot lasgun",
          "Fuseur": "Meltagun",
          "Fusil à plasma": "Plasma gun",
          "Pistolet Radiant Laser": "Hot-shot laspistol",
          "Arme de corps à corps": "Close combat weapon",
          "Emetteur vox": "Vox-caster"
        },
        equipmentProfileAliases: {
          "Pistolet à plasma": [
            "Pistolet à plasma - Standard",
            "Pistolet à plasma - Surcharge"
          ],
          "Fusil à plasma": [
            "Fusil à plasma - Standard",
            "Fusil à plasma - Surcharge"
          ]
        },
        unitEquipmentAssignments: {
          "Fusil radiant laser": "Tempestus Scion",
          "Fuseur": "Tempestus Scion",
          "Fusil à plasma": "Tempestus Scion",
          "Pistolet Radiant Laser": "Tempestus Scion",
          "Arme de corps à corps": "Tempestus Scion",
          "Emetteur vox": "Tempestus Scion"
        }
      },
      "Sapeurs de Krieg": {
        equipmentAliases: {
          "Lance-flammes léger": "Flamer",
          "Pistolet mitrailleur": "Autopistol",
          "Fusil à pompe de combat": "Combat shotgun",
          "Mine Télécommandée": "Remote Mine"
        },
        unitEquipmentAssignments: {
          "Pistolet mitrailleur": "Krieg Combat Engineer",
          "Fusil à pompe de combat": "Krieg Combat Engineer",
          "Lance-flammes": "Krieg Combat Engineer",
          "Arme de corps à corps": "Krieg Combat Engineer",
          "Mine Télécommandée": "Krieg Combat Engineer"
        }
      },
      "Psyker Primaris": {
        equipmentAliases: {
          "Maelstrom Psychique": "Psychic Maelstrom",
          "Pistolet laser": "Laspistol",
          "Arme de Force": "Force weapon"
        }
      },
      "Troupes de Choc Cadiennes": {
        equipmentAliases: {
          "Fusil d'assaut de sergent": "Sergeant's autogun",
          "Epée tronçonneuse": "Chainsword"
        }
      }
    }
  },
"imperium adeptus mechanicus": {
    unitAliases: {
      "Patrouilleurs Skitarii": "Skitarii Vanguard",
      "Rangers Skitarii": "Skitarii Rangers",
      "Technoarchéologue": "Technoarcheologist",
      "Brècheurs Kataphron": "Kataphron Breachers",
      "Technoprêtre Manipulus": "Tech-Priest Manipulus",
      "Destructeurs Kataphron": "Kataphron Destroyers",
      "Désintégrateur Skorpius": "Skorpius Disintegrator",
      "Ferro-échassiers Ballistarii": "Ironstrider Ballistarii",
      "Onagre des Dunes": "Onager Dunecrawler",
      "Robots Kastelan": "Kastelan Robots",
      "Compilateur Cybernétique": "Cybernetica Datasmith"
    },
    modelAliases: {
      "Patrouilleurs Skitarii": "Skitarii Vanguard",
      "Vanguard Alpha": "Skitarii Vanguard Alpha",
      "Rangers Skitarii": "Skitarii Ranger",
      "Ranger Alpha": "Skitarii Ranger Alpha",
      "Technoarchéologue": "Technoarcheologist",
      "Brècheurs Kataphron": "Kataphron Breacher",
      "Technoprêtre Manipulus": "Tech-Priest Manipulus",
      "Destructeurs Kataphron": "Kataphron Destroyer",
      "Désintégrateur Skorpius": "Skorpius Disintegrator",
      "Ferro-échassiers Ballistarii": "Ironstrider Ballistarii",
      "Onagre des Dunes": "Onager Dunecrawler",
      "Robots Kastelan": "Kastelan Robot",
      "Compilateur Cybernétique": "Cybernetica Datasmith"
    },
    enhancementAliases: {
      "[Cohorte d'Eradication] Amplificateur de Sceau Martial": "Martial Signatum Amplificator",
      "[Cohorte Cybernetica] Nécromécanicien": "Necromechanic"
    },
    units: {
      "Thulia Ghuld": {
        equipmentAliases: {
          "Résonateur à conversion de classe Jericho": "Jericho-class conversion resonator",
          "Bâton de la forge Guerrière": "Rod of the War Forge"
        },
        equipmentProfileAliases: {
          "Résonateur à conversion de classe Jericho": [
            "Résonateur à conversion de classe Jericho - Impact titanesque",
            "Résonateur à conversion de classe Jericho - Onde de choc"
          ],
          "Bâton de la forge Guerrière": [
            "Bâton de la forge Guerrière - Frappe",
            "Bâton de la forge Guerrière - Balayage"
          ]
        }
      },
      "Patrouilleurs Skitarii": {
        equipmentAliases: {
          "Carabine à radium": "Radium carbine",
          "Arquebuse Transuranique": "Transuranic arquebus",
          "Electrofusil": "Arc rifle",
          "Tromblon à Plasma": "Plasma caliver",
          "Arme de corps à corps": "Close combat weapon"
        },
        equipmentProfileAliases: {
          "Tromblon à Plasma": [
            "Tromblon à Plasma - Standard",
            "Tromblon à Plasma - Surcharge"
          ]
        }
      },
      "Rangers Skitarii": {
        unitEquipmentAssignments: {
          "Fusil Galvanique": "Skitarii Ranger",
          "Arme de corps à corps": "Skitarii Ranger"
        },
        equipmentAliases: {
          "Fusil Galvanique": "Galvanic rifle",
          "Arquebuse Transuranique": "Transuranic arquebus",
          "Electrofusil": "Arc rifle",
          "Tromblon à Plasma": "Plasma caliver",
          "Arme de corps à corps": "Close combat weapon",
          "Omnispex": "Omnispex",
          "Pistolet du Mechanicus": "Mechanicus pistol",
          "Arme de mêlée d'Alpha": "Alpha combat weapon"
        },
        equipmentProfileAliases: {
          "Tromblon à Plasma": [
            "Tromblon à Plasma - Standard",
            "Tromblon à Plasma - Surcharge"
          ]
        }
      },
      "Technoarchéologue": {
        equipmentAliases: {
          "Pistolet du Mechanicus": "Mechanicus pistol",
          "Servo-pince à électrode": "Servo-arc claw"
        }
      },
      "Brècheurs Kataphron": {
        equipmentAliases: {
          "Electrofusil lourd": "Heavy arc rifle",
          "Pince hydraulique": "Hydraulic claw"
        }
      },
      "Technoprêtre Manipulus": {
        equipmentAliases: {
          "Lance Magnarail": "Magnarail lance",
          "Bâton de l'Omnimessie": "Omnissian staff"
        }
      },
      "Destructeurs Kataphron": {
        equipmentAliases: {
          "Eclateur à phosphore": "Phosphor blaster",
          "Couleuvrine à plasma": "Kataphron plasma culverin",
          "Lance-flammes Cognis": "Cognis flamer",
          "Arme de corps à corps": "Close combat weapon"
        },
        equipmentProfileAliases: {
          "Couleuvrine à plasma": [
            "Couleuvrine à plasma - Standard",
            "Couleuvrine à plasma - Surcharge"
          ]
        }
      },
      "Désintégrateur Skorpius": {
        equipmentAliases: {
          "Mitrailleuse Cognis": "Cognis heavy stubber",
          "Lance-missiles Disruptor": "Disruptor missile launcher",
          "Canon Ferrumite": "Ferrumite cannon",
          "Coque blindée": "Armoured hull"
        }
      },
      "Ferro-échassiers Ballistarii": {
        equipmentAliases: {
          "Autocanon Cognis jumelé": "Twin cognis autocannon",
          "Pieds de Ferro-échassier": "Ironstrider feet"
        }
      },
      "Onagre des Dunes": {
        equipmentAliases: {
          "Eclateur à Phosphore Lourd Onagre Jumelé": "Twin Onager heavy phosphor blaster",
          "Mitrailleuse Cognis": "Cognis heavy stubber",
          "Pattes d'Onagre des dunes": "Dunecrawler legs",
          "Datacâble à large spectre": "Broad spectrum data-tether"
        }
      },
      "Robots Kastelan": {
        equipmentAliases: {
          "Crémateur Incendine": "Incendine combustor",
          "Paire de poings de Kastelan": "Twin Kastelan fist"
        }
      },
      "Compilateur Cybernétique": {
        equipmentAliases: {
          "Pistolet du Mechanicus": "Mechanicus pistol",
          "Gantelet énergétique": "Power fist"
        }
      }
    }
  },
  "imperium imperial knights": {
    unitAliases: {
      "Chevalier Castellan": "Knight Castellan",
      "Chevalier Cerastus Lancier": "Cerastus Knight Lancer",
      "Chevalier Destrier": "Knight Destrier",
      "Armigère Hastaire": "Armiger Warglaive",
      "Armigère Helvérien": "Armiger Helverin"
    },
    modelAliases: {
      "Chevalier Castellan": "Knight Castellan",
      "Chevalier Cerastus Lancier": "Cerastus Knight Lancer",
      "Chevalier Destrier": "Knight Destrier",
      "Armigère Hastaire": "Armiger Warglaive",
      "Armigère Helvérien": "Armiger Helverin"
    },
    equipmentAliases: {
      "Fuseur jumelé": "Twin meltagun",
      "Lance-missiles Shieldbreaker": "Shieldbreaker missile launcher",
      "Canon Siegebreaker jumelé": "Twin siegebreaker cannon",
      "Décimateur Plasma": "Plasma decimator",
      "Lance Volcano": "Volcano lance",
      "Pieds titanesques": "Titanic feet",
      "Cerastus shock lance": "Cerastus shock lance",
      "Bombarde frag": "Frag bombard",
      "Canon gatling châtieur": "Chastiser gatling cannon",
      "Mitrailleuse Questoris": "Questoris heavy stubber",
      "Lance thermique": "Thermal spear",
      "Fuseur": "Meltagun",
      "Bitronçonneur Reaper": "Reaper chain-cleaver",
      "Autocanon Armigère": "Armiger autocannon",
      "Pieds blindés": "Armoured feet"
    },
    equipmentProfileAliases: {
      "Décimateur Plasma": [
        "Décimateur Plasma - Standard",
        "Décimateur Plasma - Surcharge"
      ],
      "Bitronçonneur Reaper": [
        "Bitronçonneur Reaper - Frappe",
        "Bitronçonneur Reaper - Balayage"
      ]
    },
    units: {
      "Chevalier Castellan": {
        enhancementAliases: {
          "[Briseurs d'Ennemis Dominus] Autochargeurs archéotechnologiques": "Archeotech Autoloaders"
        }
      }
    }
  },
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
      "Coque blindée": "Armoured hull",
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
      "Pion de Temple Aspect": "Aspect Shrine Token",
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
      "Lance-missiles": "Missile launcher"
    },
    equipmentProfileAliases: {
      "Lance-missiles": ["Lance-missiles Aeldari - Trait stellaire", "Lance-missiles Aeldari - Eruption solaire"],
      "Lance-missiles Aeldari": ["Lance-missiles Aeldari - Trait stellaire", "Lance-missiles Aeldari - Eruption solaire"],
      "Lance chantante": ["Lance chantante - Tir", "Lance chantante - Mêlée"]
    },
    enhancementAliases: {
      "[Conclave Spectral] Sceptre de Kurnos": "Stave of Kurnous"
    },
    units: {
      "Gardiens Défenseurs": {
        unitEquipmentAssignments: {
          "Arme de corps à corps": "Guardian Defender"
        }
      }
    }
  },
  "xenos drukhari": {
    unitAliases: {
      "Dame Malys": "Lady Malys",
      "Archonte": "Archon",
      "Guerriers Kabalites": "Kabalite Warriors",
      "Saccageur": "Raider",
      "Ravageur": "Ravager",
      "Fléaux avec armes lourdes": "Scourges with Heavy Weapons",
      "Incubes": "Incubi",
      "Mandragores": "Mandrakes",
      "Cérastes": "Wyches",
      "Succube": "Succubus",
      "Lelith Hesperax": "Lelith Hesperax",
      "Gorgones": "Wracks",
      "Hémoncule": "Haemonculus",
      "Ecumeurs": "Reavers",
      "Hellions": "Hellions"
    },
    modelAliases: {
      "Dame Malys": "Lady Malys",
      "Archonte": "Archon",
      "Succube": "Succubus",
      "Hémoncule": "Haemonculus",
      "Saccageur": "Raider",
      "Ravageur": "Ravager"
    },
    units: {
      "Dame Malys": {
        equipmentAliases: {
          "Eventail Rasoir": "Razor fan",
          "Lame de la Dame": "Lady's Blade"
        }
      },
      "Archonte": {
        equipmentAliases: {
          "Pistolet éclateur": "Splinter pistol",
          "Lame dessicante": "Huskblade",
          "Générateur d'Ombre": "Shadowfield"
        }
      },
      "Guerriers Kabalites": {
        modelAliases: {
          "Guerriers Kabalites": "Kabalite Warrior"
        },
        unitEquipmentAssignments: {
          "Fusil éclateur": "Kabalite Warrior",
          "Arme de corps à corps": "Kabalite Warrior"
        },
        equipmentAliases: {
          "Fusil éclateur": "Splinter rifle",
          "Canon éclateur": "Splinter cannon",
          "Disloqueur": "Blaster",
          "Lacérateur": "Shredder",
          "Lance de Ténèbres": "Dark lance",
          "Arme de corps à corps": "Close combat weapon",
          "Pistolet disloqueur": "Blast pistol",
          "Arme énergétique": "Power weapon",
          "Lance-grenades phantasme": "Phantasm Grenade Launcher"
        }
      },
      "Saccageur": {
        equipmentAliases: {
          "Lance de Ténèbres": "Dark lance",
          "Ailerons acérés": "Bladevanes and chainsnares"
        }
      },
      "Venom": {
        equipmentAliases: {
          "Canon éclateur": "Splinter cannon",
          "Ailerons acérés": "Bladevanes"
        }
      },
      "Fléaux avec armes lourdes": {
        modelAliases: {
          "Fléaux avec armes lourdes": "Scourge"
        },
        unitEquipmentAssignments: {
          "Arme de corps à corps": "Scourge"
        },
        equipmentAliases: {
          "Lance de Ténèbres": "Dark lance",
          "Arme de corps à corps": "Close combat weapon",
          "Pistolet disloqueur": "Blast pistol",
          "Arme énergétique": "Power weapon"
        }
      },
      "Incubes": {
        modelAliases: {
          "Incubes": "Incubi"
        },
        unitEquipmentAssignments: {
          "Klaive": "Incubi"
        },
        equipmentAliases: {
          "Klaive": "Klaive",
          "Demiklaives": "Demiklaives",
          "Pion de Temple Incube": "Incubi Shrine Token"
        },
        equipmentProfileAliases: {
          "Demiklaives": [
            "Demiklaives - lame unique",
            "Demiklaives - lames jumelles"
          ]
        }
      },
      "Cérastes": {
        modelAliases: {
          "Cérastes": "Wych"
        },
        equipmentAliases: {
          "Pistolet disloqueur": "Blast pistol",
          "Arme énergétique": "Power weapon",
          "Pistolet éclateur": "Splinter pistol",
          "Lame d'Hekatarii": "Hekatarii blade",
          "Lame de Gladiatrice": "Gladiatorial weapons"
        },
        unitEquipmentAssignments: {
          "Pistolet éclateur": "Wych",
          "Lame d'Hekatarii": "Wych",
          "Lame de Gladiatrice": "Wych"
        }
      },
      "Ecumeurs": {
        modelAliases: {
          "Champion de l'Arène": "Arena Champion",
          "Ecumeurs": "Reaver"
        },
        equipmentAliases: {
          "Fusil éclateur": "Splinter rifle",
          "Pistolet éclateur": "Splinter pistol",
          "Lance de feu": "Heat lance",
          "Ailerons acérés": "Bladevanes",
          "Chapelets de caltrops": "Cluster caltrops"
        }
      },
      "Gorgones": {
        modelAliases: {
          "Gorgones": "Wrack"
        },
        equipmentAliases: {
          "Fusil vitrificateur": "Hexrifle",
          "Liquefactor": "Liquifier gun",
          "Ossefactor": "Ossefactor",
          "Outils de torture jumelés": "Twin torturer's tools",
          "Outil de torture": "Torturer's tool",
          "Pistolet hypodermique": "Stinger pistol",
          "Arme énergétique": "Power weapon"
        },
        unitEquipmentAssignments: {
          "Fusil vitrificateur": "Wrack",
          "Liquefactor": "Wrack",
          "Ossefactor": "Wrack",
          "Outils de torture jumelés": "Wrack",
          "Outil de torture": "Wrack"
        }
      },
      "Mandragores": {
        equipmentAliases: {
          "Ombreflamme": "Baleblast",
          "Lame d'acier-miroir": "Glimmersteel blade"
        }
      },
      "Cronos": {
        equipmentAliases: {
          "Siphon mental": "Spirit syphon",
          "Vortex mental": "Spirit vortex",
          "Tentacules psychophages": "Spirit-leech tentacles"
        }
      },
      "Ravageur": {
        equipmentAliases: {
          "Lance de Ténèbres": "Dark lance",
          "Canon désintégrateur": "Disintegrator cannon",
          "Ailerons acérés": "Bladevanes"
        }
      },
      "Hellions": {
        modelAliases: {
          "Hellions": "Hellion"
        },
        equipmentAliases: {
          "Modules éclateurs": "Splinter pods",
          "Vouge infernal": "Hellglaive",
          "Griffe étourdissante": "Stunclaw",
          "Lance-grenades phantasme": "Phantasm Grenade Launcher"
        },
        unitEquipmentAssignments: {
          "Modules éclateurs": "Hellion",
          "Vouge infernal": "Hellion"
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
      "chaos emperor s children": {
    unitAliases: {
      "Infracteurs": "Infractors",
      "Seigneur Exultant": "Lord Exultant",
      "Tourmenteurs": "Tormentors",
      "Rhino du Chaos": "Chaos Rhino",
      "Marines du Vacarme": "Noise Marines",
      "Terminators du Chaos": "Chaos Terminators",
      "Seigneur Kakophoniste": "Lord Kakophonist",
      "Ferrocerberus": "Maulerfiend",
      "Seigneur Exultant": "Lord Exultant",
      "Seigneur Kakophoniste": "Lord Kakophonist"
    },
    modelAliases: {
      "Obsessif": "Obsessionist",
      "Infracteurs": "Infractor",
      "Tourmenteurs": "Tormentor",
      "Discordant": "Disharmonist",
      "Marines du Vacarme": "Noise Marine",
      "Champion Terminator": "Terminator Champion",
      "Terminators du Chaos": "Chaos Terminator",
      "Ferrocerberus": "Maulerfiend",
      "Seigneur Exultant": "Lord Exultant",
      "Seigneur Kakophoniste": "Lord Kakophonist"
    },
    units: {
      "Infracteurs": {
        equipmentAliases: {
          "Pistolet à plasma": "Plasma pistol",
          "Fouet d'Extase": "Rapture lash",
          "Pistolet bolter": "Bolt pistol",
          "Icône de l'Excès": "Icon of Excess"
        },
        unitEquipmentAssignments: {
          "Pistolet bolter": "Infractor"
        }
      },
      "Tourmenteurs": {
        equipmentAliases: {
          "Pistolet à plasma": "Plasma pistol",
          "Fouet d'Extase": "Rapture lash",
          "Icône de l'Excès": "Icon of Excess"
        }
      },
      "Rhino du Chaos": {
        equipmentAliases: {
          "Combi-Bolter": "Combi-bolter"
        }
      },
      "Ferrocerberus": {
        equipmentAliases: {
          "Découpeurs à magma": "Magma cutters",
          "Poings de Ferrocerberus": "Maulerfiend fists"
        }
      }
    }
  },
"chaos thousand sons": {
    equipmentAliases: {
      "Lame de Magnus": "Blade of Magnus",
      "Fléau Maléfique": "Malefic Curse",
      "Combi-bolter Inferno": "Inferno combi-bolter",
      "Khopesh prosperien": "Prosperine khopesh",
      "Lame de Tzaangor": "Tzaangor blades",
      "Vortex Warp": "Warp vortex"
    },
    equipmentProfileAliases: {
      "Lame de Magnus": [
        "Lame de Magnus - frappe",
        "Lame de Magnus - balayage"
      ],
      "Vortex Warp": [
        "Vortex Warp - décharge",
        "Vortex Warp - faisceau",
        "Vortex Warp - torrent"
      ]
    },
    units: {
      "Terminators du Scarabée Occulte": {
        unitEquipmentAssignments: {
          "Combi-bolter Inferno": "Scarab Occult Terminator",
          "Khopesh prosperien": "Scarab Occult Terminator"
        }
      }
    }
  },
"chaos world eaters": {
    unitAliases: {
      "Prince Démon de Khorne": "Daemon Prince of Khorne",
      "Berzerks de Khorne": "Khorne Berzerkers",
      "Seigneur sur Juggernaut": "Lord on Juggernaut",
      "Khârn le Félon": "Khârn the Betrayer",
      "Chakhals": "Jakhals",
      "Octoliés": "Eightbound",
      "Octoliés Exaltés": "Exalted Eightbound",
      "Occilié": "Slaughterbound",
      "Ferrocerberus": "Maulerfiend"
    },
    modelAliases: {
      "Prince Démon de Khorne": "Daemon Prince of Khorne",
      "Champion Berzerk": "Khorne Berzerker Champion",
      "Berzerks de Khorne": "Khorne Berzerker",
      "Seigneur sur Juggernaut": "Lord on Juggernaut",
      "Khârn le Félon": "Khârn the Betrayer",
      "Déshonoré": "Dishonoured",
      "Chakhals": "Jakhal",
      "Champion Octolié": "Eightbound Champion",
      "Octoliés": "Eightbound",
      "Champion Octolié Exalté": "Exalted Eightbound Champion",
      "Octoliés Exaltés": "Exalted Eightbound",
      "Occilié": "Slaughterbound",
      "Ferrocerberus": "Maulerfiend"
    },
    units: {
      "Prince Démon de Khorne": {
        equipmentAliases: {
          "Canon Infernal": "Infernal cannon",
          "Armes infernales": "Hellforged weapons"
        },
        equipmentProfileAliases: {
          "Armes infernales": [
            "Armes infernales - Balayage",
            "Armes infernales - Frappe"
          ]
        },
        enhancementAliases: {
          "[Vaisseaux de la Colère] Portail vers la Gloire": "Gateways to Glory"
        }
      },
      "Berzerks de Khorne": {
        equipmentAliases: {
          "Pistolet bolter": "Bolt pistol",
          "Tronçonneuse de Berzerk": "Chainblade"
        },
        unitEquipmentAssignments: {
          "Pistolet bolter": "Khorne Berzerker",
          "Tronçonneuse de Berzerk": "Khorne Berzerker"
        }
      },
      "Seigneur sur Juggernaut": {
        equipmentAliases: {
          "Pistolet à plasma": "Plasma pistol"
        },
        equipmentProfileAliases: {
          "Pistolet à plasma": [
            "Pistolet à plasma - Standard",
            "Pistolet à plasma - Surcharge"
          ]
        },
        enhancementAliases: {
          "[Vaisseaux de la Colère] Archi-Massacreur": "Archslaughterer"
        }
      },
      "Khârn le Félon": {
        equipmentAliases: {
          "Pistolet à plasma": "Plasma pistol"
        },
        equipmentProfileAliases: {
          "Pistolet à plasma": [
            "Pistolet à plasma - Standard",
            "Pistolet à plasma - Surcharge"
          ]
        }
      },
      "Chakhals": {
        equipmentAliases: {
          "Pistolet-mitrailleur": "Autopistol",
          "Lames tronçonneuses de Chakhal": "Chainblades",
          "Paire de mutilateurs": "Paired manglers"
        },
        unitEquipmentAssignments: {
          "Pistolet-mitrailleur": "Jakhal",
          "Lames tronçonneuses de Chakhal": "Jakhal"
        }
      },
      "Octoliés": {
        equipmentAliases: {
          "Lames tronçonneuses": "Chainblades"
        },
        unitEquipmentAssignments: {
          "Lames tronçonneuses": "Eightbound"
        }
      },
      "Octoliés Exaltés": {
        equipmentAliases: {
          "Lames tronçonneuses": "Chainblades"
        },
        unitEquipmentAssignments: {
          "Lames tronçonneuses": "Exalted Eightbound"
        }
      },
      "Occilié": {
        enhancementAliases: {
          "[Bande de Berzerks] Vouge de Berzerk": "Berzerker Glaive"
        }
      }
    }
  },
"chaos chaos space marines": {
    unitAliases: {
      "Abaddon le Fléau": "Abaddon the Despoiler",
      "Haarken Worldclaimer": "Haarken Worldclaimer",
      "Huron Blackheart": "Huron Blackheart",
      "Maître de la Possession": "Master of Possession",
      "Seigneur de la Discorde sur Métarôdeur": "Lord Discordant on Helstalker",
      "Techmancien": "Warpsmith",
      "Bande de Cultistes": "Cultist Mob",
      "Légionnaires": "Legionaries",
      "Escouade Terminator du Chaos": "Chaos Terminator Squad",
      "Possédés": "Possessed",
      "Rapaces": "Raptors",
      "Predator Annihilator du Chaos": "Chaos Predator Annihilator",
      "Profanateur": "Defiler",
      "Maitres du Maelstrom": "Masters of the Maelstrom",
      "Pillards Red Corsairs": "Red Corsairs Raiders"
    },
    modelAliases: {
      "Bande de Cultistes": "Chaos Cultist",
      "Champion Cultiste": "Cultist Champion",
      "Légionnaires": "Legionary",
      "Aspirant Champion": "Aspiring Champion",
      "Rapaces": "Raptor",
      "Champion Rapace": "Raptor Champion",
      "Escouade Terminator du Chaos": "Chaos Terminator",
      "Possédés": "Possessed",
      "Capitaine Sargotta": "Captain Sargotta",
      "Garreon le Maître des Cadavres": "Garreon the Corpsemaster",
      "L'Exécutrice": "The Enforcer",
      "Champion Pillard Red Corsair": "Red Corsairs Raider Champion",
      "Pillards Red Corsairs": "Red Corsairs Raider"
    },
    units: {
      "Bande de Cultistes": {
        equipmentAliases: {
          "Pistolet-mitrailleur": "Autopistol",
          "Arme d'assaut brutale": "Brutal assault weapon"
        },
        unitEquipmentAssignments: {
          "Pistolet-mitrailleur": "Chaos Cultist",
          "Arme d'assaut brutale": "Chaos Cultist"
        }
      },
      "Maitres du Maelstrom": {
        equipmentAliases: {
          "Pistolet laser": "Laspistol",
          "Sabre énergétique": "Power sabre",
          "Clé Mentale": "Mind Wrench",
          "Sceptre de Force": "Force stave",
          "Pistolet Bolter Absolvor": "Absolvor bolt pistol",
          "Panoplie Reductor": "Reductor array",
          "Pistolet bolter": "Bolt pistol",
          "Hache Finale": "Axe of Ending",
          "Estropieur Londaxien": "Londaxi maimer",
          "Gantelet Bionique": "Bionic gauntlet"
        },
      },
      "Légionnaires": {
        equipmentAliases: {
          "Bolter": "Boltgun",
          "Pistolet bolter": "Bolt pistol",
          "Arme de corps à corps": "Close combat weapon"
        },
        unitEquipmentAssignments: {
          "Bolter": "Legionary",
          "Pistolet bolter": "Legionary",
          "Arme de corps à corps": "Legionary"
        }
      },
      "Obliterators": {
        equipmentAliases: {
          "Canons métallodermiques": "Fleshmetal guns"
        },
        equipmentProfileAliases: {
          "Canons métallodermiques": [
            "Malice Focalisée",
            "Salve Ruineuse",
            "Grêle du Warp"
          ]
        }
      },
      "Mutilators": {
        equipmentAliases: {
          "Armes métallodermiques": "Fleshmetal weapons"
        },
        equipmentProfileAliases: {
          "Armes métallodermiques": [
            "Armes métallodermiques - Balayages griffus",
            "Armes métallodermiques - Frappes déchirantes",
            "Armes métallodermiques - Coups tonitruants"
          ]
        }
      },
      "Pillards Red Corsairs": {
        equipmentAliases: {
          "Bolter": "Boltgun",
          "Pistolet bolter": "Bolt pistol",
          "Lame d’écumeur": "Reaver's blade"
        },
        unitEquipmentAssignments: {
          "Bolter": "Red Corsairs Raider",
          "Pistolet bolter": "Red Corsairs Raider",
          "Lame d’écumeur": "Red Corsairs Raider"
        }
      },
      "Profanateur": {
        equipmentAliases: {
          "Lance-missile lourd": "Heavy missile launcher",
          "Obusier Hades": "Defiler cannon",
          "Canon laser Hades": "Hades lascannon",
          "Découpeur à magma": "Magma cutters"
        },
        equipmentProfileAliases: {
          "Lance-missile lourd": [
            "➤ Heavy missile launcher - krak",
            "➤ Heavy missile launcher - frag"
          ]
        }
      }
    }
  },
"chaos chaos knights": {
    unitAliases: {
      "Chevalier Cerastus Castigateur du Chaos": "Chaos Cerastus Knight Castigator",
      "Chevalier Pillard": "Knight Despoiler",
      "Dogue Chasseur": "War Dog Huntsman",
      "Dogue Karnivore": "War Dog Karnivore",
      "Dogue Rabatteur": "War Dog Stalker",
      "Dogue Brigand": "War Dog Brigand"
    },
    modelAliases: {
      "Chevalier Cerastus Castigateur du Chaos": "Chaos Cerastus Knight Castigator",
      "Chevalier Pillard": "Knight Despoiler",
      "Dogue Chasseur": "War Dog Huntsman",
      "Dogue Karnivore": "War Dog Karnivore",
      "Dogue Rabatteur": "War Dog Stalker",
      "Dogue Brigand": "War Dog Brigand"
    },
    equipmentAliases: {
      "Fuseur Souffle du Démon": "Daemonbreath meltagun",
      "Lance Souffle du Démon": "Daemonbreath spear",
      "Serre-tronçonneuse Reaper": "Reaper chaintalon",
      "Multi-lanceur Havoc": "Havoc multi-launcher",
      "Griffe massacreuse": "Slaughterclaw",
      "Canon rotatif Avenger": "Avenger chaincannon",
      "Mitrailleuse Diabolus": "Diabolus heavy stubber",
      "Pieds blindés": "Armoured feet",
      "Canon gatling Pillard": "Despoiler gatling cannon",
      "Lance-sombreflammes lourd": "Heavy darkflamer",
      "Nacelle de roquettes Lanceruine": "Ruinspear rocket pod",
      "Pieds titanesques": "Titanic feet",
      "Tempest warblade": "Tempest warblade"
    },
    equipmentProfileAliases: {
      "Serre-tronçonneuse Reaper": [
        "➤ Reaper chaintalon - Strike",
        "➤ Reaper chaintalon - Sweep"
      ],
      "Tempest warblade": [
        "➤ Tempest warblade - strike",
        "➤ Tempest warblade - sweep"
      ]
    }
  },
  "chaos chaos daemons": {
    unitAliases: {
      "Buveur de Sang": "Bloodthirster",
      "Portepestes": "Plaguebearers",
      "Porte-Vérole": "Poxbringer",
      "Comique Tripier": "Sloppity Bilepiper",
      "Sanguinaires": "Bloodletters",
      "Maître du Sang": "Bloodmaster",
      "Bêtes de Nurgle": "Beasts of Nurgle",
      "Molosses de Khorne": "Flesh Hounds",
      "Canon à Crânes": "Skull Cannon",
      "Equarrisseurs": "Bloodcrushers",
      "Maître des Crânes": "Skullmaster"
    },
    modelAliases: {
      "Buveur de Sang": "Bloodthirster",
      "Nurglings": "Nurgling Swarm",
      "Portepestes": "Plaguebearer",
      "Pouacre": "Plagueridden",
      "Porte-Vérole": "Poxbringer",
      "Comique Tripier": "Sloppity Bilepiper",
      "Sanguinaires": "Bloodletter",
      "Maître du Sang": "Bloodmaster",
      "Bêtes de Nurgle": "Beast of Nurgle",
      "Molosse de Sang": "Gore Hound",
      "Molosses de Khorne": "Flesh Hound",
      "Canon à Crânes": "Skull Cannon",
      "Equarrisseurs": "Bloodcrusher",
      "Maître des Crânes": "Skullmaster"
    },
    equipmentAliases: {
      "Souffle de feu d'Enfer": "Hellfire breath",
      "Grande hache de Khorne": "Great axe of Khorne",
      "Griffes et dents infectées": "Diseased claws and teeth",
      "Epée de la peste": "Plaguesword",
      "Pestelame infecte": "Foul balesword",
      "Marotte morbide": "Marotter",
      "Lame Infernale": "Hellblade",
      "Lame de Sang": "Blade of blood",
      "Appendices putrides": "Putrid appendages",
      "Rugissement Brûlant": "Burning roar",
      "Crocs ensanglantés": "Gore-drenched fangs",
      "Collier de Khorne": "Collar of Khorne",
      "Canon à Crânes": "Skull cannon",
      "Gueule Mordante": "Biting maw",
      "Lames Infernales de Servants": "Attendants' hellblades",
      "Corne ferrée": "Juggernaut's bladed horn",
      "Icône Démoniaque": "Daemonic Icon",
      "Instrument du Chaos": "Instrument of Chaos"
    },
    equipmentProfileAliases: {
      "Grande hache de Khorne": [
        "➤ Great axe of Khorne - Strike",
        "➤ Great axe of Khorne - Sweep"
      ],
      "Canon à Crânes": [
        "Canon à Crânes de Khorne"
      ]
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
      "Terminators Rouillarques": "Blightlord Terminators",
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
      "Champion Rouillarque": "Blightlord Champion",
      "Terminators Rouillarques": "Blightlord Terminator",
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
      "Lame bubonique": "Bubotic blade",
      "Armes infernales": "Hellforged weapons",
      "Bolter de la Peste": "Boltgun",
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
      "Lance-missiles": ["Lance-missiles - Frag", "Lance-missiles - Krak"],
      "Armes infernales": ["Armes infernales - Frappe", "Armes infernales - Balayage"]
    },
    enhancementAliases: {
      "[Vectorium Virulent] Régénération révulsante": "Revolting Regeneration"
    },
    units: {
      "Marines de la Peste": {
        unitEquipmentAssignments: {
          "Armes buboniques": "Plague Marine",
          "Bolter de la Peste": "Plague Marine",
          "Couteau de la Peste": "Plague Marine"
        }
      },
      "Typhus": {
        equipmentAliases: {
          "Faucheuse d'homme de maître": "Lakrimae"
        },
        equipmentProfileAliases: {
          "Faucheuse d'homme de maître": [
            "Faucheuse d'homme de maître - Frappe",
            "Faucheuse d'homme de maître - Balayage"
          ]
        }
      }
    }
  },
  "xenos orks": {
    unitAliases: {
      "Gros Mek avec Kanon Shokk": "Big Mek with Shokk Attack Gun",
      "Boss de Guerre": "Warboss",
      "Kamion": "Trukk",
      "Gretchins avec Fouettard": "Gretchin",
      "Boyz sur Squigliers": "Squighog Boyz",
      "Boit'kitu": "Killa Kans",
      "Kopters d'la Mort": "Deffkoptas"
    },
    modelAliases: {
      "Gros Mek avec Kanon Shokk": "Big Mek with Shokk Attack Gun"
    },
    equipmentAliases: {
      "Rugissement de Mork": "Mork's Roar",
      "Pétoire Grot": "Grot Blasta",
      "Arme kombinée": "Kombi-weapon",
      "Diskeuz'": "Killsaw",
      "Paire de Diskeuz'": "Twin Killsaws",
      "Klateur Kustom X": "Kustom Blasta X",
      "Lance-rokettes Kikass": "Busta Rokkit Launcha",
      "Plant’zig": "Gitstikka",
      "Marteau kikraz": "Smash Hammer",
      "Armes de grot de selle": "Saddlegit's Shiv",
      "Mâchoires de Squiglier": "Squig's Jaws"
    },
    equipmentProfileAliases: {
      "Rugissement de Mork": [
        "➤ Mork's Roar - Aimed",
        "➤ Mork's Roar - Point Blank"
      ],
      "Arme kombinée": [
        "➤ Kombi-weapon - Shoota",
        "➤ Kombi-weapon - Kill Shot",
        "➤ Kombi-weapon - Point Blank"
      ],
      "Klateur Kustom X": [
        "➤ Kustom Blasta X",
        "➤ Kustom Blasta X - Gatler",
        "➤ Kustom Blasta X - Shoota",
        "➤ Kustom Blasta X - Skorcha"
      ],
      "Lance-rokettes Kikass": [
        "➤ Busta Rokkit Launcha - Standard",
        "➤ Busta Rokkit Launcha - Hunter"
      ]
    },
    units: {
      "Boit'kitu": {
        equipmentAliases: {
          "Pince de Boit'": "Kan klaw"
        }
      }
    }
  },
  "xenos leagues of votann": {
    unitAliases: {
      "Maître-Fer Brôkhyr": "Brôkhyr Iron-master"
    },
    modelAliases: {
      "Guerriers Âtrekogs": "Hearthkyn Warrior",
      "Âtregardes Einhyrs": "Einhyr Hearthguard"
    },
    units: {
      "Buri Aegnirssen": {
        equipmentAliases: {
          "Pistolet bolter modèle Autoch": "Autoch-pattern bolt pistol"
        }
      },
      "Champion Einhyr": {
        equipmentAliases: {
          "Cimier à onde de champ.": "Weavefield crest"
        }
      },
      "Guerriers Âtrekogs": {
        equipmentAliases: {
          "Cimier à onde de champ": "Weavefield crest"
        }
      },
      "Âtregardes Einhyrs": {
        equipmentAliases: {
          "Cimier à onde de champ": "Weavefield crest"
        }
      },
      "Pionniers Hernkogs": {
        equipmentAliases: {
          "Revolver bolter": "Bolt revolver"
        }
      },
      "Forteresse Mobile Hekaton": {
        equipmentAliases: {
          "Scanner panspectral": "Panspectral Scanner"
        }
      }
    }
  },
  "xenos genestealer cults": {
    units: {
      "Benefictus": {
        equipmentAliases: {
          "Cascade psionique": "Psionic Cascade",
          "Arme de corps à corps": "Close combat weapon"
        },
        equipmentProfileAliases: {
          "Cascade psionique": [
            "Cascade psionique - Feu sorcier",
            "Cascade psionique - Feu sorcier focalisé"
          ]
        }
      },
      "Biophagus": {
        equipmentAliases: {
          "Pistolet Mitrailleur": "Autopistol",
          "Familier Alchemicus": "Alchemicus Familiar"
        }
      },
      "Genestealers Pure-souche": {
        equipmentAliases: {
          "Griffes et Serres de Cultiste": "Cult claws and talons"
        }
      },
      "Patriarche": {
        equipmentAliases: {
          "Serres de Patriarche": "Patriarch's claws"
        }
      }
    }
  },
  "xenos tyranids": {
    unitAliases: {
      "La Mort Subite": "Deathleaper",
      "Le Maître des Essaims": "The Swarmlord",
      "Neurotyran": "Neurotyrant",
      "Primat Tyranide avec Bioknout": "Tyranid Prime with Lash Whip",
      "Tyran des Ruches Ailé": "Winged Hive Tyrant",
      "Bondisseurs de Von ryan": "Von Ryan's Leapers",
      "Tueur-Hurleur": "Screamer-Killer"
    },
    modelAliases: {
      "La Mort Subite": "Deathleaper",
      "Le Maître des Essaims": "The Swarmlord",
      "Neurotyran": "Neurotyrant",
      "Primat Tyranide avec Bioknout": "Tyranid Prime with Lash Whip",
      "Tyran des Ruches Ailé": "Winged Hive Tyrant",
      "Bondisseurs de Von ryan": "Von Ryan's Leaper",
      "Tueur-Hurleur": "Screamer-Killer"
    },
    units: {
      "La Mort Subite": {
        equipmentAliases: {
          "Serres et griffes de Lictor": "Lictor claws and talons"
        }
      },
      "Le Maître des Essaims": {
        equipmentAliases: {
          "Impulsion Synaptique": "Synaptic pulse",
          "Sabres d'os": "Bone sabres"
        }
      },
      "Neurotyran": {
        equipmentAliases: {
          "Hurlement psychique": "Psychic scream",
          "Griffes et fouets de Neurotyran": "Neurotyrant claws and lashes"
        }
      },
      "Primat Tyranide avec Bioknout": {
        equipmentAliases: {
          "Bioknout": "Lash whip",
          "Griffes tranchantes": "Scything talons",
          "Serre perforante": "Rending claw"
        }
      },
      "Tyran des Ruches Ailé": {
        equipmentAliases: {
          "Epée d'os monstrueuse et Bioknout": "Monstrous bonesword and lash whip",
          "Griffes de Tyran": "Tyrant talons"
        }
      },
      "Bondisseurs de Von ryan": {
        equipmentAliases: {
          "Serres de Bondisseur": "Leaper's talons"
        }
      },
      "Emissaire Norne": {
        equipmentAliases: {
          "Vrille Psychique": "Psychic Tendril"
        },
        equipmentProfileAliases: {
          "Vrille Psychique": [
            "Vrille Psychique - Neuroparasite",
            "Vrille Psychique - Neurodécharge",
            "Vrille Psychique - Neurorayon"
          ]
        }
      },
      "Tueur-Hurleur": {
        equipmentAliases: {
          "Hurlement bioplasmique": "Bio-plasmic scream",
          "Griffes de Tueur-Hurleur": "Screamer-Killer talons"
        }
      }
    }
  },
  "xenos t au empire": {
    unitAliases: {
      "Équipe d'attaque": "Strike Team",
      "Équipe de Brècheurs": "Breacher Team",
      "Équipe de Cibleurs": "Pathfinder Team",
      "Exo-armures Crisis Sunforge": "Crisis Sunforge Battlesuits",
      "Exo-armures Crisis Fireknife": "Crisis Fireknife Battlesuits",
      "Exo-armures Broadside": "Broadside Battlesuits"
    },
    modelAliases: {
      "Shas'ui Guerrier de Feu": "Fire Warrior Shas'ui",
      "Équipe d'attaque": "Fire Warrior",
      "Shas'ui guerrier de feu Brècheur": "Breacher Fire Warrior Shas'ui",
      "Équipe de Brècheurs": "Breacher Fire Warrior",
      "Shas'ui Cibleur": "Pathfinder Shas'ui",
      "Équipe de Cibleurs": "Pathfinder",
      "Shas'vre Stealth": "Stealth Shas'vre",
      "Exo-armures Stealth": "Stealth Shas'ui",
      "Ka'Bri'Dan Vespide": "Vespid Strain Leader",
      "Frelons Vespides": "Vespid Stingwing",
      "1ère Shas’ui Broadside": "Broadside Shas'ui",
      "2ème Shas’ui Broadside": "Broadside Shas'ui",
      "Shas’vre Broadside": "Broadside Shas'vre"
    },
    equipmentAliases: {
      "Coque blindée": "Armoured hull",
      "Arme de corps à corps": "Close combat weapon",
      "Carabine à impulsions jumelée": "Twin pulse carbine",
      "Carabine à impulsion": "Pulse carbine",
      "Carabine à impulsions": "Pulse carbine",
      "Fusil à impulsion": "Pulse rifle",
      "Pistolet à impulsions": "Pulse pistol",
      "Éclateur à impulsion": "Pulse blaster",
      "Fusil-rail": "Rail rifle",
      "Missile Seeker": "Seeker missile",
      "Fusil à plasma froid": "Plasma rifle",
      "Fusil à plasma froid additionnel": "Plasma rifle",
      "Fusil à plasma froid à haute intensité": "High-intensity plasma rifle",
      "Lame de l'Aube": "Dawn Blade",
      "Drone Armé": "Gun Drone",
      "Drone Bouclier": "Shield Drone",
      "Drone de Marquage": "Marker Drone",
      "Drone Gardien": "Guardian Drone",
      "Drone Lance-Missiles": "Missile Drone",
      "Drone Impulseur": "Pulse Accelerator Drone",
      "Drone Inhibiteur": "Grav-inhibitor Drone",
      "Canon à induction": "Burst cannon",
      "Canon à induction Acceleré": "Accelerator burst cannon",
      "Éclateur à fusion": "Fusion blaster",
      "Éclateur à fusion jumelé": "Twin fusion blaster",
      "Poings d'exo-armure": "Battlesuit fists",
      "Poings d’exo-armure": "Battlesuit fists",
      "Système d’Appui d’Exo-armure": "Battlesuit Support System",
      "Système d’Appui d’Arme": "Weapon Support System",
      "Éclateur à neutrons": "Neutron blaster",
      "Griffe de Frelon": "Stingwing claws",
      "Fusil-rail lourd": "Heavy rail rifle",
      "Générateur de bouclier": "Shield Generator"
    },
    equipmentProfileAliases: {
      "Lame de l'Aube": [
        "➤ Dawn Blade - Strike",
        "➤ Dawn Blade - Sweep"
      ]
    },
    units: {
      "Exo-armures Crisis Sunforge": {
        modelAliases: {
          "Crisis Shas'vre": "Crisis Sunforge Shas'vre",
          "Exo-armures Crisis Sunforge": "Crisis Sunforge Shas'ui"
        }
      },
      "Exo-armures Crisis Fireknife": {
        modelAliases: {
          "Crisis Shas'vre": "Crisis Fireknife Shas'vre",
          "Exo-armures Crisis Fireknife": "Crisis Fireknife Shas'ui"
        }
      },
      "Exo-armures Stealth": {
        unitEquipmentAssignments: {
          "Canon à induction": "Stealth Shas'ui"
        }
      }
    }
  },
  "imperium adeptus astartes imperial fists": {
    unitAliases: {
      "[IF] Tor Garadon": "Tor Garadon",
      "[IF] Darnath Lysander": "Darnath Lysander",
      "Escouade d'Assaut Terminator": "Terminator Assault Squad",
      "Escouade de Vétérans Gardelames": "Bladeguard Veteran Squad",
      "Doyen Gardelame": "Bladeguard Ancient",
      "Judicateur": "Judiciar",
      "Escouade Eradicator avec fusils fuseurs": "Eradicator Squad with melta rifles",
      "Escouade Scout": "Scout Squad",
      "Repulsor Executionner": "Repulsor Executioner"
    },
    modelAliases: {
      "[IF] Tor Garadon": "Tor Garadon",
      "[IF] Darnath Lysander": "Darnath Lysander"
    },
    units: {
      "[IF] Tor Garadon": {
        equipmentAliases: {
          "Fusil à gravitons d'artificier": "Artificer grav-gun",
          "Main de Défi": "Hand of Defiance"
        }
      },
      "[IF] Darnath Lysander": {
        equipmentAliases: {
          "Poing de Dorn": "Fist of Dorn"
        }
      },
      "Impulsor": {
        equipmentAliases: {
          "Dôme-bouclier": "Shield Dome"
        }
      },
      "Escouade d'Assaut Terminator": {
        modelAliases: {
          "Sergent Terminator": "Terminator Sergeant",
          "Escouade d'Assaut Terminator": "Terminator"
        },
        equipmentAliases: {
          "Marteau Tonnerre": "Thunder Hammer",
          "Bouclier Tempête (PV)": "Storm Shield"
        },
        equipmentProfileAliases: {
          "Marteau Tonnerre": ["Marteau Thunder"]
        }
      },
      "Escouade de Vétérans Gardelames": {
        modelAliases: {
          "Sergent Vétéran Bladeguard": "Bladeguard Veteran Sergeant",
          "Escouade de Vétérans Gardelames": "Bladeguard Veteran"
        },
        equipmentAliases: {
          "Pistolet bolter Lourd": "Heavy Bolt Pistol",
          "Arme énergétique de maître": "Master-crafted Power Sword"
        }
      },
      "Judicateur": {
        modelAliases: {
          "Judicateur": "Judiciar"
        },
        equipmentAliases: {
          "Pistolet bolter Absolvor": "Absolvor Bolt Pistol",
          "Lame Relique d'Exécuteur": "Executioner relic blade"
        }
      },
      "Escouade Eradicator avec fusils fuseurs": {
        modelAliases: {
          "Sergent Eradicator": "Eradicator Sergeant",
          "Escouade Eradicator avec fusils fuseurs": "Eradicator"
        },
        equipmentAliases: {
          "Fusil fuseur": "Melta rifle",
          "Pistolet bolter": "Bolt Pistol",
          "Poings de Céramite": "Ceramite Fists"
        },
        equipmentProfileAliases: {
          "Fusil fuseur": [
            "Fusil fuseur",
            "Fusil fuseur - Chasseur: Monstre/Véhicule"
          ]
        }
      },
      "Escouade Scout": {
        modelAliases: {
          "Scout Sergeant": "Scout Sergeant",
          "Escouade Scout": "Scout"
        },
        equipmentAliases: {
          "Bolter": "Boltgun",
          "Pistolet bolter": "Bolt Pistol",
          "Bolter lourd": "Heavy bolter",
          "Fusil de sniper": "Sniper Rifle",
          "Couteau de combat": "Combat knife"
        }
      },
      "Repulsor Executionner": {
        equipmentAliases: {
          "Bolter lourd jumelé": "Twin Heavy Bolter",
          "Bordée défensive": "Defensive Array",
          "Canon Gatling Hécatombe Lourd": "Heavy onslaught gatling cannon",
          "Macro Incinérateur à Plasma": "Macro plasma incinerator",
          "Coque blindée": "Armoured hull"
        },
        equipmentProfileAliases: {
          "Macro Incinérateur à Plasma": [
            "Macro Incinérateur à Plasma - Standard",
            "Macro Incinérateur à Plasma - Surcharge"
          ]
        }
      }
    }
  },
  "imperium adeptus astartes iron hands": {
    modelAliases: {
      "Sergent Eliminator": "Eliminator Sergeant",
      "Escouade Eliminator": "Eliminator",
      "Sergent Hellblaster": "Hellblaster Sergeant",
      "Escouade Hellblaster": "Hellblaster",
      "Sergent Terminator": "Terminator Sergeant",
      "Escouade Terminator": "Terminator"
    },
    units: {
      "[IH] Caanok Var": {
        equipmentAliases: {
          "Bolter Tempête": "Storm bolter"
        },
        equipmentProfileAliases: {
          "Bolter Tempête": "Bolter Storm"
        }
      },
      "Escouade Eliminator": {
        equipmentAliases: {
          "Pistolet bolter": "Bolt Pistol",
          "Carabine bolter Instigator": "Instigator Bolt Carbine",
          "Poings de Céramite": "Ceramite Fists",
          "Fusil bolter de sniper": "Bolt Sniper Rifle",
          "Arquebuse laser": "Las Fusil"
        }
      },
      "Escouade Hellblaster": {
        equipmentAliases: {
          "Incinérateur à plasma": "Plasma Incinerator",
          "Pistolet bolter": "Bolt Pistol",
          "Poings de Céramite": "Ceramite Fists"
        },
        equipmentProfileAliases: {
          "Incinérateur à plasma": [
            "Incinérateur à plasma - Standard",
            "Incinérateur à plasma - Surcharge"
          ]
        }
      },
      "Escouade Terminator": {
        equipmentAliases: {
          "Bolter Tempête": "Storm Bolter",
          "Canon d'assaut": "Assault Cannon"
        }
      },
      "Dreadnought Brutalis": {
        equipmentAliases: {
          "Mitrailleuse Grêle d'Acier Icarus jumelée": "Twin Icarus Ironhail Heavy Stubber"
        },
        equipmentProfileAliases: {
          "Mitrailleuse Grêle d'Acier Icarus jumelée": "Mitrailleuse Ironhail Icarus jumelée"
        }
      },
      "Dreadnought Ballistus": {
        equipmentAliases: {
          "Lance-missiles Ballistus": "Ballistus missile launcher"
        },
        equipmentProfileAliases: {
          "Lance-missiles Ballistus": [
            "Lance-missiles Ballistus - Frag",
            "Lance-missiles Ballistus - Antichar"
          ]
        }
      }
    }
  },
  "imperium adeptus astartes black templars": {
    unitAliases: {
      "[BT] Impulsor": "Impulsor",
      "[BT] Escouade de Frères d'Epée": "Sword Brethren Squad",
      "[BT] Champion de l'Empereur": "Emperor's Champion",
      "Judicateur": "Judiciar",
      "Escouade de Vétérans Gardelames": "Bladeguard Veteran Squad",
      "[BT] Grand Sénéchal Helbrecht": "High Marshal Helbrecht",
      "Escouade Scout": "Scout Squad",
      "Escouade Incursor": "Incursor Squad",
      "Escouade Reiver": "Reiver Squad",
      "Capitaine en Armure Phobos": "Captain in Phobos Armour",
      "[BT] Repulsor Executionner": "Repulsor Executioner"
    },
    modelAliases: {
      "[BT] Impulsor": "Impulsor",
      "[BT] Escouade de Frères d'Epée": "Sword Brother",
      "[BT] Champion de l'Empereur": "Emperor's Champion",
      "Judicateur": "Judiciar",
      "Sergent Vétéran Bladeguard": "Bladeguard Veteran Sergeant",
      "Escouade de Vétérans Gardelames": "Bladeguard Veteran",
      "Scout Sergeant": "Scout Sergeant",
      "Escouade Scout": "Scout",
      "Incursor Sergeant": "Incursor Sergeant",
      "Escouade Incursor": "Incursor",
      "Reiver Sergeant": "Reiver Sergeant",
      "Escouade Reiver": "Reiver",
      "[BT] Grand Sénéchal Helbrecht": "High Marshal Helbrecht",
      "Capitaine en Armure Phobos": "Captain in Phobos Armour",
      "[BT] Repulsor Executionner": "Repulsor Executioner"
    },
    equipmentAliases: {
      "Bolters Tempête": "Storm Bolters",
      "Bolter Tempête": "Storm Bolter",
      "Multi-fuseur": "Multi-melta",
      "Coque blindée": "Armoured Hull",
      "Dispositif de Communications Orbitales": "Orbital Comms Array",
      "Missile Traqueur": "Hunter-killer Missile",
      "Chenilles blindées": "Armoured tracks",
      "Pistolet bolter Lourd": "Heavy bolt pistol",
      "Lance-flammes léger": "Hand flamer",
      "Pistolet à plasma": "Plasma pistol",
      "Pistolet bolter": "Bolt Pistol",
      "Epée noire": "Black Sword",
      "Férocité": "Ferocity",
      "Epée des Grands Sénéchaux": "Sword of the High Marshals",
      "Pistolet bolter Absolvor": "Absolvor Bolt Pistol",
      "Lame Relique d'Exécuteur": "Executioner relic blade",
      "Fusil à pompe": "Shotgun",
      "Couteau de combat": "Combat knife",
      "Carabine bolter Occulus": "Occulus bolt carbine",
      "Paire de Lames de Combat": "Paired Combat Blades",
      "Carabine Bolter": "Bolt carbine",
      "Pistolet bolter spécialisé": "Special-issue bolt pistol",
      "Couteau de combat monomoléculaire": "Monomolecular Combat Knife",
      "Lance-grappin": "Grapnel launcher",
      "Grav-chutes": "Grav-chutes",
      "Carabine bolter Instigator": "Instigator bolt carbine",
      "Canon laser Marteau Céleste": "Godhammer lascannon",
      "Bolter lourd jumelé": "Twin Heavy Bolter",
      "Bordée défensive": "Defensive Array",
      "Canon Gatling Hécatombe Lourd": "Heavy onslaught gatling cannon",
      "Destructeur laser lourd": "Heavy laser destroyer"
    },
    units: {
      "[BT] Escouade de Frères d'Epée": {
        equipmentAliases: {
          "Arme énergétique de maître": "Master-crafted power weapon"
        },
        equipmentProfileAliases: {
          "Pistolet à plasma": [
            "Pistolet à plasma - Standard",
            "Pistolet à plasma - Surcharge"
          ]
        }
      },
      "Escouade de Vétérans Gardelames": {
        equipmentAliases: {
          "Arme énergétique de maître": "Master-crafted Power Sword"
        },
        unitEquipmentAssignments: {
          "Pistolet bolter Lourd": "Bladeguard Veteran"
        }
      },
      "Escouade Incursor": {
        representedAbilityAliases: {
          "Mine Disruptrice": "Haywire Mine"
        }
      },
      "Escouade Reiver": {
        modelEquipmentQuantityAssignments: {
          "Carabine Bolter": {
            sourceModelName: "Reiver Sergeant",
            targetModelName: "Escouade Reiver"
          }
        },
        unitEquipmentSelectionCounts: {
          "Grav-chutes": { selectionCount: 1, requireAllModels: true },
          "Lance-grappin": { selectionCount: 1, requireAllModels: true }
        }
      }
    }
  },
  "imperium adeptus astartes dark angels": {
    modelAliases: {
      "Intercessor Squad": "Intercessor",
      "Bladeguard Veteran Sergent": "Bladeguard Veteran Sergeant",
      "Bladeguard Veteran Squad": "Bladeguard Veteran",
      "Hellblaster Squad": "Hellblaster"
    },
    equipmentAliases: {
      "Absolvor bolt pisto": "Absolvor Bolt Pistol",
      "Icarus rocket launcher": "Icarus rocket pod",
      "Master-crafted power weapon": "Master-crafted Power Sword"
    },
    equipmentProfileAliases: {
      "Bolt rifle": [
        "Fusil bolter - Tir Concentré",
        "Fusil bolter - Saturation"
      ],
      "Bolt pistol": "Pistolet bolter",
      "Knives and fists": "Couteaux et poings",
      "Heavy Bolt Pistol": "Pistolet bolter Lourd",
      "Master-crafted power weapon": "Arme énergétique de maître",
      "Absolvor bolt pisto": "Pistolet bolter Absolvor",
      "Icarus rocket launcher": "Nacelle lance-roquettes Icarus",
      "Plasma incinerator": [
        "Incinérateur à plasma - Standard",
        "Incinérateur à plasma - Surcharge"
      ],
      "Ceramite fists": "Poings de Céramite"
    }
  },
  "imperium adeptus astartes blood angels": {
    unitAliases: {
      "Meneur : [BA] Commandeur Dante": "Commander Dante",
      "Meneur : [BA] Lemartes": "Lemartes",
      "[BA] Maître Archiviste Mephiston": "Chief Librarian Mephiston",
      "Appui : [BA] Prêtre Sanguinien": "Sanguinary Priest",
      "[BA] Prêtre Sanguinien": "Sanguinary Priest",
      "Meneur : Capitaine à réacteur dorsal": "Captain with Jump Pack",
      "Capitaine à réacteur dorsal": "Captain with Jump Pack",
      "Escouade de Vétérans d'Avant-garde à réacteurs dorsaux": "Vanguard Veteran Squad with Jump Packs",
      "Escouade Scout": "Scout Squad",
      "[BA] Predator Baal": "Baal Predator",
      "[BA] Commandeur Dante": "Commander Dante",
      "[BA] Lemartes": "Lemartes",
      "[BA] Capitaine des Blood Angels": "Blood Angels Captain",
      "Lieutenant avec arme combinée": "Lieutenant with Combi-weapon",
      "Escouade d'assaut Intercessor": "Assault Intercessor Squad",
      "[BA] Garde Sanguinienne": "Sanguinary Guard",
      "[BA] Marines de la Compagnie de la Mort à réacteurs dorsaux": "Death Company Marines with Jump Packs",
      "Escouade Eradicator": "Eradicator Squad with melta rifles",
      "Escouade Inceptor": "Inceptor Squad",
      "Escouade Infiltrator": "Infiltrator Squad",
      "Escouade Scout": "Scout Squad",
      "Intercessor d'assaut à réacteurs dorsaux": "Assault Intercessors with Jump Packs",
      "[BA] Escouade Outrider": "Outrider Squad",
      "Dreadnought Redemptor": "Redemptor Dreadnought"
    },
    modelAliases: {
      "[BA] Maître Archiviste Mephiston": "Chief Librarian Mephiston",
      "Appui : [BA] Prêtre Sanguinien": "Sanguinary Priest",
      "[BA] Prêtre Sanguinien": "Sanguinary Priest",
      "Meneur : Capitaine à réacteur dorsal": "Captain with Jump Pack",
      "Capitaine à réacteur dorsal": "Captain with Jump Pack",
      "[BA] Predator Baal": "Baal Predator",
      "[BA] Garde Sanguinienne": "Sanguinary Guard",
      "[BA] Commandeur Dante": "Commander Dante",
      "[BA] Lemartes": "Lemartes",
      "[BA] Capitaine des Blood Angels": "Blood Angels Captain",
      "Lieutenant avec arme combinée": "Lieutenant with Combi-weapon",
      "Escouade d'assaut Intercessor": "Assault Intercessor",
      "Sergent Intercessor d'Assaut": "Assault Intercessor Sergeant",
      "[BA] Garde Sanguinienne": "Sanguinary Guard",
      "[BA] Marines de la Compagnie de la Mort à réacteurs dorsaux": "Death Company Marines with Jump Packs",
      "Sergent Eradicator": "Eradicator Sergeant",
      "Escouade Eradicator": "Eradicator",
      "Escouade Infiltrator": "Infiltrator",
      "Escouade Scout": "Scout",
      "Dreadnought Redemptor": "Redemptor Dreadnought"
    },
    equipmentAliases: {
      "Pistolet de Perdition": "Perdition Pistol",
      "Hache Mortalis": "The Axe Mortalis",
      "Pistolet bolter Absolvor": "Absolvor bolt pistol",
      "Crozius de Sang": "The Blood Crozius",
      "Pistolet Inferno": "Inferno pistol",
      "Pistolet Infernus": "Inferno pistol",
      "Gantelet énergétique": "Power Fist",
      "Arme combinée": "Combi-weapon",
      "Paire de Lames de Combat": "Paired combat blades",
      "Pistolet bolter Lourd": "Heavy Bolt Pistol",
      "Epée tronçonneuse Astartes": "Chainsword",
      "Epée tronçonneuse": "Chainsword",
      "Arme énergétique de maître": "Master-crafted power weapon",
      "Arme Carmin": "Encarmine Weapon",
      "Fureur des Anciens": "Fury of the Ancients",
      "Lame relique": "Relic blade",
      "Couteau de combat": "Combat knife",
      "Marteau Tonnerre": "Thunder hammer",
      "Bouclier Relique": "Relic Shield",
      "Bolter Angelus": "Angelus boltgun",
      "Bolter Storm": "Storm Bolters",
      "Lance Carmin": "Encarmine Weapon",
      "Eviscerator": "Eviscerator",
      "Epée tronçonneuse Astartes": "Chainsword",
      "Fusil fuseur": "Melta rifle",
      "Pistolet bolter": "Bolt Pistol",
      "Exterminateur à plasma": "Plasma Exterminators",
      "Arme de corps à corps": "Ceramite Fists",
      "Carabine bolter d'élite": "Marksman bolt carbine",
      "Gantelet Helix": "Helix Gauntlet",
      "Bolter": "Boltgun",
      "Fusil de sniper de Scout": "Sniper Rifle",
      "Lance-missiles": "Missile launcher",
      "Pistolet à plasma": "Plasma pistol",
      "Fusil bolter jumelé": "Twin bolt rifle",
      "Lance-grenades Fragstorm jumelé": "Fragstorm Grenade Launchers",
      "Bolter Storm jumelé": "Storm Bolters",
      "Canon Gatling Onslaught": "Onslaught gatling cannon",
      "Macro Incinérateur à Plasma": "Macro plasma incinerator",
      "Nacelle lance-roquettes Icarus": "Icarus rocket pod",
      "Poing de Redemptor": "Redemptor fist",
      "Destructeur Laser Lancer": "Laser Destroyer",
      "Lance-grenades Fragstorm": "Fragstorm Grenade Launchers",
      "Mitrailleuse Ironhail": "Ironhail Heavy Stubber",
      "Coque blindée": "Armoured Hull"
    },
    equipmentProfileAliases: {
      "Pistolet à plasma": [
        "Pistolet à plasma - Standard",
        "Pistolet à plasma - Surcharge"
      ],
      "Exterminateur à plasma": [
        "Exterminateur à plasma - Standard",
        "Exterminateur à plasma - Surcharge"
      ],
      "Macro Incinérateur à Plasma": [
        "Macro Incinérateur à Plasma - Standard",
        "Macro Incinérateur à Plasma - Surcharge"
      ],
      "Lance-missiles": [
        "Lance-missiles - Frag",
        "Lance-missiles - Krak"
      ],
    },
    units: {
      "Intercessor d'assaut à réacteurs dorsaux": {
        modelAliases: {
          "Sergent Intercessor d'Assaut": "Assault Intercessor Sergeant with Jump Pack",
          "Intercessor d'assaut à réacteurs dorsaux": "Assault Intercessor with Jump Pack"
        },
        equipmentAliases: {
          "Epée tronçonneuse Astartes": "Chainsword"
        }
      },
      "Escouade d'assaut Intercessor": {
        unitEquipmentAssignments: {
          "Pistolet bolter Lourd": "Assault Intercessor",
          "Epée tronçonneuse": "Assault Intercessor"
        }
      },
      "Escouade Scout": {
        equipmentAliases: {
          "Arme de corps à corps": "Combat knife",
          "Couteau de combat": "Combat knife"
        },
        modelAliases: {
          "Scout Sergeant": "Scout Sergeant",
          "Escouade Scout": "Scout"
        },
        unitEquipmentAssignments: {
          "Couteau de combat": "Scout"
        }
      },
      "Escouade Infiltrator": {
        representedAbilityAliases: {
          "Dispositif de Communications Infiltrator": "Omni-scramblers"
        }
      },
      "[BA] Garde Sanguinienne": {
        equipmentAliases: {
          "Arme Carmin": "Encarmine Weapon"
        },
      },
      "Escouade de Vétérans d'Avant-garde à réacteurs dorsaux": {
        modelAliases: {
          "Sergent Vétéran d'Avant-garde": "Vanguard Veteran Sergeant",
          "Escouade de Vétérans d'Avant-garde à réacteurs dorsaux": "Vanguard Veteran"
        },
        unitEquipmentAssignments: {
          "Pistolet bolter Lourd": "Vanguard Veteran",
          "Arme énergétique de maître": "Vanguard Veteran"
        }
      },
      "[BA] Maître Archiviste Mephiston": {
        representedAbilityAliases: {
          "Fureur des Anciens": "Fury of the Ancients"
        }
      },
      "[BA] Marines de la Compagnie de la Mort à réacteurs dorsaux": {
        equipmentAliases: {
          "Epée tronçonneuse": "Chainsword"
        }
      }
    }
  },
  "imperium adeptus astartes raven guard": {
    unitAliases: {
      "Lieutenant en Armure Phobos": "Lieutenant in Phobos Armour",
      "Escouade Inceptor": "Inceptor Squad"
    },
    representedAbilityAliases: {
      "Mine Disruptrice": "Haywire Mine"
    },
    modelAliases: {
      "Escouade Infiltrator": "Infiltrator",
      "Escouade Incursor": "Incursor",
      "Escouade Reiver": "Reiver",
      "Escouade Inceptor": "Inceptor",
      "Escouade de Vétérans d'Avant-garde à réacteurs dorsaux": "Vanguard Veteran",
      "Sergent Vétéran d'Avant-garde": "Vanguard Veteran Sergeant",
      "Sergent Intercessor d'Assaut": "Assault Intercessor Sergeant with Jump Pack",
      "Intercessors d'assaut à réacteurs dorsaux": "Assault Intercessor with Jump Pack",
      "Lieutenant en Armure Phobos": "Lieutenant in Phobos Armour"
    },
    units: {
      "Escouade Infiltrator": {
        equipmentAliases: {
          "Carabine bolter d'élite": "Marksman bolt carbine",
          "Pistolet bolter": "Bolt Pistol",
          "Poings de Céramite": "Ceramite Fists"
        }
      },
      "Escouade Incursor": {
        equipmentAliases: {
          "Carabine bolter Occulus": "Occulus bolt carbine",
          "Pistolet bolter": "Bolt Pistol",
          "Paire de Lames de Combat": "Paired Combat Blades"
        }
      },
      "Archiviste en Armure Phobos": {
        equipmentAliases: {
          "Châtiment": "Smite"
        }
      },
      "Escouade Reiver": {
        equipmentAliases: {
          "Carabine Bolter": "Bolt carbine",
          "Pistolet bolter spécialisé": "Special-issue bolt pistol",
          "Couteau de combat monomoléculaire": "Monomolecular Combat Knife"
        }
      },
      "Lieutenant en Armure Phobos": {
        equipmentAliases: {
          "Carabine bolter de maître": "Master-crafted bolt carbine",
          "Pistolet bolter": "Bolt Pistol",
          "Lames de Combat Monomoléculaires": "Monomolecular Combat Blades"
        }
      },
      "Escouade Inceptor": {
        equipmentAliases: {
          "Bolter d'assaut": "Assault Bolters"
        }
      },
      "Escouade de Vétérans d'Avant-garde à réacteurs dorsaux": {
        equipmentAliases: {
          "Pistolet bolter Lourd": "Heavy Bolt Pistol",
          "Lame relique": "Relic blade",
          "Arme énergétique de maître": "Master-crafted power weapon"
        }
      },
      "Intercessors d'assaut à réacteurs dorsaux": {
        equipmentAliases: {
          "Pistolet bolter Lourd": "Heavy Bolt Pistol",
          "Epée tronçonneuse": "Chainsword",
          "Epée tronçonneuse Astartes": "Chainsword"
        }
      },
      "Exo-harnais tactique Invictor": {
        equipmentAliases: {
          "Bolter lourd": "Heavy bolter",
          "Canon Incendium": "Incendium cannon",
          "Lance-grenades Tempête à Fragmentation": "Fragstorm Grenade Launcher",
          "Mitrailleuse Grêle d'Acier jumelée": "Ironhail Heavy Stubbers",
          "Gantelet Invictor": "Invictor fist"
        }
      }
    }
  },
  "imperium adeptus astartes salamanders": {
    unitAliases: {
      "[SA] Vulkan He'stan": "Vulkan He'stan",
      "Escouade Infernus": "Infernus Squad",
      "Archiviste": "Librarian",
      "Escouade de Vétérans Gardelames": "Bladeguard Veteran Squad",
      "Capitaine avec bouclier relique": "Captain",
      "Escouade Aggressor": "Aggressor Squad",
      "Apothicaire Biologis": "Apothecary Biologis",
      "Escouade Eradicator": "Eradicator Squad with melta rifles",
      "Escouade Infiltrator": "Infiltrator Squad",
      "Archiviste en Armure Phobos": "Librarian in Phobos Armour",
      "Dreadnought Brutalis": "Brutalis Dreadnought",
      "Repulsor Executionner": "Repulsor Executioner"
    },
    modelAliases: {
      "[SA] Vulkan He'stan": "Vulkan He'stan",
      "Escouade Infernus": "Infernus Marine",
      "Sergent Vétéran Bladeguard": "Bladeguard Veteran Sergeant",
      "Escouade de Vétérans Gardelames": "Bladeguard Veteran",
      "Capitaine avec bouclier relique": "Captain",
      "Escouade Aggressor": "Aggressor",
      "Apothicaire Biologis": "Apothecary Biologis",
      "Sergent Eradicator": "Eradicator Sergeant",
      "Escouade Eradicator": "Eradicator",
      "Escouade Infiltrator": "Infiltrator",
      "Dreadnought Brutalis": "Brutalis Dreadnought",
      "Repulsor Executionner": "Repulsor Executioner"
    },
    equipmentAliases: {
      "Gantelet de la Forge": "Gauntlet of the Forge",
      "Pistolet bolter": "Bolt Pistol",
      "Lance de Vulkan": "Spear of Vulkan",
      "Bolter de maître": "Master-crafted bolter",
      "Arme de corps à corps": "Ceramite Fists",
      "Pistolet à plasma": "Plasma Pistol",
      "Gantelet énergétique": "Power fist",
      "Bouclier Storm (Invu)": "Storm Shield",
      "Pistolet bolter Lourd": "Heavy Bolt Pistol",
      "Arme énergétique de maître": "Master-crafted Power Sword",
      "Pyro-éclateur": "Pyreblaster",
      "Arme de force": "Force weapon",
      "Carabine bolter d'élite": "Marksman bolt carbine",
      "Gantelets Flamestorm": "Flamestorm Gauntlets",
      "Paire de Gantelets énergétiques": "Twin Power Fists",
      "Pistolet bolter Absolvor": "Absolvor Bolt Pistol",
      "Fusil fuseur": "Melta rifle",
      "Multi-fuseur": "Multi-melta",
      "Canon Flamestorm": "Flamestorm cannon",
      "Canon d'assaut jumelé": "Twin Assault Cannon",
      "Bolter Storm": "Storm Bolter",
      "Missile Traqueur": "Hunter-killer Missile",
      "Chenilles blindées": "Armoured tracks",
      "Mitrailleuse Ironhail Icarus jumelée": "Twin Icarus Ironhail Heavy Stubber",
      "Multi-Fuseur jumelé": "Twin Multi-melta",
      "Griffes Brutalis": "Brutalis talons",
      "Bolter lourd jumelé": "Twin Heavy Bolter",
      "Bordée défensive Repulsor": "Defensive Array",
      "Canon Gatling Onslaught Lourd": "Heavy onslaught gatling cannon",
      "Macro Incinérateur à Plasma": "Macro plasma incinerator",
      "Coque blindée": "Armoured hull"
    },
    equipmentProfileAliases: {
      "Gantelet de la Forge": "Gantelet de la Forge",
      "Lance de Vulkan": "Lance de Vulkan",
      "Bolter de maître": "Fusil bolter de maître",
      "Pistolet à plasma": [
        "Pistolet à plasma - Standard",
        "Pistolet à plasma - Surcharge"
      ],
      "Pyro-éclateur": "Pyro-éclateur",
      "Gantelets Flamestorm": "Gantelets Flamestorm",
      "Paire de Gantelets énergétiques": "Paire de Gantelets énergétiques",
      "Fusil fuseur": "Fusil fuseur",
      "Multi-fuseur": "Multi-fuseur",
      "Mitrailleuse Ironhail Icarus jumelée": "Mitrailleuse Ironhail Icarus jumelée",
      "Multi-Fuseur jumelé": "Multi-Fuseur jumelé",
      "Griffes Brutalis": [
        "Griffes Brutalis - Frappe",
        "Griffes Brutalis - Balayage"
      ],
      "Canon Flamestorm": "Canon Flamestorm",
      "Canon d'assaut jumelé": "Canon d'assaut jumelé",
      "Bolter Storm": "Bolter Storm",
      "Missile Traqueur": "Missile Traqueur",
      "Chenilles blindées": "Chenilles blindées",
      "Bolter lourd jumelé": "Bolter lourd jumelé",
      "Bordée défensive Repulsor": "Bordée défensive Repulsor",
      "Canon Gatling Onslaught Lourd": "Canon Gatling Onslaught Lourd",
      "Macro Incinérateur à Plasma": [
        "Macro Incinérateur à Plasma - Standard",
        "Macro Incinérateur à Plasma - Surcharge"
      ],
      "Coque blindée": "Coque blindée"
    },
    units: {
      "Archiviste": {
        equipmentAliases: {
          "Châtiment": "Smite"
        }
      },
      "Archiviste en Armure Phobos": {
        equipmentAliases: {
          "Châtiment": "Smite"
        }
      }
    }
  },
  "imperium adeptus astartes ultramarines": {
    unitAliases: {
      "Escouade d'Assaut Terminator": "Terminator Assault Squad",
      "Escouade de Vétérans d'Appui": "Sternguard Veteran Squad",
      "Escouade de Vétérans Gardelames": "Bladeguard Veteran Squad",
      "Escouade Eradicator avec fusils fuseurs": "Eradicator Squad with melta rifles",
      "Escouade Incursor": "Incursor Squad",
      "Escouade Terminator": "Terminator Squad"
    },
    modelAliases: {
      "Sergent Terminator": "Terminator Sergeant",
      "Escouade d'Assaut Terminator": "Terminator",
      "Sergent Vétéran Sternguard": "Sternguard Veteran Sergeant",
      "Escouade de Vétérans d'Appui": "Sternguard Veteran",
      "Sergent Vétéran Bladeguard": "Bladeguard Veteran Sergeant",
      "Escouade de Vétérans Gardelames": "Bladeguard Veteran",
      "Sergent Eradicator": "Eradicator Sergeant",
      "Escouade Eradicator avec fusils fuseurs": "Eradicator",
      "Escouade Incursor": "Incursor",
      "Escouade Terminator": "Terminator"
    },
    equipmentAliases: {
      "Gantelets d'Ultramar": "Gauntlets of Ultramar",
      "Epée de l'Empereur": "Emperor's Sword",
      "Main de Domination": "Hand of Dominion",
      "Marteau Tonnerre": "Thunder Hammer",
      "Bouclier Tempête (PV)": "Storm Shield",
      "Pistolet bolter": "Bolt Pistol",
      "Epée tronçonneuse": "Chainsword",
      "Bolter lourd": "Heavy Bolter",
      "Pistolet bolter Lourd": "Heavy Bolt Pistol",
      "Arme énergétique de maître": "Master-crafted Power Sword",
      "Fusil fuseur": "Melta rifle",
      "Carabine bolter Occulus": "Occulus bolt carbine",
      "Paire de Lames de Combat": "Paired Combat Blades",
      "Bolter Tempête": "Storm Bolter",
      "Canon d'assaut": "Assault Cannon",
      "Gantelet énergétique": "Power Fist",
      "Mitrailleuse Grêle d'Acier Icarus jumelée": "Twin Icarus Ironhail Heavy Stubber",
      "Multi-lance-grenades Tempête à Fragmentation": "Fragstorm Grenade Launchers",
      "Canon Gatling Hécatombe": "Onslaught gatling cannon",
      "Macro Incinérateur à Plasma": "Macro plasma incinerator",
      "Nacelle lance-roquettes Icarus": "Icarus rocket pod",
      "Poing de Redemptor": "Redemptor fist",
      "Fusils bolters": "Bolt Rifles",
      "Bolter lourd jumelé": "Twin Heavy Bolter",
      "Poings de Brutalis": "Brutalis fists"
    },
    equipmentProfileAliases: {
      "Gantelets d'Ultramar - Tir": "➤ Gauntlets of Ultramar",
      "Gantelets d'Ultramar - Mêlée": "➤ Gauntlets of Ultramar",
      "Gantelets d'Ultramar - Coup de Massue": "➤ Gauntlets of Ultramar - Overhead Smash",
      "Epée de l'Empereur": "Epée de l'Empereur",
      "Main de Domination - Tir": "Main de Domination - Tir",
      "Main de Domination - Mêlée": "Main de Domination - Mêlée",
      "Macro Incinérateur à Plasma": [
        "Macro Incinérateur à Plasma - Standard",
        "Macro Incinérateur à Plasma - Surcharge"
      ],
      "Mitrailleuse Grêle d'Acier Icarus jumelée": "Mitrailleuse Ironhail Icarus jumelée",
      "Fusil fuseur": "Fusil fuseur",
      "Bolter lourd": "Bolter lourd",
      "Canon d'assaut": "Canon d'assaut",
      "Marteau Tonnerre": "Marteau Thunder",
      "Gantelet énergétique": "Gantelet énergétique",
      "Canon Gatling Hécatombe": "Canon Gatling Hécatombe",
      "Multi-lance-grenades Tempête à Fragmentation": "Multi-lance-grenades Tempête à Fragmentation",
      "Nacelle lance-roquettes Icarus": "Nacelle lance-roquettes Icarus",
      "Poing de Redemptor": "Poing de Redemptor",
      "Arme à feu d'artificier": [
        "Arme à feu d'artificier - Infernus",
        "Arme à feu d'artificier - Purgatus",
        "Arme à feu d'artificier - Damnatus"
      ]
    },
    equipmentProfileAliases: {
      "Gantelets d'Ultramar": [
        "Gantelets d'Ultramar - Tir",
        "Gantelets d'Ultramar - Mêlée",
        "Gantelets d'Ultramar - Coup de Massue"
      ],
      "Epée de l'Empereur": "Epée de l'Empereur",
      "Main de Domination": [
        "Main de Domination - Tir",
        "Main de Domination - Mêlée"
      ],
      "Marteau Tonnerre": "Marteau Thunder",
      "Bolter Tempête": "Bolter Storm",
      "Canon d'assaut": "Canon d'assaut",
      "Gantelet énergétique": "Gantelet énergétique",
      "Arme énergétique de maître": "Arme énergétique de maître",
      "Pistolet bolter": "Pistolet bolter",
      "Pistolet bolter Lourd": "Pistolet bolter Lourd",
      "Bolter lourd": "Bolter lourd",
      "Bolter lourd jumelé": "Bolter lourd jumelé",
      "Fusil fuseur": "Fusil fuseur",
      "Carabine bolter Occulus": "Carabine bolter Occulus",
      "Paire de Lames de Combat": "Paire de Lames de Combat",
      "Mitrailleuse Grêle d'Acier Icarus jumelée": "Mitrailleuse Ironhail Icarus jumelée",
      "Fusils bolters": "Fusils bolters",
      "Poings de Brutalis": "Poings de Brutalis",
      "Multi-lance-grenades Tempête à Fragmentation": "Multi-lance-grenades Tempête à Fragmentation",
      "Canon Gatling Hécatombe": "Canon Gatling Hécatombe",
      "Macro Incinérateur à Plasma": [
        "Macro Incinérateur à Plasma - Standard",
        "Macro Incinérateur à Plasma - Surcharge"
      ],
      "Nacelle lance-roquettes Icarus": "Nacelle lance-roquettes Icarus",
      "Poing de Redemptor": "Poing de Redemptor"
    },
    representedAbilityAliases: {
      "Mine Disruptrice": "Haywire Mine"
    },
    units: {
      "Escouade de Vétérans d'Appui": {
        equipmentAliases: {
          "Arme à feu d'artificier": "Artificer Firearm"
        }
      },
      "Escouade d'Assaut Terminator": {
        equipmentAliases: {
          "Bouclier Tempête (PV)": "Storm Shield"
        }
      },
      "Escouade Incursor": {
        equipmentAliases: {
          "Mine Disruptrice": "Haywire Mine"
        }
      }
    }
  },
  "imperium adeptus astartes deathwatch": {
    unitAliases: {
      "Capitaine en Armure Phobos": "Captain in Phobos Armour",
      "Lieutenant en Armure Phobos": "Lieutenant in Phobos Armour",
      "Archiviste en Armure Phobos": "Librarian in Phobos Armour",
      "Lieutenant avec arme combinée": "Lieutenant with Combi-weapon",
      "Escouade Reiver": "Reiver Squad",
      "[DW] Kill Team Spectrus": "Spectrus Kill Team",
      "Escouade Incursor": "Incursor Squad",
      "Escouade Scout": "Scout Squad",
      "Exo-harnais tactique Invictor": "Invictor Tactical Warsuit"
    },
    modelAliases: {
      "Escouade Reiver": "Reiver",
      "Escouade Incursor": "Incursor",
      "Escouade Scout": "Scout",
      "Exo-harnais tactique Invictor": "Invictor Tactical Warsuit"
    },
    equipmentAliases: {
      "Carabine bolter Instigator": "Instigator Bolt Carbine",
      "Pistolet bolter": "Bolt Pistol",
      "Couteau de combat": "Combat Knife",
      "Carabine bolter de maître": "Master-crafted Bolt Carbine",
      "Lames de Combat Monomoléculaires": "Monomolecular Combat Blades",
      "Arme de force": "Force Weapon",
      "Carabine Bolter": "Bolt Carbine",
      "Pistolet bolter spécialisé": "Special-issue Bolt Pistol",
      "Couteau de combat monomoléculaire": "Monomolecular Combat Knife",
      "Grav-chutes": "Grav-chutes",
      "Lance-grappin": "Grapnel launcher",
      "Carabine bolter d'élite Deathwatch": "Deathwatch Marksman Bolt Carbine",
      "Poings de Céramite": "Ceramite Fists",
      "Arquebuse laser": "Las Fusil",
      "Carabine bolter Occulus": "Occulus Bolt Carbine",
      "Paire de Lames de Combat": "Paired Combat Blades",
      "Bolter": "Boltgun",
      "Fusil de sniper": "Sniper Rifle",
      "Lance-missiles": "Missile Launcher",
      "Bolter lourd": "Heavy Bolter",
      "Lance-grenades Tempête à Fragmentation": "Fragstorm Grenade Launcher",
      "Mitrailleuses Grêle d'Acier": "Ironhail Heavy Stubbers",
      "Autocanon Grêle d'Acier jumelé": "Twin Ironhail Autocannon",
      "Gantelet Invictor": "Invictor Fist"
    },
    equipmentProfileAliases: {
      "Carabine bolter Instigator": "Carabine bolter Instigator",
      "Carabine bolter de maître": "Carabine bolter de maître",
      "Carabine Bolter": "Carabine Bolter",
      "Pistolet bolter spécialisé": "Pistolet bolter spécialisé",
      "Couteau de combat monomoléculaire": "Couteau de combat monomoléculaire",
      "Carabine bolter d'élite Deathwatch": "Carabine bolter d'élite Deathwatch",
      "Arquebuse laser": "Arquebuse laser",
      "Carabine bolter Occulus": "Carabine bolter Occulus",
      "Paire de Lames de Combat": "Paire de Lames de Combat",
      "Fusil de sniper": "Fusil de sniper",
      "Lance-missiles": [
        "Lance-missiles - Frag",
        "Lance-missiles - Antichar"
      ],
      "Mitrailleuses Grêle d'Acier": "Mitrailleuse Grêle d'Acier jumelée",
      "Autocanon Grêle d'Acier jumelé": "Autocanon Grêle d'Acier jumelé"
    },
    representedAbilityAliases: {
      "Châtiment": "Smite",
      "Mine Disruptrice": "Haywire Mine"
    },
    units: {
      "Escouade Reiver": {
        unitEquipmentSelectionCounts: {
          "Grav-chutes": { selectionCount:1, requireAllModels:true },
          "Lance-grappin": { selectionCount:1, requireAllModels:true }
        }
      }
    }
  },
  "imperium adeptus astartes space wolves": {
    unitAliases: {
      "[SW] Björn Main Funeste": "Bjorn the Fell-Handed",
      "[SW] Chasseurs Gris": "Grey Hunters",
      "[SW] Prêtre Loup": "Wolf Priest",
      "Meneur : [SW] Prêtre Loup": "Wolf Priest",
      "[SW] Griffes Sanglantes": "Blood Claws",
      "[SW] Ragnar Blackmane": "Ragnar Blackmane",
      "Meneur : [SW] Ragnar Blackmane": "Ragnar Blackmane",
      "[SW] Preneurs de Têtes Gardes Loups": "Wolf Guard Headtakers",
      "[SW] Scouts Space Wolves": "Wolf Scouts",
      "[SW] Terminators Gardes Loups": "Wolf Guard Terminators",
      "[SW] Logan Grimnar": "Logan Grimnar",
      "Meneur : [SW] Logan Grimnar": "Logan Grimnar",
      "[SW] Arjac Rockfist": "Arjac Rockfist",
      "Meneur : [SW] Arjac Rockfist": "Arjac Rockfist",
      "[SW] Loups Fenrissiens": "Fenrisian Wolves",
      "Dreadnought Ballistus": "Ballistus Dreadnought",
      "Dreadnought Brutalis": "Brutalis Dreadnought"
    },
    modelAliases: {
      "[SW] Björn Main Funeste": "Bjorn the Fell-Handed",
      "[SW] Prêtre Loup": "Wolf Priest",
      "[SW] Ragnar Blackmane": "Ragnar Blackmane",
      "[SW] Logan Grimnar": "Logan Grimnar",
      "[SW] Arjac Rockfist": "Arjac Rockfist",
      "Chef de Meute Chasseur Gris": "Grey Hunter Pack Leader",
      "[SW] Chasseurs Gris": "Grey Hunter",
      "Chef de Meute Griffe Sanglante": "Blood Claw Pack Leader",
      "[SW] Griffes Sanglantes": "Blood Claw",
      "[SW] Preneurs de Têtes Gardes Loups": "Wolf Guard Headtaker",
      "Chef de Meute Terminator Garde Loup": "Wolf Guard Terminator Pack Leader",
      "[SW] Terminators Gardes Loups": "Wolf Guard Terminator",
      "Chef de Meute Scout": "Wolf Scout Pack Leader",
      "Scouts Space Wolves": "Wolf Scout",
      "Loup de Chasse": "Hunting Wolf",
      "[SW] Loups Fenrissiens": "Fenrisian Wolf",
      "Dreadnought Ballistus": "Ballistus Dreadnought",
      "Dreadnought Brutalis": "Brutalis Dreadnought"
    },
    equipmentAliases: {
      "Bouclier Tempête (Invu)": "Storm Shield",
      "Canon d'assaut": "Assault cannon",
      "Lance-flammes lourd": "Heavy flamer",
      "Sûregriffe": "Trueclaw",
      "Carabine Bolter": "Bolt carbine",
      "Pistolet bolter": "Bolt Pistol",
      "Epée tronçonneuse": "Chainsword",
      "Pistolet bolter Absolvor": "Absolvor bolt pistol",
      "Crozius arcanum": "Crozius arcanum",
      "Pistolet à plasma": "Plasma pistol",
      "Couteau de combat": "Combat knife",
      "Arme énergétique": "Power weapon",
      "Griffes et crocs": "Teeth and claws",
      "Bolter Tempête": "Storm Bolter",
      "Arme énergétique de maître": "Master-crafted power weapon",
      "Bouclier Tempête (PV)": "Storm Shield",
      "Hache Morkaï": "Axe Morkai",
      "Tyrnak et Fenrir": "Tyrnak and Fenrir",
      "Marteau à Ennemis": "Foehammer",
      "Bolters Tempête": "Storm Bolters",
      "Canon laser Ballistus": "Ballistus Lascannon",
      "Lance-missiles Ballistus": "Ballistus missile launcher",
      "Pieds blindés": "Armoured feet",
      "Bolter lourd jumelé": "Twin Heavy Bolter",
      "Fusils bolters": "Bolt Rifles",
      "Mitrailleuse Grêle d'Acier Icarus jumelée": "Twin Icarus Ironhail Heavy Stubber",
      "Poings de Brutalis": "Brutalis fists"
    },
    equipmentProfileAliases: {
      "Hache Morkaï": [
        "Hache Morkaï - Frappe",
        "Hache Morkaï - Balayage"
      ],
      "Tyrnak et Fenrir": "Tymak et Fenrir",
      "Pistolet à plasma": [
        "Pistolet à plasma - Standard",
        "Pistolet à plasma - Surcharge"
      ],
      "Marteau à Ennemis": [
        "Marteau à Ennemis - Tir",
        "Marteau à Ennemis - Mêlée"
      ],
      "Lance-missiles Ballistus": [
        "Lance-missiles Ballistus - Frag",
        "Lance-missiles Ballistus - Antichar"
      ]
    }
  },
  "imperium agents of the imperium": {
    unitAliases: {
      "Assassin Eversor": "Eversor Assassin",
      "Assassin Callidus": "Callidus Assassin",
      "Inquisitrice Draxus": "Inquisitor Draxus",
      "Assassin Culexus": "Culexus Assassin",
      "Inquisiteur Kroyle": "Inquisitor Kroyle",
      "Navigateur": "Navigator",
      "Prêtre du Ministorum": "Ministorum Priest",
      "Inquisiteur": "Inquisitor",
      "Capitaine du Guet Artemis": "Watch Captain Artemis",
      "Maître du Guet": "Watch Master",
      "Escouade Vigilant": "Vigilant Squad",
      "Agents Inquisitoriaux": "Inquisitorial Agents",
      "Cosmomarins en armes": "Voidsmen-at-Arms",
      "Entourage de Libre Marchand": "Rogue Trader Entourage",
      "Entourage de Libre-Marchand": "Rogue Trader Entourage",
      "Escouade Subductor": "Subductor Squad",
      "Sapeurs de la Marine Impériale": "Imperial Navy Breachers",
      "Inquisitrice Greyfax": "Inquisitor Greyfax",
      "Inquisiteur Coteaz": "Inquisitor Coteaz",
      "Escouade d'Exaction": "Exaction Squad",
      "Chimera Inquisitorial": "Inquisitorial Chimera",
      "Rhino Impérial": "Imperial Rhino"
    },
    modelAliases: {
      "Assassin Eversor": "Eversor Assassin",
      "Assassin Callidus": "Callidus Assassin",
      "Inquisitrice Draxus": "Inquisitor Draxus",
      "Assassin Culexus": "Culexus Assassin",
      "Inquisiteur Kroyle": "Inquisitor Kroyle",
      "Navigateur": "Navigator",
      "Prêtre du Ministorum": "Ministorum Priest",
      "Inquisiteur": "Inquisitor",
      "Sergent d'armes Navis": "Navis Sergeant-at-Arms",
// Verified French ALN labels mapped to the pinned English catalogue vocabulary.
// Keep these mappings explicit: unresolved or ambiguous equipment must still fail closed.
const { normalizeCatalogueName } = require("./catalogue-resolver");

const DEFAULT_FACTION_ALIASES = {
  "imperium adepta sororitas": {
    unitAliases: {
      "Chanoinesse": "Canoness",
      "Hospitalière": "Hospitaller",
      "Escouade Retributor": "Retributor Squad",
      "Escouade Zéphyrine": "Zephyrim Squad",
      "Sainte Célestine": "Saint Celestine"
    },
    modelAliases: {
      "Sœur Supérieure": "Sister Superior",
      "Escouade de Soeurs de Bataille": "Battle Sister",
      "Sacro-Sainte Supérieure": "Sacresant Superior",
      "Célestes Sacro-saintes": "Celestian Sacresant",
      "Séraphine Supérieure": "Seraphim Superior",
      "Escouade Séraphine": "Seraphim",
      "Chanoinesse": "Canoness",
      "Chanoinesse à réacteur dorsal": "Canoness with Jump Pack",
      "Hospitalière": "Hospitaller",
      "Retributor Supérieure": "Retributor Superior",
      "Escouade Retributor": "Retributor",
      "Zéphyrine Supérieure": "Zephyrim Superior",
      "Escouade Zéphyrine": "Zephyrim",
      "Célestine": "Celestine",
      "Geminae Superia": "Geminae Superia"
    },
    equipmentAliases: {
      "Bolter": "Boltgun",
      "Pistolet bolter": "Bolt pistol",
      "Arme de corps à corps": "Close combat weapon",
      "Armes de corps à corps": "Close combat weapon",
      "Arme énergétique": "Power weapon",
      "Épée énergétique": "Power weapon",
      "Epée énergétique": "Power weapon",
      "Masse sanctifiée": "Hallowed mace",
      "Lance-flammes du Ministorum": "Ministorum flamer",
      "Lance-flammes lourd du Ministorum": "Ministorum heavy flamer",
      "Lance-flammes léger du Ministorum": "Ministorum hand flamer",
      "Bolter lourd": "Heavy bolter",
      "Bolter storm d'Artificier": "Artificer-crafted storm bolter",
      "Bolter condemnor": "Condemnor boltgun",
      "Multi-fuseur": "Multi-melta",
      "Fouets Neuraux": "Neural whips",
      "Arco-fléaux": "Arco-flails",
      "Eviscerator de Pénitent": "Penitent eviscerator",
      "Hallebarde consacrée": "Blessed halberd",
      "Sceptre d'office": "Rod of Office",
      "Outils Chirurgicaux": "Chirurgeon's tools",
      "Lance d'Illumination": "Lance of Illumination",
      "Lance-missiles Parangon": "Paragon missile launcher",
      "La Lame Ardente": "The Ardent Blade"
    },
    equipmentProfileAliases: {
      "Lance d'Illumination": [
        "➤ Lance of Illumination - Strike",
        "➤ Lance of Illumination - Sweep"
      ],
      "Lance-missiles Parangon": [
        "➤ Paragon missile launcher - Prioris",
        "➤ Paragon missile launcher - Sanctorum"
      ],
      "La Lame Ardente": [
        "➤ The Ardent Blade - Ranged",
        "➤ The Ardent Blade - Melee"
      ]
    },
    units: {
      "Célestes Sacro-saintes": {
        unitEquipmentAssignments: {
          "Pistolet bolter": "Celestian Sacresant",
          "Masse sanctifiée": "Celestian Sacresant"
        }
      },
      "Escouade de Soeurs de Bataille": {
        unitEquipmentAssignments: {
          "Bolter": "Battle Sister",
          "Pistolet bolter": "Battle Sister",
          "Arme de corps à corps": "Battle Sister"
        }
      },
      "Escouade Séraphine": {
        unitEquipmentAssignments: {
          "Arme de corps à corps": "Seraphim"
        }
      }
    }
  },
  "imperium astra militarum": {
    unitAliases: {
      "Fantômes de Gaunt": "Gaunt's Ghosts",
      "Commandant de Leman Russ": "Leman Russ Commander",
      "Commandant de Rogal Dorn": "Rogal Dorn Commander",
      "Psyker Primaris": "Primaris Psyker",
      "Taurox Primus": "Taurox Prime",
      "Troupes de Choc Cadiennes": "Cadian Shock Troops",
      "Escouade d'état-major du Militarum Tempestus": "Militarum Tempestus Command Squad",
      "Pupilles du Tempestus": "Tempestus Scions",
      "Sapeurs de Krieg": "Krieg Combat Engineers"
    },
    modelAliases: {
      "Colonel Colm Corbec": "Colm Corbec",
      "Colonel-Commisaire Ibram Gaunt": "Ibram Gaunt",
      "Maitre sniper Hlaine Larkin": "Hlaine Larkin",
      "Major Elim Rawne": "Elim Rawne",
      "Sergent scout Dan Mkoll": "Oan Mkoll",
      "Soldat Bragg \"Essaye encore\"": "'Try Again' Bragg",
      "Commandant de Leman Russ": "Leman Russ Commander",
      "Commandant de Rogal Dorn": "Rogal Dorn Commander",
      "Psyker Primaris": "Primaris Psyker",
      "Taurox Primus": "Taurox Prime",
      "Sergent de Choc": "Shock Trooper Sergeant",
      "Troupes de Choc Cadiennes": "Shock Trooper",
      "Fils du Tempestus": "Tempestus Scion",
      "Pupilles du Tempestus": "Tempestus Scion",
      "Tempestor Primus": "Tempestor Prime",
      "Tempestor": "Tempestor",
      "Maître du Guet Ingénieur": "Krieg Engineer Watchmaster",
      "Sapeurs de Krieg": "Krieg Combat Engineer"
    },
    equipmentAliases: {
      "Canon laser": "Lascannon",
      "Autocanon Exterminator": "Exterminator autocannon",
      "Bolter lourd": "Heavy bolter",
      "Missile traqueur": "Hunter-killer missile",
      "Mitrailleuse": "Heavy stubber",
      "Chenilles blindées": "Armoured tracks",
      "Autocanon Coaxial": "Coaxial autocannon",
      "Canon Opressor": "Oppressor cannon",
      "Canon Pulveriser": "Pulveriser cannon",
      "Fuseur": "Meltagun",
      "Multi-fuseur": "Multi-melta",
      "Masse de Taurogryn": "Bullgryn maul",
      "Bouclier de Brute": "Brute Shield",
      "Fusil laser": "Lasgun",
      "Fusil à plasma": "Plasma gun",
      "Arme de corps à corps": "Close combat weapon",
      "Emetteur vox": "Vox-caster",
      "Pistolet bolter": "Bolt pistol",
      "Dague du Tempestus": "Tempestus dagger",
      "Fusil radiant à salves": "Hot-shot volley gun",
      "Lance-flammes": "Flamer",
      "Pistolet laser": "Laspistol",
      "Arme de Force": "Force weapon",
      "Maelstrom Psychique": "Psychic Maelstrom",
      "Canon Gatling Taurox": "Taurox gatling cannon",
      "Bolter Storm": "Storm bolter",
      "Autocanon jumelé": "Twin autocannon",
      "Epée tronçonneuse": "Chainsword",
      "Épée tronçonneuse": "Chainsword",
      "Arme énergétique": "Power weapon"
    },
    units: {
      "Escouade d'état-major du Militarum Tempestus": {
        equipmentAliases: {
          "Sceptre de commandement": "Command Rod",
          "Medipac": "Medi-pack",
          "Pistolet Radiant Laser": "Hot-shot laspistol"
        },
        unitEquipmentAssignments: {
          "Medipac": "Tempestus Scion",
          "Pistolet Radiant Laser": "Tempestus Scion"
        }
      },
      "Pupilles du Tempestus": {
        equipmentAliases: {
          "Pistolet à plasma": "Plasma pistol",
          "Fusil radiant laser": "Hot-shot lasgun",
          "Fuseur": "Meltagun",
          "Fusil à plasma": "Plasma gun",
          "Pistolet Radiant Laser": "Hot-shot laspistol",
          "Arme de corps à corps": "Close combat weapon",
          "Emetteur vox": "Vox-caster"
        },
        equipmentProfileAliases: {
          "Pistolet à plasma": [
            "Pistolet à plasma - Standard",
            "Pistolet à plasma - Surcharge"
          ],
          "Fusil à plasma": [
            "Fusil à plasma - Standard",
            "Fusil à plasma - Surcharge"
          ]
        },
        unitEquipmentAssignments: {
          "Fusil radiant laser": "Tempestus Scion",
          "Fuseur": "Tempestus Scion",
          "Fusil à plasma": "Tempestus Scion",
          "Pistolet Radiant Laser": "Tempestus Scion",
          "Arme de corps à corps": "Tempestus Scion",
          "Emetteur vox": "Tempestus Scion"
        }
      },
      "Sapeurs de Krieg": {
        equipmentAliases: {
          "Lance-flammes léger": "Flamer",
          "Pistolet mitrailleur": "Autopistol",
          "Fusil à pompe de combat": "Combat shotgun",
          "Mine Télécommandée": "Remote Mine"
        },
        unitEquipmentAssignments: {
          "Pistolet mitrailleur": "Krieg Combat Engineer",
          "Fusil à pompe de combat": "Krieg Combat Engineer",
          "Lance-flammes": "Krieg Combat Engineer",
          "Arme de corps à corps": "Krieg Combat Engineer",
          "Mine Télécommandée": "Krieg Combat Engineer"
        }
      },
      "Psyker Primaris": {
        equipmentAliases: {
          "Maelstrom Psychique": "Psychic Maelstrom",
          "Pistolet laser": "Laspistol",
          "Arme de Force": "Force weapon"
        }
      },
      "Troupes de Choc Cadiennes": {
        equipmentAliases: {
          "Fusil d'assaut de sergent": "Sergeant's autogun",
          "Epée tronçonneuse": "Chainsword"
        }
      }
    }
  },
"imperium adeptus mechanicus": {
    unitAliases: {
      "Patrouilleurs Skitarii": "Skitarii Vanguard",
      "Rangers Skitarii": "Skitarii Rangers",
      "Technoarchéologue": "Technoarcheologist",
      "Brècheurs Kataphron": "Kataphron Breachers",
      "Technoprêtre Manipulus": "Tech-Priest Manipulus",
      "Destructeurs Kataphron": "Kataphron Destroyers",
      "Désintégrateur Skorpius": "Skorpius Disintegrator",
      "Ferro-échassiers Ballistarii": "Ironstrider Ballistarii",
      "Onagre des Dunes": "Onager Dunecrawler",
      "Robots Kastelan": "Kastelan Robots",
      "Compilateur Cybernétique": "Cybernetica Datasmith"
    },
    modelAliases: {
      "Patrouilleurs Skitarii": "Skitarii Vanguard",
      "Vanguard Alpha": "Skitarii Vanguard Alpha",
      "Rangers Skitarii": "Skitarii Ranger",
      "Ranger Alpha": "Skitarii Ranger Alpha",
      "Technoarchéologue": "Technoarcheologist",
      "Brècheurs Kataphron": "Kataphron Breacher",
      "Technoprêtre Manipulus": "Tech-Priest Manipulus",
      "Destructeurs Kataphron": "Kataphron Destroyer",
      "Désintégrateur Skorpius": "Skorpius Disintegrator",
      "Ferro-échassiers Ballistarii": "Ironstrider Ballistarii",
      "Onagre des Dunes": "Onager Dunecrawler",
      "Robots Kastelan": "Kastelan Robot",
      "Compilateur Cybernétique": "Cybernetica Datasmith"
    },
    enhancementAliases: {
      "[Cohorte d'Eradication] Amplificateur de Sceau Martial": "Martial Signatum Amplificator",
      "[Cohorte Cybernetica] Nécromécanicien": "Necromechanic"
    },
    units: {
      "Thulia Ghuld": {
        equipmentAliases: {
          "Résonateur à conversion de classe Jericho": "Jericho-class conversion resonator",
          "Bâton de la forge Guerrière": "Rod of the War Forge"
        },
        equipmentProfileAliases: {
          "Résonateur à conversion de classe Jericho": [
            "Résonateur à conversion de classe Jericho - Impact titanesque",
            "Résonateur à conversion de classe Jericho - Onde de choc"
          ],
          "Bâton de la forge Guerrière": [
            "Bâton de la forge Guerrière - Frappe",
            "Bâton de la forge Guerrière - Balayage"
          ]
        }
      },
      "Patrouilleurs Skitarii": {
        equipmentAliases: {
          "Carabine à radium": "Radium carbine",
          "Arquebuse Transuranique": "Transuranic arquebus",
          "Electrofusil": "Arc rifle",
          "Tromblon à Plasma": "Plasma caliver",
          "Arme de corps à corps": "Close combat weapon"
        },
        equipmentProfileAliases: {
          "Tromblon à Plasma": [
            "Tromblon à Plasma - Standard",
            "Tromblon à Plasma - Surcharge"
          ]
        }
      },
      "Rangers Skitarii": {
        unitEquipmentAssignments: {
          "Fusil Galvanique": "Skitarii Ranger",
          "Arme de corps à corps": "Skitarii Ranger"
        },
        equipmentAliases: {
          "Fusil Galvanique": "Galvanic rifle",
          "Arquebuse Transuranique": "Transuranic arquebus",
          "Electrofusil": "Arc rifle",
          "Tromblon à Plasma": "Plasma caliver",
          "Arme de corps à corps": "Close combat weapon",
          "Omnispex": "Omnispex",
          "Pistolet du Mechanicus": "Mechanicus pistol",
          "Arme de mêlée d'Alpha": "Alpha combat weapon"
        },
        equipmentProfileAliases: {
          "Tromblon à Plasma": [
            "Tromblon à Plasma - Standard",
            "Tromblon à Plasma - Surcharge"
          ]
        }
      },
      "Technoarchéologue": {
        equipmentAliases: {
          "Pistolet du Mechanicus": "Mechanicus pistol",
          "Servo-pince à électrode": "Servo-arc claw"
        }
      },
      "Brècheurs Kataphron": {
        equipmentAliases: {
          "Electrofusil lourd": "Heavy arc rifle",
          "Pince hydraulique": "Hydraulic claw"
        }
      },
      "Technoprêtre Manipulus": {
        equipmentAliases: {
          "Lance Magnarail": "Magnarail lance",
          "Bâton de l'Omnimessie": "Omnissian staff"
        }
      },
      "Destructeurs Kataphron": {
        equipmentAliases: {
          "Eclateur à phosphore": "Phosphor blaster",
          "Couleuvrine à plasma": "Kataphron plasma culverin",
          "Lance-flammes Cognis": "Cognis flamer",
          "Arme de corps à corps": "Close combat weapon"
        },
        equipmentProfileAliases: {
          "Couleuvrine à plasma": [
            "Couleuvrine à plasma - Standard",
            "Couleuvrine à plasma - Surcharge"
          ]
        }
      },
      "Désintégrateur Skorpius": {
        equipmentAliases: {
          "Mitrailleuse Cognis": "Cognis heavy stubber",
          "Lance-missiles Disruptor": "Disruptor missile launcher",
          "Canon Ferrumite": "Ferrumite cannon",
          "Coque blindée": "Armoured hull"
        }
      },
      "Ferro-échassiers Ballistarii": {
        equipmentAliases: {
          "Autocanon Cognis jumelé": "Twin cognis autocannon",
          "Pieds de Ferro-échassier": "Ironstrider feet"
        }
      },
      "Onagre des Dunes": {
        equipmentAliases: {
          "Eclateur à Phosphore Lourd Onagre Jumelé": "Twin Onager heavy phosphor blaster",
          "Mitrailleuse Cognis": "Cognis heavy stubber",
          "Pattes d'Onagre des dunes": "Dunecrawler legs",
          "Datacâble à large spectre": "Broad spectrum data-tether"
        }
      },
      "Robots Kastelan": {
        equipmentAliases: {
          "Crémateur Incendine": "Incendine combustor",
          "Paire de poings de Kastelan": "Twin Kastelan fist"
        }
      },
      "Compilateur Cybernétique": {
        equipmentAliases: {
          "Pistolet du Mechanicus": "Mechanicus pistol",
          "Gantelet énergétique": "Power fist"
        }
      }
    }
  },
  "imperium imperial knights": {
    unitAliases: {
      "Chevalier Castellan": "Knight Castellan",
      "Chevalier Cerastus Lancier": "Cerastus Knight Lancer",
      "Chevalier Destrier": "Knight Destrier",
      "Armigère Hastaire": "Armiger Warglaive",
      "Armigère Helvérien": "Armiger Helverin"
    },
    modelAliases: {
      "Chevalier Castellan": "Knight Castellan",
      "Chevalier Cerastus Lancier": "Cerastus Knight Lancer",
      "Chevalier Destrier": "Knight Destrier",
      "Armigère Hastaire": "Armiger Warglaive",
      "Armigère Helvérien": "Armiger Helverin"
    },
    equipmentAliases: {
      "Fuseur jumelé": "Twin meltagun",
      "Lance-missiles Shieldbreaker": "Shieldbreaker missile launcher",
      "Canon Siegebreaker jumelé": "Twin siegebreaker cannon",
      "Décimateur Plasma": "Plasma decimator",
      "Lance Volcano": "Volcano lance",
      "Pieds titanesques": "Titanic feet",
      "Cerastus shock lance": "Cerastus shock lance",
      "Bombarde frag": "Frag bombard",
      "Canon gatling châtieur": "Chastiser gatling cannon",
      "Mitrailleuse Questoris": "Questoris heavy stubber",
      "Lance thermique": "Thermal spear",
      "Fuseur": "Meltagun",
      "Bitronçonneur Reaper": "Reaper chain-cleaver",
      "Autocanon Armigère": "Armiger autocannon",
      "Pieds blindés": "Armoured feet"
    },
    equipmentProfileAliases: {
      "Décimateur Plasma": [
        "Décimateur Plasma - Standard",
        "Décimateur Plasma - Surcharge"
      ],
      "Bitronçonneur Reaper": [
        "Bitronçonneur Reaper - Frappe",
        "Bitronçonneur Reaper - Balayage"
      ]
    },
    units: {
      "Chevalier Castellan": {
        enhancementAliases: {
          "[Briseurs d'Ennemis Dominus] Autochargeurs archéotechnologiques": "Archeotech Autoloaders"
        }
      }
    }
  },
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
      "Coque blindée": "Armoured hull",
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
      "Pion de Temple Aspect": "Aspect Shrine Token",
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
      "Lance-missiles": "Missile launcher"
    },
    equipmentProfileAliases: {
      "Lance-missiles": ["Lance-missiles Aeldari - Trait stellaire", "Lance-missiles Aeldari - Eruption solaire"],
      "Lance-missiles Aeldari": ["Lance-missiles Aeldari - Trait stellaire", "Lance-missiles Aeldari - Eruption solaire"],
      "Lance chantante": ["Lance chantante - Tir", "Lance chantante - Mêlée"]
    },
    enhancementAliases: {
      "[Conclave Spectral] Sceptre de Kurnos": "Stave of Kurnous"
    },
    units: {
      "Gardiens Défenseurs": {
        unitEquipmentAssignments: {
          "Arme de corps à corps": "Guardian Defender"
        }
      }
    }
  },
  "xenos drukhari": {
    unitAliases: {
      "Dame Malys": "Lady Malys",
      "Archonte": "Archon",
      "Guerriers Kabalites": "Kabalite Warriors",
      "Saccageur": "Raider",
      "Ravageur": "Ravager",
      "Fléaux avec armes lourdes": "Scourges with Heavy Weapons",
      "Incubes": "Incubi",
      "Mandragores": "Mandrakes",
      "Cérastes": "Wyches",
      "Succube": "Succubus",
      "Lelith Hesperax": "Lelith Hesperax",
      "Gorgones": "Wracks",
      "Hémoncule": "Haemonculus",
      "Ecumeurs": "Reavers",
      "Hellions": "Hellions"
    },
    modelAliases: {
      "Dame Malys": "Lady Malys",
      "Archonte": "Archon",
      "Succube": "Succubus",
      "Hémoncule": "Haemonculus",
      "Saccageur": "Raider",
      "Ravageur": "Ravager"
    },
    units: {
      "Dame Malys": {
        equipmentAliases: {
          "Eventail Rasoir": "Razor fan",
          "Lame de la Dame": "Lady's Blade"
        }
      },
      "Archonte": {
        equipmentAliases: {
          "Pistolet éclateur": "Splinter pistol",
          "Lame dessicante": "Huskblade",
          "Générateur d'Ombre": "Shadowfield"
        }
      },
      "Guerriers Kabalites": {
        modelAliases: {
          "Guerriers Kabalites": "Kabalite Warrior"
        },
        unitEquipmentAssignments: {
          "Fusil éclateur": "Kabalite Warrior",
          "Arme de corps à corps": "Kabalite Warrior"
        },
        equipmentAliases: {
          "Fusil éclateur": "Splinter rifle",
          "Canon éclateur": "Splinter cannon",
          "Disloqueur": "Blaster",
          "Lacérateur": "Shredder",
          "Lance de Ténèbres": "Dark lance",
          "Arme de corps à corps": "Close combat weapon",
          "Pistolet disloqueur": "Blast pistol",
          "Arme énergétique": "Power weapon",
          "Lance-grenades phantasme": "Phantasm Grenade Launcher"
        }
      },
      "Saccageur": {
        equipmentAliases: {
          "Lance de Ténèbres": "Dark lance",
          "Ailerons acérés": "Bladevanes and chainsnares"
        }
      },
      "Venom": {
        equipmentAliases: {
          "Canon éclateur": "Splinter cannon",
          "Ailerons acérés": "Bladevanes"
        }
      },
      "Fléaux avec armes lourdes": {
        modelAliases: {
          "Fléaux avec armes lourdes": "Scourge"
        },
        unitEquipmentAssignments: {
          "Arme de corps à corps": "Scourge"
        },
        equipmentAliases: {
          "Lance de Ténèbres": "Dark lance",
          "Arme de corps à corps": "Close combat weapon",
          "Pistolet disloqueur": "Blast pistol",
          "Arme énergétique": "Power weapon"
        }
      },
      "Incubes": {
        modelAliases: {
          "Incubes": "Incubi"
        },
        unitEquipmentAssignments: {
          "Klaive": "Incubi"
        },
        equipmentAliases: {
          "Klaive": "Klaive",
          "Demiklaives": "Demiklaives",
          "Pion de Temple Incube": "Incubi Shrine Token"
        },
        equipmentProfileAliases: {
          "Demiklaives": [
            "Demiklaives - lame unique",
            "Demiklaives - lames jumelles"
          ]
        }
      },
      "Cérastes": {
        modelAliases: {
          "Cérastes": "Wych"
        },
        equipmentAliases: {
          "Pistolet disloqueur": "Blast pistol",
          "Arme énergétique": "Power weapon",
          "Pistolet éclateur": "Splinter pistol",
          "Lame d'Hekatarii": "Hekatarii blade",
          "Lame de Gladiatrice": "Gladiatorial weapons"
        },
        unitEquipmentAssignments: {
          "Pistolet éclateur": "Wych",
          "Lame d'Hekatarii": "Wych",
          "Lame de Gladiatrice": "Wych"
        }
      },
      "Ecumeurs": {
        modelAliases: {
          "Champion de l'Arène": "Arena Champion",
          "Ecumeurs": "Reaver"
        },
        equipmentAliases: {
          "Fusil éclateur": "Splinter rifle",
          "Pistolet éclateur": "Splinter pistol",
          "Lance de feu": "Heat lance",
          "Ailerons acérés": "Bladevanes",
          "Chapelets de caltrops": "Cluster caltrops"
        }
      },
      "Gorgones": {
        modelAliases: {
          "Gorgones": "Wrack"
        },
        equipmentAliases: {
          "Fusil vitrificateur": "Hexrifle",
          "Liquefactor": "Liquifier gun",
          "Ossefactor": "Ossefactor",
          "Outils de torture jumelés": "Twin torturer's tools",
          "Outil de torture": "Torturer's tool",
          "Pistolet hypodermique": "Stinger pistol",
          "Arme énergétique": "Power weapon"
        },
        unitEquipmentAssignments: {
          "Fusil vitrificateur": "Wrack",
          "Liquefactor": "Wrack",
          "Ossefactor": "Wrack",
          "Outils de torture jumelés": "Wrack",
          "Outil de torture": "Wrack"
        }
      },
      "Mandragores": {
        equipmentAliases: {
          "Ombreflamme": "Baleblast",
          "Lame d'acier-miroir": "Glimmersteel blade"
        }
      },
      "Cronos": {
        equipmentAliases: {
          "Siphon mental": "Spirit syphon",
          "Vortex mental": "Spirit vortex",
          "Tentacules psychophages": "Spirit-leech tentacles"
        }
      },
      "Ravageur": {
        equipmentAliases: {
          "Lance de Ténèbres": "Dark lance",
          "Canon désintégrateur": "Disintegrator cannon",
          "Ailerons acérés": "Bladevanes"
        }
      },
      "Hellions": {
        modelAliases: {
          "Hellions": "Hellion"
        },
        equipmentAliases: {
          "Modules éclateurs": "Splinter pods",
          "Vouge infernal": "Hellglaive",
          "Griffe étourdissante": "Stunclaw",
          "Lance-grenades phantasme": "Phantasm Grenade Launcher"
        },
        unitEquipmentAssignments: {
          "Modules éclateurs": "Hellion",
          "Vouge infernal": "Hellion"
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
      "chaos emperor s children": {
    unitAliases: {
      "Infracteurs": "Infractors",
      "Seigneur Exultant": "Lord Exultant",
      "Tourmenteurs": "Tormentors",
      "Rhino du Chaos": "Chaos Rhino",
      "Marines du Vacarme": "Noise Marines",
      "Terminators du Chaos": "Chaos Terminators",
      "Seigneur Kakophoniste": "Lord Kakophonist",
      "Ferrocerberus": "Maulerfiend",
      "Seigneur Exultant": "Lord Exultant",
      "Seigneur Kakophoniste": "Lord Kakophonist"
    },
    modelAliases: {
      "Obsessif": "Obsessionist",
      "Infracteurs": "Infractor",
      "Tourmenteurs": "Tormentor",
      "Discordant": "Disharmonist",
      "Marines du Vacarme": "Noise Marine",
      "Champion Terminator": "Terminator Champion",
      "Terminators du Chaos": "Chaos Terminator",
      "Ferrocerberus": "Maulerfiend",
      "Seigneur Exultant": "Lord Exultant",
      "Seigneur Kakophoniste": "Lord Kakophonist"
    },
    units: {
      "Infracteurs": {
        equipmentAliases: {
          "Pistolet à plasma": "Plasma pistol",
          "Fouet d'Extase": "Rapture lash",
          "Pistolet bolter": "Bolt pistol",
          "Icône de l'Excès": "Icon of Excess"
        },
        unitEquipmentAssignments: {
          "Pistolet bolter": "Infractor"
        }
      },
      "Tourmenteurs": {
        equipmentAliases: {
          "Pistolet à plasma": "Plasma pistol",
          "Fouet d'Extase": "Rapture lash",
          "Icône de l'Excès": "Icon of Excess"
        }
      },
      "Rhino du Chaos": {
        equipmentAliases: {
          "Combi-Bolter": "Combi-bolter"
        }
      },
      "Ferrocerberus": {
        equipmentAliases: {
          "Découpeurs à magma": "Magma cutters",
          "Poings de Ferrocerberus": "Maulerfiend fists"
        }
      }
    }
  },
"chaos thousand sons": {
    equipmentAliases: {
      "Lame de Magnus": "Blade of Magnus",
      "Fléau Maléfique": "Malefic Curse",
      "Combi-bolter Inferno": "Inferno combi-bolter",
      "Khopesh prosperien": "Prosperine khopesh",
      "Lame de Tzaangor": "Tzaangor blades",
      "Vortex Warp": "Warp vortex"
    },
    equipmentProfileAliases: {
      "Lame de Magnus": [
        "Lame de Magnus - frappe",
        "Lame de Magnus - balayage"
      ],
      "Vortex Warp": [
        "Vortex Warp - décharge",
        "Vortex Warp - faisceau",
        "Vortex Warp - torrent"
      ]
    },
    units: {
      "Terminators du Scarabée Occulte": {
        unitEquipmentAssignments: {
          "Combi-bolter Inferno": "Scarab Occult Terminator",
          "Khopesh prosperien": "Scarab Occult Terminator"
        }
      }
    }
  },
"chaos world eaters": {
    unitAliases: {
      "Prince Démon de Khorne": "Daemon Prince of Khorne",
      "Berzerks de Khorne": "Khorne Berzerkers",
      "Seigneur sur Juggernaut": "Lord on Juggernaut",
      "Khârn le Félon": "Khârn the Betrayer",
      "Chakhals": "Jakhals",
      "Octoliés": "Eightbound",
      "Octoliés Exaltés": "Exalted Eightbound",
      "Occilié": "Slaughterbound",
      "Ferrocerberus": "Maulerfiend"
    },
    modelAliases: {
      "Prince Démon de Khorne": "Daemon Prince of Khorne",
      "Champion Berzerk": "Khorne Berzerker Champion",
      "Berzerks de Khorne": "Khorne Berzerker",
      "Seigneur sur Juggernaut": "Lord on Juggernaut",
      "Khârn le Félon": "Khârn the Betrayer",
      "Déshonoré": "Dishonoured",
      "Chakhals": "Jakhal",
      "Champion Octolié": "Eightbound Champion",
      "Octoliés": "Eightbound",
      "Champion Octolié Exalté": "Exalted Eightbound Champion",
      "Octoliés Exaltés": "Exalted Eightbound",
      "Occilié": "Slaughterbound",
      "Ferrocerberus": "Maulerfiend"
    },
    units: {
      "Prince Démon de Khorne": {
        equipmentAliases: {
          "Canon Infernal": "Infernal cannon",
          "Armes infernales": "Hellforged weapons"
        },
        equipmentProfileAliases: {
          "Armes infernales": [
            "Armes infernales - Balayage",
            "Armes infernales - Frappe"
          ]
        },
        enhancementAliases: {
          "[Vaisseaux de la Colère] Portail vers la Gloire": "Gateways to Glory"
        }
      },
      "Berzerks de Khorne": {
        equipmentAliases: {
          "Pistolet bolter": "Bolt pistol",
          "Tronçonneuse de Berzerk": "Chainblade"
        },
        unitEquipmentAssignments: {
          "Pistolet bolter": "Khorne Berzerker",
          "Tronçonneuse de Berzerk": "Khorne Berzerker"
        }
      },
      "Seigneur sur Juggernaut": {
        equipmentAliases: {
          "Pistolet à plasma": "Plasma pistol"
        },
        equipmentProfileAliases: {
          "Pistolet à plasma": [
            "Pistolet à plasma - Standard",
            "Pistolet à plasma - Surcharge"
          ]
        },
        enhancementAliases: {
          "[Vaisseaux de la Colère] Archi-Massacreur": "Archslaughterer"
        }
      },
      "Khârn le Félon": {
        equipmentAliases: {
          "Pistolet à plasma": "Plasma pistol"
        },
        equipmentProfileAliases: {
          "Pistolet à plasma": [
            "Pistolet à plasma - Standard",
            "Pistolet à plasma - Surcharge"
          ]
        }
      },
      "Chakhals": {
        equipmentAliases: {
          "Pistolet-mitrailleur": "Autopistol",
          "Lames tronçonneuses de Chakhal": "Chainblades",
          "Paire de mutilateurs": "Paired manglers"
        },
        unitEquipmentAssignments: {
          "Pistolet-mitrailleur": "Jakhal",
          "Lames tronçonneuses de Chakhal": "Jakhal"
        }
      },
      "Octoliés": {
        equipmentAliases: {
          "Lames tronçonneuses": "Chainblades"
        },
        unitEquipmentAssignments: {
          "Lames tronçonneuses": "Eightbound"
        }
      },
      "Octoliés Exaltés": {
        equipmentAliases: {
          "Lames tronçonneuses": "Chainblades"
        },
        unitEquipmentAssignments: {
          "Lames tronçonneuses": "Exalted Eightbound"
        }
      },
      "Occilié": {
        enhancementAliases: {
          "[Bande de Berzerks] Vouge de Berzerk": "Berzerker Glaive"
        }
      }
    }
  },
"chaos chaos space marines": {
    unitAliases: {
      "Abaddon le Fléau": "Abaddon the Despoiler",
      "Haarken Worldclaimer": "Haarken Worldclaimer",
      "Huron Blackheart": "Huron Blackheart",
      "Maître de la Possession": "Master of Possession",
      "Seigneur de la Discorde sur Métarôdeur": "Lord Discordant on Helstalker",
      "Techmancien": "Warpsmith",
      "Bande de Cultistes": "Cultist Mob",
      "Légionnaires": "Legionaries",
      "Escouade Terminator du Chaos": "Chaos Terminator Squad",
      "Possédés": "Possessed",
      "Rapaces": "Raptors",
      "Predator Annihilator du Chaos": "Chaos Predator Annihilator",
      "Profanateur": "Defiler",
      "Maitres du Maelstrom": "Masters of the Maelstrom",
      "Pillards Red Corsairs": "Red Corsairs Raiders"
    },
    modelAliases: {
      "Bande de Cultistes": "Chaos Cultist",
      "Champion Cultiste": "Cultist Champion",
      "Légionnaires": "Legionary",
      "Aspirant Champion": "Aspiring Champion",
      "Rapaces": "Raptor",
      "Champion Rapace": "Raptor Champion",
      "Escouade Terminator du Chaos": "Chaos Terminator",
      "Possédés": "Possessed",
      "Capitaine Sargotta": "Captain Sargotta",
      "Garreon le Maître des Cadavres": "Garreon the Corpsemaster",
      "L'Exécutrice": "The Enforcer",
      "Champion Pillard Red Corsair": "Red Corsairs Raider Champion",
      "Pillards Red Corsairs": "Red Corsairs Raider"
    },
    units: {
      "Bande de Cultistes": {
        equipmentAliases: {
          "Pistolet-mitrailleur": "Autopistol",
          "Arme d'assaut brutale": "Brutal assault weapon"
        },
        unitEquipmentAssignments: {
          "Pistolet-mitrailleur": "Chaos Cultist",
          "Arme d'assaut brutale": "Chaos Cultist"
        }
      },
      "Maitres du Maelstrom": {
        equipmentAliases: {
          "Pistolet laser": "Laspistol",
          "Sabre énergétique": "Power sabre",
          "Clé Mentale": "Mind Wrench",
          "Sceptre de Force": "Force stave",
          "Pistolet Bolter Absolvor": "Absolvor bolt pistol",
          "Panoplie Reductor": "Reductor array",
          "Pistolet bolter": "Bolt pistol",
          "Hache Finale": "Axe of Ending",
          "Estropieur Londaxien": "Londaxi maimer",
          "Gantelet Bionique": "Bionic gauntlet"
        },
      },
      "Légionnaires": {
        equipmentAliases: {
          "Bolter": "Boltgun",
          "Pistolet bolter": "Bolt pistol",
          "Arme de corps à corps": "Close combat weapon"
        },
        unitEquipmentAssignments: {
          "Bolter": "Legionary",
          "Pistolet bolter": "Legionary",
          "Arme de corps à corps": "Legionary"
        }
      },
      "Obliterators": {
        equipmentAliases: {
          "Canons métallodermiques": "Fleshmetal guns"
        },
        equipmentProfileAliases: {
          "Canons métallodermiques": [
            "Malice Focalisée",
            "Salve Ruineuse",
            "Grêle du Warp"
          ]
        }
      },
      "Mutilators": {
        equipmentAliases: {
          "Armes métallodermiques": "Fleshmetal weapons"
        },
        equipmentProfileAliases: {
          "Armes métallodermiques": [
            "Armes métallodermiques - Balayages griffus",
            "Armes métallodermiques - Frappes déchirantes",
            "Armes métallodermiques - Coups tonitruants"
          ]
        }
      },
      "Pillards Red Corsairs": {
        equipmentAliases: {
          "Bolter": "Boltgun",
          "Pistolet bolter": "Bolt pistol",
          "Lame d’écumeur": "Reaver's blade"
        },
        unitEquipmentAssignments: {
          "Bolter": "Red Corsairs Raider",
          "Pistolet bolter": "Red Corsairs Raider",
          "Lame d’écumeur": "Red Corsairs Raider"
        }
      },
      "Profanateur": {
        equipmentAliases: {
          "Lance-missile lourd": "Heavy missile launcher",
          "Obusier Hades": "Defiler cannon",
          "Canon laser Hades": "Hades lascannon",
          "Découpeur à magma": "Magma cutters"
        },
        equipmentProfileAliases: {
          "Lance-missile lourd": [
            "➤ Heavy missile launcher - krak",
            "➤ Heavy missile launcher - frag"
          ]
        }
      }
    }
  },
"chaos chaos knights": {
    unitAliases: {
      "Chevalier Cerastus Castigateur du Chaos": "Chaos Cerastus Knight Castigator",
      "Chevalier Pillard": "Knight Despoiler",
      "Dogue Chasseur": "War Dog Huntsman",
      "Dogue Karnivore": "War Dog Karnivore",
      "Dogue Rabatteur": "War Dog Stalker",
      "Dogue Brigand": "War Dog Brigand"
    },
    modelAliases: {
      "Chevalier Cerastus Castigateur du Chaos": "Chaos Cerastus Knight Castigator",
      "Chevalier Pillard": "Knight Despoiler",
      "Dogue Chasseur": "War Dog Huntsman",
      "Dogue Karnivore": "War Dog Karnivore",
      "Dogue Rabatteur": "War Dog Stalker",
      "Dogue Brigand": "War Dog Brigand"
    },
    equipmentAliases: {
      "Fuseur Souffle du Démon": "Daemonbreath meltagun",
      "Lance Souffle du Démon": "Daemonbreath spear",
      "Serre-tronçonneuse Reaper": "Reaper chaintalon",
      "Multi-lanceur Havoc": "Havoc multi-launcher",
      "Griffe massacreuse": "Slaughterclaw",
      "Canon rotatif Avenger": "Avenger chaincannon",
      "Mitrailleuse Diabolus": "Diabolus heavy stubber",
      "Pieds blindés": "Armoured feet",
      "Canon gatling Pillard": "Despoiler gatling cannon",
      "Lance-sombreflammes lourd": "Heavy darkflamer",
      "Nacelle de roquettes Lanceruine": "Ruinspear rocket pod",
      "Pieds titanesques": "Titanic feet",
      "Tempest warblade": "Tempest warblade"
    },
    equipmentProfileAliases: {
      "Serre-tronçonneuse Reaper": [
        "➤ Reaper chaintalon - Strike",
        "➤ Reaper chaintalon - Sweep"
      ],
      "Tempest warblade": [
        "➤ Tempest warblade - strike",
        "➤ Tempest warblade - sweep"
      ]
    }
  },
  "chaos chaos daemons": {
    unitAliases: {
      "Buveur de Sang": "Bloodthirster",
      "Portepestes": "Plaguebearers",
      "Porte-Vérole": "Poxbringer",
      "Comique Tripier": "Sloppity Bilepiper",
      "Sanguinaires": "Bloodletters",
      "Maître du Sang": "Bloodmaster",
      "Bêtes de Nurgle": "Beasts of Nurgle",
      "Molosses de Khorne": "Flesh Hounds",
      "Canon à Crânes": "Skull Cannon",
      "Equarrisseurs": "Bloodcrushers",
      "Maître des Crânes": "Skullmaster"
    },
    modelAliases: {
      "Buveur de Sang": "Bloodthirster",
      "Nurglings": "Nurgling Swarm",
      "Portepestes": "Plaguebearer",
      "Pouacre": "Plagueridden",
      "Porte-Vérole": "Poxbringer",
      "Comique Tripier": "Sloppity Bilepiper",
      "Sanguinaires": "Bloodletter",
      "Maître du Sang": "Bloodmaster",
      "Bêtes de Nurgle": "Beast of Nurgle",
      "Molosse de Sang": "Gore Hound",
      "Molosses de Khorne": "Flesh Hound",
      "Canon à Crânes": "Skull Cannon",
      "Equarrisseurs": "Bloodcrusher",
      "Maître des Crânes": "Skullmaster"
    },
    equipmentAliases: {
      "Souffle de feu d'Enfer": "Hellfire breath",
      "Grande hache de Khorne": "Great axe of Khorne",
      "Griffes et dents infectées": "Diseased claws and teeth",
      "Epée de la peste": "Plaguesword",
      "Pestelame infecte": "Foul balesword",
      "Marotte morbide": "Marotter",
      "Lame Infernale": "Hellblade",
      "Lame de Sang": "Blade of blood",
      "Appendices putrides": "Putrid appendages",
      "Rugissement Brûlant": "Burning roar",
      "Crocs ensanglantés": "Gore-drenched fangs",
      "Collier de Khorne": "Collar of Khorne",
      "Canon à Crânes": "Skull cannon",
      "Gueule Mordante": "Biting maw",
      "Lames Infernales de Servants": "Attendants' hellblades",
      "Corne ferrée": "Juggernaut's bladed horn",
      "Icône Démoniaque": "Daemonic Icon",
      "Instrument du Chaos": "Instrument of Chaos"
    },
    equipmentProfileAliases: {
      "Grande hache de Khorne": [
        "➤ Great axe of Khorne - Strike",
        "➤ Great axe of Khorne - Sweep"
      ],
      "Canon à Crânes": [
        "Canon à Crânes de Khorne"
      ]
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
      "Terminators Rouillarques": "Blightlord Terminators",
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
      "Champion Rouillarque": "Blightlord Champion",
      "Terminators Rouillarques": "Blightlord Terminator",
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
      "Lame bubonique": "Bubotic blade",
      "Armes infernales": "Hellforged weapons",
      "Bolter de la Peste": "Boltgun",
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
      "Lance-missiles": ["Lance-missiles - Frag", "Lance-missiles - Krak"],
      "Armes infernales": ["Armes infernales - Frappe", "Armes infernales - Balayage"]
    },
    enhancementAliases: {
      "[Vectorium Virulent] Régénération révulsante": "Revolting Regeneration"
    },
    units: {
      "Marines de la Peste": {
        unitEquipmentAssignments: {
          "Armes buboniques": "Plague Marine",
          "Bolter de la Peste": "Plague Marine",
          "Couteau de la Peste": "Plague Marine"
        }
      },
      "Typhus": {
        equipmentAliases: {
          "Faucheuse d'homme de maître": "Lakrimae"
        },
        equipmentProfileAliases: {
          "Faucheuse d'homme de maître": [
            "Faucheuse d'homme de maître - Frappe",
            "Faucheuse d'homme de maître - Balayage"
          ]
        }
      }
    }
  },
  "xenos orks": {
    unitAliases: {
      "Gros Mek avec Kanon Shokk": "Big Mek with Shokk Attack Gun",
      "Boss de Guerre": "Warboss",
      "Kamion": "Trukk",
      "Gretchins avec Fouettard": "Gretchin",
      "Boyz sur Squigliers": "Squighog Boyz",
      "Boit'kitu": "Killa Kans",
      "Kopters d'la Mort": "Deffkoptas"
    },
    modelAliases: {
      "Gros Mek avec Kanon Shokk": "Big Mek with Shokk Attack Gun"
    },
    equipmentAliases: {
      "Rugissement de Mork": "Mork's Roar",
      "Pétoire Grot": "Grot Blasta",
      "Arme kombinée": "Kombi-weapon",
      "Diskeuz'": "Killsaw",
      "Paire de Diskeuz'": "Twin Killsaws",
      "Klateur Kustom X": "Kustom Blasta X",
      "Lance-rokettes Kikass": "Busta Rokkit Launcha",
      "Plant’zig": "Gitstikka",
      "Marteau kikraz": "Smash Hammer",
      "Armes de grot de selle": "Saddlegit's Shiv",
      "Mâchoires de Squiglier": "Squig's Jaws"
    },
    equipmentProfileAliases: {
      "Rugissement de Mork": [
        "➤ Mork's Roar - Aimed",
        "➤ Mork's Roar - Point Blank"
      ],
      "Arme kombinée": [
        "➤ Kombi-weapon - Shoota",
        "➤ Kombi-weapon - Kill Shot",
        "➤ Kombi-weapon - Point Blank"
      ],
      "Klateur Kustom X": [
        "➤ Kustom Blasta X",
        "➤ Kustom Blasta X - Gatler",
        "➤ Kustom Blasta X - Shoota",
        "➤ Kustom Blasta X - Skorcha"
      ],
      "Lance-rokettes Kikass": [
        "➤ Busta Rokkit Launcha - Standard",
        "➤ Busta Rokkit Launcha - Hunter"
      ]
    },
    units: {
      "Boit'kitu": {
        equipmentAliases: {
          "Pince de Boit'": "Kan klaw"
        }
      }
    }
  },
  "xenos leagues of votann": {
    unitAliases: {
      "Maître-Fer Brôkhyr": "Brôkhyr Iron-master"
    },
    modelAliases: {
      "Guerriers Âtrekogs": "Hearthkyn Warrior",
      "Âtregardes Einhyrs": "Einhyr Hearthguard"
    },
    units: {
      "Buri Aegnirssen": {
        equipmentAliases: {
          "Pistolet bolter modèle Autoch": "Autoch-pattern bolt pistol"
        }
      },
      "Champion Einhyr": {
        equipmentAliases: {
          "Cimier à onde de champ.": "Weavefield crest"
        }
      },
      "Guerriers Âtrekogs": {
        equipmentAliases: {
          "Cimier à onde de champ": "Weavefield crest"
        }
      },
      "Âtregardes Einhyrs": {
        equipmentAliases: {
          "Cimier à onde de champ": "Weavefield crest"
        }
      },
      "Pionniers Hernkogs": {
        equipmentAliases: {
          "Revolver bolter": "Bolt revolver"
        }
      },
      "Forteresse Mobile Hekaton": {
        equipmentAliases: {
          "Scanner panspectral": "Panspectral Scanner"
        }
      }
    }
  },
  "xenos genestealer cults": {
    units: {
      "Benefictus": {
        equipmentAliases: {
          "Cascade psionique": "Psionic Cascade",
          "Arme de corps à corps": "Close combat weapon"
        },
        equipmentProfileAliases: {
          "Cascade psionique": [
            "Cascade psionique - Feu sorcier",
            "Cascade psionique - Feu sorcier focalisé"
          ]
        }
      },
      "Biophagus": {
        equipmentAliases: {
          "Pistolet Mitrailleur": "Autopistol",
          "Familier Alchemicus": "Alchemicus Familiar"
        }
      },
      "Genestealers Pure-souche": {
        equipmentAliases: {
          "Griffes et Serres de Cultiste": "Cult claws and talons"
        }
      },
      "Patriarche": {
        equipmentAliases: {
          "Serres de Patriarche": "Patriarch's claws"
        }
      }
    }
  },
  "xenos tyranids": {
    unitAliases: {
      "La Mort Subite": "Deathleaper",
      "Le Maître des Essaims": "The Swarmlord",
      "Neurotyran": "Neurotyrant",
      "Primat Tyranide avec Bioknout": "Tyranid Prime with Lash Whip",
      "Tyran des Ruches Ailé": "Winged Hive Tyrant",
      "Bondisseurs de Von ryan": "Von Ryan's Leapers",
      "Tueur-Hurleur": "Screamer-Killer"
    },
    modelAliases: {
      "La Mort Subite": "Deathleaper",
      "Le Maître des Essaims": "The Swarmlord",
      "Neurotyran": "Neurotyrant",
      "Primat Tyranide avec Bioknout": "Tyranid Prime with Lash Whip",
      "Tyran des Ruches Ailé": "Winged Hive Tyrant",
      "Bondisseurs de Von ryan": "Von Ryan's Leaper",
      "Tueur-Hurleur": "Screamer-Killer"
    },
    units: {
      "La Mort Subite": {
        equipmentAliases: {
          "Serres et griffes de Lictor": "Lictor claws and talons"
        }
      },
      "Le Maître des Essaims": {
        equipmentAliases: {
          "Impulsion Synaptique": "Synaptic pulse",
          "Sabres d'os": "Bone sabres"
        }
      },
      "Neurotyran": {
        equipmentAliases: {
          "Hurlement psychique": "Psychic scream",
          "Griffes et fouets de Neurotyran": "Neurotyrant claws and lashes"
        }
      },
      "Primat Tyranide avec Bioknout": {
        equipmentAliases: {
          "Bioknout": "Lash whip",
          "Griffes tranchantes": "Scything talons",
          "Serre perforante": "Rending claw"
        }
      },
      "Tyran des Ruches Ailé": {
        equipmentAliases: {
          "Epée d'os monstrueuse et Bioknout": "Monstrous bonesword and lash whip",
          "Griffes de Tyran": "Tyrant talons"
        }
      },
      "Bondisseurs de Von ryan": {
        equipmentAliases: {
          "Serres de Bondisseur": "Leaper's talons"
        }
      },
      "Emissaire Norne": {
        equipmentAliases: {
          "Vrille Psychique": "Psychic Tendril"
        },
        equipmentProfileAliases: {
          "Vrille Psychique": [
            "Vrille Psychique - Neuroparasite",
            "Vrille Psychique - Neurodécharge",
            "Vrille Psychique - Neurorayon"
          ]
        }
      },
      "Tueur-Hurleur": {
        equipmentAliases: {
          "Hurlement bioplasmique": "Bio-plasmic scream",
          "Griffes de Tueur-Hurleur": "Screamer-Killer talons"
        }
      }
    }
  },
  "xenos t au empire": {
    unitAliases: {
      "Équipe d'attaque": "Strike Team",
      "Équipe de Brècheurs": "Breacher Team",
      "Équipe de Cibleurs": "Pathfinder Team",
      "Exo-armures Crisis Sunforge": "Crisis Sunforge Battlesuits",
      "Exo-armures Crisis Fireknife": "Crisis Fireknife Battlesuits",
      "Exo-armures Broadside": "Broadside Battlesuits"
    },
    modelAliases: {
      "Shas'ui Guerrier de Feu": "Fire Warrior Shas'ui",
      "Équipe d'attaque": "Fire Warrior",
      "Shas'ui guerrier de feu Brècheur": "Breacher Fire Warrior Shas'ui",
      "Équipe de Brècheurs": "Breacher Fire Warrior",
      "Shas'ui Cibleur": "Pathfinder Shas'ui",
      "Équipe de Cibleurs": "Pathfinder",
      "Shas'vre Stealth": "Stealth Shas'vre",
      "Exo-armures Stealth": "Stealth Shas'ui",
      "Ka'Bri'Dan Vespide": "Vespid Strain Leader",
      "Frelons Vespides": "Vespid Stingwing",
      "1ère Shas’ui Broadside": "Broadside Shas'ui",
      "2ème Shas’ui Broadside": "Broadside Shas'ui",
      "Shas’vre Broadside": "Broadside Shas'vre"
    },
    equipmentAliases: {
      "Coque blindée": "Armoured hull",
      "Arme de corps à corps": "Close combat weapon",
      "Carabine à impulsions jumelée": "Twin pulse carbine",
      "Carabine à impulsion": "Pulse carbine",
      "Carabine à impulsions": "Pulse carbine",
      "Fusil à impulsion": "Pulse rifle",
      "Pistolet à impulsions": "Pulse pistol",
      "Éclateur à impulsion": "Pulse blaster",
      "Fusil-rail": "Rail rifle",
      "Missile Seeker": "Seeker missile",
      "Fusil à plasma froid": "Plasma rifle",
      "Fusil à plasma froid additionnel": "Plasma rifle",
      "Fusil à plasma froid à haute intensité": "High-intensity plasma rifle",
      "Lame de l'Aube": "Dawn Blade",
      "Drone Armé": "Gun Drone",
      "Drone Bouclier": "Shield Drone",
      "Drone de Marquage": "Marker Drone",
      "Drone Gardien": "Guardian Drone",
      "Drone Lance-Missiles": "Missile Drone",
      "Drone Impulseur": "Pulse Accelerator Drone",
      "Drone Inhibiteur": "Grav-inhibitor Drone",
      "Canon à induction": "Burst cannon",
      "Canon à induction Acceleré": "Accelerator burst cannon",
      "Éclateur à fusion": "Fusion blaster",
      "Éclateur à fusion jumelé": "Twin fusion blaster",
      "Poings d'exo-armure": "Battlesuit fists",
      "Poings d’exo-armure": "Battlesuit fists",
      "Système d’Appui d’Exo-armure": "Battlesuit Support System",
      "Système d’Appui d’Arme": "Weapon Support System",
      "Éclateur à neutrons": "Neutron blaster",
      "Griffe de Frelon": "Stingwing claws",
      "Fusil-rail lourd": "Heavy rail rifle",
      "Générateur de bouclier": "Shield Generator"
    },
    equipmentProfileAliases: {
      "Lame de l'Aube": [
        "➤ Dawn Blade - Strike",
        "➤ Dawn Blade - Sweep"
      ]
    },
    units: {
      "Exo-armures Crisis Sunforge": {
        modelAliases: {
          "Crisis Shas'vre": "Crisis Sunforge Shas'vre",
          "Exo-armures Crisis Sunforge": "Crisis Sunforge Shas'ui"
        }
      },
      "Exo-armures Crisis Fireknife": {
        modelAliases: {
          "Crisis Shas'vre": "Crisis Fireknife Shas'vre",
          "Exo-armures Crisis Fireknife": "Crisis Fireknife Shas'ui"
        }
      },
      "Exo-armures Stealth": {
        unitEquipmentAssignments: {
          "Canon à induction": "Stealth Shas'ui"
        }
      }
    }
  },
  "imperium adeptus astartes imperial fists": {
    unitAliases: {
      "[IF] Tor Garadon": "Tor Garadon",
      "[IF] Darnath Lysander": "Darnath Lysander",
      "Escouade d'Assaut Terminator": "Terminator Assault Squad",
      "Escouade de Vétérans Gardelames": "Bladeguard Veteran Squad",
      "Doyen Gardelame": "Bladeguard Ancient",
      "Judicateur": "Judiciar",
      "Escouade Eradicator avec fusils fuseurs": "Eradicator Squad with melta rifles",
      "Escouade Scout": "Scout Squad",
      "Repulsor Executionner": "Repulsor Executioner"
    },
    modelAliases: {
      "[IF] Tor Garadon": "Tor Garadon",
      "[IF] Darnath Lysander": "Darnath Lysander"
    },
    units: {
      "[IF] Tor Garadon": {
        equipmentAliases: {
          "Fusil à gravitons d'artificier": "Artificer grav-gun",
          "Main de Défi": "Hand of Defiance"
        }
      },
      "[IF] Darnath Lysander": {
        equipmentAliases: {
          "Poing de Dorn": "Fist of Dorn"
        }
      },
      "Impulsor": {
        equipmentAliases: {
          "Dôme-bouclier": "Shield Dome"
        }
      },
      "Escouade d'Assaut Terminator": {
        modelAliases: {
          "Sergent Terminator": "Terminator Sergeant",
          "Escouade d'Assaut Terminator": "Terminator"
        },
        equipmentAliases: {
          "Marteau Tonnerre": "Thunder Hammer",
          "Bouclier Tempête (PV)": "Storm Shield"
        },
        equipmentProfileAliases: {
          "Marteau Tonnerre": ["Marteau Thunder"]
        }
      },
      "Escouade de Vétérans Gardelames": {
        modelAliases: {
          "Sergent Vétéran Bladeguard": "Bladeguard Veteran Sergeant",
          "Escouade de Vétérans Gardelames": "Bladeguard Veteran"
        },
        equipmentAliases: {
          "Pistolet bolter Lourd": "Heavy Bolt Pistol",
          "Arme énergétique de maître": "Master-crafted Power Sword"
        }
      },
      "Judicateur": {
        modelAliases: {
          "Judicateur": "Judiciar"
        },
        equipmentAliases: {
          "Pistolet bolter Absolvor": "Absolvor Bolt Pistol",
          "Lame Relique d'Exécuteur": "Executioner relic blade"
        }
      },
      "Escouade Eradicator avec fusils fuseurs": {
        modelAliases: {
          "Sergent Eradicator": "Eradicator Sergeant",
          "Escouade Eradicator avec fusils fuseurs": "Eradicator"
        },
        equipmentAliases: {
          "Fusil fuseur": "Melta rifle",
          "Pistolet bolter": "Bolt Pistol",
          "Poings de Céramite": "Ceramite Fists"
        },
        equipmentProfileAliases: {
          "Fusil fuseur": [
            "Fusil fuseur",
            "Fusil fuseur - Chasseur: Monstre/Véhicule"
          ]
        }
      },
      "Escouade Scout": {
        modelAliases: {
          "Scout Sergeant": "Scout Sergeant",
          "Escouade Scout": "Scout"
        },
        equipmentAliases: {
          "Bolter": "Boltgun",
          "Pistolet bolter": "Bolt Pistol",
          "Bolter lourd": "Heavy bolter",
          "Fusil de sniper": "Sniper Rifle",
          "Couteau de combat": "Combat knife"
        }
      },
      "Repulsor Executionner": {
        equipmentAliases: {
          "Bolter lourd jumelé": "Twin Heavy Bolter",
          "Bordée défensive": "Defensive Array",
          "Canon Gatling Hécatombe Lourd": "Heavy onslaught gatling cannon",
          "Macro Incinérateur à Plasma": "Macro plasma incinerator",
          "Coque blindée": "Armoured hull"
        },
        equipmentProfileAliases: {
          "Macro Incinérateur à Plasma": [
            "Macro Incinérateur à Plasma - Standard",
            "Macro Incinérateur à Plasma - Surcharge"
          ]
        }
      }
    }
  },
  "imperium adeptus astartes iron hands": {
    modelAliases: {
      "Sergent Eliminator": "Eliminator Sergeant",
      "Escouade Eliminator": "Eliminator",
      "Sergent Hellblaster": "Hellblaster Sergeant",
      "Escouade Hellblaster": "Hellblaster",
      "Sergent Terminator": "Terminator Sergeant",
      "Escouade Terminator": "Terminator"
    },
    units: {
      "[IH] Caanok Var": {
        equipmentAliases: {
          "Bolter Tempête": "Storm bolter"
        },
        equipmentProfileAliases: {
          "Bolter Tempête": "Bolter Storm"
        }
      },
      "Escouade Eliminator": {
        equipmentAliases: {
          "Pistolet bolter": "Bolt Pistol",
          "Carabine bolter Instigator": "Instigator Bolt Carbine",
          "Poings de Céramite": "Ceramite Fists",
          "Fusil bolter de sniper": "Bolt Sniper Rifle",
          "Arquebuse laser": "Las Fusil"
        }
      },
      "Escouade Hellblaster": {
        equipmentAliases: {
          "Incinérateur à plasma": "Plasma Incinerator",
          "Pistolet bolter": "Bolt Pistol",
          "Poings de Céramite": "Ceramite Fists"
        },
        equipmentProfileAliases: {
          "Incinérateur à plasma": [
            "Incinérateur à plasma - Standard",
            "Incinérateur à plasma - Surcharge"
          ]
        }
      },
      "Escouade Terminator": {
        equipmentAliases: {
          "Bolter Tempête": "Storm Bolter",
          "Canon d'assaut": "Assault Cannon"
        }
      },
      "Dreadnought Brutalis": {
        equipmentAliases: {
          "Mitrailleuse Grêle d'Acier Icarus jumelée": "Twin Icarus Ironhail Heavy Stubber"
        },
        equipmentProfileAliases: {
          "Mitrailleuse Grêle d'Acier Icarus jumelée": "Mitrailleuse Ironhail Icarus jumelée"
        }
      },
      "Dreadnought Ballistus": {
        equipmentAliases: {
          "Lance-missiles Ballistus": "Ballistus missile launcher"
        },
        equipmentProfileAliases: {
          "Lance-missiles Ballistus": [
            "Lance-missiles Ballistus - Frag",
            "Lance-missiles Ballistus - Antichar"
          ]
        }
      }
    }
  },
  "imperium adeptus astartes black templars": {
    unitAliases: {
      "[BT] Impulsor": "Impulsor",
      "[BT] Escouade de Frères d'Epée": "Sword Brethren Squad",
      "[BT] Champion de l'Empereur": "Emperor's Champion",
      "Judicateur": "Judiciar",
      "Escouade de Vétérans Gardelames": "Bladeguard Veteran Squad",
      "[BT] Grand Sénéchal Helbrecht": "High Marshal Helbrecht",
      "Escouade Scout": "Scout Squad",
      "Escouade Incursor": "Incursor Squad",
      "Escouade Reiver": "Reiver Squad",
      "Capitaine en Armure Phobos": "Captain in Phobos Armour",
      "[BT] Repulsor Executionner": "Repulsor Executioner"
    },
    modelAliases: {
      "[BT] Impulsor": "Impulsor",
      "[BT] Escouade de Frères d'Epée": "Sword Brother",
      "[BT] Champion de l'Empereur": "Emperor's Champion",
      "Judicateur": "Judiciar",
      "Sergent Vétéran Bladeguard": "Bladeguard Veteran Sergeant",
      "Escouade de Vétérans Gardelames": "Bladeguard Veteran",
      "Scout Sergeant": "Scout Sergeant",
      "Escouade Scout": "Scout",
      "Incursor Sergeant": "Incursor Sergeant",
      "Escouade Incursor": "Incursor",
      "Reiver Sergeant": "Reiver Sergeant",
      "Escouade Reiver": "Reiver",
      "[BT] Grand Sénéchal Helbrecht": "High Marshal Helbrecht",
      "Capitaine en Armure Phobos": "Captain in Phobos Armour",
      "[BT] Repulsor Executionner": "Repulsor Executioner"
    },
    equipmentAliases: {
      "Bolters Tempête": "Storm Bolters",
      "Bolter Tempête": "Storm Bolter",
      "Multi-fuseur": "Multi-melta",
      "Coque blindée": "Armoured Hull",
      "Dispositif de Communications Orbitales": "Orbital Comms Array",
      "Missile Traqueur": "Hunter-killer Missile",
      "Chenilles blindées": "Armoured tracks",
      "Pistolet bolter Lourd": "Heavy bolt pistol",
      "Lance-flammes léger": "Hand flamer",
      "Pistolet à plasma": "Plasma pistol",
      "Pistolet bolter": "Bolt Pistol",
      "Epée noire": "Black Sword",
      "Férocité": "Ferocity",
      "Epée des Grands Sénéchaux": "Sword of the High Marshals",
      "Pistolet bolter Absolvor": "Absolvor Bolt Pistol",
      "Lame Relique d'Exécuteur": "Executioner relic blade",
      "Fusil à pompe": "Shotgun",
      "Couteau de combat": "Combat knife",
      "Carabine bolter Occulus": "Occulus bolt carbine",
      "Paire de Lames de Combat": "Paired Combat Blades",
      "Carabine Bolter": "Bolt carbine",
      "Pistolet bolter spécialisé": "Special-issue bolt pistol",
      "Couteau de combat monomoléculaire": "Monomolecular Combat Knife",
      "Lance-grappin": "Grapnel launcher",
      "Grav-chutes": "Grav-chutes",
      "Carabine bolter Instigator": "Instigator bolt carbine",
      "Canon laser Marteau Céleste": "Godhammer lascannon",
      "Bolter lourd jumelé": "Twin Heavy Bolter",
      "Bordée défensive": "Defensive Array",
      "Canon Gatling Hécatombe Lourd": "Heavy onslaught gatling cannon",
      "Destructeur laser lourd": "Heavy laser destroyer"
    },
    units: {
      "[BT] Escouade de Frères d'Epée": {
        equipmentAliases: {
          "Arme énergétique de maître": "Master-crafted power weapon"
        },
        equipmentProfileAliases: {
          "Pistolet à plasma": [
            "Pistolet à plasma - Standard",
            "Pistolet à plasma - Surcharge"
          ]
        }
      },
      "Escouade de Vétérans Gardelames": {
        equipmentAliases: {
          "Arme énergétique de maître": "Master-crafted Power Sword"
        },
        unitEquipmentAssignments: {
          "Pistolet bolter Lourd": "Bladeguard Veteran"
        }
      },
      "Escouade Incursor": {
        representedAbilityAliases: {
          "Mine Disruptrice": "Haywire Mine"
        }
      },
      "Escouade Reiver": {
        modelEquipmentQuantityAssignments: {
          "Carabine Bolter": {
            sourceModelName: "Reiver Sergeant",
            targetModelName: "Escouade Reiver"
          }
        },
        unitEquipmentSelectionCounts: {
          "Grav-chutes": { selectionCount: 1, requireAllModels: true },
          "Lance-grappin": { selectionCount: 1, requireAllModels: true }
        }
      }
    }
  },
  "imperium adeptus astartes dark angels": {
    modelAliases: {
      "Intercessor Squad": "Intercessor",
      "Bladeguard Veteran Sergent": "Bladeguard Veteran Sergeant",
      "Bladeguard Veteran Squad": "Bladeguard Veteran",
      "Hellblaster Squad": "Hellblaster"
    },
    equipmentAliases: {
      "Absolvor bolt pisto": "Absolvor Bolt Pistol",
      "Icarus rocket launcher": "Icarus rocket pod",
      "Master-crafted power weapon": "Master-crafted Power Sword"
    },
    equipmentProfileAliases: {
      "Bolt rifle": [
        "Fusil bolter - Tir Concentré",
        "Fusil bolter - Saturation"
      ],
      "Bolt pistol": "Pistolet bolter",
      "Knives and fists": "Couteaux et poings",
      "Heavy Bolt Pistol": "Pistolet bolter Lourd",
      "Master-crafted power weapon": "Arme énergétique de maître",
      "Absolvor bolt pisto": "Pistolet bolter Absolvor",
      "Icarus rocket launcher": "Nacelle lance-roquettes Icarus",
      "Plasma incinerator": [
        "Incinérateur à plasma - Standard",
        "Incinérateur à plasma - Surcharge"
      ],
      "Ceramite fists": "Poings de Céramite"
    }
  },
  "imperium adeptus astartes blood angels": {
    unitAliases: {
      "Meneur : [BA] Commandeur Dante": "Commander Dante",
      "Meneur : [BA] Lemartes": "Lemartes",
      "[BA] Maître Archiviste Mephiston": "Chief Librarian Mephiston",
      "Appui : [BA] Prêtre Sanguinien": "Sanguinary Priest",
      "[BA] Prêtre Sanguinien": "Sanguinary Priest",
      "Meneur : Capitaine à réacteur dorsal": "Captain with Jump Pack",
      "Capitaine à réacteur dorsal": "Captain with Jump Pack",
      "Escouade de Vétérans d'Avant-garde à réacteurs dorsaux": "Vanguard Veteran Squad with Jump Packs",
      "Escouade Scout": "Scout Squad",
      "[BA] Predator Baal": "Baal Predator",
      "[BA] Commandeur Dante": "Commander Dante",
      "[BA] Lemartes": "Lemartes",
      "[BA] Capitaine des Blood Angels": "Blood Angels Captain",
      "Lieutenant avec arme combinée": "Lieutenant with Combi-weapon",
      "Escouade d'assaut Intercessor": "Assault Intercessor Squad",
      "[BA] Garde Sanguinienne": "Sanguinary Guard",
      "[BA] Marines de la Compagnie de la Mort à réacteurs dorsaux": "Death Company Marines with Jump Packs",
      "Escouade Eradicator": "Eradicator Squad with melta rifles",
      "Escouade Inceptor": "Inceptor Squad",
      "Escouade Infiltrator": "Infiltrator Squad",
      "Escouade Scout": "Scout Squad",
      "Intercessor d'assaut à réacteurs dorsaux": "Assault Intercessors with Jump Packs",
      "[BA] Escouade Outrider": "Outrider Squad",
      "Dreadnought Redemptor": "Redemptor Dreadnought"
    },
    modelAliases: {
      "[BA] Maître Archiviste Mephiston": "Chief Librarian Mephiston",
      "Appui : [BA] Prêtre Sanguinien": "Sanguinary Priest",
      "[BA] Prêtre Sanguinien": "Sanguinary Priest",
      "Meneur : Capitaine à réacteur dorsal": "Captain with Jump Pack",
      "Capitaine à réacteur dorsal": "Captain with Jump Pack",
      "[BA] Predator Baal": "Baal Predator",
      "[BA] Garde Sanguinienne": "Sanguinary Guard",
      "[BA] Commandeur Dante": "Commander Dante",
      "[BA] Lemartes": "Lemartes",
      "[BA] Capitaine des Blood Angels": "Blood Angels Captain",
      "Lieutenant avec arme combinée": "Lieutenant with Combi-weapon",
      "Escouade d'assaut Intercessor": "Assault Intercessor",
      "Sergent Intercessor d'Assaut": "Assault Intercessor Sergeant",
      "[BA] Garde Sanguinienne": "Sanguinary Guard",
      "[BA] Marines de la Compagnie de la Mort à réacteurs dorsaux": "Death Company Marines with Jump Packs",
      "Sergent Eradicator": "Eradicator Sergeant",
      "Escouade Eradicator": "Eradicator",
      "Escouade Infiltrator": "Infiltrator",
      "Escouade Scout": "Scout",
      "Dreadnought Redemptor": "Redemptor Dreadnought"
    },
    equipmentAliases: {
      "Pistolet de Perdition": "Perdition Pistol",
      "Hache Mortalis": "The Axe Mortalis",
      "Pistolet bolter Absolvor": "Absolvor bolt pistol",
      "Crozius de Sang": "The Blood Crozius",
      "Pistolet Inferno": "Inferno pistol",
      "Pistolet Infernus": "Inferno pistol",
      "Gantelet énergétique": "Power Fist",
      "Arme combinée": "Combi-weapon",
      "Paire de Lames de Combat": "Paired combat blades",
      "Pistolet bolter Lourd": "Heavy Bolt Pistol",
      "Epée tronçonneuse Astartes": "Chainsword",
      "Epée tronçonneuse": "Chainsword",
      "Arme énergétique de maître": "Master-crafted power weapon",
      "Arme Carmin": "Encarmine Weapon",
      "Fureur des Anciens": "Fury of the Ancients",
      "Lame relique": "Relic blade",
      "Couteau de combat": "Combat knife",
      "Marteau Tonnerre": "Thunder hammer",
      "Bouclier Relique": "Relic Shield",
      "Bolter Angelus": "Angelus boltgun",
      "Bolter Storm": "Storm Bolters",
      "Lance Carmin": "Encarmine Weapon",
      "Eviscerator": "Eviscerator",
      "Epée tronçonneuse Astartes": "Chainsword",
      "Fusil fuseur": "Melta rifle",
      "Pistolet bolter": "Bolt Pistol",
      "Exterminateur à plasma": "Plasma Exterminators",
      "Arme de corps à corps": "Ceramite Fists",
      "Carabine bolter d'élite": "Marksman bolt carbine",
      "Gantelet Helix": "Helix Gauntlet",
      "Bolter": "Boltgun",
      "Fusil de sniper de Scout": "Sniper Rifle",
      "Lance-missiles": "Missile launcher",
      "Pistolet à plasma": "Plasma pistol",
      "Fusil bolter jumelé": "Twin bolt rifle",
      "Lance-grenades Fragstorm jumelé": "Fragstorm Grenade Launchers",
      "Bolter Storm jumelé": "Storm Bolters",
      "Canon Gatling Onslaught": "Onslaught gatling cannon",
      "Macro Incinérateur à Plasma": "Macro plasma incinerator",
      "Nacelle lance-roquettes Icarus": "Icarus rocket pod",
      "Poing de Redemptor": "Redemptor fist",
      "Destructeur Laser Lancer": "Laser Destroyer",
      "Lance-grenades Fragstorm": "Fragstorm Grenade Launchers",
      "Mitrailleuse Ironhail": "Ironhail Heavy Stubber",
      "Coque blindée": "Armoured Hull"
    },
    equipmentProfileAliases: {
      "Pistolet à plasma": [
        "Pistolet à plasma - Standard",
        "Pistolet à plasma - Surcharge"
      ],
      "Exterminateur à plasma": [
        "Exterminateur à plasma - Standard",
        "Exterminateur à plasma - Surcharge"
      ],
      "Macro Incinérateur à Plasma": [
        "Macro Incinérateur à Plasma - Standard",
        "Macro Incinérateur à Plasma - Surcharge"
      ],
      "Lance-missiles": [
        "Lance-missiles - Frag",
        "Lance-missiles - Krak"
      ],
    },
    units: {
      "Intercessor d'assaut à réacteurs dorsaux": {
        modelAliases: {
          "Sergent Intercessor d'Assaut": "Assault Intercessor Sergeant with Jump Pack",
          "Intercessor d'assaut à réacteurs dorsaux": "Assault Intercessor with Jump Pack"
        },
        equipmentAliases: {
          "Epée tronçonneuse Astartes": "Chainsword"
        }
      },
      "Escouade d'assaut Intercessor": {
        unitEquipmentAssignments: {
          "Pistolet bolter Lourd": "Assault Intercessor",
          "Epée tronçonneuse": "Assault Intercessor"
        }
      },
      "Escouade Scout": {
        equipmentAliases: {
          "Arme de corps à corps": "Combat knife",
          "Couteau de combat": "Combat knife"
        },
        modelAliases: {
          "Scout Sergeant": "Scout Sergeant",
          "Escouade Scout": "Scout"
        },
        unitEquipmentAssignments: {
          "Couteau de combat": "Scout"
        }
      },
      "Escouade Infiltrator": {
        representedAbilityAliases: {
          "Dispositif de Communications Infiltrator": "Omni-scramblers"
        }
      },
      "[BA] Garde Sanguinienne": {
        equipmentAliases: {
          "Arme Carmin": "Encarmine Weapon"
        },
      },
      "Escouade de Vétérans d'Avant-garde à réacteurs dorsaux": {
        modelAliases: {
          "Sergent Vétéran d'Avant-garde": "Vanguard Veteran Sergeant",
          "Escouade de Vétérans d'Avant-garde à réacteurs dorsaux": "Vanguard Veteran"
        },
        unitEquipmentAssignments: {
          "Pistolet bolter Lourd": "Vanguard Veteran",
          "Arme énergétique de maître": "Vanguard Veteran"
        }
      },
      "[BA] Maître Archiviste Mephiston": {
        representedAbilityAliases: {
          "Fureur des Anciens": "Fury of the Ancients"
        }
      },
      "[BA] Marines de la Compagnie de la Mort à réacteurs dorsaux": {
        equipmentAliases: {
          "Epée tronçonneuse": "Chainsword"
        }
      }
    }
  },
  "imperium adeptus astartes raven guard": {
    unitAliases: {
      "Lieutenant en Armure Phobos": "Lieutenant in Phobos Armour",
      "Escouade Inceptor": "Inceptor Squad"
    },
    representedAbilityAliases: {
      "Mine Disruptrice": "Haywire Mine"
    },
    modelAliases: {
      "Escouade Infiltrator": "Infiltrator",
      "Escouade Incursor": "Incursor",
      "Escouade Reiver": "Reiver",
      "Escouade Inceptor": "Inceptor",
      "Escouade de Vétérans d'Avant-garde à réacteurs dorsaux": "Vanguard Veteran",
      "Sergent Vétéran d'Avant-garde": "Vanguard Veteran Sergeant",
      "Sergent Intercessor d'Assaut": "Assault Intercessor Sergeant with Jump Pack",
      "Intercessors d'assaut à réacteurs dorsaux": "Assault Intercessor with Jump Pack",
      "Lieutenant en Armure Phobos": "Lieutenant in Phobos Armour"
    },
    units: {
      "Escouade Infiltrator": {
        equipmentAliases: {
          "Carabine bolter d'élite": "Marksman bolt carbine",
          "Pistolet bolter": "Bolt Pistol",
          "Poings de Céramite": "Ceramite Fists"
        }
      },
      "Escouade Incursor": {
        equipmentAliases: {
          "Carabine bolter Occulus": "Occulus bolt carbine",
          "Pistolet bolter": "Bolt Pistol",
          "Paire de Lames de Combat": "Paired Combat Blades"
        }
      },
      "Archiviste en Armure Phobos": {
        equipmentAliases: {
          "Châtiment": "Smite"
        }
      },
      "Escouade Reiver": {
        equipmentAliases: {
          "Carabine Bolter": "Bolt carbine",
          "Pistolet bolter spécialisé": "Special-issue bolt pistol",
          "Couteau de combat monomoléculaire": "Monomolecular Combat Knife"
        }
      },
      "Lieutenant en Armure Phobos": {
        equipmentAliases: {
          "Carabine bolter de maître": "Master-crafted bolt carbine",
          "Pistolet bolter": "Bolt Pistol",
          "Lames de Combat Monomoléculaires": "Monomolecular Combat Blades"
        }
      },
      "Escouade Inceptor": {
        equipmentAliases: {
          "Bolter d'assaut": "Assault Bolters"
        }
      },
      "Escouade de Vétérans d'Avant-garde à réacteurs dorsaux": {
        equipmentAliases: {
          "Pistolet bolter Lourd": "Heavy Bolt Pistol",
          "Lame relique": "Relic blade",
          "Arme énergétique de maître": "Master-crafted power weapon"
        }
      },
      "Intercessors d'assaut à réacteurs dorsaux": {
        equipmentAliases: {
          "Pistolet bolter Lourd": "Heavy Bolt Pistol",
          "Epée tronçonneuse": "Chainsword",
          "Epée tronçonneuse Astartes": "Chainsword"
        }
      },
      "Exo-harnais tactique Invictor": {
        equipmentAliases: {
          "Bolter lourd": "Heavy bolter",
          "Canon Incendium": "Incendium cannon",
          "Lance-grenades Tempête à Fragmentation": "Fragstorm Grenade Launcher",
          "Mitrailleuse Grêle d'Acier jumelée": "Ironhail Heavy Stubbers",
          "Gantelet Invictor": "Invictor fist"
        }
      }
    }
  },
  "imperium adeptus astartes salamanders": {
    unitAliases: {
      "[SA] Vulkan He'stan": "Vulkan He'stan",
      "Escouade Infernus": "Infernus Squad",
      "Archiviste": "Librarian",
      "Escouade de Vétérans Gardelames": "Bladeguard Veteran Squad",
      "Capitaine avec bouclier relique": "Captain",
      "Escouade Aggressor": "Aggressor Squad",
      "Apothicaire Biologis": "Apothecary Biologis",
      "Escouade Eradicator": "Eradicator Squad with melta rifles",
      "Escouade Infiltrator": "Infiltrator Squad",
      "Archiviste en Armure Phobos": "Librarian in Phobos Armour",
      "Dreadnought Brutalis": "Brutalis Dreadnought",
      "Repulsor Executionner": "Repulsor Executioner"
    },
    modelAliases: {
      "[SA] Vulkan He'stan": "Vulkan He'stan",
      "Escouade Infernus": "Infernus Marine",
      "Sergent Vétéran Bladeguard": "Bladeguard Veteran Sergeant",
      "Escouade de Vétérans Gardelames": "Bladeguard Veteran",
      "Capitaine avec bouclier relique": "Captain",
      "Escouade Aggressor": "Aggressor",
      "Apothicaire Biologis": "Apothecary Biologis",
      "Sergent Eradicator": "Eradicator Sergeant",
      "Escouade Eradicator": "Eradicator",
      "Escouade Infiltrator": "Infiltrator",
      "Dreadnought Brutalis": "Brutalis Dreadnought",
      "Repulsor Executionner": "Repulsor Executioner"
    },
    equipmentAliases: {
      "Gantelet de la Forge": "Gauntlet of the Forge",
      "Pistolet bolter": "Bolt Pistol",
      "Lance de Vulkan": "Spear of Vulkan",
      "Bolter de maître": "Master-crafted bolter",
      "Arme de corps à corps": "Ceramite Fists",
      "Pistolet à plasma": "Plasma Pistol",
      "Gantelet énergétique": "Power fist",
      "Bouclier Storm (Invu)": "Storm Shield",
      "Pistolet bolter Lourd": "Heavy Bolt Pistol",
      "Arme énergétique de maître": "Master-crafted Power Sword",
      "Pyro-éclateur": "Pyreblaster",
      "Arme de force": "Force weapon",
      "Carabine bolter d'élite": "Marksman bolt carbine",
      "Gantelets Flamestorm": "Flamestorm Gauntlets",
      "Paire de Gantelets énergétiques": "Twin Power Fists",
      "Pistolet bolter Absolvor": "Absolvor Bolt Pistol",
      "Fusil fuseur": "Melta rifle",
      "Multi-fuseur": "Multi-melta",
      "Canon Flamestorm": "Flamestorm cannon",
      "Canon d'assaut jumelé": "Twin Assault Cannon",
      "Bolter Storm": "Storm Bolter",
      "Missile Traqueur": "Hunter-killer Missile",
      "Chenilles blindées": "Armoured tracks",
      "Mitrailleuse Ironhail Icarus jumelée": "Twin Icarus Ironhail Heavy Stubber",
      "Multi-Fuseur jumelé": "Twin Multi-melta",
      "Griffes Brutalis": "Brutalis talons",
      "Bolter lourd jumelé": "Twin Heavy Bolter",
      "Bordée défensive Repulsor": "Defensive Array",
      "Canon Gatling Onslaught Lourd": "Heavy onslaught gatling cannon",
      "Macro Incinérateur à Plasma": "Macro plasma incinerator",
      "Coque blindée": "Armoured hull"
    },
    equipmentProfileAliases: {
      "Gantelet de la Forge": "Gantelet de la Forge",
      "Lance de Vulkan": "Lance de Vulkan",
      "Bolter de maître": "Fusil bolter de maître",
      "Pistolet à plasma": [
        "Pistolet à plasma - Standard",
        "Pistolet à plasma - Surcharge"
      ],
      "Pyro-éclateur": "Pyro-éclateur",
      "Gantelets Flamestorm": "Gantelets Flamestorm",
      "Paire de Gantelets énergétiques": "Paire de Gantelets énergétiques",
      "Fusil fuseur": "Fusil fuseur",
      "Multi-fuseur": "Multi-fuseur",
      "Mitrailleuse Ironhail Icarus jumelée": "Mitrailleuse Ironhail Icarus jumelée",
      "Multi-Fuseur jumelé": "Multi-Fuseur jumelé",
      "Griffes Brutalis": [
        "Griffes Brutalis - Frappe",
        "Griffes Brutalis - Balayage"
      ],
      "Canon Flamestorm": "Canon Flamestorm",
      "Canon d'assaut jumelé": "Canon d'assaut jumelé",
      "Bolter Storm": "Bolter Storm",
      "Missile Traqueur": "Missile Traqueur",
      "Chenilles blindées": "Chenilles blindées",
      "Bolter lourd jumelé": "Bolter lourd jumelé",
      "Bordée défensive Repulsor": "Bordée défensive Repulsor",
      "Canon Gatling Onslaught Lourd": "Canon Gatling Onslaught Lourd",
      "Macro Incinérateur à Plasma": [
        "Macro Incinérateur à Plasma - Standard",
        "Macro Incinérateur à Plasma - Surcharge"
      ],
      "Coque blindée": "Coque blindée"
    },
    units: {
      "Archiviste": {
        equipmentAliases: {
          "Châtiment": "Smite"
        }
      },
      "Archiviste en Armure Phobos": {
        equipmentAliases: {
          "Châtiment": "Smite"
        }
      }
    }
  },
  "imperium adeptus astartes ultramarines": {
    unitAliases: {
      "Escouade d'Assaut Terminator": "Terminator Assault Squad",
      "Escouade de Vétérans d'Appui": "Sternguard Veteran Squad",
      "Escouade de Vétérans Gardelames": "Bladeguard Veteran Squad",
      "Escouade Eradicator avec fusils fuseurs": "Eradicator Squad with melta rifles",
      "Escouade Incursor": "Incursor Squad",
      "Escouade Terminator": "Terminator Squad"
    },
    modelAliases: {
      "Sergent Terminator": "Terminator Sergeant",
      "Escouade d'Assaut Terminator": "Terminator",
      "Sergent Vétéran Sternguard": "Sternguard Veteran Sergeant",
      "Escouade de Vétérans d'Appui": "Sternguard Veteran",
      "Sergent Vétéran Bladeguard": "Bladeguard Veteran Sergeant",
      "Escouade de Vétérans Gardelames": "Bladeguard Veteran",
      "Sergent Eradicator": "Eradicator Sergeant",
      "Escouade Eradicator avec fusils fuseurs": "Eradicator",
      "Escouade Incursor": "Incursor",
      "Escouade Terminator": "Terminator"
    },
    equipmentAliases: {
      "Gantelets d'Ultramar": "Gauntlets of Ultramar",
      "Epée de l'Empereur": "Emperor's Sword",
      "Main de Domination": "Hand of Dominion",
      "Marteau Tonnerre": "Thunder Hammer",
      "Bouclier Tempête (PV)": "Storm Shield",
      "Pistolet bolter": "Bolt Pistol",
      "Epée tronçonneuse": "Chainsword",
      "Bolter lourd": "Heavy Bolter",
      "Pistolet bolter Lourd": "Heavy Bolt Pistol",
      "Arme énergétique de maître": "Master-crafted Power Sword",
      "Fusil fuseur": "Melta rifle",
      "Carabine bolter Occulus": "Occulus bolt carbine",
      "Paire de Lames de Combat": "Paired Combat Blades",
      "Bolter Tempête": "Storm Bolter",
      "Canon d'assaut": "Assault Cannon",
      "Gantelet énergétique": "Power Fist",
      "Mitrailleuse Grêle d'Acier Icarus jumelée": "Twin Icarus Ironhail Heavy Stubber",
      "Multi-lance-grenades Tempête à Fragmentation": "Fragstorm Grenade Launchers",
      "Canon Gatling Hécatombe": "Onslaught gatling cannon",
      "Macro Incinérateur à Plasma": "Macro plasma incinerator",
      "Nacelle lance-roquettes Icarus": "Icarus rocket pod",
      "Poing de Redemptor": "Redemptor fist",
      "Fusils bolters": "Bolt Rifles",
      "Bolter lourd jumelé": "Twin Heavy Bolter",
      "Poings de Brutalis": "Brutalis fists"
    },
    equipmentProfileAliases: {
      "Gantelets d'Ultramar - Tir": "➤ Gauntlets of Ultramar",
      "Gantelets d'Ultramar - Mêlée": "➤ Gauntlets of Ultramar",
      "Gantelets d'Ultramar - Coup de Massue": "➤ Gauntlets of Ultramar - Overhead Smash",
      "Epée de l'Empereur": "Epée de l'Empereur",
      "Main de Domination - Tir": "Main de Domination - Tir",
      "Main de Domination - Mêlée": "Main de Domination - Mêlée",
      "Macro Incinérateur à Plasma": [
        "Macro Incinérateur à Plasma - Standard",
        "Macro Incinérateur à Plasma - Surcharge"
      ],
      "Mitrailleuse Grêle d'Acier Icarus jumelée": "Mitrailleuse Ironhail Icarus jumelée",
      "Fusil fuseur": "Fusil fuseur",
      "Bolter lourd": "Bolter lourd",
      "Canon d'assaut": "Canon d'assaut",
      "Marteau Tonnerre": "Marteau Thunder",
      "Gantelet énergétique": "Gantelet énergétique",
      "Canon Gatling Hécatombe": "Canon Gatling Hécatombe",
      "Multi-lance-grenades Tempête à Fragmentation": "Multi-lance-grenades Tempête à Fragmentation",
      "Nacelle lance-roquettes Icarus": "Nacelle lance-roquettes Icarus",
      "Poing de Redemptor": "Poing de Redemptor",
      "Arme à feu d'artificier": [
        "Arme à feu d'artificier - Infernus",
        "Arme à feu d'artificier - Purgatus",
        "Arme à feu d'artificier - Damnatus"
      ]
    },
    equipmentProfileAliases: {
      "Gantelets d'Ultramar": [
        "Gantelets d'Ultramar - Tir",
        "Gantelets d'Ultramar - Mêlée",
        "Gantelets d'Ultramar - Coup de Massue"
      ],
      "Epée de l'Empereur": "Epée de l'Empereur",
      "Main de Domination": [
        "Main de Domination - Tir",
        "Main de Domination - Mêlée"
      ],
      "Marteau Tonnerre": "Marteau Thunder",
      "Bolter Tempête": "Bolter Storm",
      "Canon d'assaut": "Canon d'assaut",
      "Gantelet énergétique": "Gantelet énergétique",
      "Arme énergétique de maître": "Arme énergétique de maître",
      "Pistolet bolter": "Pistolet bolter",
      "Pistolet bolter Lourd": "Pistolet bolter Lourd",
      "Bolter lourd": "Bolter lourd",
      "Bolter lourd jumelé": "Bolter lourd jumelé",
      "Fusil fuseur": "Fusil fuseur",
      "Carabine bolter Occulus": "Carabine bolter Occulus",
      "Paire de Lames de Combat": "Paire de Lames de Combat",
      "Mitrailleuse Grêle d'Acier Icarus jumelée": "Mitrailleuse Ironhail Icarus jumelée",
      "Fusils bolters": "Fusils bolters",
      "Poings de Brutalis": "Poings de Brutalis",
      "Multi-lance-grenades Tempête à Fragmentation": "Multi-lance-grenades Tempête à Fragmentation",
      "Canon Gatling Hécatombe": "Canon Gatling Hécatombe",
      "Macro Incinérateur à Plasma": [
        "Macro Incinérateur à Plasma - Standard",
        "Macro Incinérateur à Plasma - Surcharge"
      ],
      "Nacelle lance-roquettes Icarus": "Nacelle lance-roquettes Icarus",
      "Poing de Redemptor": "Poing de Redemptor"
    },
    representedAbilityAliases: {
      "Mine Disruptrice": "Haywire Mine"
    },
    units: {
      "Escouade de Vétérans d'Appui": {
        equipmentAliases: {
          "Arme à feu d'artificier": "Artificer Firearm"
        }
      },
      "Escouade d'Assaut Terminator": {
        equipmentAliases: {
          "Bouclier Tempête (PV)": "Storm Shield"
        }
      },
      "Escouade Incursor": {
        equipmentAliases: {
          "Mine Disruptrice": "Haywire Mine"
        }
      }
    }
  },
  "imperium adeptus astartes deathwatch": {
    unitAliases: {
      "Capitaine en Armure Phobos": "Captain in Phobos Armour",
      "Lieutenant en Armure Phobos": "Lieutenant in Phobos Armour",
      "Archiviste en Armure Phobos": "Librarian in Phobos Armour",
      "Lieutenant avec arme combinée": "Lieutenant with Combi-weapon",
      "Escouade Reiver": "Reiver Squad",
      "[DW] Kill Team Spectrus": "Spectrus Kill Team",
      "Escouade Incursor": "Incursor Squad",
      "Escouade Scout": "Scout Squad",
      "Exo-harnais tactique Invictor": "Invictor Tactical Warsuit"
    },
    modelAliases: {
      "Escouade Reiver": "Reiver",
      "Escouade Incursor": "Incursor",
      "Escouade Scout": "Scout",
      "Exo-harnais tactique Invictor": "Invictor Tactical Warsuit"
    },
    equipmentAliases: {
      "Carabine bolter Instigator": "Instigator Bolt Carbine",
      "Pistolet bolter": "Bolt Pistol",
      "Couteau de combat": "Combat Knife",
      "Carabine bolter de maître": "Master-crafted Bolt Carbine",
      "Lames de Combat Monomoléculaires": "Monomolecular Combat Blades",
      "Arme de force": "Force Weapon",
      "Carabine Bolter": "Bolt Carbine",
      "Pistolet bolter spécialisé": "Special-issue Bolt Pistol",
      "Couteau de combat monomoléculaire": "Monomolecular Combat Knife",
      "Grav-chutes": "Grav-chutes",
      "Lance-grappin": "Grapnel launcher",
      "Carabine bolter d'élite Deathwatch": "Deathwatch Marksman Bolt Carbine",
      "Poings de Céramite": "Ceramite Fists",
      "Arquebuse laser": "Las Fusil",
      "Carabine bolter Occulus": "Occulus Bolt Carbine",
      "Paire de Lames de Combat": "Paired Combat Blades",
      "Bolter": "Boltgun",
      "Fusil de sniper": "Sniper Rifle",
      "Lance-missiles": "Missile Launcher",
      "Bolter lourd": "Heavy Bolter",
      "Lance-grenades Tempête à Fragmentation": "Fragstorm Grenade Launcher",
      "Mitrailleuses Grêle d'Acier": "Ironhail Heavy Stubbers",
      "Autocanon Grêle d'Acier jumelé": "Twin Ironhail Autocannon",
      "Gantelet Invictor": "Invictor Fist"
    },
    equipmentProfileAliases: {
      "Carabine bolter Instigator": "Carabine bolter Instigator",
      "Carabine bolter de maître": "Carabine bolter de maître",
      "Carabine Bolter": "Carabine Bolter",
      "Pistolet bolter spécialisé": "Pistolet bolter spécialisé",
      "Couteau de combat monomoléculaire": "Couteau de combat monomoléculaire",
      "Carabine bolter d'élite Deathwatch": "Carabine bolter d'élite Deathwatch",
      "Arquebuse laser": "Arquebuse laser",
      "Carabine bolter Occulus": "Carabine bolter Occulus",
      "Paire de Lames de Combat": "Paire de Lames de Combat",
      "Fusil de sniper": "Fusil de sniper",
      "Lance-missiles": [
        "Lance-missiles - Frag",
        "Lance-missiles - Antichar"
      ],
      "Mitrailleuses Grêle d'Acier": "Mitrailleuse Grêle d'Acier jumelée",
      "Autocanon Grêle d'Acier jumelé": "Autocanon Grêle d'Acier jumelé"
    },
    representedAbilityAliases: {
      "Châtiment": "Smite",
      "Mine Disruptrice": "Haywire Mine"
    },
    units: {
      "Escouade Reiver": {
        unitEquipmentSelectionCounts: {
          "Grav-chutes": { selectionCount:1, requireAllModels:true },
          "Lance-grappin": { selectionCount:1, requireAllModels:true }
        }
      }
    }
  },
  "imperium adeptus astartes space wolves": {
    unitAliases: {
      "[SW] Björn Main Funeste": "Bjorn the Fell-Handed",
      "[SW] Chasseurs Gris": "Grey Hunters",
      "[SW] Prêtre Loup": "Wolf Priest",
      "Meneur : [SW] Prêtre Loup": "Wolf Priest",
      "[SW] Griffes Sanglantes": "Blood Claws",
      "[SW] Ragnar Blackmane": "Ragnar Blackmane",
      "Meneur : [SW] Ragnar Blackmane": "Ragnar Blackmane",
      "[SW] Preneurs de Têtes Gardes Loups": "Wolf Guard Headtakers",
      "[SW] Scouts Space Wolves": "Wolf Scouts",
      "[SW] Terminators Gardes Loups": "Wolf Guard Terminators",
      "[SW] Logan Grimnar": "Logan Grimnar",
      "Meneur : [SW] Logan Grimnar": "Logan Grimnar",
      "[SW] Arjac Rockfist": "Arjac Rockfist",
      "Meneur : [SW] Arjac Rockfist": "Arjac Rockfist",
      "[SW] Loups Fenrissiens": "Fenrisian Wolves",
      "Dreadnought Ballistus": "Ballistus Dreadnought",
      "Dreadnought Brutalis": "Brutalis Dreadnought"
    },
    modelAliases: {
      "[SW] Björn Main Funeste": "Bjorn the Fell-Handed",
      "[SW] Prêtre Loup": "Wolf Priest",
      "[SW] Ragnar Blackmane": "Ragnar Blackmane",
      "[SW] Logan Grimnar": "Logan Grimnar",
      "[SW] Arjac Rockfist": "Arjac Rockfist",
      "Chef de Meute Chasseur Gris": "Grey Hunter Pack Leader",
      "[SW] Chasseurs Gris": "Grey Hunter",
      "Chef de Meute Griffe Sanglante": "Blood Claw Pack Leader",
      "[SW] Griffes Sanglantes": "Blood Claw",
      "[SW] Preneurs de Têtes Gardes Loups": "Wolf Guard Headtaker",
      "Chef de Meute Terminator Garde Loup": "Wolf Guard Terminator Pack Leader",
      "[SW] Terminators Gardes Loups": "Wolf Guard Terminator",
      "Chef de Meute Scout": "Wolf Scout Pack Leader",
      "Scouts Space Wolves": "Wolf Scout",
      "Loup de Chasse": "Hunting Wolf",
      "[SW] Loups Fenrissiens": "Fenrisian Wolf",
      "Dreadnought Ballistus": "Ballistus Dreadnought",
      "Dreadnought Brutalis": "Brutalis Dreadnought"
    },
    equipmentAliases: {
      "Bouclier Tempête (Invu)": "Storm Shield",
      "Canon d'assaut": "Assault cannon",
      "Lance-flammes lourd": "Heavy flamer",
      "Sûregriffe": "Trueclaw",
      "Carabine Bolter": "Bolt carbine",
      "Pistolet bolter": "Bolt Pistol",
      "Epée tronçonneuse": "Chainsword",
      "Pistolet bolter Absolvor": "Absolvor bolt pistol",
      "Crozius arcanum": "Crozius arcanum",
      "Pistolet à plasma": "Plasma pistol",
      "Couteau de combat": "Combat knife",
      "Arme énergétique": "Power weapon",
      "Griffes et crocs": "Teeth and claws",
      "Bolter Tempête": "Storm Bolter",
      "Arme énergétique de maître": "Master-crafted power weapon",
      "Bouclier Tempête (PV)": "Storm Shield",
      "Hache Morkaï": "Axe Morkai",
      "Tyrnak et Fenrir": "Tyrnak and Fenrir",
      "Marteau à Ennemis": "Foehammer",
      "Bolters Tempête": "Storm Bolters",
      "Canon laser Ballistus": "Ballistus Lascannon",
      "Lance-missiles Ballistus": "Ballistus missile launcher",
      "Pieds blindés": "Armoured feet",
      "Bolter lourd jumelé": "Twin Heavy Bolter",
      "Fusils bolters": "Bolt Rifles",
      "Mitrailleuse Grêle d'Acier Icarus jumelée": "Twin Icarus Ironhail Heavy Stubber",
      "Poings de Brutalis": "Brutalis fists"
    },
    equipmentProfileAliases: {
      "Hache Morkaï": [
        "Hache Morkaï - Frappe",
        "Hache Morkaï - Balayage"
      ],
      "Tyrnak et Fenrir": "Tymak et Fenrir",
      "Pistolet à plasma": [
        "Pistolet à plasma - Standard",
        "Pistolet à plasma - Surcharge"
      ],
      "Marteau à Ennemis": [
        "Marteau à Ennemis - Tir",
        "Marteau à Ennemis - Mêlée"
      ],
      "Lance-missiles Ballistus": [
        "Lance-missiles Ballistus - Frag",
        "Lance-missiles Ballistus - Antichar"
      ]
    }
  },
  "imperium agents of the imperium": {
    unitAliases: {
      "Assassin Eversor": "Eversor Assassin",
      "Assassin Callidus": "Callidus Assassin",
      "Inquisitrice Draxus": "Inquisitor Draxus",
      "Assassin Culexus": "Culexus Assassin",
      "Inquisiteur Kroyle": "Inquisitor Kroyle",
      "Navigateur": "Navigator",
      "Prêtre du Ministorum": "Ministorum Priest",
      "Inquisiteur": "Inquisitor",
      "Capitaine du Guet Artemis": "Watch Captain Artemis",
      "Maître du Guet": "Watch Master",
      "Escouade Vigilant": "Vigilant Squad",
      "Agents Inquisitoriaux": "Inquisitorial Agents",
      "Cosmomarins en armes": "Voidsmen-at-Arms",
      "Entourage de Libre Marchand": "Rogue Trader Entourage",
      "Entourage de Libre-Marchand": "Rogue Trader Entourage",
      "Escouade Subductor": "Subductor Squad",
      "Sapeurs de la Marine Impériale": "Imperial Navy Breachers",
      "Inquisitrice Greyfax": "Inquisitor Greyfax",
      "Inquisiteur Coteaz": "Inquisitor Coteaz",
      "Inquisiteur Coteaz": "Inquisitor Coteaz",
      "Escouade d'Exaction": "Exaction Squad",
      "Chimera Inquisitorial": "Inquisitorial Chimera",
      "Rhino Impérial": "Imperial Rhino"
    },
    modelAliases: {
      "Assassin Eversor": "Eversor Assassin",
      "Assassin Callidus": "Callidus Assassin",
      "Inquisitrice Draxus": "Inquisitor Draxus",
      "Assassin Culexus": "Culexus Assassin",
      "Inquisiteur Kroyle": "Inquisitor Kroyle",
      "Navigateur": "Navigator",
      "Prêtre du Ministorum": "Ministorum Priest",
      "Inquisiteur": "Inquisitor",
      "Sergent d'armes Navis": "Navis Sergeant-at-Arms",
      "Inquisitrice Greyfax": "Inquisitor Greyfax",
      "Escouade d'Exaction": "Exaction Vigilant",
      "Cyber-mastif": "Cyber-mastiff",
      "Chimera Inquisitorial": "Inquisitorial Chimera",
      "Rhino Impérial": "Imperial Rhino"
    },
    equipmentAliases: {
      "Pistolet Executioner": "Executioner pistol",
      "Épée énergétique et neuro-gantelet": "Power sword and neuro gauntlet",
      "Neuro-lacérateur": "Neural shredder",
      "Épée de phase et lames empoisonnées": "Phase sword and poison blades",
      "Chantedeuil": "Dirgesinger",
      "Tempête psychique": "Psychic Tempest",
      "Gantelet énergétique": "Power fist",
      "Fusil Exitus": "Exitus rifle",
      "Pistolet Exitus": "Exitus pistol",
      "Couteau de combat de Vindicare": "Vindicare combat knife",
      "Animus Speculum": "Animus speculum",
      "Drain de vie": "Life-draining touch",
      "Mitraillette": "Stubcarbine",
      "Toxocycleur jindarien": "Jindarii tox-cycler",
      "Griffes et dents de Garralisk": "Garralisk's claws and teeth",
      "Lame de boucher": "Butcher blade",
      "Arme énergétique de maître": "Master-crafted power weapon",
      "Lance de Veilleur": "Vigil spear",
      "Pistolet laser": "Laspistol",
      "Canne à orbe de force": "Force-orb cane",
      "Vindictor": "Zealot's vindictor",
      "Arme combinée": "Combi-weapon",
      "Onde de Choc Psychique": "Psychic Shock Wave",
      "Arme de force": "Force weapon",
      "Dons Psychiques": "Psychic Gifts",
      "Fusil de combat Arbites": "Arbites combat shotgun",
      "Pistolet à pompe Arbites": "Arbites shotpistol",
      "Arme à feu d’agent": "Agent's Firearm",
      "Arme à feu d'agent": "Agent's Firearm",
      "Arme de mêlée d’agent": "Agent melee weapon",
      "Arme de mêlée d'agent": "Agent melee weapon",
      "Pistolet à plasma": "Plasma pistol",
      "Sceptre mystique": "Mystic stave",
      "Grimoire-Crâne": "Tome-skull",
      "Multi-fuseur": "Multi-melta",
      "Fusil laser": "Lasgun",
      "Canon rotor de Cosmomarin": "Voidsman rotor cannon",
      "Fusil à pompe d'artificier": "Artificer shotgun",
      "Morsure cruelle": "Vicious bite",
      "Masque à aiguilles": "Dartmask",
      "Lame énergétique du Culte de la Mort": "Death Cult power blade",
      "Pistolet familial": "Household pistol",
      "Canne-rapière monomoléculaire": "Monomolecular cane-rapier",
      "Pistolet voltaïque": "Voltaic pistol",
      "Sérum de soin": "Healing serum",
      "Électromasse": "Shock maul",
      "Electromasse": "Shock maul",
      "Morsure mécanique": "Mechanical bite",
      "Nuncio-aquila": "Nuncio-acquila",
      "Arme de corps à corps": "Close combat weapon",
      "Fusil à pompe Navis": "Navis shotgun",
      "Caronade laser Navis": "Navis las-volley",
      "Fusil à pompe lourd Navis": "Navis heavy shotgun",
      "Charge de démolition": "Demolition charge",
      "Fuseur": "Meltagun",
      "Fusil à plasma": "Plasma gun",
      "Arme énergétique": "Power weapon",
      "Poing tronçonneur": "Chainfist",
      "Bouclier d'Hoplite": "Endurant Shield",
      "Pistolet bolter": "Bolt pistol",
      "Pieu Condemnor": "Condemnor stake",
      "Epée énergétique de maître": "Master-crafted power sword",
      "Fusil de combat Arbites": "Arbites combat shotgun",
      "Pistolet à pompe Arbites": "Arbites shotpistol",
      "Lance-toile": "Webber",
      "Masse Excruciator": "Excruciator maul",
      "Médikit Arbites": "Arbites Medi-kit",
      "Scanner à culpabilité": "Soulguilt Scanner",
      "Nuncio-aquila": "Nuncio-acquila",
      "Bolter lourd": "Heavy bolter",
      "Bordée de fusils laser": "Lasgun array",
      "Lance-flammes lourd Chimera": "Heavy flamer",
      "Missile traqueur": "Hunter-killer missile",
      "Mitrailleuse": "Heavy stubber",
      "Chenilles blindées": "Armoured tracks",
      "Bolter Storm": "Storm bolter"
    },
    equipmentProfileAliases: {
      "Lance de Veilleur": [
        "Lance de Veilleur - Mêlée",
        "Lance de Veilleur - Tir"
      ],
      "Vindictor": [
        "Vindictor de Zélote - Tir",
        "Vindictor de Zélote - Mêlée"
      ],
    },
    units: {
      "Escouade Vigilant": {
        modelAliases: {
          "Escouade Vigilant": "Vigilant",
          "Cyber-mastif": "Cyber-mastiff"
        },
        unitEquipmentAssignments: {
          "Fusil de combat Arbites": "Vigilant",
          "Pistolet à pompe Arbites": "Vigilant",
          "Arme de corps à corps": "Vigilant"
        }
      },
      "Agents Inquisitoriaux": {
        modelAliases: {
          "Agents Inquisitoriaux": "Inquisitorial Agent",
          "Servitors Armés": "Gun Servitor"
        },
        unitEquipmentAssignments: {
          "Arme à feu d’agent": "Inquisitorial Agent",
          "Pistolet à plasma": "Inquisitorial Agent",
          "Arme de mêlée d’agent": "Inquisitorial Agent",
          "Arme de mêlée d'agent": "Inquisitorial Agent",
          "Eviscerator": "Inquisitorial Agent",
          "Sceptre mystique": "Inquisitorial Agent",
          "Grimoire-Crâne": "Inquisitorial Agent"
        },
        equipmentProfileAliases: {
          "Pistolet à plasma": [
            "Pistolet à plasma - standard",
            "Pistolet à plasma - surcharge"
          ]
        }
      },
      "Cosmomarins en armes": {
        unitEquipmentCountsIncludeNamedModels: true,
        modelAliases: {
          "Canidé": "Canid",
          "Cosmomaître": "Voidmaster",
          "Cosmomarins en armes": "Voidsman"
        },
        equipmentAliases: {
          "Arme de corps à corps": "Close combat weapon"
        },
        unitEquipmentAssignments: {
          "Pistolet laser": "Voidsman",
          "Fusil laser": "Voidsman",
          "Canon rotor de Cosmomarin": "Voidsman",
          "Arme de corps à corps": "Voidsman"
        }
      },
      "Escouade Subductor": {
        modelAliases: {
          "Proctor-Subductor/Subductor": "Subductor"
        },
        unitEquipmentAssignments: {
          "Pistolet à pompe Arbites": "Subductor",
          "Electromasse": "Subductor"
        },
        modelCompositionAliases: {
          "Nuncio-aquila": {
            sourceModelName: "Proctor-Subductor/Subductor",
            modelName: "Proctor-Subductor",
            modelEquipmentOnly: true
          }
        }
      }
    }
  },
  "imperium grey knights": {
    unitAliases: {
      "Grand Maître Voldus": "Grand Master Voldus",
      "Assassin Eversor": "Eversor Assassin",
      "Frère-Capitaine": "Brother-Captain",
      "Grand Maître en Cuirasse Nemesis": "Grand Master in Nemesis Dreadknight",
      "Cuirassier Nemesis": "Nemesis Dreadknight",
      "Archiviste de Confrérie": "Brotherhood Librarian",
      "Meneur : Archiviste de Confrérie": "Brotherhood Librarian",
      "Escouade d'Incursion": "Strike Squad",
      "Escouade de Terminators de Confrérie": "Brotherhood Terminator Squad",
      "Escouade Interceptor": "Interceptor Squad",
      "Escouade Paladin": "Paladin Squad",
      "Escouade Purgator": "Purgation Squad",
      "Escouade Purificator": "Purifier Squad"
    },
    modelAliases: {
      "Grand Maître Voldus": "Grand Master Voldus",
      "Assassin Eversor": "Eversor Assassin",
      "Frère-Capitaine": "Brother-Captain",
      "Grand Maître en Cuirasse Nemesis": "Grand Master in Nemesis Dreadknight",
      "Cuirassier Nemesis": "Nemesis Dreadknight",
      "Archiviste de Confrérie": "Brotherhood Librarian"
    },
    equipmentAliases: {
      "Bolter Storm": "Storm bolter",
      "Flamme Purificatrice": "Purifying Flame",
      "Épée Noire d'Antwyr": "Black Blade of Antwyr",
      "Pureté Calcinante": "Searing Purity",
      "Pistolet Executioner": "Executioner pistol",
      "Épée énergétique et neuro-gantelet": "Power sword and neuro gauntlet",
      "Poings de Cuirassier": "Dreadfists",
      "Psycanon": "Psycannon",
      "Psycanon Lourd": "Heavy psycannon",
      "Incinerator Lourd": "Heavy incinerator",
      "Expurgateur Gatling": "Gatling psilencer",
      "Grand Marteau Tueur de Demons Nemesis": "Nemesis daemon greathammer",
      "Vortex Funeste": "Vortex of Doom",
      "Arme de Force Nemesis": "Nemesis force weapon",
      "Bannière de Doyen": "Ancient's banner",
      "Narthecium": "Apothecary's narthecium"
    }
  }
};

function getDefaultFactionAliases(factionName) {
  const key = normalizeCatalogueName(factionName);
  return DEFAULT_FACTION_ALIASES[key] || {};
}

module.exports = { DEFAULT_FACTION_ALIASES, getDefaultFactionAliases };
