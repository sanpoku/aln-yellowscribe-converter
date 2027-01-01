const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { getDefaultFactionAliases } = require("../faction-aliases");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-kaos-2073152-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

function extractEntry(xml, id) {
  const index = xml.indexOf('id="' + id + '"');
  assert.notEqual(index, -1, "Missing pinned catalogue entry " + id);
  const start = xml.lastIndexOf("<selectionEntry ", index);
  assert.ok(start >= 0);
  const token = /<\/?selectionEntry\b[^>]*>/g;
  token.lastIndex = start;
  let depth = 0;
  let match;
  let end = -1;
  while ((match = token.exec(xml))) {
    if (match[0].startsWith("</")) depth--;
    else if (!match[0].endsWith("/>")) depth++;
    if (depth === 0) {
      end = token.lastIndex;
      break;
    }
  }
  assert.ok(end > start);
  return xml.slice(start, end);
}

function catalogueProfiles(entryXml, typeName) {
  return [...entryXml.matchAll(/<profile\b([^>]*)>([\s\S]*?)<\/profile>/g)]
    .filter(match => match[1].match(/\btypeName="([^"]+)"/)?.[1] === typeName)
    .map(match => {
      const fields = Object.fromEntries([
        ...match[2].matchAll(/<characteristic name="([^"]+)"[^>]*>([\s\S]*?)<\/characteristic>/g)
      ].map(field => [field[1], field[2].replace(/<[^>]*>/g, "").trim()]));
      return {
        name:match[1].match(/\bname="([^"]+)"/)?.[1],
        ...fields
      };
    });
}

function sourceWeapon(unit, name) {
  const weapon = (unit?.weapons || []).find(item => item.name === name);
  assert.ok(weapon, "Missing ALN weapon profile " + name);
  return weapon;
}

