// Compte local, limitation des tentatives, journal d'audit et coffre chiffré.
//
// Modèle de sécurité (compte v2) :
//  - une clé de données aléatoire (DEK, 32 octets) chiffre réellement les évaluations ;
//  - la DEK est enveloppée trois fois : par une clé dérivée du mot de passe (KEK_pwd),
//    par une clé dérivée de la clé de récupération personnelle (KEK_rec) et par une clé
//    dérivée de la clé de récupération d'organisation remise à l'ANAMED (KEK_org) ;
//  - ni le mot de passe ni les clés de récupération ne sont stockés : seules leurs
//    empreintes PBKDF2 salées le sont, et la DEK n'existe en clair qu'en mémoire ;
//  - changer le mot de passe ou renouveler la clé de récupération ré-enveloppe la
//    même DEK : les évaluations restent lisibles, sans être réécrites.
//
// Les comptes v1 (clé dérivée directement du mot de passe) sont migrés à la
// première ouverture réussie : la clé existante devient la DEK, une clé de
// récupération est générée et affichée une seule fois.

import {
  ITERATIONS,
  LONGUEUR_SEL,
  aleatoire,
  chiffrer,
  chiffrerOctets,
  dechiffrer,
  dechiffrerOctets,
  deriver,
  depuisBase64,
  enBase64,
  egalConstant,
  importerCle,
} from "./crypto.js";
import { normaliserSauvegarde } from "./sauvegarde.js";

export const CLE_COMPTE = "cdr-eval-v2.4:compte";
export const CLE_DONNEES = "cdr-eval-v2.4:donnees";
export const CLE_ANCIENNE = "cdr-eval-v2.4";
export const CLE_JOURNAL = "cdr-eval-v2.4:journal";
export const CLE_TENTATIVES = "cdr-eval-v2.4:tentatives";

/** Contexte authentifié additionnel : lie le chiffré à cette application. */
export const AAD = "cdr-eval-v2.4";

/** Contextes distincts pour les trois enveloppes de la clé de données. */
const AAD_DEK_MDP = AAD + ":dek:motdepasse";
const AAD_DEK_RECUP = AAD + ":dek:recuperation";
const AAD_DEK_ORG = AAD + ":dek:organisation";

export const MAX_ESSAIS = 5;
export const VERROU_MS = 5 * 60 * 1000;
export const DUREE_INACTIVITE_MS = 15 * 60 * 1000;
export const LONGUEUR_MIN = 10;
export const JOURNAL_MAX = 200;

/** Longueur d'une clé de récupération, en caractères (hors tirets d'affichage). */
export const LONGUEUR_CLE_RECUP = 24;
/** Alphabet base32 de Crockford : ni I, ni L, ni O, ni U (caractères ambigus). */
export const ALPHABET_CLE_RECUP = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

const MOTS_BANALS = [
  "motdepasse",
  "password",
  "anamed",
  "cdr2026",
  "123456",
  "azerty",
  "qwerty",
  "admin",
  "evaluation",
  "recuperation",
];

function stockageParDefaut() {
  try {
    if (typeof globalThis.localStorage === "undefined") throw new Error("absent");
    return globalThis.localStorage;
  } catch {
    throw new Error("STOCKAGE_INDISPONIBLE");
  }
}

function lireJson(cle, stockage) {
  try {
    const brut = stockage.getItem(cle);
    return brut ? JSON.parse(brut) : null;
  } catch {
    return null;
  }
}

function ecrireJson(cle, valeur, stockage) {
  stockage.setItem(cle, JSON.stringify(valeur));
}

/* ------------------------------------------------------------------ */
/* Politique de mot de passe                                           */
/* ------------------------------------------------------------------ */

/**
 * Évalue la robustesse d'un mot de passe.
 * @returns {{score: number, longueur: number, classes: number, banal: boolean, valide: boolean}}
 */
