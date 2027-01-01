const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-adi-2116839-11-12-2026-v11.html";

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

test("Adi twentieth Orks source preserves sixteen separate cards, repeated squads, named Boss Nob loadouts and footer totals", () => {
  const parsed = loadList();

  assert.equal(parsed.title, "Orks : 11/12/2026 [2000 points]");
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 16,
    "The 16 displayed ALN card rows remain separate, even when unit names repeat.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 76);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Ghazghkull Thraka",
    "Boss de Guerre",
    "Gretchins",
    "Gretchins",
    "Gretchins",
    "Méganobz",
    "Nazdreg",
    "Kass'Tanks",
    "Mek",
    "Kass'Tanks",
    "Mek",
    "Frimeurs",
    "Gros Mek",
    "Nobz",
    "Nobz",
    "Kopters d'la Mort"
  ]);

  const ghaz = parsed.units[0];
  assert.equal(ghaz.isWarlord, true);
  assert.equal(ghaz.warlordLabel, "Seigneur de Guerre");

  const leaders = parsed.units.filter(unit => unit.isLeader);
  assert.deepEqual(leaders.map(unit => unit.name), ["Nazdreg", "Gros Mek"]);
  assert.ok(leaders.every(unit => unit.roleLabel === "Meneur"));

  const supports = parsed.units.filter(unit => unit.isSupport);
  assert.deepEqual(supports.map(unit => unit.name), ["Mek", "Mek"]);
  assert.ok(supports.every(unit => unit.roleLabel === "Appui"));

  const gretchins = parsed.units.filter(unit => unit.name === "Gretchins");
  assert.equal(gretchins.length, 3);
  assert.ok(gretchins.every(unit => unit.models === 10));

  const tanks = parsed.units.filter(unit => unit.name === "Kass'Tanks");
  assert.equal(tanks.length, 2);
  assert.ok(tanks.every(unit => unit.models === 6));
  assert.ok(tanks.every(unit =>
    unit.modelBreakdown.some(model => model.name.trim() === "Kass'Tanks" && model.count === 5) &&
    unit.modelBreakdown.some(model => model.name.trim() === "Boss Nob" && model.count === 1)
  ));
  assert.ok(tanks.every(unit => hasNamedEquipment(unit, "Boss Nob", [
    { name: "Pistolet à rokettes", count: 2 },
    { name: "Kikoup'", count: 1 }
  ])), "Both six-model Tankbusta cards preserve their own two-pistol Boss Nob loadout.");

  const meganobz = parsed.units.find(unit => unit.name === "Méganobz");
  assert.ok(meganobz);
  assert.equal(meganobz.models, 5);
  assert.deepEqual(
    meganobz.equipmentItems.map(item => ({ name: item.name, count: item.count })),
    [
      { name: "Arme kombinée", count: 5 },
      { name: "Pince énergetik'", count: 1 },
      { name: "Diskeuz'", count: 4 }
    ]
  );

  const frimeurs = parsed.units.find(unit => unit.name === "Frimeurs");
  assert.ok(frimeurs);
  assert.equal(frimeurs.models, 10);
  assert.ok(frimeurs.equipmentItems.some(item => item.name === "Fling' de luxe" && item.count === 10));

  const nobz = parsed.units.filter(unit => unit.name === "Nobz");
  assert.equal(nobz.length, 2);
  assert.ok(nobz.every(unit => unit.models === 5));
  assert.ok(nobz.every(unit => unit.equipmentItems.some(item =>
    item.name === "Kombi-rokette" && item.count === 5
  )));
  assert.ok(nobz.every(unit => unit.equipmentItems.some(item =>
    item.name === "Krazeuze Kustom" && item.count === 5
  )));

  const kopters = parsed.units.find(unit => unit.name === "Kopters d'la Mort");
  assert.ok(kopters);
  assert.equal(kopters.models, 3);
  assert.deepEqual(
    kopters.equipmentItems.map(item => ({ name: item.name, count: item.count })),
    [
      { name: "Kalibr'", count: 3 },
      { name: "Lance-rokettes", count: 3 },
      { name: "Kikoup'", count: 3 },
      { name: "Lames kitourn'", count: 3 }
    ]
  );
});
