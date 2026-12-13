# Évaluation des CDR – ANAMED (grille v2.4)

Application web d'évaluation des Centrales de Distribution Régionales (CDR) de la RDC,
fondée sur la **Grille d'évaluation CDR v2.4 (octobre 2026)** de l'ANAMED, élaborée avec
l'appui technique et financier du PNUD.

Outil **hors ligne**, **chiffré** et **protégé par un compte local** : aucune donnée
d'évaluation ne quitte le poste de travail. Une **clé de récupération** remise à la création du
compte permet de retrouver l'accès en cas d'oubli du mot de passe.

## Contenu

- **136 critères** répartis sur 9 composantes : REG (15), RH (13), ENT (41), DIST (17),
  INU (5), SIGL (9), SUR (18), IMAT (6), FIN (12) — **443 points** au total.
- **22 CDR** et **25 provinces** couvertes (Maï-Ndombe n'a pas de CDR rattachée), avec
  contrôle de cohérence CDR / province / DPS.
- Trois types de critères : `Q` (Oui / Partiel / Non / NA), `N` (numérateur / dénominateur),
  `A` (facteur **calculé automatiquement** depuis les onglets `T_`, avec `NA` possible).
- **Score global pondéré officiel** : Σ(poids × score composante) / Σ(poids des composantes évaluées),
  avec les poids validés par l'ANAMED le 21/10/2026 (REG 10 %, RH 10 %, ENT 20 %, DIST 15 %,
  INU 5 %, SIGL 10 %, SUR 5 %, IMAT 15 %, FIN 10 %). Un critère `NA` sort du calcul.
- Catégories : Excellent ≥ 90 %, Bon 80–89 %, Assez bon 60–79 %, Médiocre < 60 %.
- **Tableau de bord** par composante, **critères faibles** (facteur < 0,5) et
  **plan d'amélioration** généré automatiquement.
- **Tableaux `T_` intégrés** : les 8 onglets du classeur (organes statutaires, délais de
  livraison, quantités livrées, traçabilité des sorties, pertes de stock, archivage,
  indicateurs IMAT, gestion financière) se saisissent dans l'application. Les formules
  officielles y sont reproduites et alimentent les critères de type `A` : plus aucun facteur
  n'est saisi à la main. Une donnée manquante laisse le critère « non renseigné » au lieu de
  le noter 0.
- **Export CSV** (`X_Export_base`) et **sauvegarde / restauration JSON** (les tableaux `T_`
  sont inclus dans la sauvegarde).
- **Documents intégrés et disponibles hors ligne** : conditions d'utilisation, guide
  d'utilisation, aide-mémoire de l'évaluateur, à propos et crédits.
- Interface **français / anglais / swahili** (le référentiel des critères reste en français,
  langue de la grille officielle ; lingala prévu). Les documents officiels restent FR / EN et
  s'affichent en français en mode swahili, comme indiqué dans l'application.
- **Mode hors ligne** après la première visite (service worker).
- **PWA installable** : manifeste avec icônes 192/512 (+ maskable) et icône tactile Apple ; sur Chrome/Android, l'application peut être installée depuis le menu du navigateur (« Installer l'application ») et se lance alors en plein écran, sans barre d'adresse. Le service worker précache l'icône et le manifeste pour fonctionner hors ligne dès la première installation. Icônes régénérables avec `python scripts/generate-pwa-icons.py` (Pillow) depuis `LOGO ANAMED jpeg.jpg`.

## Compte local et chiffrement

L'application n'a **aucun serveur** : le compte et les données vivent dans le navigateur du poste.

| Élément | Choix technique |
|---|---|
| Empreinte du mot de passe | PBKDF2-SHA256, 210 000 itérations, sel aléatoire de 16 octets |
| Clé de chiffrement | clé de données aléatoire de 32 octets (DEK), **jamais stockée en clair** |
| Enveloppes de la DEK | deux enveloppes AES-256-GCM : une dérivée du mot de passe, une dérivée de la clé de récupération |
| Chiffrement des données | AES-256-GCM, IV aléatoire par écriture, données associées `cdr-eval-v2.4` |
| Mot de passe | **jamais enregistré**, ni en clair, ni haché réversible ; conservé seulement en mémoire le temps de la session |
| Clé de récupération | 24 caractères (format `XXXXXX-XXXXXX-XXXXXX-XXXXXX`), affichée **une seule fois**, jamais stockée |
| Changement de mot de passe | ré-enveloppe la même DEK : les évaluations restent lisibles, la clé de récupération reste valable |
| Renouvellement de clé | nouvelle clé, même DEK ; l'ancienne cesse immédiatement de fonctionner |
| Verrouillage | 5 tentatives erronées → blocage 5 minutes ; 15 minutes d'inactivité → verrouillage |
| Journal local | création du compte, connexions, échecs, verrouillages, changements de mot de passe, récupérations, exports, imports, réinitialisation |

Conséquences à assumer :

