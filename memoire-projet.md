# Mémoire de Projet : Application d'Évaluation des CDR (RDC)

> Dernière mise à jour : 30 octobre 2026.
> Ce fichier décrit l'**état réel** du code, pas les intentions. Ce qui n'est pas fait est marqué comme tel.

## Contexte

La **Grille d'évaluation CDR v2.4** (octobre 2026) sert à évaluer les Centrales de
Distribution Régionales de la RDC. Elle est la propriété de l'ANAMED, élaborée par
Marc BASUA avec l'appui technique et financier du PNUD.

Deux chiffres à ne pas confondre :

- **22 CDR** dans le référentiel `Z_Referentiel` (lignes 1310–1331 de `output_sheets.txt`) ;
- **25 provinces couvertes** (sur 26 ; Maï-Ndombe n'a pas de CDR rattachée).

## Emplacement

- Application de travail : `C:\Users\Daudet MUTOMBO\Desktop\JP_LELO`
- Sources brutes (ne pas modifier) : `C:\Users\Daudet MUTOMBO\Desktop\JP LELO`
  (`Grille_evaluation_CDR_v2.4 (1).xlsx`, PDF, zip, logos) et l'extraction `output_sheets.txt`.

## Contenu réel de la grille (vérifié)

| Élément | Valeur |
|---|---|
| Critères | **136** |
| Composantes | **9** |
| Points cumulés | **443** |
| Types | Q = 78, A = 32, N = 26 |
| Doublons de code | **0** |

Répartition par composante (nombre de critères / points / poids officiel) :

| Code | Composante | Critères | Points | Poids |
|---|---|---|---|---|
| REG | Aspects réglementaires et assurance qualité | 15 | 61 | 10 % |
| RH | Ressources humaines et organisation | 13 | 30 | 10 % |
| ENT | Gestion de l'entrepôt | 41 | 96 | 20 % |
| DIST | Préparation et distribution | 17 | 45 | 15 % |
| INU | Intrants non utilisables et pertes | 5 | 13 | 5 % |
| SIGL | SIGL, traçabilité et archivage | 9 | 22 | 10 % |
| SUR | Sûreté, sécurité et incendie | 18 | 35 | 5 % |
| IMAT | Performance de gestion des stocks (IMAT) | 6 | 100 | 15 % |
| FIN | Gestion financière | 12 | 41 | 10 % |

## Règles de calcul (conformes à `P_Parametres` et `R_Tableau_de_bord`)

1. **Barème** : Oui = 100 %, Partiel = 50 %, Non = 0 %. `NA` retire le critère du calcul
   (points applicables = 0) tout en le comptant comme renseigné.
2. **Type N** : facteur = numérateur / dénominateur, plafonné à 1 ; si un seuil est défini,
   le facteur est binaire (1 si ratio ≥ seuil, sinon 0).
3. **Type A** : facteur calculé automatiquement depuis l'onglet `T_` source (voir
   `src/lib/tableaux.js`) ; `NA` reste possible et retire le critère du calcul.
4. **Score composante** = points obtenus / points applicables.
5. **Score global** = Σ(poids × score composante) / Σ(poids des composantes évaluées).
   Une composante sans critère applicable sort du calcul.
6. **Catégories** : Excellent ≥ 90 %, Bon 80–89 %, Assez bon 60–79 %, Médiocre < 60 %.
7. Poids validés par l'ANAMED le 21/10/2026.

## Architecture réelle

