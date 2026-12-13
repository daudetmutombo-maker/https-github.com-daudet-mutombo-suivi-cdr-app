// Serveur local de l'outil d'évaluation CDR.
//
// Pourquoi un serveur : une page ouverte par double-clic (file://) ne peut pas
// charger les modules JavaScript de l'application (blocage CORS du navigateur),
// ce qui donne une page blanche. Ce serveur sert le dossier `dist` sur
// http://localhost, contexte dans lequel le chiffrement Web Crypto et le mode
// hors ligne fonctionnent normalement.
//
// Aucune dépendance externe : uniquement les modules intégrés de Node.js.

import { createServer } from "node:http";
import { createReadStream, readFileSync } from "node:fs";
import { stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { exec } from "node:child_process";
import { createHash } from "node:crypto";

const RACINE = resolve(process.cwd(), "dist");
const PORT_DEPART = Number(process.env.PORT) || 4173;
const TENTATIVES_PORT = 10;

/**
 * Calcule l'empreinte du script en ligne de index.html (le filet de sécurité
 * « ouverture directe / chargement impossible »). La politique de sécurité du
 * contenu autorise ce script par empreinte, jamais par 'unsafe-inline'.
 */
function empreinteScriptEnLigne() {
  try {
    const html = readFileSync(join(RACINE, "index.html"), "utf8");
    const trouve = html.match(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/);
    if (!trouve) return null;
    return "'sha256-" + createHash("sha256").update(trouve[1], "utf8").digest("base64") + "'";
  } catch {
    return null;
  }
}

const HASH_SCRIPT = empreinteScriptEnLigne();

const CSP = [
  "default-src 'self'",
  "script-src 'self'" + (HASH_SCRIPT ? " " + HASH_SCRIPT : ""),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const ENTETES_SECURITE = {
  "Content-Security-Policy": CSP,
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "geolocation=(), camera=(), microphone=()",
  "Cross-Origin-Opener-Policy": "same-origin",
};

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

/** Vérifie qu'un chemin résolu reste bien à l'intérieur de dist. */
function dansRacine(chemin) {
  const absolu = resolve(chemin);
  return absolu === RACINE || absolu.startsWith(RACINE + sep);
}

/** Renvoie le chemin du fichier à servir, ou null s'il n'existe pas. */
async function fichierDemande(url) {
  let cheminUrl;
  try {
    cheminUrl = decodeURIComponent(new URL(url, "http://localhost").pathname);
  } catch {
    return null;
  }

  // Neutralise toute tentative de remontée de répertoire (../).
  const relatif = cheminUrl.replace(/^\/+/, "");
  const cible = relatif === "" ? join(RACINE, "index.html") : join(RACINE, relatif);
  if (!dansRacine(cible)) return null;

  try {
    const info = await stat(cible);
    if (info.isFile()) return cible;
    if (info.isDirectory()) {
      const index = join(cible, "index.html");
      const infoIndex = await stat(index);
      if (infoIndex.isFile()) return index;
    }
  } catch {
    /* fichier absent : on tentera le repli SPA */
  }
  return null;
}

function envoyer(res, statut, corps, type = "text/plain; charset=utf-8") {
  res.writeHead(statut, {
    ...ENTETES_SECURITE,
    "Content-Type": type,
    "Content-Length": Buffer.byteLength(corps),
    "Cache-Control": "no-store",
  });
  res.end(corps);
}

const serveur = createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" });
    res.end();
    return;
  }

  const url = req.url || "/";
  let fichier = await fichierDemande(url);

  // Repli SPA : toute URL inconnue renvoie index.html (pas de routeur, mais
  // cela évite une page d'erreur si l'utilisateur ajoute un /final).
  if (!fichier) fichier = join(RACINE, "index.html");

  let info;
  try {
    info = await stat(fichier);
  } catch {
    envoyer(
      res,
      500,
      "Le dossier dist/ est introuvable. Lancez d'abord : npm.cmd run build\n"
    );
    return;
  }

  const extension = extname(fichier).toLowerCase();
  const type = TYPES[extension] || "application/octet-stream";
  const estIndex = fichier.endsWith("index.html");
  const estAsset = /[\\/]assets[\\/]/.test(fichier);

  res.writeHead(200, {
    ...ENTETES_SECURITE,
    "Content-Type": type,
    "Content-Length": info.size,
    // index.html doit toujours être relu (nouvelle version) ; les fichiers
    // hachés de /assets/ peuvent être mis en cache longtemps.
    "Cache-Control": estIndex ? "no-store" : estAsset ? "public, max-age=31536000, immutable" : "no-cache",
  });

  if (req.method === "HEAD") {
    res.end();
    return;
  }

  createReadStream(fichier).pipe(res);
});

function ouvrirNavigateur(url) {
  if (process.env.JP_LELO_NO_OPEN === "1") return;
  const commande =
    process.platform === "win32"
      ? `start "" "${url}"`
      : process.platform === "darwin"
        ? `open "${url}"`
        : `xdg-open "${url}"`;
  exec(commande, () => {
    /* l'ouverture automatique est un confort : un échec n'empêche pas l'usage */
  });
}

function demarrer(port, restant) {
  serveur.once("error", (err) => {
    if (err && err.code === "EADDRINUSE" && restant > 0) {
      demarrer(port + 1, restant - 1);
      return;
    }
    console.error("\n[ERREUR] Impossible de démarrer le serveur :", err && err.message);
    process.exitCode = 1;
  });

  serveur.listen(port, "127.0.0.1", () => {
    const url = `http://localhost:${port}/`;
    console.log("");
    console.log("  Évaluation CDR – ANAMED");
    console.log("  Serveur local démarré : " + url);
    console.log("");
    console.log("  Laissez cette fenêtre ouverte pendant l'utilisation.");
    console.log("  Fermez-la (ou appuyez sur Ctrl+C) pour arrêter l'application.");
    console.log("");
    ouvrirNavigateur(url);
  });
}

demarrer(PORT_DEPART, TENTATIVES_PORT);