export function evaluerMotDePasse(motDePasse) {
  const mdp = typeof motDePasse === "string" ? motDePasse : "";
  const longueur = [...mdp].length;
  const classes = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((r) => r.test(mdp)).length;
  const minuscule = mdp.toLowerCase();
  const banal = MOTS_BANALS.some((m) => minuscule.includes(m));

  let score = 0;
  if (longueur >= LONGUEUR_MIN) score += 1;
  if (longueur >= 14) score += 1;
  if (classes >= 3) score += 1;
  if (classes === 4) score += 1;
  if (banal) score = Math.min(score, 1);

  return { score, longueur, classes, banal, valide: longueur >= LONGUEUR_MIN && classes >= 2 && !banal };
}

/* ------------------------------------------------------------------ */
/* Clé de récupération                                                 */
/* ------------------------------------------------------------------ */

/**
 * Tire une clé de récupération aléatoire (24 caractères base32 Crockford).
 * L'alphabet compte 32 symboles et 256 est un multiple de 32 : le modulo
 * n'introduit aucun biais statistique.
 */
export function genererCleRecuperation() {
  const octets = aleatoire(LONGUEUR_CLE_RECUP);
  let brute = "";
  for (let i = 0; i < LONGUEUR_CLE_RECUP; i += 1) {
    brute += ALPHABET_CLE_RECUP[octets[i] % ALPHABET_CLE_RECUP.length];
  }
  return brute;
}

/** Met la clé en forme lisible : XXXX-XXXX-XXXX-XXXX (groupes de 6). */
export function formaterCleRecuperation(cle) {
  const brute = typeof cle === "string" ? cle : "";
  const groupes = [];
  for (let i = 0; i < brute.length; i += 6) groupes.push(brute.slice(i, i + 6));
  return groupes.join("-");
}

/**
 * Normalise une clé de récupération saisie : majuscules, tirets et espaces
 * retirés, caractères ambigus corrigés (I et L → 1, O → 0).
 * @returns {string} clé normalisée (24 caractères si la saisie est complète)
 */
export function normaliserCodeRecuperation(saisie) {
  const texte = typeof saisie === "string" ? saisie : "";
  return texte
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "")
    .replace(/[IL]/g, "1")
    .replace(/O/g, "0");
}

/** Indique si une saisie correspond à une clé de récupération complète. */
export function codeRecuperationValide(saisie) {
  return normaliserCodeRecuperation(saisie).length === LONGUEUR_CLE_RECUP;
}

/* ------------------------------------------------------------------ */
/* Compte local                                                        */
/* ------------------------------------------------------------------ */

function enveloppeValide(enveloppe) {
  return (
    !!enveloppe &&
    typeof enveloppe === "object" &&
    typeof enveloppe.iv === "string" &&
    typeof enveloppe.data === "string"
  );
}

/** Lit le compte local (v1 ou v2), ou null s'il est absent ou illisible. */
export function lireCompte(stockage = stockageParDefaut()) {
  const c = lireJson(CLE_COMPTE, stockage);
  if (!c || typeof c !== "object") return null;
  if (typeof c.identifiant !== "string" || typeof c.sel !== "string" || typeof c.empreinte !== "string") {
    return null;
  }
  if (!Number.isInteger(c.iterations) || c.iterations < 10000) return null;

  const base = {
    identifiant: c.identifiant.slice(0, 60),
    sel: c.sel,
    iterations: c.iterations,
    empreinte: c.empreinte,
    cree: typeof c.cree === "string" ? c.cree : "",
  };

  if (c.version === 1) {
    return { ...base, version: 1, enveloppe: null, recuperation: null, organisation: null };
  }

  if (c.version === 2) {
    if (!enveloppeValide(c.enveloppe)) return null;
    const r = c.recuperation;
    if (r !== null && r !== undefined) {
      if (
        typeof r !== "object" ||
        typeof r.sel !== "string" ||
        typeof r.empreinte !== "string" ||
        !Number.isInteger(r.iterations) ||
        r.iterations < 10000 ||
        !enveloppeValide(r.enveloppe)
      ) {
        return null;
      }
    }
    const o = c.organisation;
    if (o !== null && o !== undefined) {
      if (
        typeof o !== "object" ||
        typeof o.sel !== "string" ||
        typeof o.empreinte !== "string" ||
        !Number.isInteger(o.iterations) ||
        o.iterations < 10000 ||
        !enveloppeValide(o.enveloppe)
      ) {
        return null;
      }
    }
    return {
      ...base,
      version: 2,
      enveloppe: c.enveloppe,
      recuperation: r || null,
      organisation: o || null,
    };
  }

  return null;
}

