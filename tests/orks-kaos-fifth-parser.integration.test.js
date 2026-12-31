const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");

test("Kaos fifth Orks V11 roster preserves its source totals, card rows and duplicated Deffkoptas", () => {
  const html = fs.readFileSync(
    path.join(FIXTURES, "aln-orks-kaos-2073152-v11.html"),
    "utf8"
  );
  const parsed = extractAlnListJson(html);

  assert.match(parsed.title,/The new waaagh!?v11/i);
  assert.equal(parsed.points,1990,
    "The 2,000-point title must not override the measured ALN footer.");
  assert.equal(parsed.units.length,15,
    "The 12-unit footer excludes attached leaders and the two separately displayed Deffkopta cards.");
  assert.equal(parsed.units.reduce((sum,unit) => sum + unit.models,0),73);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  const expectedCards = [
    ["Ghazghkull Thraka",1],
    ["Boss Snikrot",1],
    ["Wazdakka Gutsmek",1],
    ["Boyz",1],
    ["Boss de Guerre",1],
    ["Kamion",1],
    ["Chokboyz",1],
    ["Frimeurs",1],
    ["Gros Mek",1],
    ["Gretchins",1],
    ["Kommandos",1],
    ["Méganobz",1],
    ["Boss de Guerre en Méga-armure",1],
    ["Kopters d'la Mort",2]
  ];
  for (const [name,count] of expectedCards) {
    assert.equal(parsed.units.filter(unit => unit.name === name).length,count,name);
  }

  const boyz = parsed.units.find(unit => unit.name === "Boyz");
  assert.ok(boyz);
  assert.equal(boyz.models,20);
  assert.ok(boyz.modelBreakdown.some(model =>
    model.name === "Boyz" && model.count === 18
  ));
  assert.ok(boyz.modelBreakdown.some(model =>
    model.name === "Boss Nob" && model.count === 2
  ));
  const boyzNob = boyz.modelEquipment.find(line => line.modelName === "Boss Nob");
  assert.ok(boyzNob);
  assert.ok(boyzNob.items.some(item => item.name === "Kombi-karbo" && item.count === 2));
  assert.ok(boyzNob.items.some(item => item.name === "Pince énergetik'" && item.count === 2));

  const deffkoptas = parsed.units.filter(unit => unit.name === "Kopters d'la Mort");
  assert.deepEqual(deffkoptas.map(unit => unit.models),[3,3]);
  for (const unit of deffkoptas) {
    for (const name of ["Kalibr'","Lance-rokettes","Kikoup'","Lames kitourn'"]) {
      assert.ok(unit.equipmentItems.some(item => item.name === name && item.count === 3),
        name + " count must remain three on each source Deffkopta card.");
    }
  }
});
