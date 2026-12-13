import { describe, it, expect } from "vitest";
import {
  calculerOrganes,
  calculerDelai,
  calculerQte,
  calculerTrace,
  calculerPertes,
  calculerArchiv,
  calculerImat,
  calculerFin,
  calculerTableaux,
  facteursTableaux,
  normaliserTableaux,
  tableauxDefaut,
  ORDRES_ORGANES,
  DOCUMENTS_ARCHIV,
  POSTES_FIN,
} from "./tableaux.js";

const organes = (lignes) => ({ lignes });

describe("T_ORGANES", () => {
  it("calcule la tenue et l'effet des réunions selon les seuils officiels", () => {
    const r = calculerOrganes(
      organes([
        { annees: 4, tenues: 13, decisionsVerifiees: 8, decisionsMisEnOeuvre: 6 },
        { annees: 1, tenues: 1, decisionsVerifiees: 4, decisionsMisEnOeuvre: 2 },
        { annees: 1, tenues: 6, decisionsVerifiees: 0 },
      ])
    );
    // CA : 13/16 = 81,25 % → 0,5 ; 6/8 = 75 % → 0,5
    expect(r.facteurs.REG_05).toBe(0.5);
    expect(r.facteurs.REG_13).toBe(0.5);
    // AG : 1/1 → 1 ; 2/4 = 50 % → 0,5
    expect(r.facteurs.REG_06).toBe(1);
    expect(r.facteurs.REG_14).toBe(0.5);
    // Direction : 6/12 = 50 % → 0 ; aucune décision échue → 0
    expect(r.facteurs.REG_07).toBe(0);
    expect(r.facteurs.REG_15).toBe(0);
  });

  it("renvoie null quand la donnée manque, sans noter zéro", () => {
    const r = calculerOrganes(tableauxDefaut().T_ORGANES);
    Object.values(r.facteurs).forEach((f) => expect(f).toBeNull());
  });

  it("applique le barème haut et bas du « So what ? »", () => {
    const r = calculerOrganes(
      organes([
        { annees: 4, tenues: 16, decisionsVerifiees: 10, decisionsMisEnOeuvre: 8 },
        { annees: 1, tenues: 1, decisionsVerifiees: 10, decisionsMisEnOeuvre: 5 },
        { annees: 1, tenues: 12, decisionsVerifiees: 10, decisionsMisEnOeuvre: 4 },
      ])
    );
    expect(r.facteurs.REG_13).toBe(1);
    expect(r.facteurs.REG_14).toBe(0.5);
    expect(r.facteurs.REG_15).toBe(0);
  });
});

describe("T_DELAI", () => {
  it("compte les jours calendaires et la part dans la norme par axe", () => {
    const r = calculerDelai({
      lignes: [
        { axe: "CDR → ZS", depart: "2026-06-16", reception: "2026-06-21" },
        { axe: "CDR → ZS", depart: "2026-06-01", reception: "2026-06-13" },
        { axe: "CDR → ESS", depart: "2026-06-01", reception: "2026-06-20" },
        { axe: "ZS → ESS", depart: "2026-06-01", reception: "2026-06-02" },
      ],
    });
    expect(r.facteurs.DIST_06).toBe(0.5);
    expect(r.facteurs.DIST_07).toBe(0);
    const zs = r.axes.find((a) => a.code === "CDR → ZS");
    expect(zs.moyenne).toBe(8.5);
    expect(zs.maximum).toBe(12);
    expect(r.lignes).toHaveLength(4);
  });

  it("ignore les lignes sans dates valides et renvoie null sans échantillon", () => {
    const r = calculerDelai({ lignes: [{ axe: "CDR → ZS", depart: "", reception: "2026-06-21" }] });
    expect(r.facteurs.DIST_06).toBeNull();
    expect(r.lignes).toHaveLength(0);
  });
});

