import { describe, it, expect, vi, afterEach } from "vitest";
import {
  ALPHABET_CLE_RECUP,
  CLE_ANCIENNE,
  CLE_COMPTE,
  CLE_DONNEES,
  CLE_JOURNAL,
  DUREE_INACTIVITE_MS,
  LONGUEUR_CLE_RECUP,
  MAX_ESSAIS,
  VERROU_MS,
  changerMotDePasse,
  chargerDonnees,
  codeRecuperationValide,
  compteExiste,
  creerCompte,
  ecrireDonnees,
  effacerDonnees,
  etatVerrou,
  evaluerMotDePasse,
  formaterCleRecuperation,
  genererCleRecuperation,
  genererCleOrganisation,
  journaliser,
  lireCompte,
  lireDonnees,
  lireJournal,
  normaliserCodeRecuperation,
  organisationDisponible,
  ouvrirCompte,
  ouvrirParOrganisation,
  recupererCompte,
  regenererCleRecuperation,
  reinitialiserApplication,
} from "./compte.js";
import { ITERATIONS, aleatoire, deriver, enBase64, importerCle } from "./crypto.js";

const MDP = "Kisantu!Port2026";

function fauxStockage() {
  const m = new Map();
  return {
    getItem: (cle) => (m.has(cle) ? m.get(cle) : null),
    setItem: (cle, valeur) => m.set(cle, String(valeur)),
    removeItem: (cle) => m.delete(cle),
    contenuBrut: () => [...m.entries()].map(([k, v]) => k + "=" + v).join("\n"),
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("politique de mot de passe", () => {
  it("refuse un mot de passe trop court", () => {
    expect(evaluerMotDePasse("Court1!").valide).toBe(false);
  });

  it("refuse un mot de passe banal même long", () => {
    const r = evaluerMotDePasse("motdepasse12345");
    expect(r.banal).toBe(true);
    expect(r.valide).toBe(false);
  });

  it("refuse une seule classe de caractères", () => {
    expect(evaluerMotDePasse("abcdefghijkl").valide).toBe(false);
  });

  it("accepte une phrase solide", () => {
    const r = evaluerMotDePasse(MDP);
    expect(r.valide).toBe(true);
    expect(r.score).toBeGreaterThanOrEqual(2);
  });

  it("note plus haut un mot de passe long et varié", () => {
    expect(evaluerMotDePasse("Kisantu!Port2026#CDR").score).toBeGreaterThan(
      evaluerMotDePasse("Kisantu2026xx").score
    );
  });
});

describe("création du compte local", () => {
  it("crée un compte et ne stocke jamais le mot de passe en clair", async () => {
    const stockage = fauxStockage();
    const r = await creerCompte({ identifiant: "Daudet MUTOMBO", motDePasse: MDP }, stockage);

    expect(r.ok).toBe(true);
    expect(compteExiste(stockage)).toBe(true);
    expect(stockage.contenuBrut()).not.toContain(MDP);
    expect(lireCompte(stockage).empreinte).toMatch(/^[A-Za-z0-9+/=]+$/);
  });

  it("refuse un second compte", async () => {
    const stockage = fauxStockage();
    await creerCompte({ identifiant: "Premier", motDePasse: MDP }, stockage);
    const r = await creerCompte({ identifiant: "Second", motDePasse: MDP }, stockage);
    expect(r).toEqual({ ok: false, raison: "compte_existant" });
  });

  it("refuse un mot de passe faible", async () => {
    const stockage = fauxStockage();
    const r = await creerCompte({ identifiant: "Daudet", motDePasse: "1234" }, stockage);
    expect(r.ok).toBe(false);
    expect(r.raison).toBe("mot_de_passe_faible");
    expect(compteExiste(stockage)).toBe(false);
  });

  it("refuse un identifiant vide ou avec caractères de contrôle", async () => {
    const stockage = fauxStockage();
    expect((await creerCompte({ identifiant: " ", motDePasse: MDP }, stockage)).raison).toBe(
      "identifiant_invalide"
    );
    expect((await creerCompte({ identifiant: "a\u0000b", motDePasse: MDP }, stockage)).raison).toBe(
      "identifiant_invalide"
    );
  });
});

describe("ouverture de session", () => {
  it("accepte le bon mot de passe et rend une clé exploitable", async () => {
    const stockage = fauxStockage();
    await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    const r = await ouvrirCompte({ motDePasse: MDP }, stockage);
    expect(r.ok).toBe(true);
    expect(r.identifiant).toBe("Daudet");
    expect(r.cle.type).toBe("secret");
  });

  it("refuse un mauvais mot de passe et décompte les essais", async () => {
    const stockage = fauxStockage();
    await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    const r1 = await ouvrirCompte({ motDePasse: "Mauvais!2026xx" }, stockage);
    expect(r1.ok).toBe(false);
    expect(r1.raison).toBe("incorrect");
    expect(r1.essaisRestants).toBe(MAX_ESSAIS - 1);

    const r2 = await ouvrirCompte({ motDePasse: "Mauvais!2026xy" }, stockage);
    expect(r2.essaisRestants).toBe(MAX_ESSAIS - 2);
  });

  it("verrouille après 5 échecs, même avec le bon mot de passe", async () => {
    const stockage = fauxStockage();
    await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    for (let i = 0; i < MAX_ESSAIS; i += 1) {
      await ouvrirCompte({ motDePasse: `Mauvais!2026-${i}` }, stockage);
    }
    expect(etatVerrou(stockage).verrouille).toBe(true);

    const r = await ouvrirCompte({ motDePasse: MDP }, stockage);
    expect(r.ok).toBe(false);
    expect(r.raison).toBe("verrou");
    expect(r.jusqua).toBeGreaterThan(Date.now());
  });

  it("rouvre l'accès après expiration du verrou", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-29T10:00:00Z"));
    const stockage = fauxStockage();
    await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    for (let i = 0; i < MAX_ESSAIS; i += 1) {
      await ouvrirCompte({ motDePasse: `Mauvais!2026-${i}` }, stockage);
    }
    expect(etatVerrou(stockage).verrouille).toBe(true);

    vi.setSystemTime(new Date(Date.now() + VERROU_MS + 1000));
    const r = await ouvrirCompte({ motDePasse: MDP }, stockage);
    expect(r.ok).toBe(true);
  });

  it("signale l'absence de compte", async () => {
    const r = await ouvrirCompte({ motDePasse: MDP }, fauxStockage());
    expect(r).toEqual({ ok: false, raison: "aucun_compte" });
  });

  it("réinitialise le compteur d'échecs après une réussite", async () => {
    const stockage = fauxStockage();
    await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);
    await ouvrirCompte({ motDePasse: "Mauvais!2026xx" }, stockage);
    await ouvrirCompte({ motDePasse: MDP }, stockage);
    expect(etatVerrou(stockage).essaisRestants).toBe(MAX_ESSAIS);
  });
});

