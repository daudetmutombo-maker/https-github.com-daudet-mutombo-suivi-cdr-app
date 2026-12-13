// Moteur de calcul de la grille CDR v2.4 – fonctions pures, testables sans navigateur.
// Référence : onglets P_Parametres (barème, poids, catégories) et R_Tableau_de_bord.

export const CATEGORIES = [
  { min: 90, fr: "Excellent", en: "Excellent", sw: "Bora sana", cls: "badge-ok" },
  { min: 80, fr: "Bon", en: "Good", sw: "Nzuri", cls: "badge-ok" },
  { min: 60, fr: "Assez bon", en: "Fair", sw: "Inatosha", cls: "badge-partiel" },
  { min: 0, fr: "Médiocre", en: "Poor", sw: "Mbaya", cls: "badge-non" },
];

export const categorieDe = (pct) =>
  CATEGORIES.find((c) => pct >= c.min) || CATEGORIES[CATEGORIES.length - 1];

// Barème officiel : Oui = 100 %, Partiel = 50 %, Non = 0 %.
export const FACTEURS = { Oui: 1, Partiel: 0.5, Non: 0 };

const VIDE = { rempli: false, f: null, ptsApp: 0, pts: 0 };

/**
 * Évalue un critère.
 * @returns {{rempli: boolean, f: number|null, ptsApp: number, pts: number}}
 *  - NA : critère retiré du calcul (ptsApp = 0), mais compté comme renseigné.
 *  - Q  : facteur 1 / 0,5 / 0 selon Oui / Partiel / Non.
 *  - N  : ratio numérateur / dénominateur, plafonné à 1, ou 1/0 si un seuil est défini.
 *  - A  : facteur saisi manuellement entre 0 et 1.
 */
export function evalueCritere(critere, reponse) {
  if (!reponse) return { ...VIDE };
  if (reponse.reponse === "NA") return { rempli: true, f: 0, ptsApp: 0, pts: 0 };

  if (critere.type === "Q") {
    if (!reponse.reponse) return { ...VIDE };
    const f = FACTEURS[reponse.reponse];
    if (f === undefined) return { ...VIDE };
    return { rempli: true, f, ptsApp: critere.pts, pts: f * critere.pts };
  }

  if (critere.type === "N") {
    if (reponse.num == null || reponse.num === "" || reponse.den == null || reponse.den === "") {
      return { ...VIDE };
    }
    const num = Number(reponse.num);
    const den = Number(reponse.den);
    if (!Number.isFinite(num) || !Number.isFinite(den) || num < 0 || !(den > 0)) {
      return { ...VIDE };
    }
    const ratio = num / den;
    const f = critere.seuil ? (ratio >= critere.seuil ? 1 : 0) : Math.min(ratio, 1);
    return { rempli: true, f, ptsApp: critere.pts, pts: f * critere.pts };
  }

  if (typeof reponse.facteur === "number" && reponse.facteur >= 0 && reponse.facteur <= 1) {
    return { rempli: true, f: reponse.facteur, ptsApp: critere.pts, pts: reponse.facteur * critere.pts };
  }

  return { ...VIDE };
}

/**
 * Agrège les réponses en scores par composante et score global pondéré.
 * Score global = Σ(poids × score composante) / Σ(poids des composantes évaluées).
 * Une composante sans aucun critère applicable (pct null) sort du calcul.
 */
export function calculerScores(criteres, reponses, composantes) {
  const parComp = {};
  composantes.forEach((c) => {
    parComp[c.id] = {
      id: c.id,
      nom: c.nom,
      couleur: c.couleur,
      poids: c.poids,
      ptsApp: 0,
      pts: 0,
      remplis: 0,
      total: 0,
      faibles: [],
    };
  });

  const faibles = [];
  criteres.forEach((c) => {
    const st = parComp[c.comp];
    if (!st) return;
    st.total += 1;
    const e = evalueCritere(c, reponses[c.code]);
    if (e.rempli) st.remplis += 1;
    st.ptsApp += e.ptsApp;
    st.pts += e.pts;
    if (e.rempli && e.ptsApp > 0 && e.f < 0.5) {
      st.faibles.push(c.code);
      faibles.push({ code: c.code, comp: c.comp, libelle: c.libelle, f: e.f, pts: e.pts, ptsApp: e.ptsApp });
    }
  });

  const list = Object.values(parComp);
  list.forEach((s) => {
    s.pct = s.ptsApp > 0 ? Math.round((s.pts / s.ptsApp) * 100) : null;
  });

  const actifs = list.filter((s) => s.pct != null);
  const poidsActif = actifs.reduce((a, s) => a + (s.poids || 0), 0);
  const globalPct =
    poidsActif > 0
      ? Math.round(actifs.reduce((a, s) => a + (s.poids || 0) * s.pct, 0) / poidsActif)
      : null;

  const remplis = list.reduce((a, s) => a + s.remplis, 0);
  const completude = criteres.length > 0 ? Math.round((remplis / criteres.length) * 100) : 0;

  return { parComp: list, globalPct, completude, faibles, remplis, total: criteres.length };
}
