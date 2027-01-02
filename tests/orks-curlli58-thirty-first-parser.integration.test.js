const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const cheerio = require("cheerio");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-curlli58-2123939-second-semestre-2026.html";

function loadSource() {
  return fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8");
}

function hasNamedEquipment(unit, modelName, expectedItems) {
  return (unit.modelEquipment || []).some(line =>
    line.modelName.trim() === modelName &&
    expectedItems.every(expected => line.items.some(item =>
      item.name === expected.name && item.count === expected.count
    ))
  );
}

test("Curlli58 second-semester Orks thirty-first source preserves [2X] Mekadakka expansion and exact ALN totals", () => {
  const html = loadSource();
  const $ = cheerio.load(html);
  const parsed = extractAlnListJson(html);

  assert.ok(parsed.title.includes("2nd semestre 2026"));
  assert.equal(parsed.points, 1585,
    "The parser must preserve the ALN footer points even though the page heading has no points bracket.");
  assert.equal($(".sort-unite").length, 15,
    "The source contains fifteen physical army-card rows.");
  assert.equal(parsed.units.length, 16,
    "The Mekadakka de gros mek [2X] card expands into two separate selections.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 47);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Boss de Guerre",
    "Groboss",
    "Gros Mek en Méga-armure",
    "Médiko",
    "Mekadakka de gros mek",
    "Mekadakka de gros mek",
    "Nob Portétendar",
    "Boyz",
    "Boyz Alpagueurs",
    "Kamion",
    "Chokboyz",
    "Kasseurs",
    "Méganobz",
    "Boyz sur Squigliers",
    "Kariol' Kitu",
    "Kanonnière"
  ]);
  assert.deepEqual(parsed.units.map(unit => unit.models), [
    1, 1, 1, 1, 1, 1, 1, 10, 10, 1, 5, 6, 2, 4, 1, 1
  ]);

  const mekadakkas = parsed.units.filter(unit => unit.name === "Mekadakka de gros mek");
  assert.equal(mekadakkas.length, 2);
  assert.deepEqual(mekadakkas.map(unit => unit.models), [1, 1]);

  const squighog = parsed.units.find(unit => unit.name === "Boyz sur Squigliers");
  assert.deepEqual(
    squighog.modelBreakdown.map(model => ({name:model.name.trim(),count:model.count})),
    [
      {name:"Boyz sur Squigliers",count:3},
      {name:"Nob sur Squig Krazeur",count:1}
    ]
  );
  assert.ok(squighog.equipmentItems.some(item => item.name === "Kipik'" && item.count === 3));
  assert.ok(squighog.equipmentItems.some(item => item.name === "Schlass de grot de selle" && item.count === 3));
  assert.ok(squighog.equipmentItems.some(item => item.name === "Gueule de Squig" && item.count === 3));
  assert.ok(hasNamedEquipment(squighog,"Nob sur Squig Krazeur",[
    {name:"Kalibr'",count:1},
    {name:"Gros kikoup'",count:1},
    {name:"Gueule de Squig",count:1}
  ]));

  assert.deepEqual(
    squighog.weapons.filter(weapon => /Kipik'/i.test(weapon.name)).map(weapon => ({
      name:weapon.name,Range:weapon.Range,A:weapon.A,BSWS:weapon.BSWS,
      S:weapon.S,AP:weapon.AP,D:weapon.D,Keywords:weapon.Keywords
    })),
    [
      {name:"Kipik' - Tir",Range:"9",A:"1",BSWS:"5+",S:"5",AP:"-1",D:"2",Keywords:"Assaut, Anti-Monstre/Véhicule 4+"},
      {name:"Kipik' - Mêlée",Range:"Mêlée",A:"3",BSWS:"3+",S:"5",AP:"-1",D:"2",Keywords:"Anti-Monstre/Véhicule 4+"}
    ]
  );
  assert.deepEqual(
    squighog.weapons.filter(weapon => weapon.name === "Schlass de grot de selle").map(weapon => ({
      Range:weapon.Range,A:weapon.A,BSWS:weapon.BSWS,S:weapon.S,AP:weapon.AP,D:weapon.D,Keywords:weapon.Keywords
    })),
    [{Range:"9",A:"1",BSWS:"4+",S:"3",AP:"0",D:"1",Keywords:"Assaut"}]
  );
  assert.deepEqual(
    squighog.weapons.filter(weapon => weapon.name === "Gueule de Squig").map(weapon => ({
      Range:weapon.Range,A:weapon.A,BSWS:weapon.BSWS,S:weapon.S,AP:weapon.AP,D:weapon.D,Keywords:weapon.Keywords
    })),
    [{Range:"Mêlée",A:"3",BSWS:"4+",S:"6",AP:"-1",D:"2",Keywords:"Attaques Bonus"}]
  );

  assert.match($("table.total").text().replace(/\s+/g, " "), /1585/);
  assert.match($("table.total").text().replace(/\s+/g, " "), /47/);
  assert.match($("table.total").text().replace(/\s+/g, " "), /16/);
});
