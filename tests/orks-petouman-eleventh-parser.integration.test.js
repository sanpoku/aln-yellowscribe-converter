const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname,"fixtures");

test("Petouman eleventh Orks roster preserves source totals, all seventeen cards and model compositions", () => {
  const html = fs.readFileSync(
    path.join(FIXTURES,"aln-orks-petouman-1956455-warhorde-2026.html"),
    "utf8"
  );
  const parsed = extractAlnListJson(html);

  assert.match(parsed.title,/Warhorde 2026/i);
  assert.equal(parsed.points,1995,
    "The 2,000-point page heading differs from the actual ALN footer.");
  assert.equal(parsed.units.length,17);
  assert.equal(parsed.units.reduce((sum,unit)=>sum+unit.models,0),109);
  assert.ok(parsed.units.every(unit=>unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit=>unit.name),[
    "Ghazghkull Thraka",
    "Boss de Guerre en Méga-armure",
    "Boss de Guerre",
    "Boss de Guerre",
    "Gros Mek",
    "Boyz",
    "Boyz",
    "Boyz",
    "Kamion",
    "Kamion",
    "Méganobz",
    "Nobz",
    "Nobz",
    "Frimeurs",
    "Kommandos",
    "Chokboyz",
    "Gretchins"
  ]);

  const ghaz = parsed.units.find(unit=>unit.name==="Ghazghkull Thraka");
  assert.equal(ghaz.models,2);
  assert.deepEqual(
    ghaz.modelBreakdown.map(model=>({name:model.name,count:model.count})),
    [
      {name:"Ghazghkull Thraka",count:1},
      {name:"Makari",count:1}
    ]
  );
  const makari = ghaz.modelEquipment.find(line=>line.modelName==="Makari");
  assert.ok(makari);
  assert.deepEqual(makari.items.map(item=>item.name),["Kipik de Makari"]);

  const boyzCards = parsed.units.filter(unit=>unit.name==="Boyz");
  assert.deepEqual(boyzCards.map(unit=>unit.models),[20,10,10]);
  assert.deepEqual(
    boyzCards.map(unit=>unit.modelBreakdown.map(model=>({name:model.name,count:model.count}))),
    [
      [
        {name:"Boyz",count:19},
        {name:"Boss Nob",count:1}
      ],
      [
        {name:"Boyz",count:9},
        {name:"Boss Nob",count:1}
      ],
      [
        {name:"Boyz",count:9},
        {name:"Boss Nob",count:1}
      ]
    ]
  );
  assert.ok(boyzCards.every(unit=>
    unit.modelEquipment.some(line=>line.modelName==="Boss Nob")
  ));
  const namedNobs = boyzCards.map(unit=>unit.modelEquipment.find(line=>line.modelName==="Boss Nob"));
  assert.deepEqual(
    namedNobs.map(line=>line.items.map(item=>item.name).sort()),
    [
      ["Kalibr'","Pince énergetik'"].sort(),
      ["Kalibr'","Gros kikoup'"].sort(),
      ["Kalibr'","Gros kikoup'"].sort()
    ]
  );

  const trukks=parsed.units.filter(unit=>unit.name==="Kamion");
  assert.equal(trukks.length,2);
  assert.ok(trukks.every(unit=>unit.models===1));
  assert.ok(trukks.every(unit=>
    ["Gros fling'","Roues kloutées","Boule kikass'"].every(name=>
      unit.equipmentItems.some(item=>item.name===name&&item.count===1)
    )
  ));

  const meganobz=parsed.units.find(unit=>unit.name==="Méganobz");
  assert.equal(meganobz.models,5);
  assert.ok(meganobz.equipmentItems.some(item=>item.name==="Fling' kustom"&&item.count===5));
  assert.ok(meganobz.equipmentItems.some(item=>item.name==="Diskeuz'"&&item.count===5));

  const nobz=parsed.units.filter(unit=>unit.name==="Nobz");
  assert.equal(nobz.length,2);
  assert.ok(nobz.every(unit=>unit.models===10));
  assert.ok(nobz.every(unit=>
    unit.equipmentItems.some(item=>item.name==="Kalibr'"&&item.count===1)&&
    unit.equipmentItems.some(item=>item.name==="Pince énergetik'"&&item.count===1)
  ));

  const frimeurs=parsed.units.find(unit=>unit.name==="Frimeurs");
  assert.equal(frimeurs.models,5);
  assert.ok(frimeurs.equipmentItems.some(item=>item.name==="Fling' de luxe"&&item.count===5));
  assert.ok(frimeurs.equipmentItems.some(item=>item.name==="Kikoup'"&&item.count===5));
  assert.ok(frimeurs.equipmentItems.some(item=>item.name==="Grot Bastos"&&item.count===1));

  const kommandos=parsed.units.find(unit=>unit.name==="Kommandos");
  assert.deepEqual(
    kommandos.modelBreakdown.map(model=>({name:model.name,count:model.count})),
    [
      {name:"Kommandos",count:9},
      {name:"Boss Nob",count:1}
    ]
  );
  assert.ok(kommandos.modelEquipment.some(line=>
    line.modelName==="Boss Nob"&&line.items.some(item=>item.name==="Pince énergetik'")
  ));

  const chokboyz=parsed.units.find(unit=>unit.name==="Chokboyz");
  assert.deepEqual(
    chokboyz.modelBreakdown.map(model=>({name:model.name,count:model.count})),
    [
      {name:"Chokboyz",count:9},
      {name:"Boss Nob",count:1}
    ]
  );

  const gretchins=parsed.units.find(unit=>unit.name==="Gretchins");
  assert.equal(gretchins.models,11);
  assert.deepEqual(
    gretchins.modelBreakdown.map(model=>({name:model.name,count:model.count})),
    [
      {name:"Gretchins",count:10},
      {name:"Fouettard",count:1}
    ]
  );
  const fouettard=gretchins.modelEquipment.find(line=>line.modelName==="Fouettard");
  assert.ok(fouettard);
  assert.deepEqual(
    fouettard.items.map(item=>item.name).sort(),
    ["Kalibr'","Klak'grot"].sort()
  );
});
