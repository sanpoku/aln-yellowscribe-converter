const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

const FIXTURES = path.join(__dirname,"fixtures");
const ORKS = path.join(FIXTURES,"orks-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES,"aln-orks-gabou51-2043253-v11.html"),"utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml:fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8"),
    gameSystemXml:fs.readFileSync(path.join(ORKS,"Warhammer 40,000.gst"),"utf8")
  });
}

test("Gab0u51 sixth Orks roster exposes resolver outcomes against the pinned catalogue",()=>{
  const parsed=loadList();
  const resolution=resolveAlnCatalogueUnits(parsed,loadPack());
  assert.equal(parsed.points,2000);
  assert.equal(parsed.units.length,19);
  assert.equal(resolution.reports.length,19);
  console.log("GABOU51_RESOLUTION="+JSON.stringify({
    ready:resolution.ready,
    readyCount:resolution.reports.filter(report=>report.ready).length,
    blockedCount:resolution.reports.filter(report=>!report.ready).length,
    reports:resolution.reports.map(report=>({
      unit:report.unit,
      catalogueUnitName:report.catalogueUnitName,
      ready:report.ready,
      models:report.models,
      issues:report.issues
    }))
  }));
});