describe("coffre chiffré", () => {
  const donnees = {
    ident: { cdr: "ASRAMES", province: "Nord Kivu" },
    reponses: { REG_01: { reponse: "Oui" } },
    plan: [],
  };

  it("enregistre un contenu illisible sans le mot de passe", async () => {
    const stockage = fauxStockage();
    const { cle } = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);
    await ecrireDonnees(cle, donnees, stockage);

    const brut = stockage.getItem(CLE_DONNEES);
    expect(brut).toBeTruthy();
    expect(brut).not.toContain("ASRAMES");
    expect(brut).not.toContain("Nord Kivu");
    expect(stockage.contenuBrut()).not.toContain(MDP);
  });

  it("relit les données avec la bonne clé", async () => {
    const stockage = fauxStockage();
    const { cle } = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);
    await ecrireDonnees(cle, donnees, stockage);
    expect(await lireDonnees(cle, stockage)).toEqual(donnees);
  });

  it("refuse de relire avec la clé d'un autre compte", async () => {
    const stockage = fauxStockage();
    const { cle } = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);
    await ecrireDonnees(cle, donnees, stockage);

    const autre = fauxStockage();
    const { cle: autreCle } = await creerCompte(
      { identifiant: "Autre", motDePasse: "Autre!Phrase2026" },
      autre
    );
    await expect(lireDonnees(autreCle, stockage)).rejects.toThrow();
  });

  it("refuse un contenu chiffré modifié dans le stockage", async () => {
    const stockage = fauxStockage();
    const { cle } = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);
    await ecrireDonnees(cle, donnees, stockage);

    const contenu = JSON.parse(stockage.getItem(CLE_DONNEES));
    contenu.data = contenu.data.slice(0, -4) + "AAAA";
    stockage.setItem(CLE_DONNEES, JSON.stringify(contenu));

    await expect(lireDonnees(cle, stockage)).rejects.toThrow();
  });
});