export function compteExiste(stockage = stockageParDefaut()) {
  return lireCompte(stockage) !== null;
}

function identifiantValide(valeur) {
  const nom = typeof valeur === "string" ? valeur.trim() : "";
  if (nom.length < 2 || nom.length > 60) return null;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(nom)) return null;
  return nom;
}

/** Enveloppe la clé de données avec une clé dérivée du mot de passe. */
async function envelopperParMotDePasse(motDePasse, dek, iterations) {
  const sel = aleatoire(LONGUEUR_SEL);
  const sortie = await deriver(motDePasse, sel, iterations);
  const kek = await importerCle(sortie.slice(32));
  return {
    sel: enBase64(sel),
    empreinte: enBase64(sortie.slice(0, 32)),
    enveloppe: await chiffrerOctets(kek, dek, AAD_DEK_MDP),
  };
}

/** Enveloppe la clé de données avec une clé dérivée du code de récupération normalisé. */
async function envelopperParRecuperation(codeNormalise, dek, iterations) {
  const sel = aleatoire(LONGUEUR_SEL);
  const sortie = await deriver(codeNormalise, sel, iterations);
  const kek = await importerCle(sortie.slice(32));
  return {
    sel: enBase64(sel),
    iterations,
    empreinte: enBase64(sortie.slice(0, 32)),
    enveloppe: await chiffrerOctets(kek, dek, AAD_DEK_RECUP),
  };
}

/** Enveloppe la clé de données avec une clé dérivée de la clé d'organisation (ANAMED). */
async function envelopperParOrganisation(codeNormalise, dek, iterations) {
  const sel = aleatoire(LONGUEUR_SEL);
  const sortie = await deriver(codeNormalise, sel, iterations);
  const kek = await importerCle(sortie.slice(32));
  return {
    sel: enBase64(sel),
    iterations,
    empreinte: enBase64(sortie.slice(0, 32)),
    enveloppe: await chiffrerOctets(kek, dek, AAD_DEK_ORG),
  };
}

/** Écrit un compte v2 complet. */
function ecrireCompteV2(stockage, { identifiant, cree, motDePasse, recuperation, organisation, dek }) {
  ecrireJson(
    CLE_COMPTE,
    {
      version: 2,
      identifiant,
      sel: motDePasse.sel,
      iterations: ITERATIONS,
      empreinte: motDePasse.empreinte,
      enveloppe: motDePasse.enveloppe,
      recuperation,
      organisation: organisation || null,
      cree: cree || new Date().toISOString(),
      modifie: new Date().toISOString(),
    },
    stockage
  );
}

/**
 * Crée le compte local.
 * Le mot de passe n'est jamais enregistré : seule une empreinte PBKDF2 salée est
 * conservée, et la clé de données n'est stockée que sous forme enveloppée.
 * Deux clés de récupération sont remises : une personnelle et une d'organisation
 * (à confier à l'ANAMED). Elles ne sont affichées qu'une seule fois.
 * @returns {Promise<{ok:true, cle:CryptoKey, identifiant:string, cleRecuperation:string, cleOrganisation:string} | {ok:false, raison:string}>}
 */
