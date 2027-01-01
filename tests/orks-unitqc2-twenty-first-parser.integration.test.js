const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-unitqc2-2092984-2000-orks.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function hasNamedEquipment(unit, modelName, expectedItems) {
  return (unit.modelEquipment || []).some(line =>
    line.modelName.trim() === modelName &&
    expectedItems.every(expected => line.items.some(item =>
      item.name === expected.name && item.count === expected.count
    ))
  );
}

test("Unitqc2 twenty-first Orks source preserves physical cards, repeated selections, model compositions and source heading", () => {
  const parsed = loadList();

  assert.equal(parsed.title, "Orks : 2000 - Orks [2000 points]");
  assert.equal(parsed.points, 2160, "The parser reads the actual ALN footer; the 2,000-point heading is retained in parsed.title.");
  assert.equal(parsed.units.length, 16,
    "The [2X] Gretchins card must expand into two separate resolver selections.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 75);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Boss de Guerre",
    "Mekadakka de gros mek",
    "Mekadakka de gros mek",
    "Kamion",
    "Chokboyz",
    "Frimeurs",
    "Mek",
    "Gretchins",
    "Gretchins",
    "Kass'Tanks",
    "Gros Mek avec Kanon Shokk",
    "Kommandos",
    "Méganobz",
    "Nazdreg",
    "Boit'kitu",
    "Boit'kitu"
  ]);

  assert.equal(parsed.units[0].isWarlord, true);
  assert.deepEqual(
    parsed.units.filter(unit => unit.isLeader).map(unit => unit.name),
    ["Gros Mek avec Kanon Shokk", "Nazdreg"]
  );
  assert.deepEqual(
    parsed.units.filter(unit => unit.isSupport).map(unit => unit.name),
    ["Mek"]
  );

  const mekadakkas = parsed.units.filter(unit => unit.name === "Mekadakka de gros mek");
  assert.equal(mekadakkas.length, 2);
  assert.deepEqual(mekadakkas.map(unit => unit.models), [2, 1]);

  const gretchins = parsed.units.filter(unit => unit.name === "Gretchins");
  assert.equal(gretchins.length, 2);
  assert.ok(gretchins.every(unit => unit.models === 10));

  const chokboyz = parsed.units.find(unit => unit.name === "Chokboyz");
  assert.equal(chokboyz.models, 5);
  assert.ok(chokboyz.modelBreakdown.some(model =>
    model.name.trim() === "Chokboyz" && model.count === 4
  ));
  assert.ok(chokboyz.modelBreakdown.some(model =>
    model.name.trim() === "Boss Nob" && model.count === 1
  ));
  assert.ok(hasNamedEquipment(chokboyz, "Boss Nob", [
    { name: "Kalibr'", count: 1 },
    { name: "Kikoup' kustom", count: 1 }
  ]));

  const kommandos = parsed.units.find(unit => unit.name === "Kommandos");
  assert.equal(kommandos.models, 10);
  assert.ok(kommandos.modelBreakdown.some(model =>
    model.name.trim() === "Boss Nob" && model.count === 1
  ));
  assert.ok(hasNamedEquipment(kommandos, "Boss Nob", [
    { name: "Kalibr'", count: 1 },
    { name: "Gros kikoup'", count: 1 }
  ]));

  const tankbustas = parsed.units.find(unit => unit.name === "Kass'Tanks");
  assert.equal(tankbustas.models, 6);
  assert.ok(hasNamedEquipment(tankbustas, "Boss Nob", [
    { name: "Pistolet à rokettes", count: 2 },
    { name: "Marteau kikraz", count: 1 }
  ]));

  const killaKans = parsed.units.filter(unit => unit.name === "Boit'kitu");
  assert.deepEqual(killaKans.map(unit => unit.models), [4, 6]);
});
