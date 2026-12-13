// Contenu des documents de l'application : conditions d'utilisation, guide,
// aide-mémoire de l'évaluateur et crédits. Bilingue FR/EN.
//
// L'aide-mémoire reprend le document officiel ANAMED
// « Aide-mémoire de l'évaluateur – Outil CDR v2.4 » (octobre 2026).

export const VERSION_OUTIL = "2.4.0";
export const DATE_VERSION = "octobre 2026";

export const credits = {
  conception: {
    nom: "Marc BASUA",
    qualite: { fr: "Pharmacien – ANAMED, point focal de l'outil", en: "Pharmacist – ANAMED, tool focal point" },
    tel: "+243 892 557 227",
    email: "basuamarc.mba@gmail.com",
  },
  developpement: {
    nom: "Daudet MUTOMBO",
    qualite: { fr: "Développement de l'application", en: "Application development" },
    tel: "+243 808 848 844",
    email: "daudetmutombo@gmail.com",
  },
  institution: {
    nom: "ANAMED",
    complet: {
      fr: "Agence nationale du médicament de la République démocratique du Congo",
      en: "National Medicines Agency of the Democratic Republic of the Congo",
    },
    appui: { fr: "avec l'appui technique et financier du PNUD", en: "with technical and financial support from UNDP" },
  },
};

const CONTACT_ANAMED = "basuamarc.mba@gmail.com";

