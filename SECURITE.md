# Sécurité de l'outil d'évaluation CDR (ANAMED)

> Version de l'outil : **1.0.0** — grille v2.4, octobre 2026.
> Dernière mise à jour de ce document : **30 octobre 2026**.
> Ce document décrit ce qui est réellement implémenté et vérifié. Ce qui ne l'est pas est
> écrit noir sur blanc, sans formulation rassurante.

## 1. Objet et périmètre

L'outil est une **application web statique** : aucun serveur applicatif, aucune base de
données distante, aucune API externe. Tout s'exécute dans le navigateur du poste de travail.

En conséquence :

- il n'y a **pas de compte utilisateur centralisé**, pas d'annuaire, pas de révocation à distance ;
- il n'y a **pas de données d'évaluation transmises sur le réseau** ;
- la sécurité repose sur trois piliers : le **compte local**, le **chiffrement au repos** et
  les **défenses du navigateur**.

## 2. Modèle de menaces

### Ce que l'outil protège réellement

| Menace | Protection |
|---|---|
| Quelqu'un ouvre le poste et clique sur l'application | Écran de connexion ; les données restent chiffrées sans le mot de passe |
| Copie du profil navigateur ou du dossier de stockage local | Contenu chiffré AES-256-GCM ; la clé de données n'existe que sous forme enveloppée par le mot de passe et par la clé de récupération |
| Altération du fichier de données (modification, corruption) | AES-GCM authentifié : toute altération fait échouer le déchiffrement, l'application bloque l'écriture automatique |
| Vol du poste, session laissée ouverte | Verrouillage manuel + verrouillage automatique après 15 minutes d'inactivité |
| Essais de mots de passe au clavier | 5 tentatives → blocage 5 minutes |
| Mot de passe oublié | Clé de récupération remise à la création du compte, affichée une seule fois, qui permet de rouvrir l'accès et d'imposer un nouveau mot de passe |
| Injection de formules dans un tableur à partir d'un export CSV | Neutralisation des cellules commençant par `=`, `+`, `-`, `@`, tabulation ou retour chariot |
| Fichier de sauvegarde piégé ou corrompu | Normalisation défensive : codes inconnus ignorés, valeurs hors bornes rejetées, texte tronqué, fichier non reconnu refusé sans rien modifier |
| Fuite de secret dans le code source | Aucune clé d'API, aucun mot de passe, aucun jeton dans le dépôt ; aucune variable d'environnement nécessaire |

### Ce que l'outil ne protège pas

- **Un poste compromis** : logiciel espion, keylogger, extension de navigateur malveillante,
  session d'administration à distance. Un mot de passe saisi au clavier peut être capturé.
- **Une personne qui administre le navigateur ou le système** : elle peut lire le stockage,
  effacer le compteur de tentatives, ou modifier le code de l'application.
- **Un mot de passe faible ou réutilisé** : la politique impose 10 caractères et deux familles
  de caractères, mais ne peut pas empêcher la réutilisation d'un mot de passe déjà compromis ailleurs.
- **La perte simultanée du mot de passe et de la clé de récupération** : elle est **définitive**.
  Il n'existe aucune porte dérobée, aucune question secrète, aucun recours administrateur. La clé
  de récupération est le seul filet de sécurité, et elle n'est affichée qu'une fois.
- **Une clé de récupération mal conservée** : si elle est notée sur le poste lui-même ou dans un
  fichier non protégé, elle annule une partie du bénéfice du chiffrement pour qui accède au poste.
- **Un export JSON mal conservé** : la sauvegarde exportée est un fichier **en clair**
  (voir §9).

## 3. Compte local, authentification et clé de récupération

Depuis la version 2 du format de compte (octobre 2026), les données ne sont plus chiffrées
directement par une clé dérivée du mot de passe. Une **clé de données aléatoire** (DEK, 32 octets)
chiffre les évaluations ; cette DEK est **enveloppée deux fois** : par une clé dérivée du mot de
passe et par une clé dérivée de la clé de récupération. Conséquence : changer le mot de passe ou
renouveler la clé de récupération ne réécrit aucune évaluation.

