const test = require("node:test");
const assert = require("node:assert/strict");
const {
  auditAlnUnitPoints,
  auditAlnRosterPoints
} = require("../points-audit");

const TITAN_REFERENCE = {
  schemaVersion: 1,
  edition: "Warhammer 40,000 11th Edition",
  publisher: "Games Workshop",
  document: "Munitorum Field Manual",
  documentVersion: "1.5",
  rulesUpdateVersion: "1.7",
  retrievedAt: "2026-12-27",
  sourceUrl: "https://40k-rules.warhammer-community.com/en/titan-legions",
  factionId: "titan-legions",
  factionName: "Titan Legions",
  entries: [
    {
      name: "Warhound Titan",
      aliases: ["[FW] Warhound Titan"],
      costs: [{ models: 1, points: 1100 }],
      unitCountCosts: [],
      wargearPricing: "included"
    },
    {
      name: "Warlord Titan",
      aliases: ["[FW] Warlord Titan"],
      costs: [{ models: 1, points: 3500 }],
      unitCountCosts: [],
      wargearPricing: "included"
    }
  ]
};

test("points audit verifies exact official unit costs and model counts", () => {
  const result = auditAlnUnitPoints({
    name: "[FW] Warhound Titan",
    models: 1,
    points: 1100,
    equipmentItems: []
  }, TITAN_REFERENCE);

  assert.equal(result.status, "verified_match");
  assert.equal(result.expectedPoints, 1100);
  assert.equal(result.actualPoints, 1100);
  assert.equal(result.reference.factionId, "titan-legions");
});

test("points audit reports a mismatch without silently correcting ALN", () => {
  const result = auditAlnUnitPoints({
    name: "[FW] Warlord Titan",
    models: 1,
    points: 3400,
    equipmentItems: []
  }, TITAN_REFERENCE);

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
    name: "Warhound Titan",
    models: 2,
    points: 2200,
    equipmentItems: []
  }, TITAN_REFERENCE);

  assert.equal(result.status, "unverifiable_model_count");
  assert.equal(result.expectedPoints, null);
});

test("roster audit resolves mixed-faction unit references independently", () => {
  const result = auditAlnRosterPoints([
    { name: "[FW] Warhound Titan", models: 1, points: 1100, factionKeywords: ["Titan Legions"] },
    { name: "[FW] Warhound Titan", models: 1, points: 1100, factionKeywords: ["Titanicus Traitoris"] },
    { name: "[FW] Warlord Titan", models: 1, points: 3500, factionKeywords: ["Titan Legions"] }
  ], [
    TITAN_REFERENCE,
    {
      ...TITAN_REFERENCE,
      factionId: "chaos-titan-legions",
      factionName: "Chaos Titan Legions",
      sourceUrl: "https://40k-rules.warhammer-community.com/en/chaos-titan-legions",
      entries: TITAN_REFERENCE.entries.map(entry => ({
        ...entry,
        name: entry.name === "Warhound Titan" ? "Chaos Warhound Titan" :
          entry.name === "Warlord Titan" ? "Chaos Warlord Titan" : entry.name,
        aliases: entry.aliases.map(name => name.replace("[FW] ", "[FW] Chaos "))
      }))
    }
  ], {
    factionForUnit: unit => unit.factionKeywords.includes("Titanicus Traitoris")
      ? "chaos-titan-legions"
      : "titan-legions"
  });

  assert.equal(result.summary.verifiedMatches, 3);
  assert.equal(result.summary.mismatches, 0);
  assert.equal(result.summary.unverifiable, 0);
  assert.equal(result.results.length, 3);
});
