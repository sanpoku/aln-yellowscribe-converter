const test = require("node:test");
const assert = require("node:assert/strict");
const {
  auditAlnUnitPoints,
  auditAlnRosterPoints
} = require("../points-audit");

const POINTS_DATA = require("../data/official-points/11e-2026-12-27.json");
const TITAN_REFERENCE = POINTS_DATA.references.find(item => item.factionId === "titan-legions");
const CHAOS_TITAN_REFERENCE = POINTS_DATA.references.find(item => item.factionId === "chaos-titan-legions");

test("points audit verifies exact official unit costs and model counts", () => {
  const result = auditAlnUnitPoints({
    name: "[FW] Warhound Titan",
    models: 1,
    points: 1100,
    equipmentItems: []
  }, CHAOS_TITAN_REFERENCE);

  assert.equal(result.status, "verified_match");
  assert.equal(result.expectedPoints, 1100);
  assert.equal(result.actualPoints, 1100);
  assert.equal(result.reference.factionId, "chaos-titan-legions");
});

test("points audit reports a mismatch without silently correcting ALN", () => {
  const result = auditAlnUnitPoints({
    name: "[FW] Warlord Titan",
    models: 1,
    points: 3400,
    equipmentItems: []
  }, CHAOS_TITAN_REFERENCE);

  assert.equal(result.status, "mismatch");
  assert.equal(result.expectedPoints, 3500);
  assert.equal(result.actualPoints, 3400);
  assert.equal(result.delta, -100);
});

test("points audit marks unknown units as unverifiable", () => {
  const result = auditAlnUnitPoints({
    name: "Unknown Titan",
    models: 1,
    points: 500,
    equipmentItems: []
  }, TITAN_REFERENCE);

  assert.equal(result.status, "unverifiable_missing_reference");
  assert.equal(result.expectedPoints, null);
});

test("points audit does not extrapolate unsupported model sizes", () => {
  const result = auditAlnUnitPoints({
    name: "[FW] Warhound Titan",
    models: 2,
    points: 2200,
    equipmentItems: []
  }, CHAOS_TITAN_REFERENCE);

  assert.equal(result.status, "unverifiable_model_count");
  assert.equal(result.expectedPoints, null);
});

test("roster audit resolves mixed-faction unit references independently", () => {
  const result = auditAlnRosterPoints([
    { name: "[FW] Warhound Titan", models: 1, points: 1100, factionKeywords: ["Titan Legions"] },
    { name: "[FW] Warhound Titan", models: 1, points: 1100, factionKeywords: ["Titanicus Traitoris"] },
    { name: "[FW] Warlord Titan", models: 1, points: 3500, factionKeywords: ["Titan Legions"] }
  ], [TITAN_REFERENCE, CHAOS_TITAN_REFERENCE], {
    factionForUnit: unit => unit.factionKeywords.includes("Titanicus Traitoris")
      ? "chaos-titan-legions"
      : "titan-legions"
  });

  assert.deepEqual(result.results.map(item => item.status), [
    "unverifiable_missing_reference",
    "verified_match",
    "unverifiable_missing_reference"
  ]);
  assert.equal(result.summary.verifiedMatches, 1);
  assert.equal(result.summary.mismatches, 0);
  assert.equal(result.summary.unverifiable, 2);
  assert.equal(result.summary.verifiedReferencePointsTotal, 1100);
  assert.equal(result.results.length, 3);
});

test("points audit applies duplicate-unit cost bands and refuses to extrapolate", () => {
  const reference = {
    ...CHAOS_TITAN_REFERENCE,
    entries: [{
      name: "Tiered Walker",
      costs: [],
      unitCountCosts: [
        { unitNumberFrom: 1, unitNumberTo: 2, models: 1, points: 100 },
        { unitNumberFrom: 3, unitNumberTo: 3, models: 1, points: 120 }
      ],
      wargearPricing: "included"
    }]
  };
  const third = auditAlnUnitPoints({
    name: "Tiered Walker", models: 1, points: 120, equipmentItems: []
  }, reference, { unitOrdinal: 3 });
  const fourth = auditAlnUnitPoints({
    name: "Tiered Walker", models: 1, points: 120, equipmentItems: []
  }, reference, { unitOrdinal: 4 });

  assert.equal(third.status, "verified_match");
  assert.equal(third.expectedPoints, 120);
  assert.equal(fourth.status, "unverifiable_unit_ordinal");
  assert.equal(fourth.expectedPoints, null);
});

