// Calculs des onglets T_ de la grille CDR v2.4.
//
// Chaque fonction reproduit les formules officielles du classeur ANAMED
// (onglets T_ORGANES, T_DELAI, T_QTE, T_TRACE, T_PERTES, T_ARCHIV, T_IMAT,
// T_FIN) et renvoie les facteurs attendus par les critères de type A.
//
// Règles de conception :
//  - fonctions pures : aucune dépendance au navigateur, testables avec Vitest ;
//  - une donnée manquante donne un facteur `null` (critère non renseigné),
//    jamais 0 : sinon une évaluation vide serait notée comme un échec ;
//  - les seuils viennent de P_Parametres et ne sont pas modifiables ici.

/* ------------------------------------------------------------------ */
/* Normes officielles (P_Parametres)                                   */
/* ------------------------------------------------------------------ */

export const NORMES = {
  delaiZS: 10,
  delaiESS: 15,
  delaiZSEss: 7,
  ecartQte: 0.05,
  tauxPerteMax: 0.03,
  ecartImat: 0.05,
  imatExactHaut: 0.9,
  imatExactBas: 0.6,
  imatEcartMax: 0.03,
  imatVariationNulle: 0.005,
  imatVariationZero: 0.1,
  imatDispoMin: 0.9,
  imatRuptureMax: 0.03,
  variationConstante: 0.05,
  bfrProcheZero: 0.05,
  soWhatHaut: 0.8,
  soWhatBas: 0.5,
};

/* ------------------------------------------------------------------ */
/* Référentiels des tableaux                                           */
/* ------------------------------------------------------------------ */

export const TABLEAU_IDS = [
  "T_ORGANES",
  "T_DELAI",
  "T_QTE",
  "T_TRACE",
  "T_PERTES",
  "T_ARCHIV",
  "T_IMAT",
  "T_FIN",
];

export const ORDRES_ORGANES = [
  { code: "CA", fr: "Conseil d'administration", en: "Board of directors", sw: "Baraza la wakurugenzi", attendues: 4 },
  { code: "AG", fr: "Assemblée générale", en: "General assembly", sw: "Mkutano mkuu", attendues: 1 },
  { code: "DIR", fr: "Direction", en: "Management", sw: "Menejimenti", attendues: 12 },
];

export const AXES_DELAI = [
  { code: "CDR → ZS", fr: "CDR → zone de santé", en: "CDR → health zone", sw: "CDR → kanda ya afya", norme: NORMES.delaiZS, compte: true },
  { code: "CDR → ESS", fr: "CDR → établissement de soins", en: "CDR → health facility", sw: "CDR → kituo cha afya", norme: NORMES.delaiESS, compte: true },
  { code: "ZS → ESS", fr: "ZS → établissement de soins", en: "Health zone → health facility", sw: "Kanda ya afya → kituo cha afya", norme: NORMES.delaiZSEss, compte: false },
];

export const CATEGORIES_PERTES = [
  { fr: "MEG – stock propre de la CDR", en: "EM – CDR's own stock", sw: "MEG – hifadhi ya CDR yenyewe" },
  { fr: "Produits du partenaire 1", en: "Partner 1 products", sw: "Bidhaa za mshirika 1" },
  { fr: "Produits du partenaire 2", en: "Partner 2 products", sw: "Bidhaa za mshirika 2" },
  { fr: "Produits du partenaire 3", en: "Partner 3 products", sw: "Bidhaa za mshirika 3" },
  { fr: "Autres produits", en: "Other products", sw: "Bidhaa nyingine" },
];

export const DOCUMENTS_ARCHIV = [
  { fr: "Fiches de stock", en: "Stock cards", sw: "Kadi za hifadhi" },
  { fr: "Preuves de réception CDR (PV, POD)", en: "CDR receipt evidence (report, POD)", sw: "Ushahidi wa kupokea CDR (taarifa, POD)" },
  { fr: "Preuves de livraison aux ZS et ESS", en: "Delivery evidence to health zones and facilities", sw: "Ushahidi wa kuwasilisha kwa ZS na ESS" },
  { fr: "Bons de commande et réquisitions des ZS", en: "Health zone orders and requisitions", sw: "Oda na maombi ya kanda za afya" },
  { fr: "Ordres de distribution des partenaires", en: "Partner distribution orders", sw: "Maagizo ya usambazaji ya washirika" },
  { fr: "Plans de distribution", en: "Distribution plans", sw: "Mipango ya usambazaji" },
  { fr: "Fiches de relevé de température et d'humidité", en: "Temperature and humidity logs", sw: "Kumbukumbu za joto na unyevu" },
  { fr: "Rapports et PV d'inventaire", en: "Inventory reports and minutes", sw: "Taarifa na kumbukumbu za hesabu ya hifadhi" },
  { fr: "PV de destruction des produits", en: "Product destruction minutes", sw: "Kumbukumbu za uharibifu wa bidhaa" },
  { fr: "Journal de caisse", en: "Cash book", sw: "Kitabu cha fedha taslimu" },
  { fr: "Journal de banque", en: "Bank book", sw: "Kitabu cha benki" },
  { fr: "Bons d'entrée et de sortie de caisse prénumérotés", en: "Pre-numbered cash receipts and payments", sw: "Stakabadhi za fedha taslimu zilizo na namba" },
  { fr: "Factures de vente (médicaments et services)", en: "Sales invoices (medicines and services)", sw: "Ankara za mauzo (dawa na huduma)" },
];

