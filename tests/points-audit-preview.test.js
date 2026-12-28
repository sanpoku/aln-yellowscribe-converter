const test = require("node:test");
const assert = require("node:assert/strict");
const POINTS_DATA = require("../data/official-points/11e-2026-12-27.json");
const { buildRosterPointsAudit } = require("../points-audit-preview");

const TITAN = POINTS_DATA.references.find(item => item.factionId === "titan-legions");
const CHAOS_TITAN = POINTS_DATA.references.find(item => item.factionId === "chaos-titan-legions");

test("preview points audit routes each ALN unit using its matching faction report", () => {
  const units = [
    { name: "[FW] Warhound Titan", models: 1, points: 1100, equipmentItems: [] },
    { name: "[FW] Warhound Titan", models: 1, points: 1100, equipmentItems: [] },
    { name: "Unlisted Space Marine", models: 5, points: 100, equipmentItems: [] }
  ];
  const reports = [
    { unit: units[0].name, factionId: "titan-legions" },
    { unit: units[1].name, factionId: "chaos-titan-legions" },
    { unit: units[2].name, factionId: "space-marines" }
  ];

  const result = buildRosterPointsAudit(units, reports, [TITAN, CHAOS_TITAN]);

  assert.deepEqual(result.results.map(item => item.status), [
    "unverifiable_missing_reference",
    "verified_match",
    "unverifiable_missing_reference"
  ]);
  assert.deepEqual(result.results.map(item => item.reference.factionId), [
    "titan-legions",
    "chaos-titan-legions",
    "space-marines"
  ]);
  assert.deepEqual(result.summary, {
    totalUnits: 3,
    verifiedMatches: 1,
    mismatches: 0,
    unverifiable: 2,
    actualPointsTotal: 2300,
    verifiedReferencePointsTotal: 1100
  });
});

test("preview audit can infer the reference from the selected root catalogue", () => {
  const result = buildRosterPointsAudit(
    [{ name: "[FW] Warlord Titan", models: 1, points: 3500, equipmentItems: [] }],
    [{ unit: "[FW] Warlord Titan" }],
    [TITAN, CHAOS_TITAN],
    { catalogueId: "880c-c7e-4a43-a0c1" }
  );

  assert.equal(result.results[0].status, "verified_match");
  assert.equal(result.results[0].reference.factionId, "chaos-titan-legions");
});

test("preview audit refuses positional faction routing when report count differs", () => {
  const result = buildRosterPointsAudit(
    [
      { name: "[FW] Warhound Titan", models: 1, points: 1100, equipmentItems: [] },
      { name: "[FW] Warlord Titan", models: 1, points: 3500, equipmentItems: [] }
    ],
    [{ unit: "[FW] Warhound Titan", factionId: "titan-legions" }],
    [TITAN, CHAOS_TITAN]
  );

  assert.deepEqual(result.results.map(item => item.status), [
    "unverifiable_missing_faction_reference",
    "unverifiable_missing_faction_reference"
  ]);
});

test("preview audit preserves point mismatches and never changes ALN values", () => {
  const unit = { name: "[FW] Warlord Titan", models: 1, points: 3400, equipmentItems: [] };
  const result = buildRosterPointsAudit(
    [unit],
    [{ unit: unit.name, factionId: "chaos-titan-legions" }],
    [TITAN, CHAOS_TITAN]
  );

  assert.equal(result.results[0].status, "mismatch");
  assert.equal(result.results[0].delta, -100);
  assert.equal(unit.points, 3400);
});


test("preview audit refuses positional faction routing when same-length reports identify different source units", () => {
  const units = [
    { name: "[FW] Warhound Titan", models: 1, points: 1100, equipmentItems: [] },
    { name: "[FW] Warlord Titan", models: 1, points: 3500, equipmentItems: [] }
  ];
  const reports = [
    { unit: "[FW] Warlord Titan", factionId: "chaos-titan-legions" },
    { unit: "[FW] Warhound Titan", factionId: "titan-legions" }
  ];

  const result = buildRosterPointsAudit(units, reports, [TITAN, CHAOS_TITAN]);

  assert.deepEqual(result.results.map(item => item.status), [
    "unverifiable_missing_faction_reference",
    "unverifiable_missing_faction_reference"
  ]);
  assert.deepEqual(result.results.map(item => item.reference.factionId), [null, null]);
});

test("preview audit checks original source indexes when repeated ALN unit names are present", () => {
  const unit = { name: "[FW] Warhound Titan", models: 1, points: 1100, equipmentItems: [] };
  const result = buildRosterPointsAudit(
    [unit, { ...unit }],
    [
      { unit: unit.name, factionId: "titan-legions", sourceIndex: 1 },
      { unit: unit.name, factionId: "chaos-titan-legions", sourceIndex: 0 }
    ],
    [TITAN, CHAOS_TITAN]
  );

  assert.deepEqual(result.results.map(item => item.status), [
    "unverifiable_missing_faction_reference",
    "unverifiable_missing_faction_reference"
  ]);
});


test("preview audit does not choose the first faction when catalogue IDs are duplicated", () => {
  const ambiguousTitanReference = {
    ...TITAN,
    catalogueId: CHAOS_TITAN.catalogueId
  };
  const unit = { name: "[FW] Warlord Titan", models: 1, points: 3500, equipmentItems: [] };
  const result = buildRosterPointsAudit(
    [unit],
    [{ unit: unit.name }],
    [CHAOS_TITAN, ambiguousTitanReference],
    { catalogueId: CHAOS_TITAN.catalogueId }
  );

  assert.equal(result.results[0].status, "unverifiable_missing_faction_reference");
  assert.equal(result.results[0].reference.factionId, null);
});


