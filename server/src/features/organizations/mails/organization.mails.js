"use strict";

const { brand } = require("../../../config/mail.config");
const {
  renderLayout,
  renderButton,
  escapeHtml,
} = require("../../../shared/infra/mailer/layout");

const paragraph = (html) =>
  `<p style="margin:0 0 16px;line-height:1.55;">${html}</p>`;

const invitation = ({
  organizationName,
  organizationId,
  invitationId,
  token,
}) => {
  const acceptUrl =
    `${brand.appUrl.replace(/\/$/, "")}/accept-invitation` +
    `?organizationId=${encodeURIComponent(organizationId)}` +
    `&invitationId=${encodeURIComponent(invitationId)}` +
    `&token=${encodeURIComponent(token)}`;
  const name = escapeHtml(organizationName || "une organisation");

  return {
    subject: `Invitation à rejoindre ${organizationName || "une organisation"} sur ${brand.name}`,
    html: renderLayout({
      preheader: `Vous êtes invité à rejoindre ${organizationName || "une organisation"}`,
      bodyHtml:
        paragraph("Bonjour,") +
        paragraph(
          `Vous avez été invité à rejoindre <strong>${name}</strong> sur ${escapeHtml(brand.name)}.`,
        ) +
        renderButton("Accepter l'invitation", acceptUrl) +
        paragraph(
          "Ce lien est valable 7 jours. Si vous n'attendez pas cette invitation, ignorez cet e-mail.",
        ),
    }),
    text:
      `Bonjour,\n\nVous avez été invité à rejoindre ${organizationName || "une organisation"} sur ${brand.name}.` +
      `\n\nAcceptez l'invitation : ${acceptUrl}` +
      "\n\nCe lien est valable 7 jours. Si vous n'attendez pas cette invitation, ignorez cet e-mail.",
  };
};

module.exports = { invitation };
