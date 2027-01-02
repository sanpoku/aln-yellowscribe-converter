const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const cheerio = require("cheerio");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-ayric-2121256-partie-du-19-12-2026.html";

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

test("Ayric Orks Partie du 19/12/2026 thirtieth source preserves assigned transports, leader cards and named Boss Nob equipment", () => {
  const html = loadSource();
  const $ = cheerio.load(html);
  const parsed = extractAlnListJson(html);
  const cardRows = $(".sort-unite");

  assert.equal(parsed.title, "Orks : Partie du 19/12/2026 [1500 points]");
  assert.equal(parsed.points, 1500);
  assert.equal(cardRows.length, 14,
    "The source contains fourteen physical army-card rows, including two distinct assigned Kamion cards and four attached leader rows.");
  assert.equal(parsed.units.length, 14);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 49);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  const nameCounts = parsed.units.reduce((counts, unit) => {
    counts[unit.name] = (counts[unit.name] || 0) + 1;
    return counts;
  }, {});
  assert.equal(nameCounts.Kamion, 2,
    "Both assigned transports must remain independent card selections.");
  assert.equal(nameCounts.Nobz, 2,
    "The five- and ten-model Nobz cards must remain distinct.");
  assert.equal(nameCounts.Médiko, 1);
  assert.equal(nameCounts.Mek, 1);
  assert.equal(nameCounts["Boss de Guerre"], 1);
  assert.equal(nameCounts["Boss de Guerre en Méga-armure"], 1);

  const boyz = parsed.units.find(unit => unit.name === "Boyz");
  assert.ok(boyz);
  assert.equal(boyz.models, 10);
  assert.ok(boyz.modelBreakdown.some(model =>
    model.name.trim() === "Boss Nob" && model.count === 1
  ));
  assert.ok(hasNamedEquipment(boyz, "Boss Nob", [
    { name: "Kombi-rokette", count: 1 },
    { name: "Gros kikoup'", count: 1 }
  ]), "The Boyz Boss Nob's separate Kombi-rokette / Gros kikoup' loadout must remain model-scoped.");

  const tankbustas = parsed.units.find(unit => unit.name === "Kass'Tanks");
  const tankbustaKillerz = parsed.units.find(unit => unit.name === "Kasseurs");
  assert.ok(tankbustas);
  assert.ok(tankbustaKillerz);
  assert.deepEqual(
    tankbustaKillerz.weapons.filter(weapon => /Marteau kikraz/i.test(weapon.name)).map(weapon => ({
      name: weapon.name,
      range: weapon.Range,
      attacks: weapon.A,
      skill: weapon.BSWS,
      strength: weapon.S,
      ap: weapon.AP,
      damage: weapon.D
    })),
    [
      {name:"Marteau kikraz - Standard",range:"Mêlée",attacks:"3",skill:"3+",strength:"7",ap:"-2",damage:"2"},
      {name:"Marteau kikraz - Chasseur",range:"Mêlée",attacks:"3",skill:"3+",strength:"12",ap:"-2",damage:"3"}
    ],
    "The source's standard and hunter hammer profiles must remain separate for catalogue parity checks."
  );
  assert.ok(hasNamedEquipment(tankbustas, "Boss Nob", [
    { name: "Pistolet à rokettes", count: 2 },
    { name: "Kikoup'", count: 1 }
  ]));
  assert.ok(hasNamedEquipment(tankbustaKillerz, "Boss Nob", [
    { name: "Pistolet à rokettes", count: 1 },
    { name: "Kikoup'", count: 1 },
    { name: "Marteau kikraz", count: 1 }
  ]), "Kasseurs Boss Nob equipment must remain attached to its named model.");

  assert.equal($(".sort-body#section_4 .sort-unite").length, 2,
    "The two assigned transports must remain represented separately in the source transport section.");
  assert.ok(cardRows.toArray().some(row => /Meneur\s*:\s*Boss de Guerre en Méga-armure/.test($(row).text())));
  assert.ok(cardRows.toArray().some(row => /Meneur\s*:\s*Boss de Guerre/.test($(row).text())));
});
