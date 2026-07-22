import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Link, router } from "expo-router";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { apiDelete, apiGet, apiPost, SSO_BRIDGE_URL } from "../src/lib/api";
import {
  clearSessionId,
  getSessionId,
  saveSessionId,
} from "../src/lib/session";

type SessionProfile = {
  userRef: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  suffix: string | null;
  birthDate: string;
  isMinor: boolean;
  verified: boolean;
  verificationRef: string | null;
  verifiedAt: string | null;
};

export default function HomeScreen() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<SessionProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refreshProfile() {
    setLoading(true);
    setError(null);
    try {
      const sessionId = await getSessionId();
      if (!sessionId) {
        setProfile(null);
        return;
      }
      const result = await apiGet<{ profile: SessionProfile }>(
        "/auth/session",
        sessionId,
      );
      setProfile(result.profile);
    } catch (err) {
      setProfile(null);
      setError(err instanceof Error ? err.message : "Failed to load session");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshProfile();
  }, []);

  useEffect(() => {
    async function handleAuthCallback(url: string) {
      const parsed = Linking.parse(url);
      if (parsed.path === "auth/callback" && parsed.queryParams?.code) {
        try {
          const result = await apiPost<{
            session: { sessionId: string };
            profile: SessionProfile;
          }>("/auth/egov/exchange", {
            code: String(parsed.queryParams.code),
            state: parsed.queryParams.state,
          });
          await saveSessionId(result.session.sessionId);
          setProfile(result.profile);
          Alert.alert("Signed in", "eGovPH authentication completed.");
        } catch (err) {
          Alert.alert(
            "Sign-in failed",
            err instanceof Error ? err.message : "Unknown error",
          );
        }
      }
    }

    const subscription = Linking.addEventListener("url", ({ url }) => {
      void handleAuthCallback(url);
    });

    Linking.getInitialURL().then((url) => {
      if (url) void handleAuthCallback(url);
    });

    return () => subscription.remove();
  }, []);

  async function signIn() {
    await WebBrowser.openAuthSessionAsync(
      SSO_BRIDGE_URL,
      "einnovation://auth/callback",
    );
  }

  async function signOut() {
    const sessionId = await getSessionId();
    if (sessionId) {
      await apiDelete("/auth/session", sessionId).catch(() => undefined);
      await clearSessionId();
    }
    setProfile(null);
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Student Research App</Text>
      <Text style={styles.subtitle}>
        Verified identity, local draft preparation, and eGov-connected workflows.
      </Text>

      {error && <Text style={styles.error}>{error}</Text>}

      {!profile ? (
        <Pressable style={styles.button} onPress={signIn}>
          <Text style={styles.buttonText}>Continue with eGovPH</Text>
        </Pressable>
      ) : (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {profile.firstName} {profile.lastName}
          </Text>
          <Text>User ref: {profile.userRef}</Text>
          <Text>Minor: {profile.isMinor ? "Yes" : "No"}</Text>
          <Text>Verified: {profile.verified ? "Yes" : "No"}</Text>
          {profile.verificationRef && (
            <Text>Verification ref: {profile.verificationRef}</Text>
          )}

          {!profile.verified && !profile.isMinor && (
            <Pressable
              style={styles.button}
              onPress={() => router.push("/verify")}
            >
              <Text style={styles.buttonText}>Verify with Face Liveness</Text>
            </Pressable>
          )}

          {profile.verified && (
            <>
              <Pressable
                style={styles.button}
                onPress={() => router.push("/draft")}
              >
                <Text style={styles.buttonText}>Open Research Draft</Text>
              </Pressable>
              <Pressable
                style={styles.button}
                onPress={() => router.push("/submission")}
              >
                <Text style={styles.buttonText}>Freeze & Invite Co-authors</Text>
              </Pressable>
            </>
          )}

          <Pressable style={styles.secondaryButton} onPress={signOut}>
            <Text style={styles.secondaryButtonText}>Sign out</Text>
          </Pressable>
        </View>
      )}

      <Link href="/demo" style={styles.link}>
        View Phase 3+ demo fixtures
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#f8fafc" },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 8 },
  subtitle: { fontSize: 16, color: "#475569", marginBottom: 20 },
  card: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 8,
  },
  cardTitle: { fontSize: 20, fontWeight: "600" },
  button: {
    backgroundColor: "#1d4ed8",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 8,
  },
  buttonText: { color: "white", fontWeight: "600" },
  secondaryButton: {
    backgroundColor: "#e2e8f0",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 8,
  },
  secondaryButtonText: { color: "#0f172a", fontWeight: "600" },
  error: { color: "#b91c1c", marginBottom: 12 },
  link: { marginTop: 20, color: "#1d4ed8" },
});
