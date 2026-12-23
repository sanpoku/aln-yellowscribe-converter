const test = require("node:test");
const assert = require("node:assert/strict");
const {
  parseEquipmentItem,
  isReliableModelComposition,
  normalizeLegacyAlnList,
  mergeAlnParserResults
} = require("../aln-list-merge");

test("legacy equipment strings preserve explicit model counts", () => {
  assert.deepEqual(parseEquipmentItem("Bolter (5)"), { name: "Bolter", count: 5 });
  assert.deepEqual(parseEquipmentItem("2x Plasma Gun"), { name: "Plasma Gun", count: 2 });
  assert.deepEqual(parseEquipmentItem("Power Sword x 1"), { name: "Power Sword", count: 1 });
});

test("legacy equipment lines split comma-separated items and retain each count", () => {
  const parsed = normalizeLegacyAlnList({
    units: [{
      name: "Sentinel Guard Sodality",
      models: 3,
      equipment: ["Sentinel blade (3), Praesidium Shield (3), Vexilla"]
    }]
  });
  assert.deepEqual(parsed.units[0].equipmentItems, [
    { name: "Sentinel blade", count: 3 },
    { name: "Praesidium Shield", count: 3 },
    { name: "Vexilla", count: 1 }
  ]);
});

test("legacy unit names drop trailing model counts but retain the source heading", () => {
  const parsed = normalizeLegacyAlnList({
    units: [{
      name: "Custodiens Allarus (3)",
      models: 3,
      equipment: []
    }]
  });
  assert.equal(parsed.units[0].name, "Custodiens Allarus");
  assert.equal(parsed.units[0].sourceName, "Custodiens Allarus (3)");
  assert.deepEqual(parsed.units[0].modelCounts, [3]);
});

test("legacy parser normalization does not invent a mixed-squad composition", () => {
  const parsed = normalizeLegacyAlnList({
    faction: "Death Guard",
    units: [{
      name: "Plague Marines",
      models: 4,
      points: 80,
      stats: { M: "5", T: "5", SV: "3+", W: "2", LD: "6+", OC: "1" },
      equipment: ["Bolter (4)"],
      factionKeywords: ["Death Guard"]
    }]
  });
  assert.equal(parsed.units[0].modelCompositionKnown, false);
  assert.deepEqual(parsed.units[0].modelBreakdown, []);
  assert.deepEqual(parsed.units[0].equipmentItems, [{ name: "Bolter", count: 4 }]);
});

test("legacy parser can safely normalize a single-model unit", () => {
  const parsed = normalizeLegacyAlnList({
    faction: "Imperial Knights",
    units: [{
      name: "Armiger",
      models: 1,
      stats: { M: "12", T: "10", SV: "3+", W: "12", LD: "7+", OC: "8" },
      equipment: []
    }]
  });
  assert.equal(parsed.units[0].modelCompositionKnown, true);
  assert.deepEqual(parsed.units[0].modelBreakdown, [{
    name: "Armiger",
    count: 1,
    stats: { M: "12", T: "10", SV: "3+", W: "12", LD: "7+", OC: "8" }
  }]);
});

test("structural ALN data is enriched from legacy fields without losing model breakdown", () => {
  const structural = {
    title: "Test list",
    faction: "Non spécifiée",
    points: 0,
    units: [{
      name: "Unité française",
      sourceName: "Unité française",
      models: 1,
      points: 100,
      modelBreakdown: [{ name: "Modèle français", count: 1, stats: { M: "6", T: "4" } }],
      weapons: [],
      factionKeywords: []
    }],
    warnings: []
  };
  const legacy = normalizeLegacyAlnList({
    title: "Legacy",
    faction: "Space Marines",
    points: 100,
    units: [{
      name: "Unité française",
      models: 1,
      points: 100,
      stats: { M: "6", T: "4" },
      weapons: [{ name: "Boltgun", Range: '24"', A: "2", BSWS: "3+", S: "4", AP: "0", D: "1" }],
      equipment: ["Boltgun"],
      factionKeywords: ["Adeptus Astartes"]
    }],
    warnings: []
  });

  const merged = mergeAlnParserResults(structural, legacy);
  assert.equal(merged.faction, "Space Marines");
  assert.equal(merged.units[0].modelCompositionKnown, true);
  assert.equal(merged.units[0].modelBreakdown[0].name, "Modèle français");
  assert.equal(merged.units[0].weapons[0].name, "Boltgun");
  assert.deepEqual(merged.units[0].factionKeywords, ["Adeptus Astartes"]);
});

