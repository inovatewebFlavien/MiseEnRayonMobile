import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#0f172a" },
          headerTintColor: "#fff",
          contentStyle: { backgroundColor: "#0f172a" },
        }}
      >
        <Stack.Screen name="index" options={{ title: "Mes procédures" }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="process/[id]" options={{ title: "Procédure" }} />
      </Stack>
    </>
  );
}
