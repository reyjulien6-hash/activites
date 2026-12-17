/* =====================================================================
 *  eleve.js — module commun des activités élèves (M. Rey, Bac Pro MSPC)
 *  Version 1.1 (option entete : en-tête de la fiche, par défaut « Bac Pro MSPC · Fiche d'évaluation »)
 *  Version 1.4 (Eleve.deposer : déposer une fiche en plus du bilan, avec la connexion du module)
 *  Version 1.2 (bloc « fiche-pronote » ajouté à chaque fiche : note + niveau par compétence, pour la saisie dans Pronote ;
 *               options titreCourt et referentielPronote)
 *  Version 1.3 (connexion partagée avec le portail : une seule saisie du code pour le portail et toutes les activités,
 *               déconnexion automatique après 30 min sans activité, « Changer d'élève » déconnecte partout)
 *  - connexion par code de dépôt (onglet « Élèves » de la feuille de dépôt)
 *  - sauvegarde automatique dans le Drive du professeur + reprise sur tout poste
 *  - « Rendre mon travail » : fiche HTML A4 déposée dans Devoirs_Eleves / classe / NOM Prénom
 *  - travail en binôme / trinôme (option groupe)
 *  - code professeur (MSMA) vérifié dans la page, jamais écrit en clair
 *  - mode hors connexion : nom saisi à la main, sauvegarde et rendu par fichier
 *  Utilisation : voir la compétence « activite-eleve-individuelle » ou « activite-eleve-groupe ».
 * ===================================================================== */