| Paramètre | Valeur implémentée |
|---|---|
| Algorithme | PBKDF2-HMAC-SHA256 (Web Crypto) |
| Itérations | **210 000** (recommandation OWASP) pour le mot de passe et pour la clé de récupération |
| Sel | 16 octets aléatoires, **distinct** pour le mot de passe et pour la clé de récupération |
| Sortie dérivée | 64 octets : 32 octets d'empreinte de vérification + 32 octets de clé d'enveloppement (KEK) |
| Empreintes stockées | base64 dans `cdr-eval-v2.4:compte`, avec sel et nombre d'itérations |
| Clé de données (DEK) | 32 octets aléatoires (`crypto.getRandomValues`), **jamais stockée en clair** |
| Enveloppes | AES-256-GCM, IV aléatoire, AAD distinctes `…:dek:motdepasse` et `…:dek:recuperation` |
| Comparaison | **en temps constant** (`egalConstant`) |
| Mot de passe | **jamais stocké**, ni en clair, ni réversible ; conservé en mémoire le temps de la session |
| Clé de récupération | 24 caractères base32 Crockford (sans I, L, O, U), affichée **une seule fois** au format `XXXXXX-XXXXXX-XXXXXX-XXXXXX` ; **jamais stockée**, seule son empreinte PBKDF2 salée l'est |
| Changement de mot de passe | ré-enveloppe la même DEK ; la clé de récupération reste valable |
| Renouvellement de la clé | ré-enveloppe la même DEK avec une nouvelle clé ; l'ancienne cesse immédiatement de fonctionner |
| Récupération | exige la clé de récupération, impose un nouveau mot de passe et remet une **nouvelle** clé de récupération |
| Clé d'organisation | clé aléatoire (même format, sans I/L/O/U) enveloppant la DEK avec l'AAD `…:dek:organisation`, générée à la création, remise **une seule fois** à l'ANAMED ; **jamais stockée** ; renouvelable depuis « Sécurité » avec le mot de passe actuel ; invalidée par un renouvellement |
| Ouverture par organisation | `ouvrirParOrganisation` vérifie la clé, déchiffre la DEK et ouvre la session complète ; le mot de passe de l'évaluateur n'est pas modifié |
| Identifiant | 2 à 60 caractères, caractères de contrôle interdits, tronqué à 60 |
| Politique | ≥ 10 caractères, ≥ 2 familles de caractères, mots banals refusés (`motdepasse`, `password`, `admin`, `anamed`…) |
| Création | une seule fois par poste ; impossible de créer un second compte sans réinitialiser |
| Migration | un compte v1 (clé dérivée du mot de passe) est migré à la première connexion réussie : la clé existante devient la DEK, une clé de récupération est générée et affichée une seule fois |

La clé de récupération ne permet **pas** de lire les évaluations sans le nouveau mot de passe :
elle sert à rouvrir le compte, puis l'application impose un nouveau mot de passe et ré-enveloppe
la DEK. Elle ne remplace pas une sauvegarde JSON et ne protège pas contre un poste compromis.

