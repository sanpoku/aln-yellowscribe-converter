const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

const FIXTURES = path.join(__dirname,"fixtures");
const ORKS = path.join(FIXTURES,"orks-11e");

test("AVOIR seventh Orks source exposes resolver outcomes against pinned catalogue",()=>{
  const parsed=extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES,"aln-orks-avoir-2022892-v11.html"),"utf8")
  );
  const pack=parseCataloguePack({
    rootXml:fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8"),
    gameSystemXml:fs.readFileSync(path.join(ORKS,"Warhammer 40,000.gst"),"utf8")
  });
  const resolution=resolveAlnCatalogueUnits(parsed,pack);
  assert.equal(parsed.units.length,18);
  assert.equal(parsed.units.reduce((sum,unit)=>sum+unit.models,0),94);
  assert.equal(resolution.reports.length,18);
  console.log("AVOIR_RESOLUTION="+JSON.stringify({
    ready:resolution.ready,
    readyCount:resolution.reports.filter(report=>report.ready).length,
    blockedCount:resolution.reports.filter(report=>!report.ready).length,
    reports:resolution.reports.map(report=>({
      unit:report.unit,
      sourceName:report.sourceName,
      catalogueUnitName:report.catalogueUnitName,
      ready:report.ready,
      models:report.models,
      issues:report.issues
    }))
  }));
});
