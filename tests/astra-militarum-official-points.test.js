const test = require("node:test");
const assert = require("node:assert/strict");
const POINTS_DATA = require("../data/official-points/11e-2026-12-27.json");
const { auditAlnUnitPoints, auditAlnRosterPoints } = require("../points-audit");

const ASTRA = POINTS_DATA.references.find(item => item.factionId === "astra-militarum");

function unit(name, models, points, equipmentItems = []) {
  return { name, models, points, equipmentItems, factionId: "astra-militarum" };
}

test("Astra Militarum official v1.7 reference contains all 72 unique published unit entries", () => {
  assert.ok(ASTRA);
  assert.equal(ASTRA.documentVersion,"1.7");
  assert.equal(ASTRA.retrievedAt,"2026-12-28");
  assert.equal(ASTRA.sourceUrl,"https://40k-rules.warhammer-community.com/en/astra-militarum");
  assert.equal(ASTRA.catalogueId,"b0ae-12a5-c84-ea45");
  assert.equal(ASTRA.entries.length,72);
  assert.equal(new Set(ASTRA.entries.map(entry=>entry.name)).size,72);
  assert.ok(ASTRA.entries.every(entry=>
    Array.isArray(entry.costs) &&
    Array.isArray(entry.unitCountCosts) &&
    entry.costs.length+entry.unitCountCosts.length>0
  ));
  assert.equal(ASTRA.catalogueProvenance.release,"bsdata-v1.6.2");
  assert.equal(ASTRA.catalogueProvenance.revision,"10602");
});

test("Astra Militarum fixed model-count bands match current published costs", () => {
  const cases=[
    ["Aegis Defence Line",1,145],
    ["Armoured Sentinels",1,65],
    ["Armoured Sentinels",2,120],
    ["Cadian Shock Troops",10,65],
    ["Cadian Shock Troops",20,130],
    ["Death Korps of Krieg",10,65],
    ["Gaunt's Ghosts",6,95],
    ["Ogryn Squad",6,120],
    ["Tempestus Scions",5,70],
    ["Tempestus Scions",10,150]
  ];
  for(const [name,models,points] of cases) {
    const result=auditAlnUnitPoints(unit(name,models,points),ASTRA);
    assert.equal(result.status,"verified_match",name+" "+models);
    assert.equal(result.expectedPoints,points);
  }
});

test("Astra Militarum duplicate unit ordinals use the right model-count tier", () => {
  const basilisk=auditAlnRosterPoints([
    unit("Basilisk",1,115),
    unit("Basilisk",1,115),
    unit("Basilisk",1,145)
  ],[ASTRA]);
  assert.deepEqual(basilisk.results.map(item=>[
    item.unitOrdinal,item.expectedPoints,item.status
  ]),[
    [1,115,"verified_match"],
    [2,115,"verified_match"],
    [3,145,"verified_match"]
  ]);

  const chimeras=auditAlnRosterPoints([
    unit("Chimera",1,75),
    unit("Chimera",1,75),
    unit("Chimera",1,75),
    unit("Chimera",1,85)
  ],[ASTRA]);
  assert.deepEqual(chimeras.results.map(item=>item.expectedPoints),[75,75,75,85]);

  const baneblades=auditAlnRosterPoints([
    unit("Baneblade",1,415),
    unit("Baneblade",1,450)
  ],[ASTRA]);
  assert.deepEqual(baneblades.results.map(item=>item.expectedPoints),[415,450]);
});

test("Astra Militarum mixed ordinal and model-count pricing is represented only once", () => {
  const roughRiders=auditAlnRosterPoints([
    unit("Attilan Rough Riders",5,60),
    unit("Attilan Rough Riders",10,120),
    unit("Attilan Rough Riders",5,65),
    unit("Attilan Rough Riders",10,125)
  ],[ASTRA]);
  assert.deepEqual(roughRiders.results.map(item=>[
    item.unitOrdinal,item.modelCount,item.expectedPoints
  ]),[
    [1,5,60],[2,10,120],[3,5,65],[4,10,125]
  ]);
  assert.ok(roughRiders.results.every(item=>item.status==="verified_match"));

  const bullgryn=auditAlnRosterPoints([
    unit("Bullgryn Squad",3,90),
    unit("Bullgryn Squad",6,200),
    unit("Bullgryn Squad",3,120),
    unit("Bullgryn Squad",6,230)
  ],[ASTRA]);
  assert.deepEqual(bullgryn.results.map(item=>item.expectedPoints),[90,200,120,230]);
});