Depuis la version 2.4.5, le compte peut porter une **clé de récupération d'organisation** :
une clé aléatoire générée à la création (ou lors d'un renouvellement depuis « Sécurité »),
remise à l'ANAMED et conservée hors du poste. Elle enveloppe la même DEK avec une troisième
enveloppe (`…:dek:organisation`). Elle permet à l'organisation de rouvrir le compte en cas de
problème, sans changer le mot de passe de l'évaluateur ni réécrire les évaluations. Elle ne
s'ouvre que via un accès administrateur discret sur l'écran de connexion (séquence réservée) ou
via le renouvellement côté « Sécurité » ; tout échec est journalisé et partage le compteur de
tentatives avec le mot de passe et la clé personnelle. Cette clé n'est **pas** un mot de passe
codé en dur : elle est aléatoire, unique et conservée hors du poste.

Limite assumée : le compteur d'échecs et le verrouillage sont stockés **côté client**
(`cdr-eval-v2.4:tentatives`). Une personne qui a la main sur le navigateur peut effacer cette
clé et recommencer. Le blocage protège contre les essais opportunistes, pas contre un attaquant
qui contrôle le poste. Sans serveur, il n'existe pas de limitation côté serveur. Le même compteur
s'applique aux essais de clé de récupération.

## 4. Chiffrement des données

| Paramètre | Valeur implémentée |
|---|---|
| Algorithme | AES-256-GCM (confidentialité + intégrité) |
| Clé | clé de données aléatoire de 32 octets (DEK), importée en `CryptoKey` non extractible ; seule sa version enveloppée est stockée |
| Enveloppes de la DEK | AES-256-GCM avec KEK dérivées par PBKDF2 (mot de passe / clé de récupération), IV aléatoires |
| IV des données | 12 octets aléatoires, **nouveau à chaque écriture** |
| Données associées (AAD) | `cdr-eval-v2.4` pour les données ; contextes distincts pour les deux enveloppes de la DEK |
| Format stocké | `{ v: 1, iv: "<base64>", data: "<base64>" }` dans `cdr-eval-v2.4:donnees` |
| Clé en mémoire | abandonnée au verrouillage (l'état de session est détruit) |

Le contenu chiffré couvre l'identification, les réponses aux 136 critères, les observations et
le plan d'amélioration. **Aucune donnée d'évaluation n'est écrite en clair** dans le stockage :
vérifié dans le navigateur (recherche des chaînes `CAAMEKI`, `Kongo Central`, `Oui`, du champ
« évaluateur principal » et du mot de passe dans l'ensemble du `localStorage` → aucune occurrence).

Seule exception, assumée : l'**identifiant du compte** (nom saisi à la création) est stocké en
clair dans `cdr-eval-v2.4:compte`, pour afficher « Connecté : … » et alimenter le journal. Ce
n'est pas une donnée d'évaluation ; il est visible par quiconque ouvre les outils de
développement du navigateur.

Si le contenu est altéré ou si la clé ne correspond pas, le déchiffrement échoue. L'application
affiche alors un écran bloquant, **suspend l'enregistrement automatique** (pour ne pas écraser
une sauvegarde récupérable) et propose soit d'importer une sauvegarde JSON, soit d'effacer
définitivement les données locales.

## 5. Verrouillage de session

- Verrouillage **manuel** par le bouton « Verrouiller ».
- Verrouillage **automatique** après 15 minutes sans activité (souris, clavier, tactile, défilement).
- Au verrouillage, la clé AES est perdue : il faut ressaisir le mot de passe.
- Les données restent chiffrées pendant toute la durée de la session ; le verrouillage protège
  l'accès à l'écran, pas le fichier (déjà chiffré).

## 6. Journal d'audit local

Fichier `cdr-eval-v2.4:journal`, 200 entrées maximum, horodatées en UTC. Actions tracées :
`creation_compte`, `connexion_reussie`, `connexion_echouee`, `connexion_organisation`,
`connexion_organisation_echouee`, `verrouillage_temporaire`,
`verrouillage_manuel`, `verrouillage_inactivite`, `changement_mot_de_passe`,
`renouvellement_cle_recuperation`, `generation_cle_organisation`, `recuperation_compte`,
`migration_compte_v2`, `export_csv`,
`export_json`, `import_sauvegarde`, `migration_sauvegarde`, `effacement_donnees`,
`reinitialisation_locale`.

Limites : le journal est **local, non signé et modifiable** par quiconque a accès au stockage.
Il sert au diagnostic et à la traçabilité de bonne foi, pas de preuve opposable. Il ne contient
aucune donnée d'évaluation, seulement le code CDR et le type d'action.

## 7. Validation des entrées et robustesse

- **Import JSON** : refus si le fichier n'est pas un objet, s'il ne contient ni `ident` ni
  `reponses`, ou si la normalisation échoue → message explicite, **aucune donnée modifiée**.
  Vérifié dans le navigateur avec un fichier étranger (`{"foo":1}`).
- **Normalisation** (`src/lib/sauvegarde.js`) : codes de critères inconnus supprimés, réponses
  limitées à `Oui` / `Partiel` / `Non` / `NA`, nombres bornés et finis, textes tronqués à
  5 000 caractères, plan d'amélioration borné.
- **Export CSV** : neutralisation de l'injection de formules, BOM UTF-8, séparateur `;`.
- **Champs de saisie** : bornes `min` / `max` sur les nombres (population, capacité, taux
  d'occupation 0–100, score précédent 0–100, facteur 0–1), `maxLength` sur l'identifiant.
- **Erreurs** : messages génériques, aucun détail technique exposé à l'utilisateur.

## 8. Sécurité de la diffusion

- **Aucune ressource externe** : pas de police distante, pas de CDN, pas de script tiers.
- **Content-Security-Policy** : `default-src 'self'`, `script-src 'self'` complété par
  l'empreinte SHA-256 du seul script en ligne (`index.html`, filet de sécurité), `object-src 'none'`,
  `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `worker-src 'self'`.
  `style-src` autorise `'unsafe-inline'` uniquement parce que React pose des styles en ligne
  (largeur des barres de progression) ; aucun script en ligne non empreinté n'est autorisé.
  La même politique est appliquée par `serveur.mjs` (lanceur local), qui recalcule l'empreinte
  à chaque démarrage ; `render.yaml` la contient en dur.
- **Autres en-têtes** : `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy: geolocation=(), camera=(), microphone=()`,
  `Cross-Origin-Opener-Policy: same-origin` — appliqués par `serveur.mjs` et par `render.yaml`.
- **Lanceur local** (`lanceur.bat` + `serveur.mjs`) : serveur Node sans dépendance, lié à
  `127.0.0.1` uniquement (non joignable depuis le réseau), chemins résolus et vérifiés pour
  rester dans `dist/` (remontée `../` refusée), méthodes limitées à `GET` / `HEAD`,
  `index.html` en `no-store`, assets hachés en cache long. Il sert à éviter l'ouverture en
  `file://`, où les modules JavaScript sont bloqués par le navigateur.
- **Indexation** : `public/robots.txt` interdit tout crawl ; l'outil est interne.
- **Dépendances** : React, React DOM, Vite, Vitest uniquement. `npm audit` → **0 vulnérabilité**
  au 30/10/2026. Aucun paquet ajouté pour la cryptographie : l'API Web Crypto native est utilisée.
- **Limite de la base relative** : le build utilise `base: './'` pour fonctionner aussi bien à la
  racine d'un site que dans un sous-dossier ou via le lanceur. En contrepartie, une URL profonde
  (`/autre/chemin`) renverrait `index.html` avec des assets résolus au mauvais endroit. L'outil
  n'ayant aucun routeur, ce cas ne se produit pas dans l'usage normal ; il est signalé ici.

## 9. Sauvegardes et données personnelles

**Point critique à connaître :** l'export « Sauvegarde JSON » produit un fichier **en clair**
(identification, réponses, observations). Il doit être :

- conservé sur un support maîtrisé (poste chiffré, serveur ANAMED à accès restreint) ;
- **jamais** envoyé par messagerie non chiffrée ni déposé sur un espace public ;
- supprimé lorsqu'il n'est plus nécessaire.

Le stockage local, lui, reste chiffré. La sauvegarde JSON sert de secours en cas de changement de
poste ou de perte du compte ; elle ne bénéficie pas du chiffrement de l'application. La clé de
récupération, elle, ne sauvegarde **pas** les évaluations : elle rouvre seulement le compte local
et permet d'imposer un nouveau mot de passe. Une clé de récupération ne remplace donc jamais une
sauvegarde JSON.

Données traitées : nom de l'évaluateur, CDR et province évaluées, réponses et observations,
indicateurs d'identification (population, capacité, taux d'occupation). Pas de données de
santé individuelles, pas de données de patients. Minimisation : seuls les champs nécessaires à
l'évaluation sont demandés, et tous les champs facultatifs peuvent rester vides.

## 10. Politique d'accès recommandée

1. Un **poste nominatif** par évaluateur, ou un poste partagé avec des **sessions système
   distinctes** (le stockage local est propre au profil du navigateur).
2. Un **mot de passe unique**, d'au moins 12 caractères, non réutilisé sur un autre service.
3. **Verrouillage manuel** dès que l'évaluateur quitte le poste.
4. **Clé de récupération** notée hors du poste (gestionnaire de mots de passe ou coffre), et
   renouvelée depuis le bouton « Sécurité » si elle a pu être vue ou perdue.
5. **Clé de récupération d'organisation** remise à l'ANAMED, conservée hors du poste et renouvelée
   depuis « Sécurité » si elle a pu être vue ou perdue. Elle permet d'ouvrir le compte en cas de
   problème, sans toucher au mot de passe de l'évaluateur.
6. **Export JSON** après chaque mission, conservé selon la règle du §9.
7. **Pas de compte partagé** : l'identifiant saisi apparaît dans le journal local.
8. Mise à jour du navigateur et du système d'exploitation à jour.

## 11. Procédure en cas d'incident

| Situation | Conduite à tenir |
|---|---|
| **Mot de passe oublié** | Cliquer sur « Mot de passe oublié ? Utiliser la clé de récupération », saisir la clé notée à la création, choisir un nouveau mot de passe. Une nouvelle clé est remise : la noter. Si la clé est perdue aussi, les données locales sont définitivement illisibles ; restaurer la dernière sauvegarde JSON après réinitialisation. |
| **Poste perdu ou volé** | Considérer les données locales comme compromises uniquement si le mot de passe ou la clé de récupération sont faibles, connus ou notés sur le poste. Le contenu reste chiffré. Changer le mot de passe des autres services où il aurait été réutilisé. Prévenir l'ANAMED. |
| **Mot de passe soupçonné compromis** | Ouvrir « Sécurité » et changer le mot de passe (les données restent lisibles). Renouveler ensuite la clé de récupération : l'ancienne cesse de fonctionner. Exporter une sauvegarde JSON si un doute subsiste. |
| **Clé de récupération perdue ou vue** | Ouvrir « Sécurité » → « Renouveler la clé de récupération » (le mot de passe actuel est exigé). Noter la nouvelle clé hors du poste. |
| **Clé de récupération d'organisation perdue ou vue** | Ouvrir « Sécurité » → « Clé d'organisation (ANAMED) » et renouveler (le mot de passe actuel est exigé) : la nouvelle clé doit être remise à l'ANAMED. L'ancienne cesse immédiatement de fonctionner. |
| **Données locales illisibles** (écran « Données locales illisibles ») | Ne pas effacer tout de suite : tenter d'abord l'import d'une sauvegarde JSON. N'effacer qu'en dernier recours, l'action est irréversible. |
| **Fichier de sauvegarde suspect** | Ne pas l'importer sur un poste de production. L'outil le refuse s'il n'est pas reconnu, mais un fichier valide peut contenir des valeurs falsifiées : contrôler les scores obtenus. |
| **Fuite d'un export JSON** | Le fichier est en clair : traiter l'incident comme une fuite de données. Informer l'ANAMED, retirer le fichier, évaluer l'exposition. |

## 12. Vérifications réalisées (et non réalisées)

**Réalisées le 30 octobre 2026 :**

- **162 tests automatisés réussis** (Vitest, 6 fichiers), dont 45 sur le compte :
  dérivation PBKDF2, sel unique, mauvais mot de passe rejeté, altération du chiffré détectée,
  verrouillage et journal, format de la clé de récupération (24 caractères Crockford, sans
  I/L/O/U), normalisation de la saisie (minuscules, tirets, caractères ambigus), récupération
  avec la bonne clé, refus d'une clé incorrecte ou incomplète, refus d'un nouveau mot de passe
  faible, invalidation de l'ancienne clé et de l'ancien mot de passe, changement de mot de passe
  sans perte de données ni de clé, renouvellement de clé, migration d'un compte v1 → v2,
  vérification qu'aucune clé ni mot de passe n'apparaît en clair dans le stockage.
  La couverture dédiée porte aussi sur la clé de récupération d'organisation : format identique,
  enveloppe de la DEK, refus d'une clé incorrecte ou incomplète, verrouillage partagé, renouvellement
  et conservation lors d'un changement de mot de passe.
  Les autres tests couvrent le barème, les types N et A, la pondération, les catégories,
  l'intégrité des données, la normalisation des sauvegardes, l'anti-injection CSV, les formules
  des 8 onglets `T_` (dates invalides, lignes réordonnées, données manquantes) et la
  normalisation des tableaux importés.
- Vérification dans un navigateur réel (Chromium, build de production servi par `lanceur.bat`,
  **0 erreur en console** du début à la fin) :
  - création du compte → clé de récupération affichée **une seule fois**
    (`FMHCHC-12K563-KYARPB-CT5VA3`) ; `localStorage` inspecté : compte `version: 2`,
    enveloppes présentes, **ni la clé ni le mot de passe n'y figurent** ;
  - case « J'ai noté » obligatoire avant « Continuer » ;
  - changement de mot de passe depuis « Sécurité » → ancien mot de passe refusé, nouveau accepté ;
  - verrouillage puis récupération avec la clé saisie **en minuscules et sans tirets** →
    nouvelle clé remise (`3TVC4W-B8HZN7-Q7KNH9-H5B2GA`), données toujours lisibles
    (aucun écran « Données locales illisibles »), ancien mot de passe refusé.
  - création du compte → **deux clés** affichées **une seule fois** : la clé de récupération
    personnelle et la clé de récupération d'organisation (remise à l'ANAMED) ; aucune n'est
    stockée en clair ;
  - accès administrateur discret (`Ctrl+Alt+Shift+A`) → saisie de la clé d'organisation →
    session complète ouverte, le mot de passe de l'évaluateur n'est pas modifié.
- Vérifications antérieures conservées : import d'un fichier étranger refusé sans modification ;
  fichier piégé neutralisé champ par champ ; fichier de 6 Mo refusé ; sauvegarde valide
  restaurée ; verrouillage manuel ; 5 échecs → blocage avec compte à rebours.
- **Tableaux `T_`** (build de production, Chromium) : facteurs calculés corrects sur
  `T_ORGANES`, `T_DELAI`, `T_ARCHIV` et `T_FIN` ; `NA` retire bien le critère du dénominateur ;
  export JSON contenant les 8 tableaux ; import du même fichier restaurant une valeur modifiée ;
  verrouillage et rechargement complet conservant les données et la langue ; 0 erreur en console.
- `npm audit` : 0 vulnérabilité.
- Lanceur : `lanceur.bat` reconstruit puis sert `http://localhost:4173/` (vérifié avec
  `JP_LELO_NO_OPEN=1`, réponse **HTTP 200**), `dist/index.html` référence bien `./assets/…`.

**Non réalisées — à ne pas présenter comme faites :**

- Lighthouse **non relancé** après l'ajout de la clé de récupération et des tableaux `T_` ; le
  score 100/100/100 date du build du 29/10/2026, avant ces changements ;
- ouverture en `file://` non testée dans le navigateur intégré (celui-ci refuse les URL `file://`) :
  le message de secours est du code classique, non exécuté ici ;
- attente réelle des 15 minutes d'inactivité (le délai a été simulé, pas attendu) ;
- test sur Safari et Firefox (seul Chromium a été utilisé) ;
- test d'intrusion externe indépendant ;
- revue de code par un tiers ;
- validation par l'ANAMED.

## 13. Risques résiduels acceptés

1. Sécurité **locale au poste**, sans annuaire ni révocation.
2. Compteur de tentatives **contournable** par effacement du stockage local.
3. Sauvegarde JSON **en clair**.
4. **Perte simultanée** du mot de passe et de la clé de récupération : définitive, sans porte
   dérobée. La clé n'est affichée qu'une fois ; sa conservation est de la responsabilité de
   l'évaluateur.
5. Clé de récupération **notée sur le poste** : elle affaiblit la protection contre une personne
   qui accède physiquement à la machine.
6. Facteurs de type `A` **calculés depuis les tableaux `T_`** : la qualité dépend des données de
   terrain saisies et les formules, reprises du classeur, n'ont pas encore été validées sur un
   cas réel par l'ANAMED.
7. Application **non validée par l'ANAMED** à ce stade.

## 14. Contacts

- **Conception** : Marc BASUA — +243 892 557 227 — basuamarc.mba@gmail.com
- **Développement** : Daudet MUTOMBO — +243 808 848 844 — daudetmutombo@gmail.com
- **Institution** : Agence nationale du médicament (ANAMED), avec l'appui technique et
  financier du PNUD.

## 15. Rapport d'audit du 29 octobre 2026

Audit **défensif** réalisé sur le code source et le build de production, selon la méthode du
skill `security-audit` (OWASP Top 10 appliqué à une application sans serveur).
Aucun test d'intrusion externe n'a été lancé.

### Constats

| ID | Constat | Gravité | Emplacement | État |
|---|---|---|---|---|
| A-01 | L'identification importée n'était pas normalisée champ par champ : un fichier JSON pouvait y placer un objet, un tableau ou une année hors bornes, et casser l'affichage | **Moyenne** | `src/lib/sauvegarde.js` | **Corrigé** |
| A-02 | Le plan d'amélioration importé n'était pas borné : 900 lignes acceptées, interface ralentie | Faible | `src/lib/sauvegarde.js` | **Corrigé** (500 lignes max) |
| A-03 | Taille du fichier de sauvegarde non contrôlée avant lecture complète en mémoire | Faible | `src/Evaluateur.jsx` | **Corrigé** (5 Mo max, message dédié) |
| A-04 | Les *sourcemaps* étaient publiées en production : tout le code source était servi | Faible | `vite.config.js` | **Corrigé** (`sourcemap: false`) |
| A-05 | Verrouillage après 5 échecs stocké côté client : contournable en effaçant le stockage | Moyenne | `src/lib/compte.js` | **Accepté** (pas de serveur) |
| A-06 | L'export « Sauvegarde JSON » est en clair | Moyenne | `src/Evaluateur.jsx` | **Accepté et documenté** (§9) |
| A-07 | L'identifiant du compte est stocké en clair (affichage « Connecté : … ») | Faible | `src/lib/compte.js` | **Accepté** |
| A-08 | Longueur du mot de passe non plafonnée (auto-déni de service possible en saisissant un mot de passe démesuré) | Faible | `src/components/Portail.jsx` | **Accepté** (aucun impact sur les autres postes) |
| A-09 | Première implémentation de la clé de récupération (commit `45e3a54`) : la clé était stockée **en clair** dans le compte et ne permettait pas de déchiffrer les données — sécurité illusoire | **Élevée** | `src/lib/compte.js` | **Corrigé** avant diffusion : modèle v2 (DEK enveloppée deux fois), clé jamais stockée, tests dédiés |
| A-10 | Ouverture par double-clic (`file://`) : `dist/index.html` utilisait des chemins absolus `/assets/…`, d'où une **page blanche** | Moyenne | `vite.config.js`, `index.html` | **Corrigé** : `base: './'`, message de secours explicite, lanceur local `lanceur.bat` + `serveur.mjs` |
| A-11 | Aucun mécanisme d'accès administrateur opérationnel en cas de perte de tous les accès | Faible | `src/lib/compte.js`, `src/components/Portail.jsx`, `src/components/Securite.jsx` | **Corrigé** (30/10/2026) : clé de récupération d'organisation générée à la création, enveloppant la DEK avec une troisième enveloppe ; accès discret par séquence réservée ; renouvellement depuis « Sécurité » |

### Contrôles sans constat

- **Injections** : aucune requête SQL, aucun shell, aucun `eval`, `new Function`, `innerHTML`,
  `document.write`. React échappe toutes les valeurs affichées.
- **Réseau** : aucun `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon` ; aucune ressource
  tierce. Vérifié par recherche dans `src/`.
- **Secrets** : aucun mot de passe, jeton ou clé d'API dans `src/` (hors valeur de test
  explicitement nommée dans `compte.test.js`). Aucun `.env` versionné.
