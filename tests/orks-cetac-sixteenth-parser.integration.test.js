const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-cetac-2112171-orks-2000-v11.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function hasNamedEquipment(unit, modelName, names) {
  return (unit.modelEquipment || []).some(line =>
    line.modelName === modelName &&
    names.every(name => line.items.some(item => item.name === name))
  );
}

test("Cetac sixteenth Orks source preserves the actual footer, all expanded selections and model total", () => {
  const parsed = loadList();

  assert.equal(parsed.title, "Orks : ORKS 2000 [2000 points]");
  assert.equal(parsed.points, 1925,
    "The 2,000-point page heading must not replace the 1,925-point ALN footer.");
  assert.equal(parsed.units.length, 15,
    "The 13 displayed rows must expand the two [2X] markers into 15 selections.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 77);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Boss de Guerre", "Gros Mek", "Trike Morkitu",
    "Boyz", "Boyz",
    "Kamion", "Kamion",
    "Frimeurs", "Kass'Tanks", "Nobz",
    "Kopters d'la Mort", "Motards de guerre",
    "Boit'kitu", "Boit'kitu",
    "Dred eud' la Mort"
  ]);

  const kamions = parsed.units.filter(unit => unit.name === "Kamion");
  assert.equal(kamions.length, 2);
  assert.ok(kamions.every(unit => unit.models === 1),
    "The [2X] Kamion marker must yield two independent one-model selections.");

  const kans = parsed.units.filter(unit => unit.name === "Boit'kitu");
  assert.equal(kans.length, 2);
  assert.ok(kans.every(unit => unit.models === 3),
    "The [2X] Boit'kitu marker must yield two independent three-model selections.");

  const largeBoyz = parsed.units.find(unit => unit.name === "Boyz" && unit.models === 20);
  assert.ok(largeBoyz);
  assert.deepEqual(
    largeBoyz.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [{ name: "Boyz", count: 18 }, { name: "Boss Nob", count: 2 }]
  );
  assert.ok(hasNamedEquipment(largeBoyz, "Boss Nob", ["Kombi-rokette", "Pince énergetik'"]));

  const smallBoyz = parsed.units.find(unit => unit.name === "Boyz" && unit.models === 10);
  assert.ok(smallBoyz);
  assert.deepEqual(
    smallBoyz.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [{ name: "Boyz", count: 9 }, { name: "Boss Nob", count: 1 }]
  );
  assert.ok(hasNamedEquipment(smallBoyz, "Boss Nob", ["Kombi-karbo", "Kikoup' kustom"]));

  const tankbustas = parsed.units.find(unit => unit.name === "Kass'Tanks");
  assert.ok(tankbustas);
  assert.equal(tankbustas.models, 6);
  assert.deepEqual(
    tankbustas.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [{ name: "Kass'Tanks", count: 5 }, { name: "Boss Nob", count: 1 }]
  );
  assert.ok(hasNamedEquipment(tankbustas, "Boss Nob", ["Pistolet à rokettes", "Kikoup'"]));

  const bikers = parsed.units.find(unit => unit.name === "Motards de guerre");
  assert.ok(bikers);
  assert.equal(bikers.models, 6);
  assert.ok(hasNamedEquipment(bikers, "Boss Nob", ["Double Kombi-rokette", "Kikoup' kustom"]));
});
