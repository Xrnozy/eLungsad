import { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import * as Crypto from "expo-crypto";
import type { ResearchDraft } from "@e-innovation/contracts";
import { apiPost } from "../src/lib/api";
import {
  createEmptyDraft,
  loadDraft,
  saveDraft,
  validateHttpsUrl,
  validatePdfSelection,
} from "../src/lib/draft";

export default function DraftScreen() {
  const [draft, setDraft] = useState<ResearchDraft>(createEmptyDraft());
  const [aiConsent, setAiConsent] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadDraft().then((existing) => {
      if (existing) setDraft(existing);
    });
  }, []);

  async function persistDraft(next: ResearchDraft) {
    const updated = { ...next, updatedAt: new Date().toISOString() };
    setDraft(updated);
    setSaving(true);
    try {
      await saveDraft(updated);
    } finally {
      setSaving(false);
    }
  }

  async function pickPdf() {
    const result = await DocumentPicker.getDocumentAsync({
      type: "application/pdf",
      copyToCacheDirectory: true,
    });
    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    const validationError = validatePdfSelection(asset);
    if (validationError) {
      Alert.alert("Invalid PDF", validationError);
      return;
    }

    const fileContents = await FileSystem.readAsStringAsync(asset.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const pdfSha256 = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      fileContents,
    );

    await persistDraft({
      ...draft,
      pdfFileName: asset.name,
      pdfSha256,
    });
  }

  async function suggestTags() {
    if (!aiConsent) {
      Alert.alert("Consent required", "Enable AI assist before sending abstract content.");
      return;
    }
    try {
      const response = await apiPost<{
        advisory: boolean;
        suggestions: string[];
      }>("/ai/suggest-tags", {
        title: draft.title,
        abstract: draft.shortDescription,
      });
      setSuggestions(response.suggestions);
    } catch (err) {
      Alert.alert(
        "AI unavailable",
        err instanceof Error ? err.message : "Could not fetch suggestions.",
      );
    }
  }

  async function saveAll() {
    if (!draft.title.trim()) {
      Alert.alert("Missing title", "Project title is required.");
      return;
    }
    if (!validateHttpsUrl(draft.demoUrl)) {
      Alert.alert("Invalid demo URL", "Demo links must use HTTPS.");
      return;
    }
    await persistDraft(draft);
    Alert.alert("Saved", "Draft stored locally on this device.");
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.banner}>
        <Text style={styles.bannerText}>
          Draft is stored on this device only. Uninstalling or clearing app data may delete it.
        </Text>
      </View>

      <Text style={styles.label}>Project title</Text>
      <TextInput
        style={styles.input}
        value={draft.title}
        onChangeText={(title) => setDraft({ ...draft, title })}
      />

      <Text style={styles.label}>Short description / abstract</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        multiline
        value={draft.shortDescription}
        onChangeText={(shortDescription) => setDraft({ ...draft, shortDescription })}
      />

      <Text style={styles.label}>Problem</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        multiline
        value={draft.problem}
        onChangeText={(problem) => setDraft({ ...draft, problem })}
      />

      <Text style={styles.label}>Proposed solution</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        multiline
        value={draft.proposedSolution}
        onChangeText={(proposedSolution) =>
          setDraft({ ...draft, proposedSolution })
        }
      />

      <Text style={styles.label}>Institution</Text>
      <TextInput
        style={styles.input}
        value={draft.institution}
        onChangeText={(institution) => setDraft({ ...draft, institution })}
      />

      <Text style={styles.label}>Co-authors (comma-separated names)</Text>
      <TextInput
        style={styles.input}
        value={draft.coAuthors.join(", ")}
        onChangeText={(text) =>
          setDraft({
            ...draft,
            coAuthors: text
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
          })
        }
      />

      <Text style={styles.label}>Demo URL (HTTPS)</Text>
      <TextInput
        style={styles.input}
        value={draft.demoUrl ?? ""}
        onChangeText={(demoUrl) => setDraft({ ...draft, demoUrl: demoUrl || null })}
        autoCapitalize="none"
      />

      <Pressable style={styles.button} onPress={pickPdf}>
        <Text style={styles.buttonText}>
          {draft.pdfFileName ? `PDF: ${draft.pdfFileName}` : "Attach PDF"}
        </Text>
      </Pressable>

      <View style={styles.row}>
        <Text>Allow AI tag suggestions (title/abstract only)</Text>
        <Switch value={aiConsent} onValueChange={setAiConsent} />
      </View>

      <Pressable style={styles.secondaryButton} onPress={suggestTags}>
        <Text style={styles.secondaryButtonText}>Get advisory tag suggestions</Text>
      </Pressable>

      {suggestions.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Advisory suggestions</Text>
          <Text>{suggestions.join(", ")}</Text>
        </View>
      )}

      <Pressable style={styles.button} onPress={saveAll}>
        <Text style={styles.buttonText}>{saving ? "Saving…" : "Save draft"}</Text>
      </Pressable>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Preview</Text>
        <Text>Title: {draft.title || "(empty)"}</Text>
        <Text>Status: {draft.status}</Text>
        <Text>PDF digest: {draft.pdfSha256 ? "set" : "not attached"}</Text>
        <Text>Updated: {draft.updatedAt}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 8, backgroundColor: "#f8fafc" },
  banner: {
    backgroundColor: "#fef3c7",
    borderColor: "#f59e0b",
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  bannerText: { color: "#92400e" },
  label: { fontWeight: "600", marginTop: 8 },
  input: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    padding: 10,
  },
  multiline: { minHeight: 90, textAlignVertical: "top" },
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
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  card: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginTop: 12,
    gap: 4,
  },
  cardTitle: { fontWeight: "700", marginBottom: 4 },
});