describe("chargement et migration", () => {
  it("migre l'ancienne sauvegarde en clair puis l'efface", async () => {
    const stockage = fauxStockage();
    const { cle } = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);
    stockage.setItem(
      CLE_ANCIENNE,
      JSON.stringify({
        ident: { cdr: "CAAMEKI" },
        reponses: { REG_01: { reponse: "Oui" } },
        plan: [],
      })
    );

    const donnees = await chargerDonnees(cle, ["REG_01"], stockage);
    expect(donnees.ident.cdr).toBe("CAAMEKI");
    expect(donnees.reponses.REG_01.reponse).toBe("Oui");
    expect(stockage.getItem(CLE_ANCIENNE)).toBeNull();
    expect(stockage.getItem(CLE_DONNEES)).toBeTruthy();
    expect(stockage.contenuBrut()).not.toContain("CAAMEKI");
  });

  it("renvoie null quand aucune donnée n'existe", async () => {
    const stockage = fauxStockage();
    const { cle } = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);
    expect(await chargerDonnees(cle, ["REG_01"], stockage)).toBeNull();
  });

  it("écarte une ancienne sauvegarde invalide", async () => {
    const stockage = fauxStockage();
    const { cle } = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);
    stockage.setItem(CLE_ANCIENNE, "[]");
    expect(await chargerDonnees(cle, ["REG_01"], stockage)).toBeNull();
  });
});

describe("journal d'audit", () => {
  it("enregistre les actions sans mot de passe", async () => {
    const stockage = fauxStockage();
    await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);
    await ouvrirCompte({ motDePasse: MDP }, stockage);

    const journal = lireJournal(stockage);
    expect(journal.map((e) => e.action)).toContain("creation_compte");
    expect(journal.map((e) => e.action)).toContain("connexion_reussie");
    expect(JSON.stringify(journal)).not.toContain(MDP);
  });

  it("plafonne le journal à 200 entrées", () => {
    const stockage = fauxStockage();
    for (let i = 0; i < 260; i += 1) journaliser("test", String(i), stockage);
    const journal = lireJournal(stockage);
    expect(journal).toHaveLength(200);
    expect(journal[journal.length - 1].detail).toBe("259");
  });

  it("ignore un journal corrompu", () => {
    const stockage = fauxStockage();
    stockage.setItem(CLE_JOURNAL, "{{{");
    expect(lireJournal(stockage)).toEqual([]);
  });
});

describe("réinitialisation", () => {
  it("efface compte, données et journal", async () => {
    const stockage = fauxStockage();
    const { cle } = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);
    await ecrireDonnees(cle, { ident: {}, reponses: {}, plan: [] }, stockage);

    reinitialiserApplication(stockage);

    expect(compteExiste(stockage)).toBe(false);
    expect(stockage.getItem(CLE_DONNEES)).toBeNull();
    expect(stockage.getItem(CLE_COMPTE)).toBeNull();
    expect(lireJournal(stockage).map((e) => e.action)).toEqual(["reinitialisation_locale"]);
  });

  it("efface les données illisibles sans supprimer le compte", async () => {
    const stockage = fauxStockage();
    const { cle } = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);
    await ecrireDonnees(cle, { ident: {}, reponses: {}, plan: [] }, stockage);

    effacerDonnees(stockage);

    expect(stockage.getItem(CLE_DONNEES)).toBeNull();
    expect(compteExiste(stockage)).toBe(true);
    expect(lireJournal(stockage).map((e) => e.action)).toContain("effacement_donnees");
  });
});

