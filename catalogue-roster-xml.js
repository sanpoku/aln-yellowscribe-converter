const crypto = require("crypto");
const {
  serializeResolvedModel,
  serializeResolvedOptions
} = require("./death-guard-xml");

const NS = "http://www.battlescribe.net/schema/rosterSchema";
const uid = () => crypto.randomUUID();
const esc = value => String(value ?? "")
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&apos;");

function renderProfile(profile, gameSystem) {
  const definition = gameSystem?.profileTypes?.[profile.typeName];
  const typeId = profile.typeId || definition?.id;
  if (!typeId) {
    throw new Error("Missing BattleScribe profile type ID for " + profile.typeName + ".");
  }
  const characteristics = Object.entries(profile.characteristics || {}).map(([name,value]) => {
    const characteristicTypeId =
      profile.characteristicTypeIds?.[name] || definition?.characteristics?.[name];
    if (!characteristicTypeId) {
      throw new Error("Missing characteristic type ID for " + profile.typeName + "." + name + ".");
    }
    return '<characteristic name="' + esc(name) + '" typeId="' + esc(characteristicTypeId) +
      '">' + esc(value) + '</characteristic>';
  }).join("");
  return '<profile id="' + esc(profile.id || uid()) + '" name="' + esc(profile.name) +
    '" hidden="false" typeId="' + esc(typeId) + '" typeName="' + esc(profile.typeName) +
    '" from="entry"><characteristics>' + characteristics + '</characteristics></profile>';
}

function renderAbilityName(name, gameSystem, description = "Description complète non fournie par la page ALN.") {
  const definition = gameSystem?.profileTypes?.Abilities;
  const typeId = definition?.id;
  const descriptionId = definition?.characteristics?.Description;
  if (!typeId || !descriptionId) {
    throw new Error("The .gst file does not define the Abilities profile type.");
  }
  return '<profile id="' + uid() + '" name="' + esc(name) + '" hidden="false" typeId="' +
    esc(typeId) + '" typeName="Abilities" from="entry"><characteristics><characteristic name="Description" typeId="' +
    esc(descriptionId) + '">' + esc(description) + '</characteristic></characteristics></profile>';
}


function buildAlnUnitProfile(modelRecord, gameSystem) {
  const hasCatalogueUnitProfile = (modelRecord.model.profiles || []).some(profile =>
    profile.typeName === "Unit"
  );
  if (hasCatalogueUnitProfile) return null;
  const stats = modelRecord.stats || {};
  const definition = gameSystem?.profileTypes?.Unit;
  if (!definition?.id) return null;

  const characteristics = {};
  const characteristicTypeIds = {};
  const add = (name,value) => {
    if (value === undefined || value === null || value === "") return;
    const typeId = definition.characteristics?.[name];
    if (!typeId) {
      throw new Error("The .gst file does not define Unit characteristic " + name + ".");
    }
    characteristics[name] = String(value);
    characteristicTypeIds[name] = typeId;
  };
  let move = stats.M;
  if (move !== undefined && move !== null && move !== "" && !/["”]$/.test(String(move))) {
    move = String(move) + '"';
  }
  const save = String(stats.SV || stats.Sv || "").split("/")[0];
  const invulnerable = String(stats.InvSv || stats.InSv || "").replace(/\+{2}$/,"+");
  add("M",move);
  add("T",stats.T);
  add("Sv",save);
  add("W",stats.W);
  add("LD",stats.LD);
  add("OC",stats.OC);
  add("InSv",invulnerable);
  if (!Object.keys(characteristics).length) return null;
  return {
    id:uid(),
    name:modelRecord.model.name,
    typeId:definition.id,
    typeName:"Unit",
    characteristics,
    characteristicTypeIds
  };
}

function renderCategories(categoryLinks, isWarlord, gameSystem) {
  const categories = [];
  const seen = new Set();
  for (const link of categoryLinks || []) {
    if (!link.targetId || seen.has(link.targetId)) continue;
    seen.add(link.targetId);
    categories.push({
      id:uid(),
      name:link.name || "Category",
      entryId:link.targetId,
      primary:link.primary === true
    });
  }
  if (isWarlord) {
    const warlord = (gameSystem?.categoryEntries || []).find(entry =>
      String(entry.name || "").trim().toLowerCase() === "warlord"
    );
    if (!warlord) throw new Error("The .gst file does not define a Warlord category.");
    if (!seen.has(warlord.id)) {
      categories.push({ id:uid(), name:warlord.name, entryId:warlord.id, primary:false });
    }
  }
  return categories.map(category =>
    '<category id="' + category.id + '" name="' + esc(category.name) + '" entryId="' +
    esc(category.entryId) + '" primary="' + (category.primary ? "true" : "false") + '"/>'
  ).join("");
}

function getUnitPointValue(unit) {
  const points = unit?.alnUnit?.points;
  if (points === undefined || points === null || points === "") return null;
  const value = Number(points);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error("ALN unit points must be a non-negative number.");
  }
  return value;
}

