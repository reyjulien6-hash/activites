// =====================================================================
//  PORTAIL DES ACTIVITÉS — C'EST LE SEUL FICHIER À MODIFIER
// =====================================================================
//  Règles à respecter (sinon la page affiche un message d'erreur) :
//   - chaque texte est entre guillemets "..."
//   - chaque activité est entre accolades { ... } et suivie d'une virgule
//   - pas d'accents ni d'espaces dans les noms de fichiers et de dossiers
// =====================================================================

const PORTAIL = {
  titre: "Activités de M. Rey",
  sousTitre: "Bac Pro MSPC — Maintenance des systèmes de production connectés",

  // Adresse de la page de dépôt des travaux. Laisser "" pour masquer le bouton.
  lienDepot: "https://script.google.com/macros/s/AKfycbxNTMneV0GWSVsynyYkbIWXW1ljpRL7v_kAsZ7vLkn0_KUz867m5ZRIn3HVRC7DGca4/exec",

  // Classes proposées dans le filtre en haut de la page.
  classes: ["1MSPC1", "1MSPC3", "2MSPC3", "2MSPCAP"],

  // Date affichée en bas de la page.
  miseAJour: "03/12/2026",
};

// Catégories (l'ordre ici = l'ordre d'affichage).
// icone possible : "automate", "verin", "eclair", "engrenage"
const CATEGORIES = [
  { id: "automatismes",     nom: "Automatismes",     icone: "automate"  },
  { id: "pneumatique",      nom: "Pneumatique",      icone: "verin"     },
  { id: "electrotechnique", nom: "Électrotechnique", icone: "eclair"    },
  { id: "mecanique",        nom: "Mécanique",        icone: "engrenage" },
];

// ---------------------------------------------------------------------
//  LISTE DES ACTIVITÉS
// ---------------------------------------------------------------------
//  Modèle à copier-coller (enlever les // au début des lignes) :
//
//  {
//    titre: "Nom de l'activité",
//    categorie: "pneumatique",                      // un id de la liste CATEGORIES
//    fichier: "pneumatique/mon-activite.html",      // chemin du fichier
//    description: "Une phrase pour dire ce qu'on y fait.",
//    classes: ["1MSPC1", "1MSPC3"],                 // [] = toutes les classes
//    nouveau: true,                                 // facultatif : badge « Nouveau »
//  },
//
//  Activité avec des images ou d'autres fichiers à côté : mettre tout son
//  dossier dans la catégorie, et indiquer la page principale, par exemple
//    fichier: "pneumatique/verins/index.html",
// ---------------------------------------------------------------------

const ACTIVITES = [

  {
    titre: "Exercices de câblage — Simulateur Langlois",
    categorie: "electrotechnique",
    fichier: "electrotechnique/simulateur-2nde-exercices.html",
    description: "7 niveaux progressifs sur simulateur des modules Langlois : symboles, câblage, multimètre, chronogrammes, sécurité et consignation, démarrage moteur, dépannage. Auto-corrigé, compétences PMIA, fiche rendue dans le Drive.",
    classes: ["2MSPC3", "2MSPCAP"],
    nouveau: true,
  },

  {
    titre: "Atelier pneumatique — TP101",
    categorie: "pneumatique",
    fichier: "pneumatique/Atelier_pneumatique_TP101_V2_avec_schema.html",
    description: "Atelier pneumatique interactif, avec le schéma.",
    classes: [],
    nouveau: true,
  },

  {
    titre: "Platine 100 × 100 — Séance 2 : taraudage, lamage, sciage, limage",
    categorie: "mecanique",
    fichier: "mecanique/Fab_Platine_S2.html",
    description: "Contrôle de sa pièce sur photo, mesures au pied à coulisse, préparation avec fiches ressources, puis taraudage M8, lamage et chanfreins guidés par animations. 4 h, évaluation formative.",
    classes: ["2MSPC3", "2MSPCAP"],
    nouveau: true,
  },

  {
    titre: "Perçage à colonne — Fréquence de rotation",
    categorie: "mecanique",
    fichier: "mecanique/Percage_Frequence_Rotation.html",
    description: "Vitesse de coupe, calcul de N, choix de la vitesse machine et réglage de la courroie. 2 h, notée sur 20, fiche rendue dans le Drive.",
    classes: ["2MSPC3", "2MSPCAP"],
    nouveau: true,
  },

  {
    titre: "Démontage / remontage du moteur asynchrone",
    categorie: "mecanique",
    fichier: "mecanique/Dem_Rem_Moteur.html",
    description: "Simulateur 3D du moteur ABB, puis fiche de démontage-remontage en binôme ou trinôme, avec photos, rendue dans le Drive.",
    classes: [],
    nouveau: true,
  },

  {
    titre: "Démontage / remontage d’un vérin pneumatique",
    categorie: "mecanique",
    fichier: "mecanique/Dem_Rem_Verin.html",
    description: "Simulateur 3D d’un vérin ISO 15552, puis fiche de démontage-remontage en binôme ou trinôme, avec photos, rendue dans le Drive.",
    classes: [],
    nouveau: true,
  },

  {
    titre: "Gammes et filogrammes de démontage / remontage",
    categorie: "mecanique",
    fichier: "mecanique/Gammes_Filogrammes.html",
    description: "Cours en 6 chapitres et évaluation sur 20 : lire une vue éclatée, un plan et une nomenclature pour organiser gammes et filogrammes. Fiche rendue dans le Drive ; exercices par niveaux à venir.",
    classes: [],
    nouveau: true,
  },

  {
    titre: "TP Logique combinatoire — Niveau 0",
    categorie: "automatismes",
    fichier: "automatismes/TP_Logique_Combinatoire_Niveau0.html",
    description: "Contacts NO / NF, ET, OU, NON : tables de vérité, équations, schémas ladder, câblage simulé puis sur le banc, diagnostic.",
    classes: ["1MSPC1", "1MSPC3"],
    nouveau: true,
  },
  
];
