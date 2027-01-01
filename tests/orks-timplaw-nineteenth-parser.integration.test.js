const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-timplaw-2082121-les-orks.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function hasNamedEquipment(unit, modelName, names) {
  return (unit.modelEquipment || []).some(line =>
    line.modelName.trim() === modelName &&
    names.every(name => line.items.some(item => item.name === name))
  );
}

test("Timplaw nineteenth Orks source preserves eighteen separate ALN cards, the 1,840-point section total and role labels", () => {
  const parsed = loadList();

  assert.equal(parsed.title, "Orks : Les Orks  [2000 points]");
  assert.equal(parsed.points, 1840,
    "The 2,000-point page heading must not replace the 1,840-point ALN section/footer total.");
  assert.equal(parsed.units.length, 18,
    "All physical ALN card rows, including attached leaders and support characters, remain separate selections.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 63);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));
  assert.ok(parsed.warnings.some(warning => /titre ALN annonce 2000 points/i.test(warning)));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Ghazghkull Thraka",
    "Boss de Guerre en Méga-armure",
    "Mekadakka de gros mek",
    "Boyz",
    "Boyz",
    "Groboss",
    "Boyz",
    "Boss de Guerre en Méga-armure",
    "Kamion",
    "Bizarboy",
    "Chokboyz",
    "Gretchins",
    "Médiko",
    "Méganobz",
    "Boyz sur Squigliers",
    "Motoch'nill'",
    "Dred eud' la Mort",
    "Kanonnière"
  ]);

  const boyz = parsed.units.filter(unit => unit.name === "Boyz");
  assert.equal(boyz.length, 3);
  assert.ok(boyz.every(unit => unit.models === 10));
  assert.deepEqual(
    boyz.map(unit => unit.modelBreakdown.map(model => ({ name: model.name.trim(), count: model.count }))),
    Array.from({ length: 3 }, () => [
      { name: "Boyz", count: 9 },
      { name: "Boss Nob", count: 1 }
    ]),
    "Each separate ten-model Boyz card preserves nine Boyz and its named Boss Nob."
  );
  assert.equal(boyz.filter(unit => unit.isWarlord).length, 1);
  assert.equal(boyz.filter(unit => unit.isWarlord)[0].warlordLabel, "Seigneur de Guerre");
  assert.ok(boyz.every(unit =>
    hasNamedEquipment(unit, "Boss Nob", ["Kombi-karbo", "Kikoup' kustom"])
  ), "All three Boss Nobs keep the source's Kombi-karbo and Kustom Choppa.");

  const megaArmourBosses = parsed.units.filter(unit =>
    unit.name === "Boss de Guerre en Méga-armure"
  );
  assert.equal(megaArmourBosses.length, 2);
  assert.equal(megaArmourBosses.filter(unit => unit.isLeader).length, 1,
    "The attached Meneur card stays distinct from the independent character card.");

  const supports = ["Groboss", "Bizarboy", "Médiko"].map(name =>
    parsed.units.find(unit => unit.name === name)
  );
  assert.ok(supports.every(unit => unit?.isSupport && unit.roleLabel === "Appui"));

  const chokboyz = parsed.units.find(unit => unit.name === "Chokboyz");
  assert.ok(chokboyz);
  assert.equal(chokboyz.models, 5);
  assert.deepEqual(
    chokboyz.modelBreakdown.map(model => ({ name: model.name.trim(), count: model.count })),
    [
      { name: "Chokboyz", count: 4 },
      { name: "Boss Nob", count: 1 }
    ]
  );
  assert.ok(hasNamedEquipment(chokboyz, "Boss Nob", ["Kalibr'", "Kikoup' kustom"]));

  const squighogBoyz = parsed.units.find(unit => unit.name === "Boyz sur Squigliers");
  assert.ok(squighogBoyz);
  assert.equal(squighogBoyz.models, 4);
  assert.deepEqual(
    squighogBoyz.modelBreakdown.map(model => ({ name: model.name.trim(), count: model.count })),
    [
      { name: "Boyz sur Squigliers", count: 3 },
      { name: "Nob sur Squig Krazeur", count: 1 }
    ]
  );
  assert.ok(hasNamedEquipment(squighogBoyz, "Nob sur Squig Krazeur", [
    "Kalibr'", "Gros kikoup'", "Gueule de Squig"
  ]));

  const meganobz = parsed.units.find(unit => unit.name === "Méganobz");
  assert.ok(meganobz);
  assert.equal(meganobz.models, 3);
  assert.equal(parsed.units.find(unit => unit.name === "Gretchins").models, 10);
});