describe("constantes de sécurité", () => {
  it("exige au moins 10 caractères et 5 essais", () => {
    expect(DUREE_INACTIVITE_MS).toBe(15 * 60 * 1000);
    expect(MAX_ESSAIS).toBe(5);
  });
});

/* ------------------------------------------------------------------ */
/* Clé de récupération                                                 */
/* ------------------------------------------------------------------ */

const NOUVEAU_MDP = "Nouveau!Port2027";

/** Reconstruit un compte v1 (ancienne version) pour tester la migration. */
async function creerCompteV1(stockage, identifiant, motDePasse) {
  const sel = aleatoire(16);
  const sortie = await deriver(motDePasse, sel, ITERATIONS);
  stockage.setItem(
    CLE_COMPTE,
    JSON.stringify({
      version: 1,
      identifiant,
      sel: enBase64(sel),
      iterations: ITERATIONS,
      empreinte: enBase64(sortie.slice(0, 32)),
      cree: new Date().toISOString(),
    })
  );
  return sortie.slice(32);
}

describe("format de la clé de récupération", () => {
  it("génère 24 caractères de l'alphabet Crockford, sans caractère ambigu", () => {
    const cle = genererCleRecuperation();
    expect(cle).toHaveLength(LONGUEUR_CLE_RECUP);
    for (const c of cle) expect(ALPHABET_CLE_RECUP).toContain(c);
    expect(cle).not.toMatch(/[ILOU]/);
  });

  it("met la clé en forme par groupes de six", () => {
    expect(formaterCleRecuperation("ABCDEFGHIJKLMNOPQRSTUVWX")).toBe("ABCDEF-GHIJKL-MNOPQR-STUVWX");
  });

  it("normalise les tirets, espaces et caractères ambigus", () => {
    expect(normaliserCodeRecuperation("abcd-efgh ijkl")).toBe("ABCDEFGH1JK1");
    expect(normaliserCodeRecuperation("iIlLoO")).toBe("111100");
    expect(codeRecuperationValide("ABCDEF-GHIJKL-MNOPQR-STUVWX")).toBe(true);
    expect(codeRecuperationValide("ABCDEF")).toBe(false);
  });
});

describe("création avec clé de récupération", () => {
  it("crée un compte v2 et remet une clé de récupération", async () => {
    const stockage = fauxStockage();
    const r = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    expect(r.ok).toBe(true);
    expect(r.cleRecuperation).toMatch(/^[0-9A-Z]{6}(-[0-9A-Z]{6}){3}$/);
    expect(lireCompte(stockage).version).toBe(2);
    expect(lireCompte(stockage).recuperation).toBeTruthy();
  });

  it("génère une clé d'organisation distincte de la clé personnelle", async () => {
    const stockage = fauxStockage();
    const r = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    expect(r.ok).toBe(true);
    expect(r.cleOrganisation).toMatch(/^[0-9A-Z]{6}(-[0-9A-Z]{6}){3}$/);
    expect(r.cleOrganisation).not.toBe(r.cleRecuperation);
    expect(organisationDisponible(stockage)).toBe(true);

    const compte = JSON.parse(stockage.getItem(CLE_COMPTE));
    expect(compte.organisation).toBeTruthy();
    expect(compte.organisation.enveloppe).toBeTruthy();
    expect(JSON.stringify(compte)).not.toContain(r.cleOrganisation);
  });

  it("ne stocke jamais la clé de récupération en clair", async () => {
    const stockage = fauxStockage();
    const r = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    const brut = stockage.contenuBrut();
    expect(brut).not.toContain(r.cleRecuperation);
    expect(brut).not.toContain(r.cleRecuperation.replace(/-/g, ""));
    expect(brut).not.toContain(MDP);
  });

  it("ne stocke pas la clé de données en clair", async () => {
    const stockage = fauxStockage();
    await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    const compte = JSON.parse(stockage.getItem(CLE_COMPTE));
    expect(compte.enveloppe).toBeTruthy();
    expect(compte.enveloppe.data).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(compte).not.toHaveProperty("cle");
    expect(compte).not.toHaveProperty("dek");
  });
});

