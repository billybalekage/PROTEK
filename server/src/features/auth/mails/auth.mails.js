"use strict";

const { brand } = require("../../../config/mail.config");
const { otp } = require("../../../config/auth.config");
const {
  renderLayout,
  renderCode,
  renderButton,
  escapeHtml,
} = require("../../../shared/infra/mailer/layout");

const ttlMinutes = Math.round(otp.ttlMs / 60000);

// Mis en securité
const ignoreNote ="Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet e-mail.";
const greeting = (fullName) => {
  const first = String(fullName || "")
    .trim()
    .split(/\s+/)[0];
  return first ? `Bonjour ${first},` : "Bonjour,";
};
const paragraph = (html) =>
  `<p style="margin:0 0 16px;line-height:1.55;">${html}</p>`;

const emailVerification = ({ fullName, code }) => ({
  subject: `Code de vérification de l'adress email ${brand.name}`,
  html: renderLayout({
    preheader: "Confirmez votre adresse e-mail",
    bodyHtml:
      paragraph(escapeHtml(greeting(fullName))) +
      paragraph(
        `Voici votre code pour confirmer votre adresse e-mail. Il est valable ${ttlMinutes} minutes.`,
      ) +
      renderCode(code) +
      paragraph(ignoreNote),
  }),
  text: `${greeting(fullName)}\n\nVotre code de vérification : ${code}\nValable ${ttlMinutes} minutes.\n\n${ignoreNote}`,
});

const passwordReset = ({ fullName, code }) => ({
  subject: `Réinitialisation du mot de passe ${brand.name}`,
  html: renderLayout({
    preheader: "Code de réinitialisation du mot de passe",
    bodyHtml:
      paragraph(escapeHtml(greeting(fullName))) +
      paragraph(
        `Utilisez ce code pour choisir un nouveau mot de passe. le code est valable ${ttlMinutes} minutes.`,
      ) +
      renderCode(code) +
      paragraph(`${ignoreNote} Votre mot de passe actuel reste inchangé.`),
  }),
  text: `${greeting(fullName)}\n\nCode de réinitialisation : ${code}\nValable ${ttlMinutes} minutes.\n\n${ignoreNote} Votre mot de passe actuel reste inchangé.`,
});

const accountAlreadyExists = ({ fullName }) => {
  const loginUrl = `${brand.appUrl.replace(/\/$/, "")}/login`;

  return {
    subject: `Connexion à votre compte ${brand.name}`,
    html: renderLayout({
      preheader: "Un compte existe déjà avec cette adresse e-mail",
      bodyHtml:
        paragraph(escapeHtml(greeting(fullName))) +
        paragraph(
          "Un compte existe déjà avec cette adresse e-mail. Connectez-vous pour accéder à votre compte.",
        ) +
        renderButton("Se connecter", loginUrl) +
        paragraph(
          "Si vous ne reconnaissez pas cette activité, réinitialisez votre mot de passe.",
        ),
    }),
    text: `${greeting(fullName)}\n\nUn compte existe déjà avec cette adresse e-mail. Connectez-vous ici : ${loginUrl}\n\nSi vous ne reconnaissez pas cette activité, réinitialisez votre mot de passe.`,
  };
};


// Confirmation de changement de mot de passe. 
// une fois mot de passe est changé, deconnexion avec tout autre appareil connecté au compte
const passwordChanged = ({ fullName }) => ({
  subject: `Votre mot de passe ${brand.name} a été modifié`,
  html: renderLayout({
    preheader: "Mot de passe modifié",
    bodyHtml:
      paragraph(escapeHtml(greeting(fullName))) +
      paragraph(
        "Votre mot de passe vient d'être modifié",
      ) + 
      paragraph("Pour des raisons de securite votre compte a été deconnecté de tout les autres appareils.")
  }),
  text: `${greeting(fullName)}\n\nVotre mot de passe vient d'être modifié et vos appareils ont été déconnectés.\nSi ce n'est pas vous, réinitialisez-le immédiatement et contactez ${brand.supportEmail}.`,
});

const newDeviceLogin = ({ fullName, userAgent, ipAddress, at }) => {
  const when = at.toISOString().replace("T", " ").slice(0, 16) + " UTC";
  const device = userAgent ? userAgent.slice(0, 120) : "appareil inconnu";
  return {
    subject: `Nouvelle connexion à votre compte ${brand.name}`,
    html: renderLayout({
      preheader: "Connexion depuis un nouvel appareil",
      bodyHtml:
        paragraph(escapeHtml(greeting(fullName))) +
        paragraph(
          "Une connexion à votre compte a été détectée depuis un nouvel appareil :",
        ) +
        paragraph(
          `<strong>Appareil :</strong> ${escapeHtml(device)}<br><strong>Adresse IP :</strong> ${escapeHtml(ipAddress || "inconnue")}<br><strong>Date :</strong> ${escapeHtml(when)}`,
        ) +
        paragraph(
          "Si c'était vous, aucune action n'est nécessaire. Sinon, changez votre mot de passe et déconnectez les autres appareils.",
        ),
    }),
    text: `${greeting(fullName)}\n\nNouvelle connexion détectée.\nAppareil : ${device}\nIP : ${ipAddress || "inconnue"}\nDate : ${when}\n\nSi ce n'est pas vous, changez votre mot de passe et déconnectez les autres appareils.`,
  };
};

