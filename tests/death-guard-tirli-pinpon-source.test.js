const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const html = fs.readFileSync(
  path.join(__dirname, "fixtures", "aln-death-guard-tirli-pinpon-plague-champions.html"),
  "utf8"
);

test("Tirli Pinpon Death Guard source preserves named Terminator Champions and squad equipment totals", () => {
  const parsed = extractAlnListJson(html);

  // The page heading says 2,000 points, but the live list footer records
  // 940 points, 16 models, five units and 1,060 points still available.
  assert.equal(parsed.points, 940);
  assert.equal(parsed.units.length, 5);
  assert.equal(
    parsed.units.reduce((total, unit) => total + unit.models, 0),
    16
  );
  assert.deepEqual(
    parsed.units.map(unit => unit.name),
    [
      "Prince Démon de Nurgle",
      "Seigneur de la Contagion",
      "Seigneur de la Virulence",
      "Terminators du Linceul",
      "Terminators Rouillarques"
    ]
  );

  const deathshroud = parsed.units.find(unit =>
    unit.name === "Terminators du Linceul"
  );
  assert.equal(deathshroud.models, 3);
  assert.equal(deathshroud.modelCompositionKnown, true);
  assert.deepEqual(
    deathshroud.modelBreakdown.map(model => [model.name, model.count]),
    [
      ["Champion du Linceul", 1],
      ["Terminators du Linceul", 2]
    ]
  );
  assert.deepEqual(
    deathshroud.equipmentItems.map(item => [item.name, item.count]),
    [
      ["Gantelet Gicle-peste", 2],
      ["Faucheuse d'Hommes", 2]
    ]
  );
  assert.deepEqual(
    deathshroud.modelEquipment.map(model => [
      model.modelName,
      model.modelCount,
      model.items.map(item => [item.name, item.count])
    ]),
    [[
      "Champion du Linceul",
      1,
      [["Gantelet Gicle-peste", 1], ["Faucheuse d'Hommes", 1]]
    ]]
  );

  const blightlords = parsed.units.find(unit =>
    unit.name === "Terminators Rouillarques"
  );
  assert.equal(blightlords.models, 10);
  assert.equal(blightlords.modelCompositionKnown, true);
  assert.deepEqual(
    blightlords.modelBreakdown.map(model => [model.name, model.count]),
    [
      ["Champion Rouillarque", 1],
      ["Terminators Rouillarques", 9]
    ]
  );
  assert.deepEqual(
    blightlords.equipmentItems.map(item => [item.name, item.count]),
    [
      ["Combi-Bolter de la Peste", 3],
      ["Autocanon Reaper", 2],
      ["Gerbe-peste", 2],
      ["Lance-peste", 2],
      ["Lame bubonique", 7],
      ["Fléau de Corruption", 2]
    ]
  );
  assert.deepEqual(
    blightlords.modelEquipment.map(model => [
      model.modelName,
      model.modelCount,
      model.items.map(item => [item.name, item.count])
    ]),
    [[
      "Champion Rouillarque",
      1,
      [["Combi-Bolter de la Peste", 1], ["Lame bubonique", 1]]
    ]]
  );
});
