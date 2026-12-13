// Portail d'accès : création du compte local, ouverture de session et récupération.
//
// Principes tenus ici :
//  - le mot de passe et la clé de récupération ne sont jamais conservés, ni en état
//    React au-delà de la saisie, ni dans le stockage : ils servent uniquement à
//    dériver les clés qui enveloppent la clé de données ;
//  - aucun secret (API, mot de passe, jeton) n'est écrit dans le code source ;
//  - les messages d'erreur restent génériques pour ne pas révéler d'information utile.

import { useEffect, useMemo, useRef, useState } from "react";
import { documents, credits, VERSION_OUTIL } from "../data/documents.js";
import { LANGUES, uiPortail } from "../data/libelles.js";
import { cryptoDisponible } from "../lib/crypto.js";
import {
  codeRecuperationValide,
  creerCompte,
  etatVerrou,
  evaluerMotDePasse,
  organisationDisponible,
  ouvrirCompte,
  ouvrirParOrganisation,
  recupererCompte,
  reinitialiserApplication,
} from "../lib/compte.js";

const LOGO = import.meta.env.BASE_URL + "img/anamed.png";

function formaterRestant(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return { m, s };
}

export default function Portail({ langue, setLangue, aCompte, onSession, onReinitialisation }) {
  const t = uiPortail[langue] || uiPortail.fr;

  const [identifiant, setIdentifiant] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [cgu, setCgu] = useState(false);
  const [erreur, setErreur] = useState("");
  const [essais, setEssais] = useState(null);
  const [verrouJusqua, setVerrouJusqua] = useState(0);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const [occupe, setOccupe] = useState(false);
  const [docOuvert, setDocOuvert] = useState(false);
  const [mode, setMode] = useState("normal");
  const [codeRecup, setCodeRecup] = useState("");
  const [codeOrganisation, setCodeOrganisation] = useState("");
  const [nouveauMdp, setNouveauMdp] = useState("");
  const [confirmationNouveau, setConfirmationNouveau] = useState("");
  const [cleAffichee, setCleAffichee] = useState("");
  const [cleOrganisation, setCleOrganisation] = useState("");
  const [note, setNote] = useState(false);
  const [noteOrg, setNoteOrg] = useState(false);
  const [copie, setCopie] = useState("");
  const [copieOrg, setCopieOrg] = useState("");
  const premierChamp = useRef(null);
  const sessionAttente = useRef(null);

  const chiffrementPret = useMemo(() => cryptoDisponible(), []);
  const force = useMemo(() => evaluerMotDePasse(motDePasse), [motDePasse]);
  const forceNouveau = useMemo(() => evaluerMotDePasse(nouveauMdp), [nouveauMdp]);
  const cguDoc = documents.cgu[langue] || documents.cgu.fr;

  useEffect(() => {
    if (!aCompte) return;
    const etat = etatVerrou();
    if (etat.verrouille) setVerrouJusqua(etat.jusqua);
  }, [aCompte]);

  useEffect(() => {
    if (premierChamp.current) premierChamp.current.focus();
  }, [aCompte, docOuvert, mode, cleAffichee]);

  useEffect(() => {
    if (!verrouJusqua) return undefined;
    const iv = setInterval(() => setMaintenant(Date.now()), 1000);
    return () => clearInterval(iv);
  }, [verrouJusqua]);

  // Accès administrateur discret : séquence clavier Ctrl+Alt+Shift+A, sans
  // capteur global, uniquement sur l'écran de connexion.
  useEffect(() => {
    const surSequence = (ev) => {
      const touche = ev.key && ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
      if (!(ev.ctrlKey && ev.altKey && ev.shiftKey && (touche === "a" || touche === "A"))) return;
      ev.preventDefault();
      if (!aCompte) return;
      if (cleAffichee) return;
      if (mode !== "normal") return;
      if (!organisationDisponible()) {
        setErreur("pas_de_cle_organisation");
        return;
      }
      setMode("organisation");
    };
    window.addEventListener("keydown", surSequence);
    return () => window.removeEventListener("keydown", surSequence);
  }, [aCompte, cleAffichee, mode]);

  const restant = verrouJusqua ? formaterRestant(verrouJusqua - maintenant) : null;
  const bloque = Boolean(verrouJusqua && verrouJusqua > maintenant);

  const messageErreur = (cle) => t.erreurs[cle] || t.erreurs.inconnu;

  const traiterException = (err) => {
    const code = err && err.message;
    if (code === "CRYPTO_INDISPONIBLE") setErreur("crypto");
    else if (code === "STOCKAGE_INDISPONIBLE") setErreur("stockage");
    else setErreur("inconnu");
  };

  /** Affiche la clé de récupération avant d'ouvrir la session : elle n'apparaît qu'une fois. */
  const preparerCle = (resultat) => {
    sessionAttente.current = { cle: resultat.cle, identifiant: resultat.identifiant };
    setCleAffichee(resultat.cleRecuperation);
    setCleOrganisation(resultat.cleOrganisation || "");
    setNote(false);
    setNoteOrg(false);
    setCopie("");
    setCopieOrg("");
    setMotDePasse("");
    setConfirmation("");
    setNouveauMdp("");
    setConfirmationNouveau("");
    setCodeRecup("");
    setCodeOrganisation("");
  };

  const soumettre = async (ev) => {
    ev.preventDefault();
    if (occupe || bloque) return;
    setErreur("");
    setEssais(null);

    if (!chiffrementPret) {
      setErreur("crypto");
      return;
    }

    if (!aCompte) {
      if (!cgu) {
        setErreur("cgu_requis");
        return;
      }
      if (motDePasse !== confirmation) {
        setErreur("mot_de_passe_different");
        return;
      }
    }

    setOccupe(true);
    try {
      if (aCompte) {
        const r = await ouvrirCompte({ motDePasse });
        if (r.ok) {
          if (r.cleRecuperation) {
            // Compte v1 migré : la clé de récupération vient d'être créée.
            preparerCle(r);
            return;
          }
          setMotDePasse("");
          onSession({ cle: r.cle, identifiant: r.identifiant });
          return;
        }
        if (r.raison === "verrou") {
          setVerrouJusqua(r.jusqua || Date.now());
          setErreur("verrou");
        } else if (r.raison === "incorrect") {
          setEssais(typeof r.essaisRestants === "number" ? r.essaisRestants : null);
          if (r.jusqua) setVerrouJusqua(r.jusqua);
          setErreur("incorrect");
        } else {
          setErreur(r.raison === "aucun_compte" ? "aucun_compte" : r.raison);
        }
      } else {
        const r = await creerCompte({ identifiant, motDePasse });
        if (r.ok) {
          preparerCle(r);
          return;
        }
        setErreur(r.raison === "mot_de_passe_faible" ? "mot_de_passe_faible" : r.raison);
      }
    } catch (err) {
      traiterException(err);
    } finally {
      setOccupe(false);
    }
  };

  const soumettreRecuperation = async (ev) => {
    ev.preventDefault();
    if (occupe || bloque) return;
    setErreur("");
    setEssais(null);

    if (!chiffrementPret) {
      setErreur("crypto");
      return;
    }
    if (!codeRecuperationValide(codeRecup)) {
      setErreur("code_invalide");
      return;
    }
    if (nouveauMdp !== confirmationNouveau) {
      setErreur("mot_de_passe_different");
      return;
    }
    if (!forceNouveau.valide) {
      setErreur("mot_de_passe_faible");
      return;
    }

    setOccupe(true);
    try {
      const r = await recupererCompte({ codeRecup, nouveauMotDePasse: nouveauMdp });
      if (r.ok) {
        preparerCle(r);
        return;
      }
      if (r.raison === "verrou") {
        setVerrouJusqua(r.jusqua || Date.now());
        setErreur("verrou");
      } else if (r.raison === "code_incorrect") {
        setEssais(typeof r.essaisRestants === "number" ? r.essaisRestants : null);
        if (r.jusqua) setVerrouJusqua(r.jusqua);
        setErreur("code_incorrect");
      } else {
        setErreur(r.raison);
      }
    } catch (err) {
      traiterException(err);
    } finally {
      setOccupe(false);
    }
  };

  const terminer = () => {
    const session = sessionAttente.current;
    if (!session) return;
    sessionAttente.current = null;
    setCleAffichee("");
    setCleOrganisation("");
    setNote(false);
    setNoteOrg(false);
    setCopie("");
    setCopieOrg("");
    onSession(session);
  };

  const copierCle = async () => {
    try {
      await navigator.clipboard.writeText(cleAffichee);
      setCopie("ok");
    } catch {
      setCopie("echec");
    }
  };

  const copierCleOrganisation = async () => {
    try {
      await navigator.clipboard.writeText(cleOrganisation);
      setCopieOrg("ok");
    } catch {
      setCopieOrg("echec");
    }
  };

  const annulerRecuperation = () => {
    setMode("normal");
    setCodeRecup("");
    setNouveauMdp("");
    setConfirmationNouveau("");
    setErreur("");
    setEssais(null);
  };

  const ouvrirEspaceAdministration = () => {
    setMode("organisation");
    setErreur("");
    setEssais(null);
    setCodeOrganisation("");
  };

  const annulerOrganisation = () => {
    setMode("normal");
    setCodeOrganisation("");
    setErreur("");
    setEssais(null);
  };

  const soumettreOrganisation = async (ev) => {
    ev.preventDefault();
    if (occupe || bloque) return;
    setErreur("");
    setEssais(null);

    if (!chiffrementPret) {
      setErreur("crypto");
      return;
    }
    if (!codeRecuperationValide(codeOrganisation)) {
      setErreur("code_invalide");
      return;
    }

    setOccupe(true);
    try {
      const r = await ouvrirParOrganisation({ codeOrganisation });
      if (r.ok) {
        onSession({ cle: r.cle, identifiant: r.identifiant });
        return;
      }
      if (r.raison === "verrou") {
        setVerrouJusqua(r.jusqua || Date.now());
        setErreur("verrou");
      } else {
        setErreur(r.raison);
      }
    } catch (err) {
      traiterException(err);
    } finally {
      setOccupe(false);
    }
  };

  const oublier = () => {
    const avertissement = t.oublierConfirmer;
    if (!window.confirm(avertissement)) return;
    reinitialiserApplication();
    setMotDePasse("");
    setConfirmation("");
    setErreur("");
    setEssais(null);
    setVerrouJusqua(0);
    onReinitialisation();
  };

  const titre = cleAffichee
    ? t.cleAfficheeTitre
    : mode === "organisation"
      ? t.orgTitre
      : mode === "recuperation"
        ? t.recupTitre
        : aCompte
          ? t.connexionTitre
          : t.creationTitre;

  return (
    <div className="portail">
      <header className="portail-entete">
        <div className="portail-marque">
          <img src={LOGO} alt={t.marque} className="portail-logo" width="64" height="60" />
          <div>
            <p className="portail-institution">{t.institution}</p>
            <h1>{t.titre}</h1>
            <p className="portail-soustitre">{t.sousTitre}</p>
          </div>
        </div>
        <label className="lang-select">
          <span>{t.changerLangue}</span>
          <select aria-label={t.changerLangue} value={langue} onChange={(e) => setLangue(e.target.value)}>
            {LANGUES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.nom}
              </option>
            ))}
          </select>
        </label>
      </header>

      <main className="portail-corps">
        <section className="portail-carte" aria-labelledby="portail-titre">
          <h2 id="portail-titre">{titre}</h2>

          {cleAffichee ? (
            <>
              <p className="note">{t.cleAfficheeIntro}</p>
              <p className="cle-recup" aria-live="polite">
                <code>{cleAffichee}</code>
              </p>
              <div className="boutons">
                <button type="button" className="btn btn-secondary" onClick={copierCle}>
                  {t.copier}
                </button>
              </div>
              {copie === "ok" && (
                <p className="note" role="status">
                  {t.copie}
                </p>
              )}
              {copie === "echec" && (
                <p className="alerte" role="alert">
                  {t.copieEchec}
                </p>
              )}
              <p className="avertissement">{t.cleAfficheeAvert}</p>
              <div className="champ case">
                <input
                  id="note-cle"
                  type="checkbox"
                  checked={note}
                  onChange={(e) => setNote(e.target.checked)}
                />
                <label htmlFor="note-cle">{t.jaiNote}</label>
              </div>
              {cleOrganisation && (
                <>
                  <p className="note">{t.orgAfficheeIntro}</p>
                  <p className="cle-recup" aria-live="polite">
                    <code>{cleOrganisation}</code>
                  </p>
                  <div className="boutons">
                    <button type="button" className="btn btn-secondary" onClick={copierCleOrganisation}>
                      {t.copier}
                    </button>
                  </div>
                  {copieOrg === "ok" && (
                    <p className="note" role="status">
                      {t.copie}
                    </p>
                  )}
                  {copieOrg === "echec" && (
                    <p className="alerte" role="alert">
                      {t.copieEchec}
                    </p>
                  )}
                  <p className="avertissement">{t.orgAfficheeAvert}</p>
                  <div className="champ case">
                    <input
                      id="note-org"
                      type="checkbox"
                      checked={noteOrg}
                      onChange={(e) => setNoteOrg(e.target.checked)}
                    />
                    <label htmlFor="note-org">{t.jaiRemisOrg}</label>
                  </div>
                </>
              )}
              <button
                type="button"
                className="btn btn-primary btn-large"
                disabled={!note || (cleOrganisation && !noteOrg)}
                onClick={terminer}
              >
                {t.continuer}
              </button>
            </>
          ) : (
            <>
              <p className="note">
                {mode === "organisation"
                  ? t.orgIntro
                  : mode === "recuperation"
                    ? t.recupIntro
                    : aCompte
                      ? t.connexionIntro
                      : t.creationIntro}
              </p>

              {!chiffrementPret && (
                <p className="alerte" role="alert">
                  {t.erreurs.crypto}
                </p>
              )}

              <form
                onSubmit={mode === "organisation" ? soumettreOrganisation : mode === "recuperation" ? soumettreRecuperation : soumettre}
                noValidate
              >
                {mode === "normal" && !aCompte && (
                  <div className="champ">
                    <label htmlFor="identifiant">{t.identifiant}</label>
                    <input
                      id="identifiant"
                      ref={premierChamp}
                      type="text"
                      autoComplete="username"
                      maxLength={60}
                      value={identifiant}
                      onChange={(e) => setIdentifiant(e.target.value)}
                      aria-describedby="identifiant-aide"
                      required
                    />
                    <p id="identifiant-aide" className="aide">
                      {t.identifiantAide}
                    </p>
                  </div>
                )}

                {mode === "organisation" ? (
                  <>
                    <div className="champ">
                      <label htmlFor="codeorganisation">{t.orgCle}</label>
                      <input
                        id="codeorganisation"
                        ref={premierChamp}
                        type="text"
                        autoComplete="off"
                        spellCheck={false}
                        maxLength={40}
                        value={codeOrganisation}
                        onChange={(e) => setCodeOrganisation(e.target.value)}
                        aria-describedby="codeorganisation-aide"
                        required
                      />
                      <p id="codeorganisation-aide" className="aide">
                        {t.cleRecupAide}
                      </p>
                    </div>
                  </>
                ) : mode === "recuperation" ? (
                  <>
                    <div className="champ">
                      <label htmlFor="coderecup">{t.cleRecup}</label>
                      <input
                        id="coderecup"
                        ref={premierChamp}
                        type="text"
                        autoComplete="off"
                        spellCheck={false}
                        maxLength={40}
                        value={codeRecup}
                        onChange={(e) => setCodeRecup(e.target.value)}
                        aria-describedby="coderecup-aide"
                        required
                      />
                      <p id="coderecup-aide" className="aide">
                        {t.cleRecupAide}
                      </p>
                    </div>

                    <div className="champ">
                      <label htmlFor="nouveaumdp">{t.nouveauMdp}</label>
                      <input
                        id="nouveaumdp"
                        type="password"
                        autoComplete="new-password"
                        value={nouveauMdp}
                        onChange={(e) => setNouveauMdp(e.target.value)}
                        aria-describedby="nouveaumdp-regles"
                        required
                      />
                    </div>

                    <div className="champ">
                      <label htmlFor="confirmationnouveau">{t.confirmerNouveau}</label>
                      <input
                        id="confirmationnouveau"
                        type="password"
                        autoComplete="new-password"
                        value={confirmationNouveau}
                        onChange={(e) => setConfirmationNouveau(e.target.value)}
                        required
                      />
                    </div>

                    {nouveauMdp !== "" && (
                      <div className="force" aria-live="polite">
                        <div className="force-barre" aria-hidden="true">
                          <div className={"force-niveau niveau-" + forceNouveau.score} />
                        </div>
                        <p>
                          {t.force} : <strong>{t.forceNiveaux[forceNouveau.score]}</strong>
                        </p>
                      </div>
                    )}

                    <div id="nouveaumdp-regles" className="regles">
                      <p>{t.reglesTitre}</p>
                      <ul>
                        {t.regles.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  </>
                ) : mode === "normal" ? (
                  <>
                    <div className="champ">
                      <label htmlFor="motdepasse">{t.motDePasse}</label>
                      <input
                        id="motdepasse"
                        ref={aCompte ? premierChamp : undefined}
                        type="password"
                        autoComplete={aCompte ? "current-password" : "new-password"}
                        value={motDePasse}
                        onChange={(e) => setMotDePasse(e.target.value)}
                        aria-describedby={!aCompte ? "mdp-regles" : undefined}
                        required
                      />
                    </div>

                    {!aCompte && (
                      <>
                        <div className="champ">
                          <label htmlFor="confirmation">{t.confirmation}</label>
                          <input
                            id="confirmation"
                            type="password"
                            autoComplete="new-password"
                            value={confirmation}
                            onChange={(e) => setConfirmation(e.target.value)}
                            required
                          />
                        </div>

                        {motDePasse !== "" && (
                          <div className="force" aria-live="polite">
                            <div className="force-barre" aria-hidden="true">
                              <div className={"force-niveau niveau-" + force.score} />
                            </div>
                            <p>
                              {t.force} : <strong>{t.forceNiveaux[force.score]}</strong>
                            </p>
                          </div>
                        )}

                        <div id="mdp-regles" className="regles">
                          <p>{t.reglesTitre}</p>
                          <ul>
                            {t.regles.map((r, i) => (
                              <li key={i}>{r}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="champ case">
                          <input
                            id="cgu"
                            type="checkbox"
                            checked={cgu}
                            onChange={(e) => setCgu(e.target.checked)}
                          />
                          <label htmlFor="cgu">{t.accepter}</label>
                        </div>

                        <button
                          type="button"
                          className="btn-lien"
                          aria-expanded={docOuvert}
                          aria-controls="cgu-panneau"
                          onClick={() => setDocOuvert((v) => !v)}
                        >
                          {docOuvert ? t.fermerCgu : t.voirCgu}
                        </button>

                        {docOuvert && (
                          <div id="cgu-panneau" className="cgu-panneau" tabIndex={-1}>
                            <h3>{cguDoc.titre}</h3>
                            <p className="note">{cguDoc.intro}</p>
                            <div className="cgu-defilement">
                              {cguDoc.sections.map((s, i) => (
                                <section key={i}>
                                  <h4>{s.titre}</h4>
                                  {(s.paragraphes || []).map((p, j) => (
                                    <p key={j}>{p}</p>
                                  ))}
                                  {s.liste && (
                                    <ul>
                                      {s.liste.map((item, j) => (
                                        <li key={j}>{item}</li>
                                      ))}
                                    </ul>
                                  )}
                                </section>
                              ))}
                            </div>
                          </div>
                        )}

                        <p className="avertissement">{t.avertissementPerte}</p>
                      </>
                    )}
                  </>
                ) : null}

                {erreur && (
                  <p className="alerte" role="alert">
                    {messageErreur(erreur)}
                    {(erreur === "incorrect" || erreur === "code_incorrect") && essais != null && (
                      <>
                        {" "}
                        — {essais} {t.essaisRestants}
                      </>
                    )}
                  </p>
                )}

                {bloque && restant && (
                  <p className="alerte" role="status">
                    {t.deverrouilleDans} {restant.m} {t.minutes} {String(restant.s).padStart(2, "0")}{" "}
                    {t.secondes}
                  </p>
                )}

                <button
                  className="btn btn-primary btn-large"
                  type="submit"
                  disabled={occupe || bloque || !chiffrementPret}
                >
                  {occupe
                    ? "…"
                    : mode === "organisation"
                      ? t.orgValider
                      : mode === "recuperation"
                        ? t.recuperer
                        : aCompte
                          ? t.ouvrir
                          : t.creer}
                </button>
              </form>

              {mode === "recuperation" && (
                <p className="note oubli">
                  <button type="button" className="btn-lien" onClick={annulerRecuperation}>
                    {t.annuler}
                  </button>
                </p>
              )}

              {mode === "organisation" && (
                <p className="note oubli">
                  <button type="button" className="btn-lien" onClick={annulerOrganisation}>
                    {t.annuler}
                  </button>
                </p>
              )}

              {aCompte && mode === "normal" && (
                <p className="note oubli">
                  <button
                    type="button"
                    className="btn-lien"
                    onClick={() => {
                      setMode("recuperation");
                      setErreur("");
                      setEssais(null);
                    }}
                  >
                    {t.recupLien}
                  </button>
                </p>
              )}

              {aCompte && mode === "normal" && (
                <p className="note oubli">
                  {t.avertissementPerte}{" "}
                  <button type="button" className="btn-lien" onClick={oublier}>
                    {t.reinitialiser}
                  </button>
                </p>
              )}
            </>
          )}
        </section>

        <aside className="portail-aside" aria-labelledby="securite-titre">
          <section className="portail-carte securite">
            <h2 id="securite-titre">{t.securiteTitre}</h2>
            <ul>
              {t.securitePoints.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
            <h3>{t.contactsTitre}</h3>
            <p>
              <strong>{t.contactConception}</strong>
              <br />
              {credits.conception.nom} ·{" "}
              <a href={"tel:" + credits.conception.tel.replace(/\s/g, "")}>{credits.conception.tel}</a>
              <br />
              <a href={"mailto:" + credits.conception.email}>{credits.conception.email}</a>
            </p>
            <p>
              <strong>{t.contactDeveloppement}</strong>
              <br />
              {credits.developpement.nom} ·{" "}
              <a href={"tel:" + credits.developpement.tel.replace(/\s/g, "")}>{credits.developpement.tel}</a>
              <br />
              <a href={"mailto:" + credits.developpement.email}>{credits.developpement.email}</a>
            </p>
          </section>
        </aside>
      </main>

      <footer className="portail-pied">
        <p>
          {t.pied} · {VERSION_OUTIL}
        </p>
      </footer>
    </div>
  );
}
