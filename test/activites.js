// =====================================================================
//  PORTAIL DES ACTIVITÉS — C'EST LE SEUL FICHIER À MODIFIER
// =====================================================================
//  Règles à respecter (sinon la page affiche un message d'erreur) :
//   - chaque texte est entre guillemets "..."
//   - chaque activité est entre accolades { ... } et suivie d'une virgule
//   - pas d'accents ni d'espaces dans les noms de fichiers et de dossiers
// =====================================================================

const PORTAIL = {
  titre: "TEST — Activités de M. Rey",
  cleSession: "eleve-sess-test",
  sousTitre: "Bac Pro MSPC — Maintenance des systèmes de production connectés",

  // Adresse de la page de dépôt des travaux. Laisser "" pour masquer le bouton.
  lienDepot: "https://script.google.com/macros/s/AKfycbxNTMneV0GWSVsynyYkbIWXW1ljpRL7v_kAsZ7vLkn0_KUz867m5ZRIn3HVRC7DGca4/exec",

  // Classes proposées dans le filtre en haut de la page.
  classes: ["1MSPC1", "1MSPC3", "2MSPC3", "2MSPCAP", "TMI"],

  // Trimestres (dernier jour de chacun) : servent aux activités ET aux compétences.
  // T1 jusqu'au 27/11 ; T2 du 28/11 au 05/03 ; T3 du 06/03 au 03/07.
  trimestres: [
    { nom: "T1", fin: "2026-11-27" },
    { nom: "T2", fin: "2027-03-05" },
    { nom: "T3", fin: "2027-07-03" },
  ],

  // Bascule vers Pronote (page professeur, onglet « Pronote ») :
  //   classes : classes présentes dans Pronote ; sauf : parties à ne jamais basculer.
  pronote: {
    classes: ["1MSPC1", "1MSPC3", "2MSPC3"],
    sauf: ["TP101-TP1", "TP101-TP2", "TP101-TP3"],
  },

  // Date affichée en bas de la page.
  miseAJour: "14/12/2026",
};