- **Mot de passe et clé de récupération perdus ensemble = données définitivement illisibles.**
  Aucune récupération n'est possible, ni par l'ANAMED, ni par le développeur. La clé n'est
  affichée qu'une fois : elle doit être notée hors du poste.
- La clé de récupération ne remplace pas une **sauvegarde JSON** : elle rouvre le compte, elle ne
  sauvegarde pas les évaluations.
- Les données sont protégées **au repos** (fichier de stockage local) et par le verrouillage
  de session. Elles ne sont pas protégées contre une personne qui contrôle physiquement le
  poste, le navigateur ou le système d'exploitation (keylogger, profil compromis).
- L'authentification est **locale au poste** : il n'y a pas de gestion multi-utilisateurs
  centralisée ni de révocation à distance.

### Robustesse des entrées

- Import JSON **limité à 5 Mo** et normalisé champ par champ (types, bornes, longueurs) : un
  fichier piégé ne peut ni casser l'interface ni modifier le barème.
- Plan d'amélioration borné à **500 lignes**, observations tronquées à 5 000 caractères.
- Injection de formules neutralisée dans l'export CSV.

Le détail des mesures et la procédure en cas d'incident figurent dans [`SECURITE.md`](SECURITE.md),
qui contient aussi le **rapport d'audit du 29 octobre 2026**.

## Démarrage sur un poste Windows (utilisateur)

1. Installer **Node.js 20 ou plus récent** (https://nodejs.org/fr/download).
2. Double-cliquer sur **`lanceur.bat`** à la racine du dossier.
3. Le lanceur installe les composants au premier démarrage, reconstruit l'application, démarre un
   petit serveur local et ouvre le navigateur sur `http://localhost:4173/`.
4. Laisser la fenêtre noire ouverte pendant l'utilisation ; la fermer (ou `Ctrl+C`) arrête
   l'application.

Ne pas ouvrir `dist/index.html` par double-clic : le navigateur bloque alors les modules
JavaScript et la page reste blanche. C'est la raison d'être du lanceur.

## Développement

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # génère dist/
npm run preview  # sert dist/ en local
npm test         # 168 tests Vitest (7 fichiers)
```

Le chiffrement utilise l'API Web Crypto : elle n'est disponible qu'en **HTTPS** ou sur
`localhost`. Ouvert en `file://`, le portail affiche un message explicite et bloque la création
de compte.

### Vérifications réellement effectuées

- `npm test` : **162 tests réussis** (6 fichiers) — moteur de calcul, normalisation des
  sauvegardes, anti-injection CSV, primitives cryptographiques, compte / verrouillage / journal,
  clé de récupération (format, récupération, refus d'une mauvaise clé, renouvellement, migration
  v1 → v2, absence de secret en clair), clé de récupération d'organisation (format, enveloppe,
  refus, verrouillage, renouvellement), structure FR / EN / SW des documents et des libellés,
  formules des 8 onglets `T_` (dont dates invalides, lignes réordonnées, données manquantes) et
  normalisation des tableaux importés.
- `npm run build` : **30 modules**, JS 442,18 kB (gzip 133,43 kB), CSS 13,14 kB (gzip 3,63 kB).
- `npm audit` : **0 vulnérabilité**.
- Parcours vérifié dans un navigateur réel (Chromium, build de production servi par `lanceur.bat`,
  **0 erreur en console**) : création de compte → clé de récupération et clé d'organisation
  affichées une seule fois → stockage chiffré `version: 2` sans clé ni mot de passe en clair →
  changement de mot de passe depuis « Sécurité » → verrouillage → récupération avec la clé en
  minuscules et sans tirets → nouvelle clé remise → données toujours lisibles → ancien mot de
  passe refusé. Vérifications antérieures : saisie d'un critère et calcul du score, export/import
  JSON (fichier étranger rejeté sans modification, sauvegarde valide restaurée), verrouillage
  manuel, blocage après 5 échecs, changement de langue, ouverture des documents.
- **Tableaux `T_` vérifiés dans le navigateur** (build de production) : facteurs `REG_05` /
  `REG_06` / `REG_13` / `REG_14` = 1, `REG_07` / `REG_15` = 0,5 ; `NA` sur `REG_07` fait passer
  REG de 83 % à 93 % et le retire du dénominateur ; lien « Ouvrir le tableau » vers la bonne
  feuille ; `T_DELAI` (CDR → ZS, 4 jours) → `DIST_06` = 1 ; `T_ARCHIV` (8 oui / 1 non) →
  `SIGL_09` = 0,89 ; `T_FIN` (CA +20 %) → `FIN_06` = 1, `FIN_07` / `FIN_08` = 1, `FIN_11` = 0 ;
  bascule en swahili sur la navigation, les sous-onglets et les tableaux ; verrouillage puis
  rechargement complet conservant les données et la langue ; export JSON contenant les 8
  tableaux ; import du fichier exporté restaurant une valeur modifiée (15 → 16).
- **Lanceur vérifié** : `lanceur.bat` reconstruit l'application puis répond **HTTP 200** sur
  `http://localhost:4173/`.
