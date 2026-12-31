const crypto = require("crypto");
const { safeCheerioFind } = require("./cheerio-safe-find");
const GAME_SYSTEM_ID = "sys-352e-adc2-7639-d610";
const NS = "http://www.battlescribe.net/schema/rosterSchema";
const esc = value => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const uid = () => crypto.randomUUID();

function htmlToLines(html) {
  const cheerio = require("cheerio");
  const $ = cheerio.load(html);
  $("script,style,noscript,nav,footer,header,form,iframe").remove();
  const blocks = new Set(["address","article","aside","blockquote","br","dd","dl","dt","fieldset","figcaption","figure","h1","h2","h3","h4","hr","li","main","ol","p","section","table","tbody","tr","ul"]);
  let out = "";
  function walk(node) {
    if (node.type === "text") { out += node.data.replace(/\u00a0/g, " "); return; }
    if (node.type !== "tag" && node.type !== "root") return;
    const tag = node.name?.toLowerCase();
    if (blocks.has(tag)) out += "\n";
    else if (tag === "div" || tag === "td" || tag === "th" || tag === "span") out += " ";
    for (const child of node.children || []) walk(child);
    if (blocks.has(tag)) out += "\n";
    else if (tag === "div" || tag === "td" || tag === "th" || tag === "span") out += " ";
  }
  walk($("body")[0] || $.root()[0]);
  return out.split(/\r?\n/).map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean);
}
function parseStatLine(line) {
  const match = String(line || "").trim().match(
    /^(\d+"?|-)[\s]+(\d+)[\s]+(\d+\+{1,2}(?:\/\d+\+{1,2})?)(?:\s+\(([^)]*)\))?\s+(\d+)\s+(\d+\+?)\s+(\d+)$/
  );
  if (!match) return null;
  const [,m,t,rawSave,saveQualifier,w,ld,oc] = match;
  const qualifier = saveQualifier ? " (" + saveQualifier.trim() + ")" : "";
  const sv = rawSave + qualifier;
  const invulnerableSave = rawSave.includes("/")
    ? rawSave.split("/").slice(1).join("/").trim() + qualifier
    : "";
  return { M:m, T:t, SV:sv, W:w, LD:ld, OC:oc, InvSv:invulnerableSave };
}
function parseWeapon(line) {
  const melee = line.match(/^(.*?)\s+(M[éeê]l[ée]e)\s+(\d+)\s+(\d+\+)\s+(\d+)\s+(-?\d+)\s+(\d+|D\d+(?:[+-]\d+)?)(?:\s+(.*))?$/i);
  if (melee && melee[1].trim()) {
    return { name: melee[1].trim(), Range: "Mêlée", A: melee[3], BSWS: melee[4], S: melee[5], AP: melee[6], D: melee[7], Keywords: (melee[8] || "-").trim() || "-" };
  }
  const ranged = line.match(/^(.*?)\s+(\d+)\s+(\d+|D\d+(?:[+-]\d+)?)\s+(\d+\+)\s+(\d+)\s+(-?\d+)\s+(\d+|D\d+(?:[+-]\d+)?)(?:\s+(.*))?$/i);
  if (!ranged || !ranged[1].trim()) return null;
  return { name: ranged[1].trim(), Range: ranged[2], A: ranged[3], BSWS: ranged[4], S: ranged[5], AP: ranged[6], D: ranged[7], Keywords: (ranged[8] || "-").trim() || "-" };
}
function parseUnitCount(name) {
  const match = String(name || "").match(/\((\d+(?:\s*\+\s*\d+)*)\)\s*$/);
  return match ? match[1].split("+").reduce((sum, value) => sum + Number(value.trim()), 0) : 1;
}
function parseUnitHeading(line) {
  const text = String(line || "").trim();
  const m = text.match(/^(.*?)\s+([\d][\d\s,]*)\s*(?:pts?)?$/i);
  const rawName = m && m[1].trim() ? m[1].trim() : text;
  const points = m ? Number(m[2].replace(/[\s,]/g, "")) : null;
  if (m && (!Number.isFinite(points) || points < 0 || points > 10000)) return null;
  const copiesMatch = rawName.match(/^\[\s*(\d+)\s*[xX]\s*\]\s*/);
  const copies = copiesMatch ? Number(copiesMatch[1]) : 1;
  const name = rawName.replace(/^\[\s*\d+\s*[xX]\s*\]\s*/, "").replace(/\s*:\s*$/, "").trim();
  if (!name || !/[a-zÀ-ÿ]/i.test(name) || copies < 1 || copies > 20) return null;
  return { name, ...(points === null ? {} : { points }), copies };
}
const ALN_NON_MODEL_COMPONENT_RULES = Object.freeze([
  {
    unitName: "Miasmic Malignifier",
    componentName: "Pox Furnace",
    attachedTo: "Miasmic Malignifier",
    listedModelCounts: [1, 1],
    rosterModelCount: 1,
    faction: "Death Guard",
    kind: "terrain_component",
    description: "Composant de décor physiquement distinct associé au Miasmic Malignifier. En 11e édition, les deux éléments sont traités comme un seul modèle ; ce composant ne crée donc pas une sélection de modèle indépendante."
  }
]);

function normalizeAlnComponentLabel(value) {
  return String(value || "")
    .replace(/[œŒ]/g, "oe")
    .replace(/[æÆ]/g, "ae")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘]/g, "'")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function removeAlnComponentFactionSuffix(factionText, componentName) {
  const source = String(factionText || "").trim();
  const index = source.toLowerCase().lastIndexOf(String(componentName || "").toLowerCase());
  if (index < 0) return source;
  const prefix = source.slice(0,index).trim();
  if (!prefix.endsWith("+")) return source;
  return prefix.slice(0,-1).trim();
}

function resolveAlnNonModelComponentRule(unitName, modelCounts, factionText) {
  const normalizedUnit = normalizeAlnComponentLabel(unitName);
  return ALN_NON_MODEL_COMPONENT_RULES.find(rule => {
    if (normalizeAlnComponentLabel(rule.unitName) !== normalizedUnit) return false;
    if (JSON.stringify(rule.listedModelCounts) !== JSON.stringify(modelCounts)) return false;
    const strippedFaction = removeAlnComponentFactionSuffix(factionText,rule.componentName);
    return strippedFaction !== String(factionText || "").trim() &&
      normalizeAlnComponentLabel(strippedFaction) === normalizeAlnComponentLabel(rule.faction);
  }) || null;
}

