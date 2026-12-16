"use client";

import { signOut, type User } from "firebase/auth";
import type { Ballot, Tally } from "./awards";
import { clientAuth } from "./firebase-client";

export type ParticipantStatus = {
  id: string;
  name: string;
  registered: boolean;
  hasVoted: boolean;
};

export type Status = { open: boolean; participants: ParticipantStatus[] };

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: "no-store", ...init });
  const body = await res.json().catch(() => ({}));
  // The server rejected the session (e.g. the organizer reset this login): sign out locally too.
  if (res.status === 401 && clientAuth().currentUser) void signOut(clientAuth());
  if (!res.ok) throw new Error(body.error ?? "Something went wrong. Please try again.");
  return body as T;
}

async function authHeaders(user: User): Promise<HeadersInit> {
  return { Authorization: `Bearer ${await user.getIdToken()}` };
}

export function fetchStatus(): Promise<Status> {
  return request<Status>("/api/participants");
}

export async function fetchMyBallot(user: User): Promise<{ ballot: Ballot | null; open: boolean }> {
  return request("/api/ballot", { headers: await authHeaders(user) });
}

export async function saveMyBallot(user: User, ballot: Ballot): Promise<Ballot> {
  const { ballot: saved } = await request<{ ballot: Ballot }>("/api/ballot", {
    method: "POST",
    headers: { ...(await authHeaders(user)), "Content-Type": "application/json" },
    body: JSON.stringify({ ballot }),
  });
  return saved;
}

export async function fetchAdminStatus(user: User): Promise<Status> {
  return request<Status>("/api/admin", { headers: await authHeaders(user) });
}

export type Results = Tally & { open: boolean; totalPeople: number };

export async function fetchResults(user: User): Promise<Results> {
  return request<Results>("/api/admin/results", { headers: await authHeaders(user) });
}

export type AdminAction =
  | { action: "resetLogin"; id: string }
  | { action: "setOpen"; open: boolean }
  | { action: "clearVotes" };

export async function runAdminAction(user: User, action: AdminAction): Promise<string> {
  const { message } = await request<{ message: string }>("/api/admin", {
    method: "POST",
    headers: { ...(await authHeaders(user)), "Content-Type": "application/json" },
    body: JSON.stringify(action),
  });
  return message;
}
