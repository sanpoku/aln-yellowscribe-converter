const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");
const { resolveFactionCatalogue } = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");
const BLOOD_ANGELS = path.join(FIXTURES, "blood-angels-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-blood-angels-v11-peio.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(BLOOD_ANGELS, "Imperium - Blood Angels.cat"),
    supplementalCatalogueXmls: [
      readFixture(BLOOD_ANGELS, "Imperium - Space Marines shared subset.cat")
    ],
    gameSystemXml: readFixture(BLOOD_ANGELS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("Peio Blood Angels V11 source preserves its totals and diagnoses chapter catalogue coverage", () => {
  const parsed = loadList();
  const pack = loadPack();
  const chapter = resolveFactionCatalogue("Adeptus Astartes", parsed.units);
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.title, "Blood Angels : V11 par Peio");
  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.length, 14);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    49
  );
  assert.equal(pack.rootCatalogue.name, "Imperium - Adeptus Astartes - Blood Angels");
  assert.equal(pack.rootCatalogue.id, "4ef9-15ce-e3e6-36de");
  assert.equal(chapter.id, "blood-angels");
  assert.equal(chapter.name, "Blood Angels");



  assert.equal(resolution.reports.length,14);

  const readyNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.unit)
    .sort();
  assert.deepEqual(readyNames,[
    "[BA] Garde Sanguinienne",
    "[BA] Garde Sanguinienne",
    "[BA] Maître Archiviste Mephiston",
    "[BA] Prêtre Sanguinien",
    "[BA] Predator Baal",
    "[BA] Predator Baal",
    "Escouade Scout",
    "Escouade Scout"
  ].sort());
  assert.equal(resolution.ready,false);
  assert.equal(resolution.reports.filter(report => !report.ready).length,6);

  const reportFor = name => resolution.reports.find(report => report.unit === name);
  const issueDetails = name => (reportFor(name)?.issues || [])
    .flatMap(issue => issue.details || []);

  assert.ok(
    issueDetails("Escouade d'assaut Intercessor").some(detail =>
      typeof detail === "string" && detail.includes("Wargear 1")
    ),
    "the Assault Intercessor Sergeant's two melee choices must not bypass the catalogue max-one constraint"
  );
  assert.ok(
    reportFor("Capitaine à réacteur dorsal")?.issues.some(issue =>
      issue.code === "ambiguous_equipment"
    ),
    "the Captain with Jump Pack's plasma pistol / relic shield / thunder hammer combination must remain unresolved"
  );
  assert.ok(
    issueDetails("[BA] Commandeur Dante").some(detail =>
      detail.name === "Pistolet de Perdition"
    ),
    "Dante's source Perdition Pistol profile must not be accepted against the differing pinned catalogue profile"
  );
  assert.ok(
    issueDetails("[BA] Lemartes").some(detail =>
      detail.name === "Crozius de Sang"
    ),
    "Lemartes' source Crozius profile must not be accepted against the differing pinned catalogue profile"
  );
  assert.ok(
    issueDetails("[BA] Marines de la Compagnie de la Mort à réacteurs dorsaux")
      .some(detail => typeof detail === "string" &&
        detail.includes("multiple mutually exclusive equipment groups")),
    "Death Company pistol and melee totals must not be paired arbitrarily across independent model slots"
  );
  assert.ok(
    issueDetails("Escouade de Vétérans d'Avant-garde à réacteurs dorsaux").some(detail =>
      detail.name === "Pistolet à plasma"
    ),
    "the Vanguard Veteran Sergeant plasma pistol must remain blocked when its profile differs"
  );
});


test("Peio Blood Angels ROSZ export rejects the full roster but serializes its eight verified selections", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.length, 14);
  assert.equal(resolution.reports.length, 14);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 8);
  assert.equal(resolution.resolvedUnits.length, 8);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 6);

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title: parsed.title
    }),
    /toutes les cartes ALN/
  );

  const archive = await buildResolvedRosterArchive({
    pack,
    title: parsed.title,
    units: resolution.resolvedUnits
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  assert.match(archive.filename, /\.rosz$/);

  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  assert.equal(files[0].name, archive.filename.replace(/\.rosz$/i, ".ros"));

  const xml = await files[0].async("string");
  assert.ok(
    xml.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<roster '),
    "the ROS document must begin with a valid XML declaration and whitespace"
  );
  assert.match(xml, /battleScribeVersion="2\.03"/);
  assert.match(xml, /gameSystemId="sys-352e-adc2-7639-d610"/);

  const $ = cheerio.load(xml, { xmlMode: true });
  const forces = $("roster > forces > force");
  assert.equal(forces.length, 1);
  assert.equal(forces.attr("catalogueId"), "4ef9-15ce-e3e6-36de");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();
  assert.equal(exportedNames.length, 8);
  assert.deepEqual(exportedNames, expectedNames);
});


