import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

/**
 * Reads an env var, tolerating how it was pasted into a hosting dashboard:
 * values copied from a .env file often keep their surrounding quotes there.
 */
function requireEnv(name: string): string {
  let value = process.env[name]?.trim();
  const quote = value?.[0];
  if (value && value.length >= 2 && (quote === '"' || quote === "'") && value.endsWith(quote)) {
    value = value.slice(1, -1);
  }
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.local.example.`);
  return value;
}

/** PEM keys need real line breaks; accept escaped "\n" (and stray "\r") too. */
function normalizePrivateKey(raw: string): string {
  return raw.replace(/\\r/g, "").replace(/\\n/g, "\n").replace(/\r\n/g, "\n");
}

function adminApp(): App {
  const existing = getApps()[0];
  if (existing) return existing;
  return initializeApp({
    credential: cert({
      projectId: requireEnv("FIREBASE_PROJECT_ID"),
      clientEmail: requireEnv("FIREBASE_CLIENT_EMAIL"),
      privateKey: normalizePrivateKey(requireEnv("FIREBASE_PRIVATE_KEY")),
    }),
  });
}

export const adminAuth = () => getAuth(adminApp());
export const adminDb = () => getFirestore(adminApp());

/**
 * The single document that holds the awards vote: { open, ballots: { [voterId]: Ballot }, updatedAt }.
 * Only the server can read it (firestore.rules denies all browser access).
 */
export const awardsRef = () => adminDb().collection("awards").doc("state");
