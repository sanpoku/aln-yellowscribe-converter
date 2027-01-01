const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-shagrath-2026204-v11.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function countNamed(units, name) {
  return units.filter(unit => unit.name === name).length;
}

function hasNamedEquipment(unit, modelName, expectedItems) {
  return (unit.modelEquipment || []).some(line =>
    line.modelName.trim() === modelName &&
    expectedItems.every(expected => line.items.some(item =>
      item.name === expected.name && item.count === expected.count
    ))
  );
}

test("Shagrath twenty-second Orks source preserves 17 physical cards, duplicate selections and mixed model profiles", () => {
  const parsed = loadList();

  assert.equal(parsed.title, "Orks : V11 [2000 points]");
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 17);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 71);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Ghazghkull Thraka",
    "Wazdakka Gutsmek",
    "Boss Dresseur",
    "Boss Dresseur",
    "Boss Dresseur",
    "Boss Dresseur sur Squigosaure",
    "Boyz",
    "Boyz Alpagueurs",
    "Boyz Alpagueurs",
    "Boyz Alpagueurs",
    "Gretchins",
    "Nobz",
    "Boyz sur Squigliers",
    "Kariol' Kitu",
    "Kariol' Kitu",
    "Kariol' Kitu",
    "Chariot d'guerre"
  ]);

  assert.equal(parsed.units[0].models, 2,
    "Ghazghkull Thraka (2) must preserve both Ghazghkull and Makari.");
  assert.equal(parsed.units[0].isWarlord, true);
  assert.equal(countNamed(parsed.units, "Boss Dresseur"), 3);
  assert.equal(countNamed(parsed.units, "Boyz Alpagueurs"), 3);
  assert.equal(countNamed(parsed.units, "Kariol' Kitu"), 3);
  assert.deepEqual(
    parsed.units.filter(unit => unit.name === "Boyz Alpagueurs").map(unit => unit.models),
    [10, 10, 10]
  );
  assert.equal(parsed.units.find(unit => unit.name === "Gretchins").models, 11);
  assert.equal(parsed.units.find(unit => unit.name === "Nobz").models, 5);
  assert.equal(parsed.units.find(unit => unit.name === "Boyz sur Squigliers").models, 4);

  const ghaz = parsed.units[0];
  assert.ok(ghaz.modelBreakdown.some(model =>
    model.name.trim() === "Ghazghkull Thraka" && model.count === 1
  ));
  assert.ok(ghaz.modelBreakdown.some(model =>
    model.name.trim() === "Makari" && model.count === 1
  ));

  const boyz = parsed.units.find(unit => unit.name === "Boyz");
  assert.ok(boyz.modelBreakdown.some(model =>
    model.name.trim() === "Boyz" && model.count === 9
  ));
  assert.ok(boyz.modelBreakdown.some(model =>
    model.name.trim() === "Boss Nob" && model.count === 1
  ));
  assert.ok(hasNamedEquipment(boyz, "Boss Nob", [
    { name: "Fling' kustom", count: 1 },
    { name: "Kalibr'", count: 1 },
    { name: "Gros kikoup'", count: 1 },
    { name: "Pince énergetik'", count: 1 }
  ]));

  const alpagueurs = parsed.units.filter(unit => unit.name === "Boyz Alpagueurs");
  assert.ok(alpagueurs.every(unit =>
    unit.modelBreakdown.some(model => model.name.trim() === "Boyz Alpagueurs" && model.count === 9) &&
    unit.modelBreakdown.some(model => model.name.trim() === "Nob Alpagueur" && model.count === 1)
  ));
  assert.ok(alpagueurs.every(unit => hasNamedEquipment(unit, "Nob Alpagueur", [
    { name: "Kalibr'", count: 1 },
    { name: "Sékateur énergétik'", count: 1 }
  ])));
});
