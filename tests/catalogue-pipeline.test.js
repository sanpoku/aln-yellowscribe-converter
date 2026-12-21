const test = require("node:test");
const assert = require("node:assert/strict");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { matchModelEquipmentOptions } = require("../catalogue-resolver");

function makePack(options = {}) {
  return {
    rootCatalogue: {
      id: "root-cat",
      name: "Example Faction",
      entryLinks: [{
        id: "hero-link",
        name: "Example Hero",
        targetId: "hero-entry"
      }]
    },
    catalogues: [{
      sharedSelectionEntries: [{
        id: "hero-entry",
        name: "Example Hero",
        type: "model",
        profiles: [],
        selectionEntries: options.enhancementOptions || [],
        selectionEntryGroups: [],
        entryLinks: []
      }]
    }],
    gameSystem: { id: "sys-352e-adc2-7639-d610" }
  };
}

function makeUnit(overrides = {}) {
  return {
    name: "Example Hero",
    sourceName: "Example Hero",
    models: 1,
    modelBreakdown: [{
      name: "Example Hero",
      count: 1,
      stats: { M: "6", T: "4", SV: "3+", W: "5", LD: "6+", OC: "1" }
    }],
    weapons: [],
    equipmentItems: [],
    modelEquipment: [],
    enhancements: [],
    points: 100,
    isWarlord: false,
    ...overrides
  };
}

test("generic ALN pipeline resolves a matching catalogue model without faction-specific mappings", () => {
  const result = resolveAlnCatalogueUnits(
    { units: [makeUnit()] },
    makePack()
  );
  assert.equal(result.ready, true);
  assert.equal(result.issues.length, 0);
  assert.equal(result.resolvedUnits.length, 1);
  assert.equal(result.reports[0].catalogueUnitName, "Example Hero");
  assert.deepEqual(result.reports[0].models, [{
    name: "Example Hero",
    count: 1,
    equipment: []
  }]);
});

test("generic ALN pipeline supports explicit unit-name aliases", () => {
  const result = resolveAlnCatalogueUnits(
    { units: [makeUnit({ name: "Héros d'exemple", sourceName: "Héros d'exemple" })] },
    makePack(),
    { unitAliases: { "Héros d'exemple": "Example Hero" } }
  );
  assert.equal(result.ready, true);
  assert.equal(result.reports[0].catalogueUnitName, "Example Hero");
});

test("generic ALN pipeline blocks unknown units instead of inventing catalogue IDs", () => {
  const result = resolveAlnCatalogueUnits(
    { units: [makeUnit({ name: "Unknown Unit", sourceName: "Unknown Unit" })] },
    makePack()
  );
  assert.equal(result.ready, false);
  assert.equal(result.resolvedUnits.length, 0);
  assert.equal(result.issues[0].code, "unit_not_found");
});

test("generic ALN pipeline maps a French enhancement to the unique character catalogue option", () => {
  const pack = makePack({
    enhancementOptions: [{
      id: "enhancement-id",
      name: "Example Enhancement",
      type: "upgrade",
      profiles: [],
      selectionEntries: [],
      selectionEntryGroups: [],
      entryLinks: [],
      constraints: []
    }]
  });
  const result = resolveAlnCatalogueUnits(
    { units: [makeUnit({ enhancements: ["Amélioration exemple"] })] },
    pack,
    { enhancementAliases: { "Amélioration exemple": "Example Enhancement" } }
  );

  assert.equal(result.ready, true);
  assert.equal(result.issues.length, 0);
  assert.deepEqual(
    result.resolvedUnits[0].loadout.models[0].selectedOptionIds,
    ["hero-link::hero-entry::enhancement-id"]
  );
  assert.deepEqual(result.reports[0].models[0].equipment, [{
    entryId: "hero-link::hero-entry::enhancement-id",
    name: "Example Enhancement",
    count: 1
  }]);
});

test("generic ALN pipeline blocks an enhancement that is absent from the model catalogue", () => {
  const result = resolveAlnCatalogueUnits(
    { units: [makeUnit({ enhancements: ["Unknown Enhancement"] })] },
    makePack()
  );
  assert.equal(result.ready, false);
  assert.equal(result.resolvedUnits.length, 0);
  assert.equal(result.issues.some(issue => issue.code === "unmatched_enhancement"), true);
});

