const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { resolveFactionCatalogue } = require("../catalogue-source");

test("real ALN Custodes page preserves nine units, attached leader and list totals", () => {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-custodes-list.html"),
    "utf8"
  );
  const parsed = extractAlnListJson(html);

  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(resolveFactionCatalogue(parsed.faction, parsed.units).id, "adeptus-custodes");
  assert.equal(parsed.units.length, 10);
  assert.equal(parsed.units.filter(unit => !unit.isLeader).length, 9);
  assert.deepEqual(
    parsed.units.map(unit => unit.points),
    [270, 135, 45, 55, 55, 270, 250, 250, 220, 310],
    JSON.stringify(parsed.units.map(unit => ({
      name: unit.name,
      sourceName: unit.sourceName,
      points: unit.points,
      factionKeywords: unit.factionKeywords,
      models: unit.models,
      modelBreakdown: unit.modelBreakdown
    })), null, 2)
  );
  assert.equal(parsed.points, 1860);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 23);
  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Custodiens Allarus",
    "Trajann Valoris",
    "Escouade de Prosecutors",
    "Escouade de Répurgatrices",
    "Escouade de Répurgatrices",
    "Venatari avec lances verutum",
    "Char antigrav Caladius Annihilator",
    "Dreadnought Contemptor-Galatus",
    "Dreadnought Contemptor-Galatus",
    "Dreadnought Lourd Telemon"
  ]);

  assert.equal(parsed.units[1].isLeader, true);
  assert.equal(parsed.units[1].roleLabel, "Meneur");
  assert.deepEqual(parsed.units[0].modelBreakdown.map(model => [model.name, model.count]), [
    ["Custodiens Allarus", 3]
  ]);
  assert.deepEqual(parsed.units[0].weapons.map(weapon => weapon.weaponType), [
    "ranged", "ranged", "melee"
  ]);
  assert.deepEqual(parsed.units[4].equipmentItems, [
    { name: "Lance-flammes", count: 4 },
    { name: "Crosse", count: 4 }
  ]);
  assert.deepEqual(parsed.units[7].enhancements, [
    "[Puissance des Moritoi] Memento Moritoi (Amélioration)"
  ]);
  assert.deepEqual(parsed.units[9].enhancements, [
    "[Puissance des Moritoi] Augure en liaison montante (Amélioration)"
  ]);

  // ALN omits type-profil-1 characteristic tables on most cards in this
  // captured page. The parser must preserve the roster and expose that
  // missing source data as a warning, not fabricate model characteristics.
  assert.ok(parsed.units.every(unit => unit.modelCompositionKnown));
  assert.ok(parsed.units.filter((unit, index) => index !== 6).every(unit =>
    unit.warnings.includes("Aucun profil de caractéristiques n'a été détecté.")
  ));
  assert.deepEqual(parsed.units[6].warnings, []);
});
