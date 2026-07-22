import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

const WALKTHROUGH_URL = "http://localhost:5173/demo/walkthrough";

export default function DemoWalkthroughScreen() {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.banner}>
        <Text style={styles.bannerText}>
          DEMO SIMULATION — not live eGov data
        </Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.title}>Demo Walkthrough</Text>
        <Text style={styles.body}>
          The full 8-step story runs in the web portal. Tap below to open it in your
          browser (start the demo with npm run demo on your machine).
        </Text>
        <Pressable
          style={styles.button}
          onPress={() => Linking.openURL(WALKTHROUGH_URL)}
        >
          <Text style={styles.buttonText}>Open web walkthrough</Text>
        </Pressable>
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
  bannerText: { color: "#92400e", fontWeight: "700", textAlign: "center" },
  card: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  title: { fontWeight: "700", fontSize: 18, marginBottom: 8 },
  body: { marginBottom: 16, lineHeight: 22 },
  button: {
    backgroundColor: "#1d4ed8",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
  },
  buttonText: { color: "white", fontWeight: "600" },
});