describe("T_QTE", () => {
  it("calcule la part de lignes dans le seuil de ± 5 %", () => {
    const r = calculerQte({
      lignes: [
        { bl: "BL1", qteAutorisee: 1200, qteLivree: 1150 },
        { bl: "BL1", qteAutorisee: 100, qteLivree: 104 },
        { bl: "BL2", qteAutorisee: 100, qteLivree: 80 },
      ],
    });
    expect(r.taux).toBeCloseTo(2 / 3, 10);
    expect(r.facteurs.DIST_08).toBeCloseTo(2 / 3, 10);
    expect(r.bls).toBe(2);
    expect(r.totalAutorise).toBe(1400);
    expect(r.totalLivre).toBe(1334);
  });

  it("refuse une quantité autorisée nulle ou absente", () => {
    const r = calculerQte({ lignes: [{ qteAutorisee: 0, qteLivree: 10 }, { qteLivree: 10 }] });
    expect(r.n).toBe(0);
    expect(r.facteurs.DIST_08).toBeNull();
  });
});

describe("T_TRACE", () => {
  it("moyenne les contrôles réussis par BL", () => {
    const r = calculerTrace({
      lignes: [
        { qteBL: 1200, qteFiche: 1200, qteLogiciel: 1200, lotPeremption: "Oui", preuve: "Oui" },
        { qteBL: 1200, qteFiche: 1200, qteLogiciel: 1150, lotPeremption: "Oui", preuve: "Oui" },
      ],
    });
    expect(r.lignes[0].taux).toBe(1);
    expect(r.lignes[1].taux).toBe(0.8);
    expect(r.facteurs.DIST_09).toBeCloseTo(0.9, 10);
  });

  it("compare seulement fiche et logiciel quand la quantité du BL manque", () => {
    const r = calculerTrace({
      lignes: [{ qteFiche: 10, qteLogiciel: 10, lotPeremption: "Oui", preuve: "Oui" }],
    });
    expect(r.lignes[0].identiques).toBe(true);
    expect(r.lignes[0].taux).toBe(1);
  });

  it("renvoie null sans ligne exploitable", () => {
    expect(calculerTrace({ lignes: [] }).facteurs.DIST_09).toBeNull();
  });
});

describe("T_PERTES", () => {
  it("calcule le taux de perte et la fiabilité de la déclaration", () => {
    const r = calculerPertes({
      lignes: [
        { stockDebut: 216198, stockFin: 308861, rapportees: 712.5, peremption: 712.5 },
      ],
    });
    expect(r.taux).toBeCloseTo(712.5 / ((216198 + 308861) / 2), 10);
    expect(r.facteurs.INU_04).toBe(1);
    expect(r.facteurs.INU_05).toBe(1);
    expect(r.parts.peremption).toBe(1);
  });

  it("pénalise un écart entre pertes déclarées et observées", () => {
    const r = calculerPertes({
      lignes: [{ stockDebut: 1000, stockFin: 1000, rapportees: 10, casse: 20 }],
    });
    expect(r.taux).toBeCloseTo(0.02, 10);
    expect(r.facteurs.INU_04).toBe(1);
    expect(r.facteurs.INU_05).toBe(0.5);
  });

  it("dépasse la norme de perte", () => {
    const r = calculerPertes({ lignes: [{ stockDebut: 100, stockFin: 100, vol: 10 }] });
    expect(r.taux).toBeCloseTo(0.1, 10);
    expect(r.facteurs.INU_04).toBe(0);
  });
});

describe("T_ARCHIV", () => {
  it("exclut les NA du calcul et moyenne les critères applicables", () => {
    const lignes = DOCUMENTS_ARCHIV.map(() => ({}));
    lignes[0] = { existence: "Oui", classement: "Oui", emplacement: "Oui", datation: "Oui" };
    lignes[1] = { existence: "Non", classement: "NA", emplacement: "Non", datation: "NA" };
    const r = calculerArchiv({ lignes });
    expect(r.oui).toBe(4);
    expect(r.non).toBe(2);
    expect(r.taux).toBeCloseTo(4 / 6, 10);
    expect(r.facteurs.SIGL_09).toBeCloseTo(4 / 6, 10);
  });

  it("renvoie null quand aucun critère n'est renseigné", () => {
    expect(calculerArchiv(tableauxDefaut().T_ARCHIV).facteurs.SIGL_09).toBeNull();
  });
});

