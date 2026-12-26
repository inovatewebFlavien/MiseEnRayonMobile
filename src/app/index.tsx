import { Redirect, Stack, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text } from "react-native";
import { getMyProcesses, logout, Process, UnauthorizedError } from "../api";

const STATUS_LABELS: Record<Process["status"], string> = {
  pending: "À faire",
  in_progress: "En cours",
  done: "Terminée",
};

export default function ProcessesScreen() {
  const router = useRouter();
  const [processes, setProcesses] = useState<Process[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loggedOut, setLoggedOut] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setProcesses(await getMyProcesses());
    } catch (e) {
      if (e instanceof UnauthorizedError) setLoggedOut(true);
      else setError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const handleLogout = async () => {
    await logout();
    setLoggedOut(true);
  };

  if (loggedOut) return <Redirect href="/login" />;

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Text style={styles.logout} onPress={handleLogout}>
              Déconnexion
            </Text>
          ),
        }}
      />
      <FlatList
        data={processes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshing={loading}
        onRefresh={load}
        ListEmptyComponent={
          loading ? null : (
            <Text style={styles.message}>
              {error || "Aucune procédure assignée"}
            </Text>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() =>
              router.push({
                pathname: "/process/[id]",
                params: { id: item.id },
              })
            }
          >
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.info}>
              {STATUS_LABELS[item.status]} · {item.tasksDone}/{item.tasksTotal}{" "}
              tâches
            </Text>
          </Pressable>
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  card: { backgroundColor: "#1e293b", borderRadius: 10, padding: 16, gap: 6 },
  name: { color: "#fff", fontSize: 16, fontWeight: "600" },
  info: { color: "#94a3b8" },
  message: { color: "#94a3b8", textAlign: "center", marginTop: 32 },
  logout: { color: "#60a5fa" },
});