export const POSTES_FIN = [
  { cle: "capitauxPropres", fr: "Capitaux propres", en: "Equity", sw: "Mtaji halisi" },
  { cle: "dettesLT", fr: "Dettes financières à long et moyen terme", en: "Long and medium-term financial debts", sw: "Madeni ya muda mrefu na wa kati" },
  { cle: "actifImmobilise", fr: "Actif immobilisé net (emplois acycliques)", en: "Net fixed assets", sw: "Mali zisizohamishika (matumizi yasiyo ya mzunguko)" },
  { cle: "stocksFin", fr: "Stocks en fin d'exercice", en: "Closing inventory", sw: "Hifadhi mwisho wa mwaka" },
  { cle: "creances", fr: "Créances et autres actifs circulants hors trésorerie", en: "Receivables and other current assets excl. cash", sw: "Madeni ya wateja na mali nyingine za mzunguko bila fedha taslimu" },
  { cle: "dettesCT", fr: "Dettes à court terme hors trésorerie", en: "Short-term liabilities excl. cash", sw: "Madeni ya muda mfupi bila fedha taslimu" },
  { cle: "tresoActif", fr: "Trésorerie-actif (banque, caisse)", en: "Cash assets (bank, cash desk)", sw: "Fedha taslimu (benki, sanduku)" },
  { cle: "tresoPassif", fr: "Trésorerie-passif (découverts, crédits de trésorerie)", en: "Cash liabilities (overdrafts, loans)", sw: "Madeni ya fedha taslimu (overdraft, mikopo)" },
  { cle: "totalPassif", fr: "Total du passif (total du bilan)", en: "Total liabilities and equity", sw: "Jumla ya madeni na mtaji" },
  { cle: "caTotal", fr: "Chiffre d'affaires total", en: "Total revenue", sw: "Mauzo yote" },
  { cle: "caMEG", fr: "dont CA des médicaments essentiels génériques (MEG)", en: "of which essential generic medicines revenue", sw: "ikiwemo mauzo ya dawa muhimu za jumla (MEG)" },
  { cle: "caServices", fr: "dont CA des ventes de services (entreposage, transport…)", en: "of which service revenue (storage, transport…)", sw: "ikiwemo mauzo ya huduma (kuhifadhi, usafiri…)" },
  { cle: "coutAchats", fr: "Coût d'achat des marchandises vendues", en: "Cost of goods sold", sw: "Gharama ya bidhaa zilizouzwa" },
  { cle: "stocksDebut", fr: "Stocks en début d'exercice", en: "Opening inventory", sw: "Hifadhi mwanzo wa mwaka" },
];

/* ------------------------------------------------------------------ */
/* Valeurs par défaut                                                  */
/* ------------------------------------------------------------------ */

const ligneVide = (champs) => Object.fromEntries(champs.map((c) => [c, ""]));

export function tableauxDefaut() {
  return {
    T_ORGANES: {
      lignes: ORDRES_ORGANES.map((o) => ({
        organe: o.code,
        annees: "",
        tenues: "",
        decisionsVerifiees: "",
        decisionsMisEnOeuvre: "",
        soWhat: "",
      })),
    },
    T_DELAI: {
      lignes: Array.from({ length: 10 }, () =>
        ligneVide(["axe", "mode", "reference", "destination", "bl", "depart", "reception", "observation"])
      ),
    },
    T_QTE: {
      lignes: Array.from({ length: 10 }, () =>
        ligneVide(["bl", "plan", "destination", "produit", "qteAutorisee", "qteLivree", "observation"])
      ),
    },
    T_TRACE: {
      lignes: Array.from({ length: 10 }, () =>
        ligneVide(["bl", "destination", "produit", "qteBL", "qteFiche", "qteLogiciel", "lotPeremption", "preuve", "observation"])
      ),
    },
    T_PERTES: {
      lignes: CATEGORIES_PERTES.map(() =>
        ligneVide(["geree", "stockDebut", "stockFin", "rapportees", "peremption", "casse", "vol", "autre"])
      ),
    },
    T_ARCHIV: {
      lignes: DOCUMENTS_ARCHIV.map(() => ligneVide(["existence", "classement", "emplacement", "datation", "observation"])),
    },
    T_IMAT: {
      joursPeriode: "",
      lignes: Array.from({ length: 25 }, () =>
        ligneVide(["produit", "unite", "ficheDispo", "ficheAJour", "soldeFiche", "soldeLogiciel", "stockPhysique", "joursRupture"])
      ),
    },
    T_FIN: {
      nature: "Annuelles",
      devise: "",
      lignes: POSTES_FIN.map((p) => ({ cle: p.cle, n1: "", n: "", source: "" })),
    },
  };
}

/* ------------------------------------------------------------------ */
/* Lecture défensive des valeurs                                       */
/* ------------------------------------------------------------------ */

