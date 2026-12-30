const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = path.join(FIXTURES, "aln-orks-killmut-2091670-v11.html");

test("Killmut Orks ALN snapshot preserves its legacy card rows and mixed model counts", () => {
  const parsed = extractAlnListJson(fs.readFileSync(SOURCE, "utf8"));

  assert.match(parsed.title, /Orks\s*:\s*2000 v11 par Killmut/i);
  assert.equal(parsed.units.length, 18);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    59,
    "The 18 extracted card records represent the 59 models shown by the public ALN page."
  );
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  const boyz = parsed.units.find(unit => unit.name === "Boyz");
  assert.ok(boyz);
  assert.equal(boyz.models, 20);
  assert.deepEqual(
    boyz.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [
      { name: "Boyz", count: 19 },
      { name: "Boss Nob", count: 1 }
    ]
  );

  const attachedWarboss = parsed.units.find(unit =>
    unit.name === "Boss de Guerre" && unit.roleLabel === "Meneur"
  );
  assert.ok(attachedWarboss);
  assert.equal(attachedWarboss.isLeader, true);

  const supportNob = parsed.units.find(unit =>
    unit.name === "Nob Portétendar" && unit.roleLabel === "Appui"
  );
  assert.ok(supportNob);
  assert.equal(supportNob.isSupport, true);

  const repeatedMotards = parsed.units.filter(unit => unit.name === "Motards de guerre");
  const repeatedTrikes = parsed.units.filter(unit => unit.name === "Trike Morkitu");
  const repeatedMotochnills = parsed.units.filter(unit => unit.name === "Motoch'nill'");
  assert.equal(repeatedMotards.length, 2);
  assert.equal(repeatedTrikes.length, 2);
  assert.equal(repeatedMotochnills.length, 2);
  assert.ok(repeatedMotards.every(unit => unit.models === 3));
});