describe("récupération d'accès", () => {
  const donnees = {
    ident: { cdr: "ASRAMES", province: "Nord Kivu" },
    reponses: { REG_01: { reponse: "Oui" } },
    plan: [],
  };

  it("accepte la bonne clé et conserve les données chiffrées", async () => {
    const stockage = fauxStockage();
    const creation = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);
    await ecrireDonnees(creation.cle, donnees, stockage);

    const r = await recupererCompte(
      { codeRecup: creation.cleRecuperation, nouveauMotDePasse: NOUVEAU_MDP },
      stockage
    );

    expect(r.ok).toBe(true);
    expect(r.identifiant).toBe("Daudet");
    expect(r.cleRecuperation).toMatch(/^[0-9A-Z]{6}(-[0-9A-Z]{6}){3}$/);
    expect(await lireDonnees(r.cle, stockage)).toEqual(donnees);
  });

  it("accepte la clé saisie en minuscules, sans tirets", async () => {
    const stockage = fauxStockage();
    const creation = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    const sansTirets = creation.cleRecuperation.replace(/-/g, "").toLowerCase();
    const r = await recupererCompte({ codeRecup: sansTirets, nouveauMotDePasse: NOUVEAU_MDP }, stockage);
    expect(r.ok).toBe(true);
  });

  it("refuse une clé incorrecte et décompte les essais", async () => {
    const stockage = fauxStockage();
    const creation = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    const fausse = creation.cleRecuperation.slice(0, -1) + (creation.cleRecuperation.endsWith("Z") ? "Y" : "Z");
    const r = await recupererCompte({ codeRecup: fausse, nouveauMotDePasse: NOUVEAU_MDP }, stockage);

    expect(r.ok).toBe(false);
    expect(r.raison).toBe("code_incorrect");
    expect(r.essaisRestants).toBe(MAX_ESSAIS - 1);
  });

  it("refuse une clé incomplète sans consommer d'essai", async () => {
    const stockage = fauxStockage();
    await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    const r = await recupererCompte({ codeRecup: "ABCD", nouveauMotDePasse: NOUVEAU_MDP }, stockage);
    expect(r.raison).toBe("code_invalide");
    expect(etatVerrou(stockage).essaisRestants).toBe(MAX_ESSAIS);
  });

  it("refuse un nouveau mot de passe faible", async () => {
    const stockage = fauxStockage();
    const creation = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    const r = await recupererCompte(
      { codeRecup: creation.cleRecuperation, nouveauMotDePasse: "1234" },
      stockage
    );
    expect(r.raison).toBe("mot_de_passe_faible");
  });

  it("remplace l'ancienne clé et l'ancien mot de passe", async () => {
    const stockage = fauxStockage();
    const creation = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);
    const r = await recupererCompte(
      { codeRecup: creation.cleRecuperation, nouveauMotDePasse: NOUVEAU_MDP },
      stockage
    );

    // Ancien mot de passe refusé, nouveau accepté.
    expect((await ouvrirCompte({ motDePasse: MDP }, stockage)).raison).toBe("incorrect");
    expect((await ouvrirCompte({ motDePasse: NOUVEAU_MDP }, stockage)).ok).toBe(true);

    // Ancienne clé refusée, nouvelle acceptée.
    const ancienne = await recupererCompte(
      { codeRecup: creation.cleRecuperation, nouveauMotDePasse: "Autre!Port2028" },
      stockage
    );
    expect(ancienne.raison).toBe("code_incorrect");
    expect((await ouvrirCompte({ motDePasse: NOUVEAU_MDP }, stockage)).ok).toBe(true);
  });
});

