# Authentification avancée

Toutes les routes ci-dessous sont préfixées par `/api/v1/auth`. Les réponses suivent
la convention `{ data: ... }` de l’API. Une réponse de succès peut aussi contenir
`message`, destiné à être affiché directement à l’utilisateur. En cas d’erreur,
utiliser `error.message` dans la réponse `{ success: false, error: ... }`. Les codes
OTP sont à six chiffres, expirent après dix minutes et sont limités par les mêmes
règles que les autres OTP.

## Connexion Google

Le client récupère un ID token Google avec l’identifiant OAuth Web configuré, puis
le transmet à `POST /google` :

```json
{ "idToken": "<Google ID token>" }
```

Le serveur vérifie la signature, l’audience et l’adresse vérifiée auprès de Google.
Il connecte un compte existant dont l’adresse vérifiée correspond. La création
automatique d’un compte n’est pas effectuée : l’inscription PROTEK exige également
un numéro de téléphone.

## Double authentification par e-mail

1. Avec un bearer token, appeler `POST /2fa/enable` avec `{ "currentPassword": "..." }`.
2. Saisir le code envoyé à l’adresse du compte via `POST /2fa/enable/verify` avec
   `{ "code": "123456" }`. La 2FA n’est activée qu’après validation de ce code.
3. Lors d’une connexion par mot de passe, Google ou passkey, le serveur répond
   `202 Accepted` avec `{ "status": "MFA_REQUIRED", "mfaToken": "..." }`.
4. Appeler `POST /2fa/verify` avec `{ "mfaToken": "...", "code": "123456" }` pour
   recevoir les jetons de session. `POST /2fa/resend` accepte le même `mfaToken`.
5. Pour désactiver la 2FA, appeler avec authentification `POST /2fa/disable/request`
   avec le mot de passe actuel, puis confirmer le code reçu avec
   `POST /2fa/disable` et `{ "code": "123456" }`.

## Passkeys (WebAuthn)

Le serveur nécessite Node.js 20 ou plus récent.

Les appels du navigateur doivent être effectués depuis l’origine configurée dans
`WEBAUTHN_ORIGINS`, avec le `WEBAUTHN_RP_ID` correspondant au domaine du site.

**Enregistrement (bearer token requis)**

1. `POST /passkeys/registration/options` renvoie `{ "challengeId", "options" }`.
2. Le navigateur crée une passkey à partir de `options`.
3. Envoyer `{ "challengeId", "response", "deviceName" }` à
   `POST /passkeys/registration/verify`.

**Connexion**

1. `POST /passkeys/authentication/options` renvoie `{ "challengeId", "options" }`.
2. Le navigateur appelle l’API WebAuthn avec `options`.
3. Envoyer `{ "challengeId", "response" }` à
   `POST /passkeys/authentication/verify`.

Chaque challenge est à usage unique et expire après cinq minutes. Les authentificateurs
doivent confirmer la présence et la vérification de l’utilisateur. Le navigateur doit
transmettre l’identifiant de passkey, le `rawId`, le type et l’objet `response` au
format JSON WebAuthn.

## Configuration

- `GOOGLE_CLIENT_ID` : identifiant client OAuth Web Google, également attendu comme
  audience de l’ID token.
- `WEBAUTHN_RP_NAME` : nom affiché au navigateur.
- `WEBAUTHN_RP_ID` : domaine RP (par exemple `app.exemple.com`, sans protocole).
- `WEBAUTHN_ORIGINS` : liste séparée par des virgules des origines exactes autorisées,
  protocole et port compris. En production, utiliser HTTPS.
- `MAIL_DRIVER=smtp` et les paramètres SMTP existants sont nécessaires pour recevoir
  les codes de vérification.

Après déploiement, appliquer la migration Prisma avant d’activer ces routes.
