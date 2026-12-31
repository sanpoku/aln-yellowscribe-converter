const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname,"fixtures");

test("Gab0u51 sixth Orks V11 roster preserves its source totals and distinct repeated card rows",()=>{
  const html=fs.readFileSync(
    path.join(FIXTURES,"aln-orks-gabou51-2043253-v11.html"),
    "utf8"
  );
  const parsed=extractAlnListJson(html);
  console.log("GABOU51_PARSER="+JSON.stringify({
    title:parsed.title,
    points:parsed.points,
    unitCount:parsed.units.length,
    modelCount:parsed.units.reduce((sum,unit)=>sum+unit.models,0),
    units:parsed.units.map(unit=>({
      name:unit.name,
      sourceName:unit.sourceName,
      models:unit.models,
      modelBreakdown:unit.modelBreakdown,
      equipmentItems:unit.equipmentItems,
      modelEquipment:unit.modelEquipment
    }))
  }));
  assert.equal(parsed.points,2000);
  assert.equal(parsed.units.length,19);
  assert.equal(parsed.units.reduce((sum,unit)=>sum+unit.models,0),118);
});
