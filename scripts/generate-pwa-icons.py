#!/usr/bin/env python3
"""Génère les icônes PWA à partir du logo ANAMED (fichier racine « LOGO ANAMED jpeg.jpg »).

Sorties (fond blanc opaque, logo centré) :
  public/icons/icon-192.png          192×192 (« any », exigé pour l'installation)
  public/icons/icon-512.png          512×512 (« any », exigé pour l'installation)
  public/icons/icon-maskable-512.png 512×512 (« maskable », logo dans la zone de sécurité)
  public/icons/apple-touch-icon.png  180×180 (iOS)

Dépendance : Pillow (`pip install Pillow`). Relancer si le logo change.
"""

from pathlib import Path

from PIL import Image

RACINE = Path(__file__).resolve().parent.parent
SOURCE = RACINE / "LOGO ANAMED jpeg.jpg"
SORTIE = RACINE / "public" / "icons"
FOND = (255, 255, 255)


def rogner_bordures_blanches(image: Image.Image) -> Image.Image:
    """Recadre sur le contenu non blanc pour maximiser le logo dans l'icône."""
    gris = image.convert("L")
    # Seuil : tout pixel < 250 est considéré comme du contenu.
    masque = gris.point(lambda p: 255 if p < 250 else 0)
    cadre = masque.getbbox()
    return image.crop(cadre) if cadre else image


def fabriquer(logo: Image.Image, taille: int, part_largeur: float) -> Image.Image:
    """Compose une icône carrée : logo centré occupant `part_largeur` de la largeur."""
    canevas = Image.new("RGB", (taille, taille), FOND)
    largeur_cible = round(taille * part_largeur)
    hauteur_cible = round(logo.height * largeur_cible / logo.width)
    reduit = logo.resize((largeur_cible, hauteur_cible), Image.LANCZOS)
    x = (taille - largeur_cible) // 2
    y = (taille - hauteur_cible) // 2
    canevas.paste(reduit, (x, y))
    return canevas


def main() -> None:
    if not SOURCE.exists():
        raise SystemExit(f"Logo introuvable : {SOURCE}")
    SORTIE.mkdir(parents=True, exist_ok=True)
    logo = rogner_bordures_blanches(Image.open(SOURCE).convert("RGB"))
    cibles = [
        ("icon-192.png", 192, 0.84),
        ("icon-512.png", 512, 0.84),
        # Maskable : le système peut rogner les coins ; le logo reste dans
        # le cercle de sécurité central (80 % du côté), d'où 0,64 en largeur.
        ("icon-maskable-512.png", 512, 0.64),
        ("apple-touch-icon.png", 180, 0.84),
    ]
    for nom, taille, part in cibles:
        fabriquer(logo, taille, part).save(SORTIE / nom, optimize=True)
        print(f"{nom} {taille}x{taille}")


if __name__ == "__main__":
    main()
