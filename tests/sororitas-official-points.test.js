const test = require("node:test");
const assert = require("node:assert/strict");
const POINTS_DATA = require("../data/official-points/11e-2026-12-27.json");
const { auditAlnUnitPoints, auditAlnRosterPoints } = require("../points-audit");

const SORORITAS = POINTS_DATA.references.find(item => item.factionId === "adepta-sororitas");

function unit(name, models, points, equipmentItems = []) {
  return { name, models, points, equipmentItems, factionId: "adepta-sororitas" };
}

test("Adepta Sororitas official v1.7 reference contains all 33 published unit entries", () => {
  assert.ok(SORORITAS);
  assert.equal(SORORITAS.documentVersion, "1.7");
  assert.equal(SORORITAS.retrievedAt, "2026-12-28");
  assert.equal(SORORITAS.catalogueId, "b39e-4401-8f3e-fdf7");
  assert.equal(SORORITAS.sourceUrl, "https://40k-rules.warhammer-community.com/en/adepta-sororitas");
  assert.equal(SORORITAS.entries.length, 33);
  assert.equal(new Set(SORORITAS.entries.map(entry => entry.name)).size, 33);
  assert.ok(SORORITAS.entries.every(entry =>
    Array.isArray(entry.costs) &&
    Array.isArray(entry.unitCountCosts) &&
    entry.costs.length + entry.unitCountCosts.length > 0
  ));
  assert.equal(SORORITAS.catalogueProvenance.release, "bsdata-v1.6.2");
  assert.equal(SORORITAS.catalogueProvenance.rootFile, "Imperium - Adepta Sororitas.cat");
});

test("Adepta Sororitas fixed model-count rows preserve the published options", () => {
  const cases = [
    ["Aestred Thurga and Agathae Dolan",2,80],
    ["Arco-Flagellants",3,50],
    ["Arco-Flagellants",10,140],
    ["Mortifiers",2,140],
    ["Penitent Engines",2,140],
    ["Morvenn Vahl",1,245],
    ["Saint Celestine",3,125],
    ["Triumph of Saint Katherine",1,260]
  ];
  for (const [name,models,points] of cases) {
    const result = auditAlnUnitPoints(unit(name,models,points),SORORITAS);
    assert.equal(result.status,"verified_match",name);
    assert.equal(result.expectedPoints,points);
  }
});

test("Adepta Sororitas duplicate-unit tiers include both the first band and later band", () => {
  const castigator = auditAlnRosterPoints([
    unit("Castigator",1,175),
    unit("Castigator",1,175),
    unit("Castigator",1,195)
  ],[SORORITAS]);
  assert.deepEqual(castigator.results.map(item=>[
    item.unitOrdinal,item.expectedPoints,item.status
  ]),[
    [1,175,"verified_match"],
    [2,175,"verified_match"],
    [3,195,"verified_match"]
  ]);

  const exorcists = auditAlnRosterPoints([
    unit("Exorcist",1,180),
    unit("Exorcist",1,180),
    unit("Exorcist",1,220)
  ],[SORORITAS]);
  assert.deepEqual(exorcists.results.map(item=>item.expectedPoints),[180,180,220]);

  const immolators = auditAlnRosterPoints([
    unit("Immolator",1,110),
    unit("Immolator",1,110),
    unit("Immolator",1,110),
    unit("Immolator",1,125)
  ],[SORORITAS]);
  assert.deepEqual(immolators.results.map(item=>item.expectedPoints),[110,110,110,125]);
});

