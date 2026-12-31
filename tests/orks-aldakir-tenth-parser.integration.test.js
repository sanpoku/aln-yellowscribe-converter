const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");

test("Aldakir tenth Orks roster preserves source totals, all eighteen cards and vehicle compositions", () => {
  const html = fs.readFileSync(
    path.join(FIXTURES, "aln-orks-aldakir-1881676-v11.html"),
    "utf8"
  );
  const parsed = extractAlnListJson(html);

  assert.match(parsed.title, /Orks.*2000 points/i);
  assert.equal(parsed.points, 1840,
    "The 2,000-point page heading differs from the actual ALN footer.");
  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 103);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Boss de Guerre",
    "Boss de Guerre en Méga-armure",
    "Boss Dresseur sur Squigosaure",
    "Gros Mek avec Kanon Shokk",
    "Boyz",
    "Boyz",
    "Boyz",
    "Boyz Alpagueurs",
    "Kamion",
    "Chokboyz",
    "Kommandos",
    "Kram'Boyz",
    "Pillards",
    "Boyz sur Squigliers",
    "Boosta-Klasta Kustom",
    "Brikojets Mégach'nillés",
    "Dragsta Shokk",
    "Blitza-Bomba"
  ]);

  const boyzCards = parsed.units.filter(unit => unit.name === "Boyz");
  assert.deepEqual(boyzCards.map(unit => unit.models), [20, 10, 10]);
  assert.deepEqual(
    boyzCards.map(unit => unit.modelBreakdown.map(model => ({
      name: model.name, count: model.count
    }))),
    [
      [
        { name: "Boyz", count: 19 },
        { name: "Boss Nob", count: 1 }
      ],
      [
        { name: "Boyz", count: 9 },
        { name: "Boss Nob", count: 1 }
      ],
      [
        { name: "Boyz", count: 9 },
        { name: "Boss Nob", count: 1 }
      ]
    ]
  );
  assert.ok(boyzCards.every(unit =>
    unit.modelEquipment.some(line => line.modelName === "Boss Nob")
  ));
  const firstBossNob = boyzCards[0].modelEquipment.find(line => line.modelName === "Boss Nob");
  assert.deepEqual(
    firstBossNob.items.map(item => item.name).sort(),
    ["Arme kombinée", "Arme de corps à corps"].sort()
  );
  const thirdBossNob = boyzCards[2].modelEquipment.find(line => line.modelName === "Boss Nob");
  assert.deepEqual(
    thirdBossNob.items.map(item => item.name).sort(),
    ["Kalibr'", "Gros kikoup'"].sort()
  );

  const chokboyz = parsed.units.find(unit => unit.name === "Chokboyz");
  assert.equal(chokboyz.models, 10);
  assert.deepEqual(
    chokboyz.modelBreakdown.map(model => ({name:model.name,count:model.count})),
    [
      {name:"Chokboyz",count:9},
      {name:"Boss Nob",count:1}
    ]
  );
  const kommandos = parsed.units.find(unit => unit.name === "Kommandos");
  assert.equal(kommandos.models, 10);
  assert.deepEqual(
    kommandos.modelBreakdown.map(model => ({name:model.name,count:model.count})),
    [
      {name:"Kommandos",count:9},
      {name:"Boss Nob",count:1}
    ]
  );

  const kramBoyz = parsed.units.find(unit => unit.name === "Kram'Boyz");
  assert.equal(kramBoyz.models, 10);
  assert.ok(kramBoyz.equipmentItems.some(item => item.name === "Krameur" && item.count === 10));
  assert.ok(kramBoyz.equipmentItems.some(item => item.name === "Chalumeau" && item.count === 10));

  const pillards = parsed.units.find(unit => unit.name === "Pillards");
  assert.equal(pillards.models, 10);
  assert.ok(pillards.equipmentItems.some(item => item.name === "Fling' d'la mort" && item.count === 10));

  const squighogs = parsed.units.find(unit => unit.name === "Boyz sur Squigliers");
  assert.equal(squighogs.models, 4);
  assert.deepEqual(
    squighogs.modelBreakdown.map(model => ({name:model.name,count:model.count})),
    [
      {name:"Boyz sur Squigliers",count:3},
      {name:"Nob sur Squig Krazeur",count:1}
    ]
  );

  const newVehicles = [
    "Boosta-Klasta Kustom",
    "Brikojets Mégach'nillés",
    "Dragsta Shokk",
    "Blitza-Bomba"
  ];
  for (const name of newVehicles) {
    const unit = parsed.units.find(item => item.name === name);
    assert.ok(unit, "Missing source vehicle card " + name);
    assert.equal(unit.models, 1);
  }

  const blitza = parsed.units.find(unit => unit.name === "Blitza-Bomba");
  assert.equal(blitza.modelBreakdown[0].stats,null,
    "ALN does not publish a model statline for this aircraft; do not fabricate one.");
  assert.deepEqual(
    blitza.equipmentItems.map(item => ({name:item.name,count:item.count})),
    [
      {name:"Gros fling'",count:1},
      {name:"Super fling' jumelé",count:1},
      {name:"Coque blindée",count:1}
    ]
  );
});
