import { describe, it, expect } from "vitest";
import { documents, credits, ORDRE_DOCUMENTS, VERSION_OUTIL } from "./documents.js";
import { ui, uiDocuments, uiPortail } from "./libelles.js";

const DOCS = ["cgu", "guide", "aideMemoire"];

/** Vérifie qu'une section française et son équivalent anglais ont la même structure. */
function memeStructure(a, b) {
  expect(Boolean(a.paragraphes)).toBe(Boolean(b.paragraphes));
  expect(Boolean(a.liste)).toBe(Boolean(b.liste));
  expect(Boolean(a.table)).toBe(Boolean(b.table));
  if (a.paragraphes) expect(a.paragraphes).toHaveLength(b.paragraphes.length);
  if (a.liste) expect(a.liste).toHaveLength(b.liste.length);
  if (a.table) {
    expect(a.table.entetes).toHaveLength(b.table.entetes.length);
    expect(a.table.lignes).toHaveLength(b.table.lignes.length);
    a.table.lignes.forEach((ligne, i) => {
      expect(ligne).toHaveLength(b.table.lignes[i].length);
    });
  }
}

describe("documents bilingues", () => {
  it("couvre les quatre onglets annoncés", () => {
    expect(ORDRE_DOCUMENTS).toEqual(["cgu", "guide", "aideMemoire", "apropos"]);
    DOCS.forEach((id) => expect(documents[id]).toBeTruthy());
    Object.keys(uiDocuments.fr.onglets).forEach((id) => expect(ORDRE_DOCUMENTS).toContain(id));
  });

  DOCS.forEach((id) => {
    it(`${id} : français et anglais ont la même structure`, () => {
      const fr = documents[id].fr;
      const en = documents[id].en;
      expect(fr.titre.length).toBeGreaterThan(3);
      expect(en.titre.length).toBeGreaterThan(3);
      expect(fr.sections).toHaveLength(en.sections.length);
      fr.sections.forEach((section, i) => memeStructure(section, en.sections[i]));
    });

    it(`${id} : aucun texte vide`, () => {
      const texte = JSON.stringify(documents[id]);
      expect(texte).not.toContain('""');
    });
  });

  it("les conditions d'utilisation disent que le mot de passe n'est pas stocké", () => {
    const texte = documents.cgu.fr.sections.map((s) => (s.paragraphes || []).join(" ")).join(" ");
    expect(texte).toContain("n'est jamais enregistré");
    expect(texte).toContain("AES-256-GCM");
  });

  it("le guide décrit la création du compte et l'export", () => {
    const texte = JSON.stringify(documents.guide.fr);
    expect(texte).toContain("compte local");
    expect(texte).toContain("Sauvegarde JSON");
  });

  it("l'aide-mémoire reprend les 6 règles d'or et les onglets T_", () => {
    const texte = JSON.stringify(documents.aideMemoire.fr);
    expect(texte).toContain("6 règles d'or");
    ["T_ORGANES", "T_DELAI", "T_QTE", "T_TRACE", "T_PERTES", "T_ARCHIV", "T_IMAT", "T_FIN", "T_RECO"].forEach((onglet) => {
      expect(texte).toContain(onglet);
    });
  });

  it("l'aide-mémoire anglais reprend les mêmes onglets", () => {
    const texte = JSON.stringify(documents.aideMemoire.en);
    ["T_ORGANES", "T_DELAI", "T_QTE", "T_TRACE", "T_PERTES", "T_ARCHIV", "T_IMAT", "T_FIN", "T_RECO"].forEach((onglet) => {
      expect(texte).toContain(onglet);
    });
  });
});

describe("crédits", () => {
  it("reprend exactement les coordonnées demandées", () => {
    expect(credits.conception.nom).toBe("Marc BASUA");
    expect(credits.conception.tel).toBe("+243 892 557 227");
    expect(credits.conception.email).toBe("basuamarc.mba@gmail.com");
    expect(credits.developpement.nom).toBe("Daudet MUTOMBO");
    expect(credits.developpement.tel).toBe("+243 808 848 844");
    expect(credits.developpement.email).toBe("daudetmutombo@gmail.com");
  });

  it("attribue la propriété à l'ANAMED avec l'appui du PNUD", () => {
    expect(credits.institution.nom).toBe("ANAMED");
    expect(credits.institution.appui.fr).toContain("PNUD");
    expect(credits.institution.appui.en).toContain("UNDP");
  });

  it("expose une version numérique", () => {
    expect(VERSION_OUTIL).toMatch(/^\d+\.\d+\.\d+$/);
  });
});

describe("libellés bilingues", () => {
  const memesCles = (fr, en, chemin) => {
    expect(Object.keys(en).sort(), chemin).toEqual(Object.keys(fr).sort());
    Object.keys(fr).forEach((cle) => {
      if (fr[cle] && typeof fr[cle] === "object" && !Array.isArray(fr[cle])) {
        memesCles(fr[cle], en[cle], chemin + "." + cle);
      }
    });
  };

  it("l'interface principale a les mêmes clés en français, anglais et swahili", () => {
    memesCles(ui.fr, ui.en, "ui.en");
    memesCles(ui.fr, ui.sw, "ui.sw");
  });

  it("le portail a les mêmes clés en français, anglais et swahili", () => {
    memesCles(uiPortail.fr, uiPortail.en, "portail.en");
    memesCles(uiPortail.fr, uiPortail.sw, "portail.sw");
  });

  it("les documents ont les mêmes clés en français, anglais et swahili", () => {
    memesCles(uiDocuments.fr, uiDocuments.en, "documents.en");
    memesCles(uiDocuments.fr, uiDocuments.sw, "documents.sw");
  });

  it("aucun libellé vide", () => {
    [ui, uiPortail, uiDocuments].forEach((paquet) => {
      expect(JSON.stringify(paquet)).not.toContain('""');
    });
  });

  it("les langues obligatoires (français, anglais) et le swahili sont présents", () => {
    expect(Object.keys(ui)).toEqual(["fr", "en", "sw"]);
  });
});
