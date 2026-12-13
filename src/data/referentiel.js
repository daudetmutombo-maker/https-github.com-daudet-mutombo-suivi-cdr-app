// Référentiel des CDR – source : Grille_evaluation_CDR_v2.4.xlsx, onglet Z_Referentiel
// (Pyramide sanitaire+DRC.xlsx : CDR_2024 + Provinces + Pyramide+PROV_ZS_ESS)
// Les codes DPS « DPS_XXX » sont proposés et à valider par l'ANAMED.

export const cdrs = [
  { code: "ASRAMES", nom: "ASRAMES – Goma", siege: "Goma", province: "Nord Kivu", capacite: 27650, logiciel: "Exact", contact: "darlo1@asrames.org", depots: "Musienene (Nord Kivu)", froid: "Chambre froide" },
  { code: "CAAMEKI", nom: "CAAMEKI – Kisantu", siege: "Kisantu", province: "Kongo Central", capacite: 3000, logiciel: "Api Soft", contact: "caameki@yahoo.fr", depots: "", froid: "Congélateur et réfrigérateurs" },
  { code: "CAAMEKO", nom: "CAAMEKO – Matadi", siege: "Matadi", province: "Kongo Central", capacite: 3000, logiciel: "Api Soft", contact: "vangumis@gmail.com", depots: "Boma (Kongo Central)", froid: "" },
  { code: "CAAMENIHU", nom: "CAAMENIHU – Aru", siege: "Aru", province: "Ituri", capacite: 15272, logiciel: "Api Soft", contact: "dir@caamenihu.com", depots: "Mahagi (Ituri) ; Buta (Bas Uele)", froid: "Chambres froides" },
  { code: "CADIMEBU", nom: "CADIMEBU – Bunia", siege: "Bunia", province: "Ituri", capacite: 20966, logiciel: "Api Soft", contact: "dir@cadimebu.net", depots: "Isiro (Haut Uele)", froid: "Congélateurs et réfrigérateurs" },
  { code: "CADIMEK", nom: "CADIMEK – Kananga", siege: "Kananga", province: "Kasai Central", capacite: 14000, logiciel: "Api Soft", contact: "direction@cadimek.org", depots: "", froid: "Congélateurs et réfrigérateurs" },
  { code: "CADMEKO", nom: "CADMEKO – Mbuji-Mayi", siege: "Mbuji-Mayi", province: "Kasai Oriental", capacite: 4913, logiciel: "Api Soft", contact: "cadmeko_mbm@yahoo.fr", depots: "", froid: "Congélateurs et réfrigérateurs" },
  { code: "CADMESKI", nom: "CADMESKI – Bukavu", siege: "Bukavu", province: "Sud Kivu", capacite: 4488, logiciel: "Api Soft", contact: "cadmeskiasbl@gmail.com", depots: "", froid: "Congélateurs et réfrigérateurs" },
  { code: "CADMETA", nom: "CADMETA – Kalemie", siege: "Kalemie", province: "Tanganyika", capacite: 5200, logiciel: "Api Soft", contact: "dircadmeta@yahoo.fr", depots: "", froid: "Congélateurs et réfrigérateurs" },
  { code: "CAMEBASU", nom: "CAMEBASU – Kikwit", siege: "Kikwit", province: "Kwilu", capacite: 7290, logiciel: "Api Soft", contact: "camebasu@gmail.com.fr", depots: "", froid: "Chambre froide" },
  { code: "CAMEBASU_KENGE", nom: "CAMEBASU_KENGE – Kenge", siege: "Kenge", province: "Kwango", capacite: null, logiciel: "", contact: "", depots: "", froid: "" },
  { code: "CAMEKIS", nom: "CAMEKIS – Kisangani", siege: "Kisangani", province: "Tshopo", capacite: 3846, logiciel: "Api Soft", contact: "dircamekis@yahoo.fr", depots: "", froid: "Congélateurs et réfrigérateurs" },
  { code: "CAMEKOL", nom: "CAMEKOL – Kolwezi", siege: "Kolwezi", province: "Lualaba", capacite: 3410, logiciel: "Api Soft", contact: "pmampasa@gmail..com", depots: "", froid: "Congélateurs et réfrigérateurs" },
  { code: "CAMELU", nom: "CAMELU – Lubumbashi", siege: "Lubumbashi", province: "Haut Katanga", capacite: 10073, logiciel: "Api Soft", contact: "camelucamelu13@gmail.com", depots: "", froid: "Congélateurs et réfrigérateurs" },
  { code: "CAMEMA", nom: "CAMEMA – Kindu", siege: "Kindu", province: "Maniema", capacite: 750, logiciel: "Api Soft", contact: "dircamemamaniema02@gmail.com", depots: "Kasongo (Maniema)", froid: "Congélateurs et réfrigérateurs" },
  { code: "CAMENE", nom: "CAMENE – Gemena", siege: "Gemena", province: "Sud Ubangi", capacite: 8807, logiciel: "Api Soft", contact: "direction.camene@gmail.com", depots: "Bwamanda (Sud Ubangi) ; Lisala (Mongala) ; Gbadolite (Nord Ubangi)", froid: "Congélateurs et réfrigérateurs" },
  { code: "CAMESANK", nom: "CAMESANK – Lodja", siege: "Lodja", province: "Sankuru", capacite: 1176, logiciel: "Api Soft", contact: "camesankasbl@gmail.com", depots: "", froid: "Congélateurs et réfrigérateurs" },
  { code: "CAMESE", nom: "CAMESE – Mbandaka", siege: "Mbandaka", province: "Equateur", capacite: 3000, logiciel: "Api Soft", contact: "camesecdr2015@gmail.com", depots: "", froid: "Congélateurs et réfrigérateurs" },
  { code: "CAMESKIN", nom: "CAMESKIN – Kinshasa", siege: "Kinshasa", province: "Kinshasa", capacite: 15000, logiciel: "Api Soft", contact: "cameskin@micronet.net", depots: "", froid: "Congélateurs et réfrigérateurs" },
  { code: "CEDAMET", nom: "CEDAMET – Boende", siege: "Boende", province: "Tshuapa", capacite: 1019, logiciel: "Api Soft", contact: "infocdrtshuapa@gmail.com", depots: "", froid: "Congélateurs et réfrigérateurs" },
  { code: "CEDIMEK", nom: "CEDIMEK – Kamina", siege: "Kamina", province: "Haut Lomami", capacite: 3425, logiciel: "Api Soft", contact: "cedimek.kamina@gmail.com", depots: "", froid: "Congélateurs et réfrigérateurs" },
  { code: "CEDIMET", nom: "CEDIMET – Tshikapa", siege: "Tshikapa", province: "Kasai", capacite: 6410, logiciel: "", contact: "cedimetcdrtshikapa@yahoo.fr", depots: "Mweka (Kasai)", froid: "Congélateurs et réfrigérateurs" },
];

