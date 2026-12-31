const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");

test("Zinzi seventh Orks V11 roster preserves its source totals, attached leaders and card rows", () => {
  const html = fs.readFileSync(
    path.join(FIXTURES, "aln-orks-zinzi-2095216-v11.html"),
    "utf8"
  );
  const parsed = extractAlnListJson(html);

  assert.match(parsed.title, /Les Orks en V11/i);
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 17,
    "The 14-unit ALN footer excludes the three separately displayed attached leaders.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 54);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  const expectedCards = [
    "Ghazghkull Thraka",
    "Boss Dresseur sur Squigosaure",
    "Mek",
    "Mekadakka de gros mek",
    "Boyz Alpagueurs",
    "Chokboyz",
    "Kommandos",
    "Méganobz",
    "Nobz",
    "Boss de Guerre",
    "Groboss",
    "Motards de guerre",
    "Trike Morkitu",
    "Kopters d'la Mort",
    "Motoch'nill'",
    "Dred eud' la Mort",
    "Kanonnière"
  ];
  assert.deepEqual(parsed.units.map(unit => unit.name), expectedCards);

  const attachedWarboss = parsed.units.find(unit =>
    unit.name === "Boss de Guerre" && unit.roleLabel === "Meneur"
  );
  assert.ok(attachedWarboss);
  assert.equal(attachedWarboss.isLeader, true);

  const supportBoss = parsed.units.find(unit =>
    unit.name === "Groboss" && unit.roleLabel === "Appui"
  );
  assert.ok(supportBoss);
  assert.equal(supportBoss.isSupport, true);

  const attachedTrike = parsed.units.find(unit =>
    unit.name === "Trike Morkitu" && unit.roleLabel === "Meneur"
  );
  assert.ok(attachedTrike);
  assert.equal(attachedTrike.isLeader, true);

  const alpagueurs = parsed.units.find(unit => unit.name === "Boyz Alpagueurs");
  assert.ok(alpagueurs);
  assert.equal(alpagueurs.models, 10);
  assert.deepEqual(
    alpagueurs.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [
      { name: "Boyz Alpagueurs", count: 9 },
      { name: "Nob Alpagueur", count: 1 }
    ]
  );
  const nobEquipment = alpagueurs.modelEquipment.find(line => line.modelName === "Nob Alpagueur");
  assert.ok(nobEquipment);
  assert.deepEqual(
    nobEquipment.items.map(item => item.name).sort(),
    ["Kalibr'", "Sékateur énergétik'"].sort()
  );

  const motards = parsed.units.find(unit => unit.name === "Motards de guerre");
  assert.ok(motards);
  assert.equal(motards.models, 3);
  const bikerNob = motards.modelEquipment.find(line => line.modelName.trim() === "Boss Nob");
  assert.ok(bikerNob);
  assert.deepEqual(
    bikerNob.items.map(item => item.name).sort(),
    ["Double Kombi-rokette", "Kikoup' kustom"].sort()
  );
});
