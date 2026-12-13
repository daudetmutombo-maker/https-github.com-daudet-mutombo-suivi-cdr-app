// Saisie des tableaux T_ de la grille CDR v2.4.
//
// Chaque sous-onglet correspond à un onglet du classeur ANAMED. Les colonnes
// grisées sont calculées par src/lib/tableaux.js : l'utilisateur ne saisit que
// les données de terrain, jamais un facteur.

import { useMemo } from "react";
import { criteres } from "../data/grille.js";
import { ui } from "../data/libelles.js";
import {
  AXES_DELAI,
  CATEGORIES_PERTES,
  DOCUMENTS_ARCHIV,
  ORDRES_ORGANES,
  POSTES_FIN,
  TABLEAU_IDS,
  calculerTableaux,
} from "../lib/tableaux.js";

const LIBELLE_CRITERE = new Map(criteres.map((c) => [c.code, c.libelle]));

const ligneVide = (champs) => Object.fromEntries(champs.map((c) => [c, ""]));

const MODELES = {
  T_DELAI: () => ligneVide(["axe", "mode", "reference", "destination", "bl", "depart", "reception", "observation"]),
  T_QTE: () => ligneVide(["bl", "plan", "destination", "produit", "qteAutorisee", "qteLivree", "observation"]),
  T_TRACE: () =>
    ligneVide(["bl", "destination", "produit", "qteBL", "qteFiche", "qteLogiciel", "lotPeremption", "preuve", "observation"]),
};

const nombre = (valeur, langue, decimales = 2) =>
  new Intl.NumberFormat(langue, { maximumFractionDigits: decimales }).format(valeur);

function formater(valeur, mode, langue, t) {
  if (valeur == null || valeur === "") return "—";
  if (typeof valeur === "boolean") return valeur ? t.oui : t.non;
  if (!Number.isFinite(Number(valeur))) return "—";
  const v = Number(valeur);
  switch (mode) {
    case "pct":
      return nombre(v * 100, langue, 1) + " %";
    case "pctSigne":
      return (v > 0 ? "+" : "") + nombre(v * 100, langue, 1) + " %";
    case "facteur":
      return nombre(v, langue, 2);
    case "entier":
      return nombre(v, langue, 0);
    case "ouiNon":
      return v === 1 ? t.oui : v === 0 ? t.non : "—";
    default:
      return nombre(v, langue, 2);
  }
}

function classeFacteur(f) {
  if (f == null) return "facteur-vide";
  if (f >= 0.75) return "facteur-ok";
  if (f > 0) return "facteur-partiel";
  return "facteur-non";
}

