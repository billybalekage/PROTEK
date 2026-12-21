"use strict";

const mailer = require("../../../shared/infra/mailer");

function sendInvitation({ email, organizationId, invitationId, token }) {
  return mailer.send({
    to: email,
    subject: "Invitation à rejoindre une organisation PROTEK",
    text:
      `Vous avez été invité à rejoindre une organisation PROTEK.\n` +
      `Organisation : ${organizationId}\n` +
      `Invitation : ${invitationId}\n` +
      `Jeton : ${token}`,
  });
}

module.exports = { sendInvitation };