```
lanceur.bat                   lanceur Windows : vérifie Node, build, serveur local, navigateur
serveur.mjs                   serveur statique local sans dépendance (127.0.0.1, en-têtes de sécurité)
index.html                    point d'entrée Vite + messages de secours (file://, échec de chargement)
package.json                  scripts dev / build / preview / test
vite.config.js                base relative './', outDir dist, sans sourcemap
render.yaml                   site statique Render (SPA + CSP avec empreinte du script en ligne + en-têtes)
README.md                     installation, sécurité, déploiement, limites
SECURITE.md                   modèle de menaces, chiffrement, procédure d'incident
memoire-projet.md             ce fichier
output_sheets.txt             extraction complète du classeur (référence de vérité)
public/manifest.json          manifeste PWA (icônes 192/512 any + 512 maskable)
public/icons/                 icônes PWA + apple-touch-icon (générées par scripts/generate-pwa-icons.py)
public/sw.js                  service worker hors ligne (cache cdr-eval-v2.4.6)
public/img/anamed.png         logo ANAMED (144 × 136)
public/robots.txt             indexation interdite (outil interne)
src/main.jsx                  amorçage React + enregistrement du SW (prod uniquement)
src/App.jsx                   porte d'authentification, session, inactivité, langue
src/Evaluateur.jsx            interface : identification, grille, tableaux T_, tableau de bord, plan, documents
src/components/Portail.jsx    création de compte / connexion / récupération par clé
src/components/Securite.jsx   changement de mot de passe / renouvellement de la clé
src/components/Documents.jsx  CGU, guide, aide-mémoire, à propos
src/components/Tableaux.jsx   saisie des 8 onglets T_ et affichage des facteurs calculés
src/index.css                 styles
src/data/grille.js            136 critères + 9 composantes (avec poids)
src/data/referentiel.js       22 CDR + couverture provinces / DPS / zones de santé
src/data/documents.js         contenu bilingue des documents + crédits
src/data/libelles.js          libellés d'interface FR / EN / SW + persistance de la langue
src/lib/score.js              moteur de calcul pur (testé)
src/lib/tableaux.js           calculs officiels des 8 onglets T_ + normalisation (testé)
src/lib/sauvegarde.js         normalisation des sauvegardes + anti-injection CSV (testé)
src/lib/crypto.js             PBKDF2 / AES-GCM via Web Crypto (testé)
src/lib/compte.js             compte v2 (DEK enveloppée ×3 : mot de passe, clé personnelle,
                              clé organisation), récupération, verrouillage, coffre, journal (testé)
src/lib/*.test.js             tests Vitest (score, tableaux, sauvegarde, crypto, compte)
src/pwa.test.js               6 tests PWA : manifeste installable, icônes réelles aux tailles annoncées, précache SW complet
src/data/documents.test.js    structure FR / EN / SW des documents et des libellés
```

## Modèle d'authentification et de stockage

- **Aucun serveur applicatif** : compte et données vivent dans le `localStorage` du navigateur.
- **Compte v2** : une clé de données aléatoire (DEK, 32 octets) chiffre les évaluations ; elle est
  enveloppée deux fois, par une clé dérivée du mot de passe et par une clé dérivée de la clé de
  récupération. Depuis la version 2.4.5, elle est enveloppée une troisième fois par une clé dérivée
  de la clé de récupération d'organisation remise à l'ANAMED. Ni la DEK, ni le mot de passe, ni les
  clés de récupération ne sont stockés en clair.
