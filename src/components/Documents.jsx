// Affichage des documents de l'outil : conditions d'utilisation, guide,
// aide-mémoire de l'évaluateur et page « À propos » (crédits, fiche technique).
//
// Aucune donnée n'est chargée depuis le réseau : le contenu vient de
// src/data/documents.js et reste disponible hors ligne.

import { documents, credits, VERSION_OUTIL, DATE_VERSION } from "../data/documents.js";
import { uiDocuments } from "../data/libelles.js";

function BlocSection({ section }) {
  return (
    <section className="doc-section">
      <h3>{section.titre}</h3>
      {(section.paragraphes || []).map((p, i) => (
        <p key={"p" + i}>{p}</p>
      ))}
      {section.liste && (
        <ul>
          {section.liste.map((item, i) => (
            <li key={"l" + i}>{item}</li>
          ))}
        </ul>
      )}
      {section.table && (
        <div className="overflow-x">
          <table>
            <thead>
              <tr>
                {section.table.entetes.map((e, i) => (
                  <th key={"h" + i}>{e}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.table.lignes.map((ligne, i) => (
                <tr key={"r" + i}>
                  {ligne.map((cellule, j) => (
                    <td key={"c" + j}>{cellule}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Apropos({ langue }) {
  const d = uiDocuments[langue] || uiDocuments.fr;
  const c = credits;

  return (
    <div className="doc-corps">
      <section className="doc-section">
        <h3>{d.aproposTitre}</h3>
        <p>{d.aproposTexte}</p>
        <p>
          <strong>{d.version} :</strong> {VERSION_OUTIL} — {DATE_VERSION}
        </p>
      </section>

      <section className="doc-section">
        <h3>{d.institution}</h3>
        <p>
          <strong>{c.institution.nom}</strong> — {c.institution.complet[langue] || c.institution.complet.fr}
          <br />
          {c.institution.appui[langue] || c.institution.appui.fr}
        </p>
      </section>

      <div className="credits">
        <article className="credit">
          <h3>{d.conception}</h3>
          <p className="credit-nom">{c.conception.nom}</p>
          <p className="credit-qualite">{c.conception.qualite[langue] || c.conception.qualite.fr}</p>
          <p>
            {d.telephone} : <a href={"tel:" + c.conception.tel.replace(/\s/g, "")}>{c.conception.tel}</a>
            <br />
            {d.courriel} : <a href={"mailto:" + c.conception.email}>{c.conception.email}</a>
          </p>
        </article>

        <article className="credit">
          <h3>{d.developpement}</h3>
          <p className="credit-nom">{c.developpement.nom}</p>
          <p className="credit-qualite">{c.developpement.qualite[langue] || c.developpement.qualite.fr}</p>
          <p>
            {d.telephone} : <a href={"tel:" + c.developpement.tel.replace(/\s/g, "")}>{c.developpement.tel}</a>
            {c.developpement.email && (
              <>
                <br />
                {d.courriel} : <a href={"mailto:" + c.developpement.email}>{c.developpement.email}</a>
              </>
            )}
          </p>
        </article>
      </div>

      <section className="doc-section">
        <h3>{d.propriete}</h3>
        <p>{d.proprieteTexte}</p>
      </section>

      <section className="doc-section">
        <h3>{d.technique}</h3>
        <div className="overflow-x">
          <table>
            <tbody>
              {d.techniqueLignes.map(([cle, valeur], i) => (
                <tr key={i}>
                  <th scope="row">{cle}</th>
                  <td>{valeur}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="doc-section">
        <h3>{d.limiteTitre}</h3>
        <ul>
          {d.limites.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/**
 * @param {{langue: "fr"|"en", actif: string, setActif?: (id: string) => void, sansOnglets?: boolean}} props
 */
export default function Documents({ langue, actif, setActif, sansOnglets = false }) {
  const d = uiDocuments[langue] || uiDocuments.fr;
  const doc = documents[actif];
  const contenu = doc ? doc[langue] || doc.fr : null;

  return (
    <div className="documents">
      {!sansOnglets && (
        <nav className="tabs sous-tabs doc-nav" aria-label={d.titre}>
          {Object.keys(d.onglets).map((id) => (
            <button
              key={id}
              type="button"
              className={"tab" + (actif === id ? " active" : "")}
              aria-pressed={actif === id}
              onClick={() => setActif && setActif(id)}
            >
              {d.onglets[id]}
            </button>
          ))}
        </nav>
      )}

      {actif === "apropos" ? (
        <Apropos langue={langue} />
      ) : contenu ? (
        <div className="doc-corps">
          <h2 className="doc-titre">{contenu.titre}</h2>
          <p className="doc-intro">{contenu.intro}</p>
          {contenu.sections.map((section, i) => (
            <BlocSection key={i} section={section} />
          ))}
          <p className="note doc-version">
            {d.version} {VERSION_OUTIL} — {DATE_VERSION}
          </p>
        </div>
      ) : null}
    </div>
  );
}
