# Composants — portail « Activités de M. Rey », version sombre

Système relevé sur netflix.com (structure, rythme, comportements). Rien n'est repris de
ses images, logos, police ou textes. Accent = rouge (#e50914), choisi par REY.
Le site est en HTML/JS sans framework : pas de Tailwind, les composants lisent `tokens.css`.

```
Choix de classe (écran d'accueil type « profils »)
  contenu   une tuile carrée par classe de PORTAIL.classes + « Toutes les classes »
  states    default, hover/focus (bordure blanche 3px, libellé blanc), choisi
  tokens    tuile 128px radius md, couleur dérivée de la classe, libellé text-muted → text
  a11y      vrais <button>, focus visible, titre h1 ; le choix est gardé (localStorage
            « portail-classe », même clé qu'aujourd'hui) et un lien #1MSPC3 le saute
  used on   S01

En-tête
  contenu   logo du lycée + nom, liens Accueil / catégories / Nouveautés,
            recherche dépliable, bouton « Déposer un travail », pastille de classe
  states    transparent avec dégradé en haut de page, fond bg plein après 40px de défilement
  tokens    hauteur 68px, marges gutter, liens text-muted → text, lien actif text 700
  a11y      <header>/<nav>, la recherche garde son <label>, Échap la referme
  used on   S02, S03

Bandeau « À la une » (billboard)
  contenu   la plus récente activité « nouveau » de la classe : catégorie, titre, description,
            boutons « Commencer » (primaire) et « Plus d'infos » (secondaire)
  states    chargé, aucune activité (masqué)
  tokens    hauteur 56vw max 80vh, titre display, ombre de texte, dégradé vers bg en bas
  a11y      titre h1, illustration décorative aria-hidden
  used on   S02

Bouton
  variants  primary (blanc / texte noir), secondary (gris translucide / texte blanc),
            icon (rond 36px bordure border-input), accent (ambre, « Déposer un travail »)
  sizes     sm 32px, md 42px, lg 48px
  states    default, hover (primary 75% opacité, secondary plus clair), active,
            focus-visible (anneau 2px accent + 2px bg), disabled 40%
  tokens    radius sm, font base/700, icône 20px
  a11y      <button> ou <a> selon l'action, libellé toujours visible ou aria-label
  used on   S02, S03, S04

Rangée (row)
  contenu   titre de rangée + piste horizontale de cartes + flèches
  rangées   Reprendre (dernières ouvertes), Nouveautés, une par catégorie
  states    défilement, début (flèche gauche cachée), fin (flèche droite cachée), vide (rangée masquée)
  tokens    titre row-title, écart cartes 8px, flèches pleine hauteur sur fond rgba(20,20,20,.5)
  a11y      <section aria-labelledby>, flèches <button aria-label>, la piste défile aussi au clavier (Tab)
  used on   S02

Carte d'activité
  contenu   vignette 16:9 générée (dégradé de la catégorie + pictogramme + titre),
            pastille « Nouveau » ambre en haut à droite
  states    default, hover (agrandie ×1.3 après 350ms, panneau infos : boutons, classes,
            catégorie, description courte), focus-visible (même agrandissement), déjà ouverte
            (barre de progression ambre en bas)
  tokens    radius sm, ombre pop au survol, panneau surface
  a11y      un <button> ouvre la fiche ; l'agrandissement n'est jamais le seul accès à l'info
  used on   S02, S03, S04

Fiche (modale)
  contenu   grande vignette, titre, boutons Commencer / Déposer, description, classes,
            catégorie, « Dans la même catégorie »
  states    ouverte, fermeture (Échap, clic hors fiche, bouton ×)
  tokens    largeur 850px max, surface, radius lg, ombre pop
  a11y      <dialog> natif, focus piégé, retour du focus sur la carte d'origine
  used on   S04

Résultats de recherche
  contenu   grille de cartes qui remplace les rangées
  states    résultats, aucun résultat (message + suggestion), champ vide (retour aux rangées)
  a11y      nombre de résultats annoncé (aria-live polite)
  used on   S03

Pied de page
  contenu   nom du portail, date de mise à jour, lien de dépôt
  tokens    text-subtle, fs-sm
```

Écrans : S01 choix de classe, S02 accueil, S03 recherche, S04 fiche activité, S05 Mon espace (connexion par code, statuts et notes sur les cartes, rangées À faire et Mes travaux rendus), S06 espace professeur (tableau de suivi).

## Mise à jour de l'habillage quand le portail change

La logique (Mon espace, statuts, compétences, page professeur, Pronote) n'est pas réécrite :
elle est recopiée de `index.html` entre les repères `// <<< PORTAIL` et `// >>> PORTAIL`
de `apercu-netflix.html`. Après une modification de `index.html` :

    python3 replica/skin_sync.py

L'habillage ne garde que sa présentation (en-tête, bandeau, rangées, vignettes animées, fiche)
et les styles sombres des classes produites par ce code (.espace, .comp-*, .niv, table.suivi, .pn-barre…).
Nouvelle activité : elle prend l'illustration de sa catégorie ; une illustration sur mesure
s'ajoute dans SCENES et sceneDe().
