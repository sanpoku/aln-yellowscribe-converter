const {
  resolveTopLevelEntry,
  resolveModelEntries,
  resolveUnitSelectionOptions,
  buildEquipmentProfilesByName,
  resolveAlnModelLoadout,
  matchModelEquipmentOptions,
  buildCatalogueEntryIndex,
  getConfiguredAlias
} = require("./catalogue-resolver");
const { getDefaultFactionAliases } = require("./faction-aliases");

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

  const suppliedSettings = plainRecord(config);
  const defaults = plainRecord(getDefaultFactionAliases(pack.rootCatalogue.name));
  // Built-in faction aliases provide verified French ALN vocabulary while
  // explicit caller configuration takes precedence over every default.
  const settings = {
    ...defaults,
    ...suppliedSettings,
    unitAliases: mergeRecords(defaults.unitAliases, suppliedSettings.unitAliases),
    modelAliases: mergeRecords(defaults.modelAliases, suppliedSettings.modelAliases),
    equipmentAliases: mergeRecords(defaults.equipmentAliases, suppliedSettings.equipmentAliases),
    equipmentProfileAliases: mergeRecords(defaults.equipmentProfileAliases, suppliedSettings.equipmentProfileAliases),
    enhancementAliases: mergeRecords(defaults.enhancementAliases, suppliedSettings.enhancementAliases),
    units: mergeRecords(defaults.units, suppliedSettings.units)
  };
  // Nested model/wargear links may target entries owned by the selected root
  // faction catalogue itself, so every resolver receives the complete pack.
  const catalogueContext = [
    pack.rootCatalogue,
    ...(pack.catalogues || []).filter(catalogue => catalogue.id !== pack.rootCatalogue.id)
  ];
  const catalogueEntryIndex = buildCatalogueEntryIndex(catalogueContext);
  const unitAliases = plainRecord(settings.unitAliases);
  const scopedUnits = plainRecord(settings.units);
  const resolvedUnits = [];
  const reports = [];
  const issues = [];

  for (const alnUnit of data.units) {
    const sourceName = String(alnUnit.sourceName || alnUnit.name || "").trim();
    const unitName = String(alnUnit.name || sourceName).trim();
    const configuredUnitAlias =
      getConfiguredAlias(unitAliases, sourceName) ??
      getConfiguredAlias(unitAliases, unitName);
    const catalogueUnitName = String(configuredUnitAlias ?? unitName).trim();
    const scoped = plainRecord(
      getConfiguredAlias(scopedUnits, sourceName) ??
      getConfiguredAlias(scopedUnits, unitName)
    );

    const resolvedEntry = resolveTopLevelEntry(
      pack.rootCatalogue,
      catalogueContext,
      catalogueUnitName,
      alnUnit,
      pack.topLevelCatalogues,
      catalogueEntryIndex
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

    const matchedCatalogueUnitName = resolvedEntry.name || catalogueUnitName;
    const models = resolveModelEntries(
      resolvedEntry.entryId,
      resolvedEntry.target,
      catalogueContext,
      catalogueEntryIndex
    );
    if (!models.length) {
      const issue = {
        code: "models_not_found",
        unit: unitName,
        catalogueUnitName: matchedCatalogueUnitName,
        message: "The catalogue entry contains no resolvable model selections."
      };
      issues.push(issue);
      reports.push({ unit: unitName, catalogueUnitName: matchedCatalogueUnitName, matched: true, ready: false, issues: [issue] });
      continue;
    }

    const modelAliases = mergeRecords(settings.modelAliases, scoped.modelAliases);
    const equipmentAliases = mergeRecords(settings.equipmentAliases, scoped.equipmentAliases);
    const equipmentProfileAliases = mergeRecords(
      settings.equipmentProfileAliases,
      scoped.equipmentProfileAliases
    );
    const equipmentProfilesByName = buildEquipmentProfilesByName(
      alnUnit,
      equipmentProfileAliases
    );
    const unitSelectionModel = resolvedEntry.target.type === "unit"
      ? resolveUnitSelectionOptions(
          resolvedEntry.entryId,
          resolvedEntry.target,
          catalogueContext,
          catalogueEntryIndex
        )
      : null;
    const unitEquipmentItems = [];
    const unitAssignmentIssues = [];
    const modelEquipmentItems = [];
    for (const item of alnUnit.equipmentItems || []) {
      if (!unitSelectionModel) {
        modelEquipmentItems.push(item);
        continue;
      }
      const unitMatch = matchModelEquipmentOptions(
        unitSelectionModel,
        [item],
        equipmentAliases,
        equipmentProfilesByName
      );
      const modelCandidates = models.filter(model => {
        const match = matchModelEquipmentOptions(
          model,
          [item],
          equipmentAliases,
          equipmentProfilesByName
        );
        return match.matches.length > 0 || match.ambiguous.length > 0;
      });
      const hasUnitCandidate = unitMatch.matches.length > 0 || unitMatch.ambiguous.length > 0;
      if (hasUnitCandidate && modelCandidates.length) {
        unitAssignmentIssues.push({
          name:item.name,
          candidateModels:modelCandidates.map(model => model.name),
          message:"This ALN equipment label matches both a unit-level catalogue option and one or more model-level options; its ownership cannot be inferred safely."
        });
      } else if (hasUnitCandidate) {
        unitEquipmentItems.push(item);
      } else {
        modelEquipmentItems.push(item);
      }
    }

    const modelAlnUnit = {
      ...alnUnit,
      equipmentItems:modelEquipmentItems
    };
    const loadout = resolveAlnModelLoadout(models, modelAlnUnit, {
      modelAliases,
      equipmentAliases,
      equipmentProfileAliases,
      equipmentCountMinimums: plainRecord(scoped.equipmentCountMinimums),
      unitEquipmentAssignments: plainRecord(scoped.unitEquipmentAssignments),
      modelCompositionAliases: plainRecord(scoped.modelCompositionAliases)
    });

    let unitSelectionLoadout = null;
    if (unitSelectionModel &&
        ((unitSelectionModel.directOptions || []).length ||
         (unitSelectionModel.selectionGroups || []).length)) {
      unitSelectionLoadout = resolveAlnModelLoadout([unitSelectionModel],{
        name:unitSelectionModel.name,
        models:1,
        modelBreakdown:[{name:unitSelectionModel.name,count:1,stats:null}],
        equipmentItems:unitEquipmentItems,
        modelEquipment:[],
        weapons:[]
      },{
        equipmentAliases,
        equipmentProfileAliases
      });
    }

    // Enhancements are selected through the catalogue too. Resolve each named
    // enhancement against the actual model options and accept it only when one
    // and only one model in the ALN unit can own that selection.
    const enhancementAliases = mergeRecords(settings.enhancementAliases, scoped.enhancementAliases);
    const enhancementWarnings = [];
    const unresolvedEnhancements = [];
    for (const rawEnhancement of alnUnit.enhancements || []) {
      const enhancementName = String(rawEnhancement || "").trim();
      if (!enhancementName) continue;

      const matchedModels = [];
      const ambiguousModels = [];
      for (const record of loadout.models) {
        const match = matchModelEquipmentOptions(
          record.model,
          [{ name: enhancementName, count: 1 }],
          enhancementAliases
        );
        if (match.matches.length === 1 && !match.unmatched.length && !match.ambiguous.length) {
          matchedModels.push({ record, option: match.matches[0].option });
        } else if (match.ambiguous.length) {
          ambiguousModels.push(record.model.name);
        }
      }

      if (matchedModels.length === 1 && ambiguousModels.length === 0) {
        const { record, option } = matchedModels[0];
        if (!record.selectedOptionIds.includes(option.entryId)) {
          record.selectedOptionIds.push(option.entryId);
          record.selectedOptionCounts[option.entryId] =
            (record.selectedOptionCounts[option.entryId] || 0) + 1;
        } else {
          enhancementWarnings.push({
            code: "duplicate_enhancement",
            unit: unitName,
            enhancement: enhancementName,
            model: record.model.name,
            message: "The enhancement is already selected through another ALN equipment field."
          });
        }
      } else if (matchedModels.length > 1 || ambiguousModels.length > 0) {
        unresolvedEnhancements.push(enhancementName);
        enhancementWarnings.push({
          code: "ambiguous_enhancement",
          unit: unitName,
          enhancement: enhancementName,
          candidateModels: [
            ...matchedModels.map(item => item.record.model.name),
            ...ambiguousModels
          ],
          message: "The enhancement matches more than one possible model or catalogue option."
        });
      } else {
        unresolvedEnhancements.push(enhancementName);
        enhancementWarnings.push({
          code: "unmatched_enhancement",
          unit: unitName,
          enhancement: enhancementName,
          message: "No model in this unit exposes a matching catalogue enhancement option."
        });
      }
    }

    loadout.unresolvedEnhancements = [...new Set(unresolvedEnhancements)];
    loadout.enhancementWarnings = enhancementWarnings;
    const unitIssues = [];
    const displayIssues = [...enhancementWarnings];
    if (unitAssignmentIssues.length) {
      unitIssues.push({
        code:"ambiguous_unit_equipment_assignment",
        unit:unitName,
        details:unitAssignmentIssues
      });
    }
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

    if (unitSelectionLoadout && !unitSelectionLoadout.ready) {
      unitIssues.push({
        code:"unit_level_catalogue_constraints_or_warnings",
        unit:unitName,
        details:[
          ...(unitSelectionLoadout.unresolvedModels || []),
          ...(unitSelectionLoadout.unmatchedEquipment || []),
          ...(unitSelectionLoadout.ambiguousEquipment || []),
          ...(unitSelectionLoadout.warnings || [])
        ]
      });
    }

    const optionNames = new Map();
    for (const model of models) {
      for (const [id, name] of collectOptionNames(model)) optionNames.set(id, name);
    }
    const unitOptionNames = unitSelectionModel
      ? collectOptionNames(unitSelectionModel)
      : new Map();
    const unitEquipmentReport = unitSelectionLoadout?.models?.[0]
      ? unitSelectionLoadout.models[0].selectedOptionIds.map(id => ({
          entryId:id,
          name:unitOptionNames.get(id) || id,
          count:unitSelectionLoadout.models[0].selectedOptionCounts[id] || 1
        }))
      : [];
    const modelReport = loadout.models.map(record => ({
      name: record.model.name,
      count: record.number,
      equipment: record.selectedOptionIds.map(id => ({
        entryId: id,
        name: optionNames.get(id) || id,
        count: record.selectedOptionCounts[id] || 1
      }))
    }));

    const ready = unitIssues.length === 0 &&
      loadout.ready &&
      (!unitSelectionLoadout || unitSelectionLoadout.ready);
    reports.push({
      unit: unitName,
      catalogueUnitName: matchedCatalogueUnitName,
      matched: true,
      ready,
      models: modelReport,
      unitEquipment:unitEquipmentReport,
      ...(Array.isArray(alnUnit.modelComponents) && alnUnit.modelComponents.length
        ? {
            modelComponents: alnUnit.modelComponents,
            listedPhysicalParts: alnUnit.listedPhysicalParts
          }
        : {}),
      enhancements: {
        importedAsCatalogueSelections: (alnUnit.enhancements || []).length - loadout.unresolvedEnhancements.length,
        preservedAsNotes: loadout.unresolvedEnhancements
      },
      warnings: enhancementWarnings,
      issues: [...displayIssues, ...unitIssues]
    });

    if (ready) {
      resolvedUnits.push({
        alnUnit,
        resolvedEntry,
        loadout,
        ...(unitSelectionLoadout ? {unitSelectionLoadout} : {})
      });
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
