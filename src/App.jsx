// Point d'entrée : porte d'authentification locale puis application d'évaluation.
//
// Aucune donnée critique n'est exposée ici : pas de clé d'API, pas de mot de passe,
// pas d'URL de service. Le compte et le chiffrement sont gérés dans src/lib/compte.js.

import { useCallback, useEffect, useRef, useState } from "react";
import Portail from "./components/Portail.jsx";
import Evaluateur from "./Evaluateur.jsx";
import { DUREE_INACTIVITE_MS, compteExiste, journaliser } from "./lib/compte.js";
import { langueInitiale, memoriserLangue } from "./data/libelles.js";
import "./index.css";

const EVENEMENTS_ACTIVITE = ["mousemove", "mousedown", "keydown", "touchstart", "scroll"];

function comptePresent() {
  try {
    return compteExiste();
  } catch {
    // Stockage local inaccessible : le portail affichera l'erreur au moment de l'action.
    return false;
  }
}

export default function App() {
  const [langue, setLangue] = useState(langueInitiale);
  const [session, setSession] = useState(null);
  const [aCompte, setACompte] = useState(comptePresent);
  const minuteur = useRef(null);

  useEffect(() => {
    memoriserLangue(langue);
    document.documentElement.lang = langue;
  }, [langue]);

  const verrouiller = useCallback((raison) => {
    setSession(null);
    try {
      journaliser(raison === "inactivite" ? "verrouillage_inactivite" : "verrouillage_manuel");
    } catch {
      /* le journal ne doit jamais bloquer le verrouillage */
    }
  }, []);

  // Verrouillage automatique après inactivité : la clé de déchiffrement est
  // abandonnée avec l'état de session, les données restent chiffrées au repos.
  useEffect(() => {
    if (!session) return undefined;

    const rearmer = () => {
      if (minuteur.current) clearTimeout(minuteur.current);
      minuteur.current = setTimeout(() => verrouiller("inactivite"), DUREE_INACTIVITE_MS);
    };

    EVENEMENTS_ACTIVITE.forEach((nom) => window.addEventListener(nom, rearmer, { passive: true }));
    rearmer();

    return () => {
      EVENEMENTS_ACTIVITE.forEach((nom) => window.removeEventListener(nom, rearmer));
      if (minuteur.current) clearTimeout(minuteur.current);
    };
  }, [session, verrouiller]);

  const ouvrirSession = (nouvelle) => {
    setACompte(true);
    setSession(nouvelle);
  };

  if (!session) {
    return (
      <Portail
        langue={langue}
        setLangue={setLangue}
        aCompte={aCompte}
        onSession={ouvrirSession}
        onReinitialisation={() => setACompte(false)}
      />
    );
  }

  return (
    <Evaluateur
      cle={session.cle}
      identifiant={session.identifiant}
      langue={langue}
      setLangue={setLangue}
      onVerrouiller={() => verrouiller("manuel")}
    />
  );
}
