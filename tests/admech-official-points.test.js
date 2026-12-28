const test = require("node:test");
const assert = require("node:assert/strict");
const POINTS_DATA = require("../data/official-points/11e-2026-12-27.json");
const { auditAlnUnitPoints, auditAlnRosterPoints } = require("../points-audit");

const ADMECH = POINTS_DATA.references.find(item => item.factionId === "adeptus-mechanicus");

function unit(name, models, points, equipmentItems = []) {
  return { name, models, points, equipmentItems, factionId: "adeptus-mechanicus" };
}

test("Adeptus Mechanicus official v1.7 reference contains 34 unique structured unit entries", () => {
  assert.ok(ADMECH);
  assert.equal(ADMECH.documentVersion,"1.7");
  assert.equal(ADMECH.retrievedAt,"2026-12-28");
  assert.equal(ADMECH.sourceUrl,"https://40k-rules.warhammer-community.com/en/adeptus-mechanicus");
  assert.equal(ADMECH.catalogueId,"77b9-2f66-3f9b-5cf3");
  assert.equal(ADMECH.entries.length,34);
  assert.equal(new Set(ADMECH.entries.map(entry=>entry.name)).size,34);
  assert.ok(ADMECH.entries.every(entry=>
    Array.isArray(entry.costs) &&
    Array.isArray(entry.unitCountCosts) &&
    entry.costs.length+entry.unitCountCosts.length>0
  ));
  assert.equal(ADMECH.catalogueProvenance.release,"bsdata-v1.6.2");
  assert.equal(ADMECH.catalogueProvenance.rootFile,"Imperium - Adeptus Mechanicus");
});

test("Adeptus Mechanicus fixed model-count prices preserve published sizes", () => {
  const cases=[
    ["Archaeopter Fusilave",1,160],
    ["Archaeopter Stratoraptor",1,185],
    ["Archaeopter Transvector",1,145],
    ["Belisarius Cawl",1,245],
    ["Corpuscarii Electro-Priests",5,50],
    ["Corpuscarii Electro-Priests",10,100],
    ["Fulgurite Electro-Priests",5,55],
    ["Fulgurite Electro-Priests",10,110],
    ["Kataphron Breachers",6,260],
    ["Kataphron Destroyers",3,100],
    ["Sydonian Dragoons with Radium Jezzails",3,130],
    ["Sydonian Dragoons with Taser Lances",2,120],
    ["Thulia Ghuld",1,205]
  ];
  for (const [name,models,points] of cases) {
    const result=auditAlnUnitPoints(unit(name,models,points),ADMECH);
    assert.equal(result.status,"verified_match",name+" "+models);
    assert.equal(result.expectedPoints,points);
  }
});

test("Adeptus Mechanicus duplicate-unit ordinal bands retain their first and later prices", () => {
  const exterminators=auditAlnRosterPoints([
    unit("Hastarii Exterminators",5,90),
    unit("Hastarii Exterminators",5,90),
    unit("Hastarii Exterminators",5,105)
  ],[ADMECH]);
  assert.deepEqual(exterminators.results.map(item=>[
    item.unitOrdinal,item.expectedPoints,item.status
  ]),[
    [1,90,"verified_match"],
    [2,90,"verified_match"],
    [3,105,"verified_match"]
  ]);

  const fusiliers=auditAlnRosterPoints([
    unit("Hastarii Fusiliers",5,105),
    unit("Hastarii Fusiliers",5,105),
    unit("Hastarii Fusiliers",5,120)
  ],[ADMECH]);
  assert.deepEqual(fusiliers.results.map(item=>item.expectedPoints),[105,105,120]);

  const duneriders=auditAlnRosterPoints([
    unit("Skorpius Dunerider",1,75),
    unit("Skorpius Dunerider",1,75),
    unit("Skorpius Dunerider",1,75),
    unit("Skorpius Dunerider",1,85)
  ],[ADMECH]);
  assert.deepEqual(duneriders.results.map(item=>item.expectedPoints),[75,75,75,85]);
});