test("Adepta Sororitas model sizes and ordinal bands remain independent", () => {
  const sacresants = auditAlnRosterPoints([
    unit("Celestian Sacresants",5,75),
    unit("Celestian Sacresants",10,150),
    unit("Celestian Sacresants",5,85),
    unit("Celestian Sacresants",10,160)
  ],[SORORITAS]);
  assert.deepEqual(sacresants.results.map(item=>[
    item.unitOrdinal,item.modelCount,item.expectedPoints,item.status
  ]),[
    [1,5,75,"verified_match"],
    [2,10,150,"verified_match"],
    [3,5,85,"verified_match"],
    [4,10,160,"verified_match"]
  ]);

  const seraphim = auditAlnRosterPoints([
    unit("Seraphim Squad",5,75),
    unit("Seraphim Squad",10,150),
    unit("Seraphim Squad",5,85),
    unit("Seraphim Squad",10,160)
  ],[SORORITAS]);
  assert.deepEqual(seraphim.results.map(item=>item.expectedPoints),[75,150,85,160]);

  const zephyrim = auditAlnRosterPoints([
    unit("Zephyrim Squad",5,75),
    unit("Zephyrim Squad",10,150),
    unit("Zephyrim Squad",5,85),
    unit("Zephyrim Squad",10,160)
  ],[SORORITAS]);
  assert.deepEqual(zephyrim.results.map(item=>item.expectedPoints),[75,150,85,160]);
});

test("source-backed French ALN unit aliases resolve to the official Sororitas points rows", () => {
  const cases = [
    ["Chanoinesse",1,60],
    ["Chanoinesse à réacteur dorsal",1,75],
    ["Célestes Sacro-saintes",5,75],
    ["Hospitalière",1,65],
    ["Exo-harnais Parangon",3,185],
    ["Escouade Repentia",5,70],
    ["Escouade Retributor",5,105],
    ["Sainte Célestine",3,125],
    ["Escouade Séraphine",5,75],
    ["Escouade Zéphyrine",5,75]
  ];
  for (const [name,models,points] of cases) {
    const result = auditAlnUnitPoints(unit(name,models,points),SORORITAS);
    assert.equal(result.status,"verified_match",name);
    assert.equal(result.expectedPoints,points);
  }
});

test("the four published separately priced Sororitas wargear options apply exact surcharges", () => {
  const cases = [
    ["Dominion Squad",10,100,[{name:"Meltagun",count:1}],105,5],
    ["Immolator",1,110,[{name:"Twin Multi-melta",count:1}],125,15],
    ["Paragon Warsuits",3,185,[{name:"Multi-fuseur",count:1}],190,5],
    ["Retributor Squad",5,105,[{name:"Multi-fuseur",count:4}],125,20]
  ];
  for (const [name,models,base,equipmentItems,expected,surcharge] of cases) {
    const result = auditAlnUnitPoints(
      unit(name,models,expected,equipmentItems),
      SORORITAS
    );
    assert.equal(result.status,"verified_match",name);
    assert.equal(result.basePoints,base,name);
    assert.equal(result.wargearSurchargePoints,surcharge,name);
    assert.equal(result.expectedPoints,expected,name);
    assert.equal(result.delta,0,name);
  }
});

test("Sororitas units with unclassified equipment remain unverifiable", () => {
  const result = auditAlnUnitPoints(
    unit("Retributor Squad",5,110,[
      {name:"Multi-fuseur",count:1},
      {name:"Unclassified additional item",count:1}
    ]),
    SORORITAS
  );
  assert.equal(result.status,"unverifiable_wargear");
  assert.equal(result.expectedPoints,105);
  assert.equal(result.delta,null);
});

test("Sororitas historical update markers are retained separately and never alter costs", () => {
  const paragon = SORORITAS.entries.find(entry=>entry.name==="Paragon Warsuits");
  const castigator = SORORITAS.entries.find(entry=>entry.name==="Castigator");
  assert.deepEqual(paragon.changeMarkers,["▲","▼"]);
  assert.deepEqual(castigator.changeMarkers,["▲"]);

  const morvenn = auditAlnUnitPoints(unit("Morvenn Vahl",1,245),SORORITAS);
  assert.equal(morvenn.status,"verified_match");
  assert.equal(morvenn.expectedPoints,245);
});