function renderCost(costType, points) {
  if (points === undefined || points === null) return "";
  const value = Number(points);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error("ALN unit points must be a non-negative number.");
  }
  if (!costType?.id || !costType?.name) {
    throw new Error("A valid game-system cost type is required when point data is included.");
  }
  return '<costs><cost name="' + esc(costType.name) + '" typeId="' +
    esc(costType.id) + '" value="' + value + '"/></costs>';
}

function renderResolvedUnit({ alnUnit, resolvedEntry, loadout, unitSelectionLoadout }, gameSystem, costType, includeCosts = true) {
  if (!alnUnit || !resolvedEntry?.entryId || !resolvedEntry?.target) {
    throw new Error("Each resolved ALN unit must include its parsed unit and catalogue entry.");
  }
  if (!loadout?.ready || (unitSelectionLoadout && !unitSelectionLoadout.ready)) {
    const unresolved = [
      ...(loadout?.unresolvedModels || []).map(x => x.sourceName || x.reason),
      ...(loadout?.unmatchedEquipment || []).map(x => x.name || x.modelName || x.reason),
      ...(loadout?.ambiguousEquipment || []).map(x => x.name || x.sourceName || "ambiguous equipment"),
      ...(loadout?.warnings || []),
      ...(unitSelectionLoadout?.unresolvedModels || []).map(x => x.sourceName || x.reason),
      ...(unitSelectionLoadout?.unmatchedEquipment || []).map(x => x.name || x.reason),
      ...(unitSelectionLoadout?.ambiguousEquipment || []).map(x => x.name || x.sourceName || "ambiguous unit equipment"),
      ...(unitSelectionLoadout?.warnings || [])
    ].filter(Boolean);
    throw new Error("Loadout is not safe to export for " + alnUnit.name + ": " + unresolved.join("; "));
  }
  const entry = resolvedEntry.target;
  const categories = renderCategories(entry.categoryLinks || [], alnUnit.isWarlord, gameSystem);
  const abilityProfiles = (alnUnit.abilities || []).map(name => renderAbilityName(name,gameSystem)).join("");
  const enhancementProfiles = (loadout.unresolvedEnhancements || []).map(name =>
    renderAbilityName(
      "Optimisation ALN : " + name,
      gameSystem,
      "Conservée depuis ALN comme note : cette optimisation n'est pas disponible comme sélection dans le catalogue BattleScribe utilisé par ArmyBridge."
    )
  ).join("");
  const componentProfiles = (alnUnit.modelComponents || []).map(component =>
    renderAbilityName(
      "Composant physique ALN : " + component.name,
      gameSystem,
      component.description ||
        "Composant physique associé à " + (component.attachedTo || alnUnit.name) +
        ". Il ne constitue pas une sélection de modèle indépendante dans le catalogue utilisé par ArmyBridge."
    )
  ).join("");
  const profileXml = (entry.profiles || []).map(profile => renderProfile(profile,gameSystem)).join("");
  const costs = includeCosts ? renderCost(costType,alnUnit.points) : "";

  if (entry.type === "model") {
    if (loadout.models.length !== 1) {
      throw new Error("A top-level model entry must resolve to exactly one model selection.");
    }
    const model = loadout.models[0];
    const fallbackUnitProfile = buildAlnUnitProfile(model,gameSystem);
    const hasCatalogueUnitProfile = (model.model.profiles || []).some(profile => profile.typeName === "Unit");
    if (!hasCatalogueUnitProfile && !fallbackUnitProfile) {
      throw new Error("No Unit characteristic profile is available for " + model.model.name + ".");
    }
    const modelXml = serializeResolvedModel(model.model,{
      number:model.number,
      selectedOptionIds:model.selectedOptionIds,
      selectedOptionCounts:model.selectedOptionCounts,
      renderProfile:profile => renderProfile(profile,gameSystem),
      extraProfiles:fallbackUnitProfile ? [fallbackUnitProfile] : []
    });
    const withAbilities = modelXml.replace(
      "</profiles>",
      abilityProfiles + enhancementProfiles + componentProfiles + "</profiles>"
    );
    // The model selection can contain nested equipment selections. A plain
    // replace("</selection>", ...) would insert unit categories and costs into
    // the first nested weapon selection. YellowScribe expects them on the
    // top-level model/unit selection, so insert before its final closing tag.
    const closingTagIndex = withAbilities.lastIndexOf("</selection>");
    if (closingTagIndex < 0) {
      throw new Error("Serialized top-level model selection is missing its closing tag.");
    }
    const modelCategoriesAndCosts =
      (categories ? "<categories>" + categories + "</categories>" : "") + costs;
    return withAbilities.slice(0,closingTagIndex) +
      modelCategoriesAndCosts + withAbilities.slice(closingTagIndex);
  }
  if (entry.type !== "unit") {
    throw new Error("Unsupported catalogue entry type for " + entry.name + ": " + entry.type);
  }
  if (!loadout.models.length) {
    throw new Error("No model selections were resolved for " + entry.name + ".");
  }
  const unitSelectionRecord = unitSelectionLoadout?.models?.[0] || null;
  const unitOptionSelections = unitSelectionRecord
    ? serializeResolvedOptions(unitSelectionRecord.model,{
        selectedOptionIds:unitSelectionRecord.selectedOptionIds,
        selectedOptionCounts:unitSelectionRecord.selectedOptionCounts,
        renderProfile:profile => renderProfile(profile,gameSystem)
      })
    : "";
  const modelSelections = loadout.models.map(model => {
    const fallbackUnitProfile = buildAlnUnitProfile(model,gameSystem);
    const hasCatalogueUnitProfile = (model.model.profiles || []).some(profile => profile.typeName === "Unit");
    if (!hasCatalogueUnitProfile && !fallbackUnitProfile) {
      throw new Error("No Unit characteristic profile is available for " + model.model.name + ".");
    }
    return serializeResolvedModel(model.model,{
      number:model.number,
      selectedOptionIds:model.selectedOptionIds,
      selectedOptionCounts:model.selectedOptionCounts,
      renderProfile:profile => renderProfile(profile,gameSystem),
      renderCategories:links => renderCategories(links,false,gameSystem),
      extraProfiles:fallbackUnitProfile ? [fallbackUnitProfile] : []
    });
  }).join("");
  return '<selection id="' + uid() + '" name="' + esc(entry.name) + '" entryId="' +
    esc(resolvedEntry.entryId) + '" number="1" type="unit" from="entry"><profiles>' +
    profileXml + abilityProfiles + enhancementProfiles + componentProfiles + '</profiles>' +
    (categories ? '<categories>' + categories + '</categories>' : "") +
    '<selections>' + unitOptionSelections + modelSelections + '</selections>' + costs + '</selection>';
}

