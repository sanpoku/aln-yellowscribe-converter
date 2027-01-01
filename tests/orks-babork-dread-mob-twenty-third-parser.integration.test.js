const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-babork-2023462-dread-mob-v11.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

test("Babork Dread Mob twenty-third Orks source preserves heading/footer difference, model counts and Krabouilleur profiles", () => {
  const parsed = loadList();

  assert.equal(parsed.title, "Orks : Dread Mob V11 [2000 points]");
  assert.equal(parsed.points, 1915,
    "The parser reads the section/footer total, not the 2,000-point heading.");
  assert.equal(parsed.units.length, 12);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 84);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Ghazghkull Thraka",
    "Zodgrod Wortsnagga",
    "Bigboss",
    "Bizarboy",
    "Médiko",
    "Mek",
    "Boyz",
    "Boyz",
    "Boyz",
    "Gretchins",
    "Gretchins",
    "Krabouilleur"
  ]);
  assert.deepEqual(parsed.units.map(unit => unit.models), [
    2, 1, 1, 1, 1, 1, 10, 16, 20, 20, 10, 1
  ]);

  const ghaz = parsed.units[0];
  assert.ok(ghaz.modelBreakdown.some(model =>
    model.name.trim() === "Ghazghkull Thraka" && model.count === 1
  ));
  assert.ok(ghaz.modelBreakdown.some(model =>
    model.name.trim() === "Makari" && model.count === 1
  ));

  const boyz = parsed.units.filter(unit => unit.name === "Boyz");
  assert.deepEqual(boyz.map(unit => unit.models), [10, 16, 20]);
  assert.ok(boyz.every((unit, index) =>
    unit.modelBreakdown.some(model =>
      model.name.trim() === "Boyz" && model.count === [9, 15, 19][index]
    ) &&
    unit.modelBreakdown.some(model =>
      model.name.trim() === "Boss Nob" && model.count === 1
    )
  ));

  const gretchins = parsed.units.filter(unit => unit.name === "Gretchins");
  assert.deepEqual(gretchins.map(unit => unit.models), [20, 10]);

  const krabouilleur = parsed.units.find(unit => unit.name === "Krabouilleur");
  assert.equal(krabouilleur.models, 1);
  assert.equal(krabouilleur.stats.W, "30");
  assert.deepEqual(krabouilleur.weapons.map(weapon => weapon.name), [
    "Gros fling'",
    "Gros fling' jumelé",
    "Kanon d'la mort",
    "Karbonizeur",
    "Super gatling",
    "Super rokette",
    "Méga-kikoup' - Frappe",
    "Méga-kikoup' - Balayage"
  ]);
  assert.equal(krabouilleur.weapons.find(weapon =>
    weapon.name === "Kanon d'la mort"
  ).S, "14");
  assert.equal(krabouilleur.weapons.find(weapon =>
    weapon.name === "Méga-kikoup' - Frappe"
  ).D, "10");

  assert.ok(parsed.warnings.some(warning =>
    warning.includes("2000") && warning.includes("1915")
  ));
});
