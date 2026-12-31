const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname,"fixtures");

function equipmentNames(items) {
  return (items || []).map(item=>item.name).sort();
}

function namedModelEquipment(unit,modelName) {
  const line=(unit.modelEquipment||[]).find(item=>item.modelName===modelName);
  assert.ok(line,"Missing named-model equipment block for "+modelName);
  return line.items || [];
}

test("Gab0u51 sixth Orks V11 roster preserves its source totals and distinct repeated card rows",()=>{
  const html=fs.readFileSync(
    path.join(FIXTURES,"aln-orks-gabou51-2043253-v11.html"),
    "utf8"
  );
  const parsed=extractAlnListJson(html);

  assert.equal(parsed.title,"Orks : 2000 points v11 [2000 points]");
  assert.equal(parsed.points,2000);
  assert.equal(parsed.units.length,19);
  assert.equal(parsed.units.reduce((sum,unit)=>sum+unit.models,0),118);
  assert.ok(parsed.units.every(unit=>unit.factionKeywords.includes("Orks")));

  const counts=Object.fromEntries(
    [...new Set(parsed.units.map(unit=>unit.name))].map(name=>[
      name,parsed.units.filter(unit=>unit.name===name).length
    ])
  );
  assert.deepEqual(counts,{
    "Boss de Guerre en Méga-armure":1,
    "Bizarboy":1,
    "Médiko":2,
    "Boss de Guerre":2,
    "Boss Dresseur":1,
    "Nob Portétendar":1,
    "Boyz":3,
    "Boyz Alpagueurs":1,
    "Kamion":1,
    "Gretchins":1,
    "Kass'Tanks":1,
    "Méganobz":1,
    "Boyz sur Squigliers":1,
    "Chariot d'guerre":1,
    "Kopters d'la Mort":1
  });

  const boyz=parsed.units.filter(unit=>unit.name==="Boyz");
  assert.equal(boyz.length,3);
  assert.ok(boyz.every(unit=>unit.models===20));
  for(const unit of boyz) {
    assert.deepEqual(
      unit.modelBreakdown.map(model=>({name:model.name,count:model.count})),
      [{name:"Boyz",count:19},{name:"Boss Nob",count:1}]
    );
  }
  assert.deepEqual(
    equipmentNames(namedModelEquipment(boyz[0],"Boss Nob")),
    ["Fling' kustom","Gros kikoup'","Kalibr'"].sort()
  );
  assert.deepEqual(
    equipmentNames(namedModelEquipment(boyz[1],"Boss Nob")),
    ["Fling' kustom","Gros kikoup'"].sort()
  );
  assert.deepEqual(
    equipmentNames(namedModelEquipment(boyz[2],"Boss Nob")),
    ["Arme kombinée","Arme de corps à corps","Lance-rokettes kombiné"].sort()
  );
  assert.ok(boyz[0].equipmentItems.some(item=>item.name==="Fling'"&&item.count===19));
  assert.ok(boyz[1].equipmentItems.some(item=>item.name==="Lance-rokettes"&&item.count===1));
  assert.ok(boyz[2].equipmentItems.some(item=>item.name==="Gros fling'"&&item.count===2));

  const alpagueurs=parsed.units.find(unit=>unit.name==="Boyz Alpagueurs");
  assert.equal(alpagueurs.models,20);
  assert.deepEqual(
    alpagueurs.modelBreakdown.map(model=>({name:model.name,count:model.count})),
    [{name:"Boyz Alpagueurs",count:19},{name:"Nob Alpagueur",count:1}]
  );
  assert.deepEqual(
    equipmentNames(namedModelEquipment(alpagueurs,"Nob Alpagueur")),
    ["Kalibr'","Sékateur énergétik'"].sort()
  );

  const kassTanks=parsed.units.find(unit=>unit.name==="Kass'Tanks");
  assert.equal(kassTanks.models,6);
  assert.deepEqual(
    kassTanks.modelBreakdown.map(model=>({name:model.name,count:model.count})),
    [{name:"Kass'Tanks",count:5},{name:"Boss Nob",count:1}]
  );
  assert.deepEqual(
    equipmentNames(namedModelEquipment(kassTanks,"Boss Nob")),
    ["Pistolet à rokettes","Smash Hammer"].sort()
  );
  assert.equal(kassTanks.equipmentItems.find(item=>item.name==="Rokette Pulsa")?.count,1);

  const squighogs=parsed.units.find(unit=>unit.name==="Boyz sur Squigliers");
  assert.equal(squighogs.models,4);
  assert.deepEqual(
    squighogs.modelBreakdown.map(model=>({name:model.name,count:model.count})),
    [{name:"Boyz sur Squigliers",count:3},{name:"Nob sur Squig Krazeur",count:1}]
  );
  assert.deepEqual(
    equipmentNames(namedModelEquipment(squighogs,"Nob sur Squig Krazeur")),
    ["Gros kikoup'","Kalibr'","Mâchoires de Squiglier"].sort()
  );

  const deffkoptas=parsed.units.find(unit=>unit.name==="Kopters d'la Mort");
  assert.equal(deffkoptas.models,3);
  for(const name of ["Kalibr'","Rokettes de kopter","Lames kitourn'"]) {
    assert.equal(deffkoptas.equipmentItems.find(item=>item.name===name)?.count,3,name);
  }
});