function buildResolvedRosterXml(options = {}) {
  const {
    pack,
    title,
    units,
    forceEntryName,
    forceName,
    costTypeName = "pts"
  } = options;
  const forceGroups = Array.isArray(options.forces)
    ? options.forces
    : [{ pack, units, forceEntryName, forceName, costTypeName }];

  if (!forceGroups.length) {
    throw new Error("At least one resolved catalogue force is required.");
  }

  const pointValues = forceGroups.flatMap(group =>
    Array.isArray(group?.units) ? group.units.map(getUnitPointValue) : []
  );
  // Point data is optional for YellowScribe/TTS exports. Keep the legacy cost
  // nodes only when every selected unit provides a valid value, so a partial
  // point column can never create a misleading roster total.
  const includeCosts = pointValues.length > 0 && pointValues.every(value => value !== null);

  let rosterSystem = null;
  let rosterSystemId = "";
  let rosterSystemRevision = "";
  let rosterCostType = null;
  let totalPoints = 0;
  const forceXml = [];

  for (const [index, group] of forceGroups.entries()) {
    const forcePack = group?.pack;
    const forceUnits = group?.units;
    if (!forcePack?.rootCatalogue || !forcePack?.gameSystem) {
      throw new Error("Every force group requires a complete catalogue pack with its .gst game system.");
    }
    if (!Array.isArray(forceUnits) || forceUnits.length === 0) {
      throw new Error("Force group " + (index + 1) + " must contain at least one resolved ALN unit.");
    }

    const root = forcePack.rootCatalogue;
    if (root.library === true) {
      throw new Error(
        'The catalogue "' + (root.name || root.id) +
        '" is a library catalogue and cannot be used as a standalone force root.'
      );
    }
    if (!root.id || !root.name) {
      throw new Error("Every force root must provide a catalogue ID and name.");
    }

    const system = forcePack.gameSystem;
    const systemId = forcePack.gameSystemId || system.id;
    const systemRevision = String(system.revision || forcePack.gameSystemRevision || "0");
    if (!systemId || !system.name) {
      throw new Error("The imported .gst file must provide a game-system ID and name.");
    }
    if (rosterSystemId && systemId !== rosterSystemId) {
      throw new Error("A single ROSZ roster cannot combine different game systems.");
    }
    if (rosterSystemRevision && systemRevision !== rosterSystemRevision) {
      throw new Error("A single ROSZ roster cannot combine different game-system revisions.");
    }
    if (!rosterSystem) {
      rosterSystem = system;
      rosterSystemId = systemId;
      rosterSystemRevision = systemRevision;
    }

    const requestedForceEntryName = group.forceEntryName ?? forceEntryName;
    const forceEntries = forcePack.forceEntries || system.forceEntries || [];
    const forceEntry = requestedForceEntryName
      ? forceEntries.find(entry => entry.name === requestedForceEntryName)
      : (forceEntries.length === 1 ? forceEntries[0] : null);
    if (!forceEntry?.id) {
      throw new Error(
        'Select an exact force entry from the imported .gst file for "' + root.name + '".'
      );
    }

    let costType = null;
    if (includeCosts) {
      const requestedCostTypeName = group.costTypeName ?? costTypeName;
      const costTypes = forcePack.costTypes || system.costTypes || [];
      costType = costTypes.find(type => type.name === requestedCostTypeName);
      if (!costType?.id) {
        throw new Error(
          'The .gst file does not define the requested cost type: ' + requestedCostTypeName + "."
        );
      }
      if (rosterCostType && (costType.id !== rosterCostType.id || costType.name !== rosterCostType.name)) {
        throw new Error("Every force in a single ROSZ roster must use the same points cost type.");
      }
      if (!rosterCostType) rosterCostType = costType;
    }

    const unitXml = forceUnits.map(unit =>
      renderResolvedUnit(unit,system,costType,includeCosts)
    ).join("");
    if (includeCosts) {
      const forcePoints = forceUnits.reduce(
        (sum,unit) => sum + getUnitPointValue(unit),
        0
      );
      if (!Number.isFinite(forcePoints) || forcePoints < 0) {
        throw new Error("Force points total is invalid for " + root.name + ".");
      }
      totalPoints += forcePoints;
    }

    const forceDisplayName = group.forceName ?? forceName ?? forceEntry.name;
    forceXml.push(
      '<force id="' + uid() + '" name="' + esc(forceDisplayName) +
      '" entryId="' + esc(forceEntry.id) + '" catalogueName="' + esc(root.name) +
      '" catalogueId="' + esc(root.id) + '" catalogueRevision="' + esc(root.revision || "0") +
      '"><selections>' + unitXml + '</selections></force>'
    );
  }

  if (!Number.isFinite(totalPoints)) throw new Error("Roster points total is invalid.");
  const rosterName = title || "Liste ALN";
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<roster id="' + uid() + '" name="' + esc(rosterName) +
    '" battleScribeVersion="2.03" generatedBy="ArmyBridge" gameSystemId="' +
    esc(rosterSystemId) + '" gameSystemName="' +
    esc(rosterSystem.name) + '" gameSystemRevision="' + esc(rosterSystemRevision) +
    '" xmlns="' + NS + '">' +
    (includeCosts ? renderCost(rosterCostType,totalPoints) : "") +
    '<forces>' + forceXml.join("") + '</forces></roster>';
}