(function () {
  "use strict";
  if (window.Eleve) return;

  /* ---------- Réglages communs à toutes les activités ---------- */
  var DEPOT_URL = "https://script.google.com/macros/s/AKfycbxNTMneV0GWSVsynyYkbIWXW1ljpRL7v_kAsZ7vLkn0_KUz867m5ZRIn3HVRC7DGca4/exec";
  var PROF = { salt: "3a293ecd13044548eec5e6ec059e148b", iter: 150000, hash: "fdf9dc3a2f7906cd8eca236796e3e128e5f9cf93589dcb8774862185195799b4" }; // MSMA
  var PROF_MIN = 15; // minutes de déverrouillage
  var SESSION_MIN = 30; // minutes sans activité avant déconnexion automatique (portail + activités)
  var REFERENTIEL = {
    "C1.1": "Analyser l'organisation fonctionnelle, structurelle et temporelle d'un système",
    "C1.2": "Identifier et caractériser la chaîne d'énergie",
    "C1.3": "Identifier et caractériser la chaîne d'information",
    "C1.4": "Préparer son intervention de maintenance",
    "C1.5": "Participer à l'arrêt, à la remise en service d'un système dans le respect des procédures",
    "C1.6": "Respecter les règles environnementales",
    "C1.7": "Identifier et maîtriser les risques pour les biens et les personnes",
    "C2.1": "Exécuter des opérations de surveillance et d'inspection",
    "C2.2": "Réaliser des opérations de maintenance préventive systématique",
    "C2.3": "Réaliser des opérations de maintenance préventive conditionnelle",
    "C3.1": "Diagnostiquer les pannes",
    "C3.2": "Dépanner, réparer un composant",
    "C3.3": "Communiquer, rendre compte de son intervention à l'écrit et/ou à l'oral",
    "C3.4": "Conseiller l'exploitant du système",
    "C4.1": "Participer à des travaux de maintenance améliorative sur un système et son environnement",
    "C4.2": "Participer à des modifications sur un système et son environnement",
    "C4.3": "Participer à des travaux de modernisation sur un système et son environnement"
  };   // intitulés identiques au référentiel MSPC de Pronote (vérifié le 08/12/2026)
  var NIVEAUX = [
    { min: 0.8, code: "4", lab: "Très bonne maîtrise", col: "#0a7a2f" },
    { min: 0.6, code: "3", lab: "Maîtrise satisfaisante", col: "#4cbb5a" },
    { min: 0.4, code: "2", lab: "Maîtrise fragile", col: "#f5d000" },
    { min: 0, code: "1", lab: "Maîtrise insuffisante", col: "#e53225" }
  ];
  var STATUTS = { A: { code: "A", lab: "Absent", col: "#1aa3e8" }, D: { code: "D", lab: "Dispensé", col: "#1aa3e8" } };
  var AUCUNE = { code: "0", lab: "Aucune évaluation", col: "#cdd6de" };

  /* ---------- Petits outils ---------- */
  var SESS = "eleve-sess", PROFK = "eleve-prof";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function jget(st, k) { try { return JSON.parse(st.getItem(k)); } catch (e) { return null; } }
  function jset(st, k, v) { try { v == null ? st.removeItem(k) : st.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function fmt(x) { return (Math.round(x * 100) / 100).toString().replace(".", ","); }
  function r2(x) { return Math.round(x * 100) / 100; }
  function propre(s) { return String(s || "").trim().replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, "-"); }
  function nomFichier(e, act) { return [propre(String(e.nom).toUpperCase()), propre(e.prenom), propre(e.classe), propre(act)].join("_") + ".html"; }
  /* « MBAPTE KOUAKOU Julien » → nom « MBAPTE KOUAKOU », prénom « Julien » */
  function decoupe(full) {
    var t = String(full || "").trim().split(/\s+/).filter(Boolean), i = 0;
    while (i < t.length && t[i] === t[i].toUpperCase() && /\p{L}/u.test(t[i])) i++;
    if (i === 0) i = 1; if (i >= t.length && t.length > 1) i = t.length - 1;
    return { nom: t.slice(0, i).join(" "), prenom: t.slice(i).join(" ") };
  }
  function b64(str) { var u = new TextEncoder().encode(str), s = ""; for (var i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
  function telecharger(nom, texte, type) {
    try { var u = URL.createObjectURL(new Blob([texte], { type: type || "text/html" })), a = document.createElement("a");
      a.href = u; a.download = nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); return true; }
    catch (e) { return false; }
  }
  async function appel(corps) {
    var r;
    try { r = await fetch(DEPOT_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(corps), redirect: "follow" }); }
    catch (e) { throw new Error("Pas de connexion avec le Drive du professeur : vérifiez l'accès à Internet."); }
    var j = null; try { j = await r.json(); } catch (e) { }
    if (!j) throw new Error("Réponse illisible du dépôt : réessayez dans un instant.");
    if (!j.ok) throw new Error(String(j.erreur || "Demande refusée."));
    return j;
  }
  /* ---------- Session partagée (portail + activités, même site) ----------
     Rangée dans localStorage sous SESS : {code, nomComplet, classe, sousDossiers, t} — t = dernière activité.
     Elle expire après SESSION_MIN minutes sans activité, sur le portail comme dans les activités. */
  function sessionLue() {
    var s = jget(localStorage, SESS);
    if (!s || !s.code) return null;
    if (!s.t || Date.now() - s.t > SESSION_MIN * 60000) { jset(localStorage, SESS, null); return null; }
    return s;
  }
  function sessionEcrire(o) { o.t = Date.now(); jset(localStorage, SESS, o); }
  var dernierTouche = 0;
  function touche() {
    if (!S || S.horsLigne) return;
    var n = Date.now(); if (n - dernierTouche < 15000) return; dernierTouche = n;
    var s = jget(localStorage, SESS);
    if (s && s.code === S.code) { s.t = n; jset(localStorage, SESS, s); }
  }
  function niveauDe(taux) { if (taux == null) return AUCUNE; var p = Math.round(taux * 100); for (var i = 0; i < NIVEAUX.length; i++) if (p >= Math.round(NIVEAUX[i].min * 100)) return NIVEAUX[i]; return AUCUNE; }

  /* ---------- Code professeur ---------- */
  async function hashPw(pw) {
    var k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
    var b = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: new TextEncoder().encode(PROF.salt), iterations: PROF.iter, hash: "SHA-256" }, k, 256);
    return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, "0"); }).join("");
  }
  function profActif() { var t = jget(sessionStorage, PROFK); return !!t && Date.now() - t < PROF_MIN * 60000; }

  /* ---------- État du module ---------- */
  var C = null;            // configuration de l'activité
  var S = null;            // session : {code, nomComplet, classe, sousDossiers} | {horsLigne:true, ...}
  var membres = [];        // groupe : [{nom, prenom, classe, nomComplet}] (élève connecté inclus, en premier)
  var codes = {};          // nomComplet → code, en mémoire seulement (jamais enregistrés)
  var sale = false, enCours = false, dernier = null, erreur = "", timer = null;

  function cleLocale() { return "eleve:" + C.activite; }
  function proprietaire() { return S ? (S.classe + "|" + S.nomComplet) : ""; }
  function moi() { if (!S) return null; var d = decoupe(S.nomComplet); return { nom: d.nom, prenom: d.prenom, classe: S.classe, nomComplet: S.nomComplet }; }
  function paquet() { return { app: "eleve", v: 1, activite: C.activite, date: new Date().toISOString(), membres: membres.map(function (m) { return m.nomComplet; }), etat: C.etat() }; }
  function ecrireLocal() { jset(localStorage, cleLocale(), { owner: proprietaire(), mtime: Date.now(), paquet: paquet() }); }
  function appliquer(p) {
    if (!p || !p.etat) return;
    if (C.groupe && Array.isArray(p.membres) && S) {
      membres = [moi()];
      p.membres.forEach(function (n) { if (n !== S.nomComplet) { var d = decoupe(n); membres.push({ nom: d.nom, prenom: d.prenom, classe: S.classe, nomComplet: n }); } });
    }
    try { C.restaurer(p.etat); } catch (e) { console.error(e); }
  }
  async function sauver(force) {
    if (!S || S.horsLigne || enCours) return false;
    if (!sale && !force) return true;
    enCours = true; var avant = sale; sale = false; barre();
    var contenu = JSON.stringify(paquet()), cibles = [S.code];
    if (C.groupe) Object.keys(codes).forEach(function (n) { if (codes[n] !== S.code) cibles.push(codes[n]); });
    try {
      for (var i = 0; i < cibles.length; i++) await appel({ action: "sauver", code: cibles[i], fichier: C.activite, contenu: contenu });
      dernier = new Date(); erreur = ""; enCours = false; barre(); return true;
    } catch (e) { sale = sale || avant; erreur = e.message; enCours = false; barre(); return false; }
  }

  async function connexion(code) {
    code = String(code || "").toUpperCase().replace(/\s+/g, "");
    var j = await appel({ action: "connexion", code: code });
    S = { code: code, nomComplet: String(j.nom || ""), classe: String(j.classe || ""), sousDossiers: Array.isArray(j.sousDossiers) ? j.sousDossiers.map(String) : [] };
    codes = {}; codes[S.nomComplet] = code; membres = [moi()];
    var cloud = null;
    try { var r = await appel({ action: "charger", code: code, fichier: C.activite }); if (r.contenu) { var p = JSON.parse(r.contenu); if (p && p.etat) cloud = { p: p, t: Date.parse(p.date || r.date) || 0 }; } } catch (e) { }
    var loc = jget(localStorage, cleLocale());
    var garderLocal = loc && loc.owner === proprietaire() && (!cloud || loc.mtime > cloud.t);
    if (garderLocal) { appliquer(loc.paquet); sale = !cloud || loc.mtime > cloud.t; }
    else { if (loc) jset(localStorage, cleLocale(), null); if (cloud) appliquer(cloud.p); else { try { C.restaurer(null); } catch (e) { } } sale = false; }
    dernier = cloud ? new Date(cloud.t) : null;
    sessionEcrire({ code: code, nomComplet: S.nomComplet, classe: S.classe, sousDossiers: S.sousDossiers }); dernierTouche = Date.now();
    ecrireLocal(); barre(); notifier();
    if (sale) sauver();
    return { repris: !!cloud && !garderLocal };
  }
  async function deconnexion() {
    if (S && !S.horsLigne) {
      var ok = await sauver(true);
      if (!ok && !(await confirmer("Le travail n'a pas pu être enregistré dans le Drive. Quitter quand même ? Il restera seulement sur ce poste."))) return;
      jset(localStorage, cleLocale(), null);
      var s = jget(localStorage, SESS); if (s && s.code === S.code) jset(localStorage, SESS, null); // déconnecte aussi le portail
    }
    jset(sessionStorage, PROFK, null);
    S = null; membres = []; codes = {}; sale = false;
    try { C.restaurer(null); } catch (e) { }
    barre(); notifier(); fenetreConnexion();
  }
  /* Fin de session décidée ailleurs (30 min sans activité, « Me déconnecter » sur le portail, autre élève connecté) */
  var finEnCours = false;
  async function finSession(raison) {
    if (!S || S.horsLigne || finEnCours) return;
    finEnCours = true;
    var ok = await sauver(true);
    if (ok) jset(localStorage, cleLocale(), null);       // travail en sécurité dans le Drive : rien ne reste sur le poste
    jset(sessionStorage, PROFK, null);
    S = null; membres = []; codes = {}; sale = false; erreur = "";
    try { C.restaurer(null); } catch (e) { }
    finEnCours = false;
    barre(); notifier();
    fenetreConnexion(false, raison + (ok ? "" : " Le travail non enregistré reste sur ce poste : reconnectez-vous pour le reprendre."));
  }
  function verifierSession() {
    if (!S || S.horsLigne || finEnCours) return;
    var s = jget(localStorage, SESS);
    if (!s || !s.code) return finSession("Vous avez été déconnecté.");
    if (s.code !== S.code) return finSession("Un autre élève s'est connecté sur ce poste.");
    if (!s.t || Date.now() - s.t > SESSION_MIN * 60000) { jset(localStorage, SESS, null); return finSession("Déconnexion automatique après " + SESSION_MIN + " minutes sans activité."); }
  }
  function notifier() { try { if (C.identiteChange) C.identiteChange(api.identite()); } catch (e) { console.error(e); } }

  /* ---------- Groupe ---------- */
  async function ajouterMembre(code) {
    code = String(code || "").toUpperCase().replace(/\s+/g, "");
    if (Object.keys(codes).some(function (n) { return codes[n] === code; })) throw new Error("Cet élève fait déjà partie du groupe.");
    var max = (C.groupe && C.groupe.max) || 3;
    if (membres.length >= max) throw new Error("Le groupe est complet (" + max + " élèves au plus).");
    var j = await appel({ action: "connexion", code: code });
    var n = String(j.nom || ""), cl = String(j.classe || "");
    if (cl !== S.classe) throw new Error("Ce coéquipier est en " + cl + " : les groupes se font dans la même classe (" + S.classe + ").");
    codes[n] = code;
    if (membres.some(function (m) { return m.nomComplet === n; })) { barre(); return; }
    var d = decoupe(n); membres.push({ nom: d.nom, prenom: d.prenom, classe: cl, nomComplet: n });
    // la sauvegarde va aussi dans l'espace du coéquipier (uniquement tant que la page est ouverte)
    sale = true; ecrireLocal(); barre(); notifier(); sauver();
  }

  /* ---------- Bloc standard pour la saisie dans Pronote (format « fiche-pronote », v1) ----------
     Ajouté à chaque fiche rendue, à côté du bloc « eleve-fiche » (qui reste inchangé).
     Lu par l'outil de contrôle et le tableau récapitulatif ; ne sert à rien d'autre. */
  function fichePronote(d, e, comp, note, sur, encours) {
    var cl = String(e.classe || ""), aj = !!(d.ajust && d.ajust.note != null && d.ajust.note !== "");
    return {
      format: "fiche-pronote", v: 1, final: !encours || aj,
      connecte: !!(S && !S.horsLigne),
      activite: d.activite || (C && C.activite) || "", titre: d.titre || "",
      titreCourt: (C && C.titreCourt) || d.activite || (C && C.activite) || "",
      referentiel: (C && C.referentielPronote) || (/^2/.test(cl) ? "PMIA" : "MSPC"),
      eleve: { nom: String(e.nom || "").toUpperCase(), prenom: String(e.prenom || ""), classe: cl },
      groupe: (d.groupe || []).filter(function (n) { return n && n !== (e.nomComplet || ""); }),
      date: new Date().toISOString().slice(0, 10),
      note: (encours && !aj) ? null : note, sur: sur, ajustee: aj,
      competences: comp.map(function (r) { return { code: r.c, lab: r.lab, niveau: r.niv.code, taux: r.taux == null ? null : Math.round(r.taux * 100) / 100 }; })
    };
  }

  /* ---------- Fiche A4 ---------- */
  function ficheHTML(d) {
    // d : {activite, titre, eleve:{nom,prenom,classe}, groupe:[noms], parties:[{lab,note,max,detail,C}], sur20, appreciation, ajust:{note,motif}, html, provisoire}
    var parts = d.parties || [], tot = 0, max = 0, encours = false;
    parts.forEach(function (p) { if (p.note == null) encours = true; else tot += +p.note; max += +p.max; });
    var note = d.sur20 && max ? r2(tot * 20 / max) : r2(tot), sur = d.sur20 ? 20 : max;
    if (d.ajust && d.ajust.note != null && d.ajust.note !== "") note = r2(+d.ajust.note);
    var codesC = []; parts.forEach(function (p) { (p.C || []).forEach(function (c) { if (codesC.indexOf(c) < 0) codesC.push(c); }); }); codesC.sort();
    var comp = codesC.map(function (c) {
      var ps = parts.filter(function (p) { return (p.C || []).indexOf(c) >= 0 && p.note != null; }), W = 0, N = 0;
      ps.forEach(function (p) { W += +p.max; N += +p.note; });
      var st = d.statuts && d.statuts[c] && STATUTS[d.statuts[c]], taux = W ? N / W : null;
      return { c: c, lab: (C && C.referentiel && C.referentiel[c]) || REFERENTIEL[c] || "", taux: taux, niv: st || niveauDe(taux), statut: !!st };
    });
    var e = d.eleve || {}, grp = (d.groupe || []).filter(function (n) { return n && n !== (e.nomComplet || ""); });
    return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(nomFichier(e, d.activite).replace(/\.html$/, "")) + '</title><style>' +
      '@page{size:A4 portrait;margin:9mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font:10.5px/1.35 Arial,Helvetica,sans-serif;color:#18222d;margin:0;background:#e9eef2}' +
      '.page{width:210mm;min-height:297mm;margin:12px auto;background:#fff;padding:9mm;box-shadow:0 2px 10px rgba(0,0,0,.12)}.bar{max-width:210mm;margin:12px auto 0;text-align:right}' +
      '.bar button{font:600 14px Arial,sans-serif;padding:8px 16px;border-radius:6px;border:1px solid #0b5cad;background:#0b5cad;color:#fff;cursor:pointer}' +
      'header{display:flex;gap:10px;border-bottom:2px solid #18222d;padding-bottom:6px;margin-bottom:6px}header .id{flex:1}h1{font-size:16px;margin:0 0 2px}.k{font-size:9px;letter-spacing:.12em;text-transform:uppercase;color:#5a6878}' +
      '.idt{display:grid;grid-template-columns:auto 1fr auto 1fr;gap:2px 8px;margin-top:5px;font-size:11px}.idt b{font-weight:400;color:#5a6878}.idt span{font-weight:700;border-bottom:1px dotted #9aa8b5}' +
      '.note{min-width:40mm;border:2.5px solid #0b5cad;border-radius:8px;text-align:center;padding:4px 8px;display:flex;flex-direction:column;justify-content:center;color:#0b5cad}.note .l{font-size:9px;letter-spacing:.14em;text-transform:uppercase;font-weight:700}.note .v{font-size:34px;font-weight:800;line-height:1.05}.note .v small{font-size:15px}.note .s{font-size:8.5px;color:#5a6878}' +
      'h2{font-size:11px;letter-spacing:.08em;text-transform:uppercase;margin:7px 0 3px;color:#0b5cad}table{border-collapse:collapse;width:100%}th,td{border:1px solid #cdd6de;padding:2.5px 5px;text-align:left;vertical-align:top}th{background:#eef2f5;font-size:9.5px}' +
      'td.n{text-align:center;white-space:nowrap;font-weight:700;font-size:12px;width:16mm}td.c{font-size:9px;color:#3c4a57;width:22mm}ul{margin:0;padding-left:12px;font-size:9px;color:#3c4a57}tr.t td{background:#eef4fb;font-weight:800;font-size:12px}' +
      '.dot{display:inline-block;width:9px;height:9px;border-radius:50%;vertical-align:-1px;margin-right:4px}.box{border:1px solid #cdd6de;border-radius:4px;padding:4px 6px;min-height:13mm}.foot{display:grid;grid-template-columns:2fr 1fr;gap:6px;margin-top:6px}' +
      '.leg{font-size:8px;color:#5a6878;margin-top:3px}.grp{background:#f3f0fb;border:1px solid #c9c0ea;padding:3px 8px;border-radius:4px;margin:4px 0;font-size:10px}.adj{background:#fff6d6;border:1px solid #e6c84a;padding:3px 8px;border-radius:4px;margin:4px 0;font-size:10px}img{max-width:100%}' +
      '@media print{body{background:#fff}.bar{display:none}.page{margin:0;width:auto;min-height:0;padding:0;box-shadow:none}}</style></head><body>' +
      '<div class="bar"><button type="button" onclick="window.print()">Imprimer</button></div><div class="page" id="pg">' +
      '<header><div class="id"><div class="k">' + esc((C && C.entete) || "Bac Pro MSPC · Fiche d'évaluation") + '</div><h1>' + esc(d.titre || d.activite) + '</h1><div class="idt"><b>Nom</b><span>' + esc(String(e.nom || "").toUpperCase()) + '</span><b>Prénom</b><span>' + esc(e.prenom) + '</span><b>Classe</b><span>' + esc(e.classe) + '</span><b>Date</b><span>' + new Date().toLocaleDateString("fr-FR") + '</span></div></div>' +
      '<div class="note"><div class="l">Note</div><div class="v">' + (encours && !(d.ajust && d.ajust.note != null && d.ajust.note !== "") ? "…" : fmt(note)) + '<small>/' + sur + '</small></div>' + (encours ? '<div class="s">provisoire</div>' : "") + '</div></header>' +
      (grp.length ? '<div class="grp">Travail réalisé en ' + (grp.length === 1 ? "binôme" : "trinôme") + ' avec ' + esc(grp.join(" et ")) + '.</div>' : "") +
      (d.ajust && (d.ajust.note != null && d.ajust.note !== "" || d.ajust.motif) ? '<div class="adj">Ajustement du professeur' + (d.ajust.note != null && d.ajust.note !== "" ? " : note fixée à " + fmt(+d.ajust.note) + " / " + sur : "") + (d.ajust.motif ? " — " + esc(d.ajust.motif) : "") + '.</div>' : "") +
      '<h2>Notes par partie</h2><table><tr><th>Partie</th><th>Note</th><th>Détail</th><th>Compétences</th></tr>' +
      parts.map(function (p, i) { return '<tr><td><b>' + (i + 1) + ". " + esc(p.lab) + '</b></td><td class="n">' + (p.note == null ? "…" : fmt(+p.note)) + " / " + p.max + '</td><td><ul>' + (p.detail || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ul></td><td class="c">' + esc((p.C || []).join(", ")) + '</td></tr>'; }).join("") +
      '<tr class="t"><td>Total</td><td class="n">' + fmt(r2(tot)) + " / " + max + '</td><td colspan="2">' + (d.sur20 && max !== 20 ? '<span style="font-weight:400;font-size:9.5px">ramené sur 20 : ' + fmt(r2(tot * 20 / (max || 1))) + '</span>' : "") + '</td></tr></table>' +
      (comp.length ? '<h2>Évaluation des compétences</h2><table><tr><th style="width:12mm">Code</th><th>Compétence</th><th style="width:16mm">Réussite</th><th style="width:48mm">Niveau</th></tr>' +
        comp.map(function (r) { return '<tr><td><b>' + r.c + '</b></td><td>' + esc(r.lab) + '</td><td class="n" style="font-size:10.5px">' + (r.taux == null || r.statut ? "—" : Math.round(r.taux * 100) + " %") + '</td><td><i class="dot" style="background:' + r.niv.col + '"></i><b>' + r.niv.code + " – " + r.niv.lab + '</b></td></tr>'; }).join("") +
        '</table><div class="leg">4 Très bonne maîtrise (≥ 80 %) · 3 Maîtrise satisfaisante (60–79 %) · 2 Maîtrise fragile (40–59 %) · 1 Maîtrise insuffisante (&lt; 40 %) · A Absent · D Dispensé · 0 Aucune évaluation</div>' : "") +
      (d.html || "") +
      '<div class="foot"><div><h2>Appréciation</h2><div class="box">' + esc(d.appreciation || "") + '</div></div><div><h2>Visa de l\'enseignant</h2><div class="box"></div></div></div></div>' +
      '<script>(function(){var p=document.getElementById("pg");addEventListener("beforeprint",function(){p.style.zoom="";var h=(297-18)*96/25.4,r=p.scrollHeight/h;if(r>1)p.style.zoom=String(Math.floor(100/r)/100);});addEventListener("afterprint",function(){p.style.zoom="";});})();<\/script>' +
      (d.donnees ? '<script type="application/json" id="eleve-fiche">' + JSON.stringify(d.donnees).replace(/</g, "\\u003c") + '<\/script>' : "") +
      '<script type="application/json" id="fiche-pronote">' + JSON.stringify(fichePronote(d, e, comp, note, sur, encours)).replace(/</g, "\\u003c") + '<\/script>' +
      '</body></html>';
  }

  /* ---------- Interface : styles ---------- */
  function styles() {
    if (document.getElementById("eleve-css")) return;
    var s = document.createElement("style"); s.id = "eleve-css";
    s.textContent = '.ev-bar{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:8px max(2vw,12px);background:#f3f0fb;border-bottom:1px solid #c9c0ea;font:15px/1.4 system-ui,"Segoe UI",Arial,sans-serif;color:#18222d}' +
      '.ev-bar .ev-who{margin-right:auto}.ev-bar .ev-st{font-size:13px;color:#5a6878}.ev-bar .ev-st.ko{color:#c3352d;font-weight:600}' +
      '.ev-b{font:600 14px system-ui,"Segoe UI",Arial,sans-serif;min-height:40px;padding:7px 13px;border-radius:7px;border:1px solid #b9b1dc;background:#fff;color:#18222d;cursor:pointer}.ev-b:disabled{opacity:.55;cursor:default}' +
      '.ev-b.p{background:#5b4bb5;border-color:#5b4bb5;color:#fff}.ev-l{background:none;border:0;color:#5b4bb5;text-decoration:underline;cursor:pointer;font:inherit;padding:4px 0}' +
      '.ev-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(10,20,30,.55);display:flex;align-items:center;justify-content:center;padding:16px;font:15px/1.45 system-ui,"Segoe UI",Arial,sans-serif;color:#18222d}' +
      '.ev-card{background:#fff;border-radius:12px;max-width:500px;width:100%;max-height:calc(100vh - 32px);overflow:auto;padding:20px 20px 14px;box-shadow:0 12px 40px rgba(0,0,0,.3)}' +
      '.ev-card h2{margin:0 0 8px;font-size:22px;line-height:1.15}.ev-card p{margin:0 0 10px}.ev-card label{display:block;font-weight:600;font-size:14px;margin-top:6px}' +
      '.ev-row{display:flex;gap:8px;margin-top:4px;flex-wrap:wrap}.ev-in{flex:1;min-width:0;font:18px ui-monospace,Consolas,monospace;letter-spacing:.1em;text-transform:uppercase;padding:8px 10px;border:2px solid #5b4bb5;border-radius:8px;min-height:44px}' +
      '.ev-tx{width:100%;font:16px system-ui,Arial,sans-serif;padding:8px 10px;border:1px solid #b9b1dc;border-radius:8px;min-height:42px}' +
      '.ev-msg{color:#c3352d;font-weight:600;min-height:1.3em;margin:6px 0 0;font-size:14px}.ev-ok{color:#23804f;font-weight:600}.ev-list{margin:6px 0;padding:0;list-style:none}.ev-list li{padding:6px 0;border-bottom:1px solid #eee;display:flex;gap:8px;align-items:center;flex-wrap:wrap}' +
      '.ev-sm{font-size:13px;color:#5a6878}@media(prefers-color-scheme:dark){.ev-bar{background:#221d3a;border-color:#3d3566;color:#e6e2f5}.ev-bar .ev-st{color:#a9a3c4}.ev-b{background:#1a1730;color:#e6e2f5;border-color:#4a4180}.ev-card{background:#1a1d24;color:#e6e8ee}.ev-in,.ev-tx{background:#12141a;color:#e6e8ee}.ev-sm{color:#a0a6b3}}';
    document.head.appendChild(s);
  }
  function fenetre(html) {
    var ov = document.createElement("div"); ov.className = "ev-ov"; ov.innerHTML = '<div class="ev-card" role="dialog" aria-modal="true">' + html + "</div>";
    document.body.appendChild(ov); return ov;
  }
  function confirmer(texte) {
    return new Promise(function (res) {
      var ov = fenetre("<p>" + esc(texte) + '</p><div class="ev-row"><button class="ev-b p" data-r="1">Oui</button><button class="ev-b" data-r="0">Non</button></div>');
      ov.addEventListener("click", function (e) { var b = e.target.closest("[data-r]"); if (b) { ov.remove(); res(b.dataset.r === "1"); } });
    });
  }

  /* ---------- Interface : bandeau ---------- */
  var BAR = null;
  function barre() {
    if (!C) return;
    if (!BAR) { BAR = document.createElement("div"); BAR.className = "ev-bar"; BAR.setAttribute("role", "region"); BAR.setAttribute("aria-label", "Élève");
      var h = C.barre ? (typeof C.barre === "string" ? document.querySelector(C.barre) : C.barre) : null;
      if (h) h.appendChild(BAR); else document.body.insertBefore(BAR, document.body.firstChild); }
    if (!S) { BAR.innerHTML = '<span class="ev-who">' + esc(C.titre || C.activite) + '</span><button class="ev-b p" data-a="login">Se connecter avec mon code</button>'; return; }
    var noms = membres.map(function (m) { return m.prenom + " " + m.nom; });
    var who = S.horsLigne ? "Hors connexion · " + esc(noms.join(", ")) + " · " + esc(S.classe)
      : (C.groupe && membres.length > 1 ? "Groupe : <b>" + esc(noms.join(" · ")) + "</b> · " + esc(S.classe) : "Bonjour <b>" + esc(noms[0]) + "</b> · " + esc(S.classe));
    var st = S.horsLigne ? "Travail gardé sur ce poste" : enCours ? "Enregistrement…" : erreur ? "Non enregistré : " + esc(erreur) : sale ? "Modifications en attente d'enregistrement" : dernier ? "Enregistré dans le Drive à " + dernier.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : "Connecté";
    var max = (C.groupe && C.groupe.max) || 3;
    BAR.innerHTML = '<span class="ev-who">' + who + '</span><span class="ev-st' + (erreur && !S.horsLigne ? " ko" : "") + '" role="status">' + st + "</span>" +
      (C.groupe && !S.horsLigne && membres.length < max ? '<button class="ev-b" data-a="add">Ajouter un coéquipier</button>' : "") +
      (C.groupe && membres.length > 1 ? '<button class="ev-b" data-a="adj">Ajuster (professeur)</button>' : "") +
      (S.horsLigne ? '<button class="ev-b" data-a="file-save">Enregistrer dans un fichier</button><label class="ev-b" style="display:inline-flex;align-items:center">Reprendre un fichier<input type="file" accept=".json" data-a="file-load" hidden></label>'
        : '<button class="ev-b" data-a="save"' + (enCours ? " disabled" : "") + ">Enregistrer maintenant</button>") +
      '<button class="ev-b p" data-a="rendre">Rendre mon travail</button><button class="ev-b" data-a="out">' + (S.horsLigne ? "Quitter" : "Changer d'élève") + "</button>";
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".ev-bar [data-a]"); if (!b || !C) return;
    var a = b.dataset.a;
    if (a === "login") fenetreConnexion(true);
    else if (a === "save") sauver(true);
    else if (a === "out") deconnexion();
    else if (a === "add") fenetreAjout();
    else if (a === "adj") fenetreAjust();
    else if (a === "rendre") fenetreRendre();
    else if (a === "file-save") { var n = membres[0] || {}; telecharger(propre(n.nom) + "_" + propre(n.prenom) + "_" + propre(C.activite) + "_sauvegarde.json", JSON.stringify(paquet()), "application/json"); }
  });
  document.addEventListener("change", function (e) {
    if (!e.target.matches || !e.target.matches('.ev-bar [data-a="file-load"]')) return;
    var f = e.target.files[0]; e.target.value = ""; if (!f) return;
    var fr = new FileReader(); fr.onload = function () { try { var p = JSON.parse(fr.result); if (p.activite !== C.activite) throw 0; appliquer(p); ecrireLocal(); barre(); } catch (x) { fenetre('<p>Ce fichier n\'est pas une sauvegarde de cette activité.</p><button class="ev-b p" onclick="this.closest(\'.ev-ov\').remove()">Fermer</button>'); } };
    fr.readAsText(f);
  });

  /* ---------- Interface : fenêtres ---------- */
  function fenetreConnexion(manuel, info) {
    var ov = fenetre('<h2>' + esc(C.titre || C.activite) + '</h2>' + (info ? '<p class="ev-sm" style="background:#fff6d6;border:1px solid #e6c84a;border-radius:6px;padding:6px 8px;color:#5a4a00">' + esc(info) + '</p>' : '') + '<p>Identifiez-vous avec votre <b>code de dépôt</b> : celui de la page de dépôt des travaux. Votre travail sera enregistré et vous le retrouverez sur n\'importe quel poste.</p>' +
      '<form data-f="1"><label for="ev-code">Code de dépôt</label><div class="ev-row"><input class="ev-in" id="ev-code" type="password" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" placeholder="••••••" required><button class="ev-b p" type="submit">Se connecter</button></div></form>' +
      '<p class="ev-msg" role="status"></p><button class="ev-l" data-x="1">' + (manuel ? "Annuler" : "Travailler sans connexion (nom saisi à la main, travail gardé sur ce poste)") + "</button>");
    var inp = ov.querySelector("#ev-code"), msg = ov.querySelector(".ev-msg"); inp.focus();
    ov.querySelector("[data-x]").onclick = function () { ov.remove(); if (!manuel) fenetreHorsLigne(); };
    ov.querySelector("form").onsubmit = async function (e) {
      e.preventDefault(); var b = ov.querySelector("button[type=submit]"); b.disabled = true; b.textContent = "Connexion…"; msg.textContent = "";
      try { await connexion(inp.value); ov.remove(); }
      catch (err) { msg.textContent = err.message; b.disabled = false; b.textContent = "Se connecter"; inp.select(); }
    };
  }
  function fenetreHorsLigne() {
    var max = C.groupe ? ((C.groupe.max) || 3) : 1, champs = "";
    for (var i = 0; i < max; i++) champs += '<fieldset style="border:1px solid #ddd;border-radius:8px;margin:8px 0;padding:6px 10px"><legend class="ev-sm">' + (i === 0 ? "Élève" : "Coéquipier " + i + " (facultatif)") + '</legend><label>Nom<input class="ev-tx" data-n="' + i + '" data-k="nom"' + (i === 0 ? " required" : "") + '></label><label>Prénom<input class="ev-tx" data-n="' + i + '" data-k="prenom"' + (i === 0 ? " required" : "") + "></label></fieldset>";
    var ov = fenetre('<h2>Travailler sans connexion</h2><p class="ev-sm">Le travail reste sur ce poste. Pour le rendre, téléchargez la fiche et déposez-la ensuite sur la page de dépôt des travaux.</p><form data-f="1">' + champs +
      '<label>Classe<input class="ev-tx" id="ev-cl" required></label><div class="ev-row" style="margin-top:12px"><button class="ev-b p" type="submit">Commencer</button><button class="ev-b" type="button" data-x="1">Revenir à la connexion</button></div></form>');
    ov.querySelector("[data-x]").onclick = function () { ov.remove(); fenetreConnexion(false); };
    ov.querySelector("form").onsubmit = function (e) {
      e.preventDefault(); var cl = ov.querySelector("#ev-cl").value.trim(); membres = [];
      for (var i = 0; i < max; i++) { var n = ov.querySelector('[data-n="' + i + '"][data-k="nom"]').value.trim(), p = ov.querySelector('[data-n="' + i + '"][data-k="prenom"]').value.trim();
        if (n || p) membres.push({ nom: n.toUpperCase(), prenom: p, classe: cl, nomComplet: (n.toUpperCase() + " " + p).trim() }); }
      S = { horsLigne: true, nomComplet: membres[0].nomComplet, classe: cl, sousDossiers: [] };
      var loc = jget(localStorage, cleLocale()); if (loc && loc.owner === proprietaire()) { var keep = membres.slice(); appliquer(loc.paquet); membres = keep; } else { try { C.restaurer(null); } catch (x) { } }
      ov.remove(); ecrireLocal(); barre(); notifier();
    };
  }
  function fenetreAjout() {
    var ov = fenetre('<h2>Ajouter un coéquipier</h2><p>Le coéquipier tape lui-même <b>son code de dépôt</b>. Il reste masqué et n\'est pas conservé.</p><form><label for="ev-c2">Code du coéquipier</label><div class="ev-row"><input class="ev-in" id="ev-c2" type="password" autocomplete="off" maxlength="12" required><button class="ev-b p" type="submit">Ajouter</button></div></form><p class="ev-msg" role="status"></p><button class="ev-l" data-x="1">Fermer</button>');
    var inp = ov.querySelector("input"), msg = ov.querySelector(".ev-msg"); inp.focus();
    ov.querySelector("[data-x]").onclick = function () { ov.remove(); };
    ov.querySelector("form").onsubmit = async function (e) {
      e.preventDefault(); var b = ov.querySelector("button[type=submit]"); b.disabled = true; msg.textContent = "";
      try { await ajouterMembre(inp.value); ov.remove(); } catch (err) { msg.textContent = err.message; b.disabled = false; inp.select(); }
    };
  }
  async function demanderProf() {
    if (profActif()) return true;
    return new Promise(function (res) {
      var ov = fenetre('<h2>Code professeur</h2><form><div class="ev-row"><input class="ev-in" type="password" autocomplete="off" required style="text-transform:none"><button class="ev-b p" type="submit">Valider</button></div></form><p class="ev-msg" role="status"></p><button class="ev-l" data-x="1">Annuler</button>');
      var inp = ov.querySelector("input"); inp.focus();
      ov.querySelector("[data-x]").onclick = function () { ov.remove(); res(false); };
      ov.querySelector("form").onsubmit = async function (e) {
        e.preventDefault(); var h = await hashPw(inp.value);
        if (h === PROF.hash) { jset(sessionStorage, PROFK, Date.now()); ov.remove(); res(true); }
        else { ov.querySelector(".ev-msg").textContent = "Code incorrect."; inp.select(); }
      };
    });
  }
  async function fenetreAjust() {
    if (!(await demanderProf())) return;
    var aj = ajust || {};
    var ov = fenetre('<h2>Ajuster un membre du groupe</h2><p class="ev-sm">Laissez la note vide pour garder la note calculée. Le motif apparaît sur la fiche de l\'élève.</p><form>' +
      membres.map(function (m, i) { var a = aj[m.nomComplet] || {}; return '<fieldset style="border:1px solid #ddd;border-radius:8px;margin:8px 0;padding:6px 10px"><legend><b>' + esc(m.prenom + " " + m.nom) + '</b></legend><label>Note fixée (sur ' + (C.sur20 ? 20 : "la note maximale") + ')<input class="ev-tx" data-i="' + i + '" data-k="note" inputmode="decimal" value="' + esc(a.note == null ? "" : a.note) + '"></label><label>Motif<input class="ev-tx" data-i="' + i + '" data-k="motif" value="' + esc(a.motif || "") + '" placeholder="ex. absent la moitié de la séance"></label></fieldset>'; }).join("") +
      '<div class="ev-row"><button class="ev-b p" type="submit">Enregistrer</button><button class="ev-b" type="button" data-x="1">Annuler</button></div></form>');
    ov.querySelector("[data-x]").onclick = function () { ov.remove(); };
    ov.querySelector("form").onsubmit = function (e) {
      e.preventDefault(); var res = {};
      membres.forEach(function (m, i) { var n = ov.querySelector('[data-i="' + i + '"][data-k="note"]').value.trim().replace(",", "."), mo = ov.querySelector('[data-i="' + i + '"][data-k="motif"]').value.trim();
        if (n !== "" || mo) res[m.nomComplet] = { note: n === "" || !isFinite(+n) ? null : +n, motif: mo }; });
      ajust = res; ov.remove(); api.modifie();
    };
  }
  var ajust = null; // ajustements en attente d'intégration dans l'état (lus par etatComplet)
  async function fenetreRendre() {
    var raison = ""; try { raison = C.peutRendre ? (C.peutRendre() || "") : ""; } catch (e) { raison = String(e.message || e); }
    if (raison) { var o = fenetre("<h2>Pas encore</h2><p>" + esc(raison) + '</p><button class="ev-b p" data-x="1">Compris</button>'); o.querySelector("[data-x]").onclick = function () { o.remove(); }; return; }
    if (S.horsLigne) {
      var ok = membres.map(function (m) { return telecharger(nomFichier(m, C.activite), ficheDe(m), "text/html"); });
      var o2 = fenetre("<h2>Fiches téléchargées</h2><p>" + membres.map(function (m) { return esc(nomFichier(m, C.activite)); }).join("<br>") + '</p><p class="ev-sm">Déposez-les sur la page de dépôt des travaux.</p><button class="ev-b p" data-x="1">Fermer</button>');
      o2.querySelector("[data-x]").onclick = function () { o2.remove(); }; return;
    }
    await sauver(true);
    var etat = membres.map(function (m) { return { m: m, code: codes[m.nomComplet] || null, res: null }; });
    var ov = fenetre("");
    function dessine() {
      var sd = S.sousDossiers || [];
      ov.firstChild.innerHTML = "<h2>Rendre le travail</h2>" + (membres.length > 1 ? '<p class="ev-sm">Chaque élève reçoit sa fiche dans son propre dossier. Les coéquipiers dont le code n\'est plus en mémoire le retapent ici.</p>' : "") +
        (sd.length ? '<label for="ev-sd">Dossier</label><select id="ev-sd" class="ev-tx">' + sd.map(function (d) { return "<option>" + esc(d) + "</option>"; }).join("") + '<option value="">(dossier élève)</option></select>' : "") +
        '<ul class="ev-list">' + etat.map(function (x, i) {
          return "<li><b>" + esc(x.m.prenom + " " + x.m.nom) + '</b><span class="ev-sm">' + esc(nomFichier(x.m, C.activite)) + "</span>" +
            (x.res === "ok" ? '<span class="ev-ok">✔ déposée</span>' : x.code ? (x.res ? '<span class="ev-msg">' + esc(x.res) + "</span>" : '<span class="ev-sm">prêt</span>') :
              '<input class="ev-in" style="max-width:9em;font-size:16px" type="password" autocomplete="off" placeholder="son code" data-i="' + i + '">' + (x.res ? '<span class="ev-msg">' + esc(x.res) + "</span>" : "")) + "</li>";
        }).join("") + "</ul>" +
        '<div class="ev-row"><button class="ev-b p" data-go="1">' + (etat.some(function (x) { return x.res && x.res !== "ok"; }) ? "Réessayer" : "Déposer") + '</button><button class="ev-b" data-x="1">' + (etat.every(function (x) { return x.res === "ok"; }) ? "Fermer" : "Annuler") + "</button></div>";
    }
    dessine();
    ov.addEventListener("click", async function (e) {
      if (e.target.closest("[data-x]")) { ov.remove(); return; }
      if (!e.target.closest("[data-go]")) return;
      var sdSel = ov.querySelector("#ev-sd"), sd = sdSel ? sdSel.value : "";
      ov.querySelectorAll("input[data-i]").forEach(function (i) { var x = etat[+i.dataset.i]; x.saisi = i.value.toUpperCase().replace(/\s+/g, ""); });
      e.target.disabled = true; e.target.textContent = "Dépôt en cours…";
      for (var i = 0; i < etat.length; i++) {
        var x = etat[i]; if (x.res === "ok") continue;
        try {
          if (!x.code) {
            if (!x.saisi) throw new Error("code manquant");
            var j = await appel({ action: "connexion", code: x.saisi });
            if (String(j.nom) !== x.m.nomComplet) throw new Error("ce code n'est pas celui de " + x.m.prenom + " " + x.m.nom);
            x.code = x.saisi; codes[x.m.nomComplet] = x.saisi;
          }
          var corps = { action: "deposer", code: x.code, sousDossier: sd, nomFichier: nomFichier(x.m, C.activite), typeMime: "text/html", contenu: b64(ficheDe(x.m)), activite: C.activite, groupe: membres.length > 1 ? membres.map(function (m) { return m.nomComplet; }).join(" + ") : "" };
          try { await appel(corps); } catch (err) { if (sd && /Sous-dossier introuvable/.test(err.message)) { corps.sousDossier = ""; await appel(corps); } else throw err; }
          x.res = "ok";
        } catch (err) { x.res = err.message; }
      }
      dessine();
    });
  }
  function ficheDe(m) {
    var aj = (ajust || {})[m.nomComplet] || null, el = { nom: m.nom, prenom: m.prenom, classe: m.classe };
    var d = C.fiche({ eleve: el, groupe: membres.map(function (x) { return { nom: x.nom, prenom: x.prenom, classe: x.classe }; }), ajust: aj }) || {};
    d.activite = C.activite; d.eleve = { nom: m.nom, prenom: m.prenom, classe: m.classe, nomComplet: m.prenom + " " + m.nom }; d.groupe = membres.map(function (x) { return x.prenom + " " + x.nom; });
    if (d.sur20 == null) d.sur20 = !!C.sur20; d.ajust = aj; d.titre = d.titre || C.titre;
    return ficheHTML(d);
  }

  /* ---------- API publique ---------- */
  var api = {
    version: "1.4",
    init: function (cfg) {
      C = cfg; if (!C || !C.activite || typeof C.etat !== "function" || typeof C.restaurer !== "function" || typeof C.fiche !== "function") throw new Error("Eleve.init : activite, etat, restaurer et fiche sont obligatoires.");
      var etatAct = C.etat; C.etat = function () { var e = etatAct() || {}; if (C.groupe && ajust) e.__ajust = ajust; return e; };
      var restAct = C.restaurer; C.restaurer = function (e) { ajust = e && e.__ajust ? e.__ajust : null; return restAct(e); };
      styles();
      var go = function () {
        var s = sessionLue(), loc = jget(localStorage, cleLocale());
        if (s && s.code) {
          S = { code: s.code, nomComplet: s.nomComplet, classe: s.classe, sousDossiers: s.sousDossiers || [] }; codes = {}; codes[s.nomComplet] = s.code; membres = [moi()];
          if (loc && loc.owner === proprietaire()) appliquer(loc.paquet); else connexion(s.code).catch(function () { S = null; barre(); fenetreConnexion(false); });
          barre(); notifier();
        } else { barre(); fenetreConnexion(false); }
        timer = setInterval(function () { if (sale) sauver(); verifierSession(); }, 30000);
        ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (ev) { addEventListener(ev, touche, { passive: true, capture: true }); });
        addEventListener("storage", function (e) { if (e.key === SESS) verifierSession(); });
        document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden" && sale) sauver(); });
        addEventListener("beforeunload", function (e) { if (S && !S.horsLigne && sale) { sauver(); e.preventDefault(); e.returnValue = ""; } });
      };
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
    },
    /** À appeler à chaque changement du travail de l'élève. */
    modifie: function () { if (!S) return; sale = !S.horsLigne; ecrireLocal(); barre(); touche(); },
    /** Élève connecté et groupe : {connecte, horsLigne, nom, prenom, classe, membres:[{nom,prenom,classe}]} */
    identite: function () { var m = membres[0] || {}; return { connecte: !!S && !S.horsLigne, horsLigne: !!(S && S.horsLigne), nom: m.nom || "", prenom: m.prenom || "", classe: (S && S.classe) || "", membres: membres.map(function (x) { return { nom: x.nom, prenom: x.prenom, classe: x.classe }; }) }; },
    /** Code professeur (MSMA) : ouvre la fenêtre si besoin, renvoie true si déverrouillé (15 min). */
    prof: { verifier: demanderProf, actif: profActif },
    niveau: function (taux) { var n = niveauDe(taux); return { code: n.code, lab: n.lab, couleur: n.col }; },
    referentiel: REFERENTIEL,
    ficheHTML: function (d) { return ficheHTML(d); },
    rendre: function () { if (S) fenetreRendre(); else fenetreConnexion(true); },
    enregistrer: function () { return sauver(true); },
    /** Dépose une fiche en plus du bilan (ex. fiche d'un exercice), avec la connexion du module.
     *  d : mêmes données que ficheHTML (activite obligatoire). opts.sousDossier facultatif (défaut "").
     *  Renvoie "ok" (déposée), "fichier" (hors connexion : téléchargée) ; lève une erreur sinon. */
    deposer: async function (d, opts) {
      if (!d || !d.activite) throw new Error("Eleve.deposer : activite obligatoire.");
      if (!S) throw new Error("élève non connecté");
      var m = membres[0] || moi(), html = ficheHTML(d), nom = nomFichier(m, d.activite);
      if (S.horsLigne) { telecharger(nom, html, "text/html"); return "fichier"; }
      await appel({ action: "deposer", code: S.code, sousDossier: (opts && opts.sousDossier) || "", nomFichier: nom, typeMime: "text/html", contenu: b64(html), activite: d.activite, groupe: "" });
      touche(); return "ok";
    }
  };
  window.Eleve = api;
})();