// Catégories (l'ordre ici = l'ordre d'affichage).
// icone possible : "automate", "verin", "eclair", "engrenage"
const CATEGORIES = [
  { id: "automatismes",     nom: "Automatismes",     icone: "automate"  },
  { id: "pneumatique",      nom: "Pneumatique",      icone: "verin"     },
  { id: "electrotechnique", nom: "Électrotechnique", icone: "eclair"    },
  { id: "mecanique",        nom: "Mécanique",        icone: "engrenage" },
  { id: "methodes",         nom: "Méthodes de maintenance", icone: "engrenage" },
  { id: "ressources",       nom: "Ressources",       icone: "document"  },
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
//    id: "Mon-Activite",                            // facultatif : identifiant interne de l'activité (activite: dans Eleve.init)
//                                                   //   → statut et note de l'élève dans « Mon espace »
//    parties: 18,                                   // facultatif : activité rendue en plusieurs fiches (ex. 18 TP)
//    (le badge « Nouveau » s'affiche seul : élève connecté, activité suivie pas encore commencée)
//  },
//
//  Activité avec des images ou d'autres fichiers à côté : mettre tout son
//  dossier dans la catégorie, et indiquer la page principale, par exemple
//    fichier: "pneumatique/verins/index.html",
// ---------------------------------------------------------------------

const ACTIVITES = [

  {
    titre: "Feuille petits carreaux — lycée / MSPC",
    categorie: "ressources",
    fichier: "ressources/Feuille_petits_carreaux_MSPC.pdf",
    description: "Feuille A4 recto verso à imprimer : en-tête du lycée, cadre Nom / Prénom / Classe / Date et titre, carreaux 5 mm avec marge. Imprimer en taille réelle (100 %).",
    classes: [],
    nouveau: true,
  },

  {
    titre: "Documents des projets d'amélioration — Titre pro TMI",
    categorie: "methodes",
    fichier: "methodes/documents_projets_TMI/index.html",
    description: "Les 9 sujets Ravoux, Ecolpap et Meca System : dossier élève, corrigé, dossier enseignant et technique à lire en ligne ou en PDF, schémas modifiés, platines déportées et documents d'origine des machines.",
    classes: ["TMI"],
    nouveau: true,
  },

  {
    titre: "Carnet de projet d'amélioration — Titre pro TMI",
    categorie: "methodes",
    fichier: "methodes/Carnet_Projet_TMI.html",
    id: "Carnet-Projet-TMI",                          // identifiant interne (suivi dans « Mon espace »)
    description: "En binôme : analyse de Pareto sur l'historique du sujet, étude de l'existant, solution et schémas modifiés, bon de commande, étude financière. Données propres à chaque binôme, fiche rendue dans le Drive (CP 9 et CP 10).",
    classes: ["TMI"],
    nouveau: true,
  },

  {
    titre: "Atelier Pareto — Titre pro TMI",
    categorie: "methodes",
    fichier: "methodes/Atelier_Pareto_TMI.html",
    id: "Pareto-TMI",                          // identifiant interne (suivi dans « Mon espace »)
    description: "Deux séances pour apprendre l'analyse de Pareto avant le projet d'amélioration : regrouper un historique GMAO, tableau et diagramme, classes A B C, second niveau, coût des arrêts. Évaluation finale sur 20 (CP 9), fiche rendue dans le Drive.",
    classes: ["TMI"],
    nouveau: true,
  },

  {
    titre: "Recâblage des platines — liaisons à cocher",
    categorie: "electrotechnique",
    fichier: "electrotechnique/Recablage_Platines.html",
    id: "Recablage-Platines",                          // identifiant interne (suivi dans « Mon espace »)
    description: "Recâbler les armoires (barrière, portail, carrière, perceuse) liaison par liaison sur le schéma, en binôme. Avancement partagé par armoire avec son code, fiche rendue dans le Drive.",
    classes: ["1MSPC1", "1MSPC3", "2MSPC3", "2MSPCAP"],
    nouveau: true,
  },

  {
    titre: "Simulateur Langlois — Câblage 2nde",
    categorie: "electrotechnique",
    fichier: "electrotechnique/simulateur-2nde-exercices.html",
    id: "SIMU-2NDE",                          // identifiant interne (suivi dans « Mon espace »)
    description: "Trois modes : parcours guidé (fiches ressources, indices, câblage à partir du schéma, mesures guidées), banque de 15 câblages notés du voyant au moteur, simulateur libre avec montages enregistrés. Fiches rendues dans le Drive.",
    classes: ["2MSPC3", "2MSPCAP"],
    nouveau: true,
  },

  {
    titre: "Atelier pneumatique — TP101",
    categorie: "pneumatique",
    fichier: "pneumatique/Atelier_pneumatique_TP101_V2_avec_schema.html",
    id: "TP101",                          // identifiant interne (suivi dans « Mon espace »)
    parties: 15,                       // TP4 à TP18 rendus séparément (TP1 à TP3 non comptés) : « Rendue » quand les 15 sont rendus
    description: "Atelier pneumatique interactif, avec le schéma.",
    classes: ["2MSPC3", "2MSPCAP"],
    nouveau: true,
  },

  {
    titre: "Platine 100 × 100 — Séance 2 : taraudage, lamage, sciage, limage",
    categorie: "mecanique",
    fichier: "mecanique/Fab_Platine_S2.html",
    id: "Fab-Platine-S2",                          // identifiant interne (suivi dans « Mon espace »)
    description: "Contrôle de sa pièce sur photo, mesures au pied à coulisse, préparation avec fiches ressources, puis taraudage M8, lamage et chanfreins guidés par animations. 4 h, évaluation formative.",
    classes: ["2MSPC3", "2MSPCAP"],
    nouveau: true,
  },

  {
    titre: "Perçage à colonne — Fréquence de rotation",
    categorie: "mecanique",
    fichier: "mecanique/Percage_Frequence_Rotation.html",
    id: "Percage-Frequence-Rotation",                          // identifiant interne (suivi dans « Mon espace »)
    description: "Vitesse de coupe, calcul de N, choix de la vitesse machine et réglage de la courroie. 2 h, notée sur 20, fiche rendue dans le Drive.",
    classes: ["2MSPC3", "2MSPCAP"],
    nouveau: true,
  },

  {
    titre: "Démontage / remontage du moteur asynchrone",
    categorie: "mecanique",
    fichier: "mecanique/Dem_Rem_Moteur.html",
    id: "Dem_Rem_Moteur",                          // identifiant interne (suivi dans « Mon espace »)
    description: "Simulateur 3D du moteur ABB, puis fiche de démontage-remontage en binôme ou trinôme, avec photos, rendue dans le Drive.",
    classes: ["1MSPC1", "1MSPC3", "2MSPC3", "2MSPCAP"],
    nouveau: true,
  },

  {
    titre: "Démontage / remontage d’un vérin pneumatique",
    categorie: "mecanique",
    fichier: "mecanique/Dem_Rem_Verin.html",
    id: "Dem_Rem_Verin",                          // identifiant interne (suivi dans « Mon espace »)
    description: "Simulateur 3D d’un vérin ISO 15552, puis fiche de démontage-remontage en binôme ou trinôme, avec photos, rendue dans le Drive.",
    classes: ["1MSPC1", "1MSPC3", "2MSPC3", "2MSPCAP"],
    nouveau: true,
  },

  {
    titre: "Gammes et filogrammes de démontage / remontage",
    categorie: "mecanique",
    fichier: "mecanique/Gammes_Filogrammes.html",
    id: "Gammes",                          // identifiant interne (suivi dans « Mon espace »)
    description: "Cours en 6 chapitres, évaluation sur 20 et exercices de niveau 1 (palier UCP, accouplement, courroie) et de niveau 2 (pompe, vanne, vérin) avec démontage en 3D interactive. Fiche rendue dans le Drive.",
    classes: ["1MSPC1", "1MSPC3", "2MSPC3", "2MSPCAP"],
    nouveau: true,
  },

  {
    titre: "TP Logique combinatoire — Niveau 0",
    categorie: "automatismes",
    fichier: "automatismes/TP_Logique_Combinatoire_Niveau0.html",
    id: "TP-Logique-Combinatoire-N0",                          // identifiant interne (suivi dans « Mon espace »)
    description: "Contacts NO / NF, ET, OU, NON : tables de vérité, équations, schémas ladder, câblage simulé puis sur le banc, diagnostic.",
    classes: ["2MSPC3", "2MSPCAP"],
    nouveau: true,
  },
  
];
