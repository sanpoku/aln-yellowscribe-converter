const express = require("express");
const cheerio = require("cheerio");
const JSZip = require("jszip");
const crypto = require("crypto");
const { assertSafeAlnHtml } = require("./aln-html-safety");
const { parseAlnHtml, buildRosterXml, extractAlnListJson } = require("./converter");
const { loadCataloguePackArchive } = require("./catalogue-pack-archive");
const { resolveAlnCatalogueUnits } = require("./catalogue-pipeline");
const { resolveAlnMultiFactionCatalogueUnits } = require("./catalogue-multi-faction");
const { buildRosterPointsAudit } = require("./points-audit-preview");
const OFFICIAL_POINTS = require("./data/official-points/11e-2026-12-27.json");
const { buildResolvedRosterXml, buildResolvedRosterArchiveFromResolution } = require("./catalogue-roster-xml");
const {
  loadFactionCataloguePack,
  getSupportedFactions,
  getCatalogueSourceInfo
} = require("./catalogue-source");

const app = express();
app.use(express.json({ limit: "32kb" }));
app.use(express.static("public"));

function validAlnUrl(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error("Colle un lien ALN valide."); }
  if (url.protocol !== "https:" || url.hostname !== "40k.armylistnetwork.com" ||
      !/^\/liste-\d+[^/]*\.html$/i.test(url.pathname)) {
    throw new Error("Le lien doit être une liste publique de 40k.armylistnetwork.com.");
  }
  return url;
}

async function loadAlnHtml(value) {
  const url = validAlnUrl(value);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: "error",
      headers: { "User-Agent": "ALN-Yellowscribe-Converter/0.1 (public list converter)", "Accept": "text/html" }
    });
    if (!response.ok) throw new Error(`ALN a répondu avec le statut ${response.status}.`);
    const html = await response.text();
    if (html.length > 3_000_000) throw new Error("La page ALN dépasse la taille maximale autorisée.");
    // ALN HTML is external input. Bound its DOM size/depth before Cheerio
    // traverses it, mitigating pathological nested or extremely wide pages.
    assertSafeAlnHtml(html);
    const $ = cheerio.load(html);
    const pageTitle = $("h1").first().text().trim() || $("title").text().trim() || "Liste ALN";
    return { html, pageTitle, url };
  } catch (error) {
    if (error.name === "AbortError") throw new Error("ALN met trop de temps à répondre. Réessaie dans un instant.");
    throw error;
  } finally { clearTimeout(timer); }
}

async function loadList(value) {
  const { html, pageTitle, url } = await loadAlnHtml(value);
  const parsed = parseAlnHtml(html);
  parsed.title = pageTitle;
  parsed.sourceUrl = url.href;
  return parsed;
}


async function loadStructuralList(value) {
  const { html, url } = await loadAlnHtml(value);
  const structural = extractAlnListJson(html);
  const legacy = normalizeLegacyAlnList(parseAlnHtml(html));
  const parsed = structural.units.length
    ? mergeAlnParserResults(structural, legacy)
    : legacy;
  parsed.sourceUrl = url.href;
  return parsed;
}

const catalogueArchiveUpload = express.raw({
  type: ["application/zip", "application/x-zip-compressed", "application/octet-stream"],
  limit: "25mb"
});

function readCatalogueConfig(req) {
  const raw = req.headers["x-armybridge-config"];
  if (!raw) {
    const bodyConfig = req.body?.config;
    if (bodyConfig == null) return {};
    if (!bodyConfig || typeof bodyConfig !== "object" || Array.isArray(bodyConfig)) {
      throw new Error("The catalogue config must be a JSON object.");
    }
    return bodyConfig;
  }
  if (Buffer.byteLength(raw, "utf8") > 8192) {
    throw new Error("The X-ArmyBridge-Config header exceeds the 8 KB limit.");
  }
  let config;
  try {
    const json = raw.startsWith("uri:") ? decodeURIComponent(raw.slice(4)) : raw;
    config = JSON.parse(json);
  } catch {
    throw new Error("The X-ArmyBridge-Config header must contain valid JSON or uri-encoded JSON.");
  }
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new Error("The X-ArmyBridge-Config header must contain a JSON object.");
  }
  return config;
}

async function importCatalogueFromRequest(req) {
  if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
    throw new Error("Upload the catalogue pack as a ZIP request body.");
  }
  return loadCataloguePackArchive(req.body);
}

