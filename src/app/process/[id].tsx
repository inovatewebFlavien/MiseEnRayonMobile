import { Redirect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, SectionList, StyleSheet, Text, View } from "react-native";
import {
  getProcess,
  ProcessDetail,
  Task,
  UnauthorizedError,
  updateTask,
} from "../../api";

const TASK_LABELS: Record<Task["status"], string> = {
  todo: "À faire",
  in_progress: "En cours",
  done: "Terminée",
};

const NEXT_ACTION = {
  todo: { label: "Démarrer", status: "in_progress" },
  in_progress: { label: "Terminer", status: "done" },
  done: { label: "Rouvrir", status: "in_progress" },
} as const;

const formatDate = (date: string) => date.split("-").reverse().join("/");

export default function ProcessScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [process, setProcess] = useState<ProcessDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loggedOut, setLoggedOut] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setProcess(await getProcess(id));
    } catch (e) {
      if (e instanceof UnauthorizedError) setLoggedOut(true);
      else setError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }, [id]);

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const changeStatus = async (task: Task) => {
    setUpdatingId(task.id);
    setError("");
    try {
      await updateTask(task.id, NEXT_ACTION[task.status].status);
      await load();
    } catch (e) {
      if (e instanceof UnauthorizedError) setLoggedOut(true);
      else setError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setUpdatingId(null);
    }
  };

  useEffect(() => {
    load();
  }, [load]);

  if (loggedOut) return <Redirect href="/login" />;

  const sections = (process?.storages ?? []).map((storage) => ({
    title: storage.name,
    data: storage.tasks,
  }));

  return (
    <SectionList
      sections={sections}
      keyExtractor={(task) => task.id}
      contentContainerStyle={styles.list}
      stickySectionHeadersEnabled={false}
      refreshing={loading}
      onRefresh={load}
      ListHeaderComponent={
        <View style={styles.header}>
          {process && <Text style={styles.name}>{process.name}</Text>}
          {process?.description && (
            <Text style={styles.info}>{process.description}</Text>
          )}
          {error !== "" && <Text style={styles.error}>{error}</Text>}
        </View>
      }
      renderSectionHeader={({ section }) => (
        <Text style={styles.storage}>{section.title}</Text>
      )}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <Text style={styles.task}>{item.title}</Text>
          {item.description && (
            <Text style={styles.info}>{item.description}</Text>
          )}
          <Text style={styles.info}>
            {TASK_LABELS[item.status]}
            {item.dueDate && ` · Échéance : ${formatDate(item.dueDate)}`}
          </Text>
          <Pressable
            style={[
              styles.button,
              updatingId !== null && styles.buttonDisabled,
            ]}
            disabled={updatingId !== null}
            onPress={() => changeStatus(item)}
          >
            <Text style={styles.buttonText}>
              {updatingId === item.id
                ? "Envoi…"
                : NEXT_ACTION[item.status].label}
            </Text>
          </Pressable>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16 },
  header: { gap: 6 },
  name: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  storage: {
    color: "#60a5fa",
    fontSize: 16,
    fontWeight: "600",
    marginTop: 24,
    marginBottom: 8,
  },
  card: {
    backgroundColor: "#1e293b",
    borderRadius: 10,
    padding: 16,
    gap: 6,
    marginBottom: 12,
  },
  task: { color: "#fff", fontSize: 16, fontWeight: "600" },
  info: { color: "#94a3b8" },
  error: { color: "#f87171" },
  button: {
    backgroundColor: "#2563eb",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
    marginTop: 6,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: "#fff", fontWeight: "600" },
});