test("preview audit never infers a faction from a singleton reference without explicit identity", () => {
  const unit = { name: "[FW] Warlord Titan", models: 1, points: 3500, equipmentItems: [] };
  const unsupportedCatalogue = buildRosterPointsAudit(
    [unit],
    [{ unit: unit.name }],
    [CHAOS_TITAN],
    { catalogueId: "unknown-root-catalogue" }
  );
  const exactCatalogue = buildRosterPointsAudit(
    [unit],
    [{ unit: unit.name }],
    [CHAOS_TITAN],
    { catalogueId: CHAOS_TITAN.catalogueId }
  );

  assert.equal(unsupportedCatalogue.results[0].status, "unverifiable_missing_faction_reference");
  assert.equal(exactCatalogue.results[0].status, "verified_match");
});


test("uploaded Adeptus Custodes catalogue routes to its official v1.7 points reference", () => {
  const custodes = POINTS_DATA.references.find(item=>item.factionId==="adeptus-custodes");
  const unit = {
    name:"Trajann Valoris",
    models:1,
    points:280,
    equipmentItems:[]
  };
  const result = buildRosterPointsAudit(
    [unit],
    [{unit:unit.name}],
    POINTS_DATA.references,
    {catalogueId:"1f19-6509-d906-ca10"}
  );

  assert.equal(result.results[0].status,"verified_match");
  assert.equal(result.results[0].reference.factionId,"adeptus-custodes");
  assert.equal(result.results[0].expectedPoints,280);
  assert.equal(custodes.catalogueId,"1f19-6509-d906-ca10");
});

test("uploaded Custodes preview verifies Shield-Captain only after the exact priced shield is identified", () => {
  const unit = {
    name:"Shield-Captain",
    models:1,
    points:215,
    equipmentItems:[{name:"Bouclier praesidium",count:1}]
  };
  const result = buildRosterPointsAudit(
    [unit],
    [{unit:unit.name}],
    POINTS_DATA.references,
    {catalogueId:"1f19-6509-d906-ca10"}
  );

  assert.equal(result.results[0].status,"verified_match");
  assert.equal(result.results[0].expectedPoints,215);
  assert.equal(result.results[0].delta,0);
});


test("uploaded Death Guard catalogue routes to its official v1.7 points reference", () => {
  const unit = {
    name:"Intendant",
    models:1,
    points:60,
    equipmentItems:[]
  };
  const result = buildRosterPointsAudit(
    [unit],
    [{unit:unit.name}],
    POINTS_DATA.references,
    {catalogueId:"5108-f98-63c2-53cb"}
  );

  assert.equal(result.results[0].status,"verified_match");
  assert.equal(result.results[0].reference.factionId,"death-guard");
  assert.equal(result.results[0].referenceUnit,"Tallyman");
  assert.equal(result.results[0].expectedPoints,60);
});


test("uploaded Adepta Sororitas catalogue routes to its official v1.7 points reference", () => {
  const sororitas = POINTS_DATA.references.find(item=>item.factionId==="adepta-sororitas");
  const unit = {
    name:"Sainte Célestine",
    models:3,
    points:125,
    equipmentItems:[]
  };
  const result = buildRosterPointsAudit(
    [unit],
    [{unit:unit.name}],
    POINTS_DATA.references,
    {catalogueId:"b39e-4401-8f3e-fdf7"}
  );

  assert.equal(result.results[0].status,"verified_match");
  assert.equal(result.results[0].reference.factionId,"adepta-sororitas");
  assert.equal(result.results[0].referenceUnit,"Saint Celestine");
  assert.equal(result.results[0].expectedPoints,125);
  assert.equal(sororitas.catalogueId,"b39e-4401-8f3e-fdf7");
});


test("uploaded Adeptus Mechanicus catalogue routes to its official v1.7 points reference", () => {
  const admech = POINTS_DATA.references.find(item=>item.factionId==="adeptus-mechanicus");
  const unit = {
    name:"Désintégrateur Skorpius",
    models:1,
    points:180,
    equipmentItems:[{name:"Canon Ferrumite",count:1}]
  };
  const result = buildRosterPointsAudit(
    [unit],
    [{unit:unit.name}],
    POINTS_DATA.references,
    {catalogueId:"77b9-2f66-3f9b-5cf3"}
  );

  assert.equal(result.results[0].status,"verified_match");
  assert.equal(result.results[0].reference.factionId,"adeptus-mechanicus");
  assert.equal(result.results[0].referenceUnit,"Skorpius Disintegrator");
  assert.equal(result.results[0].expectedPoints,180);
  assert.equal(admech.catalogueId,"77b9-2f66-3f9b-5cf3");
});


test("uploaded Astra Militarum catalogue routes to its official v1.7 points reference", () => {
  const astra = POINTS_DATA.references.find(item=>item.factionId==="astra-militarum");
  const unit = {
    name:"Fantômes de Gaunt",
    models:6,
    points:95,
    equipmentItems:[]
  };
  const result = buildRosterPointsAudit(
    [unit],
    [{unit:unit.name}],
    POINTS_DATA.references,
    {catalogueId:"b0ae-12a5-c84-ea45"}
  );

  assert.equal(result.results[0].status,"verified_match");
  assert.equal(result.results[0].reference.factionId,"astra-militarum");
  assert.equal(result.results[0].referenceUnit,"Gaunt's Ghosts");
  assert.equal(result.results[0].expectedPoints,95);
  assert.equal(astra.catalogueId,"b0ae-12a5-c84-ea45");
});