test("Tibz44 Blood Angels Vanguard Veterans allocate the named Sergeant and four standard model loadouts", async () => {
  const source = extractAlnListJson(
    readFixture(FIXTURES,"aln-blood-angels-vanguard-veterans-tibz44.html")
  );
  const candidates = source.units.filter(unit =>
    unit.name === "Escouade de Vétérans d'Avant-garde à réacteurs dorsaux"
  );
  assert.equal(candidates.length,1);
  const unit = candidates[0];
  assert.equal(unit.models,5);
  assert.deepEqual(
    unit.equipmentItems.map(item => [item.name,item.count]).sort((a,b) => a[0].localeCompare(b[0])),
    [
      ["Pistolet bolter Lourd",3],
      ["Pistolet à plasma",1],
      ["Arme énergétique de maître",4]
    ].sort((a,b) => a[0].localeCompare(b[0]))
  );
  assert.equal(unit.modelEquipment.length,1);
  assert.equal(unit.modelEquipment[0].modelName,"Sergent Vétéran d'Avant-garde");
  assert.deepEqual(
    unit.modelEquipment[0].items.map(item => [item.name,item.count]).sort((a,b) => a[0].localeCompare(b[0])),
    [
      ["Pistolet bolter Lourd",1],
      ["Lame relique",1]
    ].sort((a,b) => a[0].localeCompare(b[0]))
  );

  const focused = {
    ...source,
    title:"Tibz44 Blood Angels five-model Vanguard Veteran regression",
    units:[unit]
  };
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(focused,pack);
  assert.equal(
    resolution.ready,
    true,
    JSON.stringify({
      parsed:{
        equipment:unit.equipmentItems,
        modelEquipment:unit.modelEquipment,
        modelBreakdown:unit.modelBreakdown
      },
      reports:resolution.reports,
      issues:resolution.issues
    },null,2)
  );
  assert.equal(resolution.reports.length,1);
  assert.equal(resolution.reports[0].catalogueUnitName,"Vanguard Veteran Squad with Jump Packs");
  assert.equal(resolution.reports[0].ready,true);

  const archive = await buildResolvedRosterArchiveFromResolution({
    resolution,
    pack,
    title:focused.title
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length,1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml,{xmlMode:true});
  const squad = $("roster > forces > force > selections > selection")
    .filter((_,selection) => $(selection).attr("name") === "Vanguard Veteran Squad with Jump Packs");
  assert.equal(squad.length,1);

  const modelSelections = squad.children("selections").children("selection");
  const modelCounts = {};
  const equipmentCounts = {};
  for (const modelNode of modelSelections.toArray()) {
    const modelName = $(modelNode).attr("name");
    modelCounts[modelName] = (modelCounts[modelName] || 0) +
      Number($(modelNode).attr("number") || 1);
    const modelEquipment = {};
    $(modelNode).children("selections").children("selection").each((_,item) => {
      const itemName = $(item).attr("name");
      const count = Number($(item).attr("number") || 1);
      modelEquipment[itemName] = (modelEquipment[itemName] || 0) + count;
    });
    equipmentCounts[modelName] = {
      ...(equipmentCounts[modelName] || {}),
      ...Object.fromEntries(Object.entries(modelEquipment).map(([name,count]) => [
        name,(equipmentCounts[modelName]?.[name] || 0) + count
      ]))
    };
  }
  assert.deepEqual(modelCounts,{
    "Vanguard Veteran Sergeant":1,
    "Vanguard Veteran":4
  });
  assert.deepEqual(equipmentCounts,{
    "Vanguard Veteran Sergeant":{
      "Heavy Bolt Pistol":1,
      "Relic blade":1
    },
    "Vanguard Veteran":{
      "Heavy Bolt Pistol":3,
      "Plasma pistol":1,
      "Master-crafted power weapon":4
    }
  });
  assert.equal($("roster > costs").length,0);
  assert.equal($("selection > costs").length,0);
});