describe("T_IMAT", () => {
  const ligneParfaite = {
    ficheDispo: "Oui",
    ficheAJour: "Oui",
    soldeFiche: 100,
    soldeLogiciel: 100,
    stockPhysique: 100,
    joursRupture: 0,
  };

  it("note 100 % quand les 25 produits sont exacts et disponibles", () => {
    const r = calculerImat({
      joursPeriode: 100,
      lignes: Array.from({ length: 25 }, () => ({ ...ligneParfaite })),
    });
    expect(r.indicateurs.find((i) => i.code === "IMAT_01").facteur).toBe(1);
    expect(r.indicateurs.find((i) => i.code === "IMAT_02").facteur).toBe(1);
    expect(r.indicateurs.find((i) => i.code === "IMAT_03").facteur).toBe(1);
    expect(r.indicateurs.find((i) => i.code === "IMAT_04").facteur).toBe(1);
    expect(r.indicateurs.find((i) => i.code === "IMAT_05").facteur).toBe(1);
    expect(r.indicateurs.find((i) => i.code === "IMAT_06").facteur).toBe(1);
    expect(r.facteurs.SIGL_01).toBe(1);
    expect(r.facteurs.SIGL_02).toBe(1);
    expect(r.facteurs.SIGL_04).toBe(1);
  });

  it("applique les seuils haut et bas des enregistrements exacts", () => {
    const lignes = Array.from({ length: 10 }, (_, i) => ({
      ...ligneParfaite,
      soldeFiche: 100,
      stockPhysique: i < 7 ? 100 : 150,
    }));
    const r = calculerImat({ joursPeriode: 100, lignes });
    // 7/10 = 70 % → facteur 0,5 (seuil haut 90 %, seuil bas 60 %)
    expect(r.indicateurs.find((i) => i.code === "IMAT_01").facteur).toBe(0.5);
    // 3/10 = 30 % > 3 % → 0
    expect(r.indicateurs.find((i) => i.code === "IMAT_02").facteur).toBe(0);
  });

  it("calcule le temps moyen de rupture sur la période d'observation", () => {
    const lignes = Array.from({ length: 10 }, () => ({ ...ligneParfaite, joursRupture: 3 }));
    const r = calculerImat({ joursPeriode: 100, lignes });
    // 3 jours / 100 = 3 % → facteur 1
    expect(r.indicateurs.find((i) => i.code === "IMAT_06").valeur).toBeCloseTo(0.03, 10);
    expect(r.indicateurs.find((i) => i.code === "IMAT_06").facteur).toBe(1);
  });

  it("renvoie null sans produit comparé", () => {
    const r = calculerImat(tableauxDefaut().T_IMAT);
    expect(r.facteurs.IMAT_01).toBeNull();
    expect(r.facteurs.SIGL_04).toBeNull();
  });
});

