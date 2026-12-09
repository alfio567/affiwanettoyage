/* ==========================================================
   AFIWA Nettoyage : réception des demandes de devis
   ----------------------------------------------------------
   Ce script se colle dans Google Sheets (Extensions > Apps Script).
   À chaque demande envoyée depuis le site :
     1. une ligne est ajoutée dans l'onglet "Demandes"
     2. un email de notification est envoyé à NOTIFY_EMAIL
   Voir GUIDE-DEMANDES.md pour l'installation pas à pas.
   ========================================================== */

const SHEET_NAME = "Demandes";
const NOTIFY_EMAIL = "contact@afiwagroupe.com"; // adresse qui reçoit les alertes
const HEADERS = ["Date", "Nom", "Téléphone", "Email", "Message", "Statut"];
const MAX_LEN = 3000;

function doPost(e) {
  const p = (e && e.parameter) || {};

  // Champ piège anti-robots : un humain ne le remplit jamais
  if (p.website) return json({ ok: true });

  const nom = clean(p.nom);
  const telephone = clean(p.telephone);
  const email = clean(p.email);
  const message = clean(p.message);

  if (!nom || !telephone || !email || !message) {
    return json({ ok: false, error: "Champs manquants" });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    getSheet().appendRow([new Date(), safe(nom), safe(telephone), safe(email), safe(message), "Nouveau"]);
  } finally {
    lock.releaseLock();
  }

  try {
    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      replyTo: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? email : undefined,
      subject: "Nouvelle demande de devis : " + nom,
      body:
        "Nouvelle demande reçue depuis afiwanettoyage.com\n\n" +
        "Nom : " + nom + "\n" +
        "Téléphone : " + telephone + "\n" +
        "Email : " + email + "\n\n" +
        "Message :\n" + message + "\n\n" +
        "Toutes les demandes : " + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
    });
  } catch (err) {
    // La demande est déjà enregistrée dans le tableau : on ne bloque pas le client
    console.error(err);
  }

  return json({ ok: true });
}

/* Permet de vérifier dans le navigateur que le script est bien en ligne */
function doGet() {
  return json({ ok: true, service: "AFIWA demandes" });
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function clean(value) {
  return String(value || "").trim().slice(0, MAX_LEN);
}

/* Empêche qu'un texte commençant par = + - @ soit interprété comme une formule */
function safe(value) {
  return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
