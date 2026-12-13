import { useEffect, useMemo, useRef, useState } from "react";
import { composantes, criteres } from "./data/grille.js";
import { cdrs, couverture } from "./data/referentiel.js";
import { calculerScores, categorieDe, evalueCritere } from "./lib/score.js";
import { identDefaut, neutraliserFormule, normaliserSauvegarde } from "./lib/sauvegarde.js";
import { chargerDonnees, ecrireDonnees, effacerDonnees, journaliser } from "./lib/compte.js";
import { calculerTableaux, tableauxDefaut } from "./lib/tableaux.js";
import { LANGUES, ui } from "./data/libelles.js";
import Documents from "./components/Documents.jsx";
import Securite from "./components/Securite.jsx";
import Tableaux from "./components/Tableaux.jsx";

const CODES_CRITERES = criteres.map((c) => c.code);
const LOGO = import.meta.env.BASE_URL + "img/anamed.png";

// Délai d'enregistrement après la dernière frappe : évite de rechiffrer à chaque caractère.
const DELAI_SAUVEGARDE_MS = 400;

// Taille maximale acceptée pour un fichier de sauvegarde importé (5 Mo).
const TAILLE_MAX_IMPORT = 5 * 1024 * 1024;

function telecharger(blob, nom) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  URL.revokeObjectURL(a.href);
  a.remove();
}