// Provinces couvertes par chaque CDR (Code CDR → province, DPS, code DPS, nb zones de santé)
export const couverture = {
  ASRAMES: [{ province: "Nord Kivu", dps: "DPS Nord Kivu", codeDps: "DPS_NKI", zones: 34 }],
  CAAMEKI: [{ province: "Kongo Central", dps: "DPS Kongo Central", codeDps: "DPS_KOC", zones: 31 }],
  CAAMEKO: [{ province: "Kongo Central", dps: "DPS Kongo Central", codeDps: "DPS_KOC", zones: 31 }],
  CAAMENIHU: [
    { province: "Bas Uele", dps: "DPS Bas Uele", codeDps: "DPS_BUE", zones: 11 },
    { province: "Ituri", dps: "DPS Ituri", codeDps: "DPS_ITU", zones: 29 },
  ],
  CADIMEBU: [
    { province: "Haut Uele", dps: "DPS Haut Uele", codeDps: "DPS_HUE", zones: 13 },
    { province: "Ituri", dps: "DPS Ituri", codeDps: "DPS_ITU", zones: 29 },
  ],
  CADIMEK: [{ province: "Kasai Central", dps: "DPS Kasai Central", codeDps: "DPS_KAC", zones: 26 }],
  CADMEKO: [
    { province: "Kasai Oriental", dps: "DPS Kasai Oriental", codeDps: "DPS_KAO", zones: 17 },
    { province: "Lomami", dps: "DPS Lomami", codeDps: "DPS_LOM", zones: 16 },
  ],
  CADMESKI: [{ province: "Sud Kivu", dps: "DPS Sud Kivu", codeDps: "DPS_SKI", zones: 34 }],
  CADMETA: [{ province: "Tanganyika", dps: "DPS Tanganyika", codeDps: "DPS_TAN", zones: 11 }],
  CAMEBASU: [{ province: "Kwilu", dps: "DPS Kwilu", codeDps: "DPS_KWI", zones: 24 }],
  CAMEBASU_KENGE: [{ province: "Kwango", dps: "DPS Kwango", codeDps: "DPS_KWA", zones: 14 }],
  CAMEKIS: [{ province: "Tshopo", dps: "DPS Tshopo", codeDps: "DPS_TSO", zones: 23 }],
  CAMEKOL: [{ province: "Lualaba", dps: "DPS Lualaba", codeDps: "DPS_LUA", zones: 14 }],
  CAMELU: [{ province: "Haut Katanga", dps: "DPS Haut Katanga", codeDps: "DPS_HKA", zones: 27 }],
  CAMEMA: [{ province: "Maniema", dps: "DPS Maniema", codeDps: "DPS_MAN", zones: 18 }],
  CAMENE: [
    { province: "Nord Ubangi", dps: "DPS Nord Ubangi", codeDps: "DPS_NUB", zones: 11 },
    { province: "Sud Ubangi", dps: "DPS Sud Ubangi", codeDps: "DPS_SUB", zones: 16 },
    { province: "Mongala", dps: "DPS Mongala", codeDps: "DPS_MON", zones: 12 },
  ],
  CAMESANK: [{ province: "Sankuru", dps: "DPS Sankuru", codeDps: "DPS_SAN", zones: 16 }],
  CAMESE: [{ province: "Equateur", dps: "DPS Equateur", codeDps: "DPS_EQU", zones: 18 }],
  CAMESKIN: [{ province: "Kinshasa", dps: "DPS Kinshasa", codeDps: "DPS_KIN", zones: 35 }],
  CEDAMET: [{ province: "Tshuapa", dps: "DPS Tshuapa", codeDps: "DPS_TSU", zones: 12 }],
  CEDIMEK: [{ province: "Haut Lomami", dps: "DPS Haut Lomami", codeDps: "DPS_HLO", zones: 16 }],
  CEDIMET: [{ province: "Kasai", dps: "DPS Kasai", codeDps: "DPS_KAS", zones: 17 }],
};
