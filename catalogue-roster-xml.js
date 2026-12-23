const crypto = require("crypto");
const { serializeResolvedModel } = require("./death-guard-xml");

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

function renderCost(costType, points) {
  const value = Number(points);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error("ALN unit points must be a non-negative number.");
  }
  return '<costs><cost name="' + esc(costType.name) + '" typeId="' +
    esc(costType.id) + '" value="' + value + '"/></costs>';
}

function renderResolvedUnit({ alnUnit, resolvedEntry, loadout }, gameSystem, costType) {
  if (!alnUnit || !resolvedEntry?.entryId || !resolvedEntry?.target) {
    throw new Error("Each resolved ALN unit must include its parsed unit and catalogue entry.");
  }
  if (!loadout?.ready) {
    const unresolved = [
      ...(loadout?.unresolvedModels || []).map(x => x.sourceName || x.reason),
      ...(loadout?.unmatchedEquipment || []).map(x => x.name || x.modelName || x.reason),
      ...(loadout?.ambiguousEquipment || []).map(x => x.name || x.sourceName || "ambiguous equipment"),
      ...(loadout?.warnings || [])
    ].filter(Boolean);
    throw new Error("Loadout is not safe to export for " + alnUnit.name + ": " + unresolved.join("; "));
  }
  const entry = resolvedEntry.target;
  const points = alnUnit.points;
  const categories = renderCategories(entry.categoryLinks || [], alnUnit.isWarlord, gameSystem);
  const abilityProfiles = (alnUnit.abilities || []).map(name => renderAbilityName(name,gameSystem)).join("");
  const enhancementProfiles = (loadout.unresolvedEnhancements || []).map(name =>
    renderAbilityName(
      "Optimisation ALN : " + name,
      gameSystem,
      "Conservée depuis ALN comme note : cette optimisation n'est pas disponible comme sélection dans le catalogue BattleScribe utilisé par ArmyBridge."
    )
  ).join("");
  const profileXml = (entry.profiles || []).map(profile => renderProfile(profile,gameSystem)).join("");
  const costs = renderCost(costType,points);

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
      abilityProfiles + enhancementProfiles + "</profiles>"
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
      extraProfiles:fallbackUnitProfile ? [fallbackUnitProfile] : []
    });
  }).join("");
  return '<selection id="' + uid() + '" name="' + esc(entry.name) + '" entryId="' +
    esc(resolvedEntry.entryId) + '" number="1" type="unit" from="entry"><profiles>' +
    profileXml + abilityProfiles + enhancementProfiles + '</profiles>' +
    (categories ? '<categories>' + categories + '</categories>' : "") +
    '<selections>' + modelSelections + '</selections>' + costs + '</selection>';
}

function buildResolvedRosterXml({ pack, title, units, forceEntryName, forceName, costTypeName = "pts" } = {}) {
  if (!pack?.rootCatalogue || !pack?.gameSystem) {
    throw new Error("A complete catalogue pack with its .gst game system is required.");
  }
  if (!Array.isArray(units) || units.length === 0) {
    throw new Error("At least one resolved ALN unit is required.");
  }
  const forceEntries = pack.forceEntries || pack.gameSystem.forceEntries || [];
  const forceEntry = forceEntryName
    ? forceEntries.find(entry => entry.name === forceEntryName)
    : (forceEntries.length === 1 ? forceEntries[0] : null);
  if (!forceEntry) {
    throw new Error("Select an exact force entry from the imported .gst file.");
  }
  const costTypes = pack.costTypes || pack.gameSystem.costTypes || [];
  const costType = costTypes.find(type => type.name === costTypeName);
  if (!costType?.id) {
    throw new Error("The .gst file does not define the requested cost type: " + costTypeName + ".");
  }
  const unitXml = units.map(unit => renderResolvedUnit(unit,pack.gameSystem,costType)).join("");
  const totalPoints = units.reduce((sum,unit) => sum + Number(unit.alnUnit?.points || 0),0);
  if (!Number.isFinite(totalPoints)) throw new Error("Roster points total is invalid.");
  const root = pack.rootCatalogue;
  const rosterName = title || "Liste ALN";
  const revision = pack.gameSystem.revision || pack.gameSystemRevision || "0";
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<roster id="' + uid() + '" name="' + esc(rosterName) +
    '" battleScribeVersion="2.03" generatedBy="ArmyBridge" gameSystemId="' +
    esc(pack.gameSystemId || pack.gameSystem.id) + '" gameSystemName="' +
    esc(pack.gameSystem.name) + '" gameSystemRevision="' + esc(revision) +
    '" xmlns="' + NS + '">' +
    renderCost(costType,totalPoints) +
    '<forces><force id="' + uid() + '" name="' + esc(forceName || forceEntry.name) +
    '" entryId="' + esc(forceEntry.id) + '" catalogueName="' + esc(root.name) +
    '" catalogueId="' + esc(root.id) + '" catalogueRevision="' + esc(root.revision || "0") +
    '"><selections>' + unitXml + '</selections></force></forces></roster>';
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

module.exports = {
  renderProfile,
  renderAbilityName,
  renderCategories,
  renderResolvedUnit,
  buildResolvedRosterXml,
  buildResolvedRosterArchive
};
