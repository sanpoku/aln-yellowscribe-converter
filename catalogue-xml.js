const cheerio = require("cheerio");

const PROFILE_TYPES = new Set([
  "Unit",
  "Ranged Weapons",
  "Melee Weapons",
  "Transport"
]);

function attr($node, name) {
  const value = $node.attr(name);
  return value == null ? "" : String(value).trim();
}

function numberAttr($node, name) {
  const value = attr($node, name);
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseProfiles($node) {
  return $node.children("profiles").first().children("profile").toArray().flatMap(node => {
    const $profile = cheerio.load(node, { xml: { xmlMode: true } }).root().children().first();
    const typeName = attr($profile, "typeName");
    // Ability descriptions can contain source rules prose. They are deliberately
    // excluded; the ALN parser supplies ability names and no prose is copied here.
    if (!PROFILE_TYPES.has(typeName)) return [];
    const characteristics = {};
    $profile.children("characteristics").first().children("characteristic").each((_, characteristic) => {
      const $characteristic = cheerio.load(characteristic, { xml: { xmlMode: true } }).root().children().first();
      const name = attr($characteristic, "name");
      if (name) characteristics[name] = $characteristic.text().trim();
    });
    return [{
      id: attr($profile, "id"),
      name: attr($profile, "name"),
      typeName,
      characteristics
    }];
  });
}

function parseEntryLink(node) {
  const $link = cheerio.load(node, { xml: { xmlMode: true } }).root().children().first();
  const link = {
    id: attr($link, "id"),
    name: attr($link, "name"),
    targetId: attr($link, "targetId"),
    type: attr($link, "type") || "selectionEntry"
  };
  const amount = numberAttr($link, "defaultAmount");
  if (amount !== undefined) link.defaultAmount = amount;
  return link;
}

function parseCollection($node, containerName, itemName, parser) {
  const $container = $node.children(containerName).first();
  if (!$container.length) return [];
  return $container.children(itemName).toArray().map(parser);
}

function parseEntry(node) {
  const $entry = cheerio.load(node, { xml: { xmlMode: true } }).root().children().first();
  const result = {
    id: attr($entry, "id"),
    name: attr($entry, "name"),
    type: attr($entry, "type") || "upgrade",
    profiles: parseProfiles($entry),
    selectionEntries: parseCollection($entry, "selectionEntries", "selectionEntry", parseEntry),
    selectionEntryGroups: parseCollection($entry, "selectionEntryGroups", "selectionEntryGroup", parseGroup),
    entryLinks: parseCollection($entry, "entryLinks", "entryLink", parseEntryLink)
  };
  const amount = numberAttr($entry, "defaultAmount");
  if (amount !== undefined) result.defaultAmount = amount;
  return result;
}

function parseGroup(node) {
  const $group = cheerio.load(node, { xml: { xmlMode: true } }).root().children().first();
  const result = {
    id: attr($group, "id"),
    name: attr($group, "name"),
    selectionEntries: parseCollection($group, "selectionEntries", "selectionEntry", parseEntry),
    selectionEntryGroups: parseCollection($group, "selectionEntryGroups", "selectionEntryGroup", parseGroup),
    entryLinks: parseCollection($group, "entryLinks", "entryLink", parseEntryLink)
  };
  const defaultSelectionEntryId = attr($group, "defaultSelectionEntryId");
  if (defaultSelectionEntryId) result.defaultSelectionEntryId = defaultSelectionEntryId;
  return result;
}

function parseCatalogueXml(xml) {
  if (typeof xml !== "string" || !xml.trim()) {
    throw new Error("Catalogue XML must be a non-empty string.");
  }
  const $ = cheerio.load(xml, { xml: { xmlMode: true, decodeEntities: true } });
  const $catalogue = $.root().children().first();
  if ($catalogue[0]?.name !== "catalogue") {
    throw new Error("Expected a BattleScribe <catalogue> XML document.");
  }
  const result = {
    id: attr($catalogue, "id"),
    name: attr($catalogue, "name"),
    revision: attr($catalogue, "revision"),
    gameSystemId: attr($catalogue, "gameSystemId"),
    gameSystemRevision: attr($catalogue, "gameSystemRevision"),
    library: attr($catalogue, "library") === "true",
    entryLinks: parseCollection($catalogue, "entryLinks", "entryLink", parseEntryLink),
    selectionEntries: parseCollection($catalogue, "selectionEntries", "selectionEntry", parseEntry),
    selectionEntryGroups: parseCollection($catalogue, "selectionEntryGroups", "selectionEntryGroup", parseGroup),
    sharedSelectionEntries: parseCollection($catalogue, "sharedSelectionEntries", "selectionEntry", parseEntry),
    sharedSelectionEntryGroups: parseCollection($catalogue, "sharedSelectionEntryGroups", "selectionEntryGroup", parseGroup)
  };
  if (!result.id || !result.gameSystemId) {
    throw new Error("BattleScribe catalogue is missing its catalogue ID or game-system ID.");
  }
  return result;
}

function parseCataloguePack({ rootXml, libraryXmls = [] } = {}) {
  const rootCatalogue = parseCatalogueXml(rootXml);
  if (rootCatalogue.library) throw new Error("The root catalogue file must not be marked as a library.");
  if (!Array.isArray(libraryXmls)) throw new Error("Catalogue libraries must be supplied as an array of XML strings.");
  const catalogues = libraryXmls.map(parseCatalogueXml);
  for (const catalogue of catalogues) {
    if (!catalogue.library) {
      throw new Error("Every additional catalogue in a pack must be marked as a library.");
    }
    if (catalogue.gameSystemId !== rootCatalogue.gameSystemId) {
      throw new Error("Catalogue pack contains files from different game systems.");
    }
  }
  return {
    rootCatalogue,
    catalogues,
    gameSystemId: rootCatalogue.gameSystemId,
    gameSystemRevision: rootCatalogue.gameSystemRevision
  };
}

module.exports = { parseCatalogueXml, parseCataloguePack };
