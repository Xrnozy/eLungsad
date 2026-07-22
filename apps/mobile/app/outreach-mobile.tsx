import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiPost } from "../src/lib/api";
import { getSessionId } from "../src/lib/session";

export default function OutreachMobileScreen() {
  const [submissionId, setSubmissionId] = useState("");
  const [prototypeLink, setPrototypeLink] = useState("");
  const [technicalSummary, setTechnicalSummary] = useState("");
  const [approvedSummary, setApprovedSummary] = useState("");

  async function authorResponse(response: "accept" | "decline" | "clarify") {
    try {
      const sessionId = await getSessionId();
      if (!sessionId) throw new Error("Sign in first.");
      const result = await apiPost<{ status: string }>(
        `/outreach/${submissionId}/author-response`,
        { response },
        sessionId,
      );
      Alert.alert("Recorded", `Status: ${result.status}`);
    } catch (err) {
      Alert.alert("Failed", err instanceof Error ? err.message : "Unknown error");
    }
  }

  async function submitPrototype() {
    try {
      const sessionId = await getSessionId();
      if (!sessionId) throw new Error("Sign in first.");
      await apiPost(
        `/outreach/${submissionId}/prototype`,
        { prototypeLink, technicalSummary },
        sessionId,
      );
      Alert.alert("Saved", "Prototype details submitted.");
    } catch (err) {
      Alert.alert("Failed", err instanceof Error ? err.message : "Unknown error");
    }
  }

  async function setPublicationConsent() {
    try {
      const sessionId = await getSessionId();
      if (!sessionId) throw new Error("Sign in first.");
      await apiPost(
        `/gallery/${submissionId}/consent`,
        {
          authorPublicationConsent: true,
          schoolNameDisplayConsent: true,
          lguConfirmation: true,
          approvedSummary,
        },
        sessionId,
      );
      Alert.alert("Saved", "Publication consent recorded.");
    } catch (err) {
      Alert.alert("Failed", err instanceof Error ? err.message : "Unknown error");
    }
  }

  async function publish() {
    try {
      const sessionId = await getSessionId();
      if (!sessionId) throw new Error("Sign in first.");
      const result = await apiPost<{ status: string }>(
        `/gallery/${submissionId}/publish`,
        {},
        sessionId,
      );
      Alert.alert("Published", `Status: ${result.status}`);
    } catch (err) {
      Alert.alert("Failed", err instanceof Error ? err.message : "Unknown error");
    }
  }

  async function withdraw() {
    try {
      const sessionId = await getSessionId();
      if (!sessionId) throw new Error("Sign in first.");
      const result = await apiPost<{ status: string }>(
        `/gallery/${submissionId}/withdraw`,
        {},
        sessionId,
      );
      Alert.alert("Withdrawn", `Status: ${result.status}`);
    } catch (err) {
      Alert.alert("Failed", err instanceof Error ? err.message : "Unknown error");
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.banner}>
        <Text style={styles.bannerText}>
          Outreach responses and publication consent. No case details in SMS.
        </Text>
      </View>

      <TextInput
        style={styles.input}
        placeholder="Submission ID"
        value={submissionId}
        onChangeText={setSubmissionId}
        autoCapitalize="none"
      />

      <Text style={styles.section}>Author outreach response</Text>
      <View style={styles.row}>
        <Pressable style={styles.button} onPress={() => void authorResponse("accept")}>
          <Text style={styles.buttonText}>Accept</Text>
        </Pressable>
        <Pressable style={styles.secondaryButton} onPress={() => void authorResponse("decline")}>
          <Text style={styles.secondaryButtonText}>Decline</Text>
        </Pressable>
      </View>

      <Text style={styles.section}>Prototype submission</Text>
      <TextInput
        style={styles.input}
        placeholder="Prototype HTTPS link"
        value={prototypeLink}
        onChangeText={setPrototypeLink}
        autoCapitalize="none"
      />
      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Technical summary"
        value={technicalSummary}
        onChangeText={setTechnicalSummary}
        multiline
      />
      <Pressable style={styles.button} onPress={() => void submitPrototype()}>
        <Text style={styles.buttonText}>Submit prototype</Text>
      </Pressable>

      <Text style={styles.section}>Publication (Phase 8)</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Approved public summary"
        value={approvedSummary}
        onChangeText={setApprovedSummary}
        multiline
      />
      <Pressable style={styles.button} onPress={() => void setPublicationConsent()}>
        <Text style={styles.buttonText}>Record publication consent</Text>
      </Pressable>
      <Pressable style={styles.secondaryButton} onPress={() => void publish()}>
        <Text style={styles.secondaryButtonText}>Publish to gallery</Text>
      </Pressable>
      <Pressable style={styles.secondaryButton} onPress={() => void withdraw()}>
        <Text style={styles.secondaryButtonText}>Withdraw publication</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 10, backgroundColor: "#f8fafc" },
  banner: {
    backgroundColor: "#fef3c7",
    borderColor: "#f59e0b",
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  bannerText: { color: "#92400e" },
  section: { fontWeight: "700", marginTop: 8 },
  input: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    padding: 10,
  },
  multiline: { minHeight: 80, textAlignVertical: "top" },
  row: { flexDirection: "row", gap: 8 },
  button: {
    flex: 1,
    backgroundColor: "#1d4ed8",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonText: { color: "white", fontWeight: "600" },
  secondaryButton: {
    flex: 1,
    backgroundColor: "#e2e8f0",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  secondaryButtonText: { color: "#0f172a", fontWeight: "600" },
});
