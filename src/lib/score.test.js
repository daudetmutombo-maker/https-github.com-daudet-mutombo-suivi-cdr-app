import { describe, it, expect } from "vitest";
import { calculerScores, categorieDe, evalueCritere } from "./score.js";
import { composantes, criteres } from "../data/grille.js";

const q = (pts = 10) => ({ code: "T_Q", comp: "REG", type: "Q", pts });
const n = (pts = 10, seuil) => ({ code: "T_N", comp: "REG", type: "N", pts, seuil });
const a = (pts = 10) => ({ code: "T_A", comp: "REG", type: "A", pts });

describe("évaluation d'un critère de type Q", () => {
  it("applique le barème Oui / Partiel / Non", () => {
    expect(evalueCritere(q(), { reponse: "Oui" })).toMatchObject({ rempli: true, f: 1, ptsApp: 10, pts: 10 });
    expect(evalueCritere(q(), { reponse: "Partiel" })).toMatchObject({ rempli: true, f: 0.5, pts: 5 });
    expect(evalueCritere(q(), { reponse: "Non" })).toMatchObject({ rempli: true, f: 0, pts: 0 });
  });

  it("retire le critère NA du calcul tout en le comptant comme renseigné", () => {
    expect(evalueCritere(q(), { reponse: "NA" })).toEqual({ rempli: true, f: 0, ptsApp: 0, pts: 0 });
  });

  it("laisse le critère non renseigné quand aucune réponse n'est saisie", () => {
    expect(evalueCritere(q(), {})).toMatchObject({ rempli: false, ptsApp: 0 });
    expect(evalueCritere(q(), undefined)).toMatchObject({ rempli: false });
  });

  it("ignore une réponse hors barème", () => {
    expect(evalueCritere(q(), { reponse: "Peut-être" })).toMatchObject({ rempli: false });
  });
});

describe("évaluation d'un critère de type N", () => {
  it("calcule le ratio numérateur / dénominateur", () => {
    expect(evalueCritere(n(5), { num: 8, den: 10 })).toMatchObject({ f: 0.8, pts: 4 });
  });

  it("plafonne le facteur à 1", () => {
    expect(evalueCritere(n(5), { num: 12, den: 10 })).toMatchObject({ f: 1, pts: 5 });
  });

  it("applique un seuil binaire quand le critère en définit un", () => {
    expect(evalueCritere(n(2, 0.8), { num: 8, den: 10 })).toMatchObject({ f: 1, pts: 2 });
    expect(evalueCritere(n(2, 0.8), { num: 7, den: 10 })).toMatchObject({ f: 0, pts: 0 });
  });

  it("refuse un dénominateur nul, négatif ou une valeur non numérique", () => {
    expect(evalueCritere(n(5), { num: 1, den: 0 })).toMatchObject({ rempli: false });
    expect(evalueCritere(n(5), { num: -1, den: 10 })).toMatchObject({ rempli: false });
    expect(evalueCritere(n(5), { num: "abc", den: 10 })).toMatchObject({ rempli: false });
    expect(evalueCritere(n(5), { num: 1 })).toMatchObject({ rempli: false });
  });
});

describe("évaluation d'un critère de type A", () => {
  it("accepte un facteur entre 0 et 1", () => {
    expect(evalueCritere(a(4), { facteur: 0.35 })).toMatchObject({ f: 0.35, pts: 1.4 });
  });

  it("refuse un facteur hors bornes", () => {
    expect(evalueCritere(a(4), { facteur: 1.5 })).toMatchObject({ rempli: false });
    expect(evalueCritere(a(4), { facteur: -0.1 })).toMatchObject({ rempli: false });
  });
});

describe("score global pondéré (P_Parametres)", () => {
  const comps = [
    { id: "REG", nom: "REG", couleur: "#000", poids: 0.1 },
    { id: "ENT", nom: "ENT", couleur: "#000", poids: 0.2 },
  ];
  const crits = [
    { code: "R1", comp: "REG", type: "Q", pts: 10 },
    { code: "R2", comp: "REG", type: "Q", pts: 10 },
    { code: "E1", comp: "ENT", type: "Q", pts: 1 },
  ];

  it("applique Σ(poids × score) / Σ(poids actifs)", () => {
    const r = calculerScores(crits, { R1: { reponse: "Oui" }, R2: { reponse: "Partiel" }, E1: { reponse: "Non" } }, comps);
    // REG = 15/20 = 75 %, ENT = 0 % → (0,1 × 75 + 0,2 × 0) / 0,3 = 25 %
    expect(r.parComp.find((c) => c.id === "REG").pct).toBe(75);
    expect(r.parComp.find((c) => c.id === "ENT").pct).toBe(0);
    expect(r.globalPct).toBe(25);
  });

  it("exclut du calcul une composante sans critère applicable", () => {
    const r = calculerScores(crits, { R1: { reponse: "NA" }, R2: { reponse: "NA" }, E1: { reponse: "Oui" } }, comps);
    expect(r.parComp.find((c) => c.id === "REG").pct).toBeNull();
    expect(r.globalPct).toBe(100);
  });

  it("renvoie null quand aucune composante n'est évaluée", () => {
    const r = calculerScores(crits, {}, comps);
    expect(r.globalPct).toBeNull();
    expect(r.completude).toBe(0);
  });

  it("liste les critères faibles (facteur < 0,5) hors NA", () => {
    const r = calculerScores(crits, { R1: { reponse: "Non" }, R2: { reponse: "NA" }, E1: { reponse: "Partiel" } }, comps);
    expect(r.faibles.map((f) => f.code)).toEqual(["R1"]);
  });
});

describe("catégories de performance", () => {
  it.each([
    [100, "Excellent"],
    [90, "Excellent"],
    [89, "Bon"],
    [80, "Bon"],
    [79, "Assez bon"],
    [60, "Assez bon"],
    [59, "Médiocre"],
    [0, "Médiocre"],
  ])("%i %% → %s", (pct, attendu) => {
    expect(categorieDe(pct).fr).toBe(attendu);
  });
});

describe("intégrité des données de la grille v2.4", () => {
  it("contient 136 critères répartis sur 9 composantes", () => {
    expect(criteres).toHaveLength(136);
    expect(composantes).toHaveLength(9);
    const parComp = {};
    criteres.forEach((c) => {
      parComp[c.comp] = (parComp[c.comp] || 0) + 1;
    });
    expect(parComp).toEqual({ REG: 15, RH: 13, ENT: 41, DIST: 17, INU: 5, SIGL: 9, SUR: 18, IMAT: 6, FIN: 12 });
  });

  it("n'a aucun code de critère en double", () => {
    const codes = criteres.map((c) => c.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("n'utilise que les types Q, N ou A et des points positifs", () => {
    criteres.forEach((c) => {
      expect(["Q", "N", "A"]).toContain(c.type);
      expect(c.pts).toBeGreaterThan(0);
    });
  });

  it("a des poids de composantes qui totalisent 100 %", () => {
    const total = composantes.reduce((a, c) => a + c.poids, 0);
    expect(total).toBeCloseTo(1, 10);
  });

  it("conserve les totaux de points par composante de la grille officielle", () => {
    const pts = {};
    criteres.forEach((c) => {
      pts[c.comp] = (pts[c.comp] || 0) + c.pts;
    });
    expect(pts).toEqual({ REG: 61, RH: 30, ENT: 96, DIST: 45, INU: 13, SIGL: 22, SUR: 35, IMAT: 100, FIN: 41 });
  });
});