export async function creerCompte({ identifiant, motDePasse }, stockage = stockageParDefaut()) {
  if (lireCompte(stockage)) return { ok: false, raison: "compte_existant" };

  const nom = identifiantValide(identifiant);
  if (!nom) return { ok: false, raison: "identifiant_invalide" };

  const evaluation = evaluerMotDePasse(motDePasse);
  if (!evaluation.valide) return { ok: false, raison: "mot_de_passe_faible", evaluation };

  const dek = aleatoire(32);
  const mdp = await envelopperParMotDePasse(motDePasse, dek, ITERATIONS);

  const codeBrut = genererCleRecuperation();
  const recuperation = await envelopperParRecuperation(codeBrut, dek, ITERATIONS);

  const codeOrgBrut = genererCleRecuperation();
  const organisation = await envelopperParOrganisation(codeOrgBrut, dek, ITERATIONS);

  ecrireCompteV2(stockage, { identifiant: nom, motDePasse: mdp, recuperation, organisation, dek });
  reinitialiserEssais(stockage);
  journaliser("creation_compte", nom, stockage);

  return {
    ok: true,
    cle: await importerCle(dek),
    identifiant: nom,
    cleRecuperation: formaterCleRecuperation(codeBrut),
    cleOrganisation: formaterCleRecuperation(codeOrgBrut),
  };
}

/** État du verrouillage après échecs répétés. */
export function etatVerrou(stockage = stockageParDefaut()) {
  const t = lireJson(CLE_TENTATIVES, stockage) || {};
  const echecs = Number.isInteger(t.echecs) && t.echecs > 0 ? t.echecs : 0;
  const jusqua = Number.isFinite(t.verrouJusqua) ? t.verrouJusqua : 0;
  const maintenant = Date.now();

  if (jusqua > maintenant) return { verrouille: true, jusqua, essaisRestants: 0 };
  if (jusqua > 0) {
    ecrireJson(CLE_TENTATIVES, { echecs: 0, verrouJusqua: 0 }, stockage);
    return { verrouille: false, jusqua: 0, essaisRestants: MAX_ESSAIS };
  }
  return { verrouille: false, jusqua: 0, essaisRestants: Math.max(0, MAX_ESSAIS - echecs) };
}

function enregistrerEchec(stockage, action = "connexion_echouee") {
  const t = lireJson(CLE_TENTATIVES, stockage) || {};
  const echecs = (Number.isInteger(t.echecs) ? t.echecs : 0) + 1;

  if (echecs >= MAX_ESSAIS) {
    const jusqua = Date.now() + VERROU_MS;
    ecrireJson(CLE_TENTATIVES, { echecs: 0, verrouJusqua: jusqua }, stockage);
    journaliser("verrouillage_temporaire", "", stockage);
    return { echecs: 0, verrouJusqua: jusqua, essaisRestants: 0 };
  }

  ecrireJson(CLE_TENTATIVES, { echecs, verrouJusqua: 0 }, stockage);
  journaliser(action, `tentative ${echecs}`, stockage);
  return { echecs, verrouJusqua: 0, essaisRestants: MAX_ESSAIS - echecs };
}

export function reinitialiserEssais(stockage = stockageParDefaut()) {
  try {
    stockage.removeItem(CLE_TENTATIVES);
  } catch {
    /* sans conséquence : le compteur repartira de zéro à la prochaine lecture */
  }
}

/**
 * Vérifie le mot de passe et renvoie la clé de déchiffrement.
 * Un compte v1 est migré vers le format v2 à cette occasion : la clé de
 * récupération personnelle et la clé d'organisation générées sont alors
 * renvoyées pour être affichées une seule fois.
 * @returns {Promise<{ok:true, cle:CryptoKey, identifiant:string, cleRecuperation?:string, cleOrganisation?:string} | {ok:false, raison:string, essaisRestants?:number, jusqua?:number}>}
 */