- **XSS stocké** : les observations et le plan passent par React (échappement automatique) ;
  aucune insertion HTML brute.
- **CSV** : neutralisation des débuts de formule `=`, `+`, `-`, `@`, tabulation, retour chariot.
- **Cryptographie** : PBKDF2-SHA256 210 000 itérations, sels de 16 octets distincts, comparaison
  en temps constant, AES-256-GCM avec IV aléatoire et données associées. La clé de données est
  aléatoire et n'est stockée que sous forme enveloppée (mot de passe, clé personnelle et clé
  d'organisation) ; aucune clé ni aucun mot de passe n'apparaît en clair dans le stockage.
- **Dépendances** : `npm audit` → 0 vulnérabilité ; 3 dépendances d'exécution indirectes
  (React, React DOM), aucune bibliothèque cryptographique tierce.
- **En-têtes** : CSP restrictive, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`,
  `Permissions-Policy`, COOP — définis dans `render.yaml`.

### Vérifications des correctifs (navigateur, build de production)

Fichier piégé importé : `ident.cdr` = objet, `ident.evaluateur` = tableau, `annee` = 1300,
`periode` = "T3", `tauxOccup` = 140, réponse hors barème, observation de 9 000 caractères,
plan de 900 lignes. Résultat observé : application intacte, champs revenue aux valeurs par
défaut, observation tronquée à 5 000 caractères, plan ramené à 500 lignes, aucune erreur en
console. Fichier de 6 Mo : refusé avec le message dédié, aucune donnée modifiée.

### Les 3 actions prioritaires restantes

1. Faire valider la grille, les poids et les formules par l'ANAMED.
2. Décider de la politique de sauvegarde JSON (chiffrer l'export, ou imposer un support maîtrisé).
3. Si un usage multi-évaluateurs devient nécessaire, passer à une authentification serveur
   (comptes, révocation, journal centralisé) — l'actuel compte local ne le permet pas.

### Correctif A-09 — clé de récupération (détail)

La première version de la clé de récupération conservait la clé elle-même dans le compte local et
enveloppait les données avec une clé qui n'était pas celle utilisée à la création : la
récupération affichait une clé mais ne restaurait pas l'accès, et la clé stockée en clair rendait
le chiffrement contournable. Le module `src/lib/compte.js` a été réécrit selon le modèle v2 :

- clé de données aléatoire (DEK) unique, jamais stockée en clair ;
- DEK enveloppée par le mot de passe et par la clé de récupération, avec des AAD distinctes ;
- ni le mot de passe ni la clé de récupération ne sont stockés, seulement leurs empreintes
  PBKDF2 salées ;
- migration automatique des comptes v1 à la première connexion ;
- 45 tests dédiés, dont la vérification qu'aucune clé ni mot de passe n'apparaît en clair.

Vérifié dans le navigateur : récupération réelle avec une clé saisie en minuscules et sans tirets,
données toujours lisibles, ancienne clé et ancien mot de passe invalidés.