function normalizeRange(value) {
  return String(value || "")
    .replace(/["\s]/g, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function normalizeHit(value) {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (["-","n/a","na","not applicable"].includes(normalized)) return "not-applicable";
  return normalized;
}

function assertProfileMatches(source, catalogue) {
  assert.equal(normalizeRange(source.Range), normalizeRange(catalogue.Range));
  assert.deepEqual(
    {
      A:source.A,
      Hit:normalizeHit(source.BSWS),
      S:source.S,
      AP:source.AP,
      D:source.D
    },
    {
      A:catalogue.A,
      Hit:normalizeHit(catalogue.BS ?? catalogue.WS),
      S:catalogue.S,
      AP:catalogue.AP,
      D:catalogue.D
    }
  );
}

function issueDetails(report, code) {
  return (report?.issues || [])
    .filter(issue => issue.code === code)
    .flatMap(issue => issue.details || []);
}

function totalModelCount(report, name) {
  return (report?.models || [])
    .filter(model => model.name === name)
    .reduce((sum,model) => sum + model.count,0);
}

test("Kaos fifth Orks roster resolves ten exact cards and preserves all five blocked cards", () => {
  const parsed = loadList();
  const resolution = resolveAlnCatalogueUnits(parsed,loadPack());

  assert.equal(parsed.points,1990);
  assert.equal(parsed.units.length,15);
  assert.equal(parsed.units.reduce((sum,unit) => sum + unit.models,0),73);
  assert.equal(resolution.reports.length,15);
  assert.equal(resolution.ready,false);
  assert.equal(resolution.reports.filter(report => report.ready).length,10);
  assert.equal(resolution.reports.filter(report => !report.ready).length,5);
  assert.equal(resolution.resolvedUnits.length,10);

  const expectedReady = [
    "Ghazghkull Thraka",
    "Boss Snikrot",
    "Wazdakka Gutsmek",
    "Boyz",
    "Boss de Guerre",
    "Kamion",
    "Chokboyz",
    "Frimeurs",
    "Gretchins",
    "Boss de Guerre en Méga-armure"
  ];
  const actualReady = resolution.reports
    .filter(report => report.ready)
    .map(report => report.unit);
  assert.deepEqual(actualReady,expectedReady);

  const expectedBlocked = [
    "Gros Mek",
    "Kommandos",
    "Méganobz",
    "Kopters d'la Mort",
    "Kopters d'la Mort"
  ];
  const actualBlocked = resolution.reports
    .filter(report => !report.ready)
    .map(report => report.unit);
  assert.deepEqual(actualBlocked,expectedBlocked);

  const deffkoptas = resolution.reports.filter(report => report.unit === "Kopters d'la Mort");
  assert.equal(deffkoptas.length,2);
  assert.ok(deffkoptas.every(report => report.catalogueUnitName === "Deffkoptas" && !report.ready));
});

test("Kaos Chokboyz aggregate Kalibr' is assigned only to the four Stormboy models", () => {
  const aliases = getDefaultFactionAliases("Xenos - Orks");
  const config = aliases.units["Chokboyz"];
  assert.equal(config.unitEquipmentAssignments["Kalibr'"],"Stormboy");

  const parsed = loadList();
  const unit = parsed.units.find(item => item.name === "Chokboyz");
  assert.ok(unit);
  assert.equal(unit.models,5);
  assert.ok(unit.modelBreakdown.some(row => row.name === "Chokboyz" && row.count === 4));
  assert.ok(unit.modelBreakdown.some(row => row.name === "Boss Nob" && row.count === 1));
  assert.equal(unit.equipmentItems.find(item => item.name === "Kalibr'")?.count,4);
  assert.equal(unit.equipmentItems.find(item => item.name === "Kikoup'")?.count,4);

  const namedNob = unit.modelEquipment.find(line => line.modelName === "Boss Nob");
  assert.ok(namedNob);
  assert.ok(namedNob.items.some(item => item.name === "Kalibr'"));
  assert.ok(namedNob.items.some(item => item.name === "Pince énergetik'"));

  const resolution = resolveAlnCatalogueUnits(parsed,loadPack());
  const report = resolution.reports.find(item => item.unit === "Chokboyz");
  assert.ok(report?.ready);
  assert.equal(report.catalogueUnitName,"Stormboyz");
  assert.equal(totalModelCount(report,"Stormboy"),4);
  assert.equal(totalModelCount(report,"Nob"),1);

  const stormboy = report.models.find(model => model.name === "Stormboy");
  const nob = report.models.find(model => model.name === "Nob");
  assert.ok(stormboy.equipment.some(item => item.name === "Slugga" && item.count === 4));
  assert.ok(stormboy.equipment.some(item => item.name === "Choppas" && item.count === 4));
  assert.ok(nob.equipment.some(item => item.name === "Slugga" && item.count === 1));
  assert.ok(nob.equipment.some(item => item.name === "Power Klaw" && item.count === 1));

  const catalogueXml = fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8");
  const slugga = catalogueProfiles(extractEntry(catalogueXml,"752e-cd9b-4721-f0b0"),"Ranged Weapons")[0];
  const choppas = catalogueProfiles(extractEntry(catalogueXml,"edb6-59c3-4f98-04c4"),"Melee Weapons")[0];
  assertProfileMatches(sourceWeapon(unit,"Kalibr'"),slugga);
  assertProfileMatches(sourceWeapon(unit,"Kikoup'"),choppas);
  assert.match(sourceWeapon(unit,"Kalibr'").Keywords,/Combat Rapproché/i);
  assert.match(slugga.Keywords,/Close-quarters/i);
});

test("Kaos preserves Warboss, Big Mek, Kommandos and Meganobz exact equipment blockers", () => {
  const parsed = loadList();
  const resolution = resolveAlnCatalogueUnits(parsed,loadPack());
  const get = name => resolution.reports.find(report => report.unit === name);

  const warboss = get("Boss de Guerre");
  assert.equal(warboss.ready,true,
    "The source Kombi-karbo profiles exactly match the two selectable Kombi-skorcha modes.");
  assert.ok(!issueDetails(warboss,"unmatched_equipment").some(item => item.name === "Kombi-karbo"));
  assert.ok(warboss.models.some(model =>
    model.equipment.some(item => item.name === "Kombi-skorcha" && item.count === 1)
  ));
  assert.ok(warboss.issues.some(issue =>
    issue.code === "unmatched_enhancement" &&
    issue.enhancement === "[Brigade Taktik'] Kommandant Kitu"
  ));
  assert.deepEqual(warboss.enhancements.preservedAsNotes,["[Brigade Taktik'] Kommandant Kitu"],
    "The unsupported enhancement is preserved as a note instead of being silently dropped.");

  const bigMek = get("Gros Mek");
  assert.equal(bigMek.ready,false);
  assert.ok(issueDetails(bigMek,"unmatched_equipment").some(item =>
    item.name === "Méga-klateur kustom"
  ));
  const bigMekSource = sourceWeapon(parsed.units.find(unit => unit.name === "Gros Mek"),"Méga-klateur kustom");
  const catalogueXml = fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8");
  const bigMekCatalogue = catalogueProfiles(
    extractEntry(catalogueXml,"ec6f-de04-4a4a-765b"),
    "Ranged Weapons"
  )[0];
  assert.equal(bigMekSource.Range,"24");
  assert.equal(bigMekSource.A,"3");
  assert.equal(bigMekSource.BSWS,"5+");
  assert.equal(bigMekSource.S,"9");
  assert.equal(bigMekSource.AP,"-2");
  assert.equal(bigMekSource.D,"D6");
  assert.equal(bigMekCatalogue.A,"3");
  assert.equal(bigMekCatalogue.BS,"4+");
  assert.equal(bigMekCatalogue.S,"9");
  assert.equal(bigMekCatalogue.AP,"-2");
  assert.equal(bigMekCatalogue.D,"3");

  const kommandos = get("Kommandos");
  assert.equal(kommandos.ready,false);
  assert.ok(!issueDetails(kommandos,"unmatched_equipment").some(item =>
    item.name === "Lance-rokettes"
  ),"The exact Lance-rokettes source profiles now match the pinned Kommandos option.");
  const ambiguities = issueDetails(kommandos,"ambiguous_equipment");
  assert.ok(ambiguities.some(item => item.sourceName === "Kalibr'"));
  assert.ok(!ambiguities.some(item => item.sourceName === "Kikoup'"),
    "The exact Choppas alias resolves the Kikoup' target; the remaining issue is bearer ambiguity for Kalibr'.");
  const constraints = issueDetails(kommandos,"catalogue_constraints_or_warnings");
  assert.ok(constraints.some(message =>
    typeof message === "string" &&
    /Cannot safely split Kommando/.test(message) &&
    /cross-group bearer allocation is not stated by the source/.test(message)
  ));

  const meganobz = get("Méganobz");
  assert.equal(meganobz.ready,false);
  assert.ok(issueDetails(meganobz,"unmatched_equipment").some(item =>
    item.name === "Paire de Diskeuz'"
  ));
  const sourceSaw = sourceWeapon(parsed.units.find(unit => unit.name === "Méganobz"),"Paire de Diskeuz'");
  const twinKillsaws = catalogueProfiles(
    extractEntry(catalogueXml,"4438-bd65-af5d-cb10"),
    "Melee Weapons"
  )[0];
  assert.equal(sourceSaw.A,"3");
  assert.equal(sourceSaw.BSWS,"4+");
  assert.equal(sourceSaw.S,"10");
  assert.equal(sourceSaw.AP,"-3");
  assert.equal(sourceSaw.D,"2");
  assert.equal(twinKillsaws.A,"3");
  assert.equal(twinKillsaws.WS,"4+");
  assert.equal(twinKillsaws.S,"10");
  assert.equal(twinKillsaws.AP,"-2");
  assert.equal(twinKillsaws.D,"3");
  assert.match(sourceSaw.Keywords,/Jumelé/i);
  assert.match(twinKillsaws.Keywords,/Twin-linked/i);
});

test("Kaos Deffkopta cards remain blocked rather than choosing an ambiguous parent bundle", () => {
  const parsed = loadList();
  const resolution = resolveAlnCatalogueUnits(parsed,loadPack());
  const deffkoptas = resolution.reports.filter(report => report.unit === "Kopters d'la Mort");

  assert.equal(deffkoptas.length,2);
  for (const report of deffkoptas) {
    assert.equal(report.ready,false);
    assert.ok(issueDetails(report,"unmatched_equipment").some(item =>
      item.name === "Lance-rokettes"
    ));
    const ambiguous = issueDetails(report,"ambiguous_equipment");
    for (const name of ["Kalibr'","Kikoup'","Lames kitourn'"]) {
      assert.ok(ambiguous.some(item => item.sourceName === name),
        "The competing parent bundles remain unresolved for " + name);
    }
  }
});