function extractAlnListJson(html) {
  const cheerio = require("cheerio");
  const $ = cheerio.load(html);
  const title = $("h1").first().text().trim() || $("title").text().trim() || "Liste ALN";
  const units = [];

  function clean(value) {
    return String(value || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  }
  function textWithSeparators(node) {
    if (!node) return "";
    if (node.type === "text") return node.data || "";
    if (node.type !== "tag" && node.type !== "root") return "";
    if (node.name === "br") return " ";
    return (node.children || []).map(textWithSeparators).join(" ");
  }
  function parseHeading(value) {
    const sourceName = clean(value);
    let name = sourceName;
    let copies = 1;
    let copyMarkerFound = false;
    let warlordLabel = "";
    let roleLabel = "";
    // ALN may place the Warlord tag, attached-leader role and repeated-copy
    // marker in different orders (for example "Meneur : [2X] Boss de Guerre").
    // Strip only recognized leading markers, then resolve the unit name.
    let strippedPrefix = true;
    while (strippedPrefix) {
      strippedPrefix = false;
      if (!copyMarkerFound) {
        const copiesMatch = name.match(/^\[\s*(\d+)\s*[x×]\s*\]\s*/i);
        if (copiesMatch) {
          copies = Number(copiesMatch[1]);
          name = name.slice(copiesMatch[0].length).trim();
          copyMarkerFound = true;
          strippedPrefix = true;
          continue;
        }
      }
      const warlordMatch = name.match(/^\[(Seigneur\s+de\s+Guerre|Warlord)\]\s*/i);
      if (warlordMatch) {
        warlordLabel = warlordLabel || warlordMatch[1];
        name = name.slice(warlordMatch[0].length).trim();
        strippedPrefix = true;
        continue;
      }
      const roleMatch = name.match(/^(Meneur|Leader|Appui|Support)\s*:\s*/i);
      if (roleMatch) {
        roleLabel = roleLabel || roleMatch[1];
        name = name.slice(roleMatch[0].length).trim();
        strippedPrefix = true;
      }
    }
    // Some ALN cards append a display nickname after the model count,
    // for example "Sword Brethren (5) : \"ELITE\"". The count still
    // describes the unit composition; the nickname must not turn a five-model
    // squad into a single model or leak into faction/catalogue name matching.
    const countsMatch = name.match(/\(\s*(\d+(?:\s*\+\s*\d+)*)\s*\)(?:\s*:\s*(.+?))?\s*$/);
    const modelCounts = countsMatch ? countsMatch[1].split("+").map(v => Number(v.trim())) : [1];
    if (countsMatch) name = name.slice(0, countsMatch.index).trim();
    return {
      name,
      sourceName,
      roleLabel,
      isLeader: /^(Meneur|Leader)$/i.test(roleLabel),
      isSupport: /^(Appui|Support)$/i.test(roleLabel),
      warlordLabel,
      isWarlord: Boolean(warlordLabel),
      models: modelCounts.reduce((sum, n) => sum + n, 0),
      modelCounts,
      copies
    };
  }
  function labelledValue(text, labelNames, followingLabels) {
    const labels = labelNames.join("|");
    const following = followingLabels.join("|");
    const boundary = followingLabels.length ? "(?=\\s*(?:" + following + ")\\s*:|$)" : "$";
    const re = new RegExp("(?:^|\\s)(?:" + labels + ")\\s*:\\s*([\\s\\S]*?)" + boundary, "i");
    const match = clean(text).match(re);
    return match ? clean(match[1]) : "";
  }
  function parseEquipmentItems(value) {
    return clean(value).split(/[,;]/).map(part => {
      const match = part.trim().match(/^(.*?)\s*\((\d+)\)\s*$/);
      const name = clean(match ? match[1] : part);
      return name ? { name, count:match ? Number(match[2]) : 1 } : null;
    }).filter(Boolean);
  }
  function rowsOf(table) {
    return safeCheerioFind($(table), "tr").toArray().map(row =>
      safeCheerioFind($(row), "td,th").toArray().map(cell => clean($(cell).text())).filter(Boolean)
    ).filter(cells => cells.length);
  }
  function precedingHeadingAnnotations($heading) {
    const siblings = $heading.parent().contents().toArray();
    const index = siblings.indexOf($heading[0]);
    if (index <= 0) return {};
    const precedingText = clean(siblings.slice(0,index).map(node =>
      node.type === "text" ? node.data : $(node).text()
    ).join(" "));
    const warlord = precedingText.match(/\[(Seigneur\s+de\s+Guerre|Warlord)\]\s*$/i);
    const role = precedingText.match(/\b(Meneur|Leader|Appui|Support)\s*:\s*$/i);
    return {
      ...(warlord ? {warlordLabel:warlord[1]} : {}),
      ...(role ? {roleLabel:role[1]} : {})
    };
  }

  function findCardScope($heading) {
    const ancestors = $heading.parents().toArray().map(node => $(node));
    const valid = ancestors.filter($candidate =>
      safeCheerioFind($candidate, ".nom").length === 1 &&
      safeCheerioFind($candidate, ".cout").length === 1 &&
      safeCheerioFind($candidate, ".options").length > 0
    );
    // Do not rely on the traversal order returned by Cheerio's parents().
    // ALN pages often omit table wrappers, and an outer roster container can
    // otherwise become the first candidate and lend its first .cout/.options
    // block to every card. Choose the smallest valid card explicitly.
    const bySize = (left,right) =>
      safeCheerioFind(left, "*").length - safeCheerioFind(right, "*").length;
    const withModelEquipment = valid
      .filter($candidate => safeCheerioFind($candidate, ".figs").length > 0)
      .sort(bySize);
    if (withModelEquipment.length) return withModelEquipment[0];
    if (valid.length) return valid.sort(bySize)[0];

    const $row = $heading.closest("tr");
    if ($row.length &&
        safeCheerioFind($row, ".nom").length === 1 &&
        safeCheerioFind($row, ".cout").length === 1 &&
        safeCheerioFind($row, ".options").length > 0) {
      return $row;
    }

    // Some public ALN snapshots omit <table>/<tbody> wrappers around <tr>/<td>.
    // HTML5 parsing then moves the card fields into one shared parent, so
    // parent().find(".cout") returns the first points block for every unit.
    // Reconstruct a local, detached scope from this heading and its following
    // siblings, stopping before the next unit heading.
    const $parent = $heading.parent();
    const siblings = $parent.contents().toArray();
    const start = siblings.indexOf($heading[0]);
    if (start >= 0) {
      let end = siblings.length;
      for (let index = start + 1; index < siblings.length; index++) {
        const $sibling = $(siblings[index]);
        if ($sibling.hasClass("nom") || safeCheerioFind($sibling, ".nom").length > 0) {
          end = index;
          break;
        }
      }
      const $scope = $("<div></div>");
      for (const node of siblings.slice(start,end)) {
        $scope.append($(node).clone());
      }
      if (safeCheerioFind($scope, ".cout").length === 1 && safeCheerioFind($scope, ".options").length > 0) {
        return $scope;
      }
    }
    return $parent;
  }

  // Some public ALN snapshots use plain paragraph card fields and bare
  // profile tables instead of the newer semantic classes. Normalize only
  // classless pages whose every structurally valid card is single-model.
  // Mixed-model legacy pages stay on the existing conservative parser path.
  if (!$(".nom").length && !$(".cout").length && !$(".options").length) {
    const legacyCardCells = $("td").toArray().filter(cellNode => {
      const $cell = $(cellNode);
      const $paragraphs = $cell.children("p");
      const $tables = $cell.children("table");
      if ($paragraphs.length < 3 || $tables.length < 2) return false;

      const hasStats = $tables.toArray().some(table => {
        const header = rowsOf(table)[0] || [];
        return ["M", "E", "SV", "PV", "CD", "CO"].every(value =>
          header.some(cell => cell.toUpperCase() === value)
        );
      });
      const hasWeapons = $tables.toArray().some(table => {
        const header = rowsOf(table)[0] || [];
        return ["Portée", "A", "C/T", "F", "PA", "D", "Capacités"].every(value =>
          header.some(cell => cell.toLowerCase() === value.toLowerCase())
        );
      });
      const nameText = clean($paragraphs.first().text());
      const pointsText = clean($paragraphs.eq(1).text());
      const hasOptions = $paragraphs.toArray().some(paragraph => {
        const value = clean($(paragraph).text());
        return /(?:Equipement|Équipement|Equipment)\s*:/i.test(value) &&
          /(?:Mots-clés de faction|Mots clés de faction|Faction keywords)\s*:/i.test(value);
      });
      return hasStats && hasWeapons && hasOptions &&
        Boolean(nameText) && !/^\d[\d\s]*$/.test(nameText) &&
        /^\d[\d\s]*$/.test(pointsText);
    });
    const allCardsAreSingleModel = legacyCardCells.length > 0 &&
      legacyCardCells.every(cellNode =>
        parseHeading($(cellNode).children("p").first().text()).models === 1
      );

    if (allCardsAreSingleModel) {
      for (const cellNode of legacyCardCells) {
        const $cell = $(cellNode);
        const $paragraphs = $cell.children("p");
        const $tables = $cell.children("table");
        const $stats = $tables.filter((__, table) => {
          const header = rowsOf(table)[0] || [];
          return ["M", "E", "SV", "PV", "CD", "CO"].every(value =>
            header.some(cell => cell.toUpperCase() === value)
          );
        }).first();
        const $weapons = $tables.filter((__, table) => {
          const header = rowsOf(table)[0] || [];
          return ["Portée", "A", "C/T", "F", "PA", "D", "Capacités"].every(value =>
            header.some(cell => cell.toLowerCase() === value.toLowerCase())
          );
        }).first();
        const $options = $paragraphs.filter((__, paragraph) => {
          const value = clean($(paragraph).text());
          return /(?:Equipement|Équipement|Equipment)\s*:/i.test(value) &&
            /(?:Mots-clés de faction|Mots clés de faction|Faction keywords)\s*:/i.test(value);
        }).first();
        $paragraphs.first().addClass("nom");
        $paragraphs.eq(1).addClass("cout");
        $options.addClass("options");
        $stats.addClass("profil").wrap('<div class="cont-profil type-profil-1"></div>');
        $weapons.addClass("profil").wrap('<div class="cont-profil type-profil-4"></div>');
      }
    }
  }

  $(".nom").each((_, headingNode) => {
    const $heading = $(headingNode);
    const $scope = findCardScope($heading);
    const parsedHeading = parseHeading($heading.text());
    if (!parsedHeading.name) return;
    const precedingAnnotations = precedingHeadingAnnotations($heading);
    if (!parsedHeading.warlordLabel && precedingAnnotations.warlordLabel) {
      parsedHeading.warlordLabel = precedingAnnotations.warlordLabel;
      parsedHeading.isWarlord = true;
    }
    if (!parsedHeading.roleLabel && precedingAnnotations.roleLabel) {
      parsedHeading.roleLabel = precedingAnnotations.roleLabel;
      parsedHeading.isLeader = /^(Meneur|Leader)$/i.test(precedingAnnotations.roleLabel);
      parsedHeading.isSupport = /^(Appui|Support)$/i.test(precedingAnnotations.roleLabel);
    }

    const pointsText = clean(safeCheerioFind($scope, ".cout").first().text());
    const pointsMatch = pointsText.match(/\d[\d\s]*/);
    const unitPoints = pointsMatch ? Number(pointsMatch[0].replace(/\s/g, "")) : null;
    if (unitPoints !== null && (!Number.isFinite(unitPoints) || unitPoints < 0 || unitPoints > 10000)) return;

    const $options = safeCheerioFind($scope, ".options").first().clone();
    safeCheerioFind($options, ".figs").remove();
    const optionsText = clean(textWithSeparators($options[0]));
    const equipment = labelledValue(optionsText,
      ["Equipement", "Équipement", "Equipment"],
      ["Aptitudes", "Abilities", "Mots-clés", "Mots clés", "Keywords",
        "Mots-clés de faction", "Mots clés de faction", "Faction keywords",
        "Etiquettes", "Étiquettes", "Optimisations", "Enhancements"]);
    const abilitiesText = labelledValue(optionsText,
      ["Aptitudes", "Abilities"],
      ["Equipement", "Équipement", "Equipment", "Mots-clés", "Mots clés",
        "Keywords", "Mots-clés de faction", "Mots clés de faction",
        "Faction keywords", "Etiquettes", "Étiquettes", "Optimisations", "Enhancements"]);
    const keywordsText = labelledValue(optionsText,
      ["Mots-clés", "Mots clés", "Keywords"],
      ["Equipement", "Équipement", "Equipment", "Aptitudes", "Abilities",
        "Mots-clés de faction", "Mots clés de faction", "Faction keywords",
        "Etiquettes", "Étiquettes", "Optimisations", "Enhancements"]);
    let factionText = labelledValue(optionsText,
      ["Mots-clés de faction", "Mots clés de faction", "Faction keywords",
        "Etiquettes", "Étiquettes"],
      ["Equipement", "Équipement", "Equipment", "Aptitudes", "Abilities",
        "Mots-clés", "Mots clés", "Keywords", "Optimisations", "Enhancements"]);
    let enhancementsText = labelledValue(optionsText,
      ["Optimisations", "Enhancements"],
      ["Equipement", "Équipement", "Equipment", "Aptitudes", "Abilities",
        "Mots-clés", "Mots clés", "Keywords", "Mots-clés de faction",
        "Mots clés de faction", "Faction keywords", "Etiquettes", "Étiquettes"]);

    const statsProfiles = [];
    safeCheerioFind($scope, ".cont-profil.type-profil-1 table.profil, .type-profil-1 table.profil").each((__, table) => {
      const rows = rowsOf(table);
      for (const cells of rows) {
        if (cells[0] && /^M$/i.test(cells[0])) continue;
        if (cells.length < 6) continue;
        const values = cells.slice(0, 6);
        if (!/^(?:\d+"?|-)$/.test(values[0]) || !/^\d+$/.test(values[1]) ||
            !/^\d+\+{1,2}(?:\/\d+\+{1,2})?(?:\s*\([^)]*\))?$/.test(values[2]) || !/^\d+$/.test(values[3]) ||
            !/^\d+\+?$/.test(values[4]) || !/^\d+$/.test(values[5])) continue;
        statsProfiles.push({
          stats: {
            M:values[0],
            T:values[1],
            SV:values[2],
            W:values[3],
            LD:values[4],
            OC:values[5],
            InvSv: values[2].includes("/") ? values[2].split("/").slice(1).join("/").trim() : ""
          },
          sourceStats: { M:values[0], E:values[1], SV:values[2], PV:values[3], CD:values[4], CO:values[5] },
          modelName: cells[6] || parsedHeading.name
        });
      }
    });

    const modelPartRule = resolveAlnNonModelComponentRule(
      parsedHeading.name,
      parsedHeading.modelCounts,
      factionText
    );
    if (modelPartRule) {
      factionText = removeAlnComponentFactionSuffix(factionText,modelPartRule.componentName);
    }
    const modelComponents = modelPartRule ? [{
      name: modelPartRule.componentName,
      count: modelPartRule.listedModelCounts[1],
      kind: modelPartRule.kind,
      attachedTo: modelPartRule.attachedTo,
      countsAsModel: false,
      description: modelPartRule.description
    }] : [];

    const weapons = [];
    safeCheerioFind($scope, ".cont-profil.type-profil-4 table.profil, .type-profil-4 table.profil").each((__, table) => {
      for (const cells of rowsOf(table)) {
        const first = cells[0] || "";
        if (!first || /^(Portée|M|E|SV|PV|CD|CO)$/i.test(first)) continue;
        if (cells.length < 7) continue;
        const range = cells[1] || "";
        const melee = /m[éeê]l[ée]e/i.test(range);
        weapons.push({
          name: first,
          Range: melee ? "Mêlée" : range,
          A: cells[2] || "",
          BSWS: cells[3] || "",
          S: cells[4] || "",
          AP: cells[5] || "",
          D: cells[6] || "",
          Keywords: cells[7] || "-",
          weaponType: melee ? "melee" : "ranged"
        });
      }
    });

    let modelBreakdown = [];
    let modelCompositionKnown = true;


    function modelKeyForParser(value) {
      return clean(value).normalize("NFD").replace(/[\\u0300-\\u036f]/g,"")
        .replace(/[’‘]/g,"'").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
    }
    const modelEquipment = [];
    safeCheerioFind($scope, ".figs").each((__, figsNode) => {
      const $figs = $(figsNode);
      const childNodes = $figs.contents().toArray();
      const modelLabels = childNodes
        .map((node, index) => ({ node, index }))
        .filter(({node}) => node.type === "tag" && $(node).hasClass("libelle"));

      if (modelLabels.length) {
        // Some ALN cards put several named model loadouts in one .figs block.
        // Each .libelle element starts one model section; its following sibling
        // nodes contain that model's equipment until the next .libelle element.
        for (let index = 0; index < modelLabels.length; index++) {
          const label = modelLabels[index];
          const nextLabel = modelLabels[index + 1];
          const segment = childNodes
            .slice(label.index + 1, nextLabel ? nextLabel.index : childNodes.length)
            .map(textWithSeparators)
            .join(" ");
          const equipmentMatch = segment.match(/^\s*(?:Equipement|Équipement)\s*:\s*([\s\S]*)$/i);
          if (!equipmentMatch) continue;
          const rawModelName = clean($(label.node).text()).replace(/^\+\s*/, "");
          const modelCountMatch = rawModelName.match(/\s*\((\d+)\)\s*$/);
          const parsedModelCount = modelCountMatch ? Number(modelCountMatch[1]) : null;
          const hasValidModelCount = parsedModelCount === null ||
            (Number.isInteger(parsedModelCount) && parsedModelCount > 0);
          const modelName = modelCountMatch && hasValidModelCount
            ? clean(rawModelName.slice(0, modelCountMatch.index))
            : rawModelName;
          if (!hasValidModelCount) modelCompositionKnown = false;
          const rawEquipmentText = clean(equipmentMatch[1]);
          const metadataIndex = rawEquipmentText.search(
            /\b(?:Mots[- ]clés(?: de faction)?|Keywords|Aptitudes|Abilities|Optimisations|Enhancements)\s*:/i
          );
          const equipmentText = clean(
            metadataIndex >= 0 ? rawEquipmentText.slice(0,metadataIndex) : rawEquipmentText
          );
          if (!modelName || !equipmentText) continue;
          modelEquipment.push({
            modelName,
            ...(parsedModelCount !== null && hasValidModelCount
              ? {modelCount:parsedModelCount}
              : {}),
            equipment:equipmentText,
            items:parseEquipmentItems(equipmentText)
          });
        }
        return;
      }

      const extra = clean(textWithSeparators(figsNode));
      const equipmentLabels = [...extra.matchAll(/(?:Equipement|Équipement)\s*:/gi)];
      // The Sanctifiers card is a verified ALN exception: it has no Unit-profile
      // statline table, but explicitly names each specialist model before its
      // own equipment label. Recover only these four source-declared labels;
      // the four unnamed Sanctifiers remain the arithmetic remainder.
      const sanctifierModelLabels = parsedHeading.name === "Sanctificateurs"
        ? [
            "Assassin du Culte de la Mort",
            "Miraculiste",
            "Missionnaire",
            "Salvationniste"
          ]
        : [];
      if (sanctifierModelLabels.length && equipmentLabels.length === 4) {
        const escapedLabels = sanctifierModelLabels.map(name =>
          name.split("").map(character =>
            "\\^$.*+?()[]{}|".includes(character) ? "\\" + character : character
          ).join("")
        );
        const labelPattern = new RegExp(
          "(^|\\s)(" + escapedLabels.join("|") +
          ")(?:\\s*\\((\\d+)\\))?\\s*(?:Equipement|Équipement)\\s*:",
          "gi"
        );
        const labels = [...extra.matchAll(labelPattern)];
        if (labels.length === sanctifierModelLabels.length &&
            new Set(labels.map(match => match[2].toLowerCase())).size === sanctifierModelLabels.length) {
          for (let index = 0; index < labels.length; index++) {
            const label = labels[index];
            const nextLabel = labels[index + 1];
            const sectionEnd = nextLabel ? nextLabel.index : extra.length;
            const section = extra.slice(label.index + label[0].length, sectionEnd);
            const metadata = section.search(
              /\b(?:Mots[- ]clés(?: de faction)?|Keywords|Aptitudes|Abilities|Optimisations|Enhancements)\s*:/i
            );
            const equipmentText = clean(metadata >= 0 ? section.slice(0,metadata) : section);
            if (!equipmentText) {
              modelEquipment.length = 0;
              break;
            }
            modelEquipment.push({
              modelName: clean(label[2]),
              modelCount: Number(label[3] || 1),
              equipment: equipmentText,
              items: parseEquipmentItems(equipmentText)
            });
          }
          if (modelEquipment.length === labels.length) return;
          modelEquipment.length = 0;
        }
      }
      // This ALN Rogue Trader card uses a plain-text .figs paragraph
      // rather than .libelle elements. Its four model labels and four
      // equipment sections are explicit and sum to the four-model unit.
      // Recover only this complete, exact label set; otherwise keep the
      // conservative generic parser path.
      const rogueTraderModelLabels = parsedHeading.name === "Entourage de Libre Marchand"
        ? [
            "Adepte Réjuvénat",
            "Assassin du Culte de la Mort",
            "Lectro-Maestro",
            "Libre-Marchand"
          ]
        : [];
      if (rogueTraderModelLabels.length && equipmentLabels.length === 4) {
        const escapedLabels = rogueTraderModelLabels.map(name =>
          name.split("").map(character =>
            "\\^$.*+?()[]{}|".includes(character) ? "\\" + character : character
          ).join("")
        );
        const labelPattern = new RegExp(
          "(^|\\s)(" + escapedLabels.join("|") +
          ")(?:\\s*\\((\\d+)\\))?\\s*(?:Equipement|Équipement)\\s*:",
          "gi"
        );
        const labels = [...extra.matchAll(labelPattern)];
        const declaredTotal = labels.reduce((sum,label) => sum + Number(label[3] || 1),0);
        if (
          labels.length === rogueTraderModelLabels.length &&
          new Set(labels.map(label => label[2].toLowerCase())).size === rogueTraderModelLabels.length &&
          declaredTotal === parsedHeading.models
        ) {
          for (let index = 0; index < labels.length; index++) {
            const label = labels[index];
            const nextLabel = labels[index + 1];
            const sectionEnd = nextLabel ? nextLabel.index : extra.length;
            const section = extra.slice(label.index + label[0].length,sectionEnd);
            const metadata = section.search(
              /\b(?:Mots[- ]clés(?: de faction)?|Keywords|Aptitudes|Abilities|Optimisations|Enhancements)\s*:/i
            );
            const equipmentText = clean(metadata >= 0 ? section.slice(0,metadata) : section);
            if (!equipmentText) {
              modelEquipment.length = 0;
              break;
            }
            modelEquipment.push({
              modelName: clean(label[2]),
              modelCount: Number(label[3] || 1),
              equipment: equipmentText,
              items: parseEquipmentItems(equipmentText)
            });
          }
          if (modelEquipment.length === labels.length) return;
          modelEquipment.length = 0;
        }
      }

      if (equipmentLabels.length > 1) {
        // Some ALN pages flatten several named model loadouts into one text
        // node instead of using .libelle elements. Recover the sections only
        // when every Unit-profile model name is explicitly followed by its own
        // Equipement label and the declared counts sum to the card total.
        const profileNames = [...new Set(statsProfiles
          .map(profile => clean(profile.modelName))
          .filter(Boolean))]
          .sort((left,right) => right.length - left.length);
        const escapedNames = profileNames.map(name =>
          name.split("").map(character =>
            "\\^$.*+?()[]{}|".includes(character) ? "\\" + character : character
          ).join("")
        );
        const labelPattern = profileNames.length
          ? new RegExp(
              "(^|\\s)(" + escapedNames.join("|") +
              ")(?:\\s*\\((\\d+)\\))?\\s*(?:Equipement|Équipement)\\s*:",
              "gi"
            )
          : null;
        const labels = labelPattern ? [...extra.matchAll(labelPattern)] : [];
        const resolvedLabels = labels.map(match => {
          const profile = statsProfiles.find(candidate =>
            clean(candidate.modelName).toLowerCase() === clean(match[2]).toLowerCase()
          );
          return {
            match,
            profile,
            count: Number(match[3] || 1),
            start: match.index + match[0].length
          };
        });
        const allProfilesCovered =
          profileNames.length === statsProfiles.length &&
          resolvedLabels.length === statsProfiles.length &&
          resolvedLabels.every(label => Boolean(label.profile)) &&
          new Set(resolvedLabels.map(label => clean(label.profile.modelName).toLowerCase())).size === statsProfiles.length;
        const declaredModelTotal = resolvedLabels.reduce((sum,label) => sum + label.count,0);

        if (allProfilesCovered && declaredModelTotal === parsedHeading.models) {
          for (let index = 0; index < resolvedLabels.length; index++) {
            const label = resolvedLabels[index];
            const nextLabel = resolvedLabels[index + 1];
            const sectionEnd = nextLabel ? nextLabel.match.index : extra.length;
            const section = extra.slice(label.start,sectionEnd);
            const metadata = section.search(
              /\b(?:Mots[- ]clés(?: de faction)?|Keywords|Aptitudes|Abilities|Optimisations|Enhancements)\s*:/i
            );
            const equipmentText = clean(metadata >= 0 ? section.slice(0,metadata) : section);
            if (!equipmentText) {
              modelEquipment.length = 0;
              break;
            }
            modelEquipment.push({
              modelName:label.profile.modelName,
              modelCount:label.count,
              equipment:equipmentText,
              items:parseEquipmentItems(equipmentText)
            });
          }
          if (modelEquipment.length === resolvedLabels.length) return;
        }

        // A legacy ALN .figs paragraph can explicitly describe all but one
        // model type shown in the Unit-profile table. When every parsed label
        // maps to a distinct profile and exactly one profile remains, preserve
        // those explicit loadouts and let the composition resolver assign
        // only the arithmetic remainder to that sole source-declared profile.
        const profilesNotCoveredByNamedEquipment = statsProfiles.filter(profile =>
          !resolvedLabels.some(label =>
            label.profile &&
            clean(label.profile.modelName).toLowerCase() === clean(profile.modelName).toLowerCase()
          )
        );
        const explicitNamedModelCount = resolvedLabels.reduce(
          (sum,label) => sum + label.count,
          0
        );
        const canRecoverSingleRemainderProfile =
          equipmentLabels.length === resolvedLabels.length &&
          resolvedLabels.length === statsProfiles.length - 1 &&
          resolvedLabels.length > 0 &&
          resolvedLabels.every(label =>
            Boolean(label.profile) && Number.isInteger(label.count) && label.count > 0
          ) &&
          new Set(resolvedLabels.map(label =>
            clean(label.profile.modelName).toLowerCase()
          )).size === resolvedLabels.length &&
          profilesNotCoveredByNamedEquipment.length === 1 &&
          explicitNamedModelCount < parsedHeading.models;
        if (canRecoverSingleRemainderProfile) {
          for (let index = 0; index < resolvedLabels.length; index++) {
            const label = resolvedLabels[index];
            const nextLabel = resolvedLabels[index + 1];
            const sectionEnd = nextLabel ? nextLabel.match.index : extra.length;
            const section = extra.slice(label.start,sectionEnd);
            const metadata = section.search(
              /\\b(?:Mots[- ]clés(?: de faction)?|Keywords|Aptitudes|Abilities|Optimisations|Enhancements)\\s*:/i
            );
            const equipmentText = clean(metadata >= 0 ? section.slice(0,metadata) : section);
            if (!equipmentText) {
              modelEquipment.length = 0;
              break;
            }
            modelEquipment.push({
              modelName:label.profile.modelName,
              modelCount:label.count,
              equipment:equipmentText,
              items:parseEquipmentItems(equipmentText)
            });
          }
          if (modelEquipment.length === resolvedLabels.length) return;
          modelEquipment.length = 0;
        }

        // Some ALN .figs blocks start with a named model loadout that is not
        // repeated in the Unit-profile table, then list the remaining model
        // profiles by name. Recover that leading model only when every other
        // profile has exactly one explicit section and precisely one profile
        // remains for the arithmetic remainder. The remainder is therefore
        // assigned to a single, source-declared model type rather than guessed.
        const firstResolvedLabel = resolvedLabels[0];
        const unassignedProfiles = statsProfiles.filter(profile =>
          !resolvedLabels.some(label =>
            label.profile &&
            clean(label.profile.modelName).toLowerCase() === clean(profile.modelName).toLowerCase()
          )
        );
        const leadingSection = firstResolvedLabel
          ? extra.slice(0,firstResolvedLabel.match.index)
          : "";
        const leadingEquipmentMatch = leadingSection.match(
          /^\s*(.*?)\s*(?:Equipement|Équipement)\s*:\s*([\s\S]*)$/i
        );
        const leadingModelLabel = clean(leadingEquipmentMatch?.[1] || "");
        const leadingCountMatch = leadingModelLabel.match(/\s*\((\d+)\)\s*$/);
        const leadingModelName = clean(
          leadingCountMatch
            ? leadingModelLabel.slice(0,leadingCountMatch.index)
            : leadingModelLabel
        );
        const leadingModelCount = Number(leadingCountMatch?.[1] || 1);
        const leadingEquipmentText = clean(leadingEquipmentMatch?.[2] || "");
        const canRecoverLeadingModel =
          equipmentLabels.length === resolvedLabels.length + 1 &&
          resolvedLabels.length === statsProfiles.length - 1 &&
          resolvedLabels.every(label => Boolean(label.profile)) &&
          unassignedProfiles.length === 1 &&
          firstResolvedLabel &&
          firstResolvedLabel.match.index > equipmentLabels[0].index &&
          Boolean(leadingModelName) &&
          Boolean(leadingEquipmentText) &&
          Number.isInteger(leadingModelCount) &&
          leadingModelCount > 0;
        if (canRecoverLeadingModel) {
          modelEquipment.push({
            modelName:leadingModelName,
            modelCount:leadingModelCount,
            equipment:leadingEquipmentText,
            items:parseEquipmentItems(leadingEquipmentText)
          });
          for (let index = 0; index < resolvedLabels.length; index++) {
            const label = resolvedLabels[index];
            const nextLabel = resolvedLabels[index + 1];
            const sectionEnd = nextLabel ? nextLabel.match.index : extra.length;
            const section = extra.slice(label.start,sectionEnd);
            const metadata = section.search(
              /\b(?:Mots[- ]clés(?: de faction)?|Keywords|Aptitudes|Abilities|Optimisations|Enhancements)\s*:/i
            );
            const equipmentText = clean(metadata >= 0 ? section.slice(0,metadata) : section);
            if (!equipmentText) {
              modelEquipment.length = 0;
              break;
            }
            modelEquipment.push({
              modelName:label.profile.modelName,
              modelCount:label.count,
              equipment:equipmentText,
              items:parseEquipmentItems(equipmentText)
            });
          }
          if (modelEquipment.length === resolvedLabels.length + 1) return;
          modelEquipment.length = 0;
        }

        // If a complete profile-name/count mapping cannot be proven, retain
        // the unresolved record rather than merging equipment across models.
        modelEquipment.length = 0;
        modelEquipment.push({
          modelName:"",
          equipment:extra,
          items:[]
        });
        return;
      }

      const match = extra.match(/^\+?\s*(.*?)\s*(?:Equipement|Équipement)\s*:\s*(.*)$/i);
      if (match) {
        const modelName = clean(match[1]).replace(/^\+\s*/, "");
        const equipmentText = clean(match[2]);
        modelEquipment.push({
          modelName,
          equipment:equipmentText,
          items:parseEquipmentItems(equipmentText)
        });
      }
    });

    // ALN groups the two differently equipped Missionaries into one
    // "Missionnaire (2)" text section. The pinned Agents catalogue contains
    // two distinct Missionary entries with mutually exclusive bundles:
    // Holy fire + Plasma gun + Sanctifier melee weapon, or Ministorum flamer
    // + Sanctifier melee weapon. Split only when the exact source quantities
    // and the Holy fire weapon profile are all present; otherwise keep the
    // original aggregate record so the resolver fails closed.
    if (parsedHeading.name === "Sanctificateurs") {
      const missionaryIndex = modelEquipment.findIndex(item =>
        modelKeyForParser(item.modelName) === modelKeyForParser("Missionnaire") &&
        Number(item.modelCount || 1) === 2
      );
      if (missionaryIndex >= 0) {
        const missionary = modelEquipment[missionaryIndex];
        const counts = new Map((missionary.items || []).map(item => [
          clean(item.name).toLowerCase(),
          Number(item.count || 1)
        ]));
        const exactLoadout =
          missionary.items?.length === 3 &&
          counts.get("fusil à plasma") === 1 &&
          counts.get("lance-flammes du ministorum") === 1 &&
          counts.get("arme de mêlée de sanctificateur") === 2 &&
          weapons.some(weapon => clean(weapon.name).toLowerCase() === "feu sacré");
        if (exactLoadout) {
          const melee = missionary.items.find(item =>
            clean(item.name).toLowerCase() === "arme de mêlée de sanctificateur"
          );
          const plasma = missionary.items.find(item =>
            clean(item.name).toLowerCase() === "fusil à plasma"
          );
          const flamer = missionary.items.find(item =>
            clean(item.name).toLowerCase() === "lance-flammes du ministorum"
          );
          modelEquipment.splice(
            missionaryIndex,
            1,
            {
              modelName:"Missionnaire - Fusil à plasma",
              modelCount:1,
              equipment:"Feu Sacré, Fusil à plasma, Arme de mêlée de Sanctificateur",
              items:[
                { name:"Feu Sacré", count:1 },
                { ...plasma, count:1 },
                { ...melee, count:1 }
              ]
            },
            {
              modelName:"Missionnaire - Lance-flammes",
              modelCount:1,
              equipment:"Lance-flammes du Ministorum, Arme de mêlée de Sanctificateur",
              items:[
                { ...flamer, count:1 },
                { ...melee, count:1 }
              ]
            }
          );
        }
      }
    }

    // Some ALN cards put the enhancement label after the last named model
    // inside .figs rather than in the ordinary .options paragraph. Read that
    // explicit metadata separately; never infer an enhancement from model
    // equipment or free-form notes.
    const figsEnhancements = safeCheerioFind($scope, ".figs").toArray().map(figsNode =>
      labelledValue(
        clean(textWithSeparators(figsNode)),
        ["Optimisations", "Enhancements"],
        ["Equipement", "Équipement", "Equipment", "Aptitudes", "Abilities",
          "Mots-clés", "Mots clés", "Keywords", "Mots-clés de faction",
          "Mots clés de faction", "Faction keywords", "Etiquettes", "Étiquettes"]
      )
    ).filter(Boolean);
    if (figsEnhancements.length) {
      enhancementsText = [enhancementsText, ...figsEnhancements].filter(Boolean).join(", ");
    }

    // Resolve the ALN model composition conservatively. A model profile row
    // represents a distinct catalogue model type; repeated named .figs blocks
    // are individual model instances and must be counted, not deduplicated.
    // This matters for mixed squads such as a Brokhyr Iron-master, one Ironkin
    // Assistant and three E-COGs with different equipment.
    function modelKey(value) {
      return clean(value)
        .replace(/[œŒ]/g, "oe")
        .replace(/[æÆ]/g, "ae")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[’‘]/g, "'")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
    }
    const totalModels = modelPartRule?.rosterModelCount ?? parsedHeading.models;
    const profileByName = new Map();
    for (const profile of statsProfiles) {
      const key = modelKey(profile.modelName);
      if (!key || profileByName.has(key)) {
        modelCompositionKnown = false;
        continue;
      }
      profileByName.set(key, profile);
    }

    if (statsProfiles.length === parsedHeading.modelCounts.length && (statsProfiles.length > 1 || modelEquipment.length === 0)) {
      modelBreakdown = statsProfiles.map((model, index) => ({
        name:model.modelName,
        count:parsedHeading.modelCounts[index],
        stats:model.stats
      }));
    } else if (statsProfiles.length === 1) {
      const base = statsProfiles[0];
      const baseKey = modelKey(base.modelName);
      const explicitCounts = new Map();
      for (const item of modelEquipment) {
        const key = modelKey(item.modelName);
        if (!key) {
          modelCompositionKnown = false;
          continue;
        }
        explicitCounts.set(key,(explicitCounts.get(key)||0)+Number(item.modelCount || 1));
      }
      const specialEntries = [...explicitCounts.entries()].filter(([key]) => key !== baseKey);
      const specialTotal = specialEntries.reduce((sum,[,count])=>sum+count,0);
      if (modelCompositionKnown && specialTotal <= totalModels) {
        modelBreakdown = specialEntries.map(([key,count]) => {
          const item = modelEquipment.find(line=>modelKey(line.modelName)===key);
          return {name:item.modelName,count,stats:base.stats};
        });
        const baseCount = totalModels - specialTotal;
        if (baseCount > 0) modelBreakdown.push({
          name:base.modelName || parsedHeading.name,
          count:baseCount,
          stats:base.stats
        });
      } else {
        modelCompositionKnown = false;
      }
    } else if (statsProfiles.length > 1 && modelEquipment.length > 0) {
      const explicitCounts = new Map();
      for (const item of modelEquipment) {
        const key = modelKey(item.modelName);
        if (!key) {
          modelCompositionKnown = false;
          continue;
        }
        // A named .figs model may be more specific than the Unit-profile row
        // (for example a Scout Pack Leader inside the aggregate Scouts row).
        // Keep its explicit count; the single-remainder guard below decides
        // whether one remaining profile can account for the other models.
        explicitCounts.set(key,(explicitCounts.get(key)||0)+Number(item.modelCount || 1));
      }
      const explicitTotal = [...explicitCounts.values()].reduce((sum,count)=>sum+count,0);
      const unassignedProfiles = [...profileByName.keys()].filter(key=>!explicitCounts.has(key));
      const remaining = totalModels - explicitTotal;
      const unprofiledExplicitKeys = [...explicitCounts.keys()].filter(key=>!profileByName.has(key));
      const canUseSingleRemainderProfileForNamedModels =
        unprofiledExplicitKeys.length > 0 &&
        unassignedProfiles.length === 1 &&
        remaining > 0 &&
        modelEquipment.length === explicitCounts.size;
      // Some ALN multi-model cards add one aggregate Unit profile labelled
      // with the roster unit plus "(SMC)" beside the individual model rows.
      // Ignore that row only when named .figs equipment accounts for every
      // model and all remaining profiles map to those explicit model labels.
      const unitNameKey = modelKey(parsedHeading.name);
      const aggregateProfile = unassignedProfiles.length === 1
        ? profileByName.get(unassignedProfiles[0])
        : null;
      const hasFullyCoveredAggregateSmcProfile =
        Boolean(aggregateProfile) &&
        remaining === 0 &&
        modelKey(aggregateProfile.modelName).startsWith(unitNameKey + " ") &&
        /\(\s*SMC\s*\)$/i.test(aggregateProfile.modelName);
      // ALN sometimes shows one real model profile plus an "Other figures" /
      // "Autres figurines" aggregate profile, while .figs explicitly names
      // every physical model. Ignore that aggregate row only when the named
      // loadouts are unique, sum exactly to the roster size, and include the
      // model represented by the non-aggregate profile.
      const hasFullyCoveredOtherFiguresAggregate =
        Boolean(aggregateProfile) &&
        ["other figures", "autres figurines"].includes(modelKey(aggregateProfile.modelName)) &&
        remaining === 0 &&
        explicitTotal === totalModels &&
        modelEquipment.length === explicitCounts.size &&
        [...profileByName.keys()].some(key =>
          !unassignedProfiles.includes(key) && explicitCounts.has(key)
        );
      if (modelCompositionKnown && remaining >= 0 &&
          ((unassignedProfiles.length === 0 && remaining === 0) ||
           (unassignedProfiles.length === 1 && remaining > 0) ||
           hasFullyCoveredAggregateSmcProfile ||
           hasFullyCoveredOtherFiguresAggregate ||
           canUseSingleRemainderProfileForNamedModels)) {
        // Preserve the model row order used by ALN's characteristic table.
        // Explicit .figs counts override the arithmetic remainder for that
        // model type; the sole unassigned profile receives the remainder.
        modelBreakdown = statsProfiles.flatMap(profile => {
          const key = modelKey(profile.modelName);
          const count = explicitCounts.get(key) ||
            (unassignedProfiles.length === 1 && unassignedProfiles[0] === key ? remaining : 0);
          return count > 0 ? [{
            name:profile.modelName,
            count,
            stats:profile.stats
          }] : [];
        });
        if (canUseSingleRemainderProfileForNamedModels || hasFullyCoveredOtherFiguresAggregate) {
          for (const key of unprofiledExplicitKeys) {
            const item = modelEquipment.find(line => modelKey(line.modelName) === key);
            const count = explicitCounts.get(key) || 0;
            if (item && count > 0) modelBreakdown.push({
              name:item.modelName,
              count,
              stats:null
            });
          }
        }
      } else {
        modelCompositionKnown = false;
      }
    } else if (statsProfiles.length === 0 && modelEquipment.length > 0) {
      // Named .figs records provide direct evidence for individual model
      // instances even when ALN omits the characteristic table. Count every
      // record (including repeated names) and leave only the arithmetic
      // remainder under the unit heading; never accept an unnamed record.
      const explicitCounts = new Map();
      for (const item of modelEquipment) {
        const key = modelKey(item.modelName);
        if (!key) {
          modelCompositionKnown = false;
          continue;
        }
        explicitCounts.set(key,(explicitCounts.get(key)||0)+Number(item.modelCount || 1));
      }
      const baseKey = modelKey(parsedHeading.name);
      const specialEntries = [...explicitCounts.entries()].filter(([key]) => key !== baseKey);
      const specialTotal = specialEntries.reduce((sum,[,count])=>sum+count,0);
      if (modelCompositionKnown && specialTotal <= totalModels) {
        modelBreakdown = specialEntries.map(([key,count]) => {
          const item = modelEquipment.find(line=>modelKey(line.modelName)===key);
          return {name:item.modelName,count,stats:null};
        });
        const baseCount = totalModels - specialTotal;
        if (baseCount > 0) modelBreakdown.push({
          name:parsedHeading.name,
          count:baseCount,
          stats:null
        });
      } else {
        modelCompositionKnown = false;
      }
    } else if (statsProfiles.length === 0 &&
        parsedHeading.modelCounts.length === 1 &&
        modelEquipment.length === 0) {
      // A single aggregate ALN model group with no per-model profiles or
      // individual loadouts can be represented as one model type. The
      // catalogue resolver must still find a unique model entry before export.
      modelBreakdown = [{name:parsedHeading.name,count:totalModels,stats:null}];
    } else {
      modelCompositionKnown = false;
    }

    // When ALN explicitly labels one distinct equipment section for every
    // physical model on the card, those named records are a complete model
    // roster even when the characteristics table uses incompatible model
    // labels. Only accept this fallback when every record is a single model,
    // every model name is unique, and the record count exactly equals the
    // declared unit size. This avoids inferring counts from partial loadouts.
    const individuallyNamedModelLoadouts =
      modelEquipment.length === totalModels &&
      modelEquipment.every(item => Number(item.modelCount || 1) === 1) &&
      new Set(modelEquipment.map(item => modelKey(item.modelName)).filter(Boolean)).size === totalModels;
    if (individuallyNamedModelLoadouts) {
      modelBreakdown = modelEquipment.map(item => ({
        name:item.modelName,
        count:1,
        stats:profileByName.get(modelKey(item.modelName))?.stats || null
      }));
      modelCompositionKnown = true;
    }

    if (!modelCompositionKnown || modelBreakdown.reduce((sum,row)=>sum+row.count,0)!==totalModels) {
      modelCompositionKnown = false;
      if (statsProfiles.length === 1) {
        modelBreakdown = [{
          name:statsProfiles[0].modelName || parsedHeading.name,
          count:totalModels,
          stats:statsProfiles[0].stats
        }];
      } else {
        modelBreakdown = [];
      }
    }

    const unitWarnings = [];
    if (!statsProfiles.length) unitWarnings.push("Aucun profil de caractéristiques n'a été détecté.");
    if (!weapons.length) unitWarnings.push("Aucun profil d'arme n'a été détecté.");
    if (!equipment) unitWarnings.push("Aucun bloc d'équipement n'a été détecté.");
    if (!modelCompositionKnown && totalModels > 1) {
      unitWarnings.push("La composition exacte des figurines n'a pas pu être déterminée sans ambiguïté.");
    }

    const unit = {
      name: parsedHeading.name,
      sourceName: parsedHeading.sourceName,
      roleLabel: parsedHeading.roleLabel,
      isLeader: parsedHeading.isLeader,
      isSupport: parsedHeading.isSupport,
      warlordLabel: parsedHeading.warlordLabel,
      isWarlord: parsedHeading.isWarlord,
      models: totalModels,
      modelCounts: modelPartRule ? [modelPartRule.rosterModelCount] : parsedHeading.modelCounts,
      ...(modelPartRule ? {
        listedModelCounts: parsedHeading.modelCounts,
        listedPhysicalParts: parsedHeading.models,
        modelComponents
      } : {}),
      modelBreakdown,
      modelCompositionKnown,
      copies: parsedHeading.copies,
      points: unitPoints,
      stats: statsProfiles[0]?.stats || {},
      weapons,
      abilities: abilitiesText ? abilitiesText.split(/,\s*/).map(clean).filter(Boolean) : [],
      equipment: equipment ? [equipment] : [],
      equipmentItems: parseEquipmentItems(equipment),
      modelEquipment,
      keywords: keywordsText ? keywordsText.split(/[,;]/).map(clean).filter(Boolean) : [],
      factionKeywords: factionText ? factionText.split(/[,;]/).map(clean).filter(Boolean) : [],
      enhancements: enhancementsText ? [enhancementsText] : [],
      warnings: unitWarnings
    };
    for (let copy = 0; copy < parsedHeading.copies; copy++) units.push({ ...unit, warnings:[...unitWarnings] });
  });

  const warnings = [];
  if (!units.some(unit => Array.isArray(unit.factionKeywords) && unit.factionKeywords.length)) {
    warnings.push("Aucun mot-clé de faction n'a été détecté dans les fiches ALN.");
  }
  if (!units.length) warnings.push("Aucune unité détectée à partir des blocs ALN.");

  const hasCompleteUnitPointValues = units.length > 0 &&
    units.every(unit => Number.isFinite(unit.points));
  const baseUnitPoints = hasCompleteUnitPointValues
    ? units.reduce((sum, unit) => sum + unit.points, 0)
    : null;
  const sectionPointTotals = $("td.repart").toArray().map(node => {
    const sectionText = clean($(node).text());
    const match = sectionText.match(/(\d[\d\s]*)\s+points?\b/i);
    return match ? Number(match[1].replace(/\s/g,"")) : null;
  }).filter(value => Number.isFinite(value) && value >= 0);
  const sectionPointTotal = sectionPointTotals.length
    ? sectionPointTotals.reduce((sum,value) => sum + value,0)
    : null;
  const points = sectionPointTotal === null ? baseUnitPoints : sectionPointTotal;

  if (sectionPointTotal !== null && baseUnitPoints !== null && sectionPointTotal !== baseUnitPoints) {
    warnings.push(
      "La somme des sous-totaux ALN (" + sectionPointTotal +
      " points) diffère de la somme des coûts de base des cartes (" +
      baseUnitPoints + " points); des suppléments de points sont affichés dans les fiches."
    );
  }
  const titlePointsMatch = title.match(/\[\s*(\d[\d\s]*)\s*points?\s*\]/i);
  if (titlePointsMatch) {
    const titlePoints = Number(titlePointsMatch[1].replace(/\s/g,""));
    if (points !== null && titlePoints !== points) {
      warnings.push(
        "Le titre ALN annonce " + titlePoints +
        " points, alors que les sous-totaux des sections totalisent " +
        points + " points."
      );
    }
  }

  return {
    title,
    // ALN exposes faction identity on each unit card, not as a reliable
    // roster-wide faction. Keep this field unset for multi-faction routing.
    faction: "Non spécifiée",
    points,
    units,
    warnings,
    sourceUrl: ""
  };
}
function parseAlnHtml(html) {
  const lines = htmlToLines(html);
  const units = [];
  const warnings = [];
  const sectionNames = new Set(["Héros épiques","Héros","Ligne","Infanterie","Cavalerie","Véhicules","Monstres","Transports","Appui","Soutien","Attaque rapide","Élite","Seigneur de guerre","Fortifications","Autres"]);
  const starts = [];
  let category = "Unités";
  let faction = "";
  let armyPoints = null;

  const header = ["M","E","SV","PV","CD","CO"];
  function tokensFrom(start, maxLines = 14) {
    return lines.slice(start, start + maxLines).join(" ").replace(/\s+/g, " ").trim().split(" ");
  }
  function lineAfterTokens(start, count) {
    let found = 0;
    for (let k = start; k < lines.length; k++) {
      found += lines[k].split(/\s+/).filter(Boolean).length;
      if (found >= count) return k + 1;
    }
    return lines.length;
  }

  function precedingHeadingAnnotations(headingIndex) {
    const annotations = {};
    for (let cursor = headingIndex - 1; cursor >= 0 && headingIndex - cursor <= 4; cursor--) {
      const line = String(lines[cursor] || "").trim();
      const warlord = line.match(/^\[(Seigneur\s+de\s+Guerre|Warlord)\]$/i);
      if (warlord) {
        annotations.warlordLabel = annotations.warlordLabel || warlord[1];
        continue;
      }
      const role = line.match(/^(Meneur|Leader|Appui|Support)\s*:?$/i);
      if (role) {
        annotations.roleLabel = annotations.roleLabel || role[1];
        continue;
      }
      break;
    }
    return annotations;
  }

  for (let i = 0; i < lines.length; i++) {
    if (sectionNames.has(lines[i])) category = lines[i];
    const factionMatch = lines[i].match(/Mots-clés de faction\s*:\s*(.+)$/i);
    if (factionMatch) {
      const values = factionMatch[1].split(/[,;]/).map(x => x.trim()).filter(Boolean);
      if (values.length) faction = values[values.length - 1];
    }
    const total = lines[i].match(/^Points\s*[:|]\s*(\d+)/i);
    if (total) armyPoints = Number(total[1]);

    const candidate = tokensFrom(i);
    if (candidate.length < 12 || !header.every((v, n) => candidate[n]?.toUpperCase() === v)) continue;
    const statLine = candidate.slice(6, 12).join(" ");
    const stats = parseStatLine(statLine);
    if (!stats) continue;

    let heading = null;
    let headingIndex = i - 1;
    let headingWithoutPoints = null;
    for (let back = 1; back <= 5 && i - back >= 0; back++) {
      const joined = lines.slice(i - back, i).join(" ").replace(/\s+/g, " ").trim();
      const parsed = parseUnitHeading(joined);
      if (!parsed) continue;
      if (Number.isFinite(parsed.points)) {
        heading = parsed;
        headingIndex = i - back;
        break;
      }
      if (!headingWithoutPoints) {
        headingWithoutPoints = { parsed, index: i - back };
      }
    }
    if (!heading && headingWithoutPoints) {
      heading = headingWithoutPoints.parsed;
      headingIndex = headingWithoutPoints.index;
    }
    if (!heading) continue;
    const annotations = precedingHeadingAnnotations(headingIndex);
    if (!heading.warlordLabel && annotations.warlordLabel) {
      heading.warlordLabel = annotations.warlordLabel;
      heading.isWarlord = true;
    }
    if (!heading.roleLabel && annotations.roleLabel) {
      heading.roleLabel = annotations.roleLabel;
      heading.isLeader = /^(Meneur|Leader)$/i.test(annotations.roleLabel);
      heading.isSupport = /^(Appui|Support)$/i.test(annotations.roleLabel);
    }
    const dataEnd = lineAfterTokens(i, 12);
    if (!starts.some(s => s.index === headingIndex)) starts.push({ index: headingIndex, dataEnd, heading, stats, category });
  }

  starts.sort((a,b) => a.index - b.index);
  for (let n = 0; n < starts.length; n++) {
    const s = starts[n], end = starts[n + 1]?.index ?? lines.length;
    const block = lines.slice(s.dataEnd, end);
    const weapons = [], abilities = [], equipment = [], keywords = [], factionKeywords = [], enhancements = [], unitWarnings = [];
    let inWeapons = true;
    for (const line of block) {
      if (line.startsWith("Portée") && line.includes("A") && line.includes("C/T") && line.includes("PA")) { continue; }
      if (/^(Equipement|Équipement)\s*:/i.test(line)) { inWeapons = false; equipment.push(line.split(":").slice(1).join(":").trim()); continue; }
      if (/^Aptitudes\s*:/i.test(line)) { inWeapons = false; abilities.push(...line.split(":").slice(1).join(":").split(/,\s*/).map(x => x.trim()).filter(Boolean)); continue; }
      if (/^Mots-clés de faction\s*:/i.test(line)) { factionKeywords.push(...line.split(":").slice(1).join(":").split(/[,;]/).map(x => x.trim()).filter(Boolean)); continue; }
      if (/^Mots-clés\s*:/i.test(line)) { keywords.push(...line.split(":").slice(1).join(":").split(/[,;]/).map(x => x.trim()).filter(Boolean)); continue; }
      if (/^(Optimisations|Enhancements)\s*:/i.test(line)) { inWeapons = false; enhancements.push(line.split(":").slice(1).join(":").trim()); continue; }
      if (inWeapons) {
        const weapon = parseWeapon(line);
        if (weapon) weapons.push(weapon);
      }
    }
    if (!weapons.length) unitWarnings.push("Aucune arme détectée dans le profil ALN.");
    if (!abilities.length) unitWarnings.push("Aucune aptitude détectée.");
    const unitName = s.heading.name.replace(/\s+\\[.*\\]$/, "");
    const parsedUnit = {
      name: unitName,
      points: s.heading.points ?? null,
      models: parseUnitCount(unitName),
      category: s.category,
      roleLabel:s.heading.roleLabel || "",
      isLeader:/^(Meneur|Leader)$/i.test(s.heading.roleLabel || ""),
      isSupport:/^(Appui|Support)$/i.test(s.heading.roleLabel || ""),
      warlordLabel:s.heading.warlordLabel || "",
      isWarlord:Boolean(s.heading.warlordLabel) || s.heading.isWarlord === true,
      stats: s.stats,
      weapons,
      abilities: [...new Set(abilities)],
      equipment,
      keywords: [...new Set(keywords)],
      factionKeywords: [...new Set(factionKeywords)],
      enhancements: [...new Set(enhancements)],
      warnings: unitWarnings
    };
    for (let copy = 0; copy < s.heading.copies; copy++) units.push({ ...parsedUnit, warnings: [...unitWarnings] });
  }

  if (!faction) {
    const factionLine = lines.find(x => /^Mots-clés de faction\s*:/i.test(x));
    if (factionLine && !faction) {
      const values = factionLine.split(":").slice(1).join(":").trim().split(/[,;]/).map(x => x.trim()).filter(Boolean);
      faction = values[values.length - 1] || "";
    }
  }
  if (!faction) warnings.push("Faction non identifiée automatiquement à partir de la page.");
  if (armyPoints === null) {
    armyPoints = units.length && units.every(unit => Number.isFinite(unit.points))
      ? units.reduce((sum, unit) => sum + unit.points, 0)
      : null;
  }
  if (!units.length) warnings.push("Le format de cette page ALN n'a pas été reconnu.");
  return { title: "Liste ALN", faction: faction || "Non spécifiée", points: armyPoints, units, warnings, sourceUrl: "" };
}
const PROFILE_TYPE_IDS = {
  "Unit": "c547-1836-d8a-ff4f",
  "Abilities": "9cc3-6d83-4dd3-9b64",
  "Ranged Weapons": "f77d-b953-8fa4-b762",
  "Melee Weapons": "8a40-4aaa-c780-9046"
};
const CHARACTERISTIC_TYPE_IDS = {};
const MELEE_CHARACTERISTIC_TYPE_IDS = {
  Range: "914c-b413-91e3-a132", A: "2337-daa1-6682-b110",
  WS: "95d1-95f-45b4-11d6", S: "ab33-d393-96ce-ccba",
  AP: "41a0-1301-112a-e2f2", D: "3254-9fe6-d824-513e",
  Keywords: "893f-9000-ccf7-648e"
};
function profile(name, typeName, characteristics) {
  const typeIds = typeName === "Melee Weapons" ? MELEE_CHARACTERISTIC_TYPE_IDS : CHARACTERISTIC_TYPE_IDS;
  const chars = Object.entries(characteristics).map(([k,v]) =>
    `<characteristic name="${esc(k)}"${typeIds[k] ? ` typeId="${typeIds[k]}"` : ""}>${esc(v)}</characteristic>`
  ).join("");
  return `<profile id="${uid()}" name="${esc(name)}" hidden="false" typeId="${PROFILE_TYPE_IDS[typeName] || uid()}" typeName="${esc(typeName)}" from="entry"><characteristics>${chars}</characteristics></profile>`;
}
function abilityProfiles(names) {
  return names.map(name => profile(name, "Abilities", { Description:"Description complète non fournie par la page ALN." })).join("");
}
function weaponProfile(w) {
  return profile(w.name, /m[éeê]l[ée]e/i.test(w.Range) ? "Melee Weapons" : "Ranged Weapons", {
    Range:w.Range, A:w.A, [ /m[éeê]l[ée]e/i.test(w.Range) ? "WS" : "BS" ]:w.BSWS, S:w.S, AP:w.AP, D:w.D, Keywords:w.Keywords
  });
}
const DARK_ANGELS_CATALOGUE = {
  id: "470a-6daa-9014-12df", revision: "21",
  name: "Imperium - Adeptus Astartes - Dark Angels",
  forceEntryId: "bb9d-299a-ed60-2d8a",
  units: {
    "Lion El'Jonson": { entryId: "b74b-59ba-5719-319d::15d3-ebc7-d28b-daf4", type: "model" },
    "Intercessor Squad": {
      entryId: "85b1-eb9a-17a6-e5be::8da0-4570-c3c-819f", type: "unit",
      group: "Intercessors", groupId: "85b1-eb9a-17a6-e5be::e371-90b3-5640-949",
      models: [
        { name: "Intercessor Sergeant", entryId: "85b1-eb9a-17a6-e5be::8ea3-b125-7273-5ffb", count: 1 },
        { name: "Intercessor", entryId: "85b1-eb9a-17a6-e5be::420-464f-93cb-e019", count: "remaining" }
      ]
    },
    "Bladeguard Veteran Squad": {
      entryId: "be1a-7188-94e5-3cfe::7044-bf1-f949-c32d", type: "unit",
      group: "Bladeguard Veterans", groupId: "be1a-7188-94e5-3cfe::fa1c-b448-12fa-e1d6",
      models: [
        { name: "Bladeguard Veteran Sergeant", entryId: "be1a-7188-94e5-3cfe::ca9e-52d-14-a439", count: 1 },
        { name: "Bladeguard Veterans", entryId: "be1a-7188-94e5-3cfe::48fe-1424-5571-d7ee", count: "remaining" }
      ]
    },
    "Azrael": {
      entryId: "f6b9-ebd3-b25d-5ea8::81bd-ce4e-229f-a88", type: "model",
      upgrades: [
        { name: "Lion's Wrath", entryId: "f6b9-ebd3-b25d-5ea8::b4a7-5f8-b8d1-f3d7", profile: { typeName: "Ranged Weapons", characteristics: { Range: "24\"", A: "2", BS: "2+", S: "8", AP: "-3", D: "2", Keywords: "Anti-Infantry 4+, Devastating Wounds, Rapid Fire 1, Sustained Hits 1" } } },
        { name: "The Sword of Secrets", entryId: "f6b9-ebd3-b25d-5ea8::5846-a08b-2bb7-ec5a", profile: { typeName: "Melee Weapons", characteristics: { Range: "Melee", A: "6", WS: "2+", S: "6", AP: "-4", D: "2", Keywords: "Devastating Wounds, Sustained Hits 1" } } }
      ]
    },
    "Bladeguard Ancient": { entryId: "b596-18b1-d905-fd1d::9ca5-e5f4-f85d-bcca", type: "model" },
    "Apothecary": { entryId: "a74c-27a6-a054-e13c::8a9d-11f-fad-bd0f", type: "model" },
    "Chaplain": { entryId: "dfb5-f763-308d-e0d9::ceb5-55c7-2d49-d952", type: "model" },
    "Deathwing Knights": {
      entryId: "f474-4b0b-6292-38aa::a6cc-9a65-dbf1-71b0", type: "unit",
      group: "Deathwing Knights", groupId: "f474-4b0b-6292-38aa::5f7f-d291-8829-78e8",
      models: [
        { name: "Deathwing Knight", entryId: "f474-4b0b-6292-38aa::20cc-2680-4131-5b03", count: "remaining", weapon: { name: "Mace of Absolution", entryId: "f474-4b0b-6292-38aa::fb0b-108e-fa29-f212", groupId: "f474-4b0b-6292-38aa::7e6f-ec47-3c0a-4639", group: "Unit Weapon Options", profile: { typeName: "Melee Weapons", characteristics: { Range: "Melee", A: "4", WS: "2+", S: "6", AP: "-2", D: "2", Keywords: "Anti-Monster/Vehicle 4+" } } } },
        { name: "Knight Master", entryId: "f474-4b0b-6292-38aa::d332-e963-4e2e-35df", count: 1, weapon: { name: "Great Weapon of the Unforgiven", entryId: "f474-4b0b-6292-38aa::eb18-22be-ad2a-64a2", groupId: "f474-4b0b-6292-38aa::e259-c15b-19f6-e269", group: "Master Weapon Option", profile: { typeName: "Melee Weapons", characteristics: { Range: "Melee", A: "5", WS: "2+", S: "6", AP: "-2", D: "2", Keywords: "Devastating Wounds, Sustained Hits 1" } } } }
      ]
    },
    "Belial": {
      entryId: "f843-63ab-9fd1-7bc7::bf62-244b-f9db-6cf", type: "model",
      upgrades: [
        { name: "Master-crafted storm bolter", entryId: "f843-63ab-9fd1-7bc7::4333-4e21-ec79-e05d", profile: { typeName: "Ranged Weapons", characteristics: { Range: "24\"", A: "2", BS: "2+", S: "5", AP: "-1", D: "2", Keywords: "Precision" } } },
        { name: "The Sword of Silence", entryId: "f843-63ab-9fd1-7bc7::1914-5431-ff58-3bc0", profile: { typeName: "Melee Weapons", characteristics: { Range: "Melee", A: "6", WS: "2+", S: "6", AP: "-3", D: "2", Keywords: "" } } }
      ]
    },
    "Hellblaster Squad": {
      entryId: "4c8-e877-566b-a1ee::7102-b3a4-9bfc-1b84", type: "unit",
      group: "Hellblasters", groupId: "4c8-e877-566b-a1ee::622e-57d8-e77f-3e36",
      models: [
        { name: "Hellblaster", entryId: "4c8-e877-566b-a1ee::1e78-8fcd-1fa7-ec47", count: "remaining" },
        { name: "Hellblaster Sergeant", entryId: "4c8-e877-566b-a1ee::615a-3536-201a-64e4", count: 1 }
      ]
    },
    "Redemptor Dreadnought": { entryId: "fcb6-80ca-22a-4771::1d94-b3c8-9205-827e", type: "model" }
  }
};
const canonicalUnitName = name => String(name || "").replace(/[’‘]/g, "'").replace(/\s*\(\d+(?:\s*\+\s*\d+)*\)\s*$/, "").trim();


