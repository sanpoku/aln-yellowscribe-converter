const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(
      path.join(FIXTURES, "aln-orks-bobshink-1929690-2000-points-v11.html"),
      "utf8"
    )
  );
}

test("BobShink thirteenth Orks roster preserves footer, eighteen cards and all seventy-three models", () => {
  const parsed = loadList();

  assert.match(parsed.title, /2000 POINTS \[2000 points\]/);
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 73);
  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Mozrog Skragbad",
    "Boss Dresseur",
    "Gros Mek en Méga-armure",
    "Mek",
    "Boyz",
    "Boyz",
    "Boyz Alpagueurs",
    "Boyz Alpagueurs",
    "Gretchins",
    "Méganobz",
    "Boyz sur Squigliers",
    "Kariol' Kichass'",
    "Boit'kitu",
    "Chariot d'guerre",
    "Dred eud' la Mort",
    "Dred eud' la Mort",
    "Gorkanaute",
    "Kopters d'la Mort"
  ]);

  const boyz = parsed.units.filter(unit => unit.name === "Boyz");
  assert.equal(boyz.length, 2);
  assert.ok(boyz.every(unit => unit.models === 10));
  assert.ok(boyz.every(unit =>
    unit.modelBreakdown.some(model => model.name === "Boyz" && model.count === 9)
  ));
  assert.ok(boyz.every(unit =>
    unit.modelBreakdown.some(model => model.name === "Boss Nob" && model.count === 1)
  ));
  assert.ok(boyz.every(unit =>
    unit.modelEquipment.some(line =>
      line.modelName === "Boss Nob" &&
      line.items.some(item => item.name === "Kalibr'") &&
      line.items.some(item => item.name === "Gros kikoup'")
    )
  ));

  const snaggaBoyz = parsed.units.filter(unit => unit.name === "Boyz Alpagueurs");
  assert.equal(snaggaBoyz.length, 2);
  assert.ok(snaggaBoyz.every(unit => unit.models === 10));
  assert.ok(snaggaBoyz.every(unit =>
    unit.modelBreakdown.some(model => model.name === "Boyz Alpagueurs" && model.count === 9)
  ));
  assert.ok(snaggaBoyz.every(unit =>
    unit.modelBreakdown.some(model => model.name === "Nob Alpagueur" && model.count === 1)
  ));
  assert.ok(snaggaBoyz.every(unit =>
    unit.modelEquipment.some(line =>
      line.modelName === "Nob Alpagueur" &&
      line.items.some(item => item.name === "Kalibr'") &&
      line.items.some(item => item.name === "Sékateur énergétik'")
    )
  ));

  const gretchins = parsed.units.find(unit => unit.name === "Gretchins");
  assert.ok(gretchins);
  assert.equal(gretchins.models, 11);
  assert.deepEqual(
    gretchins.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [
      { name: "Gretchins", count: 10 },
      { name: "Fouettard", count: 1 }
    ]
  );
  assert.ok(gretchins.modelEquipment.some(line =>
    line.modelName === "Fouettard" &&
    line.items.some(item => item.name === "Kalibr'") &&
    line.items.some(item => item.name === "Klak'grot")
  ));
  assert.ok(gretchins.equipmentItems.some(item =>
    item.name === "Pétoire grot" && item.count === 10
  ));
  assert.ok(gretchins.equipmentItems.some(item =>
    item.name === "Arme de corps à corps" && item.count === 10
  ));

  const squighogs = parsed.units.find(unit => unit.name === "Boyz sur Squigliers");
  assert.ok(squighogs);
  assert.equal(squighogs.models, 4);
  assert.deepEqual(
    squighogs.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [
      { name: "Boyz sur Squigliers", count: 3 },
      { name: "Nob sur Squig Krazeur", count: 1 }
    ]
  );
  assert.ok(squighogs.modelEquipment.some(line =>
    line.modelName === "Nob sur Squig Krazeur" &&
    line.items.some(item => item.name === "Kalibr'") &&
    line.items.some(item => item.name === "Gros kikoup'") &&
    line.items.some(item => item.name === "Mâchoires de Squiglier")
  ));

  const meganobz = parsed.units.find(unit => unit.name === "Méganobz");
  assert.ok(meganobz);
  assert.equal(meganobz.models, 3);
  assert.ok(meganobz.equipmentItems.some(item =>
    item.name === "Fling' kustom" && item.count === 3
  ));
  assert.ok(meganobz.equipmentItems.some(item =>
    item.name === "Pince énergetik'" && item.count === 3
  ));

  const kariol = parsed.units.find(unit => unit.name === "Kariol' Kichass'");
  assert.ok(kariol);
  assert.equal(kariol.models, 1);
  assert.deepEqual(
    kariol.equipmentItems.map(item => item.name).sort(),
    [
      "Kanon kipik'",
      "Lobeur Lourd",
      "Boyz bouchers",
      "Cornes et sabots sauvages",
      "Lames de scie"
    ].sort()
  );

  const dreads = parsed.units.filter(unit => unit.name === "Dred eud' la Mort");
  assert.equal(dreads.length, 2);
  assert.ok(dreads.every(unit => unit.models === 1));
  assert.ok(dreads.every(unit =>
    unit.equipmentItems.some(item => item.name === "Gros fling'" && item.count === 2) &&
    unit.equipmentItems.some(item => item.name === "Pince de dread" && item.count === 2) &&
    unit.equipmentItems.some(item => item.name === "Pieds kikraz’" && item.count === 1)
  ));

  const gorkanaut = parsed.units.find(unit => unit.name === "Gorkanaute");
  assert.ok(gorkanaut);
  assert.equal(gorkanaut.models, 1);
  assert.ok(gorkanaut.equipmentItems.some(item =>
    item.name === "Gros fling' jumelé" && item.count === 2
  ));
  assert.ok(gorkanaut.equipmentItems.some(item =>
    item.name === "Lance-rokettes" && item.count === 2
  ));
  assert.ok(gorkanaut.equipmentItems.some(item =>
    item.name === "Pince de Gork (ou peut-être de Mork)" && item.count === 1
  ));

  const kopters = parsed.units.find(unit => unit.name === "Kopters d'la Mort");
  assert.ok(kopters);
  assert.equal(kopters.models, 3);
  assert.ok(kopters.equipmentItems.some(item =>
    item.name === "Rokettes de kopter" && item.count === 3
  ));
  assert.ok(kopters.equipmentItems.some(item =>
    item.name === "Lames kitourn'" && item.count === 3
  ));
});
