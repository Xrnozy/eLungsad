const SESSION_KEY = "einnovation.sessionId";
const DEMO_SESSION_KEY = "einnovation.demoSession";
const LOCAL_DEMO_PROFILE_KEY = "einnovation.localDemoProfile";
const LOCAL_DEMO_PREFIX = "local-demo-";

export type LocalDemoProfile = {
  userRef: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  suffix: string | null;
  birthDate: string;
  isMinor: boolean;
  guardianConsentGranted?: boolean;
  verified: boolean;
  verificationRef: string | null;
  verifiedAt: string | null;
};

export async function saveSessionId(sessionId: string): Promise<void> {
  localStorage.setItem(SESSION_KEY, sessionId);
}

export async function getSessionId(): Promise<string | null> {
  return localStorage.getItem(SESSION_KEY);
}

export async function clearSessionId(): Promise<void> {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(DEMO_SESSION_KEY);
  sessionStorage.removeItem(LOCAL_DEMO_PROFILE_KEY);
}

export async function markDemoSession(): Promise<void> {
  localStorage.setItem(DEMO_SESSION_KEY, "1");
}

export function isDemoSession(): boolean {
  return localStorage.getItem(DEMO_SESSION_KEY) === "1";
}

export function isLocalDemoSession(sessionId: string): boolean {
  return sessionId.startsWith(LOCAL_DEMO_PREFIX);
}

export function getLocalDemoProfile(): LocalDemoProfile | null {
  const raw = sessionStorage.getItem(LOCAL_DEMO_PROFILE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LocalDemoProfile;
  } catch {
    return null;
  }
}

export function updateLocalDemoProfile(patch: Partial<LocalDemoProfile>): void {
  const current = getLocalDemoProfile();
  if (!current) return;
  sessionStorage.setItem(LOCAL_DEMO_PROFILE_KEY, JSON.stringify({ ...current, ...patch }));
}

/** ponytail: offline hackathon fallback when API is unreachable */
export async function createLocalDemoSession(): Promise<string> {
  const sessionId = `${LOCAL_DEMO_PREFIX}${crypto.randomUUID()}`;
  const profile: LocalDemoProfile = {
    userRef: "local-demo-maria",
    firstName: "Maria",
    middleName: "Cruz",
    lastName: "Santos",
    suffix: null,
    birthDate: "2002-03-15",
    isMinor: false,
    verified: false,
    verificationRef: null,
    verifiedAt: null,
  };
  sessionStorage.setItem(LOCAL_DEMO_PROFILE_KEY, JSON.stringify(profile));
  await saveSessionId(sessionId);
  await markDemoSession();
  return sessionId;
}