// Code de changement 
const emailChangeCode = ({ fullName, code }) => ({
  subject: `Confirmez votre nouvelle adresse e-mail ${brand.name}`,
  html: renderLayout({
    preheader: "Code de confirmation de votre nouvelle adresse",
    bodyHtml:
      paragraph(escapeHtml(greeting(fullName))) +
      paragraph(
        `Saisissez ce code pour confirmer cette adresse comme nouvelle adresse de votre compte. Il est valable ${ttlMinutes} minutes.`,
      ) +
      renderCode(code) +
      paragraph(ignoreNote),
  }),
  text: `${greeting(fullName)}\n\nCode de confirmation de votre nouvelle adresse : ${code}\nValable ${ttlMinutes} minutes.\n\n${ignoreNote}`,
});

const emailChanged = ({ fullName, newEmail }) => ({
  subject: `L'adresse e-mail de votre compte ${brand.name} a changé`,
  html: renderLayout({
    preheader: "Adresse e-mail modifiée",
    bodyHtml:
      paragraph(escapeHtml(greeting(fullName))) +
      paragraph(
        `L'adresse e-mail de votre compte est désormais <strong>${escapeHtml(newEmail)}</strong>. Vous ne recevrez plus de messages à cette adresse.`,
      ) +
      paragraph(
        `Si ce n'est pas vous, contactez immédiatement ${escapeHtml(brand.supportEmail)}.`,
      ),
  }),
  text: `${greeting(fullName)}\n\nL'adresse e-mail de votre compte est désormais ${newEmail}.\nSi ce n'est pas vous, contactez ${brand.supportEmail}.`,
});

const twoFactorCode = ({
  fullName,
  code,
  enrollment = false,
  disabling = false,
}) => {
  const instruction = enrollment
    ? `Utilisez ce code pour activer la double authentification. Il est valable ${ttlMinutes} minutes.`
    : disabling
      ? `Utilisez ce code pour désactiver la double authentification. Il est valable ${ttlMinutes} minutes.`
      : `Utilisez ce code pour terminer votre connexion. Il est valable ${ttlMinutes} minutes.`;

  return {
    subject: enrollment
      ? `Activation de la double authentification ${brand.name}`
      : disabling
        ? `Désactivation de la double authentification ${brand.name}`
        : `Code de connexion ${brand.name}`,
  html: renderLayout({
    preheader: enrollment
      ? "Confirmez l'activation de la double authentification"
      : disabling
        ? "Confirmez la désactivation de la double authentification"
        : "Code de vérification de connexion",
    bodyHtml:
      paragraph(escapeHtml(greeting(fullName))) +
      paragraph(instruction) +
      renderCode(code) +
      paragraph(ignoreNote),
  }),
  text: `${greeting(fullName)}\n\nCode de vérification : ${code}\nValable ${ttlMinutes} minutes.\n\n${ignoreNote}`,
  };
};

const twoFactorDisabled = ({ fullName }) => ({
  subject: `Double authentification désactivée ${brand.name}`,
  html: renderLayout({
    preheader: "La double authentification a été désactivée",
    bodyHtml:
      paragraph(escapeHtml(greeting(fullName))) +
      paragraph("La double authentification de votre compte a été désactivée.") +
      paragraph(
        `Si ce n'est pas vous, changez votre mot de passe et révoquez vos autres sessions. ${escapeHtml(brand.supportEmail)}`,
      ),
  }),
  text: `${greeting(fullName)}\n\nLa double authentification de votre compte a été désactivée. Si ce n'est pas vous, changez votre mot de passe et révoquez vos autres sessions.\n${brand.supportEmail}`,
});

const passkeyRemoved = ({ fullName, deviceName }) => ({
  subject: "Clé d'accès supprimée",
  html: renderLayout({
    preheader: "Une clé d'accès a été supprimée",
    bodyHtml:
      paragraph(`Bonjour ${escapeHtml(fullName)},`) +
      paragraph(
        `La clé d'accès ${escapeHtml(deviceName || "sans nom")} a été supprimée de votre compte.`,
      ),
  }),
  text: `Bonjour ${fullName},\n\nLa clé d'accès ${deviceName || "sans nom"} a été supprimée de votre compte.`,
});

module.exports = {
  emailVerification,
  passwordReset,
  accountAlreadyExists,
  passwordChanged,
  newDeviceLogin,
  emailChangeCode,
  emailChanged,
  twoFactorCode,
  twoFactorDisabled,
  passkeyRemoved,
};