export async function ouvrirCompte({ motDePasse }, stockage = stockageParDefaut()) {
  const compte = lireCompte(stockage);
  if (!compte) return { ok: false, raison: "aucun_compte" };

  const verrou = etatVerrou(stockage);
  if (verrou.verrouille) return { ok: false, raison: "verrou", jusqua: verrou.jusqua, essaisRestants: 0 };

  const sortie = await deriver(motDePasse, depuisBase64(compte.sel), compte.iterations);

  if (!egalConstant(sortie.slice(0, 32), depuisBase64(compte.empreinte))) {
    const suite = enregistrerEchec(stockage);
    return {
      ok: false,
      raison: "incorrect",
      essaisRestants: suite.essaisRestants,
      jusqua: suite.verrouJusqua || undefined,
    };
  }

  let dek;
  let cleRecuperation;
  let cleOrganisation;

  if (compte.version === 1) {
    // Migration v1 → v2 : la clé dérivée du mot de passe devient la clé de données,
    // puis elle est enveloppée par une nouvelle KEK, une clé personnelle et une clé
    // d'organisation.
    dek = sortie.slice(32);
    const mdp = await envelopperParMotDePasse(motDePasse, dek, ITERATIONS);
    const codeBrut = genererCleRecuperation();
    const recuperation = await envelopperParRecuperation(codeBrut, dek, ITERATIONS);
    const codeOrgBrut = genererCleRecuperation();
    const organisation = await envelopperParOrganisation(codeOrgBrut, dek, ITERATIONS);
    ecrireCompteV2(stockage, {
      identifiant: compte.identifiant,
      cree: compte.cree,
      motDePasse: mdp,
      recuperation,
      organisation,
      dek,
    });
    cleRecuperation = formaterCleRecuperation(codeBrut);
    cleOrganisation = formaterCleRecuperation(codeOrgBrut);
    journaliser("migration_compte_v2", "cles de recuperation generees", stockage);
  } else {
    try {
      const kek = await importerCle(sortie.slice(32));
      dek = await dechiffrerOctets(kek, compte.enveloppe, AAD_DEK_MDP);
    } catch {
      return { ok: false, raison: "compte_altere" };
    }
  }

  reinitialiserEssais(stockage);
  journaliser("connexion_reussie", "", stockage);
  return {
    ok: true,
    cle: await importerCle(dek),
    identifiant: compte.identifiant,
    cleRecuperation,
    cleOrganisation,
  };
}

/**
 * Récupère l'accès avec la clé de récupération et impose un nouveau mot de passe.
 * Une nouvelle clé de récupération est générée : l'ancienne devient inutilisable.
 * @returns {Promise<{ok:true, cle:CryptoKey, identifiant:string, cleRecuperation:string} | {ok:false, raison:string, essaisRestants?:number, jusqua?:number}>}
 */
export async function recupererCompte({ codeRecup, nouveauMotDePasse }, stockage = stockageParDefaut()) {
  const compte = lireCompte(stockage);
  if (!compte) return { ok: false, raison: "aucun_compte" };
  if (compte.version !== 2 || !compte.recuperation) return { ok: false, raison: "pas_de_recuperation" };

  const code = normaliserCodeRecuperation(codeRecup);
  if (code.length !== LONGUEUR_CLE_RECUP) return { ok: false, raison: "code_invalide" };

  const verrou = etatVerrou(stockage);
  if (verrou.verrouille) return { ok: false, raison: "verrou", jusqua: verrou.jusqua, essaisRestants: 0 };

  const sortie = await deriver(code, depuisBase64(compte.recuperation.sel), compte.recuperation.iterations);

  if (!egalConstant(sortie.slice(0, 32), depuisBase64(compte.recuperation.empreinte))) {
    const suite = enregistrerEchec(stockage);
    return {
      ok: false,
      raison: "code_incorrect",
      essaisRestants: suite.essaisRestants,
      jusqua: suite.verrouJusqua || undefined,
    };
  }

  const evaluation = evaluerMotDePasse(nouveauMotDePasse);
  if (!evaluation.valide) return { ok: false, raison: "mot_de_passe_faible", evaluation };

  let dek;
  try {
    const kek = await importerCle(sortie.slice(32));
    dek = await dechiffrerOctets(kek, compte.recuperation.enveloppe, AAD_DEK_RECUP);
  } catch {
    return { ok: false, raison: "compte_altere" };
  }

  const mdp = await envelopperParMotDePasse(nouveauMotDePasse, dek, ITERATIONS);
  const codeBrut = genererCleRecuperation();
  const recuperation = await envelopperParRecuperation(codeBrut, dek, ITERATIONS);

  ecrireCompteV2(stockage, {
    identifiant: compte.identifiant,
    cree: compte.cree,
    motDePasse: mdp,
    recuperation,
    organisation: compte.organisation,
    dek,
  });
  reinitialiserEssais(stockage);
  journaliser("recuperation_compte", "mot de passe reinitialise par cle de recuperation", stockage);

  return {
    ok: true,
    cle: await importerCle(dek),
    identifiant: compte.identifiant,
    cleRecuperation: formaterCleRecuperation(codeBrut),
  };
}

