const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

function loadList() {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-death-guard-raidenpig-v11.html"),
    "utf8"
  );
  return extractAlnListJson(html);
}

function equipmentPairs(items) {
  return (items || []).map(item => [item.name, item.count]);
}

test("Raidenpig Death Guard V11 source preserves footer totals, repeated cards and named Champions", () => {
  const parsed = loadList();

  // The page title advertises 2,000 points, but the list footer reports
  // 2,110 points, 67 models and 17 units. Keep the actual footer measurement.
  assert.equal(parsed.points, 2110);
  assert.equal(parsed.units.length, 17);
  assert.equal(
    parsed.units.reduce((total, unit) => total + unit.models, 0),
    67
  );

  const plagueMarineCards = parsed.units.filter(unit =>
    unit.name === "Marines de la Peste"
  );
  assert.equal(plagueMarineCards.length, 2);
  assert.ok(plagueMarineCards.every(unit => unit.models === 10));
  assert.ok(plagueMarineCards.every(unit => unit.modelCompositionKnown === true));
  for (const card of plagueMarineCards) {
    assert.deepEqual(
      card.modelBreakdown.map(model => [model.name, model.count]),
      [
        ["Champion de la Peste", 1],
        ["Marines de la Peste", 9]
      ]
    );
    assert.deepEqual(
      card.modelEquipment.map(model => [
        model.modelName,
        equipmentPairs(model.items)
      ]),
      [[
        "Champion de la Peste",
        [
          ["Bolter de la Peste", 1],
          ["Pistolet à plasma", 1],
          ["Couteaux de la Peste", 1],
          ["Gantelet énergétique", 1]
        ]
      ]]
    );
    assert.deepEqual(
      card.equipmentItems.map(item => [item.name, item.count]),
      [
        ["Bolter de la Peste", 1],
        ["Fuseur", 2],
        ["Gerbe-peste", 2],
        ["Lance-peste", 2],
        ["Couteau de la Peste", 7],
        ["Arme lourde de la Peste", 2]
      ]
    );
  }

  const deathshroud = parsed.units.find(unit =>
    unit.name === "Terminators du Linceul"
  );
  assert.ok(deathshroud);
  assert.equal(deathshroud.models, 3);
  assert.deepEqual(
    deathshroud.modelBreakdown.map(model => [model.name, model.count]),
    [
      ["Champion du Linceul", 1],
      ["Terminators du Linceul", 2]
    ]
  );
  assert.equal(deathshroud.modelEquipment[0].modelName, "Champion du Linceul");
  assert.deepEqual(
    equipmentPairs(deathshroud.modelEquipment[0].items),
    [
      ["Gantelet Gicle-peste", 1],
      ["Gantelet Gicle-peste supplémentaire", 1],
      ["Faucheuse d'Hommes", 1],
      ["Icône du Désespoir (Aura)", 1]
    ]
  );

  const blightlords = parsed.units.find(unit =>
    unit.name === "Terminators Rouillarques"
  );
  assert.ok(blightlords);
  assert.equal(blightlords.models, 3);
  assert.deepEqual(
    blightlords.modelBreakdown.map(model => [model.name, model.count]),
    [
      ["Champion Rouillarque", 1],
      ["Terminators Rouillarques", 2]
    ]
  );
  assert.equal(blightlords.modelEquipment[0].modelName, "Champion Rouillarque");
  assert.deepEqual(
    equipmentPairs(blightlords.modelEquipment[0].items),
    [
      ["Combi-Bolter de la Peste", 1],
      ["Lame bubonique", 1]
    ]
  );
});
