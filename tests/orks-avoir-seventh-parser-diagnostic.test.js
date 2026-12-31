const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname,"fixtures");

test("AVOIR seventh Orks source preserves its 2,000-point / 94-model ALN footer",()=>{
  const html=fs.readFileSync(
    path.join(FIXTURES,"aln-orks-avoir-2022892-v11.html"),
    "utf8"
  );
  const parsed=extractAlnListJson(html);
  assert.equal(parsed.points,2000);
  assert.equal(parsed.units.reduce((sum,unit)=>sum+unit.models,0),94);
  console.log("AVOIR_PARSER="+JSON.stringify({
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
      modelEquipment:unit.modelEquipment,
      enhancements:unit.enhancements,
      notes:unit.notes
    }))
  }));
});