/**
 * Change le mot de passe en conservant les données et la clé de récupération.
 * @returns {Promise<{ok:true, cle:CryptoKey} | {ok:false, raison:string}>}
 */
export async function changerMotDePasse({ ancienMotDePasse, nouveauMotDePasse }, stockage = stockageParDefaut()) {
  const compte = lireCompte(stockage);
  if (!compte) return { ok: false, raison: "aucun_compte" };
  if (compte.version !== 2) return { ok: false, raison: "migration_requise" };

  const sortie = await deriver(ancienMotDePasse, depuisBase64(compte.sel), compte.iterations);
  if (!egalConstant(sortie.slice(0, 32), depuisBase64(compte.empreinte))) {
    return { ok: false, raison: "incorrect" };
  }

  const evaluation = evaluerMotDePasse(nouveauMotDePasse);
  if (!evaluation.valide) return { ok: false, raison: "mot_de_passe_faible", evaluation };

  let dek;
  try {
    const kek = await importerCle(sortie.slice(32));
    dek = await dechiffrerOctets(kek, compte.enveloppe, AAD_DEK_MDP);
  } catch {
    return { ok: false, raison: "compte_altere" };
  }

  const mdp = await envelopperParMotDePasse(nouveauMotDePasse, dek, ITERATIONS);
  ecrireCompteV2(stockage, {
    identifiant: compte.identifiant,
    cree: compte.cree,
    motDePasse: mdp,
    recuperation: compte.recuperation,
    organisation: compte.organisation,
    dek,
  });
  journaliser("changement_mot_de_passe", "", stockage);

  return { ok: true, cle: await importerCle(dek) };
}

/**
 * Renouvelle la clé de récupération. L'ancienne clé cesse immédiatement de fonctionner.
 * Le mot de passe actuel est exigé : la clé n'est jamais affichée sans preuve d'identité.
 * @returns {Promise<{ok:true, cleRecuperation:string} | {ok:false, raison:string}>}
 */
export async function regenererCleRecuperation({ motDePasse }, stockage = stockageParDefaut()) {
  const compte = lireCompte(stockage);
  if (!compte) return { ok: false, raison: "aucun_compte" };
  if (compte.version !== 2) return { ok: false, raison: "migration_requise" };

  const sortie = await deriver(motDePasse, depuisBase64(compte.sel), compte.iterations);
  if (!egalConstant(sortie.slice(0, 32), depuisBase64(compte.empreinte))) {
    return { ok: false, raison: "incorrect" };
  }

  let dek;
  try {
    const kek = await importerCle(sortie.slice(32));
    dek = await dechiffrerOctets(kek, compte.enveloppe, AAD_DEK_MDP);
  } catch {
    return { ok: false, raison: "compte_altere" };
  }

  const codeBrut = genererCleRecuperation();
  const recuperation = await envelopperParRecuperation(codeBrut, dek, ITERATIONS);
  ecrireCompteV2(stockage, {
    identifiant: compte.identifiant,
    cree: compte.cree,
    motDePasse: { sel: compte.sel, empreinte: compte.empreinte, enveloppe: compte.enveloppe },
    recuperation,
    organisation: compte.organisation,
    dek,
  });
  journaliser("renouvellement_cle_recuperation", "", stockage);

  return { ok: true, cleRecuperation: formaterCleRecuperation(codeBrut) };
}

/**
 * Indique si le compte local possède une clé de récupération d'organisation.
 * Cette clé, remise à l'ANAMED, permet de rouvrir le compte en cas de perte du
 * mot de passe et de la clé personnelle. Elle n'est jamais affichée par l'application
 * sans le mot de passe actuel.
 */