- Mot de passe : PBKDF2-SHA256, 210 000 itérations, sel de 16 octets, sortie de 64 octets
  (32 pour l'empreinte de vérification, 32 pour la KEK).
- Clé de récupération : 24 caractères base32 Crockford, affichée **une seule fois**, jamais
  stockée ; elle permet de rouvrir le compte, impose un nouveau mot de passe et remet une
  nouvelle clé. Un compte v1 est migré automatiquement à la première connexion.
- Clé de récupération d'organisation : même format, enveloppe dédiée (`…:dek:organisation`),
  générée à la création, remise à l'ANAMED, renouvelable depuis « Sécurité » avec le mot de passe
  actuel ; elle ouvre l'accès complet sans changer le mot de passe de l'évaluateur.
- Données : AES-256-GCM, IV aléatoire par écriture, AAD `cdr-eval-v2.4`.
- Verrouillage : 5 échecs → 5 minutes (partagé entre mot de passe, clé personnelle et clé
  d'organisation) ; 15 minutes d'inactivité → verrouillage, clé abandonnée.
- Journal local : 200 entrées, actions horodatées, aucune donnée d'évaluation.
- Clés : `cdr-eval-v2.4:compte`, `:donnees`, `:journal`, `:tentatives`, `:lang`.

## État d'avancement (honnête)

### Fait et vérifié

- [x] Catalogue complet des 136 critères et des 9 composantes, avec les poids officiels.
- [x] Référentiel : 22 CDR, 25 provinces, aucun orphelin, aucun doublon.
- [x] Module Identification : CDR, province, DPS automatique, année, période, type
      d'évaluation, évaluateur, population, capacité, taux d'occupation, contrat PNUD,
      score précédent. Contrôle de cohérence CDR / province / DPS.
- [x] Grille : 9 onglets par composante, saisie Q / N / A, observation par critère,
      calcul en direct, compteur de complétude.
- [x] Tableau de bord : score global pondéré, score et poids par composante, catégorie,
      évolution par rapport au score précédent, critères faibles (facteur < 0,5).
- [x] Plan d'amélioration généré depuis les critères faibles, éditable, supprimable.
- [x] **Compte local** : création avec acceptation des CGU, politique de mot de passe,
      indicateur de robustesse, connexion, verrouillage manuel et automatique.
- [x] **Clé de récupération** : remise une seule fois à la création (24 caractères, format
      `XXXXXX-XXXXXX-XXXXXX-XXXXXX`), jamais stockée, récupération par clé, renouvellement depuis
      le panneau « Sécurité », changement de mot de passe sans perte de données, migration
      automatique des comptes v1.
- [x] **Clé de récupération d'organisation** : remise une seule fois à la création (même format),
      enveloppe dédiée `…:dek:organisation`, accès administrateur discret pour l'ANAMED,
      renouvellement depuis « Sécurité », conservation lors d'un changement de mot de passe.
- [x] **Chiffrement** : clé de données aléatoire enveloppée par le mot de passe et par la clé de
      récupération ; données chiffrées AES-256-GCM, déchiffrées au déverrouillage ; écran
      bloquant si le contenu est illisible ; migration de l'ancienne sauvegarde en clair.
- [x] **Limitation des tentatives** : 5 échecs → blocage 5 minutes avec compte à rebours,
      appliqué aussi aux essais de clé de récupération.
- [x] **Journal local** des actions sensibles (connexions, échecs, changements de mot de passe,
      récupérations, exports, imports, effacements).
- [x] **Documents intégrés hors ligne** : conditions d'utilisation (11 sections), guide
      d'utilisation (9 sections), aide-mémoire de l'évaluateur (10 sections, onglets `T_`),
      à propos avec crédits, fiche technique et limites connues.
- [x] **Crédits** : conception Marc BASUA (+243 892 557 227, basuamarc.mba@gmail.com),
      développement Daudet MUTOMBO (+243 808 848 844, daudetmutombo@gmail.com).
- [x] **Logo ANAMED** dans l'en-tête et sur le portail (`public/img/anamed.png`), ajouté au
      cache du service worker.
- [x] Export CSV `X_Export_base` (137 lignes, BOM UTF-8, séparateur `;`).
- [x] Sauvegarde / restauration JSON avec validation défensive (fichier étranger refusé,
      aucune donnée modifiée).
- [x] Sécurité : injection de formules CSV neutralisée ; aucun secret dans le code ;
      CSP et en-têtes de sécurité prêts pour Render ; `robots.txt` bloquant.
- [x] **Audit de sécurité du 29/10/2026** (skill `security-audit`, OWASP Top 10) : 4 constats
      corrigés (identification importée non normalisée, plan non borné, taille d'import non
      limitée, sourcemaps publiées) et 4 risques acceptés et documentés dans `SECURITE.md`.
- [x] Interface FR / EN / SW (référentiel des critères en français, langue officielle de la grille).
- [x] Mode hors ligne par service worker.
- [x] Accessibilité : `aria-label` / `label` sur tous les champs, 0 champ sans nom,
      Lighthouse accessibilité 100/100 sur le portail et sur l'application.
- [x] **162 tests automatisés** (6 fichiers Vitest) : barème, types N et A, pondération,
      catégories, intégrité des données, normalisation des sauvegardes, anti-injection,
      PBKDF2 / AES-GCM, compte / verrouillage / journal, documents FR / EN / SW, 26 tests sur les
      formules `T_` (dont dates invalides et lignes réordonnées), normalisation des tableaux
      importés, et 45 tests sur le compte (format de clé, récupération, mauvaise clé,
      renouvellement, migration v1 → v2, absence de secret en clair).
- [x] **162 tests automatisés** (6 fichiers Vitest) : les 153 précédents plus 9 nouveaux sur la
      clé de récupération d'organisation (création, format, absence de stockage en clair, ouverture
      complète, refus, verrouillage, renouvellement, conservation lors d'un changement de mot de
      passe, migration v1 → v2).
- [x] `npm audit` : 0 vulnérabilité.
- [x] Build de production : 30 modules, JS 442,18 kB (133,43 kB gzip), CSS 13,14 kB
      (3,63 kB gzip), sans sourcemap publiée.
- [x] **Page blanche corrigée** : chemins relatifs (`base: './'`), messages de secours dans
      `index.html`, et **lanceur `lanceur.bat`** (Node + `serveur.mjs`) qui reconstruit et sert
      l'application sur `http://localhost:4173/`.
- [x] **PWA installable** (complétée après coup) : le manifeste n'avait aucune icône,
      donc aucune installation possible ; ajout des icônes PNG 192/512 (`any`),
      512 `maskable` et `apple-touch-icon` 180 générées depuis `LOGO ANAMED jpeg.jpg`
      (`scripts/generate-pwa-icons.py`), métas Apple dans `index.html`, précache des
      icônes dans le service worker et cache bumpé en `cdr-eval-v2.4.6`. Aucun code
      métier touché ; l'empreinte CSP du script en ligne est inchangée (vérifiée).
- [x] **Dépôt Git local** : réinitialisé dans `SUIVI CDR APP` (cette copie n'avait pas
      de `.git`), identité `Daudet MUTOMBO <daudetmutombo@gmail.com>`, premier commit
      incluant la PWA. Aucun dépôt distant configuré : push en attente de l'URL GitHub.
- [x] **Automatisation des critères de type A** : les 8 onglets `T_` (organes, délais,
      quantités, traçabilité, pertes, archivage, IMAT, finances) sont saisissables dans
      l'onglet « Tableaux T_ » ; les formules officielles du classeur sont reproduites dans
      `src/lib/tableaux.js` (26 tests dédiés). La grille affiche le facteur calculé et un lien
      vers le tableau source ; `NA` reste possible et retire le critère du calcul.
- [x] **Interface en swahili** en plus du français et de l'anglais : libellés d'interface,
      portail, documents (chrome), catégories de score et référentiels `T_` traduits ; les
      documents officiels (CGU, guide, aide-mémoire) restent FR / EN et s'affichent en français
      en mode swahili (limite indiquée dans l'application).

### Non fait (à ne pas présenter comme terminé)

- [ ] **Export `.xlsx`** au format exact du classeur ANAMED (seul le CSV est disponible).
- [ ] **Module partenaire PNUD** (cadre de 125 points) et suivi des recommandations
      dans le temps.
- [ ] **Traduction lingala** (structure prête, textes non fournis).
- [ ] **Graphiques** du tableau de bord (les données sont calculées, pas encore tracées).
- [ ] **Authentification serveur / multi-utilisateurs** : le compte est local au poste,
      sans annuaire ni révocation distante.
- [ ] **Test réel de l'expiration d'inactivité** : le délai de 15 minutes a été simulé
      (injection d'une date passée), pas attendu en conditions réelles.
- [ ] **Test sur Firefox et Safari** : seul Chromium a été utilisé.
- [ ] **CI et dépôt distant** : le dépôt est local uniquement ; push GitHub en attente
      de l'URL du dépôt (à fournir), puis ajouter une CI (tests + build).
- [ ] **Déploiement Render effectif** : `render.yaml` est prêt, le service n'est pas créé.
- [ ] **Validation par l'ANAMED** de la grille, des poids et des formules.

## Décisions prises

- `JP_LELO/` est l'application ; `JP LELO/` reste la source brute, en lecture seule.
- `output_sheets.txt` fait foi pour tout contenu de la grille.
- Les poids ne sont **pas** modifiables dans l'interface : ils viennent de
  `P_Parametres` et toute modification doit être validée par l'ANAMED.
- Le référentiel des critères n'est pas traduit : il reproduit la grille officielle.
- L'authentification est **locale au poste**, sans serveur : c'est un choix de simplicité
  de déploiement (site statique, aucun coût d'infrastructure), assumé avec ses limites.
- Le mot de passe n'est **jamais stocké** ; une **clé de récupération** affichée une seule fois
  permet de rouvrir le compte en cas d'oubli. Pas de porte dérobée, pas de question secrète,
  aucune clé connue de l'éditeur.
- Les évaluations sont chiffrées par une **clé de données aléatoire** (DEK) enveloppée deux fois :
  changer le mot de passe ou renouveler la clé de récupération ne réécrit pas les données.
- Le lanceur `lanceur.bat` existe parce que le double-clic sur `dist/index.html` (`file://`) est
  bloqué par les navigateurs : un petit serveur local Node sert le build sur `localhost`.
- L'export JSON est **en clair** (documenté comme tel) ; le stockage local reste chiffré.
- Pas de secret dans le code ; aucune variable d'environnement n'est nécessaire.
- Les documents (CGU, guide, aide-mémoire) sont des **données** dans `src/data/documents.js`,
  pas des PDF : ils restent disponibles hors ligne et se mettent à jour avec l'outil.

## Prochaines étapes recommandées

1. Faire valider la grille, les poids et les formules par l'ANAMED avant toute utilisation officielle.
2. Faire valider par l'ANAMED les formules `T_` reprises du classeur (seuils, dénominateurs,
   arrondis) sur un cas réel de CDR.
3. Produire un export `.xlsx` conforme au classeur ANAMED.
4. Ajouter les graphiques du tableau de bord.
5. Traduire en lingala, puis étendre les documents officiels au swahili.
6. Pousser le dépôt local sur un dépôt distant, ajouter une CI (tests + build), puis déployer
   sur Render.
7. Faire tester l'outil par un évaluateur ANAMED sur un poste réel, puis corriger.

## Avertissement

L'outil reproduit fidèlement la structure et les formules de la grille v2.4 telles
qu'extraites du classeur, mais **il n'a pas été validé par l'ANAMED**. Aucune évaluation
officielle ne doit être produite avec cette application avant cette validation.