test("points audit refuses to claim a match when paid wargear treatment is unknown", () => {
  const reference = {
    ...CHAOS_TITAN_REFERENCE,
    entries: [{
      name: "Unpriced Walker",
      costs: [{ models: 1, points: 100 }],
      unitCountCosts: []
    }]
  };
  const result = auditAlnUnitPoints({
    name: "Unpriced Walker",
    models: 1,
    points: 100,
    equipmentItems: [{ name: "Upgrade weapon", count: 1 }]
  }, reference);

  assert.equal(result.status, "unverifiable_wargear");
  assert.equal(result.delta, null);
});

test("points audit rejects missing ALN point values instead of coercing null to zero", () => {
  const result = auditAlnUnitPoints({
    name: "Warhound Titan",
    models: 1,
    points: null,
    equipmentItems: []
  }, CHAOS_TITAN_REFERENCE);

  assert.equal(result.status, "unverifiable_invalid_aln_points");
  assert.equal(result.actualPoints, null);
});

test("pinned Games Workshop Titan references contain only current v1.7 unit values", () => {
  const titanReferences = POINTS_DATA.references.filter(reference =>
    reference.factionId === "titan-legions" ||
    reference.factionId === "chaos-titan-legions"
  );
  const values = titanReferences.flatMap(reference =>
    reference.entries.map(entry => [
      reference.factionId,
      entry.name,
      entry.costs[0]?.models,
      entry.costs[0]?.points
    ])
  );

  assert.equal(values.length, 4);
  assert.deepEqual(values, [
    ["chaos-titan-legions", "Chaos Reaver Titan", 1, 2200],
    ["chaos-titan-legions", "Chaos Warbringer Nemesis Titan", 1, 2600],
    ["chaos-titan-legions", "Chaos Warhound Titan", 1, 1100],
    ["chaos-titan-legions", "Chaos Warlord Titan", 1, 3500]
  ]);
  assert.ok(titanReferences.every(reference =>
    reference.publisher === "Games Workshop" &&
    reference.document === "Munitorum Field Manual" &&
    reference.documentVersion === "1.7" &&
    reference.sourceUrl.startsWith("https://")
  ));
});

test("known faction without a pinned points page is reported as missing reference", () => {
  const result = auditAlnRosterPoints([
    { name: "Intercessor Squad", models: 5, points: 80, factionId: "space-marines" }
  ], [TITAN_REFERENCE]);

  assert.equal(result.results[0].status, "unverifiable_missing_reference");
  assert.equal(result.results[0].reference.factionId, "space-marines");
});

test("missing ALN points are not counted as zero in the roster total", () => {
  const result = auditAlnRosterPoints([
    { name: "Unknown Unit", models: 1, points: null, factionId: "space-marines" }
  ], [TITAN_REFERENCE]);

  assert.equal(result.results[0].actualPoints, null);
  assert.equal(result.summary.actualPointsTotal, 0);
});


test("points audit rejects blank and non-numeric ALN point values instead of coercing them to numbers", () => {
  for (const points of ["   ", true, false, [], {}]) {
    const result = auditAlnUnitPoints({
      name: "[FW] Warhound Titan",
      models: 1,
      points,
      equipmentItems: []
    }, CHAOS_TITAN_REFERENCE);
    assert.equal(result.status, "unverifiable_invalid_aln_points");
    assert.equal(result.actualPoints, null);
  }

  const paddedNumericValue = auditAlnUnitPoints({
    name: "[FW] Warhound Titan",
    models: " 1 ",
    points: " 1100 ",
    equipmentItems: []
  }, CHAOS_TITAN_REFERENCE);
  assert.equal(paddedNumericValue.status, "verified_match");
  assert.equal(paddedNumericValue.actualPoints, 1100);
});

test("roster audit does not report blank or non-numeric points as zero when the faction reference is missing", () => {
  const result = auditAlnRosterPoints([
    { name: "Unknown Unit", models: 1, points: "   ", factionId: "space-marines" },
    { name: "Unknown Unit", models: 1, points: true, factionId: "space-marines" }
  ], [TITAN_REFERENCE]);

  assert.deepEqual(result.results.map(item => item.actualPoints), [null, null]);
  assert.equal(result.summary.actualPointsTotal, 0);
});

test("roster audit rejects duplicate official references for the same faction", () => {
  assert.throws(() => auditAlnRosterPoints([], [
    CHAOS_TITAN_REFERENCE,
    { ...CHAOS_TITAN_REFERENCE, entries: [] }
  ]), /Duplicate official points reference/);
});