export const nombreOuNull = (v) => {
  if (v === "" || v == null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const positif = (v) => {
  const n = nombreOuNull(v);
  return n != null && n >= 0 ? n : null;
};

const estDate = (v) => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [annee, mois, jour] = v.split("-").map(Number);
  if (annee < 1900 || annee > 2200) return false;
  const d = new Date(Date.UTC(annee, mois - 1, jour));
  return d.getUTCFullYear() === annee && d.getUTCMonth() === mois - 1 && d.getUTCDate() === jour;
};

const joursEntre = (debut, fin) => {
  if (!estDate(debut) || !estDate(fin)) return null;
  const a = Date.parse(debut + "T00:00:00Z");
  const b = Date.parse(fin + "T00:00:00Z");
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.round((b - a) / 86400000);
};

const taux = (num, den) => (den != null && den > 0 && num != null ? num / den : null);

const partOui = (lignes, cle) => {
  let oui = 0;
  let non = 0;
  lignes.forEach((l) => {
    if (l[cle] === "Oui") oui += 1;
    else if (l[cle] === "Non") non += 1;
  });
  return oui + non > 0 ? oui / (oui + non) : null;
};

const moyenne = (valeurs) => {
  const v = valeurs.filter((x) => x != null);
  return v.length > 0 ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

const somme = (valeurs) => valeurs.reduce((a, b) => a + (b == null ? 0 : b), 0);

/* ------------------------------------------------------------------ */
/* T_ORGANES                                                           */
/* ------------------------------------------------------------------ */

export function calculerOrganes(tableau) {
  const lignesSource = (tableau && tableau.lignes) || [];
  const lignes = ORDRES_ORGANES.map((organe, i) => {
    const l = lignesSource[i] || {};
    const annees = positif(l.annees);
    const attendues = annees != null ? organe.attendues * annees : null;
    const tenues = positif(l.tenues);
    const tauxTenue = attendues != null && attendues > 0 && tenues != null ? tenues / attendues : null;
    const facteur =
      tauxTenue == null ? null : tauxTenue >= 1 ? 1 : tauxTenue >= 0.75 ? 0.5 : 0;

    const verifiees = positif(l.decisionsVerifiees);
    const faites = positif(l.decisionsMisEnOeuvre);
    let tauxDecisions = null;
    let facteurDecisions = null;
    if (verifiees != null) {
      if (verifiees === 0) {
        tauxDecisions = 0;
        facteurDecisions = 0;
      } else if (faites != null) {
        tauxDecisions = Math.min(1, faites / verifiees);
        facteurDecisions =
          tauxDecisions >= NORMES.soWhatHaut ? 1 : tauxDecisions >= NORMES.soWhatBas ? 0.5 : 0;
      }
    }

    return {
      code: organe.code,
      nom: organe,
      annees,
      attendues,
      tenues,
      tauxTenue,
      facteur,
      verifiees,
      faites,
      tauxDecisions,
      facteurDecisions,
      soWhat: l.soWhat || "",
    };
  });

  const facteurs = {
    REG_05: lignes[0].facteur,
    REG_06: lignes[1].facteur,
    REG_07: lignes[2].facteur,
    REG_13: lignes[0].facteurDecisions,
    REG_14: lignes[1].facteurDecisions,
    REG_15: lignes[2].facteurDecisions,
  };
  return { lignes, facteurs };
}

/* ------------------------------------------------------------------ */
/* T_DELAI                                                             */
/* ------------------------------------------------------------------ */

export function calculerDelai(tableau) {
  const lignesSource = (tableau && tableau.lignes) || [];
  const detail = lignesSource.map((l) => {
    const delai = joursEntre(l.depart, l.reception);
    const axe = AXES_DELAI.find((a) => a.code === l.axe) || null;
    const conforme = delai != null && axe ? delai <= axe.norme : null;
    return { ...l, delai, axe, conforme };
  });
  const lignes = detail.filter((l) => l.axe && l.delai != null);

  const axes = AXES_DELAI.map((a) => {
    const propres = lignes.filter((l) => l.axe.code === a.code);
    const n = propres.length;
    const conformes = propres.filter((l) => l.conforme).length;
    const delais = propres.map((l) => l.delai);
    return {
      ...a,
      n,
      conformes,
      taux: n > 0 ? conformes / n : null,
      moyenne: moyenne(delais),
      maximum: n > 0 ? Math.max(...delais) : null,
    };
  });

  const axeZS = axes.find((a) => a.code === "CDR → ZS");
  const axeESS = axes.find((a) => a.code === "CDR → ESS");
  return {
    lignes,
    lignesDetail: detail,
    axes,
    facteurs: {
      DIST_06: axeZS ? axeZS.taux : null,
      DIST_07: axeESS ? axeESS.taux : null,
    },
  };
}

/* ------------------------------------------------------------------ */
/* T_QTE                                                               */
/* ------------------------------------------------------------------ */

export function calculerQte(tableau) {
  const lignesSource = (tableau && tableau.lignes) || [];
  const detail = lignesSource.map((l) => {
    const autorisee = positif(l.qteAutorisee);
    const livree = positif(l.qteLivree);
    if (autorisee == null || livree == null || autorisee === 0) {
      return { ...l, autorisee, livree, ecart: null, ecartPct: null, conforme: null };
    }
    const ecart = livree - autorisee;
    const ecartPct = ecart / autorisee;
    return { ...l, autorisee, livree, ecart, ecartPct, conforme: Math.abs(ecartPct) <= NORMES.ecartQte };
  });
  const lignes = detail.filter((l) => l.conforme != null);

  const n = lignes.length;
  const conformes = lignes.filter((l) => l.conforme).length;
  const bls = new Set(lignes.map((l) => (l.bl || "").trim()).filter(Boolean));
  const tauxConformite = n > 0 ? conformes / n : null;

  return {
    lignes,
    lignesDetail: detail,
    n,
    conformes,
    bls: bls.size,
    taux: tauxConformite,
    totalAutorise: somme(lignes.map((l) => l.autorisee)),
    totalLivre: somme(lignes.map((l) => l.livree)),
    facteurs: { DIST_08: tauxConformite },
  };
}

/* ------------------------------------------------------------------ */
/* T_TRACE                                                             */
/* ------------------------------------------------------------------ */

export function calculerTrace(tableau) {
  const lignesSource = (tableau && tableau.lignes) || [];
  const detail = lignesSource.map((l) => {
    const bl = positif(l.qteBL);
    const fiche = positif(l.qteFiche);
    const logiciel = positif(l.qteLogiciel);
    if (fiche == null && logiciel == null) {
      return { ...l, identiques: null, reussis: 0, controles: 0, taux: null };
    }

    const identiques =
      fiche != null && logiciel != null
        ? bl != null
          ? bl === fiche && bl === logiciel
          : fiche === logiciel
        : null;

    const controles = [
      fiche != null ? fiche > 0 : null,
      logiciel != null ? logiciel > 0 : null,
      identiques,
      l.lotPeremption === "Oui" ? true : l.lotPeremption === "Non" ? false : null,
      l.preuve === "Oui" ? true : l.preuve === "Non" ? false : null,
    ].filter((c) => c != null);

    const reussis = controles.filter(Boolean).length;
    const tauxLigne = controles.length > 0 ? reussis / controles.length : null;
    return { ...l, identiques, reussis, controles: controles.length, taux: tauxLigne };
  });
  const lignes = detail.filter((l) => l.taux != null);

  const tauxGlobal = moyenne(lignes.map((l) => l.taux));
  const reussis = lignes.reduce((a, l) => a + l.reussis, 0);
  const controles = lignes.reduce((a, l) => a + l.controles, 0);

  return {
    lignes,
    lignesDetail: detail,
    n: lignes.length,
    reussis,
    controles,
    taux: tauxGlobal,
    facteurs: { DIST_09: tauxGlobal },
  };
}

/* ------------------------------------------------------------------ */
/* T_PERTES                                                            */
/* ------------------------------------------------------------------ */

export function calculerPertes(tableau) {
  const lignesSource = (tableau && tableau.lignes) || [];
  const lignes = CATEGORIES_PERTES.map((categorie, i) => {
    const l = lignesSource[i] || {};
    const debut = positif(l.stockDebut);
    const fin = positif(l.stockFin);
    const stockMoyen = debut != null && fin != null ? (debut + fin) / 2 : null;
    const causes = ["peremption", "casse", "vol", "autre"].map((c) => positif(l[c]));
    const observees = causes.some((c) => c != null) ? somme(causes) : null;
    const rapportees = positif(l.rapportees);
    const tauxPerte = stockMoyen != null && stockMoyen > 0 && observees != null ? observees / stockMoyen : null;
    return { categorie, ...l, stockMoyen, observees, rapportees, tauxPerte };
  });

  const totalMoyen = somme(lignes.map((l) => l.stockMoyen));
  const totalObservees = somme(lignes.map((l) => l.observees));
  const totalRapportees = somme(lignes.map((l) => l.rapportees));
  const tauxGlobal = totalMoyen > 0 ? totalObservees / totalMoyen : null;

  let fiabilite = null;
  if (lignes.some((l) => l.observees != null || l.rapportees != null)) {
    if (totalObservees === 0 && totalRapportees === 0) fiabilite = 1;
    else fiabilite = Math.max(0, 1 - Math.abs(totalRapportees - totalObservees) / Math.max(totalRapportees, totalObservees));
  }

  const part = (cle) => {
    const v = somme(lignes.map((l) => positif(l[cle])));
    return totalObservees > 0 ? v / totalObservees : null;
  };

  return {
    lignes,
    totalMoyen,
    totalObservees,
    totalRapportees,
    taux: tauxGlobal,
    fiabilite,
    parts: { peremption: part("peremption"), casse: part("casse"), vol: part("vol"), autre: part("autre") },
    facteurs: {
      INU_04: tauxGlobal == null ? null : tauxGlobal <= NORMES.tauxPerteMax ? 1 : 0,
      INU_05: fiabilite,
    },
  };
}

/* ------------------------------------------------------------------ */
/* T_ARCHIV                                                            */
/* ------------------------------------------------------------------ */

export function calculerArchiv(tableau) {
  const lignesSource = (tableau && tableau.lignes) || [];
  const criteres = ["existence", "classement", "emplacement", "datation"];
  const lignes = DOCUMENTS_ARCHIV.map((document, i) => {
    const l = lignesSource[i] || {};
    let oui = 0;
    let non = 0;
    criteres.forEach((c) => {
      if (l[c] === "Oui") oui += 1;
      else if (l[c] === "Non") non += 1;
    });
    return { document, ...l, oui, non, score: oui + non > 0 ? oui / (oui + non) : null };
  });

  const oui = lignes.reduce((a, l) => a + l.oui, 0);
  const non = lignes.reduce((a, l) => a + l.non, 0);
  const taux = oui + non > 0 ? oui / (oui + non) : null;

  return { lignes, oui, non, taux, facteurs: { SIGL_09: taux } };
}

/* ------------------------------------------------------------------ */
/* T_IMAT                                                              */
/* ------------------------------------------------------------------ */

export function calculerImat(tableau) {
  const source = tableau || {};
  const lignesSource = source.lignes || [];
  const joursPeriode = positif(source.joursPeriode);

  const lignes = lignesSource.map((l) => {
    const fiche = positif(l.soldeFiche);
    const logiciel = positif(l.soldeLogiciel);
    const physique = positif(l.stockPhysique);
    const joursRupture = positif(l.joursRupture);

    let ecart = null;
    let ecartPct = null;
    if (fiche != null && physique != null) {
      ecart = physique - fiche;
      ecartPct = fiche === 0 ? (physique === 0 ? 0 : 1) : ecart / fiche;
    }

    return {
      ...l,
      fiche,
      logiciel,
      physique,
      joursRupture,
      ecart,
      ecartPct,
      exact: ecartPct == null ? null : Math.abs(ecartPct) <= NORMES.ecartImat ? 1 : 0,
      inferieur: ecartPct == null ? null : ecartPct > NORMES.ecartImat ? 1 : 0,
      superieur: ecartPct == null ? null : ecartPct < -NORMES.ecartImat ? 1 : 0,
      disponible: physique == null ? null : physique > 0 ? 1 : 0,
      concordance: fiche != null && logiciel != null ? (fiche === logiciel ? 1 : 0) : null,
    };
  });

  const exacts = moyenne(lignes.map((l) => l.exact));
  const inferieurs = moyenne(lignes.map((l) => l.inferieur));
  const superieurs = moyenne(lignes.map((l) => l.superieur));
  const dispo = moyenne(lignes.map((l) => l.disponible));
  const concordance = moyenne(lignes.map((l) => l.concordance));

  const totalEcart = somme(lignes.map((l) => (l.ecart == null ? null : Math.abs(l.ecart))));
  const totalPhysique = somme(lignes.map((l) => l.physique));
  const variation = totalPhysique > 0 ? totalEcart / totalPhysique : null;

  const jours = lignes.map((l) => l.joursRupture).filter((j) => j != null);
  const rupture = joursPeriode != null && joursPeriode > 0 && jours.length > 0 ? somme(jours) / (jours.length * joursPeriode) : null;

  const indicateurs = [
    { code: "IMAT_01", valeur: exacts, norme: "≥ 90 %", mode: "pct", facteur: exacts == null ? null : exacts >= NORMES.imatExactHaut ? 1 : exacts >= NORMES.imatExactBas ? 0.5 : 0 },
    { code: "IMAT_02", valeur: inferieurs, norme: "≤ 3 %", mode: "pct", facteur: inferieurs == null ? null : inferieurs <= NORMES.imatEcartMax ? 1 : 0 },
    { code: "IMAT_03", valeur: superieurs, norme: "≤ 3 %", mode: "pct", facteur: superieurs == null ? null : superieurs <= NORMES.imatEcartMax ? 1 : 0 },
    {
      code: "IMAT_04",
      valeur: variation,
      norme: "0 % (0,5 % toléré)",
      mode: "pct",
      facteur: variation == null ? null : variation <= NORMES.imatVariationNulle ? 1 : variation < NORMES.imatVariationZero ? 0.5 : 0,
    },
    { code: "IMAT_05", valeur: dispo, norme: "≥ 90 %", mode: "pct", facteur: dispo == null ? null : dispo >= NORMES.imatDispoMin ? 1 : 0 },
    { code: "IMAT_06", valeur: rupture, norme: "≤ 3 %", mode: "pct", facteur: rupture == null ? null : rupture <= NORMES.imatRuptureMax ? 1 : 0 },
    { code: "SIGL_01", valeur: partOui(lignesSource, "ficheDispo"), norme: "100 %", mode: "pct", facteur: partOui(lignesSource, "ficheDispo") },
    { code: "SIGL_02", valeur: partOui(lignesSource, "ficheAJour"), norme: "100 %", mode: "pct", facteur: partOui(lignesSource, "ficheAJour") },
    { code: "SIGL_04", valeur: concordance, norme: "≥ 90 %", mode: "pct", facteur: concordance },
  ];

  const facteurs = Object.fromEntries(indicateurs.map((i) => [i.code, i.facteur]));
  return {
    lignes,
    joursPeriode,
    indicateurs,
    compares: lignes.filter((l) => l.ecart != null).length,
    facteurs,
  };
}

/* ------------------------------------------------------------------ */
/* T_FIN                                                               */
/* ------------------------------------------------------------------ */

function calculerColonneFin(lignes, colonne) {
  const v = {};
  lignes.forEach((l) => {
    v[l.cle] = nombreOuNull(l[colonne]);
  });

  const ressources = v.capitauxPropres != null && v.dettesLT != null ? v.capitauxPropres + v.dettesLT : null;
  const actifCirculant = v.stocksFin != null && v.creances != null ? v.stocksFin + v.creances : null;
  const frnHaut = ressources != null && v.actifImmobilise != null ? ressources - v.actifImmobilise : null;
  const frnBas =
    actifCirculant != null && v.tresoActif != null && v.dettesCT != null && v.tresoPassif != null
      ? actifCirculant + v.tresoActif - (v.dettesCT + v.tresoPassif)
      : null;
  const bfr = actifCirculant != null && v.dettesCT != null ? actifCirculant - v.dettesCT : null;
  const tn = frnHaut != null && bfr != null ? frnHaut - bfr : null;
  const stockMoyen = v.stocksFin != null && v.stocksDebut != null ? (v.stocksFin + v.stocksDebut) / 2 : null;
  const rotation = v.coutAchats != null && stockMoyen != null && stockMoyen > 0 ? v.coutAchats / stockMoyen : null;
  const financement = frnHaut != null && actifCirculant != null && v.tresoActif != null && actifCirculant + v.tresoActif !== 0 ? frnHaut / (actifCirculant + v.tresoActif) : null;
  const capitauxPassif = v.capitauxPropres != null && v.totalPassif != null && v.totalPassif > 0 ? v.capitauxPropres / v.totalPassif : null;
  const liquidite =
    actifCirculant != null && v.tresoActif != null && v.dettesCT != null && v.tresoPassif != null && v.dettesCT + v.tresoPassif !== 0
      ? (actifCirculant + v.tresoActif) / (v.dettesCT + v.tresoPassif)
      : null;
  const partMEG = v.caMEG != null && v.caTotal != null && v.caTotal > 0 ? v.caMEG / v.caTotal : null;
  const partServices = v.caServices != null && v.caTotal != null && v.caTotal > 0 ? v.caServices / v.caTotal : null;

  return {
    postes: v,
    ressources,
    actifCirculant,
    frnHaut,
    frnBas,
    ecartFrn: frnHaut != null && frnBas != null ? frnHaut - frnBas : null,
    bfr,
    tn,
    controleTreso: v.tresoActif != null && v.tresoPassif != null ? v.tresoActif - v.tresoPassif : null,
    stockMoyen,
    rotation,
    financement,
    capitauxPassif,
    liquidite,
    partMEG,
    partServices,
  };
}

export function calculerFin(tableau) {
  const source = tableau || {};
  const lignes = source.lignes || [];
  const semestriel = source.nature === "Semestrielles";
  const n1 = calculerColonneFin(lignes, "n1");
  const n = calculerColonneFin(lignes, "n");

  const rotationN = n.rotation != null ? n.rotation * (semestriel ? 2 : 1) : null;
  const rotationN1 = n1.rotation != null ? n1.rotation * (semestriel ? 2 : 1) : null;
  const varCA = n1.postes.caTotal != null && n1.postes.caTotal !== 0 && n.postes.caTotal != null ? (n.postes.caTotal - n1.postes.caTotal) / Math.abs(n1.postes.caTotal) : null;
  const varFRN = n1.frnHaut != null && n1.frnHaut !== 0 && n.frnHaut != null ? (n.frnHaut - n1.frnHaut) / Math.abs(n1.frnHaut) : null;

  const facteurFrn =
    n.frnHaut == null
      ? null
      : n.frnHaut <= 0
        ? 0
        : n1.frnHaut == null || n1.frnHaut <= 0
          ? 1
          : varFRN > NORMES.variationConstante
            ? 1
            : varFRN >= -NORMES.variationConstante
              ? 0.6
              : 0;

  const facteurBfr =
    n.bfr == null
      ? null
      : n.postes.caTotal != null && n.postes.caTotal > 0 && Math.abs(n.bfr) / n.postes.caTotal <= NORMES.bfrProcheZero
        ? 1
        : n.bfr > 0
          ? 1 / 3
          : 2 / 3;

  const facteurCA =
    n.postes.caTotal == null
      ? null
      : n1.postes.caTotal == null || n1.postes.caTotal <= 0
        ? n.postes.caTotal > 0
          ? 1
          : 0
        : varCA > NORMES.variationConstante
          ? 1
          : varCA >= -NORMES.variationConstante
            ? 0.6
            : 0;

  const indicateurs = [
    { code: "FIN_03", valeur: n.frnHaut, n1: n1.frnHaut, norme: "> 0 et croissant (± 5 %)", mode: "nombre", facteur: facteurFrn },
    { code: "FIN_04", valeur: n.bfr, n1: n1.bfr, norme: "|BFR| ≤ 5 % du CA", mode: "nombre", facteur: facteurBfr },
    { code: "FIN_05", valeur: n.tn, n1: n1.tn, norme: "> 0", mode: "nombre", facteur: n.tn == null ? null : n.tn > 0 ? 1 : 0 },
    { code: "FIN_06", valeur: varCA, n1: null, norme: "croissant (± 5 %)", mode: "pctSigne", facteur: facteurCA },
    { code: "FIN_07", valeur: n.partMEG, n1: n1.partMEG, norme: "> 50 %", mode: "pct", facteur: n.partMEG == null ? null : n.partMEG > 0.5 ? 1 : 0 },
    { code: "FIN_08", valeur: n.partServices, n1: n1.partServices, norme: "< 50 %", mode: "pct", facteur: n.partServices == null ? null : n.partServices < 0.5 ? 1 : 0 },
    { code: "FIN_09", valeur: rotationN, n1: rotationN1, norme: "≥ 2", mode: "nombre", facteur: rotationN == null ? null : rotationN >= 2 ? 1 : rotationN >= 1 ? 0.5 : 0 },
    { code: "FIN_10", valeur: n.financement, n1: n1.financement, norme: "> 0", mode: "nombre", facteur: n.financement == null ? null : n.financement > 0 ? 1 : 0 },
    { code: "FIN_11", valeur: n.capitauxPassif, n1: n1.capitauxPassif, norme: "≥ 50 %", mode: "pct", facteur: n.capitauxPassif == null ? null : n.capitauxPassif >= 0.5 ? 1 : 0 },
    { code: "FIN_12", valeur: n.liquidite, n1: n1.liquidite, norme: "> 1", mode: "nombre", facteur: n.liquidite == null ? null : n.liquidite > 1 ? 1 : 0 },
  ];

  return {
    n1,
    n,
    varCA,
    varFRN,
    semestriel,
    indicateurs,
    facteurs: Object.fromEntries(indicateurs.map((i) => [i.code, i.facteur])),
  };
}

/* ------------------------------------------------------------------ */
/* Agrégation                                                          */
/* ------------------------------------------------------------------ */

export function calculerTableaux(tableaux) {
  const t = tableaux || {};
  const organes = calculerOrganes(t.T_ORGANES);
  const delai = calculerDelai(t.T_DELAI);
  const qte = calculerQte(t.T_QTE);
  const trace = calculerTrace(t.T_TRACE);
  const pertes = calculerPertes(t.T_PERTES);
  const archiv = calculerArchiv(t.T_ARCHIV);
  const imat = calculerImat(t.T_IMAT);
  const fin = calculerFin(t.T_FIN);

  return {
    organes,
    delai,
    qte,
    trace,
    pertes,
    archiv,
    imat,
    fin,
    facteurs: {
      ...organes.facteurs,
      ...delai.facteurs,
      ...qte.facteurs,
      ...trace.facteurs,
      ...pertes.facteurs,
      ...archiv.facteurs,
      ...imat.facteurs,
      ...fin.facteurs,
    },
  };
}

/** Facteurs calculés uniquement, sans les détails (pour le moteur de score). */
export function facteursTableaux(tableaux) {
  return calculerTableaux(tableaux).facteurs;
}

/* ------------------------------------------------------------------ */
/* Normalisation des données importées ou stockées                     */
/* ------------------------------------------------------------------ */

const texte = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");

const nombreBorne = (v, min, max) => {
  const n = nombreOuNull(v);
  if (n == null || n < min || (max != null && n > max)) return "";
  return n;
};

const enumere = (v, valeurs) => (valeurs.includes(v) ? v : "");

const dateOuVide = (v) => (estDate(v) ? v : "");

const liste = (v, max) => (Array.isArray(v) ? v.slice(0, max).filter((x) => x && typeof x === "object" && !Array.isArray(x)) : []);

const ligneEstVide = (l) => Object.values(l).every((v) => v === "" || v == null);

function normaliserOrganes(brut) {
  const source = liste(brut && brut.lignes, 3);
  return {
    lignes: ORDRES_ORGANES.map((o, i) => {
      const l = source[i] || {};
      return {
        organe: o.code,
        annees: nombreBorne(l.annees, 0, 20),
        tenues: nombreBorne(l.tenues, 0, 10000),
        decisionsVerifiees: nombreBorne(l.decisionsVerifiees, 0, 10),
        decisionsMisEnOeuvre: nombreBorne(l.decisionsMisEnOeuvre, 0, 10),
        soWhat: texte(l.soWhat, 2000),
      };
    }),
  };
}

function normaliserDelai(brut) {
  const source = liste(brut && brut.lignes, 100);
  return {
    lignes: source
      .map((l) => ({
        axe: enumere(l.axe, AXES_DELAI.map((a) => a.code)),
        mode: enumere(l.mode, ["Push", "Pull"]),
        reference: texte(l.reference, 80),
        destination: texte(l.destination, 100),
        bl: texte(l.bl, 60),
        depart: dateOuVide(l.depart),
        reception: dateOuVide(l.reception),
        observation: texte(l.observation, 1000),
      }))
      .filter((l) => !ligneEstVide(l)),
  };
}

function normaliserQte(brut) {
  const source = liste(brut && brut.lignes, 100);
  return {
    lignes: source
      .map((l) => ({
        bl: texte(l.bl, 60),
        plan: texte(l.plan, 80),
        destination: texte(l.destination, 100),
        produit: texte(l.produit, 160),
        qteAutorisee: nombreBorne(l.qteAutorisee, 0, 1e12),
        qteLivree: nombreBorne(l.qteLivree, 0, 1e12),
        observation: texte(l.observation, 1000),
      }))
      .filter((l) => !ligneEstVide(l)),
  };
}

function normaliserTrace(brut) {
  const source = liste(brut && brut.lignes, 60);
  return {
    lignes: source
      .map((l) => ({
        bl: texte(l.bl, 60),
        destination: texte(l.destination, 100),
        produit: texte(l.produit, 160),
        qteBL: nombreBorne(l.qteBL, 0, 1e12),
        qteFiche: nombreBorne(l.qteFiche, 0, 1e12),
        qteLogiciel: nombreBorne(l.qteLogiciel, 0, 1e12),
        lotPeremption: enumere(l.lotPeremption, ["Oui", "Non"]),
        preuve: enumere(l.preuve, ["Oui", "Non"]),
        observation: texte(l.observation, 1000),
      }))
      .filter((l) => !ligneEstVide(l)),
  };
}

function normaliserPertes(brut) {
  const source = liste(brut && brut.lignes, CATEGORIES_PERTES.length);
  return {
    lignes: CATEGORIES_PERTES.map((c, i) => {
      const l = source[i] || {};
      return {
        geree: enumere(l.geree, ["Oui", "Non"]),
        stockDebut: nombreBorne(l.stockDebut, 0, 1e15),
        stockFin: nombreBorne(l.stockFin, 0, 1e15),
        rapportees: nombreBorne(l.rapportees, 0, 1e15),
        peremption: nombreBorne(l.peremption, 0, 1e15),
        casse: nombreBorne(l.casse, 0, 1e15),
        vol: nombreBorne(l.vol, 0, 1e15),
        autre: nombreBorne(l.autre, 0, 1e15),
      };
    }),
  };
}

function normaliserArchiv(brut) {
  const source = liste(brut && brut.lignes, DOCUMENTS_ARCHIV.length);
  const valeurs = ["Oui", "Non", "NA"];
  return {
    lignes: DOCUMENTS_ARCHIV.map((d, i) => {
      const l = source[i] || {};
      return {
        existence: enumere(l.existence, valeurs),
        classement: enumere(l.classement, valeurs),
        emplacement: enumere(l.emplacement, valeurs),
        datation: enumere(l.datation, valeurs),
        observation: texte(l.observation, 1000),
      };
    }),
  };
}

function normaliserImat(brut) {
  const source = liste(brut && brut.lignes, 25);
  return {
    joursPeriode: nombreBorne(brut && brut.joursPeriode, 0, 366),
    lignes: Array.from({ length: 25 }, (_, i) => {
      const l = source[i] || {};
      return {
        produit: texte(l.produit, 160),
        unite: texte(l.unite, 40),
        ficheDispo: enumere(l.ficheDispo, ["Oui", "Non"]),
        ficheAJour: enumere(l.ficheAJour, ["Oui", "Non"]),
        soldeFiche: nombreBorne(l.soldeFiche, 0, 1e15),
        soldeLogiciel: nombreBorne(l.soldeLogiciel, 0, 1e15),
        stockPhysique: nombreBorne(l.stockPhysique, 0, 1e15),
        joursRupture: nombreBorne(l.joursRupture, 0, 366),
      };
    }),
  };
}

function normaliserFin(brut) {
  const source = liste(brut && brut.lignes, POSTES_FIN.length * 2);
  // Le poste est identifié par sa clé quand elle est fournie : une sauvegarde
  // réordonnée ou partielle reste ainsi correctement relue. Sinon, on retombe
  // sur l'ordre officiel du bilan.
  const parCle = new Map();
  source.forEach((l) => {
    if (l && typeof l.cle === "string" && !parCle.has(l.cle)) parCle.set(l.cle, l);
  });
  return {
    nature: enumere(brut && brut.nature, ["Annuelles", "Semestrielles"]) || "Annuelles",
    devise: texte(brut && brut.devise, 20),
    lignes: POSTES_FIN.map((p, i) => {
      const l = parCle.get(p.cle) || source[i] || {};
      return {
        cle: p.cle,
        n1: nombreBorne(l.n1, -1e15, 1e15),
        n: nombreBorne(l.n, -1e15, 1e15),
        source: texte(l.source, 500),
      };
    }),
  };
}

/** Normalise tous les tableaux T_ d'une sauvegarde, sans jamais faire confiance au fichier. */
export function normaliserTableaux(brut) {
  const b = brut && typeof brut === "object" && !Array.isArray(brut) ? brut : {};
  return {
    T_ORGANES: normaliserOrganes(b.T_ORGANES),
    T_DELAI: normaliserDelai(b.T_DELAI),
    T_QTE: normaliserQte(b.T_QTE),
    T_TRACE: normaliserTrace(b.T_TRACE),
    T_PERTES: normaliserPertes(b.T_PERTES),
    T_ARCHIV: normaliserArchiv(b.T_ARCHIV),
    T_IMAT: normaliserImat(b.T_IMAT),
    T_FIN: normaliserFin(b.T_FIN),
  };
}