async function resolveUploadedCatalogueList(req) {
  if (typeof req.query.url !== "string") {
    throw new Error("The public ALN list URL is required in the url query parameter.");
  }
  const config = readCatalogueConfig(req);
  const imported = await importCatalogueFromRequest(req);
  const data = await loadStructuralList(req.query.url);
  if (!data.units.length) {
    throw new Error("Aucune unité exploitable n'a été détectée dans la structure ALN.");
  }
  const resolution = resolveAlnCatalogueUnits(data, imported.pack, config);
  return { data, config, imported, resolution };
}

async function resolveAutomaticCatalogueList(req) {
  if (typeof req.body?.url !== "string") {
    throw new Error("The public ALN list URL is required in the JSON body.");
  }
  const config = readCatalogueConfig(req);
  const data = await loadStructuralList(req.body.url);
  if (!data.units.length) {
    throw new Error("Aucune unité exploitable n'a été détectée dans la structure ALN.");
  }
  const resolution = await resolveAlnMultiFactionCatalogueUnits(data,config);
  return {
    data,
    config,
    resolution,
    imported: resolution.groups[0]?.imported || null
  };
}

app.get("/api/catalogue/factions", (_req, res) => {
  res.json({
    source: getCatalogueSourceInfo(),
    factions: getSupportedFactions()
  });
});

app.post("/api/catalogue/auto-preview", async (req, res) => {
  try {
    const { data, resolution } = await resolveAutomaticCatalogueList(req);
    const rosterIssues = [];
    if (resolution.ready) {
      try {
        buildResolvedRosterXml({
          title: data.title,
          forces: resolution.forces
        });
      } catch (error) {
        rosterIssues.push({
          code: "roster_serialization_error",
          message: error.message || "The resolved selections could not be serialized."
        });
      }
    }
    const firstGroup = resolution.groups[0];
    const firstImported = firstGroup?.imported;
    const multiFaction = resolution.selectedFactions.length > 1;
    res.json({
      ok: resolution.ready && rosterIssues.length === 0,
      title: data.title,
      faction: data.faction,
      selectedFaction: multiFaction
        ? "Multi-faction"
        : (resolution.selectedFactions[0]?.name || null),
      selectedFactions: resolution.selectedFactions,
      points: data.points,
      catalogue: multiFaction ? null : (firstImported?.summary.catalogue || null),
      catalogues: resolution.selectedFactions.map(item => item.catalogue),
      gameSystem: firstImported?.summary.gameSystem || null,
      libraryCount: resolution.groups.reduce((sum,group) =>
        sum + Number(group.imported?.summary.libraryCount || 0), 0),
      supplementalCatalogueCount: resolution.groups.reduce((sum,group) =>
        sum + Number(group.imported?.summary.supplementalCatalogueCount || 0), 0),
      unitCount: data.units.length,
      catalogueSource: firstImported?.source || null,
      pointsAudit: buildRosterPointsAudit(data.units,resolution.reports,OFFICIAL_POINTS.references),
      units: resolution.reports,
      issues: resolution.issues,
      rosterIssues
    });
  } catch (error) {
    res.status(400).json({ error: error.message || "Impossible de charger automatiquement les catalogues de cette liste." });
  }
});

app.post("/api/catalogue/auto-convert", async (req, res) => {
  try {
    const { data, resolution } = await resolveAutomaticCatalogueList(req);
    if (!resolution.ready) {
      return res.status(422).json({
        error: "La liste contient des unités ou équipements qui ne peuvent pas encore être associés sans ambiguïté.",
        selectedFactions: resolution.selectedFactions,
        units: resolution.reports,
        issues: resolution.issues
      });
    }
    const archive = await buildResolvedRosterArchiveFromResolution({
      resolution,
      title: data.title
    });
    res.set({
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${archive.filename}"`,
      "Content-Length": archive.buffer.length,
      "Cache-Control": "no-store"
    });
    res.send(archive.buffer);
  } catch (error) {
    res.status(400).json({ error: error.message || "La conversion automatique a échoué." });
  }
});

app.post("/api/catalogue/inspect", catalogueArchiveUpload, async (req, res) => {
  try {
    const imported = await importCatalogueFromRequest(req);
    res.json({ ok: true, ...imported.summary });
  } catch (error) {
    res.status(400).json({ error: error.message || "Impossible d'importer ce catalogue." });
  }
});

