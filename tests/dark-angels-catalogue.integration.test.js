const test = require("node:test");
const assert = require("node:assert/strict");
const JSZip = require("jszip");
const cheerio = require("cheerio");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { buildResolvedRosterArchiveFromResolution } = require("../catalogue-roster-xml");
const { resolveFactionCatalogue } = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");
const DARK_ANGELS = path.join(FIXTURES, "dark-angels-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-dark-angels-amalia-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(DARK_ANGELS, "Imperium - Dark Angels.cat"),
    supplementalCatalogueXmls: [
      readFixture(DARK_ANGELS, "Imperium - Space Marines shared subset.cat")
    ],
    gameSystemXml: readFixture(DARK_ANGELS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

function modelRows($, unitSelection) {
  return unitSelection.children("selections")
    .children('selection[type="model"]')
    .map((_,node) => ({
      name:$(node).attr("name"),
      count:Number($(node).attr("number") || 1),
      node:$(node)
    }))
    .get();
}

test("Dark Angels ALN roster resolves all 13 cards and serializes the complete ROSZ archive", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const chapter = resolveFactionCatalogue("Adeptus Astartes", parsed.units);

  assert.equal(parsed.title, "Dark Angels : Dark ange par Amalia");
  assert.equal(parsed.points, 1965);
  assert.equal(parsed.units.length, 13);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    39
  );
  assert.equal(pack.rootCatalogue.name, "Imperium - Adeptus Astartes - Dark Angels");
  assert.equal(pack.rootCatalogue.id, "470a-6daa-9014-12df");
  assert.equal(chapter.id, "dark-angels");
  assert.equal(chapter.name, "Dark Angels");

  assert.equal(resolution.ready,true);
  assert.equal(resolution.reports.length,13);
  assert.equal(resolution.resolvedUnits.length,13);
  assert.ok(resolution.reports.every(report => report.matched && report.ready));

  const bladeguardReports = resolution.reports.filter(report =>
    report.unit === "Bladeguard Veteran Squad"
  );
  assert.equal(bladeguardReports.length,2);
  assert.ok(bladeguardReports.every(report => report.ready));
  assert.equal(
    bladeguardReports.filter(report =>
      (report.issues || []).some(issue => issue.code === "ambiguous_enhancement")
    ).length,
    1,
    "the second Bladeguard card may preserve an unmatched enhancement note without blocking its unit"
  );

  const archive = await buildResolvedRosterArchiveFromResolution({
    pack,
    title:parsed.title,
    resolution
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  assert.match(archive.filename,/\.rosz$/);

  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length,1);
  assert.equal(files[0].name,archive.filename.replace(/\.rosz$/i,".ros"));

  const xml = await files[0].async("string");
  assert.ok(
    xml.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<roster '),
    "the ROS document must begin with a valid XML declaration and whitespace"
  );
  assert.match(xml,/battleScribeVersion="2\.03"/);
  assert.match(xml,/gameSystemId="sys-352e-adc2-7639-d610"/);

  const $ = cheerio.load(xml,{xmlMode:true});
  const topLevelSelections = $("force > selections > selection");
  const unitNames = topLevelSelections.map((_,node)=>$(node).attr("name")).get();
  assert.equal(unitNames.length,13);
  assert.deepEqual(unitNames.slice().sort(),[
    "Apothecary",
    "Azrael",
    "Belial",
    "Bladeguard Ancient",
    "Bladeguard Veteran Squad",
    "Bladeguard Veteran Squad",
    "Chaplain",
    "Deathwing Knights",
    "Hellblaster Squad",
    "Intercessor Squad",
    "Intercessor Squad",
    "Lion El'Jonson",
    "Redemptor Dreadnought"
  ].sort());

  const allModelSelections = $('selection[type="model"]');
  const serializedModelTotal = allModelSelections.toArray().reduce(
    (sum,node)=>sum+Number($(node).attr("number") || 1),0
  );
  assert.equal(serializedModelTotal,39);

  const intercessors = topLevelSelections.filter((_,node)=>
    $(node).attr("name")==="Intercessor Squad"
  );
  assert.equal(intercessors.length,2);
  for(const [,node] of intercessors.toArray().entries()){
    const models=modelRows($,$(node));
    assert.deepEqual(models.map(model=>[model.name,model.count]).sort(),[
      ["Intercessor",4],
      ["Intercessor Sergeant",1]
    ].sort());
    assert.ok($(node).find('selection[name="Bolt Rifle"]').length>0);
    assert.ok($(node).find('selection[name="Bolt Pistol"]').length>0);
    assert.ok($(node).find('selection[name="Knives and Fists"]').length>0);
  }

  const bladeguards=topLevelSelections.filter((_,node)=>
    $(node).attr("name")==="Bladeguard Veteran Squad"
  );
  assert.equal(bladeguards.length,2);
  for(const [,node] of bladeguards.toArray().entries()){
    const models=modelRows($,$(node));
    assert.deepEqual(models.map(model=>[model.name,model.count]).sort(),[
      ["Bladeguard Veteran",5],
      ["Bladeguard Veteran Sergeant",1]
    ].sort());
    assert.ok($(node).find('selection[name="Heavy Bolt Pistol"]').length>0);
    assert.ok($(node).find('selection[name="Master-crafted Power Sword"]').length>0);
  }

  const hellblasters=topLevelSelections.filter((_,node)=>
    $(node).attr("name")==="Hellblaster Squad"
  );
  assert.equal(hellblasters.length,1);
  assert.deepEqual(
    modelRows($,hellblasters.first()).map(model=>[model.name,model.count]).sort(),
    [["Hellblaster",4],["Hellblaster Sergeant",1]].sort()
  );
  assert.ok(hellblasters.find('selection[name="Plasma Incinerator"]').length>0);

  const deathwing=topLevelSelections.filter((_,node)=>
    $(node).attr("name")==="Deathwing Knights"
  );
  assert.equal(deathwing.length,1);
  assert.deepEqual(
    modelRows($,deathwing.first()).map(model=>[model.name,model.count]).sort(),
    [["Deathwing Knights",4],["Knight Master",1]].sort()
  );
  assert.ok(deathwing.find('selection[name="Great weapon of the Unforgiven"]').length>0);

  const dreadnought=topLevelSelections.filter((_,node)=>
    $(node).attr("name")==="Redemptor Dreadnought"
  );
  assert.equal(dreadnought.length,1);
  for(const name of [
    "Heavy onslaught gatling cannon",
    "Storm Bolters",
    "Onslaught gatling cannon",
    "Icarus rocket pod",
    "Redemptor fist"
  ]) {
    assert.ok(dreadnought.find('selection[name="'+name+'"]').length>0,"missing Redemptor selection "+name);
  }

  for(const name of ["Lion El'Jonson","Azrael","Belial","Bladeguard Ancient","Apothecary","Chaplain"]) {
    assert.equal(topLevelSelections.filter((_,node)=>$(node).attr("name")===name).length,1);
  }
});
