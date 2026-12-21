const {
  resolveTopLevelEntry,
  resolveModelEntries,
  resolveAlnModelLoadout
} = require("./catalogue-resolver");

function plainRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function mergeRecords(...values) {
  return Object.assign({}, ...values.map(plainRecord));
}

function collectOptionNames(model) {
  const names = new Map();
  for (const option of model?.directOptions || []) names.set(option.entryId, option.name);
  function visit(groups) {
    for (const group of groups || []) {
      for (const option of group.options || []) names.set(option.entryId, option.name);
      visit(group.selectionGroups || []);
    }
  }
  visit(model?.selectionGroups || []);
  return names;
}

function resolveAlnCatalogueUnits(data, pack, config = {}) {
  if (!data || !Array.isArray(data.units) || data.units.length === 0) {
    throw new Error("The ALN list does not contain any units to resolve.");
  }
  if (!pack?.rootCatalogue || !Array.isArray(pack.catalogues) || !pack?.gameSystem) {
    throw new Error("A complete imported catalogue pack is required.");
  }

  const settings = plainRecord(config);
  const unitAliases = plainRecord(settings.unitAliases);
  const scopedUnits = plainRecord(settings.units);
  const resolvedUnits = [];
  const reports = [];
  const issues = [];

  for (const alnUnit of data.units) {
    const sourceName = String(alnUnit.sourceName || alnUnit.name || "").trim();
    const unitName = String(alnUnit.name || sourceName).trim();
    const catalogueUnitName = String(
      unitAliases[sourceName] || unitAliases[unitName] || unitName
    ).trim();
    const scoped = plainRecord(scopedUnits[sourceName] || scopedUnits[unitName]);

    const resolvedEntry = resolveTopLevelEntry(
      pack.rootCatalogue,
      pack.catalogues,
      catalogueUnitName
    );
    if (!resolvedEntry) {
      const issue = {
        code: "unit_not_found",
        unit: unitName,
        catalogueUnitName,
        message: "No unique top-level catalogue entry matches this ALN unit."
      };
      issues.push(issue);
      reports.push({ unit: unitName, catalogueUnitName, matched: false, issues: [issue] });
      continue;
    }

    const models = resolveModelEntries(
      resolvedEntry.entryId,
      resolvedEntry.target,
      pack.catalogues
    );
    if (!models.length) {
      const issue = {
        code: "models_not_found",
        unit: unitName,
        catalogueUnitName,
        message: "The catalogue entry contains no resolvable model selections."
      };
      issues.push(issue);
      reports.push({ unit: unitName, catalogueUnitName, matched: true, ready: false, issues: [issue] });
      continue;
    }

    const loadout = resolveAlnModelLoadout(models, alnUnit, {
      modelAliases: mergeRecords(settings.modelAliases, scoped.modelAliases),
      equipmentAliases: mergeRecords(settings.equipmentAliases, scoped.equipmentAliases),
      equipmentProfileAliases: mergeRecords(settings.equipmentProfileAliases, scoped.equipmentProfileAliases),
      unitEquipmentAssignments: plainRecord(scoped.unitEquipmentAssignments),
      modelCompositionAliases: plainRecord(scoped.modelCompositionAliases)
    });

    const unitIssues = [];
    if (!loadout.ready) {
      if (loadout.unresolvedModels.length) {
        unitIssues.push({
          code: "unresolved_models",
          unit: unitName,
          details: loadout.unresolvedModels
        });
      }
      if (loadout.unmatchedEquipment.length) {
        unitIssues.push({
          code: "unmatched_equipment",
          unit: unitName,
          details: loadout.unmatchedEquipment
        });
      }
      if (loadout.ambiguousEquipment.length) {
        unitIssues.push({
          code: "ambiguous_equipment",
          unit: unitName,
          details: loadout.ambiguousEquipment
        });
      }
      if (loadout.warnings.length) {
        unitIssues.push({
          code: "catalogue_constraints_or_warnings",
          unit: unitName,
          details: loadout.warnings
        });
      }
      if (!unitIssues.length) {
        unitIssues.push({
          code: "loadout_not_ready",
          unit: unitName,
          message: "The catalogue resolver did not mark this loadout as safe to export."
        });
      }
    }

    const enhancements = (alnUnit.enhancements || [])
      .map(value => String(value || "").trim())
      .filter(Boolean);
    if (enhancements.length) {
      unitIssues.push({
        code: "enhancements_not_supported",
        unit: unitName,
        details: enhancements,
        message: "Enhancements are retained from ALN but are not yet mapped to catalogue selections."
      });
    }

    const optionNames = new Map();
    for (const model of models) {
      for (const [id, name] of collectOptionNames(model)) optionNames.set(id, name);
    }
    const modelReport = loadout.models.map(record => ({
      name: record.model.name,
      count: record.number,
      equipment: record.selectedOptionIds.map(id => ({
        entryId: id,
        name: optionNames.get(id) || id,
        count: record.selectedOptionCounts[id] || 1
      }))
    }));

    const ready = unitIssues.length === 0 && loadout.ready;
    reports.push({
      unit: unitName,
      catalogueUnitName,
      matched: true,
      ready,
      models: modelReport,
      issues: unitIssues
    });

    if (ready) {
      resolvedUnits.push({ alnUnit, resolvedEntry, loadout });
    } else {
      issues.push(...unitIssues);
    }
  }

  return {
    ready: issues.length === 0 && resolvedUnits.length === data.units.length,
    resolvedUnits,
    reports,
    issues
  };
}

module.exports = { resolveAlnCatalogueUnits };
