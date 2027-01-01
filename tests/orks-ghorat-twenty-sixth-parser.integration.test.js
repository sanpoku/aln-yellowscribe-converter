const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-ghorat-2093604-equipe-2026.html";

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

test("Ghorat twenty-sixth Orks source preserves physical cards, [2X] expansion, named Boss Nob profiles and mixed vehicle loadouts", () => {
  const parsed = loadList();

  assert.equal(parsed.title, "Orks : Equipe 2026 [2000 points]");
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 16,
    "The 14 physical rows include two [2X] cards, which expand to 16 selections.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 76);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Ghazghkull Thraka",
    "Boss Snikrot",
    "Nazdreg",
    "Boss de Guerre en Méga-armure",
    "Boss Dresseur sur Squigosaure",
    "Trike Morkitu",
    "Boyz Alpagueurs",
    "Boyz Alpagueurs",
    "Chokboyz",
    "Gretchins",
    "Gretchins",
    "Kommandos",
    "Méganobz",
    "Méganobz",
    "Motards de guerre",
    "Kariol' Kichass'"
  ]);
  assert.deepEqual(parsed.units.map(unit => unit.models), [
    1, 1, 1, 1, 1, 1, 10, 10, 5, 10, 10, 10, 6, 5, 3, 1
  ]);
  assert.equal(parsed.units[0].isWarlord, true);

  const alpagueurs = parsed.units.filter(unit => unit.name === "Boyz Alpagueurs");
  assert.equal(alpagueurs.length, 2);
  assert.deepEqual(alpagueurs.map(unit => unit.models), [10, 10]);
  assert.ok(alpagueurs.every(unit =>
    unit.modelBreakdown.some(model => model.name.trim() === "Boyz Alpagueurs" && model.count === 9) &&
    unit.modelBreakdown.some(model => model.name.trim() === "Nob Alpagueur" && model.count === 1)
  ));
  assert.ok(alpagueurs.every(unit => hasNamedEquipment(unit, "Nob Alpagueur", [
    { name: "Kalibr'", count: 1 },
    { name: "Sékateur énergétik'", count: 1 }
  ])));

  const gretchins = parsed.units.filter(unit => unit.name === "Gretchins");
  assert.equal(gretchins.length, 2);
  assert.deepEqual(gretchins.map(unit => unit.models), [10, 10]);

  const chokboyz = parsed.units.find(unit => unit.name === "Chokboyz");
  assert.ok(chokboyz.modelBreakdown.some(model => model.name.trim() === "Chokboyz" && model.count === 4));
  assert.ok(chokboyz.modelBreakdown.some(model => model.name.trim() === "Boss Nob" && model.count === 1));
  assert.ok(hasNamedEquipment(chokboyz, "Boss Nob", [
    { name: "Kalibr'", count: 1 },
    { name: "Kikoup' kustom", count: 1 }
  ]));

  const kommandos = parsed.units.find(unit => unit.name === "Kommandos");
  assert.ok(kommandos.modelBreakdown.some(model => model.name.trim() === "Kommandos" && model.count === 9));
  assert.ok(kommandos.modelBreakdown.some(model => model.name.trim() === "Boss Nob" && model.count === 1));
  assert.ok(hasNamedEquipment(kommandos, "Boss Nob", [
    { name: "Kalibr'", count: 1 },
    { name: "Pince énergetik'", count: 1 }
  ]));

  const bikers = parsed.units.find(unit => unit.name === "Motards de guerre");
  assert.ok(bikers.modelBreakdown.some(model => model.name.trim() === "Motards de guerre" && model.count === 2));
  assert.ok(bikers.modelBreakdown.some(model => model.name.trim() === "Boss Nob" && model.count === 1));
  assert.ok(hasNamedEquipment(bikers, "Boss Nob", [
    { name: "Double Kombi-rokette", count: 1 },
    { name: "Kikoup' kustom", count: 1 }
  ]));

  const meganobz = parsed.units.filter(unit => unit.name === "Méganobz");
  assert.deepEqual(meganobz.map(unit => unit.models), [6, 5]);

  const kariol = parsed.units.find(unit => unit.name === "Kariol' Kichass'");
  assert.equal(kariol.stats.W, "16");
  assert.deepEqual(kariol.weapons.map(weapon => weapon.name), [
    "Kanon kipik'",
    "Lobeur Lourd",
    "Boyz bouchers",
    "Cornes et sabots sauvages",
    "Lames de scie"
  ]);
});
