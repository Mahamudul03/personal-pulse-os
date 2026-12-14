#!/usr/bin/env node
/**
 * Encrypts a private Personal Pulse OS vault JSON using PBKDF2-SHA256 + AES-256-GCM.
 * Key is derived from normalized(email) + "\n" + passphrase so both email and passphrase
 * are cryptographically bound without storing credentials in plaintext.
 *
 * Usage:
 *   node scripts/encrypt_vault.mjs <plaintext.json> <output.enc.json> <email> <passphrase>
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const [inputPath, outputPath, emailRaw, passphrase] = process.argv.slice(2);
if (!inputPath || !outputPath || !emailRaw || !passphrase) {
  console.error("Usage: node scripts/encrypt_vault.mjs <plaintext.json> <output.enc.json> <email> <passphrase>");
  process.exit(1);
}

const emailNormalized = emailRaw.trim().toLowerCase();
const compositeSecret = `${emailNormalized}\n${passphrase}`;
const plaintext = fs.readFileSync(inputPath, "utf8");
const salt = crypto.randomBytes(16);
const iv = crypto.randomBytes(12);
const iterations = 310000;

const key = crypto.pbkdf2Sync(compositeSecret, salt, iterations, 32, "sha256");
const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
const authTag = cipher.getAuthTag();
const combined = Buffer.concat([encrypted, authTag]);

const payload = {
  version: 2,
  app: "personal-pulse-os",
  kdf: "PBKDF2-SHA256",
  iterations,
  cipher: "AES-256-GCM",
  salt_b64: salt.toString("base64"),
  iv_b64: iv.toString("base64"),
  ciphertext_b64: combined.toString("base64"),
};

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(payload, null, 2), "utf8");
console.log(`Encrypted vault -> ${outputPath} (${combined.length} ciphertext bytes, ${iterations} PBKDF2 iterations)`);
