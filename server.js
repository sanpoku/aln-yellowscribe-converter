const express = require("express");
const cheerio = require("cheerio");
const JSZip = require("jszip");
const crypto = require("crypto");
const { parseAlnHtml, buildRosterXml } = require("./converter");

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

async function loadList(value) {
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
    const $ = cheerio.load(html);
    const pageTitle = $("h1").first().text().trim() || $("title").text().trim() || "Liste ALN";
    const parsed = parseAlnHtml(html);
    parsed.title = pageTitle;
    parsed.sourceUrl = url.href;
    return parsed;
  } catch (error) {
    if (error.name === "AbortError") throw new Error("ALN met trop de temps à répondre. Réessaie dans un instant.");
    throw error;
  } finally { clearTimeout(timer); }
}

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
