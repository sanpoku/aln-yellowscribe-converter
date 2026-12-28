const test = require("node:test");
const assert = require("node:assert/strict");
const POINTS_DATA = require("../data/official-points/11e-2026-12-27.json");
const { auditAlnUnitPoints, auditAlnRosterPoints } = require("../points-audit");

const CUSTODES = POINTS_DATA.references.find(item => item.factionId === "adeptus-custodes");

function unit(name, models, points, equipmentItems = []) {
  return { name, models, points, equipmentItems, factionId: "adeptus-custodes" };
}

test("Adeptus Custodes official v1.7 reference contains all 29 published unit entries", () => {
  assert.ok(CUSTODES);
  assert.equal(CUSTODES.documentVersion, "1.7");
  assert.equal(CUSTODES.retrievedAt, "2026-12-28");
  assert.equal(CUSTODES.catalogueId, "1f19-6509-d906-ca10");
  assert.equal(CUSTODES.entries.length, 29);
  assert.equal(new Set(CUSTODES.entries.map(entry => entry.name)).size, 29);
  assert.ok(CUSTODES.entries.every(entry =>
    Array.isArray(entry.costs) &&
    Array.isArray(entry.unitCountCosts) &&
    entry.costs.length + entry.unitCountCosts.length > 0
  ));
  assert.equal(CUSTODES.catalogueProvenance.release, "bsdata-v1.6.2");
});

test("Allarus Custodians use model-count and ordinal-specific official cost bands", () => {
  const result = auditAlnRosterPoints([
    unit("Allarus Custodians", 2, 180),
    unit("Allarus Custodians", 3, 270),
    unit("Allarus Custodians", 2, 210),
    unit("Allarus Custodians", 3, 300)
  ], [CUSTODES]);

  assert.deepEqual(result.results.map(item => [
    item.unitOrdinal,
    item.modelCount,
    item.expectedPoints,
    item.status
  ]), [
    [1, 2, 180, "verified_match"],
    [2, 3, 270, "verified_match"],
    [3, 2, 210, "verified_match"],
    [4, 3, 300, "verified_match"]
  ]);
  assert.equal(result.summary.verifiedMatches, 4);
  assert.equal(result.summary.mismatches, 0);
});

test("Custodian Guard and Sentinel Guard apply the 1st-to-3rd and 4th-plus unit bands", () => {
  const guard = auditAlnRosterPoints([
    unit("Custodian Guard Sodality", 3, 230),
    unit("Custodian Guard Sodality", 3, 230),
    unit("Custodian Guard Sodality", 3, 230),
    unit("Custodian Guard Sodality", 3, 260)
  ], [CUSTODES]);
  const sentinel = auditAlnRosterPoints([
    unit("Sentinel Guard Sodality", 3, 230),
    unit("Sentinel Guard Sodality", 3, 230),
    unit("Sentinel Guard Sodality", 3, 230),
    unit("Sentinel Guard Sodality", 3, 260)
  ], [CUSTODES]);

  assert.deepEqual(guard.results.map(item=>item.expectedPoints),[230,230,230,260]);
  assert.deepEqual(sentinel.results.map(item=>item.expectedPoints),[230,230,230,260]);
  assert.ok([...guard.results,...sentinel.results].every(item=>item.status==="verified_match"));
});

test("Anathema Psykana squad costs use the exact published model-count rows", () => {
  for (const [models,points] of [[4,45],[5,50],[9,80],[10,90]]) {
    const result = auditAlnUnitPoints(
      unit("Prosecutor Squad",models,points),
      CUSTODES
    );
    assert.equal(result.status,"verified_match");
    assert.equal(result.expectedPoints,points);
  }
  const invalidSize = auditAlnUnitPoints(
    unit("Prosecutor Squad",6,60),
    CUSTODES
  );
  assert.equal(invalidSize.status,"unverifiable_model_count");
});

test("Adeptus Custodes points-change arrows are not applied as additional cost modifiers", () => {
  const allarus = auditAlnUnitPoints(
    unit("Aquilon Terminators with Solarite Power Gauntlets",3,270),
    CUSTODES
  );
  const galatus = auditAlnUnitPoints(
    unit("Contemptor-Galatus Dreadnought",1,230),
    CUSTODES
  );

  assert.equal(allarus.status,"verified_match");
  assert.equal(allarus.expectedPoints,270);
  assert.equal(galatus.status,"verified_match");
  assert.equal(galatus.expectedPoints,230);
});

test("Shield-Captain Praesidium Shield surcharge is added only for an exact known equipment selection", () => {
  const entry = CUSTODES.entries.find(item=>item.name==="Shield-Captain");
  assert.deepEqual(entry.wargearCosts, [{
    name:"Praesidium Shield",
    aliases:["Bouclier praesidium","Bouclier Praesidium"],
    pointsPerItem:35,
    unit:"per shield"
  }]);

  const result = auditAlnUnitPoints(
    unit("Shield-Captain",1,215,[{name:"Bouclier praesidium",count:1}]),
    CUSTODES
  );
  assert.equal(result.status,"verified_match");
  assert.equal(result.basePoints,180);
  assert.equal(result.wargearSurchargePoints,35);
  assert.equal(result.expectedPoints,215);
  assert.equal(result.delta,0);

  const twoShields = auditAlnUnitPoints(
    unit("Shield-Captain",1,250,[{name:"Praesidium Shield",count:2}]),
    CUSTODES
  );
  assert.equal(twoShields.status,"verified_match");
  assert.equal(twoShields.wargearSurchargePoints,70);
  assert.equal(twoShields.expectedPoints,250);
});

test("Shield-Captain with an unrecognized additional equipment item remains unverifiable", () => {
  const result = auditAlnUnitPoints(
    unit("Shield-Captain",1,215,[
      {name:"Bouclier praesidium",count:1},
      {name:"Guardian spear",count:1}
    ]),
    CUSTODES
  );
  assert.equal(result.status,"unverifiable_wargear");
  assert.equal(result.expectedPoints,180);
  assert.equal(result.delta,null);
});
