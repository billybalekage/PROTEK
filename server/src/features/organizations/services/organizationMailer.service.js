"use strict";

const mailer = require("../../../shared/infra/mailer");
const logger = require("../../../config/logger");
const mails = require("../mails/organization.mails");

const dispatch = (to, template, kind) =>
  Promise.resolve()
    .then(() => mailer.send({ to, ...template }))
    .catch((err) => {
      logger.error(
        { kind, err: { name: err.name, code: err.code } },
        "Échec de l'envoi d'un e-mail d'organisation",
      );
      throw err;
    });

const sendInvitation = ({
  email,
  organizationName,
  organizationId,
  invitationId,
  token,
}) =>
  dispatch(
    email,
    mails.invitation({
      organizationName,
      organizationId,
      invitationId,
      token,
    }),
    "organization_invitation",
  );

module.exports = { sendInvitation };