const AELDARI_CATALOGUE = {
  id: "34a5-8c7e-f468-82d1", revision: "2",
  name: "Xenos - Aeldari", forceEntryId: "bb9d-299a-ed60-2d8a",
  units: {
    "Avatar of Khaine": {
      entryId: "115d-8239-dc6c-9e5d::554c-8b4f-1059-28a7", type: "model",
      base: "80mm",
      upgrades: [{
        name: "The Wailing Doom", entryId: "115d-8239-dc6c-9e5d::89c5-a13b-ed5c-db5",
        profiles: [
          { typeName: "Ranged Weapons", characteristics: { Range: "12\"", A: "1", BS: "2+", S: "16", AP: "-4", D: "D6+2", Keywords: "Sustained Hits D3" } },
          { typeName: "Melee Weapons", name: "➤ The Wailing Doom - Strike", characteristics: { Range: "Melee", A: "6", WS: "2+", S: "16", AP: "-4", D: "D6+2", Keywords: "" } },
          { typeName: "Melee Weapons", name: "➤ The Wailing Doom - Sweep", characteristics: { Range: "Melee", A: "12", WS: "2+", S: "8", AP: "-2", D: "2", Keywords: "" } }
        ]
      }]
    },
    "Kharseth": {
      entryId: "ef4f-7a5e-9eb2-66c7::4273-173c-e850-4071", type: "model", base: "32mm",
      upgrades: [
        { name: "Dread of the Deep Void", entryId: "ef4f-7a5e-9eb2-66c7::e12c-1d45-c124-96bd", profile: { typeName: "Ranged Weapons", characteristics: { Range: "24\"", A: "D6+2", BS: "3+", S: "3", AP: "-2", D: "1", Keywords: "Anti-Infantry 2+, Blast, Hazardous, Ignores Cover, Psychic" } } },
        { name: "Waystave", entryId: "ef4f-7a5e-9eb2-66c7::c122-3f15-1358-eea6", profile: { typeName: "Melee Weapons", characteristics: { Range: "Melee", A: "3", WS: "2+", S: "3", AP: "0", D: "3", Keywords: "Anti-Infantry 2+, Psychic" } } }
      ]
    },
    "Autarch": {
      entryId: "acc4-30c4-39c0-71e::df57-7a59-75eb-ce63", type: "model", base: "32mm",
      upgrades: [
        { name: "Star Glaive", entryId: "acc4-30c4-39c0-71e::6326-e0ab-5426-6e5a", from: "group", group: "Wargear::Melee Weapon", groupId: "acc4-30c4-39c0-71e::e806-2606-2d7-fa1", profile: { typeName: "Melee Weapons", characteristics: { Range: "Melee", A: "4", WS: "2+", S: "6", AP: "-3", D: "3", Keywords: "" } } },
        { name: "Shuriken Pistol", entryId: "acc4-30c4-39c0-71e::d375-c25d-432e-f5de", from: "group", group: "Wargear::Ranged Weapon", groupId: "acc4-30c4-39c0-71e::885b-ad55-1e0e-7394", profile: { typeName: "Ranged Weapons", characteristics: { Range: "12\"", A: "1", BS: "2+", S: "4", AP: "-1", D: "1", Keywords: "Assault, Pistol" } } }
      ]
    },
    "Guardian Defenders": {
      entryId: "db9e-df49-2d53-3dca::e78a-4442-4ed2-66bf", type: "unit",
      models: [
        { name: "Guardian Defender", entryId: "db9e-df49-2d53-3dca::aadc-3bf5-718f-9b32", count: "remaining", base: "28.5mm", stats: { M:"7\"", T:"3", Sv:"4+", W:"1", LD:"7+", OC:"2" },
          upgrades: [
            { name: "Close Combat Weapon", entryId: "db9e-df49-2d53-3dca::f515-8430-b8a2-dd5a::64b1-a3d5-740d-f277", count:"remaining", profile:{typeName:"Melee Weapons",characteristics:{Range:"Melee",A:"1",WS:"3+",S:"3",AP:"0",D:"1",Keywords:""}} },
            { name: "Shuriken Catapult", entryId: "db9e-df49-2d53-3dca::db7f-7f6f-0b42-82cc::2860-d055-342e-9ad5", count:"remaining", profile:{typeName:"Ranged Weapons",characteristics:{Range:"18\"",A:"2",BS:"3+",S:"4",AP:"-1",D:"1",Keywords:"Assault"}} }
          ]
        },
        { name: "Heavy Weapon Platform", entryId: "db9e-df49-2d53-3dca::a0fe-e6a5-ab71-82ca", count:1, base:"40mm", stats:{M:"7\"",T:"3",Sv:"4+",W:"2",LD:"7+",OC:"0"},
          upgrades: [
            {name:"Close Combat Weapon",entryId:"db9e-df49-2d53-3dca::66aa-ddaa-e84b-eccf::64b1-a3d5-740d-f277",profile:{typeName:"Melee Weapons",characteristics:{Range:"Melee",A:"1",WS:"3+",S:"3",AP:"0",D:"1",Keywords:""}}},
            {name:"Shuriken Cannon",entryId:"db9e-df49-2d53-3dca::659d-c920-60f2-f13e::8c0e-e2ad-4bfd-bb1e::3924-7fd-61b4-f4ec",from:"group",group:"Heavy Weapons",groupId:"db9e-df49-2d53-3dca::659d-c920-60f2-f13e::c559-2f41-309b-620d",profile:{typeName:"Ranged Weapons",characteristics:{Range:"24\"",A:"3",BS:"3+",S:"6",AP:"-1",D:"2",Keywords:"Lethal Hits"}}}
          ]
        }
      ]
    },
    "Storm Guardians": {
      entryId: "a203-f251-2149-a253::5452-c4a7-59fb-f05c", type: "unit",
      models: [
        {name:"Storm Guardian",entryId:"a203-f251-2149-a253::6b4b-1204-180f-65ed",count:"remaining",group:"10 Storm Guardians",groupId:"a203-f251-2149-a253::f969-3730-2538-4a07",from:"group",base:"28.5mm",stats:{M:"7\"",T:"3",Sv:"4+",W:"1",LD:"7+",OC:"2",InSv:"5+"},
          upgrades:[
            {name:"Close Combat Weapon",entryId:"a203-f251-2149-a253::707a-0560-123f-83c4::6f5b-87a7-49f0-9721",count:"remaining",profile:{typeName:"Melee Weapons",characteristics:{Range:"Melee",A:"2",WS:"3+",S:"3",AP:"0",D:"1",Keywords:""}}},
            {name:"Shuriken Pistol",entryId:"a203-f251-2149-a253::64bf-ad64-5f41-cabf::6783-a483-98bc-4f87",count:"remaining",profile:{typeName:"Ranged Weapons",characteristics:{Range:"12\"",A:"1",BS:"3+",S:"4",AP:"-1",D:"1",Keywords:"Assault, Pistol"}}}
          ]
        },
        {name:"Serpent's Scale Platform",entryId:"a203-f251-2149-a253::efed-ef67-bd12-2330",count:1,base:"40mm",stats:{M:"7\"",T:"3",Sv:"4+",W:"2",LD:"7+",OC:"0",InSv:"5+"},
          upgrades:[
            {name:"Close Combat Weapon",entryId:"a203-f251-2149-a253::4e04-3a2a-fa75-f84b::6f5b-87a7-49f0-9721",profile:{typeName:"Melee Weapons",characteristics:{Range:"Melee",A:"2",WS:"3+",S:"3",AP:"0",D:"1",Keywords:""}}},
            {name:"Serpent Shield",entryId:"a203-f251-2149-a253::101f-7b6e-e38e-92ba",profile:{typeName:"Abilities",characteristics:{Description:"Invulnerable Save 5+ for models of the bearer's unit"}}}
          ]
        }
      ]
    },
    "Wraithguard": {
      entryId:"f3ea-ade3-be6-a95::5aa4-107-d7ee-f0f3",type:"unit",
      models:[{name:"Wraithguard",entryId:"f3ea-ade3-be6-a95::5049-c34-3679-6ab9",count:"remaining",base:"40mm",stats:{M:"6\"",T:"6",Sv:"2+",W:"3",LD:"8+",OC:"1"},
        upgrades:[
          {name:"Close Combat Weapon",entryId:"f3ea-ade3-be6-a95::b8a2-ebd2-04d1-72ab",count:"remaining",profile:{typeName:"Melee Weapons",characteristics:{Range:"Melee",A:"3",WS:"4+",S:"5",AP:"0",D:"1",Keywords:""}}},
          {name:"Wraithcannon",entryId:"f3ea-ade3-be6-a95::e676-de3-8c2f-2769",count:"remaining",from:"group",group:"Weapon",groupId:"f3ea-ade3-be6-a95::33c1-c486-f3a6-a523",profile:{typeName:"Ranged Weapons",characteristics:{Range:"18\"",A:"1",BS:"4+",S:"14",AP:"-4",D:"D6+1",Keywords:""}}}
        ]
      }]
    },
    "Starfangs": {
      entryId:"932c-12b7-e16e-d9a0::a074-87f8-810d-492a",type:"unit",
      models:[{name:"Starfang",entryId:"932c-12b7-e16e-d9a0::f972-78f9-204e-d55c",count:1,base:"120x92mm",stats:{M:"14\"",T:"6",Sv:"3+",W:"6",LD:"7+",OC:"2"},
        upgrades:[
          {name:"Disintegrator Cannon",entryId:"932c-12b7-e16e-d9a0::9a11-c5c4-9917-2f35",from:"group",group:"Wargear",groupId:"932c-12b7-e16e-d9a0::bfd8-9c5d-f581-4f4c",profile:{typeName:"Ranged Weapons",characteristics:{Range:"36\"",A:"3",BS:"3+",S:"6",AP:"-3",D:"2",Keywords:"Assault"}}},
          {name:"Starfang Grenade Launcher",entryId:"932c-12b7-e16e-d9a0::3328-3450-57a6-5a21",from:"group",group:"Wargear",groupId:"932c-12b7-e16e-d9a0::bfd8-9c5d-f581-4f4c",profile:{typeName:"Ranged Weapons",characteristics:{Range:"36\"",A:"D3",BS:"3+",S:"6",AP:"-3",D:"2",Keywords:"Assault, Blast"}}},
          {name:"Wraithbone hull",entryId:"932c-12b7-e16e-d9a0::1d81-e20d-4b11-5d77",from:"group",group:"Wargear",groupId:"932c-12b7-e16e-d9a0::bfd8-9c5d-f581-4f4c",profile:{typeName:"Melee Weapons",characteristics:{Range:"Melee",A:"3",WS:"4+",S:"6",AP:"0",D:"1",Keywords:""}}}
        ]
      }]
    }
  }
};