- **Non vérifié** : Lighthouse non relancé après l'ajout de la clé de récupération et des
  tableaux `T_` (le 100/100/100 date d'un build précédent) ; l'expiration réelle des 15 minutes
  d'inactivité (délai simulé, pas attendu) ; l'ouverture en `file://` dans le navigateur intégré
  (URL `file://` refusée par l'outil) ; le comportement sur Safari et Firefox ; l'usage sur un
  poste ANAMED réel ; la conformité des formules `T_` à un cas réel validé par l'ANAMED.

## Déploiement

Le fichier `render.yaml` décrit un **site statique Render** :

- build : `npm ci && npm run build`
- publication : `./dist`
- réécriture SPA vers `index.html`, en-têtes de sécurité (CSP, `X-Frame-Options: DENY`,
  `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP) et cache des assets.

Sur Render : *New → Blueprint*, pointer le dépôt, Render lit `render.yaml`. Le déploiement n'a
**pas encore été réalisé**.

## Structure

```
lanceur.bat              lanceur Windows : build + serveur local + ouverture du navigateur
serveur.mjs              serveur statique local (Node natif, 127.0.0.1, en-têtes de sécurité)
index.html               point d'entrée Vite + messages de secours (file://, échec de chargement)
vite.config.js           base relative, outDir dist, sans sourcemap
public/manifest.json     manifeste PWA (icônes 192/512 + maskable)
public/icons/            icônes PWA générées (script scripts/generate-pwa-icons.py)
public/sw.js             service worker (hors ligne, cache cdr-eval-v2.4.6)
public/img/anamed.png    logo ANAMED
public/robots.txt        indexation interdite (outil interne)
src/main.jsx             amorçage React + enregistrement du service worker (prod)
src/App.jsx              porte d'authentification, session, verrouillage d'inactivité, langue
src/Evaluateur.jsx       application : identification, grille, tableaux T_, tableau de bord, plan, documents
src/components/Portail.jsx    création de compte / connexion / récupération par clé
src/components/Securite.jsx   changement de mot de passe / renouvellement de la clé
src/components/Documents.jsx  CGU, guide, aide-mémoire, à propos
src/components/Tableaux.jsx   saisie des 8 onglets T_ et facteurs calculés
src/index.css            styles
src/data/grille.js       136 critères + 9 composantes et leurs poids
src/data/referentiel.js  22 CDR, couverture provinces / DPS / zones de santé
src/data/documents.js    contenu des documents + crédits
src/data/libelles.js     libellés d'interface FR / EN / SW
src/lib/score.js         moteur de calcul pur
src/lib/tableaux.js      formules officielles des 8 onglets T_ + normalisation
src/lib/sauvegarde.js    normalisation des sauvegardes + anti-injection CSV
src/lib/crypto.js        PBKDF2 / AES-GCM (Web Crypto uniquement)
src/lib/compte.js        compte v2 (DEK enveloppée), récupération, verrouillage, coffre, journal
```

Clés de stockage local : `cdr-eval-v2.4:compte`, `:donnees` (chiffré), `:journal`,
`:tentatives`, `:lang`.

## Crédits

- **Conception** : Marc BASUA — +243 892 557 227 — basuamarc.mba@gmail.com
- **Développement** : Daudet MUTOMBO — +243 808 848 844 — daudetmutombo@gmail.com
- **Institution** : Agence nationale du médicament (ANAMED), avec l'appui technique et
  financier du PNUD.

## Limites connues (état réel, non masqué)

- Les formules `T_` reproduisent celles du classeur ANAMED, mais elles **n'ont pas été validées
  sur un cas réel par l'ANAMED** : un contrôle sur une CDR évaluée reste nécessaire.
- L'export est un **CSV** compatible tableur, pas un `.xlsx` au format exact du classeur ANAMED.
- Le module partenaire PNUD (cadre de 125 points) et les recommandations suivies ne sont pas
  encore développés.
- Traduction **lingala** non commencée (FR / EN / SW disponibles) ; les documents officiels
  (CGU, guide, aide-mémoire) ne sont pas encore traduits en swahili et s'affichent en français.
- L'authentification est locale au poste, sans annuaire d'utilisateurs ni révocation distante.
- Aucun test de bout en bout automatisé (Playwright) : les 162 tests Vitest couvrent le calcul,
  les sauvegardes, la cryptographie, le compte et les tableaux `T_` ; le parcours complet a été
  vérifié à la main dans le navigateur.
- Le déploiement Render n'a pas été réalisé (le service n'existe pas encore).
- L'outil n'a **pas été validé par l'ANAMED** : aucune évaluation officielle ne doit être
  produite avant cette validation.

## Source des données

Les données proviennent de `Grille_evaluation_CDR_v2.4 (1).xlsx` (dossier source `JP LELO`).
L'extraction complète est conservée dans `output_sheets.txt`. Toute modification de la grille
doit être validée par l'ANAMED et donner lieu à une nouvelle version numérotée.
