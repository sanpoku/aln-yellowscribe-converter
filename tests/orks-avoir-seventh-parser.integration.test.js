const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname,"fixtures");

function equipmentNames(items) {
  return (items || []).map(item=>item.name).sort();
}

function equipmentCounts(items) {
  return Object.fromEntries((items||[]).map(item=>[item.name,item.count]));
}

function namedModelEquipment(unit,modelName) {
  const match=(unit.modelEquipment||[]).find(item=>item.modelName===modelName);
  assert.ok(match,"Missing named-model equipment block for "+modelName);
  return match;
}

test("AVOIR seventh Orks parser integration preserves its footer, repeated cards and attached model equipment",()=>{
  const html=fs.readFileSync(
    path.join(FIXTURES,"aln-orks-avoir-2022892-v11.html"),
    "utf8"
  );
  const parsed=extractAlnListJson(html);
  assert.equal(parsed.title,"Orks : 2000 V11 ork [2000 points]");
  assert.equal(parsed.points,2000);
  assert.equal(parsed.units.length,18);
  assert.equal(parsed.units.reduce((sum,unit)=>sum+unit.models,0),94);
  assert.ok(parsed.units.every(unit=>unit.factionKeywords.includes("Orks")));

  const counts=Object.fromEntries(
    [...new Set(parsed.units.map(unit=>unit.name))].map(name=>[
      name,parsed.units.filter(unit=>unit.name===name).length
    ])
  );
  assert.deepEqual(counts,{
    "Mek":1,
    "Boyz":3,
    "Ghazghkull Thraka":1,
    "Médiko":1,
    "Boyz Alpagueurs":1,
    "Boss Dresseur":1,
    "Kamion":1,
    "Gretchins avec Fouettard":1,
    "Méganobz":1,
    "Gros Mek en Méga-armure":1,
    "Pillards":1,
    "Gros Mek avec Kanon Shokk":1,
    "Kariol' Kitu":1,
    "Chariot d'guerre":1,
    "Dred eud' la Mort":1,
    "Kopters d'la Mort":1
  });

  const boyz=parsed.units.filter(unit=>unit.name==="Boyz");
  assert.deepEqual(
    boyz.map(unit=>({sourceName:unit.sourceName,models:unit.models,breakdown:unit.modelBreakdown.map(m=>({name:m.name,count:m.count}))})),
    [
      {sourceName:"Boyz (20)",models:20,breakdown:[{name:"Boyz",count:18},{name:"Boss Nob",count:2}]},
      {sourceName:"Boyz (10)",models:10,breakdown:[{name:"Boyz",count:9},{name:"Boss Nob",count:1}]},
      {sourceName:"Boyz (10)",models:10,breakdown:[{name:"Boyz",count:9},{name:"Boss Nob",count:1}]}
    ]
  );
  assert.deepEqual(equipmentCounts(namedModelEquipment(boyz[0],"Boss Nob").items),{
    "Kalibr'":2,
    "Arme kombinée":2,
    "Lance-rokettes kombiné":2,
    "Pince énergetik'":2
  });
  assert.equal(namedModelEquipment(boyz[0],"Boss Nob").modelCount,2);
  for(const unit of boyz.slice(1)) {
    assert.deepEqual(
      equipmentNames(namedModelEquipment(unit,"Boss Nob").items),
      ["Kalibr'","Arme kombinée","Lance-rokettes kombiné","Pince énergetik'"].sort()
    );
  }
  assert.equal(boyz[0].equipmentItems.find(item=>item.name==="Fling'")?.count,12);
  assert.equal(boyz[0].equipmentItems.find(item=>item.name==="Kalibr'")?.count,18);
  assert.equal(boyz[0].equipmentItems.find(item=>item.name==="Lance-rokettes")?.count,2);

  const ghaz=parsed.units.find(unit=>unit.name==="Ghazghkull Thraka");
  assert.equal(ghaz.models,2);
  assert.deepEqual(
    ghaz.modelBreakdown.map(model=>({name:model.name,count:model.count})),
    [{name:"Ghazghkull Thraka",count:1},{name:"Makari",count:1}]
  );
  assert.deepEqual(
    equipmentNames(namedModelEquipment(ghaz,"Makari").items),
    ["Kipik de Makari"]
  );

  const gretchins=parsed.units.find(unit=>unit.name==="Gretchins avec Fouettard");
  assert.equal(gretchins.models,11);
  assert.deepEqual(
    gretchins.modelBreakdown.map(model=>({name:model.name,count:model.count})),
    [{name:"Gretchins",count:10},{name:"Fouettard",count:1}]
  );
  assert.equal(gretchins.equipmentItems.find(item=>item.name==="Pétoire")?.count,9);
  assert.equal(gretchins.equipmentItems.find(item=>item.name==="Arme de corps à corps")?.count,9);
  assert.deepEqual(
    equipmentNames(namedModelEquipment(gretchins,"Fouettard").items),
    ["Kalibr'","Klak'grot"].sort()
  );

  const alpagueurs=parsed.units.find(unit=>unit.name==="Boyz Alpagueurs");
  assert.equal(alpagueurs.models,10);
  assert.deepEqual(
    alpagueurs.modelBreakdown.map(model=>({name:model.name,count:model.count})),
    [{name:"Boyz Alpagueurs",count:9},{name:"Nob Alpagueur",count:1}]
  );
  assert.deepEqual(
    equipmentNames(namedModelEquipment(alpagueurs,"Nob Alpagueur").items),
    ["Kalibr'","Sékateur énergétik'"].sort()
  );

  const pillards=parsed.units.find(unit=>unit.name==="Pillards");
  assert.equal(pillards.models,10);
  assert.deepEqual(
    pillards.modelBreakdown.map(model=>({name:model.name,count:model.count})),
    [{name:"Brikolo",count:1},{name:"Pillards",count:9}]
  );
  assert.deepEqual(
    equipmentCounts(namedModelEquipment(pillards,"Brikolo").items),
    {"Lance-rokettes":2,"Arme de corps à corps":1}
  );

  const dread=parsed.units.find(unit=>unit.name==="Dred eud' la Mort");
  assert.equal(dread.models,1);
  assert.equal(dread.equipmentItems.find(item=>item.name==="Karbonizeur")?.count,3);

  const meganobz=parsed.units.find(unit=>unit.name==="Méganobz");
  assert.equal(meganobz.models,6);
  assert.equal(meganobz.equipmentItems.find(item=>item.name==="Fling' kustom")?.count,6);
  assert.equal(meganobz.equipmentItems.find(item=>item.name==="Pince énergetik'")?.count,6);

  const deffkoptas=parsed.units.find(unit=>unit.name==="Kopters d'la Mort");
  assert.equal(deffkoptas.models,6);
  assert.equal(deffkoptas.equipmentItems.find(item=>item.name==="Kalibr'")?.count,6);
  assert.equal(deffkoptas.equipmentItems.find(item=>item.name==="Rokettes de kopter")?.count,6);
  assert.equal(deffkoptas.equipmentItems.find(item=>item.name==="Lames kitourn'")?.count,6);

  const kariol=parsed.units.find(unit=>unit.name==="Kariol' Kitu");
  assert.equal(kariol.models,1);
  assert.equal(kariol.equipmentItems.length,6);
  const wagon=parsed.units.find(unit=>unit.name==="Chariot d'guerre");
  assert.equal(wagon.models,1);
  assert.equal(wagon.equipmentItems.find(item=>item.name==="Gros fling'")?.count,4);
});
