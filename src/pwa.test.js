import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Garde-fou PWA : l'installation (Chrome/Android) exige un manifeste valide
// avec des icônes PNG 192 et 512 réelles, et le service worker doit
// précacher exactement les fichiers déclarés — sinon `cache.addAll`
// échoue et le mode hors ligne ne s'installe pas.

function lireRacine(chemin) {
  return readFileSync(new URL(`../${chemin}`, import.meta.url));
}

/** Dimensions réelles d'un PNG (en-tête IHDR : largeur/hauteur en octets 16-23). */
function dimensionsPng(chemin) {
  const tampon = lireRacine(chemin);
  expect([...tampon.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  return { largeur: tampon.readUInt32BE(16), hauteur: tampon.readUInt32BE(20) };
}

const manifeste = JSON.parse(lireRacine("public/manifest.json").toString("utf8"));
const serviceWorker = lireRacine("public/sw.js").toString("utf8");
const indexHtml = lireRacine("index.html").toString("utf8");

describe("manifeste PWA", () => {
  it("déclare le minimum installable", () => {
    expect(manifeste.name).toBeTruthy();
    expect(manifeste.short_name).toBeTruthy();
    expect(manifeste.start_url).toBeTruthy();
    expect(manifeste.display).toBe("standalone");
    expect(manifeste.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(manifeste.background_color).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it("déclare des icônes 192 et 512 « any » et une 512 « maskable »", () => {
    const tailles = manifeste.icons.map((i) => `${i.sizes}:${i.purpose}`);
    expect(tailles).toContain("192x192:any");
    expect(tailles).toContain("512x512:any");
    expect(tailles).toContain("512x512:maskable");
  });

  it("chaque icône déclarée existe et fait la taille annoncée", () => {
    for (const icone of manifeste.icons) {
      expect(icone.type).toBe("image/png");
      const chemin = `public/${icone.src}`;
      expect(existsSync(new URL(`../${chemin}`, import.meta.url)), chemin).toBe(true);
      const [largeur, hauteur] = icone.sizes.split("x").map(Number);
      expect(dimensionsPng(chemin)).toEqual({ largeur, hauteur });
    }
  });

  it("déclare aussi l'icône tactile Apple", () => {
    const chemin = "public/icons/apple-touch-icon.png";
    expect(existsSync(new URL(`../${chemin}`, import.meta.url))).toBe(true);
    expect(dimensionsPng(chemin)).toEqual({ largeur: 180, hauteur: 180 });
  });
});

describe("service worker et page d'entrée", () => {
  it("précache toutes les icônes du manifeste (sinon l'installation échoue)", () => {
    for (const icone of manifeste.icons) {
      expect(serviceWorker).toContain(`./${icone.src}`);
    }
    expect(serviceWorker).toContain("./icons/apple-touch-icon.png");
    expect(serviceWorker).toContain("./index.html");
    expect(serviceWorker).toContain("./manifest.json");
  });

  it("index.html lie le manifeste et l'icône tactile", () => {
    expect(indexHtml).toContain('rel="manifest"');
    expect(indexHtml).toContain('rel="apple-touch-icon"');
  });
});
