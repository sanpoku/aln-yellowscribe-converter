const test = require("node:test");
const assert = require("node:assert/strict");
const { extractAlnListJson } = require("../converter");

const UNIT_STATS = {
  move: "7",
  toughness: "8",
  save: "2+/4++",
  wounds: "6",
  leadership: "5+",
  objective: "3"
};

function makeWeaponRows(weapons) {
  return [
    "<tr class=\"head\"><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>",
    ...weapons.map(weapon => "<tr class=\"line\">" + [
      weapon.name, weapon.range, weapon.attacks, weapon.skill,
      weapon.strength, weapon.ap, weapon.damage, weapon.keywords || "-"
    ].map(value => "<td>" + value + "</td>").join("") + "</tr>")
  ].join("");
}

function makeCustodesCard({
  name,
  points,
  count = 1,
  modelName = name,
  stats = UNIT_STATS,
  weapons,
  equipment,
  abilities = "Egide de l'Empereur, Ka'tah Martial",
  keywords = "Imperium, Infanterie",
  faction = "Adeptus Custodes",
  enhancement = ""
}) {
  const heading = name.startsWith("Meneur : ") || count === 1
    ? name
    : name + " (" + count + ")";
  const statsRow = [
    stats.move, stats.toughness, stats.save, stats.wounds,
    stats.leadership, stats.objective, modelName
  ].map(value => "<td>" + value + "</td>").join("");
  const enhancementLine = enhancement ? "<br/><i>Optimisations</i> : " + enhancement : "";
  return [
    "<div class=\"card\">",
    "<div class=\"nom\">" + heading + "</div>",
    "<div class=\"cout\">" + points + "</div>",
    "<div class=\"cont-profil type-profil-1\"><table class=\"profil\">",
    "<tr class=\"head\"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>",
    "<tr class=\"line\">" + statsRow + "</tr>",
    "</table></div>",
    "<div class=\"cont-profil type-profil-4\"><table class=\"profil\">",
    makeWeaponRows(weapons),
    "</table></div>",
    "<div class=\"options\">",
    "<i>Equipement</i> : " + equipment,
    "<br/><i>Aptitudes</i> : " + abilities,
    "<br/><i>Mots-clés</i> : " + keywords,
    "<br/><i>Mots-clés de faction</i> : " + faction,
    enhancementLine,
    "</div></div>"
  ].join("");
}