test("Adeptus Mechanicus duplicate tiers remain independent from model-count choices", () => {
  const ironstriders=auditAlnRosterPoints([
    unit("Ironstrider Ballistarii",1,85),
    unit("Ironstrider Ballistarii",2,170),
    unit("Ironstrider Ballistarii",3,265),
    unit("Ironstrider Ballistarii",1,100),
    unit("Ironstrider Ballistarii",2,185),
    unit("Ironstrider Ballistarii",3,280)
  ],[ADMECH]);
  assert.deepEqual(ironstriders.results.map(item=>[
    item.unitOrdinal,item.modelCount,item.expectedPoints
  ]),[
    [1,1,85],[2,2,170],[3,3,280],[4,1,100],[5,2,185],[6,3,280]
  ]);
  assert.ok(ironstriders.results.every(item=>item.status==="verified_match"));

  const firstBandThreeModels=auditAlnUnitPoints(
    unit("Ironstrider Ballistarii",3,265),
    ADMECH
  );
  assert.equal(firstBandThreeModels.status,"verified_match");
  assert.equal(firstBandThreeModels.expectedPoints,265);

  const sicarians=auditAlnRosterPoints([
    unit("Sicarian Infiltrators",5,75),
    unit("Sicarian Infiltrators",10,155),
    unit("Sicarian Infiltrators",5,85),
    unit("Sicarian Infiltrators",10,165)
  ],[ADMECH]);
  assert.deepEqual(sicarians.results.map(item=>item.expectedPoints),[75,155,85,165]);

  const kastelan=auditAlnRosterPoints([
    unit("Kastelan Robots",2,150),
    unit("Kastelan Robots",4,320),
    unit("Kastelan Robots",2,180),
    unit("Kastelan Robots",4,350)
  ],[ADMECH]);
  assert.deepEqual(kastelan.results.map(item=>item.expectedPoints),[150,320,180,350]);
});

test("source-backed French ALN Adeptus Mechanicus unit aliases resolve to official entries", () => {
  const cases=[
    ["Compilateur Cybernétique",1,20],
    ["Ferro-échassiers Ballistarii",1,85],
    ["Robots Kastelan",2,150],
    ["Brècheurs Kataphron",3,130],
    ["Destructeurs Kataphron",6,200],
    ["Onagre des Dunes",1,160],
    ["Infiltrateurs Sicariens",5,75],
    ["Patrouilleurs Skitarii",10,80],
    ["Rangers Skitarii",10,85],
    ["Désintégrateur Skorpius",1,170],
    ["Technoarchéologue",1,45],
    ["Technoprêtre Manipulus",1,60]
  ];
  for (const [name,models,points] of cases) {
    const result=auditAlnUnitPoints(unit(name,models,points),ADMECH);
    assert.equal(result.status,"verified_match",name);
    assert.equal(result.expectedPoints,points);
  }
});

test("the two separately priced Adeptus Mechanicus wargear options use exact surcharges", () => {
  const ironstrider=auditAlnUnitPoints(
    unit("Ironstrider Ballistarii",1,90,[{name:"Twin Cognis Lascannon",count:1}]),
    ADMECH
  );
  assert.equal(ironstrider.status,"verified_match");
  assert.equal(ironstrider.basePoints,85);
  assert.equal(ironstrider.wargearSurchargePoints,5);
  assert.equal(ironstrider.expectedPoints,90);

  const ferrumite=auditAlnUnitPoints(
    unit("Désintégrateur Skorpius",1,180,[{name:"Canon Ferrumite",count:1}]),
    ADMECH
  );
  assert.equal(ferrumite.status,"verified_match");
  assert.equal(ferrumite.basePoints,170);
  assert.equal(ferrumite.wargearSurchargePoints,10);
  assert.equal(ferrumite.expectedPoints,180);
});

test("Adeptus Mechanicus units with any unknown additional gear remain unverifiable", () => {
  const result=auditAlnUnitPoints(
    unit("Ironstrider Ballistarii",1,90,[
      {name:"Twin Cognis Lascannon",count:1},
      {name:"Unknown extra option",count:1}
    ]),
    ADMECH
  );
  assert.equal(result.status,"unverifiable_wargear");
  assert.equal(result.expectedPoints,85);
  assert.equal(result.delta,null);
});

test("Adeptus Mechanicus historical change markers are not applied to current published costs", () => {
  const cawl=ADMECH.entries.find(entry=>entry.name==="Belisarius Cawl");
  const iron=ADMECH.entries.find(entry=>entry.name==="Ironstrider Ballistarii");
  const vanguard=ADMECH.entries.find(entry=>entry.name==="Skitarii Vanguard");
  assert.ok(cawl.changeMarkers.includes("cost: ▲ (+25)"));
  assert.ok(iron.changeMarkers.includes("wargear: ▼ (-5)"));
  assert.ok(vanguard.changeMarkers.includes("cost: ▼ (-5)"));

  const result=auditAlnUnitPoints(unit("Belisarius Cawl",1,245),ADMECH);
  assert.equal(result.status,"verified_match");
  assert.equal(result.expectedPoints,245);
});
