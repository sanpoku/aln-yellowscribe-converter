const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-angmar-2109438-21-novembre-2026-v11.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function hasNamedEquipment(unit, modelName, names) {
  return (unit.modelEquipment || []).some(line =>
    line.modelName.trim() === modelName &&
    names.every(name => line.items.some(item => item.name === name))
  );
}

test("Angmar seventeenth Orks source preserves the measured footer, repeated cards and all named Boss Nob loadouts", () => {
  const parsed = loadList();

  assert.equal(parsed.title, "Orks : 21 novembre 2026 [2000 points]");
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 14,
    "The 14 displayed ALN card rows must remain 14 separate resolver selections.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 26);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Ghazghkull Thraka",
    "Boss Dresseur",
    "Boss Dresseur",
    "[Legends] Boss de Guerre sur Békane",
    "[Legends] Boss de Guerre sur Békane",
    "Motards de guerre",
    "Motards de guerre",
    "Motards de guerre",
    "Motards de guerre",
    "Motards de guerre",
    "Motards de guerre",
    "Krabouilleur",
    "Blitza-Bomba",
    "Blitza-Bomba"
  ]);

  const beasts = parsed.units.filter(unit => unit.name === "Boss Dresseur");
  assert.equal(beasts.length, 2);
  assert.ok(beasts.every(unit => unit.models === 1),
    "The two Boss Dresseur cards remain independent single-model selections.");

  const legendsBikes = parsed.units.filter(unit => unit.name === "[Legends] Boss de Guerre sur Békane");
  assert.equal(legendsBikes.length, 2);
  assert.ok(legendsBikes.every(unit => unit.models === 1),
    "The two explicitly tagged Legends cards must not be collapsed into a standard Warboss route.");

  const motards = parsed.units.filter(unit => unit.name === "Motards de guerre");
  assert.equal(motards.length, 6);
  assert.ok(motards.every(unit => unit.models === 3));
  assert.ok(motards.every(unit =>
    unit.modelBreakdown.some(model => model.name.trim() === "Motards de guerre" && model.count === 2) &&
    unit.modelBreakdown.some(model => model.name.trim() === "Boss Nob" && model.count === 1)
  ), "Each three-model biker card keeps its two ordinary Warbikers and one Boss Nob.");
  assert.ok(motards.every(unit =>
    hasNamedEquipment(unit, "Boss Nob", ["Double Kombi-rokette", "Kikoup' kustom"])
  ), "The six named Boss Nob loadouts must stay attached to their own cards.");

  const krabouilleur = parsed.units.find(unit => unit.name === "Krabouilleur");
  assert.ok(krabouilleur);
  assert.equal(krabouilleur.models, 1);

  const blitzas = parsed.units.filter(unit => unit.name === "Blitza-Bomba");
  assert.equal(blitzas.length, 2);
  assert.ok(blitzas.every(unit => unit.models === 1));
  assert.ok(blitzas.every(unit =>
    (unit.equipmentItems || []).some(item => item.name === "Double Super fling'" && item.count === 1)
  ));
});