describe("clé de récupération d'organisation", () => {
  const donnees = {
    ident: { cdr: "ASRAMES", province: "Nord Kivu" },
    reponses: { REG_01: { reponse: "Oui" } },
    plan: [],
  };

  it("ouvre l'accès complet avec la bonne clé d'organisation", async () => {
    const stockage = fauxStockage();
    const creation = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);
    await ecrireDonnees(creation.cle, donnees, stockage);

    const r = await ouvrirParOrganisation({ codeOrganisation: creation.cleOrganisation }, stockage);
    expect(r.ok).toBe(true);
    expect(r.identifiant).toBe("Daudet");
    expect((await lireDonnees(r.cle, stockage)).ident.cdr).toBe("ASRAMES");
  });

  it("refuse une clé d'organisation incorrecte et décompte les échecs", async () => {
    const stockage = fauxStockage();
    const creation = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    const fausse =
      creation.cleOrganisation.slice(0, -1) + (creation.cleOrganisation.endsWith("Z") ? "Y" : "Z");
    const r = await ouvrirParOrganisation({ codeOrganisation: fausse }, stockage);

    expect(r.ok).toBe(false);
    expect(r.raison).toBe("code_incorrect");
    expect(r.essaisRestants).toBe(MAX_ESSAIS - 1);
  });

  it("refuse une clé d'organisation incomplète sans consommer d'essai", async () => {
    const stockage = fauxStockage();
    const creation = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    const r = await ouvrirParOrganisation({ codeOrganisation: "ABC" }, stockage);
    expect(r.raison).toBe("code_invalide");
    expect(etatVerrou(stockage).essaisRestants).toBe(MAX_ESSAIS);
  });

  it("verrouille après 5 mauvaises clés d'organisation", async () => {
    const stockage = fauxStockage();
    const creation = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    const cleFausse = "999999-999999-999999-999999";
    for (let i = 0; i < MAX_ESSAIS; i += 1) {
      const r = await ouvrirParOrganisation({ codeOrganisation: cleFausse }, stockage);
      expect(r.raison).toBe("code_incorrect");
    }
    expect(etatVerrou(stockage).verrouille).toBe(true);
  });

  it("refuse l'ouverture sans clé d'organisation enregistrée", async () => {
    const stockage = fauxStockage();
    const creation = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);
    const compte = JSON.parse(stockage.getItem(CLE_COMPTE));
    compte.organisation = null;
    stockage.setItem(CLE_COMPTE, JSON.stringify(compte));

    const r = await ouvrirParOrganisation({ codeOrganisation: creation.cleOrganisation }, stockage);
    expect(r.raison).toBe("pas_de_cle_organisation");
  });

  it("génère une nouvelle clé d'organisation et invalide l'ancienne", async () => {
    const stockage = fauxStockage();
    const creation = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    const r = await genererCleOrganisation({ motDePasse: MDP }, stockage);
    expect(r.ok).toBe(true);
    expect(r.cleOrganisation).not.toBe(creation.cleOrganisation);

    const ancienne = await ouvrirParOrganisation({ codeOrganisation: creation.cleOrganisation }, stockage);
    expect(ancienne.raison).toBe("code_incorrect");

    const nouvelle = await ouvrirParOrganisation({ codeOrganisation: r.cleOrganisation }, stockage);
    expect(nouvelle.ok).toBe(true);
  });

  it("exige le mot de passe actuel pour générer une clé d'organisation", async () => {
    const stockage = fauxStockage();
    await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    const r = await genererCleOrganisation({ motDePasse: "Mauvais!Port2026" }, stockage);
    expect(r.raison).toBe("incorrect");
    expect(organisationDisponible(stockage)).toBe(true);
  });

  it("conserve la clé d'organisation lors d'un changement de mot de passe", async () => {
    const stockage = fauxStockage();
    const creation = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    const r = await changerMotDePasse(
      { ancienMotDePasse: MDP, nouveauMotDePasse: NOUVEAU_MDP },
      stockage
    );
    expect(r.ok).toBe(true);
    expect(organisationDisponible(stockage)).toBe(true);

    const ouverture = await ouvrirParOrganisation({ codeOrganisation: creation.cleOrganisation }, stockage);
    expect(ouverture.ok).toBe(true);
  });
});