function Champ({ type, valeur, onChange, label, options, min, max, step, large }) {
  const valeurAffichee = valeur == null ? "" : valeur;
  if (type === "select") {
    return (
      <select aria-label={label} value={valeurAffichee} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        {options.map((o) => (
          <option key={o.valeur} value={o.valeur}>
            {o.libelle}
          </option>
        ))}
      </select>
    );
  }
  if (type === "texte-long") {
    return (
      <textarea
        aria-label={label}
        className="cellule-large"
        rows={2}
        value={valeurAffichee}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }
  return (
    <input
      aria-label={label}
      className={large ? "cellule-large" : undefined}
      type={type}
      min={min}
      max={max}
      step={step}
      value={valeurAffichee}
      onChange={(e) => {
        const brut = e.target.value;
        if (type === "number") onChange(brut === "" ? "" : Number(brut));
        else onChange(brut);
      }}
    />
  );
}

export default function Tableaux({ tableaux, setTableaux, langue, actif, setActif }) {
  const t = ui[langue] || ui.fr;
  const tx = t.tableaux;
  const calculs = useMemo(() => calculerTableaux(tableaux), [tableaux]);
  const feuille = TABLEAU_IDS.includes(actif) ? actif : TABLEAU_IDS[0];

  const donnees = (id) => tableaux[id] || { lignes: [] };

  const majLigne = (id, index, champ, valeur) =>
    setTableaux((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        lignes: (prev[id].lignes || []).map((l, i) => (i === index ? { ...l, [champ]: valeur } : l)),
      },
    }));

  const majEntete = (id, champ, valeur) =>
    setTableaux((prev) => ({ ...prev, [id]: { ...prev[id], [champ]: valeur } }));

  const ajouterLigne = (id) =>
    setTableaux((prev) => ({ ...prev, [id]: { ...prev[id], lignes: [...(prev[id].lignes || []), MODELES[id]()] } }));

  const supprimerLigne = (id, index) =>
    setTableaux((prev) => ({
      ...prev,
      [id]: { ...prev[id], lignes: (prev[id].lignes || []).filter((_, i) => i !== index) },
    }));

  const formaterCellule = (valeur, mode) => formater(valeur, mode, langue, t);

  const Pastilles = ({ codes }) => (
    <div className="facteurs-liste">
      {codes.map((code) => {
        const f = calculs.facteurs[code];
        return (
          <span key={code} className={"facteur-pastille " + classeFacteur(f)}>
            <span className="mono">{code}</span> = {formaterCellule(f, "facteur")}
          </span>
        );
      })}
    </div>
  );

  const Indicateurs = ({ liste }) => (
    <div className="tableau-resume">
      <h3>{tx.resultats}</h3>
      <div className="overflow-x">
        <table className="tableau-indicateurs">
          <thead>
            <tr>
              <th scope="col">{t.colCode}</th>
              <th scope="col">{tx.colonnes.indicateur}</th>
              <th scope="col">{tx.colonnes.valeur}</th>
              <th scope="col">{tx.colonnes.norme}</th>
              <th scope="col">{tx.colonnes.facteur}</th>
            </tr>
          </thead>
          <tbody>
            {liste.map((ind) => (
              <tr key={ind.code}>
                <td className="mono">{ind.code}</td>
                <td>{LIBELLE_CRITERE.get(ind.code) || ind.code}</td>
                <td className="calc">
                  {ind.n1 != null && <div className="valeur-n1">N-1 : {formaterCellule(ind.n1, ind.mode)}</div>}
                  {formaterCellule(ind.valeur, ind.mode)}
                </td>
                <td>{ind.norme || "—"}</td>
                <td className="calc">
                  <span className={"badge " + (ind.facteur === 1 ? "badge-ok" : ind.facteur === 0 ? "badge-non" : ind.facteur == null ? "badge-na" : "badge-partiel")}>
                    {formaterCellule(ind.facteur, "facteur")}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const Section = ({ id, entete, fixeLabel, fixe, colonnes, colonnesCalculees = [], lignesCalculees = [], modele = false, resume }) => {
    const lignes = donnees(id).lignes || [];
    return (
      <div className="tableau-section">
        <p className="note">{tx.descriptions[id]}</p>
        {entete}
        {lignes.length === 0 ? (
          <p className="note">{tx.aucuneLigne}</p>
        ) : (
          <div className="overflow-x">
            <table className="tableau-t">
              <thead>
                <tr>
                  <th scope="col">{fixeLabel}</th>
                  {colonnes.map((c) => (
                    <th key={c.cle} scope="col">
                      {tx.colonnes[c.label || c.cle]}
                    </th>
                  ))}
                  {colonnesCalculees.map((c) => (
                    <th key={c.cle} scope="col" className="col-calc">
                      {tx.colonnes[c.label || c.cle]}
                    </th>
                  ))}
                  {modele && (
                    <th scope="col">
                      <span className="sr-only">{tx.supprimerLigne}</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {lignes.map((ligne, i) => {
                  const calculee = lignesCalculees[i] || {};
                  return (
                    <tr key={i}>
                      <th scope="row">{fixe(ligne, i)}</th>
                      {colonnes.map((c) => (
                        <td key={c.cle}>
                          <Champ
                            type={c.type}
                            valeur={ligne[c.cle]}
                            label={`${tx.colonnes[c.label || c.cle]} ${i + 1}`}
                            options={typeof c.options === "function" ? c.options() : c.options || []}
                            min={c.min}
                            max={c.max}
                            step={c.step}
                            large={c.large}
                            onChange={(v) => majLigne(id, i, c.cle, v)}
                          />
                        </td>
                      ))}
                      {colonnesCalculees.map((c) => (
                        <td key={c.cle} className="calc">
                          {formaterCellule(calculee[c.cle], c.mode)}
                        </td>
                      ))}
                      {modele && (
                        <td>
                          <button
                            type="button"
                            className="btn btn-danger btn-mini"
                            aria-label={`${tx.supprimerLigne} ${i + 1}`}
                            onClick={() => supprimerLigne(id, i)}
                          >
                            ✕
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {modele && (
          <button type="button" className="btn btn-secondary" onClick={() => ajouterLigne(id)}>
            {tx.ajouterLigne}
          </button>
        )}
        {resume}
      </div>
    );
  };

  const optionsOuiNon = [
    { valeur: "Oui", libelle: t.oui },
    { valeur: "Non", libelle: t.non },
  ];
  const optionsArchiv = [...optionsOuiNon, { valeur: "NA", libelle: t.na }];

  return (
    <div className="tableaux">
      <p className="note">{tx.intro}</p>
      <nav className="tabs sous-tabs" aria-label={tx.titre}>
        {TABLEAU_IDS.map((id) => (
          <button
            key={id}
            type="button"
            className={"tab" + (feuille === id ? " active" : "")}
            aria-pressed={feuille === id}
            onClick={() => setActif(id)}
          >
            {tx.feuilles[id]}
          </button>
        ))}
      </nav>

      {feuille === "T_ORGANES" && (
        <Section
          id="T_ORGANES"
          fixeLabel={tx.colonnes.organe}
          fixe={(_, i) => (ORDRES_ORGANES[i] ? ORDRES_ORGANES[i][langue] || ORDRES_ORGANES[i].fr : "")}
          colonnes={[
            { cle: "annees", type: "number", min: 0, max: 20, step: 1 },
            { cle: "tenues", type: "number", min: 0, step: 1 },
            { cle: "decisionsVerifiees", type: "number", min: 0, step: 1 },
            { cle: "decisionsMisEnOeuvre", type: "number", min: 0, step: 1 },
            { cle: "soWhat", type: "texte-long", large: true },
          ]}
          colonnesCalculees={[
            { cle: "attendues", mode: "entier" },
            { cle: "tauxTenue", mode: "pct" },
            { cle: "facteur", mode: "facteur" },
            { cle: "tauxDecisions", mode: "pct" },
            { cle: "facteurDecisions", mode: "facteur" },
          ]}
          lignesCalculees={calculs.organes.lignes}
          resume={<Pastilles codes={["REG_05", "REG_06", "REG_07", "REG_13", "REG_14", "REG_15"]} />}
        />
      )}

      {feuille === "T_DELAI" && (
        <Section
          id="T_DELAI"
          fixeLabel={t.colCode}
          fixe={(_, i) => i + 1}
          colonnes={[
            {
              cle: "axe",
              type: "select",
              options: AXES_DELAI.map((a) => ({ valeur: a.code, libelle: `${a[langue] || a.fr} (≤ ${a.norme} ${tx.jours})` })),
            },
            {
              cle: "mode",
              type: "select",
              options: [
                { valeur: "Push", libelle: tx.modePush },
                { valeur: "Pull", libelle: tx.modePull },
              ],
            },
            { cle: "reference", type: "text" },
            { cle: "destination", type: "text" },
            { cle: "bl", type: "text" },
            { cle: "depart", type: "date" },
            { cle: "reception", type: "date" },
            { cle: "observation", type: "texte-long", large: true },
          ]}
          colonnesCalculees={[
            { cle: "delai", mode: "entier" },
            { cle: "conforme", mode: "booleen" },
          ]}
          lignesCalculees={calculs.delai.lignesDetail}
          modele
          resume={
            <>
              <Pastilles codes={["DIST_06", "DIST_07"]} />
              <div className="tableau-resume">
                <h3>{tx.resultats}</h3>
                <div className="overflow-x">
                  <table className="tableau-indicateurs">
                    <thead>
                      <tr>
                        <th scope="col">{tx.colonnes.axe}</th>
                        <th scope="col">{tx.lignes}</th>
                        <th scope="col">{tx.conformes}</th>
                        <th scope="col">{tx.colonnes.taux}</th>
                        <th scope="col">{tx.moyenne}</th>
                        <th scope="col">{tx.maximum}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {calculs.delai.axes.map((a) => (
                        <tr key={a.code}>
                          <td>{a[langue] || a.fr}</td>
                          <td>{a.n}</td>
                          <td>{a.conformes}</td>
                          <td className="calc">{formaterCellule(a.taux, "pct")}</td>
                          <td className="calc">{formaterCellule(a.moyenne, "entier")}</td>
                          <td className="calc">{formaterCellule(a.maximum, "entier")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          }
        />
      )}

      {feuille === "T_QTE" && (
        <Section
          id="T_QTE"
          fixeLabel={t.colCode}
          fixe={(_, i) => i + 1}
          colonnes={[
            { cle: "bl", type: "text" },
            { cle: "plan", type: "text" },
            { cle: "destination", type: "text" },
            { cle: "produit", type: "text" },
            { cle: "qteAutorisee", type: "number", min: 0 },
            { cle: "qteLivree", type: "number", min: 0 },
            { cle: "observation", type: "texte-long", large: true },
          ]}
          colonnesCalculees={[
            { cle: "ecartPct", mode: "pctSigne" },
            { cle: "conforme", mode: "booleen" },
          ]}
          lignesCalculees={calculs.qte.lignesDetail}
          modele
          resume={
            <>
              <Pastilles codes={["DIST_08"]} />
              <div className="tableau-resume">
                <h3>{tx.resultats}</h3>
                <p>
                  {calculs.qte.n} {tx.lignes} · {calculs.qte.conformes} {tx.conformes} · {calculs.qte.bls} {tx.bls} · {tx.colonnes.taux} :{" "}
                  <strong>{formaterCellule(calculs.qte.taux, "pct")}</strong>
                </p>
              </div>
            </>
          }
        />
      )}

      {feuille === "T_TRACE" && (
        <Section
          id="T_TRACE"
          fixeLabel={t.colCode}
          fixe={(_, i) => i + 1}
          colonnes={[
            { cle: "bl", type: "text" },
            { cle: "destination", type: "text" },
            { cle: "produit", type: "text" },
            { cle: "qteBL", type: "number", min: 0 },
            { cle: "qteFiche", type: "number", min: 0 },
            { cle: "qteLogiciel", type: "number", min: 0 },
            { cle: "lotPeremption", type: "select", options: optionsOuiNon },
            { cle: "preuve", type: "select", options: optionsOuiNon },
            { cle: "observation", type: "texte-long", large: true },
          ]}
          colonnesCalculees={[{ cle: "taux", mode: "pct" }]}
          lignesCalculees={calculs.trace.lignesDetail}
          modele
          resume={
            <>
              <Pastilles codes={["DIST_09"]} />
              <div className="tableau-resume">
                <h3>{tx.resultats}</h3>
                <p>
                  {calculs.trace.n} {tx.lignes} · {tx.colonnes.taux} : <strong>{formaterCellule(calculs.trace.taux, "pct")}</strong>
                </p>
              </div>
            </>
          }
        />
      )}

      {feuille === "T_PERTES" && (
        <Section
          id="T_PERTES"
          fixeLabel={tx.colonnes.categorie}
          fixe={(_, i) => (CATEGORIES_PERTES[i] ? CATEGORIES_PERTES[i][langue] || CATEGORIES_PERTES[i].fr : "")}
          colonnes={[
            { cle: "geree", type: "select", options: optionsOuiNon },
            { cle: "stockDebut", type: "number", min: 0 },
            { cle: "stockFin", type: "number", min: 0 },
            { cle: "rapportees", type: "number", min: 0 },
            { cle: "peremption", type: "number", min: 0 },
            { cle: "casse", type: "number", min: 0 },
            { cle: "vol", type: "number", min: 0 },
            { cle: "autre", type: "number", min: 0 },
          ]}
          colonnesCalculees={[
            { cle: "stockMoyen", mode: "nombre" },
            { cle: "tauxPerte", mode: "pct" },
          ]}
          lignesCalculees={calculs.pertes.lignes}
          resume={
            <>
              <Pastilles codes={["INU_04", "INU_05"]} />
              <div className="tableau-resume">
                <h3>{tx.resultats}</h3>
                <p>
                  {tx.total} : {tx.colonnes.stockMoyen} <strong>{formaterCellule(calculs.pertes.totalMoyen, "nombre")}</strong> ·{" "}
                  {tx.colonnes.rapportees} <strong>{formaterCellule(calculs.pertes.totalRapportees, "nombre")}</strong> ·{" "}
                  {tx.colonnes.tauxPerte} <strong>{formaterCellule(calculs.pertes.taux, "pct")}</strong>
                </p>
                <p>
                  {tx.fiabilite} : <strong>{formaterCellule(calculs.pertes.fiabilite, "pct")}</strong>
                </p>
                <p>
                  {tx.repartition} : {tx.colonnes.peremption} {formaterCellule(calculs.pertes.parts.peremption, "pct")} ·{" "}
                  {tx.colonnes.casse} {formaterCellule(calculs.pertes.parts.casse, "pct")} · {tx.colonnes.vol}{" "}
                  {formaterCellule(calculs.pertes.parts.vol, "pct")} · {tx.colonnes.autre}{" "}
                  {formaterCellule(calculs.pertes.parts.autre, "pct")}
                </p>
              </div>
            </>
          }
        />
      )}

      {feuille === "T_ARCHIV" && (
        <Section
          id="T_ARCHIV"
          fixeLabel={tx.colonnes.document}
          fixe={(_, i) => (DOCUMENTS_ARCHIV[i] ? DOCUMENTS_ARCHIV[i][langue] || DOCUMENTS_ARCHIV[i].fr : "")}
          colonnes={[
            { cle: "existence", type: "select", options: optionsArchiv },
            { cle: "classement", type: "select", options: optionsArchiv },
            { cle: "emplacement", type: "select", options: optionsArchiv },
            { cle: "datation", type: "select", options: optionsArchiv },
            { cle: "observation", type: "texte-long", large: true },
          ]}
          colonnesCalculees={[{ cle: "score", mode: "pct" }]}
          lignesCalculees={calculs.archiv.lignes}
          resume={
            <>
              <Pastilles codes={["SIGL_09"]} />
              <div className="tableau-resume">
                <h3>{tx.resultats}</h3>
                <p>
                  {calculs.archiv.oui} {t.oui.toLowerCase()} · {calculs.archiv.non} {t.non.toLowerCase()} · {tx.colonnes.taux} :{" "}
                  <strong>{formaterCellule(calculs.archiv.taux, "pct")}</strong>
                </p>
              </div>
            </>
          }
        />
      )}

      {feuille === "T_IMAT" && (
        <Section
          id="T_IMAT"
          entete={
            <div className="form-grid tableau-entete">
              <div className="form-group">
                <label htmlFor="imat-jours">{tx.colonnes.joursPeriode}</label>
                <input
                  id="imat-jours"
                  type="number"
                  min="0"
                  max="366"
                  value={donnees("T_IMAT").joursPeriode ?? ""}
                  onChange={(e) => majEntete("T_IMAT", "joursPeriode", e.target.value === "" ? "" : Number(e.target.value))}
                />
              </div>
            </div>
          }
          fixeLabel={t.colCode}
          fixe={(_, i) => i + 1}
          colonnes={[
            { cle: "produit", type: "text", large: true },
            { cle: "unite", type: "text" },
            { cle: "ficheDispo", type: "select", options: optionsOuiNon },
            { cle: "ficheAJour", type: "select", options: optionsOuiNon },
            { cle: "soldeFiche", type: "number", min: 0 },
            { cle: "soldeLogiciel", type: "number", min: 0 },
            { cle: "stockPhysique", type: "number", min: 0 },
            { cle: "joursRupture", type: "number", min: 0, max: 366 },
          ]}
          colonnesCalculees={[{ cle: "exact", mode: "ouiNon" }]}
          lignesCalculees={calculs.imat.lignes}
          resume={<Indicateurs liste={calculs.imat.indicateurs} />}
        />
      )}

      {feuille === "T_FIN" && (
        <Section
          id="T_FIN"
          entete={
            <div className="form-grid tableau-entete">
              <div className="form-group">
                <label htmlFor="fin-nature">{tx.colonnes.nature}</label>
                <select
                  id="fin-nature"
                  value={donnees("T_FIN").nature || "Annuelles"}
                  onChange={(e) => majEntete("T_FIN", "nature", e.target.value)}
                >
                  <option value="Annuelles">{tx.annuelles}</option>
                  <option value="Semestrielles">{tx.semestrielles}</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="fin-devise">{tx.colonnes.devise}</label>
                <input
                  id="fin-devise"
                  type="text"
                  value={donnees("T_FIN").devise || ""}
                  onChange={(e) => majEntete("T_FIN", "devise", e.target.value)}
                />
              </div>
            </div>
          }
          fixeLabel={tx.colonnes.poste}
          fixe={(_, i) => (POSTES_FIN[i] ? POSTES_FIN[i][langue] || POSTES_FIN[i].fr : "")}
          colonnes={[
            { cle: "n1", type: "number" },
            { cle: "n", type: "number" },
            { cle: "source", type: "text", large: true },
          ]}
          lignesCalculees={[]}
          resume={<Indicateurs liste={calculs.fin.indicateurs} />}
        />
      )}
    </div>
  );
}