const cards = [
  makeCustodesCard({
    name: "Custodiens Allarus",
    points: 270,
    count: 3,
    modelName: "Custodien Allarus",
    weapons: [
      { name: "Lance-grenades Balistus", range: "18", attacks: "3", skill: "2+", strength: "5", ap: "-1", damage: "1", keywords: "Assaut, Déflagration 1" },
      { name: "Lance de gardien - Tir", range: "24", attacks: "2", skill: "2+", strength: "5", ap: "-1", damage: "2", keywords: "Assaut, Tir Rapide 2" },
      { name: "Lance de gardien - Mêlée", range: "Mêlée", attacks: "6", skill: "2+", strength: "8", ap: "-2", damage: "2" }
    ],
    equipment: "Lance-grenades Balistus (3), Lance de gardien (3), Vexilla",
    abilities: "Tueurs de Tyrans, Egide de l'Empereur, Ka'tah Martial, Frappe en Profondeur",
    keywords: "Imperium, Infanterie, Terminator"
  }),
  makeCustodesCard({
    name: "Meneur : Trajann Valoris",
    points: 135,
    modelName: "Trajann Valoris",
    stats: { ...UNIT_STATS, move: "6", toughness: "6", wounds: "7", objective: "2" },
    weapons: [
      { name: "Cri d'Aigle", range: "24", attacks: "2", skill: "2+", strength: "5", ap: "-2", damage: "3", keywords: "Assaut" },
      { name: "Hache du Guetteur", range: "Mêlée", attacks: "6", skill: "2+", strength: "10", ap: "-2", damage: "3" }
    ],
    equipment: "Cri d'Aigle, Hache du Guetteur",
    abilities: "Capitaine-Général, Commandant Suprême, Joug de l'Instant, Ka'tah Martial, Frappe en Profondeur, Insensible à la Douleur 5+, Meneur, Meneur de Gardes et Veilleurs",
    keywords: "Héros Epique, Imperium, Infanterie, Personnage, Trajann Valoris"
  }),
  makeCustodesCard({
    name: "Escouade de Prosecutors",
    points: 45,
    count: 4,
    modelName: "Prosecutor",
    stats: { ...UNIT_STATS, move: "7", toughness: "3", save: "3+", wounds: "1", leadership: "6+", objective: "2" },
    weapons: [
      { name: "Bolter", range: "24", attacks: "1", skill: "3+", strength: "5", ap: "-1", damage: "1", keywords: "Anti-psyker 4+, Assaut, Tir Rapide 1" },
      { name: "Crosse", range: "Mêlée", attacks: "2", skill: "3+", strength: "3", ap: "0", damage: "1" }
    ],
    equipment: "Bolter (4), Crosse (4)",
    abilities: "Exécution Limpide, Filles de l'Abîme",
    keywords: "Anathema Psykana, Imperium, Infanterie",
    faction: "Anathema Psykana"
  }),
  makeCustodesCard({
    name: "Escouade de Répurgatrices",
    points: 55,
    count: 4,
    modelName: "Witchseeker",
    stats: { ...UNIT_STATS, move: "7", toughness: "3", save: "3+", wounds: "1", leadership: "6+", objective: "1" },
    weapons: [
      { name: "Lance-flammes", range: "12", attacks: "3", skill: "-", strength: "4", ap: "-1", damage: "1", keywords: "Anti-psyker 4+, Assaut, Déflagration 1, Torrent" },
      { name: "Crosse", range: "Mêlée", attacks: "2", skill: "3+", strength: "3", ap: "0", damage: "1" }
    ],
    equipment: "Lance-flammes (4), Crosse (4)",
    abilities: "Flammes Sanctifiées, Filles de l'Abîme, Eclaireurs 7ps",
    keywords: "Anathema Psykana, Imperium, Infanterie",
    faction: "Anathema Psykana"
  }),
  makeCustodesCard({
    name: "Escouade de Répurgatrices",
    points: 55,
    count: 4,
    modelName: "Witchseeker",
    stats: { ...UNIT_STATS, move: "7", toughness: "3", save: "3+", wounds: "1", leadership: "6+", objective: "1" },
    weapons: [
      { name: "Lance-flammes", range: "12", attacks: "3", skill: "-", strength: "4", ap: "-1", damage: "1", keywords: "Anti-psyker 4+, Assaut, Déflagration 1, Torrent" },
      { name: "Crosse", range: "Mêlée", attacks: "2", skill: "3+", strength: "3", ap: "0", damage: "1" }
    ],
    equipment: "Lance-flammes (4), Crosse (4)",
    abilities: "Flammes Sanctifiées, Filles de l'Abîme, Eclaireurs 7ps",
    keywords: "Anathema Psykana, Imperium, Infanterie",
    faction: "Anathema Psykana"
  }),
  makeCustodesCard({
    name: "Venatari avec lances verutum",
    points: 270,
    count: 3,
    modelName: "Venatari Custodian",
    stats: { ...UNIT_STATS, move: "12", toughness: "7", wounds: "5", objective: "2" },
    weapons: [
      { name: "Lance Verutum - Tir", range: "18", attacks: "1", skill: "2+", strength: "10", ap: "-2", damage: "3", keywords: "Assaut" },
      { name: "Lance Verutum - Mêlée", range: "Mêlée", attacks: "5", skill: "2+", strength: "7", ap: "-2", damage: "2", keywords: "Lance, Précision" }
    ],
    equipment: "Lance Verutum (3)",
    abilities: "Mines à Cascade de Neutronium, Prendre les Airs, Prompte Ruine, Egide de l'Empereur, Ka'tah Martial, Frappe en Profondeur",
    keywords: "Explosifs, Imperium, Infanterie, Réacteur Dorsal, Vol"
  }),
  makeCustodesCard({
    name: "Char antigrav Caladius Annihilator",
    points: 250,
    modelName: "Caladius Annihilator",
    stats: { ...UNIT_STATS, move: "10", toughness: "11", wounds: "14", objective: "4" },
    weapons: [
      { name: "Canon à Bolts Lastrum Jumelé", range: "36", attacks: "3", skill: "2+", strength: "6", ap: "-2", damage: "2", keywords: "Touches Soutenues 1, Jumelé" },
      { name: "Carronade Ardante Arachnus", range: "48", attacks: "4", skill: "2+", strength: "12", ap: "-3", damage: "D6+2", keywords: "Touches Fatales: Monstre/Véhicule" },
      { name: "Coque blindée", range: "Mêlée", attacks: "4", skill: "4+", strength: "6", ap: "0", damage: "1" }
    ],
    equipment: "Canon à Bolts Lastrum Jumelé, Carronade Ardante Arachnus, Coque blindée",
    abilities: "Arsenal de Pointe, Egide de l'Empereur, Destruction Néfaste D3, Endommagé 5, Frappe en Profondeur",
    keywords: "Antigrav d'Assaut, Caladius, Châssis, Imperium, Véhicule, Vol"
  }),
  makeCustodesCard({
    name: "Dreadnought Contemptor-Galatus",
    points: 250,
    modelName: "Contemptor-Galatus",
    stats: { ...UNIT_STATS, move: "9", toughness: "10", wounds: "12", objective: "3" },
    weapons: [
      { name: "Lame guerrière - Mêlée", range: "Mêlée", attacks: "8", skill: "2+", strength: "10", ap: "-2", damage: "3", keywords: "Abattage 1, Touches Soutenues 1: Non-Monstre/Véhicule" },
      { name: "Lame guerrière - Tir", range: "12", attacks: "4", skill: "-", strength: "6", ap: "-1", damage: "2", keywords: "Déflagration 2, Torrent, Jumelé" }
    ],
    equipment: "Lame guerrière",
    abilities: "Ancêtre Invulnérable, Egide de l'Empereur, Ka'tah Martial, Destruction Néfaste D3, Endommagé 4",
    keywords: "Dreadnought, Imperium, Marcheur, Véhicule",
    enhancement: "[Puissance des Moritoi] Memento Moritoi (Amélioration)"
  }),
  makeCustodesCard({
    name: "Dreadnought Contemptor-Galatus",
    points: 220,
    modelName: "Contemptor-Galatus",
    stats: { ...UNIT_STATS, move: "9", toughness: "10", wounds: "12", objective: "3" },
    weapons: [
      { name: "Lame guerrière - Mêlée", range: "Mêlée", attacks: "8", skill: "2+", strength: "10", ap: "-2", damage: "3", keywords: "Abattage 1, Touches Soutenues 1: Non-Monstre/Véhicule" },
      { name: "Lame guerrière - Tir", range: "12", attacks: "4", skill: "-", strength: "6", ap: "-1", damage: "2", keywords: "Déflagration 2, Torrent, Jumelé" }
    ],
    equipment: "Lame guerrière",
    abilities: "Ancêtre Invulnérable, Egide de l'Empereur, Ka'tah Martial, Destruction Néfaste D3, Endommagé 4",
    keywords: "Dreadnought, Imperium, Marcheur, Véhicule"
  }),
  makeCustodesCard({
    name: "Dreadnought Lourd Telemon",
    points: 310,
    modelName: "Telemon Heavy Dreadnought",
    stats: { ...UNIT_STATS, move: "8", toughness: "10", wounds: "12", leadership: "6+", objective: "4" },
    weapons: [
      { name: "Spiculus bolt launcher", range: "36", attacks: "D6+3", skill: "2+", strength: "5", ap: "0", damage: "1", keywords: "Déflagration" },
      { name: "Projecteur à Cascade de Neutronium Jumelé", range: "12", attacks: "3", skill: "-", strength: "7", ap: "-2", damage: "1", keywords: "Déflagration 1, Torrent, Jumelé" },
      { name: "Paire de Cestes", range: "Mêlée", attacks: "7", skill: "2+", strength: "14", ap: "-3", damage: "4", keywords: "Jumelé" }
    ],
    equipment: "Projecteur à Cascade de Neutronium Jumelé (2), Lanceur de Bolts Spiculus, Paire de Cestes",
    abilities: "Gardien Eternel, Ka'tah Martial, Destruction Néfaste D3",
    keywords: "Imperium, Marcheur, Véhicule",
    enhancement: "[Puissance des Moritoi] Augure en liaison montante (Amélioration)"
  })
];