test("structural multi-model units remain blocked when only legacy aggregate data exists", () => {
  const structural = {
    faction: "Death Guard",
    points: 80,
    units: [{
      name: "Plague Marines",
      sourceName: "Plague Marines",
      models: 4,
      points: 80,
      modelBreakdown: [],
      weapons: []
    }],
    warnings: []
  };
  const legacy = normalizeLegacyAlnList({
    faction: "Death Guard",
    points: 80,
    units: [{
      name: "Plague Marines",
      models: 4,
      points: 80,
      stats: { M: "5", T: "5", SV: "3+", W: "2", LD: "6+", OC: "1" },
      equipment: ["Bolter (4)"]
    }],
    warnings: []
  });
  const merged = mergeAlnParserResults(structural, legacy);
  assert.equal(merged.units[0].modelCompositionKnown, false);
  assert.deepEqual(merged.units[0].modelBreakdown, []);
});

test("legacy parser can restore a unit omitted by the structural parser", () => {
  const structural = { faction: "Necrons", points: 100, units: [], warnings: [] };
  const legacy = normalizeLegacyAlnList({
    faction: "Necrons",
    points: 100,
    units: [{ name: "Immortals", models: 5, points: 100, equipment: [] }],
    warnings: []
  });
  const merged = mergeAlnParserResults(structural, legacy);
  assert.equal(merged.units.length, 1);
  assert.equal(merged.units[0].name, "Immortals");
});


test("model composition without stats is accepted only when ALN names every distinct model type", () => {
  assert.equal(isReliableModelComposition({
    models: 5,
    modelBreakdown: [
      { name: "Plague Marine Champion", count: 1, stats: null },
      { name: "Plague Marine", count: 4, stats: null }
    ]
  }), true);
  assert.equal(isReliableModelComposition({
    models: 5,
    modelBreakdown: [{ name: "Plague Marines", count: 5, stats: null }]
  }), false);
});


test("page-level faction labels are not copied onto every legacy unit", () => {
  const parsed = normalizeLegacyAlnList({
    faction: "Agents of the Imperium",
    units: [
      { name: "Astra Militarum Unit", models: 1 },
      { name: "Imperial Agent", models: 1 }
    ]
  });
  assert.deepEqual(parsed.units.map(unit => unit.factionKeywords), [[], []]);
  assert.equal(parsed.faction, "Agents of the Imperium");
});


test("duplicate structural ALN cards are not enriched from one ambiguous legacy card", () => {
  const structural = {
    faction: "Death Guard",
    points: 180,
    units: [
      {
        name: "Plague Marines",
        sourceName: "Plague Marines",
        models: 5,
        points: 90,
        modelBreakdown: [{ name: "Plague Marine", count: 5, stats: { M: "5", T: "5" } }],
        equipmentItems: [],
        weapons: [],
        factionKeywords: ["Death Guard"]
      },
      {
        name: "Plague Marines",
        sourceName: "Plague Marines",
        models: 5,
        points: 90,
        modelBreakdown: [{ name: "Plague Marine", count: 5, stats: { M: "5", T: "5" } }],
        equipmentItems: [],
        weapons: [],
        factionKeywords: ["Death Guard"]
      }
    ],
    warnings: []
  };
  const legacy = normalizeLegacyAlnList({
    faction: "Death Guard",
    points: 180,
    units: [{
      name: "Plague Marines",
      models: 5,
      points: 90,
      stats: { M: "5", T: "5", SV: "3+", W: "2", LD: "6+", OC: "1" },
      weapons: [{ name: "Plague boltgun", Range: '24"', A: "2", BSWS: "3+", S: "4", AP: "0", D: "1" }],
      equipment: ["Plague boltgun (5)"],
      factionKeywords: ["Death Guard"]
    }],
    warnings: []
  });

  const merged = mergeAlnParserResults(structural, legacy);
  assert.equal(merged.units.length, 2);
  for (const unit of merged.units) {
    assert.deepEqual(unit.weapons, []);
    assert.deepEqual(unit.equipmentItems, []);
  }
});