async function buildResolvedRosterArchive(options = {}) {
  const JSZip = require("jszip");
  const xml = buildResolvedRosterXml(options);
  const baseName = String(options.title || "Liste ALN")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g,"")
    .replace(/[^a-z0-9_-]+/gi,"_")
    .replace(/^_+|_+$/g,"")
    .slice(0,60) || "Roster";
  const zip = new JSZip();
  zip.file(baseName + ".ros",xml);
  const buffer = await zip.generateAsync({
    type:"nodebuffer",
    compression:"DEFLATE",
    compressionOptions:{level:8}
  });
  return { buffer, filename:baseName + ".rosz", xml };
}

/**
 * Build a ROSZ archive only from a complete, already-resolved ALN roster.
 * Diagnostic callers may still use buildResolvedRosterArchive directly for a
 * consciously selected subset, but production conversion must pass the full
 * resolution object through this gate.
 */
async function buildResolvedRosterArchiveFromResolution(options = {}) {
  const { resolution, ...archiveOptions } = options;
  if (!resolution || resolution.ready !== true) {
    throw new Error("Impossible de créer un ROSZ complet : toutes les cartes ALN doivent être résolues sans ambiguïté.");
  }

  if (Array.isArray(resolution.forces)) {
    if (!resolution.forces.length) {
      throw new Error("Impossible de créer un ROSZ complet : aucune force résolue n'est disponible.");
    }
    return buildResolvedRosterArchive({
      ...archiveOptions,
      forces:resolution.forces
    });
  }

  if (!Array.isArray(resolution.resolvedUnits) || !resolution.resolvedUnits.length) {
    throw new Error("Impossible de créer un ROSZ complet : aucune unité résolue n'est disponible.");
  }
  return buildResolvedRosterArchive({
    ...archiveOptions,
    units:resolution.resolvedUnits
  });
}

module.exports = {
  renderProfile,
  renderAbilityName,
  renderCategories,
  renderResolvedUnit,
  buildResolvedRosterXml,
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
};