describe("T_FIN", () => {
  const lignes = (valeurs) => POSTES_FIN.map((p) => ({ cle: p.cle, n1: valeurs.n1[p.cle] ?? "", n: valeurs.n[p.cle] ?? "" }));

  const n1 = {
    capitauxPropres: 500,
    dettesLT: 100,
    actifImmobilise: 300,
    stocksFin: 260,
    creances: 100,
    dettesCT: 120,
    tresoActif: 80,
    tresoPassif: 20,
    totalPassif: 740,
    caTotal: 1000,
    caMEG: 600,
    caServices: 300,
    coutAchats: 800,
    stocksDebut: 180,
  };
  const n = {
    capitauxPropres: 600,
    dettesLT: 120,
    actifImmobilise: 320,
    stocksFin: 340,
    creances: 120,
    dettesCT: 140,
    tresoActif: 100,
    tresoPassif: 20,
    totalPassif: 880,
    caTotal: 1200,
    caMEG: 720,
    caServices: 480,
    coutAchats: 900,
    stocksDebut: 260,
  };

  it("calcule le FRN, le BFR, la trésorerie nette et les ratios", () => {
    const r = calculerFin({ nature: "Annuelles", lignes: lignes({ n1, n }) });
    expect(r.n.frnHaut).toBe(400);
    expect(r.n.frnBas).toBe(400);
    expect(r.n.bfr).toBe(320);
    expect(r.n.tn).toBe(80);
    expect(r.n.rotation).toBe(3);
    expect(r.varCA).toBeCloseTo(0.2, 10);
    expect(r.varFRN).toBeCloseTo(1 / 3, 10);
  });

  it("applique les facteurs FIN_03 à FIN_12", () => {
    const r = calculerFin({ nature: "Annuelles", lignes: lignes({ n1, n }) });
    expect(r.facteurs.FIN_03).toBe(1);
    expect(r.facteurs.FIN_04).toBeCloseTo(1 / 3, 10);
    expect(r.facteurs.FIN_05).toBe(1);
    expect(r.facteurs.FIN_06).toBe(1);
    expect(r.facteurs.FIN_07).toBe(1);
    expect(r.facteurs.FIN_08).toBe(1);
    expect(r.facteurs.FIN_09).toBe(1);
    expect(r.facteurs.FIN_10).toBe(1);
    expect(r.facteurs.FIN_11).toBe(1);
    expect(r.facteurs.FIN_12).toBe(1);
  });

  it("double la rotation pour des situations semestrielles", () => {
    const r = calculerFin({ nature: "Semestrielles", lignes: lignes({ n1, n }) });
    expect(r.n.rotation).toBe(3);
    expect(r.indicateurs.find((i) => i.code === "FIN_09").valeur).toBe(6);
  });

  it("renvoie null quand le bilan est incomplet", () => {
    const r = calculerFin(tableauxDefaut().T_FIN);
    Object.values(r.facteurs).forEach((f) => expect(f).toBeNull());
  });
});

describe("agrégation et normalisation", () => {
  it("les tableaux vides ne produisent aucun facteur", () => {
    const facteurs = facteursTableaux(tableauxDefaut());
    Object.values(facteurs).forEach((f) => expect(f).toBeNull());
  });

  it("normalise les données importées et borne les valeurs", () => {
    const t = normaliserTableaux({
      T_ORGANES: { lignes: [{ annees: "4", tenues: "99999", decisionsVerifiees: "-3", soWhat: 42 }] },
      T_DELAI: { lignes: [{ axe: "CDR → ZS", depart: "16/06/2026", reception: "2026-06-21" }] },
      T_IMAT: { joursPeriode: "181", lignes: [{ produit: "Artéméther", soldeFiche: "100", stockPhysique: "100" }] },
      T_FIN: { nature: "Inconnue", devise: "USD", lignes: [{ cle: "caTotal", n: "1000" }] },
    });
    expect(t.T_ORGANES.lignes).toHaveLength(3);
    expect(t.T_ORGANES.lignes[0].annees).toBe(4);
    expect(t.T_ORGANES.lignes[0].tenues).toBe("");
    expect(t.T_ORGANES.lignes[0].decisionsVerifiees).toBe("");
    expect(t.T_ORGANES.lignes[0].soWhat).toBe("");
    expect(t.T_DELAI.lignes[0].axe).toBe("CDR → ZS");
    expect(t.T_DELAI.lignes[0].depart).toBe("");
    expect(t.T_IMAT.lignes).toHaveLength(25);
    expect(t.T_IMAT.lignes[0].produit).toBe("Artéméther");
    expect(t.T_FIN.nature).toBe("Annuelles");
    expect(t.T_FIN.lignes.find((l) => l.cle === "caTotal").n).toBe(1000);
  });

  it("ignore les tableaux mal formés", () => {
    const t = normaliserTableaux("fichier inattendu");
    expect(t.T_ORGANES.lignes).toHaveLength(ORDRES_ORGANES.length);
    expect(t.T_ARCHIV.lignes).toHaveLength(DOCUMENTS_ARCHIV.length);
    expect(calculerTableaux(t).facteurs.IMAT_01).toBeNull();
  });
});
