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
    fs.readFileSync(path.join(FIXTURES, "aln-orks-bilhobbit-v11.html"), "utf8")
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

function assertKeywordPairs(source, catalogue, pairs) {
  for (const [sourcePattern,cataloguePattern] of pairs) {
    assert.match(source.Keywords,sourcePattern);
    assert.match(catalogue.Keywords,cataloguePattern);
  }
}

function issueDetails(report, code) {
  return (report?.issues || [])
    .filter(issue => issue.code === code)
    .flatMap(issue => issue.details || []);
}

test("Bilhobbit Deffkopta shared wargear maps to exact catalogue profiles and the Rokkit Busta conflict stays explicit", () => {
  const aliases = getDefaultFactionAliases("Xenos - Orks");
  const config = aliases.units["Kopters d'la Mort"];
  assert.equal(config.equipmentAliases["Kalibr'"], "Slugga");
  assert.equal(config.equipmentAliases["Kikoup'"], "Choppas");
  assert.equal(config.equipmentAliases["Lames kitourn'"], "Spinnin' blades");
  assert.equal(config.equipmentAliases["Lance-rokettes"], undefined,
    "The source Busta profile must not be forced into the current Rokkit launcha option.");
  assert.equal(config.reportEquipmentProfileMismatches,true);

  const parsed = loadList();
  const unit = parsed.units.find(item => item.name === "Kopters d'la Mort");
  assert.ok(unit);
  assert.equal(unit.models,3);
  assert.deepEqual(
    unit.equipmentItems.map(item => ({name:item.name,count:item.count})).sort((a,b)=>a.name.localeCompare(b.name)),
    [
      {name:"Kalibr'",count:3},
      {name:"Kikoup'",count:3},
      {name:"Lames kitourn'",count:3},
      {name:"Lance-rokettes",count:3}
    ].sort((a,b)=>a.name.localeCompare(b.name))
  );

  const catalogueXml = fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8");
  const slugga = catalogueProfiles(extractEntry(catalogueXml,"752e-cd9b-4721-f0b0"),"Ranged Weapons")[0];
  const choppas = catalogueProfiles(extractEntry(catalogueXml,"7874-71ac-8a60-9d40"),"Melee Weapons")[0];
  const spinnin = catalogueProfiles(extractEntry(catalogueXml,"2575-9440-a8cf-1c50"),"Melee Weapons")[0];
  const rokkitLauncha = catalogueProfiles(extractEntry(catalogueXml,"80bc-5c89-4125-2253"),"Ranged Weapons");
  const blasta = rokkitLauncha.find(profile => profile.name === "➤ Rokkit launcha - Blasta");
  const busta = rokkitLauncha.find(profile => profile.name === "➤ Rokkit launcha - Busta");

  const kalibr = sourceWeapon(unit,"Kalibr'");
  assertProfileMatches(kalibr,slugga);
  assertKeywordPairs(kalibr,slugga,[
    [/Combat Rapproché/i,/Close-quarters/i],
    [/Touches Fatales.*Non-Monstre\/Véhicule/i,/Lethal Hits: non-Monster\/Vehicle/i]
  ]);

  const kikoup = sourceWeapon(unit,"Kikoup'");
  assertProfileMatches(kikoup,choppas);

  const blades = sourceWeapon(unit,"Lames kitourn'");
  assertProfileMatches(blades,spinnin);
  assertKeywordPairs(blades,spinnin,[
    [/Abattage 1/i,/Cleave 1/i],
    [/A Risque/i,/Hazardous/i]
  ]);

  const sourceBlasta = sourceWeapon(unit,"Lance-rokettes - Kiklat’");
  const sourceBusta = sourceWeapon(unit,"Lance-rokettes - Kikass");
  assertProfileMatches(sourceBlasta,blasta);
  assert.match(sourceBlasta.Keywords,/Déflagration 2/i);
  assert.match(blasta.Keywords,/Blast 2/i);
  assertProfileMatches(sourceBusta,busta);
  assert.ok(!/Touches Fatales|Lethal Hits/i.test(sourceBusta.Keywords || ""));
  assert.match(busta.Keywords,/Lethal Hits/i,
    "The current Deffkopta Rokkit Busta profile adds Lethal Hits absent from ALN.");
});

test("Bilhobbit Deffkoptas remain blocked until the source Rokkit Busta profile and parent bundle can be represented exactly", () => {
  const parsed = loadList();
  const resolution = resolveAlnCatalogueUnits(parsed,loadPack());
  const report = resolution.reports.find(item => item.unit === "Kopters d'la Mort");
  assert.ok(report);
  assert.equal(report.catalogueUnitName,"Deffkoptas");
  assert.equal(report.ready,false);

  const unmatched = issueDetails(report,"unmatched_equipment");
  assert.ok(unmatched.some(detail => detail.name === "Lance-rokettes"),
    "Do not map the source's two-mode Lance-rokettes to a catalogue option when one mode's keywords differ.");

  const ambiguous = issueDetails(report,"ambiguous_equipment");
  for (const name of ["Kalibr'","Kikoup'","Lames kitourn'"]) {
    const issue = ambiguous.find(detail => detail.sourceName === name);
    assert.ok(issue,"The shared Deffkopta parent choice remains ambiguous for " + name);
    assert.equal(issue.candidateEntryIds.length,2);
  }

  const modelEntry = extractEntry(
    fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8"),
    "8657-c118-605f-679a"
  );
  assert.match(modelEntry,/Choppas, Kustom mega-blasta, Slugga, Spinnin' blades/);
  assert.match(modelEntry,/Choppas, Rokkit launcha, Slugga, Spinnin' blades/);
  assert.equal(resolution.reports.filter(item => item.ready).length,12);
  assert.equal(resolution.reports.filter(item => !item.ready).length,3);
});