export function organisationDisponible(stockage = stockageParDefaut()) {
  const compte = lireCompte(stockage);
  return Boolean(compte && compte.version === 2 && compte.organisation);
}

/**
 * Génère (ou renouvelle) la clé de récupération d'organisation.
 * Le mot de passe actuel est exigé. Une clé existante cesse immédiatement de
 * fonctionner ; la nouvelle n'est affichée qu'une seule fois.
 * @returns {Promise<{ok:true, cleOrganisation:string} | {ok:false, raison:string}>}
 */
export async function genererCleOrganisation({ motDePasse }, stockage = stockageParDefaut()) {
  const compte = lireCompte(stockage);
  if (!compte) return { ok: false, raison: "aucun_compte" };
  if (compte.version !== 2) return { ok: false, raison: "migration_requise" };

  const sortie = await deriver(motDePasse, depuisBase64(compte.sel), compte.iterations);
  if (!egalConstant(sortie.slice(0, 32), depuisBase64(compte.empreinte))) {
    return { ok: false, raison: "incorrect" };
  }

  let dek;
  try {
    const kek = await importerCle(sortie.slice(32));
    dek = await dechiffrerOctets(kek, compte.enveloppe, AAD_DEK_MDP);
  } catch {
    return { ok: false, raison: "compte_altere" };
  }

  const codeBrut = genererCleRecuperation();
  const organisation = await envelopperParOrganisation(codeBrut, dek, ITERATIONS);
  ecrireCompteV2(stockage, {
    identifiant: compte.identifiant,
    cree: compte.cree,
    motDePasse: { sel: compte.sel, empreinte: compte.empreinte, enveloppe: compte.enveloppe },
    recuperation: compte.recuperation,
    organisation,
    dek,
  });
  journaliser("generation_cle_organisation", "cle remise a l'ANAMED", stockage);

  return { ok: true, cleOrganisation: formaterCleRecuperation(codeBrut) };
}

/**
 * Ouvre le compte avec la clé de récupération d'organisation (ANAMED).
 * Aucun nouveau mot de passe n'est imposé : l'accès complet est rendu pour la
 * session, et le mot de passe de l'évaluateur reste inchangé. Le compteur
 * d'échecs est partagé avec le mot de passe et la clé personnelle.
 * @returns {Promise<{ok:true, cle:CryptoKey, identifiant:string} | {ok:false, raison:string, essaisRestants?:number, jusqua?:number}>}
 */
export async function ouvrirParOrganisation({ codeOrganisation }, stockage = stockageParDefaut()) {
  const compte = lireCompte(stockage);
  if (!compte) return { ok: false, raison: "aucun_compte" };
  if (compte.version !== 2 || !compte.organisation) return { ok: false, raison: "pas_de_cle_organisation" };

  const code = normaliserCodeRecuperation(codeOrganisation);
  if (code.length !== LONGUEUR_CLE_RECUP) return { ok: false, raison: "code_invalide" };

  const verrou = etatVerrou(stockage);
  if (verrou.verrouille) return { ok: false, raison: "verrou", jusqua: verrou.jusqua, essaisRestants: 0 };

  const sortie = await deriver(code, depuisBase64(compte.organisation.sel), compte.organisation.iterations);

  if (!egalConstant(sortie.slice(0, 32), depuisBase64(compte.organisation.empreinte))) {
    const suite = enregistrerEchec(stockage, "connexion_organisation_echouee");
    return {
      ok: false,
      raison: "code_incorrect",
      essaisRestants: suite.essaisRestants,
      jusqua: suite.verrouJusqua || undefined,
    };
  }

  let dek;
  try {
    const kek = await importerCle(sortie.slice(32));
    dek = await dechiffrerOctets(kek, compte.organisation.enveloppe, AAD_DEK_ORG);
  } catch {
    return { ok: false, raison: "compte_altere" };
  }

  reinitialiserEssais(stockage);
  journaliser("connexion_organisation", "cle d'organisation utilisee", stockage);

  return { ok: true, cle: await importerCle(dek), identifiant: compte.identifiant };
}

