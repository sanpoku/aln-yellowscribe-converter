const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-babork-2022677-alpageur-v11.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function countNamed(units, name) {
  return units.filter(unit => unit.name === name).length;
}

test("Babork Alpageur twenty-fourth Orks source preserves 18 cards, repeated squads, named models and vehicle profiles", () => {
  const parsed = loadList();

  assert.equal(parsed.title, "Orks : Alpageur V11 [2000 points]");
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 72);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Mozrog Skragbad",
    "Wazdakka Gutsmek",
    "Boss Dresseur",
    "Boss Dresseur",
    "Gros Mek avec Kanon Shokk",
    "Mek",
    "Zarboy",
    "Boyz Alpagueurs",
    "Boyz Alpagueurs",
    "Boyz Alpagueurs",
    "Gretchins",
    "Kass'Tanks",
    "Kass'Tanks",
    "Boyz sur Squigliers",
    "Boyz sur Squigliers",
    "Kariol' Kitu",
    "Kopters d'la Mort",
    "Chariot d'guerre"
  ]);
  assert.deepEqual(parsed.units.map(unit => unit.models), [
    1, 1, 1, 1, 1, 1, 1, 10, 10, 10, 10, 6, 6, 4, 4, 1, 3, 1
  ]);

  const mozrog = parsed.units[0];
  assert.equal(mozrog.stats.T, "8");
  assert.equal(mozrog.stats.W, "8");
  assert.deepEqual(mozrog.weapons.map(weapon => weapon.name), [
    "Fuzi kikogn'",
    "Etripeur",
    "Mâchoires de Gros Krok'"
  ]);

  const bosses = parsed.units.filter(unit => unit.name === "Boss Dresseur");
  assert.equal(bosses.length, 2);
  assert.deepEqual(
    bosses.map(unit => unit.enhancements),
    [["[La Chasse au Gros] Trop Balèz'"], ["[La Chasse au Gros] Défoncez les Plank' !"]]
  );

  const alpagueurs = parsed.units.filter(unit => unit.name === "Boyz Alpagueurs");
  assert.equal(alpagueurs.length, 3);
  assert.ok(alpagueurs.every(unit => unit.models === 10));
  assert.ok(alpagueurs.every(unit =>
    unit.modelBreakdown.some(model =>
      model.name.trim() === "Boyz Alpagueurs" && model.count === 9
    ) &&
    unit.modelBreakdown.some(model =>
      model.name.trim() === "Nob Alpagueur" && model.count === 1
    )
  ));

  const kassTanks = parsed.units.filter(unit => unit.name === "Kass'Tanks");
  assert.deepEqual(kassTanks.map(unit => unit.models), [6, 6]);
  const squighog = parsed.units.filter(unit => unit.name === "Boyz sur Squigliers");
  assert.deepEqual(squighog.map(unit => unit.models), [4, 4]);

  const kariol = parsed.units.find(unit => unit.name === "Kariol' Kitu");
  assert.equal(kariol.stats.W, "16");
  assert.ok(kariol.weapons.some(weapon => weapon.name === "Kanon kipik'"));
  assert.ok(kariol.weapons.some(weapon => weapon.name === "Lobeur Lourd"));
  assert.ok(kariol.weapons.some(weapon => weapon.name === "Zarmât"));

  const kopters = parsed.units.find(unit => unit.name === "Kopters d'la Mort");
  assert.equal(kopters.models, 3);
  assert.deepEqual(kopters.weapons.map(weapon => weapon.name), [
    "Kalibr'",
    "Rokettes de kopter",
    "Lames kitourn'"
  ]);

  const chariot = parsed.units.find(unit => unit.name === "Chariot d'guerre");
  assert.equal(chariot.stats.W, "16");
  assert.deepEqual(chariot.weapons.map(weapon => weapon.name), [
    "Gros fling'",
    "Kanon - Frag",
    "Kanon - Obus",
    "Lobeur",
    "Boule kikass'",
    "Pince katrap'",
    "Rouleau kompresseur"
  ]);
});
