const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

function issueDetails(report, code) {
  return (report?.issues || [])
    .filter(issue => issue.code === code)
    .flatMap(issue => issue.details || []);
}

test("Killmut Boyz keeps its 19+1 model split and refuses unresolved equipment and catalogue constraints", () => {
  const parsed = extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-killmut-2091670-v11.html"), "utf8")
  );
  const pack = parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });

  const result = resolveAlnCatalogueUnits(parsed, pack);
  const report = result.reports.find(item => item.unit === "Boyz");

  assert.ok(report, "The Killmut Boyz card should produce a resolver report.");
  assert.equal(report.catalogueUnitName, "Boyz");
  assert.equal(report.matched, true);
  assert.equal(report.ready, false);
  const modelTotals = new Map();
  for (const model of report.models) {
    modelTotals.set(model.name,(modelTotals.get(model.name) || 0) + model.count);
  }
  assert.deepEqual(
    [...modelTotals.entries()].sort((a,b) => a[0].localeCompare(b[0])),
    [["Boy",19],["Nob",1]]
  );

  const boyModels = report.models.filter(model => model.name === "Boy");
  const nob = report.models.find(model => model.name === "Nob");
  assert.equal(boyModels.length,2);
  assert.equal(nob?.count,1);
  const boyEquipment = new Map();
  for (const model of boyModels) {
    for (const item of model.equipment) {
      boyEquipment.set(item.name,(boyEquipment.get(item.name) || 0) + item.count);
    }
  }
  assert.deepEqual(
    [...boyEquipment.entries()].sort((a,b) => a[0].localeCompare(b[0])),
    [
      ["Choppa",19],
      ["Rokkit Launcha",2],
      ["Shoota",17],
      ["Slugga",19]
    ].sort((a,b) => a[0].localeCompare(b[0]))
  );
  assert.ok(nob.equipment.some(item => item.name === "Kombi-skorcha" && item.count === 1));
  assert.ok(nob.equipment.some(item => item.name === "Kustom Choppa" && item.count === 1));

  const unmatched = issueDetails(report, "unmatched_equipment");
  assert.ok(!unmatched.some(detail => detail.name === "Kombi-karbo"),
    "Kombi-karbo is now mapped only after its two source modes were verified against Kombi-skorcha.");
  assert.ok(!unmatched.some(detail => detail.name === "Lance-rokettes"),
    "The two exact Rokkit Launcha modes are now mapped to the ordinary Boy models.");

  const ambiguous = issueDetails(report, "ambiguous_equipment");
  const unitLevelFling = ambiguous.find(detail => detail.name === "Fling'");
  assert.ok(unitLevelFling, "The aggregate Fling' row should remain ambiguous between model types.");
  assert.equal(unitLevelFling.count, 17);
  assert.deepEqual(unitLevelFling.candidateModelNames.slice().sort(), ["Boy", "Nob"]);
  assert.ok(
    ambiguous.some(detail =>
      detail.modelName === "Nob" &&
      detail.sourceName === "Kikoup' kustom" &&
      detail.candidateEntryIds.length === 3
    )
  );
  assert.ok(
    ambiguous.some(detail =>
      detail.modelName === "Nob" &&
      detail.sourceName === "Pince énergetik'" &&
      detail.candidateEntryIds.length === 3
    )
  );

  const constraintDetails = issueDetails(report, "catalogue_constraints_or_warnings");
  assert.ok(
    constraintDetails.some(detail =>
      typeof detail === "string" &&
      /max 18 failed for Boy .*19 models/i.test(detail)
    ),
    "The catalogue's 18-Boy maximum must continue to block the 19-model source composition."
  );
  assert.equal(result.ready, false);
});
