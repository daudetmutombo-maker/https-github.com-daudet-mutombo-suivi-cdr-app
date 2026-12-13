// Sauvegarde locale et import de fichiers : normalisation défensive des données.
// Objectif : une sauvegarde corrompue, incomplète ou malveillante ne doit jamais
// casser l'application ni injecter de valeurs inattendues dans les calculs.

import { normaliserTableaux } from "./tableaux.js";

export const IDENT_DEFAUT = {
  cdr: "",
  province: "",
  dps: "",
  annee: 2026,
  periode: "A",
  typeEval: "Ref",
  evaluateur: "",
  population: "",
  capActuelle: "",
  tauxOccup: "",
  pnud: "non",
  precedent: "",
};

export const identDefaut = () => ({ ...IDENT_DEFAUT });

const REPONSES_VALIDES = new Set(["Oui", "Partiel", "Non", "NA"]);
const PERIODES = new Set(["A", "S1", "S2"]);
const TYPES_EVAL = new Set(["Ref", "Suivi"]);
const OUI_NON = new Set(["oui", "non"]);
const TEXTE_MAX = 5000;
const PLAN_MAX = 500;

const estObjet = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

const texte = (v) => (typeof v === "string" ? v.slice(0, TEXTE_MAX) : "");

const texteCourt = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");

function nombre(v, min, max) {
  if (v === "" || v == null) return "";
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || (max != null && n > max)) return "";
  return n;
}

/**
 * Normalise l'identification champ par champ.
 * Un fichier importé ne doit jamais pouvoir injecter un objet, un tableau ou une
 * valeur hors bornes dans un champ affiché : cela casserait l'interface.
 */
function normaliserIdent(brut) {
  const b = estObjet(brut) ? brut : {};
  const annee = Number(b.annee);
  return {
    cdr: texteCourt(b.cdr, 40),
    province: texteCourt(b.province, 60),
    dps: texteCourt(b.dps, 80),
    annee: Number.isInteger(annee) && annee >= 2000 && annee <= 2100 ? annee : IDENT_DEFAUT.annee,
    periode: PERIODES.has(b.periode) ? b.periode : IDENT_DEFAUT.periode,
    typeEval: TYPES_EVAL.has(b.typeEval) ? b.typeEval : IDENT_DEFAUT.typeEval,
    evaluateur: texteCourt(b.evaluateur, 80),
    population: nombre(b.population, 0, 1_000_000_000),
    capActuelle: nombre(b.capActuelle, 0, 1_000_000_000),
    tauxOccup: nombre(b.tauxOccup, 0, 100),
    pnud: OUI_NON.has(b.pnud) ? b.pnud : IDENT_DEFAUT.pnud,
    precedent: nombre(b.precedent, 0, 100),
  };
}

function normaliserReponses(brut, codesValides) {
  if (!estObjet(brut)) return {};
  const autorises = new Set(codesValides);
  const sortie = {};
  Object.entries(brut).forEach(([code, valeur]) => {
    if (!autorises.has(code) || !estObjet(valeur)) return;
    sortie[code] = {
      reponse: REPONSES_VALIDES.has(valeur.reponse) ? valeur.reponse : "",
      num: nombre(valeur.num, 0, null),
      den: nombre(valeur.den, 0, null),
      facteur: nombre(valeur.facteur, 0, 1),
      obs: texte(valeur.obs),
    };
  });
  return sortie;
}

function normaliserPlan(brut) {
  if (!Array.isArray(brut)) return [];
  return brut
    .filter(estObjet)
    .slice(0, PLAN_MAX)
    .map((ligne, i) => ({
      // Identifiants recalculés : un fichier importé ne peut pas provoquer de clés React en double.
      id: Date.now() + i,
      comp: texte(ligne.comp),
      code: texte(ligne.code),
      probleme: texte(ligne.probleme),
      action: texte(ligne.action),
      responsable: texte(ligne.responsable),
      echeance: texte(ligne.echeance),
      indicateur: texte(ligne.indicateur),
      priorite: texte(ligne.priorite),
      statut: texte(ligne.statut),
    }));
}

/**
 * Valide et normalise une sauvegarde (JSON importé ou localStorage).
 * @param {unknown} brut contenu analysé
 * @param {string[]} codesValides codes de critères acceptés
 * @returns {{ident: object, reponses: object, plan: object[], tableaux: object}|null}
 */
export function normaliserSauvegarde(brut, codesValides) {
  if (!estObjet(brut)) return null;
  return {
    ident: normaliserIdent(brut.ident),
    reponses: normaliserReponses(brut.reponses, codesValides || []),
    plan: normaliserPlan(brut.plan),
    tableaux: normaliserTableaux(brut.tableaux),
  };
}

/**
 * Neutralise les débuts de formule tableur (=, +, -, @, tabulation, retour chariot)
 * pour éviter l'injection de formules à l'ouverture du CSV dans Excel ou LibreOffice.
 */
export function neutraliserFormule(valeur) {
  const s = valeur == null ? "" : String(valeur);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}