test("generic ALN pipeline blocks ambiguous enhancements available on multiple model options", () => {
  const pack = makePack({
    enhancementOptions: [
      { id: "enhancement-a", name: "Example Enhancement", type: "upgrade" },
      { id: "enhancement-b", name: "Example Enhancement", type: "upgrade" }
    ]
  });
  const result = resolveAlnCatalogueUnits(
    { units: [makeUnit({ enhancements: ["Example Enhancement"] })] },
    pack
  );
  assert.equal(result.ready, false);
  assert.equal(result.issues.some(issue => issue.code === "ambiguous_enhancement"), true);
});


test("equipment resolver prefers a unique standalone option over the same linked item inside a composite option", () => {
  const model = {
    directOptions: [],
    selectionGroups: [{
      name: "Wargear 3",
      options: [
        {
          name: "Boltgun",
          entryId: "composite-boltgun",
          parentOptionName: "Boltgun, Icon of Despair (Aura)",
          parentOptionId: "composite-option"
        },
        {
          name: "Boltgun",
          entryId: "standalone-boltgun",
          parentOptionName: "Boltgun",
          parentOptionId: "standalone-option"
        }
      ],
      selectionGroups: []
    }]
  };
  const result = matchModelEquipmentOptions(
    model,
    [{ name: "Plague Boltgun", count: 4 }],
    { "Plague Boltgun": "Boltgun" }
  );
  assert.equal(result.matches.length, 1);
  assert.equal(result.matches[0].option.entryId, "standalone-boltgun");
  assert.deepEqual(result.unmatched, []);
  assert.deepEqual(result.ambiguous, []);
});

test("equipment resolver keeps duplicate standalone parent options ambiguous", () => {
  const model = {
    directOptions: [],
    selectionGroups: [{
      options: [
        { name: "Boltgun", entryId: "boltgun-a", parentOptionName: "Boltgun" },
        { name: "Boltgun", entryId: "boltgun-b", parentOptionName: "Boltgun" }
      ],
      selectionGroups: []
    }]
  };
  const result = matchModelEquipmentOptions(
    model,
    [{ name: "Plague Boltgun", count: 4 }],
    { "Plague Boltgun": "Boltgun" }
  );
  assert.equal(result.matches.length, 0);
  assert.equal(result.ambiguous.length, 1);
});


test("resolver splits mixed exclusive Plague Marine wargear into per-loadout model groups", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const model = {
    name: "Plague Marine",
    entryId: "plague-link::plague-unit::models::plague-marine",
    from: "group",
    entryGroupId: "plague-link::plague-unit::models",
    group: "Models",
    entryGroupConstraints: [],
    profiles: [],
    directOptions: [],
    constraints: [],
    selectionGroups: [
      {
        id: "wargear-3",
        name: "Wargear 3",
        entryGroupId: "wargear-3",
        constraints: [{ field: "selections", scope: "parent", type: "max", value: 1 }],
        options: [
          { name: "Boltgun", entryId: "boltgun-option", from: "group", entryGroupId: "wargear-3", group: "Wargear 3" },
          { name: "Blight launcher", entryId: "blight-launcher-option", from: "group", entryGroupId: "wargear-3", group: "Wargear 3" }
        ],
        selectionGroups: []
      },
      {
        id: "wargear-2",
        name: "Wargear 2",
        entryGroupId: "wargear-2",
        constraints: [{ field: "selections", scope: "parent", type: "max", value: 1 }],
        options: [
          { name: "Plague knives", entryId: "plague-knives-option", from: "group", entryGroupId: "wargear-2", group: "Wargear 2" }
        ],
        selectionGroups: []
      }
    ]
  };
  const loadout = resolveAlnModelLoadout([model], {
    name: "Plague Marines",
    models: 4,
    modelBreakdown: [{ name: "Plague Marine", count: 4 }],
    equipmentItems: [
      { name: "Plague Boltgun", count: 3 },
      { name: "Blight launcher", count: 1 },
      { name: "Plague knife", count: 4 }
    ],
    modelEquipment: []
  }, {
    equipmentAliases: {
      "Plague Boltgun": "Boltgun",
      "Plague knife": "Plague knives"
    }
  });

  assert.equal(loadout.ready, true);
  assert.deepEqual(loadout.warnings, []);
  assert.deepEqual(loadout.models.map(record => ({
    name: record.model.name,
    count: record.number,
    options: record.selectedOptionCounts
  })), [
    {
      name: "Plague Marine",
      count: 3,
      options: { "boltgun-option": 3, "plague-knives-option": 3 }
    },
    {
      name: "Plague Marine",
      count: 1,
      options: { "blight-launcher-option": 1, "plague-knives-option": 1 }
    }
  ]);
});