app.post("/api/catalogue/preview", catalogueArchiveUpload, async (req, res) => {
  try {
    const { data, config, imported, resolution } = await resolveUploadedCatalogueList(req);
    const rosterIssues = [];

    // A unit-by-unit match is not enough: preflight the complete ROS serializer
    // so the UI only enables download when force, cost and profile metadata are
    // also sufficient to build a valid roster document.
    if (resolution.ready) {
      try {
        buildResolvedRosterXml({
          pack: imported.pack,
          title: data.title,
          units: resolution.resolvedUnits,
          forceEntryName: config.forceEntryName,
          forceName: config.forceName,
          costTypeName: config.costTypeName || "pts"
        });
      } catch (error) {
        rosterIssues.push({
          code: "roster_serialization_error",
          message: error.message || "The resolved selections could not be serialized."
        });
      }
    }

    res.json({
      ok: resolution.ready && rosterIssues.length === 0,
      title: data.title,
      faction: data.faction,
      points: data.points,
      catalogue: imported.summary.catalogue,
      gameSystem: imported.summary.gameSystem,
      pointsAudit: buildRosterPointsAudit(data.units,resolution.reports,OFFICIAL_POINTS.references,{
        catalogueId: imported.pack.rootCatalogue.id
      }),
      units: resolution.reports,
      issues: resolution.issues,
      rosterIssues
    });
  } catch (error) {
    res.status(400).json({ error: error.message || "Impossible d'analyser cette liste et ce catalogue." });
  }
});

app.post("/api/catalogue/convert", catalogueArchiveUpload, async (req, res) => {
  try {
    const { data, config, imported, resolution } = await resolveUploadedCatalogueList(req);
    if (!resolution.ready) {
      return res.status(422).json({
        error: "La liste contient des unités ou équipements qui ne peuvent pas encore être associés sans ambiguïté.",
        catalogue: imported.summary.catalogue,
        units: resolution.reports,
        issues: resolution.issues
      });
    }
    const archive = await buildResolvedRosterArchiveFromResolution({
      resolution,
      pack: imported.pack,
      title: data.title,
      forceEntryName: config.forceEntryName,
      forceName: config.forceName,
      costTypeName: config.costTypeName || "pts"
    });
    res.set({
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${archive.filename}"`,
      "Content-Length": archive.buffer.length,
      "Cache-Control": "no-store"
    });
    res.send(archive.buffer);
  } catch (error) {
    res.status(400).json({ error: error.message || "La conversion générique a échoué." });
  }
});

app.get("/healthz", (_req, res) => res.json({ ok: true, service: "aln-yellowscribe-converter" }));

app.get("/api/preview", async (req, res) => {
  try {
    if (typeof req.query.url !== "string") return res.status(400).json({ error: "Lien ALN manquant." });
    const data = await loadList(req.query.url);
    if (!data.units.length) return res.status(422).json({ error: "Aucune unité exploitable n'a été détectée. Vérifie que le lien mène à une liste publique ALN 40K avec les profils affichés.", warnings: data.warnings });
    res.json({ title: data.title, faction: data.faction, points: data.points, units: data.units.map(u => ({ name:u.name, models:u.models, points:u.points, category:u.category, weapons:u.weapons.map(w=>w.name), abilities:u.abilities, warnings:u.warnings })), warnings:data.warnings });
  } catch (error) { res.status(400).json({ error: error.message || "Impossible de lire cette liste ALN." }); }
});

app.post("/api/preview", async (req, res) => {
  try {
    if (typeof req.body?.url !== "string") return res.status(400).json({ error: "Lien ALN manquant." });
    const data = await loadList(req.body.url);
    if (!data.units.length) return res.status(422).json({ error: "Aucune unité exploitable n'a été détectée. Vérifie que le lien mène à une liste publique ALN 40K avec les profils affichés." });
    res.json({
      title: data.title, faction: data.faction, points: data.points,
      units: data.units.map(u => ({ name: u.name, models: u.models, points: u.points, category: u.category, weapons: u.weapons.map(w => w.name), abilities: u.abilities, warnings: u.warnings })),
      warnings: data.warnings
    });
  } catch (error) { res.status(400).json({ error: error.message || "Impossible de lire cette liste ALN." }); }
});

app.post("/api/convert", async (req, res) => {
  try {
    if (typeof req.body?.url !== "string") return res.status(400).json({ error: "Lien ALN manquant." });
    const data = await loadList(req.body.url);
    if (!data.units.length) return res.status(422).json({ error: "Aucune unité exploitable n'a été détectée." });
    const xml = buildRosterXml(data);
    const zip = new JSZip();
    const filename = (data.title || "Roster").replace(/[^a-z0-9_-]+/gi, "_").slice(0, 60) || "Roster";
    zip.file(filename + ".ros", xml);
    const buffer = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE", compressionOptions: { level: 8 } });
    res.set({
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${filename}.rosz"`,
      "Content-Length": buffer.length,
      "Cache-Control": "no-store"
    });
    res.send(buffer);
  } catch (error) { res.status(400).json({ error: error.message || "La conversion a échoué." }); }
});

const port = process.env.PORT || 3000;
app.listen(port, "0.0.0.0", () => console.log(`ALN converter listening on ${port}`));