/* ------------------------------------------------------------------ */
/* Coffre chiffré                                                      */
/* ------------------------------------------------------------------ */

/** Chiffre et enregistre les données de l'évaluation. */
export async function ecrireDonnees(cle, donnees, stockage = stockageParDefaut()) {
  const contenu = await chiffrer(cle, JSON.stringify(donnees), AAD);
  ecrireJson(CLE_DONNEES, contenu, stockage);
}

/** Déchiffre les données. Lève une erreur si le contenu a été altéré ou si la clé est fausse. */
export async function lireDonnees(cle, stockage = stockageParDefaut()) {
  const contenu = lireJson(CLE_DONNEES, stockage);
  if (!contenu) return null;
  return JSON.parse(await dechiffrer(cle, contenu, AAD));
}

/**
 * Charge les données prêtes à l'emploi : migration de l'ancienne sauvegarde en clair,
 * puis déchiffrement et normalisation défensive.
 */
export async function chargerDonnees(cle, codesValides, stockage = stockageParDefaut()) {
  const existantes = await lireDonnees(cle, stockage);
  if (existantes) return normaliserSauvegarde(existantes, codesValides);

  const ancienne = lireJson(CLE_ANCIENNE, stockage);
  if (ancienne) {
    const normalisee = normaliserSauvegarde(ancienne, codesValides);
    if (normalisee) {
      await ecrireDonnees(cle, normalisee, stockage);
      stockage.removeItem(CLE_ANCIENNE);
      journaliser("migration_sauvegarde", "ancienne sauvegarde chiffrée", stockage);
      return normalisee;
    }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Journal d'audit local                                               */
/* ------------------------------------------------------------------ */

/** Ajoute une entrée au journal local. N'échoue jamais : le journal ne bloque pas l'application. */
export function journaliser(action, detail = "", stockage = stockageParDefaut()) {
  try {
    const liste = lireJournal(stockage);
    liste.push({
      t: new Date().toISOString(),
      action: String(action).slice(0, 40),
      detail: String(detail).slice(0, 120),
    });
    while (liste.length > JOURNAL_MAX) liste.shift();
    ecrireJson(CLE_JOURNAL, liste, stockage);
  } catch {
    /* stockage plein ou indisponible : on continue sans journaliser */
  }
}

export function lireJournal(stockage = stockageParDefaut()) {
  const liste = lireJson(CLE_JOURNAL, stockage);
  if (!Array.isArray(liste)) return [];
  return liste
    .filter((e) => e && typeof e.action === "string" && typeof e.t === "string")
    .map((e) => ({ t: e.t, action: e.action, detail: typeof e.detail === "string" ? e.detail : "" }));
}

/* ------------------------------------------------------------------ */
/* Réinitialisation                                                    */
/* ------------------------------------------------------------------ */

/**
 * Efface uniquement les données d'évaluation (contenu chiffré et ancienne sauvegarde
 * en clair). Le compte et le journal sont conservés : l'évaluateur peut repartir
 * d'une fiche vierge sans recréer son mot de passe.
 */
export function effacerDonnees(stockage = stockageParDefaut()) {
  [CLE_DONNEES, CLE_ANCIENNE].forEach((cle) => {
    try {
      stockage.removeItem(cle);
    } catch {
      /* ignore */
    }
  });
  journaliser("effacement_donnees", "contenu chiffré supprimé", stockage);
}

/**
 * Efface le compte, les données chiffrées et le journal.
 * Sans le mot de passe ni la clé de récupération, les données deviennent
 * définitivement illisibles : c'est voulu.
 */
export function reinitialiserApplication(stockage = stockageParDefaut()) {
  [CLE_COMPTE, CLE_DONNEES, CLE_ANCIENNE, CLE_TENTATIVES, CLE_JOURNAL].forEach((cle) => {
    try {
      stockage.removeItem(cle);
    } catch {
      /* ignore */
    }
  });
  journaliser("reinitialisation_locale", "compte et données effacés", stockage);
}