function normalizeMatchName(value) {
  return String(value || "").replace(/[’‘]/g, "'").replace(/\s*\(\d+(?:\s*\+\s*\d+)*\)\s*$/, "").replace(/\s*:\s*$/, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function makeUpgradeXml(upgrade, count, fallbackWeapons = []) {
  const found = fallbackWeapons.find(w => normalizeMatchName(w.name) === normalizeMatchName(upgrade.name));
  const profiles = upgrade.profiles
    ? upgrade.profiles.map(p => profile(p.name || upgrade.name, p.typeName, p.characteristics)).join("")
    : upgrade.profile
      ? profile(upgrade.name, upgrade.profile.typeName, upgrade.profile.characteristics)
      : found ? weaponProfile(found) : "";
  const from = upgrade.from || "entry";
  const groupAttrs = from === "group"
    ? ' entryGroupId="' + esc(upgrade.groupId || "") + '" group="' + esc(upgrade.group || "") + '"'
    : "";
  const amount = upgrade.count === "remaining" ? count : (upgrade.count || count);
  return '<selection id="' + uid() + '" name="' + esc(upgrade.name) + '" entryId="' + upgrade.entryId +
    '" number="' + amount + '" type="upgrade" from="' + from + '"' + groupAttrs +
    '><profiles>' + profiles + '</profiles></selection>';
}

function buildRosterXml(data) {
  const faction = String(data.faction || "").trim();
  const isAeldari = /aeldari|aldari|eldar|asuryani/i.test(faction);
  const isDarkAngels = /dark\s*angels|anges\s*de\s*la\s*mort/i.test(faction);
  if (!isAeldari && !isDarkAngels) {
    throw new Error("Faction non prise en charge pour le moment : " + (faction || "non identifiée") + ". Les catalogues actuellement validés sont Aeldari et Dark Angels.");
  }
  const catalogue = isAeldari ? AELDARI_CATALOGUE : DARK_ANGELS_CATALOGUE;
  const unitSelections = data.units.map(unit => {
    const canonical = canonicalUnitName(unit.name).replace(/\s*:\s*$/, "");
    const entry = catalogue.units[canonical];
    if (!entry) throw new Error("Unité non référencée dans le catalogue " + catalogue.name + " : " + canonical);
    const inSv = String(unit.stats.InvSv || (String(unit.stats.SV || "").includes("/") ? String(unit.stats.SV).split("/")[1] : "")).replace(/\+{2}$/, "+");
    const parentProfiles = [
      ...abilityProfiles(unit.abilities),
      ...(entry.type === "model" ? [profile(unit.name, "Unit", {
        M: /["”]$/.test(unit.stats.M) ? unit.stats.M : unit.stats.M + '"',
        T: unit.stats.T, Sv: String(unit.stats.SV || "").split("/")[0],
        W: unit.stats.W, LD: unit.stats.LD, OC: unit.stats.OC,
        ...(inSv ? { InSv: inSv } : {}), Base: entry.base || "32mm"
      })] : [])
    ].join("");
    const categories = [...new Set([...(unit.keywords || []), ...(data.faction ? ["Faction: " + data.faction] : [])])];
    const categoryXml = categories.map(name => '<category id="' + uid() + '" name="' + esc(name) + '" entryId="' + uid() + '"/>').join("");
    let childSelections = "";
    if (entry.type === "unit") {
      const models = entry.models.map(model => {
        const count = model.count === "all" ? unit.models : model.count === "remaining" ? Math.max(0, unit.models - (entry.models.filter(m => m.count !== "remaining" && m.count !== "all").reduce((n,m)=>n+(Number(m.count)||0),0))) : model.count;
        if (!count) return "";
        const st = model.stats || unit.stats;
        const modelStats = {
          M: /["”]$/.test(st.M) ? st.M : st.M + '"', T: st.T,
          Sv: String(st.SV || st.Sv || "").split("/")[0], W: st.W, LD: st.LD, OC: st.OC,
          ...(st.InvSv || st.InSv ? { InSv: st.InvSv || st.InSv } : {}),
          Base: model.base || "40mm"
        };
        const modelProfile = profile(model.name, "Unit", modelStats);
        const modelUpgrades = model.upgrades || (model.weapon ? [model.weapon] : []);
        const upgrades = modelUpgrades.map(u => makeUpgradeXml(u, count, unit.weapons)).join("");
        const groupAttrs = model.from === "group" ? ' entryGroupId="' + esc(model.groupId) + '" group="' + esc(model.group) + '"' : "";
        return '<selection id="' + uid() + '" name="' + esc(model.name) + '" entryId="' + model.entryId +
          '" number="' + count + '" type="model" from="' + (model.from || "entry") + '"' + groupAttrs +
          '><profiles>' + modelProfile + '</profiles>' + (upgrades ? '<selections>' + upgrades + '</selections>' : "") + '</selection>';
      }).join("");
      childSelections = "<selections>" + models + "</selections>";
    } else {
      const upgrades = (entry.upgrades || []).map(u => makeUpgradeXml(u, 1, unit.weapons)).join("");
      childSelections = upgrades ? "<selections>" + upgrades + "</selections>" : "";
    }
    const selectionType = entry.type;
    return '<selection id="' + uid() + '" name="' + esc(canonical) + '" entryId="' + entry.entryId +
      '" number="1" type="' + selectionType + '" from="entry"><profiles>' + parentProfiles +
      '</profiles><categories>' + categoryXml + '</categories>' + childSelections +
      '</selection>';
  }).join("");
  const rosterName = esc(data.title || "Liste ALN");
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<roster id="' + uid() + '" name="' + rosterName + '" battleScribeVersion="2.03" generatedBy="ArmyBridge" gameSystemId="' +
    GAME_SYSTEM_ID + '" gameSystemName="Warhammer 40,000 11th Edition" gameSystemRevision="31" xmlns="' + NS + '">' +
    '<forces><force id="' + uid() + '" name="Matched Play" entryId="' + catalogue.forceEntryId +
    '" catalogueName="' + catalogue.name + '" catalogueId="' + catalogue.id +
    '" catalogueRevision="' + catalogue.revision + '"><selections>' + unitSelections +
    '</selections></force></forces></roster>';
}
module.exports = { parseAlnHtml, buildRosterXml, extractAlnListJson };
