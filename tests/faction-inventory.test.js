const test = require("node:test");
const assert = require("node:assert/strict");

const {
  collectCatalogueRootLinks,
  summarizeSelectionGroup
} = require("../scripts/export-faction-mapping-inventory");

test("collects entries imported through BattleScribe importRootEntries links", () => {
  const sharedCatalogue = {
    id: "shared-catalogue",
    name: "Shared units",
    entryLinks: [
      { id: "shared-unit-link", name: "Shared unit", targetId: "shared-unit" }
    ],
    catalogueLinks: []
  };
  const rootCatalogue = {
    id: "faction-root",
    name: "Faction",
    entryLinks: [
      { id: "local-unit-link", name: "Local unit", targetId: "local-unit" }
    ],
    selectionEntries: [],
    sharedSelectionEntries: [],
    catalogueLinks: [
      {
        id: "shared-root-link",
        targetId: "shared-catalogue",
        importRootEntries: true
      }
    ]
  };

  const records = collectCatalogueRootLinks(
    rootCatalogue,
    [rootCatalogue, sharedCatalogue]
  );

  assert.deepEqual(
    records.map(record => record.link.id),
    ["local-unit-link", "shared-root-link::shared-unit-link"]
  );
  assert.equal(records[1].link.targetId, "shared-unit");
  assert.equal(records[1].sourceCatalogue.name, "Shared units");
});

test("preserves nested option paths, profiles, and quantity constraints", () => {
  const group = {
    name: "Wargear",
    entryGroupId: "unit-path::wargear",
    constraints: [
      { id: "group-min", field: "selections", scope: "parent", type: "min", value: 1 }
    ],
    options: [
      {
        name: "Heavy weapon",
        entryId: "unit-path::wargear::heavy-weapon",
        type: "upgrade",
        number: 1,
        linkConstraints: [
          { id: "weapon-max", field: "selections", scope: "parent", type: "max", value: 1 }
        ],
        profiles: [{
          name: "Heavy weapon",
          typeName: "Ranged Weapons",
          characteristics: { Range: '36"', A: "D6", BS: "3+", S: "10", AP: "-2", D: "D6" }
        }]
      }
    ],
    selectionGroups: []
  };

  const result = summarizeSelectionGroup(group);

  assert.equal(result.entryPath, "unit-path::wargear");
  assert.equal(result.constraints[0].value, 1);
  assert.equal(result.options[0].entryPath, "unit-path::wargear::heavy-weapon");
  assert.equal(result.options[0].quantityConstraints[0].type, "max");
  assert.equal(result.options[0].profiles[0].characteristics.S, "10");
});

test("follows nested imported roots, preserves separate import paths, and stops catalogue cycles", () => {
  const root = {
    id: "root",
    name: "Root",
    entryLinks: [],
    selectionEntries: [{ id: "root-selection", name: "Root selection" }],
    sharedSelectionEntries: [{ id: "root-shared", name: "Root shared" }],
    catalogueLinks: [
      { id: "first-import", targetId: "shared", importRootEntries: true },
      { id: "second-import", targetId: "shared", importRootEntries: true }
    ]
  };
  const shared = {
    id: "shared",
    name: "Shared",
    entryLinks: [{ id: "shared-link", name: "Shared unit", targetId: "shared-unit" }],
    catalogueLinks: [
      { id: "nested-import", targetId: "nested", importRootEntries: true }
    ]
  };
  const nested = {
    id: "nested",
    name: "Nested",
    entryLinks: [{ id: "nested-link", name: "Nested unit", targetId: "nested-unit" }],
    catalogueLinks: [
      { id: "cycle-to-root", targetId: "root", importRootEntries: true }
    ]
  };

  const records = collectCatalogueRootLinks(root, [root, shared, nested]);
  const paths = records.map(record => record.link.id);

  assert.deepEqual(paths, [
    "root-selection",
    "root-shared",
    "first-import::shared-link",
    "first-import::nested-import::nested-link",
    "second-import::shared-link",
    "second-import::nested-import::nested-link"
  ]);
  assert.equal(records[3].link.targetId, "nested-unit");
  assert.equal(records[3].sourceCatalogue.name, "Nested");
  assert.equal(records[5].link.targetId, "nested-unit");
  assert.equal(records[5].sourceCatalogue.name, "Nested");
});
