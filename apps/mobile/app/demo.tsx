import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { apiGet } from "../src/lib/api";

export default function DemoScreen() {
  const [consent, setConsent] = useState<unknown>(null);
  const [matches, setMatches] = useState<unknown>(null);

  useEffect(() => {
    apiGet("/demo/consent/package").then(setConsent).catch(() => undefined);
    apiGet("/demo/ereport/matches").then(setMatches).catch(() => undefined);
  }, []);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.banner}>
        <Text style={styles.bannerText}>
          Demo data — Phases 3+ use local-only fixtures (no blockchain).
        </Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.title}>Consent package fixture</Text>
        <Text>{JSON.stringify(consent, null, 2)}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.title}>eReport match fixture</Text>
        <Text>{JSON.stringify(matches, null, 2)}</Text>
      </View>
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
  bannerText: { color: "#92400e", fontWeight: "600" },
  card: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  title: { fontWeight: "700", marginBottom: 8 },
});