export default function Evaluateur({ cle, identifiant, langue, setLangue, onVerrouiller }) {
  const t = ui[langue] || ui.fr;

  const [ident, setIdent] = useState(identDefaut);
  const [reponses, setReponses] = useState({});
  const [plan, setPlan] = useState([]);
  const [tableaux, setTableaux] = useState(tableauxDefaut);
  const [pret, setPret] = useState(false);
  const [erreurChargement, setErreurChargement] = useState(false);
  const [statut, setStatut] = useState("ok");
  const [onglet, setOnglet] = useState("identification");
  const [compActive, setCompActive] = useState("REG");
  const [tableauActif, setTableauActif] = useState("T_ORGANES");
  const [docActif, setDocActif] = useState("cgu");
  const [message, setMessage] = useState("");
  const [securiteOuverte, setSecuriteOuverte] = useState(false);

  const donneesRef = useRef({ ident, reponses, plan, tableaux });
  donneesRef.current = { ident, reponses, plan, tableaux };

  /* ---------------------------------------------------------------- */
  /* Chargement chiffré                                                */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    let annule = false;
    (async () => {
      try {
        const donnees = await chargerDonnees(cle, CODES_CRITERES);
        if (annule) return;
        if (donnees) {
          setIdent({ ...identDefaut(), ...donnees.ident });
          setReponses(donnees.reponses);
          setPlan(donnees.plan);
          setTableaux(donnees.tableaux || tableauxDefaut());
        }
      } catch {
        if (!annule) setErreurChargement(true);
      } finally {
        if (!annule) setPret(true);
      }
    })();
    return () => {
      annule = true;
    };
  }, [cle]);

  /* ---------------------------------------------------------------- */
  /* Enregistrement chiffré (debounce + vidage à la fermeture)         */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    if (!pret || erreurChargement) return undefined;
    setStatut("ecriture");
    const minuteur = setTimeout(() => {
      ecrireDonnees(cle, { ident, reponses, plan, tableaux })
        .then(() => setStatut("ok"))
        .catch(() => setStatut("erreur"));
    }, DELAI_SAUVEGARDE_MS);
    return () => clearTimeout(minuteur);
  }, [pret, erreurChargement, cle, ident, reponses, plan, tableaux]);

  useEffect(() => {
    if (!pret || erreurChargement) return undefined;
    const vider = () => {
      ecrireDonnees(cle, donneesRef.current).catch(() => {});
    };
    const surVisibilite = () => {
      if (document.visibilityState === "hidden") vider();
    };
    window.addEventListener("pagehide", vider);
    document.addEventListener("visibilitychange", surVisibilite);
    return () => {
      window.removeEventListener("pagehide", vider);
      document.removeEventListener("visibilitychange", surVisibilite);
    };
  }, [pret, erreurChargement, cle]);

  /* ---------------------------------------------------------------- */
  /* Calculs                                                           */
  /* ---------------------------------------------------------------- */

  const cdrInfo = cdrs.find((c) => c.code === ident.cdr) || null;
  const cov = couverture[ident.cdr] || [];
  const dpsInfo = cov.find((p) => p.province === ident.province) || null;
  const coherence = !ident.cdr || !ident.province ? "" : dpsInfo ? t.ok : t.attention;

  const majIdent = (champ, valeur) => setIdent((prev) => ({ ...prev, [champ]: valeur }));

  const majReponse = (code, champ, valeur) =>
    setReponses((prev) => ({ ...prev, [code]: { ...prev[code], [champ]: valeur } }));

  const majPlan = (id, champ, valeur) =>
    setPlan((prev) => prev.map((l) => (l.id === id ? { ...l, [champ]: valeur } : l)));

  const calculsTableaux = useMemo(() => calculerTableaux(tableaux), [tableaux]);

  // Critères de type A : le facteur est celui calculé depuis le tableau T_ source.
  // Une réponse NA reste prioritaire et retire le critère du calcul.
  const reponsesEffectives = useMemo(() => {
    const sortie = { ...reponses };
    criteres.forEach((c) => {
      if (c.type !== "A" || !c.tSource) return;
      const r = reponses[c.code];
      if (r && r.reponse === "NA") return;
      const facteur = calculsTableaux.facteurs[c.code];
      if (typeof facteur === "number") {
        sortie[c.code] = { ...(r || {}), facteur };
      } else if (r && "facteur" in r) {
        const copie = { ...r };
        delete copie.facteur;
        sortie[c.code] = copie;
      }
    });
    return sortie;
  }, [reponses, calculsTableaux]);

  const resultats = useMemo(() => calculerScores(criteres, reponsesEffectives, composantes), [reponsesEffectives]);

  const cat = resultats.globalPct == null ? null : categorieDe(resultats.globalPct);
  const delta =
    resultats.globalPct == null || ident.precedent === ""
      ? null
      : resultats.globalPct - Number(ident.precedent);

  const nomFichier = (ext) =>
    "Grille_v2_" +
    (ident.cdr || "CDR").replace(/[^\w-]/g, "_") +
    "_" +
    ident.annee +
    "-" +
    ident.periode +
    "." +
    ext;

  /* ---------------------------------------------------------------- */
  /* Export / import                                                   */
  /* ---------------------------------------------------------------- */

  const exporterCsv = () => {
    const entete = ["Code", "Composante", "Sous_composante", "Critere", "Type", "Pts_max", "Reponse", "Numerateur", "Denominateur", "Seuil", "Source_T", "Facteur", "Pts_applicables", "Pts_obtenus", "Observation"];
    const cell = (v) => {
      const s = neutraliserFormule(v);
      return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lignes = [entete.join(";")];
    criteres.forEach((c) => {
      const r = reponsesEffectives[c.code] || {};
      const e = evalueCritere(c, r);
      lignes.push([c.code, c.comp, c.sous, c.libelle, c.type, c.pts, r.reponse || "", r.num ?? "", r.den ?? "", c.seuil ?? "", c.tSource || "", e.f ?? "", e.ptsApp, e.pts, r.obs || ""].map(cell).join(";"));
    });
    telecharger(new Blob(["\uFEFF" + lignes.join("\r\n")], { type: "text/csv;charset=utf-8" }), nomFichier("csv"));
    journaliser("export_csv", ident.cdr || "CDR non identifiée");
  };

  const exporterJson = () => {
    const contenu = { outil: "Grille_evaluation_CDR_v2.4", version: 2, date: new Date().toISOString(), ident, reponses, plan, tableaux };
    telecharger(new Blob([JSON.stringify(contenu, null, 2)], { type: "application/json" }), nomFichier("json"));
    journaliser("export_json", ident.cdr || "CDR non identifiée");
  };

  const importerJson = (ev) => {
    const fichier = ev.target.files && ev.target.files[0];
    ev.target.value = "";
    if (!fichier) return;
    // Une sauvegarde réelle pèse quelques dizaines de kilo-octets : au-delà de 5 Mo,
    // le fichier n'est pas une sauvegarde de cet outil et serait coûteux à analyser.
    if (fichier.size > TAILLE_MAX_IMPORT) {
      window.alert(t.importTropGros);
      return;
    }
    const lecteur = new FileReader();
    lecteur.onerror = () => window.alert(t.importInvalide);
    lecteur.onload = () => {
      try {
        const brut = JSON.parse(String(lecteur.result));
        // Un fichier vide ou étranger ne doit jamais écraser la fiche en cours.
        if (!brut || typeof brut !== "object" || Array.isArray(brut) || (!brut.ident && !brut.reponses)) {
          window.alert(t.importInvalide);
          return;
        }
        const sauvegarde = normaliserSauvegarde(brut, CODES_CRITERES);
        if (!sauvegarde) {
          window.alert(t.importInvalide);
          return;
        }
        setIdent(sauvegarde.ident);
        setReponses(sauvegarde.reponses);
        setPlan(sauvegarde.plan);
        setTableaux(sauvegarde.tableaux || tableauxDefaut());
        setErreurChargement(false);
        setPret(true);
        journaliser("import_sauvegarde", "fichier JSON accepté");
      } catch {
        window.alert(t.importInvalide);
      }
    };
    lecteur.readAsText(fichier);
  };

  const effacer = () => {
    if (!window.confirm(t.effacerConfirmer)) return;
    effacerDonnees();
    setIdent(identDefaut());
    setReponses({});
    setPlan([]);
    setTableaux(tableauxDefaut());
    setErreurChargement(false);
    setPret(true);
    setMessage(t.efface);
  };

  const genererPlan = () => {
    const lignes = resultats.faibles.map((f, i) => ({
      id: Date.now() + i,
      comp: f.comp,
      code: f.code,
      probleme: f.libelle,
      action: "",
      responsable: "",
      echeance: "",
      indicateur: "",
      priorite: t.haute,
      statut: t.aSuivre,
    }));
    setPlan(lignes);
    setOnglet("plan");
  };

  const criteresComp = criteres.filter((c) => c.comp === compActive);
  const stComp = resultats.parComp.find((s) => s.id === compActive);

  /* ---------------------------------------------------------------- */
  /* Écrans bloquants                                                  */
  /* ---------------------------------------------------------------- */

  if (!pret) {
    return (
      <div className="container">
        <div className="card attente" role="status">
          <span className="rouage" aria-hidden="true" />
          <p>{t.chargement}</p>
        </div>
      </div>
    );
  }

  if (erreurChargement) {
    return (
      <div className="container">
        <header className="header">
          <div className="header-ligne">
            <div className="entete-marque">
              <img src={LOGO} alt="ANAMED" className="logo" width="52" height="49" />
              <div>
                <h1>{t.titre}</h1>
                <p>{t.sousTitre}</p>
              </div>
            </div>
            <button className="btn btn-secondary" onClick={onVerrouiller}>
              {t.verrouiller}
            </button>
          </div>
        </header>
        <main>
          <section className="card" role="alert">
            <h2>{t.chargementErreurTitre}</h2>
            <p>{t.chargementErreurTexte}</p>
            <div className="boutons">
              <label className="btn btn-primary fichier-btn">
                {t.importJson}
                <input type="file" accept="application/json,.json" onChange={importerJson} />
              </label>
              <button className="btn btn-danger" onClick={effacer}>
                {t.effacerDonnees}
              </button>
            </div>
          </section>
        </main>
      </div>
    );
  }

  /* ---------------------------------------------------------------- */
  /* Application                                                       */
  /* ---------------------------------------------------------------- */

  return (
    <div className="container">
      <header className="header">
        <div className="header-ligne">
          <div className="entete-marque">
            <img src={LOGO} alt="ANAMED" className="logo" width="52" height="49" />
            <div>
              <h1>{t.titre}</h1>
              <p>{t.sousTitre}</p>
            </div>
          </div>
          <div className="entete-actions">
            <span className="utilisateur">
              {t.connecte} <strong>{identifiant}</strong>
            </span>
            <span
              className={"statut statut-" + statut}
              role="status"
              aria-live="polite"
              title={statut === "erreur" ? t.sauvegardeErreur : t.sauvegardeOk}
            >
              {statut === "ecriture" ? t.sauvegardeEnCours : statut === "erreur" ? "!" : "✓"}
              <span className="statut-texte">
                {statut === "ecriture" ? t.sauvegardeEnCours : statut === "erreur" ? t.sauvegardeErreur : t.sauvegardeOk}
              </span>
            </span>
            <label className="lang-select">
              <span>{t.langue}</span>
              <select aria-label={t.langue} value={langue} onChange={(e) => setLangue(e.target.value)}>
                {LANGUES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nom}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn btn-secondary" onClick={() => setSecuriteOuverte(true)}>
              {t.securite}
            </button>
            <button className="btn btn-secondary" onClick={onVerrouiller}>
              {t.verrouiller}
            </button>
          </div>
        </div>
      </header>

      <nav className="nav tabs" aria-label={t.titre}>
        {["identification", "grille", "tableaux", "tableau", "plan", "documents"].map((o) => (
          <button
            key={o}
            className={"tab" + (onglet === o ? " active" : "")}
            aria-current={onglet === o ? "page" : undefined}
            onClick={() => setOnglet(o)}
          >
            {t.onglets[o]}
          </button>
        ))}
      </nav>

      {message && (
        <p className="alerte alerte-info" role="status">
          {message}
        </p>
      )}

      <main>
        {onglet === "identification" && (
          <section className="card">
            <h2>1. {t.onglets.identification}</h2>
            <div className="form-grid">
              <div className="form-group">
                <label>{t.cdr} *</label>
                <select
                  aria-label={t.cdr}
                  value={ident.cdr}
                  onChange={(e) =>
                    setIdent({ ...identDefaut(), ...ident, cdr: e.target.value, province: "", dps: "" })
                  }
                >
                  <option value="">{t.choix}</option>
                  {cdrs.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.nom}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>{t.province} *</label>
                <select
                  aria-label={t.province}
                  value={ident.province}
                  disabled={!ident.cdr}
                  onChange={(e) => majIdent("province", e.target.value)}
                >
                  <option value="">{t.choix}</option>
                  {cov.map((p) => (
                    <option key={p.province} value={p.province}>
                      {p.province} ({p.zones} {t.zones.toLowerCase()})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>
                  {t.dps} ({t.dpsAuto})
                </label>
                <input aria-label={t.dps} type="text" value={dpsInfo ? dpsInfo.dps + " · " + dpsInfo.codeDps : ""} readOnly />
              </div>
              <div className="form-group">
                <label>{t.annee} *</label>
                <select aria-label={t.annee} value={ident.annee} onChange={(e) => majIdent("annee", Number(e.target.value))}>
                  {[2024, 2025, 2026, 2027, 2028].map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>{t.periode} *</label>
                <select aria-label={t.periode} value={ident.periode} onChange={(e) => majIdent("periode", e.target.value)}>
                  <option value="A">{t.an}</option>
                  <option value="S1">{t.s1}</option>
                  <option value="S2">{t.s2}</option>
                </select>
              </div>
              <div className="form-group">
                <label>{t.typeEval} *</label>
                <select aria-label={t.typeEval} value={ident.typeEval} onChange={(e) => majIdent("typeEval", e.target.value)}>
                  <option value="Ref">{t.reference}</option>
                  <option value="Suivi">{t.suivi}</option>
                </select>
              </div>
              <div className="form-group">
                <label>{t.evaluateur}</label>
                <input aria-label={t.evaluateur} type="text" value={ident.evaluateur} onChange={(e) => majIdent("evaluateur", e.target.value)} />
              </div>
              <div className="form-group">
                <label>{t.population}</label>
                <input aria-label={t.population} type="number" min="0" value={ident.population} onChange={(e) => majIdent("population", e.target.value)} />
              </div>
              <div className="form-group">
                <label>{t.capActuelle}</label>
                <input aria-label={t.capActuelle} type="number" min="0" value={ident.capActuelle} onChange={(e) => majIdent("capActuelle", e.target.value)} />
              </div>
              <div className="form-group">
                <label>{t.tauxOccup}</label>
                <input aria-label={t.tauxOccup} type="number" min="0" max="100" value={ident.tauxOccup} onChange={(e) => majIdent("tauxOccup", e.target.value)} />
              </div>
              <div className="form-group">
                <label>{t.pnud}</label>
                <select aria-label={t.pnud} value={ident.pnud} onChange={(e) => majIdent("pnud", e.target.value)}>
                  <option value="non">{t.non}</option>
                  <option value="oui">{t.oui}</option>
                </select>
              </div>
              <div className="form-group">
                <label>{t.precedent}</label>
                <input aria-label={t.precedent} type="number" min="0" max="100" value={ident.precedent} onChange={(e) => majIdent("precedent", e.target.value)} />
              </div>
            </div>

            {cdrInfo && (
              <div className="auto-info">
                <h3>{t.auto}</h3>
                <p>
                  {t.code} : <strong>{cdrInfo.code}</strong> · {t.siege} : <strong>{cdrInfo.siege}</strong> · {t.capacite2024} :{" "}
                  <strong>{cdrInfo.capacite == null ? t.nd : cdrInfo.capacite}</strong>
                </p>
                {coherence && (
                  <p>
                    {t.controle} :{" "}
                    <span className={coherence === t.ok ? "badge badge-ok" : "badge badge-non"}>{coherence}</span>
                  </p>
                )}
              </div>
            )}

            <div className="note-box">
              <p>
                {t.fichier} <code>{nomFichier("csv")}</code>
              </p>
              <div className="boutons">
                <button className="btn btn-secondary" onClick={exporterCsv}>
                  {t.exportCsv}
                </button>
                <button className="btn btn-secondary" onClick={exporterJson}>
                  {t.exportJson}
                </button>
                <label className="btn btn-secondary fichier-btn">
                  {t.importJson}
                  <input type="file" accept="application/json,.json" onChange={importerJson} />
                </label>
              </div>
            </div>
          </section>
        )}

        {onglet === "grille" && (
          <section className="card">
            <h2>2. {t.onglets.grille}</h2>
            <p className="note">
              {resultats.total} {t.totalCriteres} · {resultats.remplis} {t.remplis} · {t.complude} : {resultats.completude} %
            </p>
            <div className="tabs sous-tabs">
              {composantes.map((c) => {
                const st = resultats.parComp.find((s) => s.id === c.id);
                return (
                  <button key={c.id} className={"tab" + (compActive === c.id ? " active" : "")} onClick={() => setCompActive(c.id)}>
                    {c.id} ({st.remplis}/{st.total})
                  </button>
                );
              })}
            </div>
            <p className="note a-type">{t.aTypeNote}</p>
            <div className="overflow-x">
              <table>
                <thead>
                  <tr>
                    <th>{t.colCode}</th>
                    <th>{t.colSous}</th>
                    <th>
                      {t.colCritere} / {t.colRegle}
                    </th>
                    <th>{t.colType}</th>
                    <th>{t.colPts}</th>
                    <th>{t.colRep}</th>
                    <th>{t.colPtsObt}</th>
                    <th>{t.colObs}</th>
                  </tr>
                </thead>
                <tbody>
                  {criteresComp.map((c) => {
                    const r = reponses[c.code] || {};
                    const rEff = reponsesEffectives[c.code] || r;
                    const e = evalueCritere(c, rEff);
                    const facteurA = calculsTableaux.facteurs[c.code];
                    return (
                      <tr key={c.code} className={!e.rempli ? "ligne-manquante" : ""}>
                        <td className="mono">{c.code}</td>
                        <td>{c.sous}</td>
                        <td>
                          <div>{c.libelle}</div>
                          <div className="regle">{c.regle}</div>
                        </td>
                        <td>
                          <span className={"badge badge-type-" + c.type.toLowerCase()}>{c.type}</span>
                        </td>
                        <td>{c.pts}</td>
                        <td>
                          {c.type === "A" ? (
                            <div className="type-a">
                              <div className="type-a-valeur">
                                <span className="type-a-libelle">{t.tableaux.facteurCalcule}</span>
                                <span className={"badge " + (facteurA == null ? "badge-na" : facteurA >= 0.75 ? "badge-ok" : facteurA > 0 ? "badge-partiel" : "badge-non")}>
                                  {facteurA == null ? t.nonRenseigne : facteurA.toFixed(2)}
                                </span>
                              </div>
                              {c.tSource && (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-mini"
                                  onClick={() => {
                                    setTableauActif(c.tSource);
                                    setOnglet("tableaux");
                                  }}
                                >
                                  {t.tableaux.ouvrirTableau} · {t.tableaux.feuilles[c.tSource]}
                                </button>
                              )}
                              <label className="na-case">
                                <input
                                  type="checkbox"
                                  checked={r.reponse === "NA"}
                                  onChange={(ev) => majReponse(c.code, "reponse", ev.target.checked ? "NA" : "")}
                                />
                                {t.na}
                              </label>
                            </div>
                          ) : (
                            <>
                              <select aria-label={`${t.rep} ${c.code}`} value={r.reponse || ""} onChange={(ev) => majReponse(c.code, "reponse", ev.target.value)}>
                                <option value="">—</option>
                                <option value="Oui">{t.ouiFull}</option>
                                <option value="Partiel">{t.partiel}</option>
                                <option value="Non">{t.non0}</option>
                                <option value="NA">{t.na}</option>
                              </select>
                              {c.type === "N" && r.reponse !== "NA" && (
                                <div className="num-den">
                                  <input aria-label={`${t.num} ${c.code}`} type="number" min="0" placeholder={t.num} value={r.num ?? ""} onChange={(ev) => majReponse(c.code, "num", ev.target.value)} />
                                  <span>/</span>
                                  <input aria-label={`${t.den} ${c.code}`} type="number" min="0" placeholder={t.den} value={r.den ?? ""} onChange={(ev) => majReponse(c.code, "den", ev.target.value)} />
                                </div>
                              )}
                            </>
                          )}
                        </td>
                        <td className="pts-cell">{e.ptsApp > 0 ? e.pts + " / " + e.ptsApp : "—"}</td>
                        <td>
                          <textarea
                            aria-label={`${t.colObs} ${c.code}`}
                            rows={2}
                            value={r.obs || ""}
                            placeholder={r.reponse === "NA" ? t.obsNa : t.obs}
                            onChange={(ev) => majReponse(c.code, "obs", ev.target.value)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="resume">
              <h3>
                {compActive} — {stComp.nom}
              </h3>
              <p>
                {t.scoreComp} : <strong>{stComp.pct == null ? t.nd : stComp.pct + " %"}</strong> ({stComp.pts} / {stComp.ptsApp} pts) ·{" "}
                {t.renseigner} : {stComp.total - stComp.remplis}
              </p>
            </div>
          </section>
        )}

        {onglet === "tableaux" && (
          <section className="card">
            <h2>3. {t.onglets.tableaux}</h2>
            <Tableaux
              tableaux={tableaux}
              setTableaux={setTableaux}
              langue={langue}
              actif={tableauActif}
              setActif={setTableauActif}
            />
          </section>
        )}

        {onglet === "tableau" && (
          <section className="card">
            <h2>4. {t.onglets.tableau}</h2>
            <div className="cartes">
              <div className="carte carte-global">
                <h4>{t.global}</h4>
                <p className="valeur">{resultats.globalPct == null ? t.nd : resultats.globalPct + " %"}</p>
                {cat && <span className={"badge " + cat.cls}>{cat[langue] || cat.fr}</span>}
                {delta != null && (
                  <p className={delta >= 0 ? "delta positif" : "delta negatif"}>
                    {t.delta} : {delta >= 0 ? "+" : ""}
                    {delta} pts
                  </p>
                )}
                <p className="detail">
                  {t.complude} : {resultats.completude} %
                </p>
              </div>
              {resultats.parComp.map((s) => (
                <div className="carte" key={s.id}>
                  <h4>
                    {s.id} — {s.nom} <span className="poids">({Math.round((s.poids || 0) * 100)} %)</span>
                  </h4>
                  <p className="valeur">{s.pct == null ? t.nd : s.pct + " %"}</p>
                  <div className="barre">
                    <div className="barre-remplie" style={{ width: (s.pct || 0) + "%", background: s.couleur }} />
                  </div>
                  <p className="detail">
                    {s.pts} / {s.ptsApp} pts · {t.renseigner} : {s.total - s.remplis}
                  </p>
                </div>
              ))}
            </div>
            <p className="note">{t.poidsNote}</p>
            {resultats.faibles.length > 0 && (
              <div className="faibles">
                <h3>{t.faiblesTitre}</h3>
                <table>
                  <thead>
                    <tr>
                      <th>{t.colCode}</th>
                      <th>{t.colComp}</th>
                      <th>{t.colCritere}</th>
                      <th>{t.colPtsObt}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resultats.faibles.map((f) => (
                      <tr key={f.code}>
                        <td className="mono">{f.code}</td>
                        <td>{f.comp}</td>
                        <td>{f.libelle}</td>
                        <td>
                          {f.pts} / {f.ptsApp}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button className="btn btn-primary" onClick={genererPlan}>
                  {t.generer}
                </button>
              </div>
            )}
          </section>
        )}

        {onglet === "plan" && (
          <section className="card">
            <h2>5. {t.onglets.plan}</h2>
            <div className="boutons">
              <button className="btn btn-primary" onClick={genererPlan}>
                {t.generer}
              </button>
              <button
                className="btn btn-secondary"
                onClick={() =>
                  setPlan([
                    ...plan,
                    {
                      id: Date.now(),
                      comp: compActive,
                      code: "",
                      probleme: "",
                      action: "",
                      responsable: "",
                      echeance: "",
                      indicateur: "",
                      priorite: t.moyenne,
                      statut: t.aSuivre,
                    },
                  ])
                }
              >
                {t.ajouter}
              </button>
            </div>
            {plan.length === 0 ? (
              <p className="note">{t.planVide}</p>
            ) : (
              <div className="overflow-x">
                <table>
                  <thead>
                    <tr>
                      <th>{t.colComp}</th>
                      <th>{t.colCode}</th>
                      <th>{t.colProbleme}</th>
                      <th>{t.colAction}</th>
                      <th>{t.colResp}</th>
                      <th>{t.colEch}</th>
                      <th>{t.colInd}</th>
                      <th>{t.colPrio}</th>
                      <th>{t.colStatut}</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {plan.map((l) => (
                      <tr key={l.id}>
                        <td>{l.comp}</td>
                        <td className="mono">{l.code}</td>
                        <td>
                          <textarea aria-label={`${t.colProbleme} ${l.code}`} rows={2} value={l.probleme} onChange={(e) => majPlan(l.id, "probleme", e.target.value)} />
                        </td>
                        <td>
                          <textarea aria-label={`${t.colAction} ${l.code}`} rows={2} value={l.action} onChange={(e) => majPlan(l.id, "action", e.target.value)} />
                        </td>
                        <td>
                          <input aria-label={`${t.colResp} ${l.code}`} type="text" value={l.responsable} onChange={(e) => majPlan(l.id, "responsable", e.target.value)} />
                        </td>
                        <td>
                          <input aria-label={`${t.colEch} ${l.code}`} type="text" value={l.echeance} placeholder="jj/mm/aaaa" onChange={(e) => majPlan(l.id, "echeance", e.target.value)} />
                        </td>
                        <td>
                          <input aria-label={`${t.colInd} ${l.code}`} type="text" value={l.indicateur} onChange={(e) => majPlan(l.id, "indicateur", e.target.value)} />
                        </td>
                        <td>
                          <select aria-label={`${t.colPrio} ${l.code}`} value={l.priorite} onChange={(e) => majPlan(l.id, "priorite", e.target.value)}>
                            <option value={t.haute}>{t.haute}</option>
                            <option value={t.moyenne}>{t.moyenne}</option>
                            <option value={t.basse}>{t.basse}</option>
                          </select>
                        </td>
                        <td>
                          <select aria-label={`${t.colStatut} ${l.code}`} value={l.statut} onChange={(e) => majPlan(l.id, "statut", e.target.value)}>
                            <option value={t.aSuivre}>{t.aSuivre}</option>
                            <option value={t.enCours}>{t.enCours}</option>
                            <option value={t.realise}>{t.realise}</option>
                          </select>
                        </td>
                        <td>
                          <button aria-label={`${t.supprimer} ${l.code}`} className="btn btn-danger" onClick={() => setPlan(plan.filter((x) => x.id !== l.id))}>
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {onglet === "documents" && (
          <section className="card">
            <h2>6. {t.onglets.documents}</h2>
            <Documents langue={langue} actif={docActif} setActif={setDocActif} />
          </section>
        )}
      </main>

      <footer className="pied">
        <p>{t.piedLigne1}</p>
        <p>{t.piedLigne2}</p>
        <p>{t.piedLigne3}</p>
      </footer>

      {securiteOuverte && (
        <Securite langue={langue} onFermer={() => setSecuriteOuverte(false)} />
      )}
    </div>
  );
}