test("Astra Militarum Leman Russ variants preserve first, second and third-plus tiers", () => {
  const tanks=auditAlnRosterPoints([
    unit("Leman Russ Eradicator",1,145),
    unit("Leman Russ Eradicator",1,145),
    unit("Leman Russ Eradicator",1,160),
    unit("Leman Russ Commander",1,180),
    unit("Leman Russ Commander",1,180),
    unit("Leman Russ Commander",1,195)
  ],[ASTRA]);
  assert.deepEqual(tanks.results.map(item=>[
    item.referenceUnit,item.unitOrdinal,item.expectedPoints,item.status
  ]),[
    ["Leman Russ Eradicator",1,145,"verified_match"],
    ["Leman Russ Eradicator",2,145,"verified_match"],
    ["Leman Russ Eradicator",3,160,"verified_match"],
    ["Leman Russ Commander",1,180,"verified_match"],
    ["Leman Russ Commander",2,180,"verified_match"],
    ["Leman Russ Commander",3,195,"verified_match"]
  ]);
});

test("source-backed French ALN Astra Militarum aliases resolve to official entries", () => {
  const cases=[
    ["Fantômes de Gaunt",6,95],
    ["Commandant de Leman Russ",1,180],
    ["Commandant de Rogal Dorn",1,275],
    ["Psyker Primaris",1,60],
    ["Taurox Primus",1,75],
    ["Troupes de Choc Cadiennes",10,65],
    ["Escouade d'état-major du Militarum Tempestus",5,90],
    ["Pupilles du Tempestus",5,70],
    ["Sapeurs de Krieg",5,65]
  ];
  for(const [name,models,points] of cases) {
    const result=auditAlnUnitPoints(unit(name,models,points),ASTRA);
    assert.equal(result.status,"verified_match",name);
    assert.equal(result.expectedPoints,points);
  }
});

test("all 27 separately priced Astra Militarum wargear options are retained and exact surcharges apply", () => {
  const priced=ASTRA.entries.flatMap(entry=>(entry.wargearCosts||[]).map(rule=>({entry:entry.name,rule})));
  assert.equal(priced.length,27);
  assert.equal(ASTRA.entries.filter(entry=>entry.wargearPricing==="separately_priced").length,10);

  const cases=[
    ["Field Ordnance Battery",2,90,[{name:"Bombast Field Gun",count:1}],100,10],
    ["Krieg Heavy Weapons Squad",4,70,[{name:"Krieg Heavy Flamer",count:2}],80,10],
    ["Leman Russ Battle Tank",1,160,[{name:"Multi-fuseur",count:1},{name:"Canon laser",count:1}],170,10],
    ["Leman Russ Commander",1,180,[{name:"Demolisher Battle Cannon",count:1},{name:"Multi-fuseur",count:1}],200,20],
    ["Leman Russ Punisher",1,130,[{name:"Plasma cannon",count:1}],135,5]
  ];
  for(const [name,models,base,equipmentItems,expected,surcharge] of cases) {
    const result=auditAlnUnitPoints(unit(name,models,expected,equipmentItems),ASTRA);
    assert.equal(result.status,"verified_match",name);
    assert.equal(result.basePoints,base,name);
    assert.equal(result.wargearSurchargePoints,surcharge,name);
    assert.equal(result.expectedPoints,expected,name);
    assert.equal(result.delta,0,name);
  }
});

test("Astra Militarum priced wargear stays unverifiable when any extra item is unclassified", () => {
  const result=auditAlnUnitPoints(
    unit("Leman Russ Battle Tank",1,165,[
      {name:"Lascannon",count:1},
      {name:"Unknown extra option",count:1}
    ]),
    ASTRA
  );
  assert.equal(result.status,"unverifiable_wargear");
  assert.equal(result.expectedPoints,160);
  assert.equal(result.delta,null);
});

test("Astra Militarum historical point markers are provenance only and do not alter costs", () => {
  const cadian=ASTRA.entries.find(entry=>entry.name==="Cadian Shock Troops");
  const yarrick=ASTRA.entries.find(entry=>entry.name==="Commissar Yarrick");
  const russ=ASTRA.entries.find(entry=>entry.name==="Rogal Dorn Battle Tank");
  assert.ok(cadian.changeMarkers.some(marker=>marker.includes("▼ (-5) on 10 models")));
  assert.ok(yarrick.changeMarkers.includes("▲ (+20)"));
  assert.ok(russ.changeMarkers.includes("▼ (-15) on all tiers"));

  const result=auditAlnUnitPoints(unit("Commissar Yarrick",1,130),ASTRA);
  assert.equal(result.status,"verified_match");
  assert.equal(result.expectedPoints,130);
});
