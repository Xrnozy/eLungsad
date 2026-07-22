import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { router } from "expo-router";
import { apiGet, apiPost } from "../src/lib/api";
import { getSessionId } from "../src/lib/session";

export default function VerifyScreen() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    async function handleLivenessCallback(url: string) {
      const parsed = Linking.parse(url);
      if (parsed.path === "liveness/callback" && parsed.queryParams?.token) {
        await completeVerification(String(parsed.queryParams.token));
      }
    }

    const subscription = Linking.addEventListener("url", ({ url }) => {
      void handleLivenessCallback(url);
    });

    Linking.getInitialURL().then((url) => {
      if (url) void handleLivenessCallback(url);
    });

    return () => subscription.remove();
  }, []);

  async function startLiveness() {
    setLoading(true);
    setStatus(null);
    try {
      const session = await apiPost<{ url: string; token: string }>(
        "/liveness/session",
        { callbackUrl: "einnovation://liveness/callback" },
      );
      await WebBrowser.openAuthSessionAsync(
        session.url,
        "einnovation://liveness/callback",
      );
      setStatus("Waiting for liveness callback…");
    } catch (err) {
      Alert.alert(
        "Liveness failed",
        err instanceof Error ? err.message : "Unknown error",
      );
    } finally {
      setLoading(false);
    }
  }

  async function completeVerification(livenessSessionId: string) {
    setLoading(true);
    try {
      const sessionId = await getSessionId();
      if (!sessionId) throw new Error("Missing app session.");

      const result = await apiGet<{
        successful: boolean;
        status: string;
        confidenceScore: number;
      }>(`/liveness/result/${livenessSessionId}`);

      if (!result.successful) {
        throw new Error(
          `Liveness not successful (${result.status}, score ${result.confidenceScore}).`,
        );
      }

      const verify = await apiPost<{
        verified: boolean;
        verificationRef: string | null;
        verifiedAt: string | null;
      }>("/identity/verify", { livenessSessionId }, sessionId);

      if (!verify.verified) {
        throw new Error("Identity verification failed.");
      }

      Alert.alert("Verified", `Reference: ${verify.verificationRef}`);
      router.replace("/");
    } catch (err) {
      Alert.alert(
        "Verification failed",
        err instanceof Error ? err.message : "Unknown error",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Face Liveness Verification</Text>
      <Text style={styles.subtitle}>
        Opens the provider-hosted liveness flow and returns through a deep link.
      </Text>
      {status && <Text>{status}</Text>}
      {loading ? (
        <ActivityIndicator size="large" />
      ) : (
        <Pressable style={styles.button} onPress={startLiveness}>
          <Text style={styles.buttonText}>Start liveness check</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#f8fafc", gap: 12 },
  title: { fontSize: 24, fontWeight: "700" },
  subtitle: { color: "#475569", marginBottom: 12 },
  button: {
    backgroundColor: "#1d4ed8",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonText: { color: "white", fontWeight: "600" },
});
