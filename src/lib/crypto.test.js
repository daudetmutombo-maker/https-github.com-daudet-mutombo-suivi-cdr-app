import { describe, it, expect } from "vitest";
import {
  aleatoire,
  chiffrer,
  dechiffrer,
  deriver,
  depuisBase64,
  enBase64,
  egalConstant,
  importerCle,
  separerMateriel,
} from "./crypto.js";

describe("encodage base64", () => {
  it("fait un aller-retour fidèle sur des octets arbitraires", () => {
    const octets = new Uint8Array([0, 1, 2, 127, 128, 200, 255]);
    expect([...depuisBase64(enBase64(octets))]).toEqual([...octets]);
  });

  it("rejette une chaîne base64 invalide", () => {
    expect(() => depuisBase64("pas du base64 !!!")).toThrow();
  });
});

describe("aléa et comparaison", () => {
  it("produit des valeurs différentes à chaque appel", () => {
    const a = aleatoire(16);
    const b = aleatoire(16);
    expect(a).toHaveLength(16);
    expect(enBase64(a)).not.toBe(enBase64(b));
  });

  it("compare en temps constant sans se tromper", () => {
    expect(egalConstant(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3]))).toBe(true);
    expect(egalConstant(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 4]))).toBe(false);
    expect(egalConstant(new Uint8Array([1, 2]), new Uint8Array([1, 2, 3]))).toBe(false);
    expect(egalConstant(null, new Uint8Array([1]))).toBe(false);
  });
});

describe("dérivation PBKDF2", () => {
  it("donne la même sortie pour le même mot de passe et le même sel", async () => {
    const sel = aleatoire(16);
    const a = await deriver("Phrase!Solide2026", sel, 1000);
    const b = await deriver("Phrase!Solide2026", sel, 1000);
    expect(enBase64(a)).toBe(enBase64(b));
    expect(a).toHaveLength(64);
  });

  it("change complètement avec un autre sel", async () => {
    const a = await deriver("Phrase!Solide2026", aleatoire(16), 1000);
    const b = await deriver("Phrase!Solide2026", aleatoire(16), 1000);
    expect(enBase64(a)).not.toBe(enBase64(b));
  });

  it("sépare 32 octets d'empreinte et 32 octets de clé", async () => {
    const sortie = await deriver("Phrase!Solide2026", aleatoire(16), 1000);
    const { empreinte, cleBrute } = separerMateriel(sortie);
    expect(empreinte).toHaveLength(32);
    expect(cleBrute).toHaveLength(32);
    expect(enBase64(empreinte)).not.toBe(enBase64(cleBrute));
  });
});

describe("chiffrement AES-256-GCM", () => {
  const contexte = "cdr-eval-v2.4";

  const fabriquerCle = async () => {
    const sortie = await deriver("Phrase!Solide2026", aleatoire(16), 1000);
    return importerCle(sortie.slice(32));
  };

  it("chiffre puis déchiffre sans perte", async () => {
    const cle = await fabriquerCle();
    const contenu = await chiffrer(cle, '{"cdr":"ASRAMES"}', contexte);
    expect(contenu.v).toBe(1);
    expect(contenu.data).not.toContain("ASRAMES");
    expect(await dechiffrer(cle, contenu, contexte)).toBe('{"cdr":"ASRAMES"}');
  });

  it("produit un chiffré différent à chaque appel (IV aléatoire)", async () => {
    const cle = await fabriquerCle();
    const a = await chiffrer(cle, "même texte", contexte);
    const b = await chiffrer(cle, "même texte", contexte);
    expect(a.data).not.toBe(b.data);
    expect(a.iv).not.toBe(b.iv);
  });

  it("refuse de déchiffrer avec une autre clé", async () => {
    const cle = await fabriquerCle();
    const autre = await fabriquerCle();
    const contenu = await chiffrer(cle, "secret", contexte);
    await expect(dechiffrer(autre, contenu, contexte)).rejects.toThrow();
  });

  it("refuse un chiffré altéré (intégrité GCM)", async () => {
    const cle = await fabriquerCle();
    const contenu = await chiffrer(cle, "secret", contexte);
    const octets = depuisBase64(contenu.data);
    octets[0] ^= 0xff;
    const altere = { ...contenu, data: enBase64(octets) };
    await expect(dechiffrer(cle, altere, contexte)).rejects.toThrow();
  });

  it("refuse un contexte différent", async () => {
    const cle = await fabriquerCle();
    const contenu = await chiffrer(cle, "secret", contexte);
    await expect(dechiffrer(cle, contenu, "autre-contexte")).rejects.toThrow();
  });

  it("refuse un contenu mal formé", async () => {
    const cle = await fabriquerCle();
    await expect(dechiffrer(cle, {}, contexte)).rejects.toThrow();
    await expect(dechiffrer(cle, { iv: "x" }, contexte)).rejects.toThrow();
  });
});