describe("changement de mot de passe et renouvellement de clé", () => {
  it("change le mot de passe sans perdre les données ni la clé de récupération", async () => {
    const stockage = fauxStockage();
    const creation = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);
    await ecrireDonnees(creation.cle, { ident: { cdr: "CAAMEKI" }, reponses: {}, plan: [] }, stockage);

    const r = await changerMotDePasse(
      { ancienMotDePasse: MDP, nouveauMotDePasse: NOUVEAU_MDP },
      stockage
    );
    expect(r.ok).toBe(true);
    expect(await lireDonnees(r.cle, stockage)).toEqual({
      ident: { cdr: "CAAMEKI" },
      reponses: {},
      plan: [],
    });

    expect((await ouvrirCompte({ motDePasse: MDP }, stockage)).raison).toBe("incorrect");
    expect((await ouvrirCompte({ motDePasse: NOUVEAU_MDP }, stockage)).ok).toBe(true);

    // La clé de récupération reste valable après un changement de mot de passe.
    const recup = await recupererCompte(
      { codeRecup: creation.cleRecuperation, nouveauMotDePasse: "Troisieme!Port2029" },
      stockage
    );
    expect(recup.ok).toBe(true);
  });

  it("refuse un changement avec un mauvais mot de passe actuel", async () => {
    const stockage = fauxStockage();
    await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    const r = await changerMotDePasse(
      { ancienMotDePasse: "Mauvais!Port2026", nouveauMotDePasse: NOUVEAU_MDP },
      stockage
    );
    expect(r.raison).toBe("incorrect");
  });

  it("renouvelle la clé : l'ancienne cesse de fonctionner", async () => {
    const stockage = fauxStockage();
    const creation = await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    const r = await regenererCleRecuperation({ motDePasse: MDP }, stockage);
    expect(r.ok).toBe(true);
    expect(r.cleRecuperation).not.toBe(creation.cleRecuperation);

    const ancienne = await recupererCompte(
      { codeRecup: creation.cleRecuperation, nouveauMotDePasse: NOUVEAU_MDP },
      stockage
    );
    expect(ancienne.raison).toBe("code_incorrect");

    const nouvelle = await recupererCompte(
      { codeRecup: r.cleRecuperation, nouveauMotDePasse: NOUVEAU_MDP },
      stockage
    );
    expect(nouvelle.ok).toBe(true);
  });

  it("exige le mot de passe pour renouveler la clé", async () => {
    const stockage = fauxStockage();
    await creerCompte({ identifiant: "Daudet", motDePasse: MDP }, stockage);

    const r = await regenererCleRecuperation({ motDePasse: "Mauvais!Port2026" }, stockage);
    expect(r.raison).toBe("incorrect");
  });
});

describe("migration d'un compte v1", () => {
  it("conserve les données et remet une clé de récupération", async () => {
    const stockage = fauxStockage();
    const donnees = { ident: { cdr: "CAAMEKI" }, reponses: {}, plan: [] };
    const cleV1 = await creerCompteV1(stockage, "Daudet", MDP);
    await ecrireDonnees(await importerCle(cleV1), donnees, stockage);

    const r = await ouvrirCompte({ motDePasse: MDP }, stockage);

    expect(r.ok).toBe(true);
    expect(r.cleRecuperation).toMatch(/^[0-9A-Z]{6}(-[0-9A-Z]{6}){3}$/);
    expect(r.cleOrganisation).toMatch(/^[0-9A-Z]{6}(-[0-9A-Z]{6}){3}$/);
    expect(lireCompte(stockage).version).toBe(2);
    expect(await lireDonnees(r.cle, stockage)).toEqual(donnees);

    // La clé de l'organisation générée par la migration permet aussi d'ouvrir le compte.
    const org = await ouvrirParOrganisation({ codeOrganisation: r.cleOrganisation }, stockage);
    expect(org.ok).toBe(true);
    expect((await lireDonnees(org.cle, stockage)).ident.cdr).toBe("CAAMEKI");

    // La clé remise permet ensuite de récupérer l'accès.
    const recup = await recupererCompte(
      { codeRecup: r.cleRecuperation, nouveauMotDePasse: NOUVEAU_MDP },
      stockage
    );
    expect(recup.ok).toBe(true);
    expect(await lireDonnees(recup.cle, stockage)).toEqual(donnees);
  });
});
