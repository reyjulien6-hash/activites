#!/usr/bin/env python3
"""Recopie dans apercu-netflix.html le code « Mon espace » et « Espace professeur » de index.html.

L'habillage sombre (apercu-netflix.html) n'a que sa propre présentation : en-tête, bandeau,
rangées, vignettes, fiche. Toute la logique du portail (connexion par code, statuts, notes,
compétences, page professeur, Pronote…) vient de index.html, recopiée telle quelle entre les
lignes « // <<< PORTAIL » et « // >>> PORTAIL ».

Après chaque modification de index.html :

    python3 replica/skin_sync.py

Le script s'arrête avec un message si index.html a changé de structure (repères introuvables).
"""
import os
import re
import sys

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(RACINE, "index.html")
SKIN = os.path.join(RACINE, "apercu-netflix.html")

# Repères dans index.html : début et fin de chaque morceau recopié
MORCEAUX = [
    ("Espace élève : connexion par le code de dépôt", "  // ---------- Cartes ----------"),
    ("Espace professeur : tableau de suivi", "\n  afficher();\n  if (sessionLue())"),
]
# Éléments de la page que ce code utilise : ils doivent exister dans l'habillage
IDS = ["qui", "btn-espace", "btn-sortir", "espace", "prof", "btn-prof"]


def stop(msg):
    sys.exit("skin_sync : " + msg)


def morceau(src, debut, fin):
    i = src.find(debut)
    if i < 0:
        stop("repère introuvable dans index.html : %r" % debut)
    i = src.rfind("  /* ====", 0, i)  # le bloc commence au cadre de commentaire juste au-dessus
    j = src.find(fin, i)
    if i < 0 or j < 0:
        stop("fin de morceau introuvable dans index.html : %r" % fin)
    return src[i:j].rstrip() + "\n"


def main():
    src = open(INDEX, encoding="utf-8").read()
    skin = open(SKIN, encoding="utf-8").read()
    code = "\n".join(morceau(src, d, f) for d, f in MORCEAUX)
    # Maquette publiée : pas d'accès au Drive, réponses simulées (simuler() dans l'habillage)
    code, n = re.subn(r"(  async function appel\(corps\)\{\n)", r"\1    if (APERCU) return simuler(corps);\n", code, count=1)
    if n != 1:
        stop("fonction appel(corps) introuvable dans index.html")
    m = re.search(r"(  // <<< PORTAIL[^\n]*\n)(.*?)(  // >>> PORTAIL\n)", skin, re.S)
    if not m:
        stop("repères // <<< PORTAIL et // >>> PORTAIL introuvables dans apercu-netflix.html")
    skin = skin[:m.start(2)] + code + skin[m.end(2):]
    manquants = [i for i in IDS if 'id="%s"' % i not in skin]
    if manquants:
        stop("éléments absents de apercu-netflix.html : " + ", ".join(manquants))
    open(SKIN, "w", encoding="utf-8").write(skin)
    print("apercu-netflix.html : %d lignes du portail recopiées depuis index.html" % code.count("\n"))


if __name__ == "__main__":
    main()
