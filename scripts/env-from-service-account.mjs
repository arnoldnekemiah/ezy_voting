#!/usr/bin/env node
// Copies the Firebase Admin credentials from a downloaded service-account JSON
// into .env.local (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY).
// The private key is never printed.
//
// Usage: node scripts/env-from-service-account.mjs ~/Downloads/<project>-firebase-adminsdk-xxxx.json

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/env-from-service-account.mjs <service-account.json>");
  process.exit(1);
}

const sa = JSON.parse(readFileSync(resolve(file), "utf8"));
if (!sa.project_id || !sa.client_email || !sa.private_key) {
  console.error("That file doesn't look like a Firebase service-account key.");
  process.exit(1);
}

const envPath = resolve(".env.local");
let env = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";

const values = {
  FIREBASE_PROJECT_ID: sa.project_id,
  FIREBASE_CLIENT_EMAIL: sa.client_email,
  FIREBASE_PRIVATE_KEY: `"${sa.private_key.replace(/\n/g, "\\n")}"`,
};

for (const [name, value] of Object.entries(values)) {
  const line = `${name}=${value}`;
  const pattern = new RegExp(`^${name}=.*$`, "m");
  env = pattern.test(env) ? env.replace(pattern, () => line) : `${env.trimEnd()}\n${line}\n`;
}

writeFileSync(envPath, env);
console.log(`Updated .env.local for project ${sa.project_id} (${sa.client_email}).`);
