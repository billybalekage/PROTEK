"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { env } = require("../../config/env");

const loadKey = () => {
  if (!env.kycEncryptionKey) {
    throw new Error("KYC_ENCRYPTION_KEY est requis.");
  }
  const key = Buffer.from(env.kycEncryptionKey, "base64");
  if (key.length !== 32) {
    throw new Error("KYC_ENCRYPTION_KEY doit contenir 32 octets en base64.");
  }
  return key;
};

const saveEncryptedFile = async (plainText) => {
  const key = loadKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(Buffer.from(plainText, "utf8")),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  const storageKey = `${crypto.randomUUID()}.enc`;
  const storageDir = path.resolve(env.kycStorageDir);
  await fs.promises.mkdir(storageDir, { recursive: true });
  await fs.promises.writeFile(
    path.join(storageDir, storageKey),
    Buffer.concat([iv, authTag, encrypted]),
    { flag: "wx", mode: 0o600 },
  );
  return storageKey;
};

module.exports = { saveEncryptedFile };
