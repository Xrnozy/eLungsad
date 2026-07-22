import { createHash, randomBytes } from "node:crypto";
import type { AppSession } from "@e-innovation/contracts";

type StoredSession = AppSession & {
  egovUniqid: string;
  birthDate: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  suffix: string | null;
  verified: boolean;
  verificationRef: string | null;
  verifiedAt: string | null;
  guardianConsentAt: string | null;
};

const sessions = new Map<string, StoredSession>();

export function createAppSession(input: {
  egovUniqid: string;
  birthDate: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  suffix: string | null;
}): AppSession {
  const sessionId = randomBytes(24).toString("hex");
  const userRef = createHash("sha256").update(input.egovUniqid).digest("hex").slice(0, 16);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

  const session: StoredSession = {
    sessionId,
    userRef,
    role: "student",
    expiresAt,
    egovUniqid: input.egovUniqid,
    birthDate: input.birthDate,
    firstName: input.firstName,
    middleName: input.middleName,
    lastName: input.lastName,
    suffix: input.suffix,
    verified: false,
    verificationRef: null,
    verifiedAt: null,
    guardianConsentAt: null,
  };

  sessions.set(sessionId, session);
  return {
    sessionId: session.sessionId,
    userRef: session.userRef,
    role: session.role,
    expiresAt: session.expiresAt,
  };
}

export function getSession(sessionId: string): StoredSession | null {
  const session = sessions.get(sessionId);
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    sessions.delete(sessionId);
    return null;
  }
  return session;
}

export function markSessionVerified(
  sessionId: string,
  verificationRef: string,
): StoredSession | null {
  const session = getSession(sessionId);
  if (!session) return null;
  session.verified = true;
  session.verificationRef = verificationRef;
  session.verifiedAt = new Date().toISOString();
  sessions.set(sessionId, session);
  return session;
}

export function deleteSession(sessionId: string): void {
  sessions.delete(sessionId);
}

export function isMinor(birthDate: string): boolean {
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age < 18;
}

export function markGuardianConsent(sessionId: string): StoredSession | null {
  const session = getSession(sessionId);
  if (!session) return null;
  session.guardianConsentAt = new Date().toISOString();
  sessions.set(sessionId, session);
  return session;
}

export function hasGuardianConsent(sessionId: string): boolean {
  const session = getSession(sessionId);
  return Boolean(session?.guardianConsentAt);
}

export function getSessionProfile(sessionId: string) {
  const session = getSession(sessionId);
  if (!session) return null;
  return {
    userRef: session.userRef,
    firstName: session.firstName,
    middleName: session.middleName,
    lastName: session.lastName,
    suffix: session.suffix,
    birthDate: session.birthDate,
    isMinor: isMinor(session.birthDate),
    guardianConsentAt: session.guardianConsentAt,
    guardianConsentGranted: Boolean(session.guardianConsentAt),
    verified: session.verified,
    verificationRef: session.verificationRef,
    verifiedAt: session.verifiedAt,
  };
}