test("Custodes ALN fixture preserves the attached leader and all nine battlefield units", () => {
  const html = "<html><head><title>Adeptus Custodes : Liste jouable ?</title></head><body>" +
    "<h1>Adeptus Custodes : Liste jouable ?</h1>" + cards.join("") +
    "<div>Points | : | 1860</div></body></html>";
  const parsed = extractAlnListJson(html);

  assert.equal(parsed.faction, "Adeptus Custodes");
  assert.equal(parsed.units.length, 10);
  assert.equal(parsed.units.filter(unit => !unit.isLeader).length, 9);
  assert.equal(parsed.points, 1860);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 23);
  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Custodiens Allarus",
    "Trajann Valoris",
    "Escouade de Prosecutors",
    "Escouade de Répurgatrices",
    "Escouade de Répurgatrices",
    "Venatari avec lances verutum",
    "Char antigrav Caladius Annihilator",
    "Dreadnought Contemptor-Galatus",
    "Dreadnought Contemptor-Galatus",
    "Dreadnought Lourd Telemon"
  ]);

  assert.equal(parsed.units[1].isLeader, true);
  assert.equal(parsed.units[1].roleLabel, "Meneur");
  assert.deepEqual(parsed.units[0].modelBreakdown.map(model => [model.name, model.count]), [
    ["Custodien Allarus", 3]
  ]);
  assert.deepEqual(parsed.units[0].weapons.map(weapon => weapon.weaponType), [
    "ranged", "ranged", "melee"
  ]);
  assert.deepEqual(parsed.units[4].equipmentItems, [
    { name: "Lance-flammes", count: 4 },
    { name: "Crosse", count: 4 }
  ]);
  assert.deepEqual(parsed.units[7].enhancements, [
    "[Puissance des Moritoi] Memento Moritoi (Amélioration)"
  ]);
  assert.deepEqual(parsed.units[8].enhancements, [
    "[Puissance des Moritoi] Augure en liaison montante (Amélioration)"
  ]);
  assert.ok(parsed.units.every(unit => unit.modelCompositionKnown));
  assert.ok(parsed.units.every(unit => unit.warnings.length === 0));
});
