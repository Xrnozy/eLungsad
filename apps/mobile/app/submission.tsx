import { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import type { ResearchDraft } from "@e-innovation/contracts";
import { apiGet, apiPost } from "../src/lib/api";
import { loadDraft } from "../src/lib/draft";
import { getSessionId } from "../src/lib/session";

export default function SubmissionScreen() {
  const [draft, setDraft] = useState<ResearchDraft | null>(null);
  const [packageId, setPackageId] = useState<string | null>(null);
  const [coAuthorName, setCoAuthorName] = useState("");
  const [coAuthorPhone, setCoAuthorPhone] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadDraft().then(setDraft);
  }, []);

  async function freezePackage() {
    if (!draft?.pdfSha256) {
      Alert.alert("PDF required", "Attach a PDF before freezing the package.");
      return;
    }
    setLoading(true);
    try {
      const sessionId = await getSessionId();
      if (!sessionId) throw new Error("Sign in first.");

      const leadName = draft.title ? "Lead Author" : "Lead Author";
      const authorNames = [leadName, ...draft.coAuthors.filter(Boolean)];
      if (authorNames.length < 1) authorNames.push("Lead Author");

      const result = await apiPost<{
        packageId: string;
        packageDigest: string;
        status: string;
      }>(
        "/submissions/freeze",
        {
          title: draft.title,
          abstract: draft.shortDescription,
          authorNames,
          institution: draft.institution || "Unspecified",
          region: "Region IV-A",
          sectorTags: draft.sectorTags,
          projectTypeTags: draft.projectTypeTags,
          demoUrl: draft.demoUrl,
          pdfDigest: draft.pdfSha256,
          pdfFileName: draft.pdfFileName,
        },
        sessionId,
      );
      setPackageId(result.packageId);
      Alert.alert(
        "Package frozen",
        `ID: ${result.packageId}\nDigest: ${result.packageDigest.slice(0, 12)}…`,
      );
    } catch (err) {
      Alert.alert("Freeze failed", err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  async function inviteCoAuthor() {
    if (!packageId) {
      Alert.alert("Freeze first", "Freeze the package before inviting co-authors.");
      return;
    }
    if (!coAuthorName.trim() || !coAuthorPhone.trim()) {
      Alert.alert("Missing fields", "Co-author name and phone are required.");
      return;
    }
    setLoading(true);
    try {
      const sessionId = await getSessionId();
      if (!sessionId) throw new Error("Sign in first.");

      const result = await apiPost<{
        inviteToken: string;
        deepLink: string;
        sms: { sent: boolean; demoFallback?: boolean };
      }>(
        `/submissions/${packageId}/invite`,
        { label: coAuthorName, phoneNumber: coAuthorPhone },
        sessionId,
      );
      Alert.alert(
        "Invitation sent",
        result.sms.sent
          ? "Neutral SMS queued via eMessage."
          : `SMS demo fallback. Share link:\n${result.deepLink}`,
      );
    } catch (err) {
      Alert.alert("Invite failed", err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.banner}>
        <Text style={styles.bannerText}>
          Freeze sends metadata + PDF digest only. PDF stays on device. No blockchain.
        </Text>
      </View>

      {draft ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Draft summary</Text>
          <Text>Title: {draft.title || "(empty)"}</Text>
          <Text>Institution: {draft.institution || "(empty)"}</Text>
          <Text>PDF digest: {draft.pdfSha256 ? "set" : "missing"}</Text>
          <Text>Co-authors: {draft.coAuthors.length ? draft.coAuthors.join(", ") : "none"}</Text>
        </View>
      ) : (
        <Text>Loading draft…</Text>
      )}

      <Pressable style={styles.button} onPress={freezePackage} disabled={loading}>
        <Text style={styles.buttonText}>
          {loading ? "Working…" : "Freeze submission package"}
        </Text>
      </Pressable>

      {packageId && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Invite co-author</Text>
          <Text>Package: {packageId}</Text>
          <TextInput
            style={styles.input}
            placeholder="Co-author display name"
            value={coAuthorName}
            onChangeText={setCoAuthorName}
          />
          <TextInput
            style={styles.input}
            placeholder="Phone (+63…)"
            value={coAuthorPhone}
            onChangeText={setCoAuthorPhone}
            keyboardType="phone-pad"
          />
          <Pressable style={styles.button} onPress={inviteCoAuthor} disabled={loading}>
            <Text style={styles.buttonText}>Send neutral SMS invite</Text>
          </Pressable>
        </View>
      )}

      <Pressable style={styles.secondaryButton} onPress={() => router.push("/consent")}>
        <Text style={styles.secondaryButtonText}>Respond to invite</Text>
      </Pressable>

      <Pressable style={styles.secondaryButton} onPress={() => router.push("/outreach-mobile")}>
        <Text style={styles.secondaryButtonText}>Outreach & publication</Text>
      </Pressable>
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
  card: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 6,
  },
  cardTitle: { fontWeight: "700" },
  input: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    padding: 10,
  },
  button: {
    backgroundColor: "#1d4ed8",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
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