export const documents = {
  /* ================================================================ */
  /* Conditions d'utilisation                                          */
  /* ================================================================ */
  cgu: {
    fr: {
      titre: "Conditions d'utilisation",
      intro:
        "Les présentes conditions régissent l'utilisation de l'application d'évaluation des Centrales de Distribution Régionales (CDR), fondée sur la Grille d'évaluation CDR v2.4 de l'ANAMED. En créant un compte local ou en utilisant l'application, vous acceptez ces conditions.",
      sections: [
        {
          titre: "1. Objet",
          paragraphes: [
            "L'application permet à un évaluateur habilité de saisir les réponses de la grille d'évaluation CDR v2.4, de calculer les scores par composante et le score global pondéré, de produire un plan d'amélioration et d'exporter les résultats.",
            "Elle reproduit la structure et les formules de la grille officielle. Elle ne remplace ni le classeur Excel de l'ANAMED, ni la validation par l'ANAMED.",
          ],
        },
        {
          titre: "2. Propriété et droits d'usage",
          paragraphes: [
            "L'outil est la propriété de l'ANAMED. Il a été conçu par Marc BASUA, Pharmacien, et développé par Daudet MUTOMBO, avec l'appui technique et financier du PNUD.",
            "Toute modification de la structure, des critères ou des formules doit être validée par l'ANAMED et donner lieu à une nouvelle version numérotée.",
            "Toute diffusion en dehors de l'ANAMED et de ses partenaires est soumise à l'autorisation de l'ANAMED.",
          ],
        },
        {
          titre: "3. Compte local et mot de passe",
          paragraphes: [
            "L'application fonctionne sans serveur : le compte est créé sur ce poste et reste sur ce poste. Aucune donnée n'est envoyée sur Internet.",
            "Le mot de passe n'est jamais enregistré. Seules des empreintes cryptographiques PBKDF2-SHA256 avec sel aléatoire sont conservées localement ; elles ne permettent pas de retrouver le mot de passe.",
            "Les évaluations sont chiffrées en AES-256-GCM avec une clé aléatoire, elle-même protégée par le mot de passe et par une clé de récupération remise à la création du compte.",
            "La clé de récupération est affichée une seule fois : elle permet de retrouver l'accès en cas d'oubli du mot de passe. Sans le mot de passe et sans cette clé, les données locales sont définitivement illisibles, ni l'ANAMED ni l'éditeur ne peuvent les rouvrir.",
            "Une clé de récupération d'organisation peut être générée : elle est remise une seule fois à l'ANAMED et permet d'ouvrir le compte en cas de problème, sans changer le mot de passe de l'évaluateur.",
            "Vous êtes responsable de la confidentialité de votre mot de passe et de l'usage de votre poste de travail.",
          ],
        },
        {
          titre: "4. Données enregistrées",
          paragraphes: [
            "L'application enregistre : le nom de l'évaluateur, l'identification de la CDR évaluée (CDR, province, DPS, année, période, type d'évaluation), les réponses aux 136 critères, les observations et preuves, le plan d'amélioration, ainsi qu'un journal local des actions sensibles (connexion, export, import, verrouillage).",
            "Aucune donnée de santé individuelle, aucun nom de patient et aucune donnée financière nominative ne doivent être saisis. Les observations doivent décrire des documents et des constats, pas des personnes.",
            "Le journal local ne contient ni mot de passe, ni score, ni contenu des observations.",
          ],
        },
        {
          titre: "5. Usage autorisé",
          liste: [
            "Utiliser l'application uniquement pour des évaluations autorisées par l'ANAMED.",
            "Ne pas contourner l'authentification, ni tenter d'accéder aux données d'un autre évaluateur.",
            "Ne pas modifier les critères, les poids ou les formules : ils sont issus de la grille officielle.",
            "Ne pas diffuser les résultats en dehors des circuits prévus par l'ANAMED.",
            "Signaler au point focal toute anomalie de calcul ou de contenu.",
          ],
        },
        {
          titre: "6. Exactitude et responsabilité de l'évaluateur",
          paragraphes: [
            "L'évaluateur est responsable de l'exactitude des données saisies et de la justification des réponses, en particulier des critères marqués NA.",
            "Une donnée absente doit rester vide et être signalée en observation : elle ne doit jamais être inventée.",
            "L'application calcule ce qu'on lui fournit ; elle ne contrôle pas la réalité du terrain.",
          ],
        },
        {
          titre: "7. Sécurité : ce que l'outil fait et ne fait pas",
          paragraphes: [
            "Ce qui est assuré : mot de passe et clé de récupération jamais stockés, empreintes PBKDF2 salées, chiffrement AES-256-GCM des évaluations au repos avec une clé aléatoire protégée deux fois, verrouillage après cinq tentatives erronées, verrouillage automatique après quinze minutes d'inactivité, journal local des actions sensibles.",
            "Ce qui n'est pas assuré : une protection contre une personne qui contrôle physiquement le poste, le navigateur ou le système d'exploitation. Une authentification purement locale ne protège pas contre un administrateur du poste ni contre l'ouverture des outils de développement.",
            "Pour un usage multi-évaluateurs ou un partage centralisé des résultats, une authentification côté serveur est nécessaire : elle n'est pas incluse dans cette version.",
          ],
        },
        {
          titre: "8. Sauvegarde, conservation et suppression",
          paragraphes: [
            "Les données restent sur le poste jusqu'à leur suppression. L'export JSON est le seul moyen de sauvegarde : conservez-le dans un emplacement protégé, car il est en clair.",
            "La commande « Réinitialiser l'application » efface le compte, les évaluations chiffrées et le journal. Cette action est irréversible.",
            "Avant tout changement de poste, exportez une sauvegarde JSON et vérifiez qu'elle se recharge correctement.",
          ],
        },
        {
          titre: "9. Limitation de responsabilité",
          paragraphes: [
            "L'application est fournie en l'état, comme outil d'aide à l'évaluation. L'ANAMED et l'éditeur ne peuvent être tenus responsables d'une décision prise sur la seule base des résultats affichés, ni d'une perte de données consécutive à un oubli de mot de passe, à une panne du poste ou à l'absence de sauvegarde.",
          ],
        },
        {
          titre: "10. Évolution des conditions",
          paragraphes: [
            "Toute évolution de la grille ou de l'application donne lieu à une nouvelle version numérotée et à une mise à jour des présentes conditions. La version applicable est celle affichée dans l'onglet « Documents ».",
          ],
        },
        {
          titre: "11. Droit applicable et contact",
          paragraphes: [
            "Les présentes conditions sont régies par le droit de la République démocratique du Congo.",
            `Point focal de l'outil : Marc BASUA – ${CONTACT_ANAMED} – +243 892 557 227.`,
          ],
        },
      ],
    },
    en: {
      titre: "Terms of use",
      intro:
        "These terms govern the use of the Regional Distribution Centre (CDR) evaluation application, based on ANAMED's CDR Evaluation Grid v2.4. By creating a local account or using the application, you accept these terms.",
      sections: [
        {
          titre: "1. Purpose",
          paragraphes: [
            "The application allows an authorised evaluator to enter answers for the CDR v2.4 evaluation grid, compute component and weighted global scores, produce an improvement plan and export the results.",
            "It reproduces the structure and formulas of the official grid. It replaces neither ANAMED's Excel workbook nor ANAMED's validation.",
          ],
        },
        {
          titre: "2. Ownership and usage rights",
          paragraphes: [
            "The tool is the property of ANAMED. It was designed by Marc BASUA, Pharmacist, and developed by Daudet MUTOMBO, with technical and financial support from UNDP.",
            "Any change to the structure, criteria or formulas must be validated by ANAMED and result in a new numbered version.",
            "Any distribution outside ANAMED and its partners requires ANAMED's authorisation.",
          ],
        },
        {
          titre: "3. Local account and password",
          paragraphes: [
            "The application runs without a server: the account is created on this device and stays on this device. No data is sent over the Internet.",
            "The password is never stored. Only salted PBKDF2-SHA256 cryptographic hashes are kept locally; they cannot be used to recover the password.",
            "Evaluations are encrypted with AES-256-GCM using a random key, itself protected by the password and by a recovery key issued when the account is created.",
            "The recovery key is shown only once: it restores access if the password is forgotten. Without the password and without that key, local data is permanently unreadable; neither ANAMED nor the developer can open it.",
            "An organisation recovery key can be generated: it is shown once to ANAMED and allows reopening the account in case of a problem, without changing the evaluator's password.",
            "You are responsible for keeping your password confidential and for the use of your workstation.",
          ],
        },
        {
          titre: "4. Data recorded",
          paragraphes: [
            "The application records: the evaluator's name, the identification of the assessed CDR (CDR, province, DPS, year, period, evaluation type), the answers to the 136 criteria, observations and evidence, the improvement plan, and a local log of sensitive actions (sign-in, export, import, lock).",
            "No individual health data, patient names or nominative financial data may be entered. Observations must describe documents and findings, not people.",
            "The local log contains no password, no score and no observation content.",
          ],
        },
        {
          titre: "5. Authorised use",
          liste: [
            "Use the application only for evaluations authorised by ANAMED.",
            "Do not bypass authentication or attempt to access another evaluator's data.",
            "Do not modify criteria, weights or formulas: they come from the official grid.",
            "Do not distribute results outside the channels defined by ANAMED.",
            "Report any calculation or content anomaly to the focal point.",
          ],
        },
        {
          titre: "6. Accuracy and evaluator responsibility",
          paragraphes: [
            "The evaluator is responsible for the accuracy of the data entered and for justifying answers, especially criteria marked NA.",
            "Missing data must remain empty and be reported in the observation: it must never be invented.",
            "The application computes what it is given; it does not verify field reality.",
          ],
        },
        {
          titre: "7. Security: what the tool does and does not do",
          paragraphes: [
            "What is ensured: password and recovery key never stored, salted PBKDF2 hashes, AES-256-GCM encryption of evaluations at rest with a random key protected twice, lockout after five wrong attempts, automatic lock after fifteen minutes of inactivity, local log of sensitive actions.",
            "What is not ensured: protection against someone who controls the device, the browser or the operating system. Purely local authentication does not protect against a device administrator or against opening developer tools.",
            "For multi-evaluator use or centralised result sharing, server-side authentication is required: it is not included in this version.",
          ],
        },
        {
          titre: "8. Backup, retention and deletion",
          paragraphes: [
            "Data remains on the device until deleted. The JSON export is the only backup: keep it in a protected location, as it is not encrypted.",
            "The “Reset application” command erases the account, the encrypted evaluations and the log. This action is irreversible.",
            "Before changing device, export a JSON backup and check that it reloads correctly.",
          ],
        },
        {
          titre: "9. Limitation of liability",
          paragraphes: [
            "The application is provided as is, as an evaluation support tool. ANAMED and the developer cannot be held liable for a decision taken solely on the basis of the displayed results, or for data loss following a forgotten password, a device failure or the absence of a backup.",
          ],
        },
        {
          titre: "10. Changes to the terms",
          paragraphes: [
            "Any change to the grid or the application results in a new numbered version and an update of these terms. The applicable version is the one displayed in the “Documents” tab.",
          ],
        },
        {
          titre: "11. Governing law and contact",
          paragraphes: [
            "These terms are governed by the law of the Democratic Republic of the Congo.",
            `Tool focal point: Marc BASUA – ${CONTACT_ANAMED} – +243 892 557 227.`,
          ],
        },
      ],
    },
  },

  /* ================================================================ */
  /* Guide d'utilisation                                               */
  /* ================================================================ */
  guide: {
    fr: {
      titre: "Guide d'utilisation",
      intro:
        "Ce guide décrit pas à pas l'utilisation de l'application, de la création du compte jusqu'à l'export de la fiche d'évaluation.",
      sections: [
        {
          titre: "1. Première utilisation : créer le compte local",
          liste: [
            "Ouvrir l'application. Au premier lancement, l'écran de création de compte s'affiche.",
            "Saisir le nom de l'évaluateur (il apparaîtra dans le journal local).",
            "Choisir un mot de passe d'au moins 10 caractères, mêlant lettres, chiffres et symboles, et sans mot courant (le nom de l'outil et « motdepasse » sont refusés).",
            "Confirmer le mot de passe, cocher l'acceptation des conditions d'utilisation, puis valider.",
            "Noter la clé de récupération affichée une seule fois (format XXXX-XXXX-XXXX-XXXX) et la conserver hors du poste, dans un gestionnaire de mots de passe ou un coffre. Elle permet de retrouver l'accès en cas d'oubli du mot de passe.",
            "Conserver aussi le mot de passe : la clé de récupération ne remplace pas la sauvegarde JSON des évaluations.",
          ],
        },
        {
          titre: "2. Ouvrir et verrouiller une session",
          liste: [
            "À chaque ouverture ou rechargement de l'application, saisir le mot de passe.",
            "Après cinq tentatives erronées, l'accès est bloqué pendant cinq minutes.",
            "Après quinze minutes sans activité, la session se verrouille automatiquement et les données sont retirées de la mémoire.",
            "Le bouton « Verrouiller » du bandeau supérieur ferme immédiatement la session.",
            "En cas d'oubli, utiliser « Mot de passe oublié ? Utiliser la clé de récupération » : la clé permet de choisir un nouveau mot de passe, et une nouvelle clé de récupération est remise.",
            "Le bouton « Sécurité » permet de changer le mot de passe et de renouveler la clé de récupération sans perdre les évaluations.",
          ],
        },
        {
          titre: "3. Identification de la CDR",
          liste: [
            "Choisir la CDR dans la liste : le code, le siège et la capacité 2024 s'affichent automatiquement.",
            "Choisir la province, puis la DPS : seules les provinces couvertes par la CDR sont proposées.",
            "Vérifier que le contrôle de cohérence affiche « OK ». Sinon, la province choisie n'est pas couverte par la CDR.",
            "Renseigner l'année, la période (A, S1 ou S2), le type d'évaluation (Référence ou Suivi), l'évaluateur, la population, la capacité actuelle, le taux d'occupation, le contrat PNUD et le score précédent si disponible.",
          ],
        },
        {
          titre: "4. Remplir la grille",
          liste: [
            "Ouvrir l'onglet « Grille d'évaluation », puis la composante voulue.",
            "Lire la règle de cotation avant de répondre.",
            "Type Q : choisir Oui (100 %), Partiel (50 %), Non (0) ou NA.",
            "Type N : saisir le numérateur et le dénominateur ; le facteur se calcule.",
            "Type A : saisir le facteur entre 0 et 1 calculé sur le terrain (le calcul automatique depuis les onglets T_ n'est pas encore disponible).",
            "Justifier chaque Non, Partiel et NA dans la colonne Observation / preuve.",
          ],
        },
        {
          titre: "5. Lire le tableau de bord",
          liste: [
            "Le score global pondéré applique les poids officiels : REG 10 %, RH 10 %, ENT 20 %, DIST 15 %, INU 5 %, SIGL 10 %, SUR 5 %, IMAT 15 %, FIN 10 %.",
            "Une composante sans critère applicable sort du calcul : le score reste juste même si la fiche est incomplète.",
            "La catégorie suit le barème : Excellent ≥ 90 %, Bon 80–89 %, Assez bon 60–79 %, Médiocre < 60 %.",
            "L'évolution compare le score global au score précédent saisi dans l'identification.",
          ],
        },
        {
          titre: "6. Construire le plan d'amélioration",
          liste: [
            "Depuis le tableau de bord, cliquer sur « Générer depuis les critères faibles ».",
            "Pour chaque action, renseigner l'action mesurable, le responsable, l'échéance, l'indicateur de suivi, la priorité et le statut.",
            "Le plan est enregistré avec la fiche et inclus dans les exports.",
          ],
        },
        {
          titre: "7. Exporter et sauvegarder",
          liste: [
            "« Exporter CSV » produit le fichier X_Export_base compatible tableur (137 lignes, séparateur point-virgule, UTF-8).",
            "« Sauvegarde JSON » produit une copie complète, en clair : à conserver dans un emplacement protégé.",
            "« Importer une sauvegarde » recharge un fichier JSON ; un fichier invalide est refusé sans modifier les données en place.",
          ],
        },
        {
          titre: "8. Travailler hors ligne",
          liste: [
            "Après une première visite, l'application se charge sans connexion.",
            "La sauvegarde reste locale : aucune synchronisation automatique n'existe.",
            "Le mode hors ligne exige un contexte sécurisé (HTTPS ou localhost) pour le chiffrement.",
          ],
        },
        {
          titre: "9. Dépannage",
          liste: [
            "« Mot de passe incorrect » : vérifier la casse et le clavier ; après cinq échecs, attendre cinq minutes.",
            "« Contexte non sécurisé » : ouvrir l'application en HTTPS ou sur localhost ; le chiffrement n'est pas disponible en HTTP sur une adresse réseau.",
            "« Données illisibles » : le contenu chiffré a été altéré ou la clé ne correspond pas ; restaurer une sauvegarde JSON après réinitialisation.",
            "« Fichier de sauvegarde illisible » : le fichier n'est pas un export de cette application ; aucune donnée n'a été modifiée.",
          ],
        },
      ],
    },
    en: {
      titre: "User guide",
      intro:
        "This guide describes the application step by step, from account creation to exporting the evaluation record.",
      sections: [
        {
          titre: "1. First use: create the local account",
          liste: [
            "Open the application. On first launch, the account creation screen appears.",
            "Enter the evaluator's name (it will appear in the local log).",
            "Choose a password of at least 10 characters, mixing letters, digits and symbols, without common words (the tool name and “password” are rejected).",
            "Confirm the password, tick acceptance of the terms of use, then validate.",
            "Write down the recovery key shown only once (format XXXX-XXXX-XXXX-XXXX) and keep it off the device, in a password manager or a safe. It restores access if the password is forgotten.",
            "Also keep the password: the recovery key does not replace the JSON backup of evaluations.",
          ],
        },
        {
          titre: "2. Open and lock a session",
          liste: [
            "On every opening or reload of the application, enter the password.",
            "After five wrong attempts, access is blocked for five minutes.",
            "After fifteen minutes of inactivity, the session locks automatically and data is removed from memory.",
            "The “Lock” button in the top bar closes the session immediately.",
            "If the password is forgotten, use “Forgot your password? Use the recovery key”: the key lets you choose a new password, and a new recovery key is issued.",
            "The “Security” button changes the password and renews the recovery key without losing evaluations.",
          ],
        },
        {
          titre: "3. Identifying the CDR",
          liste: [
            "Select the CDR: code, head office and 2024 capacity appear automatically.",
            "Select the province, then the DPS: only provinces covered by the CDR are offered.",
            "Check that the consistency check shows “OK”. Otherwise the selected province is not covered by the CDR.",
            "Fill in year, period (A, S1 or S2), evaluation type (Reference or Follow-up), evaluator, population, current capacity, occupancy rate, UNDP contract and previous score if available.",
          ],
        },
        {
          titre: "4. Filling in the grid",
          liste: [
            "Open the “Evaluation grid” tab, then the desired component.",
            "Read the scoring rule before answering.",
            "Type Q: choose Yes (100 %), Partial (50 %), No (0) or NA.",
            "Type N: enter numerator and denominator; the factor is computed.",
            "Type A: enter the factor between 0 and 1 computed in the field (automatic computation from T_ sheets is not yet available).",
            "Justify every No, Partial and NA in the Observation / evidence column.",
          ],
        },
        {
          titre: "5. Reading the dashboard",
          liste: [
            "The weighted global score applies the official weights: REG 10 %, RH 10 %, ENT 20 %, DIST 15 %, INU 5 %, SIGL 10 %, SUR 5 %, IMAT 15 %, FIN 10 %.",
            "A component with no applicable criterion is excluded: the score remains correct even if the record is incomplete.",
            "Categories follow the scale: Excellent ≥ 90 %, Good 80–89 %, Fair 60–79 %, Poor < 60 %.",
            "Change compares the global score with the previous score entered in the identification.",
          ],
        },
        {
          titre: "6. Building the improvement plan",
          liste: [
            "From the dashboard, click “Generate from weak criteria”.",
            "For each action, fill in the measurable action, owner, deadline, tracking indicator, priority and status.",
            "The plan is saved with the record and included in exports.",
          ],
        },
        {
          titre: "7. Exporting and backing up",
          liste: [
            "“Export CSV” produces the spreadsheet-compatible X_Export_base file (137 rows, semicolon separator, UTF-8).",
            "“JSON backup” produces a full copy, unencrypted: keep it in a protected location.",
            "“Import a backup” reloads a JSON file; an invalid file is rejected without changing current data.",
          ],
        },
        {
          titre: "8. Working offline",
          liste: [
            "After a first visit, the application loads without a connection.",
            "Saving stays local: there is no automatic synchronisation.",
            "Offline mode requires a secure context (HTTPS or localhost) for encryption.",
          ],
        },
        {
          titre: "9. Troubleshooting",
          liste: [
            "“Wrong password”: check case and keyboard layout; after five failures, wait five minutes.",
            "“Insecure context”: open the application over HTTPS or on localhost; encryption is not available over HTTP on a network address.",
            "“Data unreadable”: encrypted content was altered or the key does not match; restore a JSON backup after reset.",
            "“Backup file unreadable”: the file is not an export of this application; no data was changed.",
          ],
        },
      ],
    },
  },

  /* ================================================================ */
  /* Aide-mémoire de l'évaluateur                                      */
  /* ================================================================ */
  aideMemoire: {
    fr: {
      titre: "Aide-mémoire de l'évaluateur",
      intro:
        "Cet aide-mémoire guide l'évaluateur de l'ANAMED pas à pas, de la préparation de la mission jusqu'au dépôt de la fiche. Il reprend le document officiel « Aide-mémoire de l'évaluateur – Outil CDR v2.4 » (octobre 2026).",
      sections: [
        {
          titre: "Les 6 règles d'or",
          liste: [
            "Un fichier par CDR et par évaluation. Si vous visitez 3 CDR, partez avec 3 fiches vierges.",
            "Ne remplissez que les champs de saisie. Tout le reste se calcule : les critères, les poids et la structure sont verrouillés par l'ANAMED.",
            "Utilisez les listes déroulantes. Ne tapez jamais à la main un nom de CDR, de province ou de DPS.",
            "Justifiez chaque NA dans la colonne Observation de la grille.",
            "N'inventez aucune donnée. Une donnée absente reste vide et se signale dans l'observation.",
            "Exportez et sauvegardez avant de quitter la CDR.",
          ],
        },
        {
          titre: "1. Avant la mission",
          liste: [
            "Créer un dossier par CDR à visiter (ne jamais repartir d'une fiche déjà remplie).",
            "Ouvrir l'application et vérifier que la version affichée est bien « v2.4 – octobre 2026 ».",
            "Remplir déjà l'identification : CDR, province, DPS, année, période (S1, S2 ou A), type d'évaluation (Référence en 2026, Suivi ensuite), évaluateur principal.",
            "Saisir le score de l'évaluation précédente et l'outil utilisé (PNAM pour 2023-2024 : comparaison indicative).",
            "Recopier les recommandations de la mission précédente.",
            "Demander les décisions des 2 derniers comptes rendus du CA, de l'AG et de la Direction, avec les preuves de leur mise en œuvre.",
            "Demander à la CDR de préparer les documents listés ci-dessous.",
          ],
          table: {
            entetes: ["Document à demander", "Sert à remplir"],
            lignes: [
              ["Autorisation d'ouverture, certificats BPS et BPD", "Grille, composante REG"],
              ["Comptes rendus du CA, de l'AG et de la Direction ; preuves de mise en œuvre", "T_ORGANES (réunions et « So what ? »)"],
              ["Organigramme, descriptions de poste, plan de formation", "Grille, composante RH"],
              ["Manuels de procédures", "Grille, composantes REG et RH"],
              ["Ordres de distribution, réquisitions, BL, preuves de réception", "T_DELAI, T_QTE, T_TRACE"],
              ["Plans de distribution validés", "T_QTE"],
              ["Fiches des produits hors d'usage, PV de destruction, valeurs de stock", "T_PERTES"],
              ["Fiches de stock et accès au logiciel", "T_IMAT"],
              ["Bilans et comptes de résultat des deux derniers exercices", "T_FIN"],
              ["Rapports InfoMed transmis", "Grille, composante SIGL"],
              ["Contrat et rapports dus au PNUD (si la CDR a un contrat)", "M_PNUD"],
            ],
          },
        },
        {
          titre: "2. Sur le terrain, dans cet ordre",
          liste: [
            "Identification : choisir la CDR, puis la province, puis la DPS. Saisir la capacité de stockage actuelle et sa source, le taux d'occupation et les réponses Oui / Non (contrat PNUD, livraison directe aux ESS, transport externalisé).",
            "Grille : répondre critère par critère, composante par composante, en lisant la règle de cotation.",
            "Tableau de bord : relire le résultat avec l'équipe de la CDR.",
            "Plan d'amélioration : rédiger les actions avec la CDR avant de partir.",
          ],
        },
        {
          titre: "3. Coter un critère",
          paragraphes: ["La colonne Type dit comment répondre. Un critère encore vide est signalé dans la grille."],
          table: {
            entetes: ["Type", "Ce que vous saisissez", "Exemple"],
            lignes: [
              ["Q", "Oui (100 % des points), Partiel (50 %), Non (0) ou NA", "REG_11 : registre des stupéfiants à jour → Oui"],
              ["N", "Numérateur et Dénominateur ; le facteur se calcule", "REG_08 : 7 bulletins d'analyse sur 10 produits tirés → 7 et 10"],
              ["A", "Rien dans le classeur : le critère se calcule depuis l'onglet T_ indiqué. Dans cette application, saisir le facteur 0–1 tant que l'automatisation n'est pas disponible", "DIST_06 : délai CDR → ZS"],
            ],
          },
          liste: [
            "NA = le critère ne s'applique pas à cette CDR. Il sort du calcul : ni gagné, ni perdu. Exemple : DIST_02 si la CDR n'externalise pas le transport.",
            "Partiel = l'élément existe mais pas en entier ; la règle de chaque critère dit ce qui compte comme partiel.",
            "Observation / preuve : noter le document vu ou le constat, surtout pour un Non, un Partiel ou un NA.",
          ],
        },
        {
          titre: "4. Remplir les onglets de calcul (classeur ANAMED)",
          paragraphes: [
            "Dans le classeur Excel officiel, ces onglets alimentent les critères de type A. L'application ne les calcule pas encore : le facteur est saisi manuellement dans la grille.",
          ],
          table: {
            entetes: ["Onglet", "Échantillon", "Ce que vous saisissez", "Point d'attention"],
            lignes: [
              [
                "T_ORGANES",
                "CA et AG : 4 derniers exercices clos ; Direction : 12 derniers mois ; décisions des 2 derniers CR de chaque organe (10 au maximum)",
                "Années couvertes et CR présentés ; décisions vérifiées et mises en œuvre ; la décision clé de la période et son effet (« So what ? »)",
                "Compter seulement les CR signés présentés. Une décision mise en œuvre = preuve vue. Le « So what ? » est noté dans la grille : REG_13 (CA), REG_14 (AG), REG_15 (Direction), 2 points chacun ; ≥ 80 % = 1 ; 50-79 % = 0,5 ; < 50 % = 0",
              ],
              [
                "T_DELAI",
                "Les commandes servies de la période",
                "Axe, mode Push ou Pull, dates de départ et de réception",
                "Push : départ = réception de l'ordre du partenaire. Pull : départ = réception de la réquisition. Dates au format jj/mm/aaaa",
              ],
              ["T_QTE", "10 BL tirés au hasard", "Une ligne par produit : quantité du plan, quantité du BL", "L'écart se calcule ; seuil de ± 5 %"],
              [
                "T_TRACE",
                "10 BL tirés au hasard, un produit par BL",
                "Quantité du BL, quantité lue sur la fiche de stock, quantité lue dans le logiciel (0 si non inscrite), Oui / Non pour le lot et la preuve de réception",
                "La colonne H conclut seule ; une case rouge montre l'outil qui ne concorde pas",
              ],
              [
                "T_PERTES",
                "Chaque catégorie de produits gérée",
                "Valeurs de stock début et fin, pertes rapportées, pertes constatées par cause",
                "Pertes constatées = relevées par vous dans les outils, pas déclarées",
              ],
              ["T_ARCHIV", "13 documents listés", "Oui / Non / NA pour existence, classement, emplacement, datation", "NA si le document n'existe pas dans l'activité de la CDR"],
              [
                "T_IMAT",
                "25 produits traceurs",
                "Fiche disponible et à jour, solde fiche, solde logiciel, stock physique compté, jours de rupture",
                "Compter le physique le jour de la visite ; saisir les jours de la période en E3",
              ],
              [
                "T_FIN",
                "Bilans N-1 et N (ou même semestre N-1 et N)",
                "Nature des données (B4), postes du bilan et du compte de résultat, exercices",
                "La ligne de contrôle FRN haut = FRN bas doit donner 0. En semestriel, la rotation est annualisée",
              ],
              ["T_RECO", "Recommandations de la mission précédente", "Statut R, EC, NR ou NA et la preuve", "Une action annoncée mais non validée = EC, pas R"],
            ],
          },
        },
        {
          titre: "5. Avant de quitter la CDR",
          liste: [
            "La complétude de la fiche est suffisante, ou les critères manquants sont justifiés en observation.",
            "Le contrôle de cohérence de l'identification affiche « OK ».",
            "Les cartes du tableau de bord n'affichent plus « n.d. », sauf pour une donnée vraiment indisponible, notée en observation.",
            "Le score, la catégorie et les critères les plus faibles ont été relus avec la direction de la CDR.",
            "Le plan d'amélioration a une action mesurable, un responsable et une échéance pour chaque critère faible retenu.",
            "Les copies des preuves clés sont prises (photos ou scans).",
            "Une sauvegarde JSON a été exportée et vérifiée.",
          ],
        },
        {
          titre: "6. Après la mission",
          liste: [
            "Exporter la fiche sous le nom proposé, par exemple Grille_v2_CAMENE_2026-V1.csv.",
            "Déposer la fiche dans le dossier de la vague (Collecte_2026_V1), sans sous-dossier.",
            "Ne plus modifier une fiche déposée : une correction se fait sur la même fiche, puis on la redépose sous le même nom.",
            "Signaler le dépôt au point focal de l'ANAMED, qui lance la compilation.",
          ],
        },
        {
          titre: "7. Évaluation de référence et évaluation semestrielle",
          liste: [
            "La vague 2026 est la référence (baseline) de l'ANAMED : choisir « Référence (baseline ANAMED) ». Les évaluations suivantes sont des « Suivi ». Les scores PNAM 2023-2024 restent un repère indicatif (outil différent).",
            "Évaluation semestrielle : choisir S1-AAAA (janvier-juin) ou S2-AAAA (juillet-décembre). Les échantillons de T_DELAI, T_QTE, T_TRACE, T_PERTES, T_IMAT et les rapports InfoMed portent sur le semestre.",
            "Les organes statutaires (T_ORGANES) et l'inventaire annuel (ENT_40) gardent leurs fenêtres glissantes : 4 exercices clos pour le CA et l'AG, 12 derniers mois pour la Direction et l'inventaire.",
            "T_FIN : si les états financiers annuels ne sont pas encore disponibles, choisir « Situations semestrielles » et comparer le même semestre de N-1 et de N ; la rotation des stocks est alors annualisée.",
          ],
        },
        {
          titre: "Erreurs fréquentes",
          table: {
            entetes: ["Ce que vous voyez", "Cause", "Solution"],
            lignes: [
              ["La province ou la DPS voulue n'est pas dans la liste", "La CDR choisie ne la couvre pas dans le référentiel", "Vérifier la CDR ; si la couverture a changé, prévenir le point focal"],
              ["« ATTENTION » dans le contrôle de cohérence", "La DPS ne correspond pas à la province", "Choisir la DPS de la même province"],
              ["Un critère de type A reste vide", "L'onglet T_ correspondant n'est pas rempli", "Remplir l'onglet, ou mettre NA avec une justification"],
              ["Un délai négatif dans T_DELAI", "Dates inversées ou mal saisies", "Corriger les dates (jj/mm/aaaa)"],
              ["La compilation signale un doublon", "Deux fiches pour la même CDR et la même période (clé = CDR + code de période)", "Garder la bonne version, retirer l'autre"],
              ["« ATTENTION » dans le contrôle de la période", "Code de période non choisi, ou année différente de celle de l'évaluation", "Choisir S1, S2 ou A de la bonne année"],
              ["« Mot de passe incorrect »", "Casse, clavier ou mot de passe oublié", "Vérifier la saisie ; après 5 échecs attendre 5 minutes ; sans sauvegarde JSON, les données sont perdues"],
            ],
          },
        },
        {
          titre: "Contacts",
          liste: [
            "Point focal ANAMED pour l'outil : Marc BASUA, +243 892 557 227, basuamarc.mba@gmail.com",
            "Développement de l'application : Daudet MUTOMBO, +243 808 848 844, daudetmutombo@gmail.com",
            "Conception de l'outil : Marc BASUA, Pharmacien (ANAMED), avec l'appui technique et financier du PNUD. L'outil est la propriété de l'ANAMED.",
          ],
        },
      ],
    },
    en: {
      titre: "Evaluator's quick reference",
      intro:
        "This quick reference guides the ANAMED evaluator step by step, from mission preparation to record submission. It follows the official document “Aide-mémoire de l'évaluateur – Outil CDR v2.4” (October 2026).",
      sections: [
        {
          titre: "The 6 golden rules",
          liste: [
            "One record per CDR and per evaluation. If you visit 3 CDRs, start with 3 blank records.",
            "Only fill in input fields. Everything else is computed: criteria, weights and structure are locked by ANAMED.",
            "Use the drop-down lists. Never type a CDR, province or DPS name by hand.",
            "Justify every NA in the grid's Observation column.",
            "Never invent data. Missing data stays empty and is reported in the observation.",
            "Export and back up before leaving the CDR.",
          ],
        },
        {
          titre: "1. Before the mission",
          liste: [
            "Create one folder per CDR to visit (never start from an already filled record).",
            "Open the application and check that the displayed version is “v2.4 – October 2026”.",
            "Fill in identification in advance: CDR, province, DPS, year, period (S1, S2 or A), evaluation type (Reference in 2026, Follow-up afterwards), lead evaluator.",
            "Enter the previous evaluation score and the tool used (PNAM for 2023-2024: indicative comparison).",
            "Copy the recommendations from the previous mission.",
            "Request the decisions from the last 2 board, general assembly and management minutes, with evidence of implementation.",
            "Ask the CDR to prepare the documents listed below.",
          ],
          table: {
            entetes: ["Document to request", "Used to fill"],
            lignes: [
              ["Opening authorisation, BPS and BPD certificates", "Grid, REG component"],
              ["Board, general assembly and management minutes; implementation evidence", "T_ORGANES (meetings and “So what?”)"],
              ["Organisation chart, job descriptions, training plan", "Grid, RH component"],
              ["Procedure manuals", "Grid, REG and RH components"],
              ["Distribution orders, requisitions, delivery notes, receipt evidence", "T_DELAI, T_QTE, T_TRACE"],
              ["Approved distribution plans", "T_QTE"],
              ["Unusable product records, destruction reports, stock values", "T_PERTES"],
              ["Stock records and software access", "T_IMAT"],
              ["Balance sheets and income statements for the last two years", "T_FIN"],
              ["Submitted InfoMed reports", "Grid, SIGL component"],
              ["UNDP contract and reports (if the CDR has a contract)", "M_PNUD"],
            ],
          },
        },
        {
          titre: "2. In the field, in this order",
          liste: [
            "Identification: select the CDR, then the province, then the DPS. Enter current storage capacity and its source, occupancy rate and Yes/No answers (UNDP contract, direct delivery to HZs, outsourced transport).",
            "Grid: answer criterion by criterion, component by component, reading the scoring rule.",
            "Dashboard: review the result with the CDR team.",
            "Improvement plan: draft the actions with the CDR before leaving.",
          ],
        },
        {
          titre: "3. Scoring a criterion",
          paragraphes: ["The Type column tells you how to answer. A criterion still empty is flagged in the grid."],
          table: {
            entetes: ["Type", "What you enter", "Example"],
            lignes: [
              ["Q", "Yes (100 % of points), Partial (50 %), No (0) or NA", "REG_11: narcotics register up to date → Yes"],
              ["N", "Numerator and Denominator; the factor is computed", "REG_08: 7 analysis certificates out of 10 sampled products → 7 and 10"],
              ["A", "Nothing in the workbook: the criterion is computed from the indicated T_ sheet. In this application, enter the 0–1 factor until automation is available", "DIST_06: CDR → HZ lead time"],
            ],
          },
          liste: [
            "NA = the criterion does not apply to this CDR. It is excluded: neither gained nor lost. Example: DIST_02 if the CDR does not outsource transport.",
            "Partial = the element exists but not fully; each criterion's rule states what counts as partial.",
            "Observation / evidence: note the document seen or the finding, especially for a No, a Partial or an NA.",
          ],
        },
        {
          titre: "4. Filling the calculation sheets (ANAMED workbook)",
          paragraphes: [
            "In the official Excel workbook, these sheets feed type A criteria. The application does not compute them yet: the factor is entered manually in the grid.",
          ],
          table: {
            entetes: ["Sheet", "Sample", "What you enter", "Watch out"],
            lignes: [
              [
                "T_ORGANES",
                "Board and GA: last 4 closed years; Management: last 12 months; decisions from the last 2 minutes of each body (10 maximum)",
                "Years covered and minutes presented; decisions verified and implemented; the key decision of the period and its effect (“So what?”)",
                "Count only signed minutes presented. An implemented decision = evidence seen. “So what?” is scored in the grid: REG_13 (Board), REG_14 (GA), REG_15 (Management), 2 points each; ≥ 80 % = 1; 50-79 % = 0.5; < 50 % = 0",
              ],
              [
                "T_DELAI",
                "Orders served during the period",
                "Axis, Push or Pull mode, dispatch and receipt dates",
                "Push: dispatch = receipt of the partner's order. Pull: dispatch = receipt of the requisition. Dates as dd/mm/yyyy",
              ],
              ["T_QTE", "10 delivery notes drawn at random", "One line per product: planned quantity, delivery-note quantity", "The gap is computed; threshold ± 5 %"],
              [
                "T_TRACE",
                "10 delivery notes drawn at random, one product per note",
                "Delivery-note quantity, quantity read on the stock record, quantity read in the software (0 if not recorded), Yes/No for batch and receipt evidence",
                "Column H concludes alone; a red cell shows the tool that does not match",
              ],
              [
                "T_PERTES",
                "Each managed product category",
                "Opening and closing stock values, reported losses, observed losses by cause",
                "Observed losses = those you found in the tools, not declared ones",
              ],
              ["T_ARCHIV", "13 listed documents", "Yes / No / NA for existence, filing, location, dating", "NA if the document does not exist in the CDR's activity"],
              [
                "T_IMAT",
                "25 tracer products",
                "Record available and up to date, record balance, software balance, physical stock counted, stockout days",
                "Count physical stock on the visit day; enter period days in E3",
              ],
              [
                "T_FIN",
                "Balance sheets N-1 and N (or same half-year N-1 and N)",
                "Data nature (B4), balance sheet and income statement items, financial years",
                "The control line FRN top = FRN bottom must equal 0. For half-year data, turnover is annualised",
              ],
              ["T_RECO", "Recommendations from the previous mission", "Status R, EC, NR or NA and evidence", "An announced but unverified action = EC, not R"],
            ],
          },
        },
        {
          titre: "5. Before leaving the CDR",
          liste: [
            "Record completeness is sufficient, or missing criteria are justified in the observation.",
            "The identification consistency check shows “OK”.",
            "Dashboard cards no longer show “n/a”, except for genuinely unavailable data noted in the observation.",
            "Score, category and weakest criteria have been reviewed with the CDR management.",
            "The improvement plan has a measurable action, an owner and a deadline for each retained weak criterion.",
            "Copies of key evidence have been taken (photos or scans).",
            "A JSON backup has been exported and checked.",
          ],
        },
        {
          titre: "6. After the mission",
          liste: [
            "Export the record under the suggested name, for example Grille_v2_CAMENE_2026-V1.csv.",
            "Drop the record into the wave folder (Collecte_2026_V1), without a subfolder.",
            "Do not modify a submitted record: a correction is made on the same record, then resubmitted under the same name.",
            "Report the submission to the ANAMED focal point, who starts the compilation.",
          ],
        },
        {
          titre: "7. Reference and half-year evaluations",
          liste: [
            "The 2026 wave is ANAMED's baseline: choose “Reference (ANAMED baseline)”. Later evaluations are “Follow-up”. PNAM 2023-2024 scores remain an indicative benchmark (different tool).",
            "Half-year evaluation: choose S1-YYYY (January-June) or S2-YYYY (July-December). Samples for T_DELAI, T_QTE, T_TRACE, T_PERTES, T_IMAT and InfoMed reports cover the half-year.",
            "Statutory bodies (T_ORGANES) and the annual inventory (ENT_40) keep rolling windows: 4 closed years for the Board and GA, last 12 months for Management and the inventory.",
            "T_FIN: if annual financial statements are not yet available, choose “Half-year statements” and compare the same half-year of N-1 and N; stock turnover is then annualised.",
          ],
        },
        {
          titre: "Frequent errors",
          table: {
            entetes: ["What you see", "Cause", "Solution"],
            lignes: [
              ["The desired province or DPS is not in the list", "The selected CDR does not cover it in the reference data", "Check the CDR; if coverage changed, inform the focal point"],
              ["“WARNING” in the consistency check", "The DPS does not match the province", "Select the DPS of the same province"],
              ["A type A criterion stays empty", "The matching T_ sheet is not filled", "Fill the sheet, or set NA with a justification"],
              ["A negative delay in T_DELAI", "Reversed or wrongly entered dates", "Correct the dates (dd/mm/yyyy)"],
              ["Compilation reports a duplicate", "Two records for the same CDR and period (key = CDR + period code)", "Keep the right version, remove the other"],
              ["“WARNING” in the period check", "Period code not selected, or year different from the evaluation year", "Choose S1, S2 or A for the correct year"],
              ["“Wrong password”", "Case, keyboard layout or forgotten password", "Check input; after 5 failures wait 5 minutes; without a JSON backup, data is lost"],
            ],
          },
        },
        {
          titre: "Contacts",
          liste: [
            "ANAMED focal point for the tool: Marc BASUA, +243 892 557 227, basuamarc.mba@gmail.com",
            "Application development: Daudet MUTOMBO, +243 808 848 844, daudetmutombo@gmail.com",
            "Tool design: Marc BASUA, Pharmacist (ANAMED), with technical and financial support from UNDP. The tool is the property of ANAMED.",
          ],
        },
      ],
    },
  },
};

export const ORDRE_DOCUMENTS = ["cgu", "guide", "aideMemoire", "apropos"];
