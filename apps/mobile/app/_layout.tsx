import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack>
        <Stack.Screen name="index" options={{ title: "e-Innovation" }} />
        <Stack.Screen name="verify" options={{ title: "Verify Identity" }} />
        <Stack.Screen name="draft" options={{ title: "Research Draft" }} />
        <Stack.Screen name="submission" options={{ title: "Freeze & Invite" }} />
        <Stack.Screen name="consent" options={{ title: "Co-author Consent" }} />
        <Stack.Screen name="outreach-mobile" options={{ title: "Outreach" }} />
        <Stack.Screen name="demo" options={{ title: "Demo Fixtures" }} />
      </Stack>
    </>
  );
}
