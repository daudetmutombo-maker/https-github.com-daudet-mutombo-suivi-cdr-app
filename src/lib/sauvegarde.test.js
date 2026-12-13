import { describe, it, expect } from "vitest";
import { IDENT_DEFAUT, identDefaut, neutraliserFormule, normaliserSauvegarde } from "./sauvegarde.js";

const CODES = ["REG_01", "REG_08"];

describe("normalisation d'une sauvegarde", () => {
  it("rejette un contenu qui n'est pas un objet", () => {
    expect(normaliserSauvegarde(null, CODES)).toBeNull();
    expect(normaliserSauvegarde([], CODES)).toBeNull();
    expect(normaliserSauvegarde("texte", CODES)).toBeNull();
    expect(normaliserSauvegarde(42, CODES)).toBeNull();
  });

  it("complète l'identification avec les valeurs par défaut", () => {
    const r = normaliserSauvegarde({ ident: { cdr: "ASRAMES" } }, CODES);
    expect(r.ident).toEqual({ ...IDENT_DEFAUT, cdr: "ASRAMES" });
  });

  it("ignore une identification qui n'est pas un objet", () => {
    const r = normaliserSauvegarde({ ident: "ASRAMES" }, CODES);
    expect(r.ident).toEqual(IDENT_DEFAUT);
  });

  it("supprime les réponses dont le code de critère est inconnu", () => {
    const r = normaliserSauvegarde(
      { reponses: { REG_01: { reponse: "Oui" }, CODE_INVENTE: { reponse: "Oui" } } },
      CODES
    );
    expect(Object.keys(r.reponses)).toEqual(["REG_01"]);
  });

  it("écarte une réponse hors barème", () => {
    const r = normaliserSauvegarde({ reponses: { REG_01: { reponse: "Peut-être" } } }, CODES);
    expect(r.reponses.REG_01.reponse).toBe("");
  });

  it("écarte un facteur hors bornes et un numérateur négatif", () => {
    const r = normaliserSauvegarde(
      { reponses: { REG_01: { facteur: 1.4 }, REG_08: { num: -3, den: 10 } } },
      CODES
    );
    expect(r.reponses.REG_01.facteur).toBe("");
    expect(r.reponses.REG_08.num).toBe("");
    expect(r.reponses.REG_08.den).toBe(10);
  });

  it("tronque une observation trop longue", () => {
    const r = normaliserSauvegarde({ reponses: { REG_01: { obs: "x".repeat(9000) } } }, CODES);
    expect(r.reponses.REG_01.obs).toHaveLength(5000);
  });

  it("remplace un plan qui n'est pas un tableau par une liste vide", () => {
    expect(normaliserSauvegarde({ plan: "rien" }, CODES).plan).toEqual([]);
    expect(normaliserSauvegarde({ plan: { a: 1 } }, CODES).plan).toEqual([]);
  });

  it("normalise les lignes du plan et attribue un identifiant manquant", () => {
    const r = normaliserSauvegarde(
      { plan: [{ comp: "REG", code: "REG_01", probleme: "Preuve absente" }, null, "ligne"] },
      CODES
    );
    expect(r.plan).toHaveLength(1);
    expect(r.plan[0]).toMatchObject({ comp: "REG", code: "REG_01", probleme: "Preuve absente" });
    expect(typeof r.plan[0].id).toBe("number");
    expect(r.plan[0].action).toBe("");
  });

  it("refuse un champ d'identification qui n'est pas un texte", () => {
    const r = normaliserSauvegarde(
      { ident: { cdr: { code: "ASRAMES" }, evaluateur: ["Daudet"], province: 42 } },
      CODES
    );
    expect(r.ident.cdr).toBe("");
    expect(r.ident.evaluateur).toBe("");
    expect(r.ident.province).toBe("");
  });

  it("borne l'année, la période et les indicateurs numériques", () => {
    const r = normaliserSauvegarde(
      { ident: { annee: 1300, periode: "T3", typeEval: "Autre", tauxOccup: 140, precedent: -2, population: "beaucoup" } },
      CODES
    );
    expect(r.ident.annee).toBe(IDENT_DEFAUT.annee);
    expect(r.ident.periode).toBe(IDENT_DEFAUT.periode);
    expect(r.ident.typeEval).toBe(IDENT_DEFAUT.typeEval);
    expect(r.ident.tauxOccup).toBe("");
    expect(r.ident.precedent).toBe("");
    expect(r.ident.population).toBe("");
  });

  it("limite la taille du plan d'amélioration importé", () => {
    const plan = Array.from({ length: 900 }, (_, i) => ({ comp: "REG", code: "REG_01", probleme: `ligne ${i}` }));
    const r = normaliserSauvegarde({ plan }, CODES);
    expect(r.plan).toHaveLength(500);
    expect(new Set(r.plan.map((l) => l.id)).size).toBe(500);
  });

  it("complète les tableaux T_ absents avec la structure officielle", () => {
    const r = normaliserSauvegarde({ ident: { cdr: "ASRAMES" } }, CODES);
    expect(Object.keys(r.tableaux).sort()).toEqual(
      ["T_ARCHIV", "T_DELAI", "T_FIN", "T_IMAT", "T_ORGANES", "T_PERTES", "T_QTE", "T_TRACE"].sort()
    );
    expect(r.tableaux.T_ORGANES.lignes).toHaveLength(3);
    expect(r.tableaux.T_ARCHIV.lignes).toHaveLength(13);
    expect(r.tableaux.T_IMAT.lignes).toHaveLength(25);
  });

  it("ignore les tableaux T_ inconnus et borne les valeurs saisies", () => {
    const r = normaliserSauvegarde(
      {
        tableaux: {
          T_ORGANES: { lignes: [{ tenues: 3, annees: 200, soWhat: "x".repeat(4000) }] },
          T_DELAI: { lignes: [{ axe: "AXE_INVENTE", depart: "2026-13-45", reception: "2026-01-10" }] },
          T_FIN: { nature: "Mensuelles", lignes: [{ cle: "caTotal", n: 1000, n1: "beaucoup" }] },
          T_INVENTE: { lignes: [{ a: 1 }] },
        },
      },
      CODES
    );
    expect(r.tableaux.T_INVENTE).toBeUndefined();
    expect(r.tableaux.T_ORGANES.lignes[0].tenues).toBe(3);
    expect(r.tableaux.T_ORGANES.lignes[0].annees).toBe("");
    expect(r.tableaux.T_ORGANES.lignes[0].soWhat).toHaveLength(2000);
    expect(r.tableaux.T_DELAI.lignes[0].axe).toBe("");
    expect(r.tableaux.T_DELAI.lignes[0].depart).toBe("");
    expect(r.tableaux.T_FIN.nature).toBe("Annuelles");
    expect(r.tableaux.T_FIN.lignes.find((l) => l.cle === "caTotal").n).toBe(1000);
    expect(r.tableaux.T_FIN.lignes.find((l) => l.cle === "caTotal").n1).toBe("");
  });
});

describe("protection contre l'injection de formules dans le CSV", () => {
  it.each(["=1+1", "+SUM(A1)", "-5", "@import", "\ttexte", "\rtexte"])(
    "neutralise « %s »",
    (valeur) => {
      expect(neutraliserFormule(valeur)).toBe("'" + valeur);
    }
  );

  it("laisse intact un texte ordinaire", () => {
    expect(neutraliserFormule("Bulletin d'analyse vu")).toBe("Bulletin d'analyse vu");
    expect(neutraliserFormule("")).toBe("");
    expect(neutraliserFormule(null)).toBe("");
  });

  it("conserve les valeurs numériques du calcul", () => {
    expect(neutraliserFormule(0.8)).toBe("0.8");
    expect(neutraliserFormule(12)).toBe("12");
  });
});

describe("identDefaut", () => {
  it("renvoie une copie neuve à chaque appel", () => {
    const a = identDefaut();
    a.cdr = "ASRAMES";
    expect(identDefaut().cdr).toBe("");
  });
});
