import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import type { SubmissionPublicView } from "@e-innovation/contracts";
import { apiGet, apiPost } from "../src/lib/api";
import { getSessionId } from "../src/lib/session";

export default function ConsentScreen() {
  const [inviteToken, setInviteToken] = useState("");
  const [submission, setSubmission] = useState<SubmissionPublicView | null>(null);
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function handleDeepLink(url: string) {
      const parsed = Linking.parse(url);
      if (parsed.path === "consent" && parsed.queryParams?.token) {
        setInviteToken(String(parsed.queryParams.token));
      }
    }

    const sub = Linking.addEventListener("url", ({ url }) => {
      void handleDeepLink(url);
    });
    Linking.getInitialURL().then((url) => {
      if (url) void handleDeepLink(url);
    });
    return () => sub.remove();
  }, []);

  async function loadInvite() {
    if (!inviteToken.trim()) {
      Alert.alert("Token required", "Enter or open an invite deep link.");
      return;
    }
    setLoading(true);
    try {
      const sessionId = await getSessionId();
      if (!sessionId) throw new Error("Sign in first.");

      const result = await apiGet<{
        submission: SubmissionPublicView;
        invitation: { inviteToken: string; submissionId: string; label: string };
      }>(`/submissions/invites/${inviteToken}`, sessionId);
      setSubmission(result.submission);
      setSubmissionId(result.invitation.submissionId);
    } catch (err) {
      Alert.alert("Load failed", err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  async function respond(decision: "accept" | "dispute") {
    if (!submissionId || !inviteToken) return;
    setLoading(true);
    try {
      const sessionId = await getSessionId();
      if (!sessionId) throw new Error("Sign in first.");

      const liveness = await apiPost<{ url: string; token: string }>(
        "/liveness/session",
        { callbackUrl: "einnovation://liveness/callback" },
      );
      await WebBrowser.openAuthSessionAsync(
        liveness.url,
        "einnovation://liveness/callback",
      );

      const livenessResult = await apiGet<{
        successful: boolean;
      }>(`/liveness/result/${liveness.token}`);

      if (!livenessResult.successful) {
        throw new Error("Liveness not successful.");
      }

      const result = await apiPost<{
        status: string;
        packageDigest: string;
      }>(
        `/submissions/${submissionId}/consent`,
        {
          decision,
          livenessSessionId: liveness.token,
          inviteToken,
        },
        sessionId,
      );

      Alert.alert(
        decision === "accept" ? "Consent recorded" : "Dispute recorded",
        `Status: ${result.status}`,
      );
    } catch (err) {
      Alert.alert("Consent failed", err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.banner}>
        <Text style={styles.bannerText}>
          Review title, abstract, authors, and digest — not the full PDF from server.
        </Text>
      </View>

      <TextInput
        style={styles.input}
        placeholder="Invite token"
        value={inviteToken}
        onChangeText={setInviteToken}
        autoCapitalize="none"
      />
      <Pressable style={styles.button} onPress={loadInvite} disabled={loading}>
        <Text style={styles.buttonText}>Load invitation</Text>
      </Pressable>

      {loading && <ActivityIndicator size="large" />}

      {submission && (
        <View style={styles.card}>
          <Text style={styles.title}>{submission.title}</Text>
          <Text>{submission.abstract}</Text>
          <Text>Authors: {submission.authorNames.join(", ")}</Text>
          <Text>Institution: {submission.institution}</Text>
          <Text>Digest: {submission.packageDigest.slice(0, 16)}…</Text>
          <Text>Agreement: {submission.agreementVersion}</Text>

          <Pressable
            style={styles.button}
            onPress={() => void respond("accept")}
            disabled={loading}
          >
            <Text style={styles.buttonText}>Accept authorship</Text>
          </Pressable>
          <Pressable
            style={styles.secondaryButton}
            onPress={() => void respond("dispute")}
            disabled={loading}
          >
            <Text style={styles.secondaryButtonText}>Dispute</Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 12, backgroundColor: "#f8fafc" },
  banner: {
    backgroundColor: "#fef3c7",
    borderColor: "#f59e0b",
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  bannerText: { color: "#92400e" },
  input: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    padding: 10,
  },
  card: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 8,
  },
  title: { fontSize: 20, fontWeight: "700" },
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
  },
  secondaryButtonText: { color: "#0f172a", fontWeight: "600" },
});
