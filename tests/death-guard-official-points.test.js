const test = require("node:test");
const assert = require("node:assert/strict");
const POINTS_DATA = require("../data/official-points/11e-2026-12-27.json");
const { auditAlnUnitPoints, auditAlnRosterPoints } = require("../points-audit");

const DEATH_GUARD = POINTS_DATA.references.find(item => item.factionId === "death-guard");

function unit(name, models, points, equipmentItems = []) {
  return { name, models, points, equipmentItems, factionId: "death-guard" };
}

test("Death Guard official v1.7 reference contains all 36 published unit entries", () => {
  assert.ok(DEATH_GUARD);
  assert.equal(DEATH_GUARD.documentVersion, "1.7");
  assert.equal(DEATH_GUARD.retrievedAt, "2026-12-28");
  assert.equal(DEATH_GUARD.catalogueId, "5108-f98-63c2-53cb");
  assert.equal(DEATH_GUARD.entries.length, 36);
  assert.equal(new Set(DEATH_GUARD.entries.map(entry => entry.name)).size, 36);
  assert.ok(DEATH_GUARD.entries.every(entry =>
    Array.isArray(entry.costs) &&
    Array.isArray(entry.unitCountCosts) &&
    entry.costs.length + entry.unitCountCosts.length > 0
  ));
  assert.equal(DEATH_GUARD.catalogueProvenance.release, "bsdata-v1.6.2");
});

test("Blightlord Terminators apply all three model sizes and the third-unit tier", () => {
  const result = auditAlnRosterPoints([
    unit("Terminators Rouillarques", 3, 115),
    unit("Blightlord Terminators", 5, 185),
    unit("Blightlord Terminators", 10, 420)
  ], [DEATH_GUARD]);

  assert.deepEqual(result.results.map(item => [
    item.unitOrdinal,
    item.modelCount,
    item.expectedPoints,
    item.status
  ]), [
    [1, 3, 115, "verified_match"],
    [2, 5, 185, "verified_match"],
    [3, 10, 420, "verified_match"]
  ]);
});

test("Chaos Rhino applies the first-three and fourth-plus unit bands", () => {
  const result = auditAlnRosterPoints([
    unit("Chaos Rhino", 1, 85),
    unit("Chaos Rhino", 1, 85),
    unit("Chaos Rhino", 1, 85),
    unit("Rhino du Chaos", 1, 95)
  ], [DEATH_GUARD]);

  assert.deepEqual(result.results.map(item => item.expectedPoints), [85,85,85,95]);
  assert.ok(result.results.every(item => item.status === "verified_match"));
});

test("Myphitic Blight-haulers preserve both model-count and ordinal pricing bands", () => {
  const result = auditAlnRosterPoints([
    unit("Myphitic Blight-haulers", 1, 105),
    unit("Myphitic Blight-haulers", 2, 190),
    unit("Myphitic Blight-haulers", 1, 115),
    unit("Myphitic Blight-haulers", 2, 200)
  ], [DEATH_GUARD]);

  assert.deepEqual(result.results.map(item => [
    item.unitOrdinal,item.modelCount,item.expectedPoints,item.status
  ]), [
    [1,1,105,"verified_match"],
    [2,2,190,"verified_match"],
    [3,1,115,"verified_match"],
    [4,2,200,"verified_match"]
  ]);
});

test("Defiler base cost uses the first-unit and second-plus pricing bands", () => {
  const result = auditAlnRosterPoints([
    unit("Defiler",1,300),
    unit("Profanateur",1,350)
  ], [DEATH_GUARD]);

  assert.deepEqual(result.results.map(item=>[
    item.expectedPoints,item.status,item.unitOrdinal
  ]),[
    [300,"verified_match",1],
    [350,"verified_match",2]
  ]);
});

test("Defiler adds only the exact separately priced weapon surcharges", () => {
  const heavyReaper = auditAlnUnitPoints(
    unit("Defiler",1,315,[{name:"Heavy Reaper Autocannon",count:1}]),
    DEATH_GUARD
  );
  const hades = auditAlnUnitPoints(
    unit("Defiler",1,310,[{name:"Hades Lascannon",count:1}]),
    DEATH_GUARD
  );

  assert.equal(heavyReaper.status,"verified_match");
  assert.equal(heavyReaper.basePoints,300);
  assert.equal(heavyReaper.wargearSurchargePoints,15);
  assert.equal(heavyReaper.expectedPoints,315);

  assert.equal(hades.status,"verified_match");
  assert.equal(hades.basePoints,300);
  assert.equal(hades.wargearSurchargePoints,10);
  assert.equal(hades.expectedPoints,310);
});

test("Defiler with any additional unpriced equipment stays unverifiable", () => {
  const result = auditAlnUnitPoints(
    unit("Defiler",1,315,[
      {name:"Heavy Reaper Autocannon",count:1},
      {name:"Unclassified additional weapon",count:1}
    ]),
    DEATH_GUARD
  );

  assert.equal(result.status,"unverifiable_wargear");
  assert.equal(result.basePoints,undefined);
  assert.equal(result.expectedPoints,300);
  assert.equal(result.delta,null);
});

test("Great Unclean One uses its separate third-plus duplicate cost", () => {
  const result = auditAlnRosterPoints([
    unit("Great Unclean One",1,255),
    unit("Great Unclean One",1,255),
    unit("Great Unclean One",1,270)
  ], [DEATH_GUARD]);

  assert.deepEqual(result.results.map(item=>item.expectedPoints),[255,255,270]);
  assert.ok(result.results.every(item=>item.status==="verified_match"));
});
