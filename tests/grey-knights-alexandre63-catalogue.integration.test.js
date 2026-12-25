const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveTopLevelEntry, buildCatalogueEntryIndex, resolveModelEntries, buildEquipmentProfilesByName, matchModelEquipmentOptions, resolveAlnModelLoadout, getConfiguredAlias } = require("../catalogue-resolver");
const { normalizeCatalogueName: normalizeKey } = require("../catalogue-resolver");
const { resolveFactionCatalogue } = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");
const GREY_KNIGHTS = path.join(FIXTURES, "grey-knights-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-grey-knights-v11-alexandre63.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(GREY_KNIGHTS, "Imperium - Grey Knights.cat"),
    libraryXmls: [
      readFixture(GREY_KNIGHTS, "Imperium - Agents of the Imperium library subset.cat")
    ],
    gameSystemXml: readFixture(GREY_KNIGHTS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("Alexandre63 Grey Knights V11.2 roster preserves current totals and catalogue diagnostics", () => {
  const parsed = loadList();
  const pack = loadPack();
  const chapter = resolveFactionCatalogue("Adeptus Astartes", parsed.units);
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.title, "Grey Knights : V11.2 par Alexandre63");
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 12);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    45
  );
  assert.equal(pack.rootCatalogue.name, "Imperium - Grey Knights");
  assert.equal(pack.rootCatalogue.id, "50c4-3e83-fe54-97c4");
  assert.equal(chapter.id, "grey-knights");
  assert.equal(chapter.name, "Grey Knights");

  const catalogueContext = [pack.rootCatalogue, ...(pack.catalogues || [])];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const librarianSource = parsed.units.find(unit =>
    unit.name === "Archiviste de Confrérie"
  );
  const librarianEntry = resolveTopLevelEntry(
    pack.rootCatalogue,
    catalogueContext,
    "Brotherhood Librarian",
    librarianSource,
    pack.topLevelCatalogues,
    entryIndex
  );
  const librarianModels = librarianEntry
    ? resolveModelEntries(
        librarianEntry.entryId,librarianEntry.target,catalogueContext,entryIndex
      )
    : [];
  const librarianEquipmentAliases = {
    "Bolter Storm":"Storm bolter",
    "Vortex Funeste":"Vortex of Doom",
    "Arme de Force Nemesis":"Nemesis force weapon"
  };
  const librarianProfiles = buildEquipmentProfilesByName(librarianSource,{});
  const librarianDirectMatches = librarianSource?.equipmentItems.map(item=>{
    const result = matchModelEquipmentOptions(
      librarianModels[0],
      [item],
      librarianEquipmentAliases,
      librarianProfiles
    );
    const nameOnly = matchModelEquipmentOptions(
      librarianModels[0],
      [item],
      librarianEquipmentAliases,
      {}
    );
    return {
      sourceName:item.name,
      alias:getConfiguredAlias(librarianEquipmentAliases,item.name),
      profileEvidence:librarianProfiles[normalizeKey(item.name)] || null,
      selectedOptionIds:result.selectedOptionIds,
      selectedOptionCounts:result.selectedOptionCounts,
      unmatched:result.unmatched,
      ambiguous:result.ambiguous,
      nameOnly:{
        selectedOptionIds:nameOnly.selectedOptionIds,
        unmatched:nameOnly.unmatched,
        ambiguous:nameOnly.ambiguous
      }
    };
  });
  const librarianDirectLoadout = librarianModels.length
    ? resolveAlnModelLoadout(librarianModels,librarianSource,{
        equipmentAliases:librarianEquipmentAliases
      })
    : null;
  function summarizeGroups(groups) {
    return (groups || []).map(group => ({
      name:group.name,
      entryGroupId:group.entryGroupId,
      constraints:(group.constraints || []).map(item=>({
        field:item.field,
        scope:item.scope,
        type:item.type,
        value:item.value
      })),
      options:(group.options || []).map(option => ({
        name:option.name,
        entryId:option.entryId,
        parentOptionName:option.parentOptionName,
        parentOptionId:option.parentOptionId,
        profiles:(option.profiles || []).map(profile=>profile.name)
      })),
      selectionGroups:summarizeGroups(group.selectionGroups)
    }));
  }
  console.log("GREY_KNIGHTS_ALEXANDRE63_LIBRARIAN_MODEL_DIAGNOSTIC",JSON.stringify({
    source:librarianSource && {
      name:librarianSource.name,
      sourceName:librarianSource.sourceName,
      modelBreakdown:librarianSource.modelBreakdown,
      modelEquipment:librarianSource.modelEquipment,
      equipmentItems:librarianSource.equipmentItems,
      weapons:librarianSource.weapons
    },
    catalogue:librarianEntry && {name:librarianEntry.name,type:librarianEntry.target.type,id:librarianEntry.target.id},
    directMatches:librarianDirectMatches,
    directLoadout:librarianDirectLoadout && {
      ready:librarianDirectLoadout.ready,
      unmatchedEquipment:librarianDirectLoadout.unmatchedEquipment,
      ambiguousEquipment:librarianDirectLoadout.ambiguousEquipment,
      models:librarianDirectLoadout.models?.map(record=>({
        name:record.model.name,
        number:record.number,
        selectedOptionCounts:record.selectedOptionCounts
      }))
    },
    models:librarianModels.map(model=>({
      name:model.name,
      entryId:model.entryId,
      directOptions:(model.directOptions || []).map(option=>({
        name:option.name,
        entryId:option.entryId,
        profiles:(option.profiles || []).map(profile=>profile.name)
      })),
      groups:summarizeGroups(model.selectionGroups)
    }))
  }));

  console.log("GREY_KNIGHTS_ALEXANDRE63_SOURCE_DIAGNOSTIC",JSON.stringify({
    points:parsed.points,
    cardCount:parsed.units.length,
    models:parsed.units.reduce((sum,unit)=>sum+unit.models,0),
    units:parsed.units.map(unit=>({
      name:unit.name,
      sourceName:unit.sourceName,
      models:unit.models,
      modelCounts:unit.modelCounts,
      points:unit.points,
      isLeader:unit.isLeader,
      isSupport:unit.isSupport,
      isWarlord:unit.isWarlord,
      factionKeywords:unit.factionKeywords,
      equipmentItems:unit.equipmentItems,
      modelBreakdown:unit.modelBreakdown,
      modelEquipment:unit.modelEquipment,
      enhancements:unit.enhancements,
      weapons:(unit.weapons||[]).map(weapon=>({
        name:weapon.name,
        Range:weapon.Range,
        A:weapon.A,
        BSWS:weapon.BSWS,
        S:weapon.S,
        AP:weapon.AP,
        D:weapon.D,
        Keywords:weapon.Keywords
      }))
    }))
  }));

  console.log("GREY_KNIGHTS_ALEXANDRE63_RESOLUTION_DIAGNOSTIC",JSON.stringify({
    ready:resolution.ready,
    resolvedCount:resolution.resolvedUnits.length,
    reports:resolution.reports.map(report=>({
      unit:report.unit,
      catalogueUnitName:report.catalogueUnitName,
      matched:report.matched,
      ready:report.ready,
      models:report.models,
      unitEquipment:report.unitEquipment,
      issues:report.issues?.map(issue=>({
        code:issue.code,
        message:issue.message,
        details:issue.details
      }))
    }))
  }));

  assert.equal(resolution.reports.length,12);
});
