const test = require("node:test");
const assert = require("node:assert/strict");
const POINTS_DATA = require("../data/official-points/11e-2026-12-27.json");

test("current Titan Legions page is not treated as an official unit-cost reference", () => {
  const reference = POINTS_DATA.references.find(item => item.factionId === "titan-legions");

  assert.equal(reference.documentVersion, "1.7");
  assert.deepEqual(reference.entries, []);
});

test("current Chaos Titan Legions v1.7 snapshot contains only its four published unit costs", () => {
  const reference = POINTS_DATA.references.find(item => item.factionId === "chaos-titan-legions");

  assert.equal(reference.documentVersion, "1.7");
  assert.deepEqual(reference.entries.map(entry => [
    entry.name,
    entry.costs.map(cost => [cost.models, cost.points])
  ]), [
    ["Chaos Reaver Titan", [[1, 2200]]],
    ["Chaos Warbringer Nemesis Titan", [[1, 2600]]],
    ["Chaos Warhound Titan", [[1, 1100]]],
    ["Chaos Warlord Titan", [[1, 3500]]]
  ]);
});
