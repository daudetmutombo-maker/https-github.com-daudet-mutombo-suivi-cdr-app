// Panneau « Sécurité » de l'application : changement de mot de passe et
// renouvellement de la clé de récupération.
//
// Les deux opérations ré-enveloppent la même clé de données : les évaluations
// déjà chiffrées restent lisibles et ne sont pas réécrites. Le mot de passe
// actuel est exigé à chaque fois : la clé de récupération n'est jamais affichée
// sans preuve d'identité.

import { useEffect, useRef, useState } from "react";
import { ui, uiPortail } from "../data/libelles.js";
import {
  changerMotDePasse,
  evaluerMotDePasse,
  genererCleOrganisation,
  organisationDisponible,
  regenererCleRecuperation,
} from "../lib/compte.js";

export default function Securite({ langue, onFermer }) {
  const t = ui[langue] || ui.fr;
  const tp = uiPortail[langue] || uiPortail.fr;

  const [ancien, setAncien] = useState("");
  const [nouveau, setNouveau] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [messageMdp, setMessageMdp] = useState("");
  const [erreurMdp, setErreurMdp] = useState("");

  const [mdpCle, setMdpCle] = useState("");
  const [nouvelleCle, setNouvelleCle] = useState("");
  const [erreurCle, setErreurCle] = useState("");
  const [copie, setCopie] = useState("");

  const [mdpOrg, setMdpOrg] = useState("");
  const [cleOrg, setCleOrg] = useState("");
  const [erreurOrg, setErreurOrg] = useState("");
  const [copieOrganisation, setCopieOrganisation] = useState("");
  const [organisationExiste, setOrganisationExiste] = useState(organisationDisponible());

  const [occupe, setOccupe] = useState(false);
  const premierChamp = useRef(null);
  const modale = useRef(null);
  const precedent = useRef(null);

  useEffect(() => {
    if (premierChamp.current) premierChamp.current.focus();
  }, []);

  useEffect(() => {
    setOrganisationExiste(organisationDisponible());
  }, []);

  // Mémorise l'élément qui avait le focus, puis le restitue à la fermeture.
  useEffect(() => {
    precedent.current = document.activeElement;
    return () => {
      if (precedent.current && typeof precedent.current.focus === "function") {
        precedent.current.focus();
      }
    };
  }, []);

  useEffect(() => {
    const surTouche = (ev) => {
      if (ev.key === "Escape") {
        onFermer();
        return;
      }
      if (ev.key !== "Tab") return;

      // Piège à focus : la tabulation reste dans la boîte de dialogue.
      const racine = modale.current;
      if (!racine) return;
      const focusables = [...racine.querySelectorAll("button, input, select, textarea, [href]")].filter(
        (el) => !el.disabled && el.offsetParent !== null
      );
      if (focusables.length === 0) return;
      const premier = focusables[0];
      const dernier = focusables[focusables.length - 1];
      if (ev.shiftKey && document.activeElement === premier) {
        ev.preventDefault();
        dernier.focus();
      } else if (!ev.shiftKey && document.activeElement === dernier) {
        ev.preventDefault();
        premier.focus();
      }
    };
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [onFermer]);

  const messageErreur = (cle) => tp.erreurs[cle] || tp.erreurs.inconnu;

  const changer = async (ev) => {
    ev.preventDefault();
    if (occupe) return;
    setMessageMdp("");
    setErreurMdp("");

    if (nouveau !== confirmation) {
      setErreurMdp("mot_de_passe_different");
      return;
    }
    if (!evaluerMotDePasse(nouveau).valide) {
      setErreurMdp("mot_de_passe_faible");
      return;
    }

    setOccupe(true);
    try {
      const r = await changerMotDePasse({ ancienMotDePasse: ancien, nouveauMotDePasse: nouveau });
      if (r.ok) {
        setAncien("");
        setNouveau("");
        setConfirmation("");
        setMessageMdp(t.mdpChange);
      } else {
        setErreurMdp(r.raison);
      }
    } catch (err) {
      setErreurMdp(err && err.message === "CRYPTO_INDISPONIBLE" ? "crypto" : "inconnu");
    } finally {
      setOccupe(false);
    }
  };

  const regenerer = async (ev) => {
    ev.preventDefault();
    if (occupe) return;
    setErreurCle("");
    setCopie("");

    setOccupe(true);
    try {
      const r = await regenererCleRecuperation({ motDePasse: mdpCle });
      if (r.ok) {
        setNouvelleCle(r.cleRecuperation);
        setMdpCle("");
      } else {
        setErreurCle(r.raison);
      }
    } catch (err) {
      setErreurCle(err && err.message === "CRYPTO_INDISPONIBLE" ? "crypto" : "inconnu");
    } finally {
      setOccupe(false);
    }
  };

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(nouvelleCle);
      setCopie("ok");
    } catch {
      setCopie("echec");
    }
  };

  const genererOrganisation = async (ev) => {
    ev.preventDefault();
    if (occupe) return;
    setErreurOrg("");
    setCopieOrganisation("");
    setOccupe(true);
    try {
      const r = await genererCleOrganisation({ motDePasse: mdpOrg });
      if (r.ok) {
        setCleOrg(r.cleOrganisation);
        setOrganisationExiste(true);
        setMdpOrg("");
      } else {
        setErreurOrg(r.raison);
      }
    } catch (err) {
      setErreurOrg(err && err.message === "CRYPTO_INDISPONIBLE" ? "crypto" : "inconnu");
    } finally {
      setOccupe(false);
    }
  };

  const copierOrganisation = async () => {
    try {
      await navigator.clipboard.writeText(cleOrg);
      setCopieOrganisation("ok");
    } catch {
      setCopieOrganisation("echec");
    }
  };

  return (
    <div className="modale-fond" onMouseDown={(e) => e.target === e.currentTarget && onFermer()}>
      <div className="modale" ref={modale} role="dialog" aria-modal="true" aria-labelledby="securite-modale-titre">
        <div className="modale-entete">
          <h2 id="securite-modale-titre">{t.securiteTitre}</h2>
          <button type="button" className="btn btn-secondary" onClick={onFermer}>
            {t.fermer}
          </button>
        </div>
        <p className="note">{t.securiteIntro}</p>

        <hr className="modale-separateur" />
        <h3>{t.changerMdp}</h3>
        <form onSubmit={changer} noValidate>
          <div className="champ">
            <label htmlFor="sec-ancien">{t.mdpActuel}</label>
            <input
              id="sec-ancien"
              ref={premierChamp}
              type="password"
              autoComplete="current-password"
              value={ancien}
              onChange={(e) => setAncien(e.target.value)}
              required
            />
          </div>
          <div className="champ">
            <label htmlFor="sec-nouveau">{t.nouveauMdp}</label>
            <input
              id="sec-nouveau"
              type="password"
              autoComplete="new-password"
              value={nouveau}
              onChange={(e) => setNouveau(e.target.value)}
              required
            />
          </div>
          <div className="champ">
            <label htmlFor="sec-confirmation">{t.confirmerMdp}</label>
            <input
              id="sec-confirmation"
              type="password"
              autoComplete="new-password"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              required
            />
          </div>

          {erreurMdp && (
            <p className="alerte" role="alert">
              {messageErreur(erreurMdp)}
            </p>
          )}
          {messageMdp && (
            <p className="note" role="status">
              {messageMdp}
            </p>
          )}

          <button type="submit" className="btn btn-primary" disabled={occupe}>
            {t.changerMdp}
          </button>
        </form>

        <hr className="modale-separateur" />
        <h3>{t.cleRecupTitre}</h3>
        <p className="note">{t.cleRecupIntro}</p>

        {nouvelleCle ? (
          <>
            <p className="note">{t.nouvelleCle}</p>
            <p className="cle-recup" aria-live="polite">
              <code>{nouvelleCle}</code>
            </p>
            <div className="boutons">
              <button type="button" className="btn btn-secondary" onClick={copier}>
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
                {tp.copieEchec}
              </p>
            )}
            <p className="avertissement">{tp.cleAfficheeAvert}</p>
          </>
        ) : (
          <form onSubmit={regenerer} noValidate>
            <div className="champ">
              <label htmlFor="sec-mdp-cle">{t.mdpActuel}</label>
              <input
                id="sec-mdp-cle"
                type="password"
                autoComplete="current-password"
                value={mdpCle}
                onChange={(e) => setMdpCle(e.target.value)}
                required
              />
            </div>
            {erreurCle && (
              <p className="alerte" role="alert">
                {messageErreur(erreurCle)}
              </p>
            )}
            <button type="submit" className="btn btn-secondary" disabled={occupe}>
              {t.regenererCle}
            </button>
          </form>
        )}

        <hr className="modale-separateur" />
        <h3>{t.orgTitre}</h3>
        <p className="note">{t.orgIntro}</p>

        {cleOrg ? (
          <>
            <p className="note">{t.orgNouvelle}</p>
            <p className="cle-recup" aria-live="polite">
              <code>{cleOrg}</code>
            </p>
            <div className="boutons">
              <button type="button" className="btn btn-secondary" onClick={copierOrganisation}>
                {t.copier}
              </button>
            </div>
            {copieOrganisation === "ok" && (
              <p className="note" role="status">
                {t.copie}
              </p>
            )}
            {copieOrganisation === "echec" && (
              <p className="alerte" role="alert">
                {tp.copieEchec}
              </p>
            )}
            <p className="avertissement">{t.orgAvert}</p>
          </>
        ) : (
          <form onSubmit={genererOrganisation} noValidate>
            <div className="champ">
              <label htmlFor="sec-mdp-org">{t.mdpActuel}</label>
              <input
                id="sec-mdp-org"
                type="password"
                autoComplete="current-password"
                value={mdpOrg}
                onChange={(e) => setMdpOrg(e.target.value)}
                required
              />
            </div>
            {erreurOrg && (
              <p className="alerte" role="alert">
                {messageErreur(erreurOrg)}
              </p>
            )}
            <button type="submit" className="btn btn-secondary" disabled={occupe}>
              {organisationExiste ? t.orgRenouveler : t.orgGenerer}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
