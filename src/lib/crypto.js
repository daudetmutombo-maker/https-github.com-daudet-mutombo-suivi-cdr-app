// Primitives cryptographiques — Web Crypto uniquement (aucune dépendance externe).
//
// Règles tenues par ce module :
//  - aucun mot de passe n'est jamais stocké, seulement une empreinte PBKDF2 salée ;
//  - la clé de chiffrement des données est dérivée du mot de passe et ne quitte jamais la mémoire ;
//  - les données sont chiffrées en AES-256-GCM (confidentialité + intégrité) ;
//  - aucune valeur secrète n'est écrite dans le code source.

/** Nombre d'itérations PBKDF2-SHA256 (recommandation OWASP 2023 : ≥ 210 000). */
export const ITERATIONS = 210000;

const LONGUEUR_SEL = 16;
const LONGUEUR_SORTIE = 64; // 32 octets pour l'empreinte + 32 octets pour la clé AES

/** Indique si l'API Web Crypto est utilisable (contexte sécurisé : HTTPS ou localhost). */
export function cryptoDisponible() {
  return typeof globalThis.crypto !== "undefined" && !!globalThis.crypto.subtle;
}

/** Convertit un tableau d'octets en base64. */
export function enBase64(octets) {
  let binaire = "";
  for (let i = 0; i < octets.length; i += 1) binaire += String.fromCharCode(octets[i]);
  return btoa(binaire);
}

/** Convertit une chaîne base64 en tableau d'octets. Lève une erreur si la chaîne est invalide. */
export function depuisBase64(texte) {
  const binaire = atob(String(texte));
  const octets = new Uint8Array(binaire.length);
  for (let i = 0; i < binaire.length; i += 1) octets[i] = binaire.charCodeAt(i);
  return octets;
}

/** Génère `n` octets aléatoires cryptographiquement sûrs. */
export function aleatoire(n) {
  const octets = new Uint8Array(n);
  globalThis.crypto.getRandomValues(octets);
  return octets;
}

/**
 * Dérive 64 octets depuis le mot de passe.
 * Les 32 premiers servent d'empreinte de vérification, les 32 suivants de clé AES.
 * @returns {Promise<Uint8Array>}
 */
export async function deriver(motDePasse, sel, iterations = ITERATIONS) {
  if (!cryptoDisponible()) throw new Error("CRYPTO_INDISPONIBLE");
  const base = await globalThis.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(motDePasse),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await globalThis.crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: sel, iterations, hash: "SHA-256" },
    base,
    LONGUEUR_SORTIE * 8
  );
  return new Uint8Array(bits);
}

/** Sépare la sortie de dérivation en empreinte de vérification et clé AES brute. */
export function separerMateriel(sortie) {
  return { empreinte: sortie.slice(0, 32), cleBrute: sortie.slice(32, LONGUEUR_SORTIE) };
}

/** Importe une clé brute en clé AES-GCM 256 bits. */
export function importerCle(cleBrute) {
  return globalThis.crypto.subtle.importKey("raw", cleBrute, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}

/**
 * Chiffre un texte en AES-256-GCM.
 * @param {CryptoKey} cle clé AES
 * @param {string} clair texte à protéger
 * @param {string} aad données authentifiées additionnelles (contexte)
 * @returns {Promise<{v: number, iv: string, data: string}>}
 */
export async function chiffrer(cle, clair, aad) {
  const iv = aleatoire(12);
  const chiffre = await globalThis.crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(aad) },
    cle,
    new TextEncoder().encode(clair)
  );
  return { v: 1, iv: enBase64(iv), data: enBase64(new Uint8Array(chiffre)) };
}

/** Déchiffre un contenu produit par `chiffrer`. Lève une erreur si le contenu a été modifié. */
export async function dechiffrer(cle, contenu, aad) {
  if (!contenu || typeof contenu.iv !== "string" || typeof contenu.data !== "string") {
    throw new Error("CONTENU_INVALIDE");
  }
  const clair = await globalThis.crypto.subtle.decrypt(
    { name: "AES-GCM", iv: depuisBase64(contenu.iv), additionalData: new TextEncoder().encode(aad) },
    cle,
    depuisBase64(contenu.data)
  );
  return new TextDecoder().decode(clair);
}

/**
 * Chiffre des octets bruts en AES-256-GCM.
 * Utilisé pour envelopper une clé de données (DEK) : la clé n'est jamais stockée en clair.
 * @param {CryptoKey} cle clé de chiffrement (KEK)
 * @param {Uint8Array} octets contenu binaire à protéger
 * @param {string} aad données authentifiées additionnelles (contexte)
 * @returns {Promise<{v: number, iv: string, data: string}>}
 */
export async function chiffrerOctets(cle, octets, aad) {
  const iv = aleatoire(12);
  const chiffre = await globalThis.crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(aad) },
    cle,
    octets
  );
  return { v: 1, iv: enBase64(iv), data: enBase64(new Uint8Array(chiffre)) };
}

/** Déchiffre un contenu produit par `chiffrerOctets`. Lève une erreur si le contenu a été modifié. */
export async function dechiffrerOctets(cle, contenu, aad) {
  if (!contenu || typeof contenu.iv !== "string" || typeof contenu.data !== "string") {
    throw new Error("CONTENU_INVALIDE");
  }
  const clair = await globalThis.crypto.subtle.decrypt(
    { name: "AES-GCM", iv: depuisBase64(contenu.iv), additionalData: new TextEncoder().encode(aad) },
    cle,
    depuisBase64(contenu.data)
  );
  return new Uint8Array(clair);
}

/** Compare deux tableaux d'octets en temps constant (évite les attaques par mesure de temps). */
export function egalConstant(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i += 1) difference |= a[i] ^ b[i];
  return difference === 0;
}

export { LONGUEUR_SEL };
