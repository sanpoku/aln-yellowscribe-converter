const cheerio = require("cheerio");

const PROFILE_TYPES = new Set([
  "Unit",
  "Ranged Weapons",
  "Melee Weapons",
  "Transport",
  "Abilities"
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

function parseProfiles($node, $) {
  return $node.children("profiles").first().children("profile").toArray().flatMap(node => {
    const $profile = $(node);
    const typeName = attr($profile, "typeName");
    // Ability descriptions can contain source rules prose. They are deliberately
    // excluded; the ALN parser supplies ability names and no prose is copied here.
    if (!PROFILE_TYPES.has(typeName)) return [];
    const characteristics = {};
    const characteristicTypeIds = {};
    // Ability names are useful for matching ALN equipment rows that are already
    // represented by catalogue profiles, but the rules prose is intentionally
    // not copied into the resolver's internal data.
    if (typeName !== "Abilities") {
      $profile.children("characteristics").first().children("characteristic").each((_, characteristic) => {
        const $characteristic = $(characteristic);
        const name = attr($characteristic, "name");
        if (!name) return;
        characteristics[name] = $characteristic.text().trim();
        const typeId = attr($characteristic, "typeId");
        if (typeId) characteristicTypeIds[name] = typeId;
      });
    }
    const profile = {
      id: attr($profile, "id"),
      name: attr($profile, "name"),
      typeName,
      characteristics,
      characteristicTypeIds
    };
    const typeId = attr($profile, "typeId");
    if (typeId) profile.typeId = typeId;
    return [profile];
  });
}

function parseConstraints($node, $) {
  return $node.children("constraints").first().children("constraint").toArray().map(node => {
    const $constraint = $(node);
    return {
      id:attr($constraint,"id"),
      field:attr($constraint,"field"),
      scope:attr($constraint,"scope"),
      type:attr($constraint,"type"),
      value:numberAttr($constraint,"value"),
      includeChildSelections:attr($constraint,"includeChildSelections") === "true",
      includeChildForces:attr($constraint,"includeChildForces") === "true",
      shared:attr($constraint,"shared") === "true"
    };
  });
}

function parseCondition(node, $) {
  const $condition = $(node);
  return {
    childId:attr($condition,"childId"),
    field:attr($condition,"field"),
    scope:attr($condition,"scope"),
    type:attr($condition,"type"),
    value:numberAttr($condition,"value"),
    includeChildSelections:attr($condition,"includeChildSelections") === "true",
    includeChildForces:attr($condition,"includeChildForces") === "true",
    shared:attr($condition,"shared") === "true"
  };
}

function parseConditionGroup(node, $) {
  const $group = $(node);
  return {
    type:attr($group,"type") || "and",
    conditions:$group.children("conditions").first().children("condition").toArray()
      .map(child => parseCondition(child,$)),
    conditionGroups:$group.children("conditionGroups").first().children("conditionGroup").toArray()
      .map(child => parseConditionGroup(child,$))
  };
}

function parseModifiers($node, $) {
  return $node.children("modifiers").first().children("modifier").toArray().map(node => {
    const $modifier = $(node);
    const rawValue = attr($modifier,"value");
    const numericValue = numberAttr($modifier,"value");
    return {
      field:attr($modifier,"field"),
      type:attr($modifier,"type"),
      value:numericValue === undefined ? rawValue : numericValue,
      conditions:$modifier.children("conditions").first().children("condition").toArray()
        .map(child => parseCondition(child,$)),
      conditionGroups:$modifier.children("conditionGroups").first().children("conditionGroup").toArray()
        .map(child => parseConditionGroup(child,$))
    };
  });
}

function parseEntryLink(node, $) {
  const $link = $(node);
  const link = {
    id: attr($link, "id"),
    name: attr($link, "name"),
    targetId: attr($link, "targetId"),
    type: attr($link, "type") || "selectionEntry"
  };
  const amount = numberAttr($link, "defaultAmount");
  if (amount !== undefined) link.defaultAmount = amount;
  link.constraints = parseConstraints($link, $);
  link.modifiers = parseModifiers($link, $);
  return link;
}


function parseCatalogueLink(node, $) {
  const $link = $(node);
  return {
    id: attr($link, "id"),
    name: attr($link, "name"),
    targetId: attr($link, "targetId"),
    type: attr($link, "type") || "catalogue",
    importRootEntries: attr($link, "importRootEntries") === "true",
    importChildEntries: attr($link, "importChildEntries") === "true"
  };
}

function parseCost(node, $) {
  const $cost = $(node);
  return {
    name: attr($cost, "name"),
    typeId: attr($cost, "typeId"),
    value: numberAttr($cost, "value")
  };
}

function parseCategoryLink(node, $) {
  const $link = $(node);
  return {
    id:attr($link,"id"),
    name:attr($link,"name"),
    targetId:attr($link,"targetId"),
    primary:attr($link,"primary") === "true"
  };
}

function parseCatalogueCategoryEntry(node, $) {
  const $category = $(node);
  return {
    id: attr($category, "id"),
    name: attr($category, "name"),
    hidden: attr($category, "hidden") === "true",
    constraints: parseConstraints($category, $)
  };
}

function parseCollection($node, containerName, itemName, parser, $) {
  const $container = $node.children(containerName).first();
  if (!$container.length) return [];
  return $container.children(itemName).toArray().map(node => parser(node, $));
}

function parseEntry(node, $) {
  const $entry = $(node);
  const result = {
    id: attr($entry, "id"),
    name: attr($entry, "name"),
    type: attr($entry, "type") || "upgrade",
    profiles: parseProfiles($entry, $),
    selectionEntries: parseCollection($entry, "selectionEntries", "selectionEntry", parseEntry, $),
    selectionEntryGroups: parseCollection($entry, "selectionEntryGroups", "selectionEntryGroup", parseGroup, $),
    entryLinks: parseCollection($entry, "entryLinks", "entryLink", parseEntryLink, $),
    categoryLinks: parseCollection($entry, "categoryLinks", "categoryLink", parseCategoryLink, $),
    constraints:parseConstraints($entry,$),
    modifiers:parseModifiers($entry,$)
  };
  const costs = parseCollection($entry, "costs", "cost", parseCost, $);
  if (costs.length) result.costs = costs;
  const amount = numberAttr($entry, "defaultAmount");
  if (amount !== undefined) result.defaultAmount = amount;
  return result;
}

function parseGroup(node, $) {
  const $group = $(node);
  const result = {
    id: attr($group, "id"),
    name: attr($group, "name"),
    selectionEntries: parseCollection($group, "selectionEntries", "selectionEntry", parseEntry, $),
    selectionEntryGroups: parseCollection($group, "selectionEntryGroups", "selectionEntryGroup", parseGroup, $),
    entryLinks: parseCollection($group, "entryLinks", "entryLink", parseEntryLink, $),
    constraints:parseConstraints($group,$),
    modifiers:parseModifiers($group,$)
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
    categoryEntries: parseCollection($catalogue, "categoryEntries", "categoryEntry", parseCatalogueCategoryEntry, $),
    catalogueLinks: parseCollection($catalogue, "catalogueLinks", "catalogueLink", parseCatalogueLink, $),
    entryLinks: parseCollection($catalogue, "entryLinks", "entryLink", parseEntryLink, $),
    selectionEntries: parseCollection($catalogue, "selectionEntries", "selectionEntry", parseEntry, $),
    selectionEntryGroups: parseCollection($catalogue, "selectionEntryGroups", "selectionEntryGroup", parseGroup, $),
    sharedSelectionEntries: parseCollection($catalogue, "sharedSelectionEntries", "selectionEntry", parseEntry, $),
    sharedSelectionEntryGroups: parseCollection($catalogue, "sharedSelectionEntryGroups", "selectionEntryGroup", parseGroup, $)
  };
  if (!result.id || !result.gameSystemId) {
    throw new Error("BattleScribe catalogue is missing its catalogue ID or game-system ID.");
  }
  return result;
}

function parseGameSystemXml(xml) {
  if (typeof xml !== "string" || !xml.trim()) {
    throw new Error("Game-system XML must be a non-empty string.");
  }
  const $ = cheerio.load(xml, { xml: { xmlMode: true, decodeEntities: true } });
  const $gameSystem = $.root().children().first();
  if ($gameSystem[0]?.name !== "gameSystem") {
    throw new Error("Expected a BattleScribe <gameSystem> XML document.");
  }
  const profileTypes = {};
  $gameSystem.children("profileTypes").first().children("profileType").each((_, profileType) => {
    const $profileType = $(profileType);
    const name = attr($profileType, "name");
    if (!name) return;
    const characteristics = {};
    $profileType.children("characteristicTypes").first().children("characteristicType").each((__, characteristicType) => {
      const $characteristicType = $(characteristicType);
      const characteristicName = attr($characteristicType, "name");
      if (characteristicName) characteristics[characteristicName] = attr($characteristicType, "id");
    });
    profileTypes[name] = {
      id: attr($profileType, "id"),
      characteristics
    };
  });

  const costTypes = $gameSystem.children("costTypes").first().children("costType").toArray().map(node => {
    const $cost = $(node);
    return {
      id:attr($cost,"id"),
      name:attr($cost,"name"),
      hidden:attr($cost,"hidden") === "true"
    };
  });

  const categoryEntries = $gameSystem.children("categoryEntries").first().children("categoryEntry").toArray().map(node => {
    const $category = $(node);
    return {
      id:attr($category,"id"),
      name:attr($category,"name"),
      hidden:attr($category,"hidden") === "true",
      constraints:parseConstraints($category,$)
    };
  });

  const forceEntries = $gameSystem.children("forceEntries").first().children("forceEntry").toArray().map(node => {
    const $force = $(node);
    return {
      id:attr($force,"id"),
      name:attr($force,"name"),
      categoryLinks:parseCollection($force,"categoryLinks","categoryLink",parseCategoryLink,$),
      constraints:parseConstraints($force,$)
    };
  });

  const result = {
    id: attr($gameSystem, "id"),
    name: attr($gameSystem, "name"),
    revision: attr($gameSystem, "revision"),
    profileTypes,
    costTypes,
    categoryEntries,
    forceEntries
  };
  if (!result.id) throw new Error("BattleScribe game system is missing its ID.");
  return result;
}

function parseCataloguePack({
  rootXml,
  libraryXmls = [],
  supplementalCatalogueXmls = [],
  gameSystemXml = null
} = {}) {
  const rootCatalogue = parseCatalogueXml(rootXml);
  if (rootCatalogue.library) throw new Error("The root catalogue file must not be marked as a library.");
  if (!Array.isArray(libraryXmls)) throw new Error("Catalogue libraries must be supplied as an array of XML strings.");
  if (!Array.isArray(supplementalCatalogueXmls)) {
    throw new Error("Supplemental catalogues must be supplied as an array of XML strings.");
  }

  const libraries = libraryXmls.map(parseCatalogueXml);
  for (const catalogue of libraries) {
    if (!catalogue.library) {
      throw new Error("Every catalogue in the library collection must be marked as a library.");
    }
    if (catalogue.gameSystemId !== rootCatalogue.gameSystemId) {
      throw new Error("Catalogue pack contains files from different game systems.");
    }
  }

  // Some faction catalogues (notably Space Marine chapters) link into another
  // non-library faction catalogue. Keep those linked catalogues as read-only
  // dependencies instead of forcing them to masquerade as libraries.
  const supplementalCatalogues = supplementalCatalogueXmls.map(parseCatalogueXml);
  for (const catalogue of supplementalCatalogues) {
    if (catalogue.gameSystemId !== rootCatalogue.gameSystemId) {
      throw new Error("Supplemental catalogue belongs to a different game system.");
    }
  }

  const gameSystem = gameSystemXml ? parseGameSystemXml(gameSystemXml) : null;
  if (gameSystem && gameSystem.id !== rootCatalogue.gameSystemId) {
    throw new Error("Game-system file does not match the catalogue pack's game-system ID.");
  }

  // BattleScribe category definitions may live in the game-system file or in
  // a faction/library catalogue. Merge the full pack so links to catalogue-
  // scoped categories are validated just like game-system categories.
  const categoryEntryById = new Map();
  const allCategoryEntries = [
    ...(gameSystem?.categoryEntries || []),
    ...[rootCatalogue, ...libraries, ...supplementalCatalogues]
      .flatMap(catalogue => catalogue.categoryEntries || [])
  ];
  for (const category of allCategoryEntries) {
    if (category?.id && !categoryEntryById.has(category.id)) {
      categoryEntryById.set(category.id, category);
    }
  }

  return {
    rootCatalogue,
    catalogues: [...libraries, ...supplementalCatalogues],
    libraryCatalogues: libraries,
    supplementalCatalogues,
    gameSystem,
    forceEntries:gameSystem?.forceEntries || [],
    costTypes:gameSystem?.costTypes || [],
    categoryEntries: [...categoryEntryById.values()],
    gameSystemId: rootCatalogue.gameSystemId,
    gameSystemRevision: rootCatalogue.gameSystemRevision
  };
}

module.exports = { parseCatalogueXml, parseGameSystemXml, parseCataloguePack };
