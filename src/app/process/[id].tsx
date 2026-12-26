import { Redirect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { TaskPhotos } from "../../components/task-photos";

import {
  Alert,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  addPhoto,
  deletePhoto,
  closeProcess,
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
const lacksPhotos = (task: Task) =>
  task.status === "in_progress" && task.photos.length < task.minPhotos;

export default function ProcessScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [process, setProcess] = useState<ProcessDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loggedOut, setLoggedOut] = useState(false);
  // Identifiant de la tâche en cours d'envoi, ou "close" pour la clôture
  const [pending, setPending] = useState<string | null>(null);
  const [observations, setObservations] = useState("");

  const handleError = (e: unknown) => {
    if (e instanceof UnauthorizedError) setLoggedOut(true);
    else setError(e instanceof Error ? e.message : "Erreur inconnue");
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setProcess(await getProcess(id));
    } catch (e) {
      handleError(e);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const send = async (key: string, action: () => Promise<unknown>) => {
    setPending(key);
    setError("");
    try {
      await action();
      await load();
    } catch (e) {
      handleError(e);
    } finally {
      setPending(null);
    }
  };

  const changeStatus = (task: Task) =>
    send(task.id, () => updateTask(task.id, NEXT_ACTION[task.status].status));

  const confirmClose = () =>
    Alert.alert(
      "Clôturer la procédure ?",
      "Le rapport sera envoyé et les tâches ne seront plus modifiables.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Clôturer",
          onPress: () => send("close", () => closeProcess(id, observations)),
        },
      ],
    );

  if (loggedOut) return <Redirect href="/login" />;

  const sections = (process?.storages ?? []).map((storage) => ({
    title: storage.name,
    data: storage.tasks,
  }));
  const tasks = sections.flatMap((section) => section.data);
  const isClosed = process?.status === "done";
  const canClose =
    !isClosed && tasks.length > 0 && tasks.every((t) => t.status === "done");
  const disabled = pending !== null;

  return (
    <SectionList
      sections={sections}
      keyExtractor={(task) => task.id}
      contentContainerStyle={styles.list}
      stickySectionHeadersEnabled={false}
      keyboardShouldPersistTaps="handled"
      refreshing={loading}
      onRefresh={load}
      ListHeaderComponent={
        <View style={styles.header}>
          {process && <Text style={styles.name}>{process.name}</Text>}
          {process?.description && (
            <Text style={styles.info}>{process.description}</Text>
          )}
          {isClosed && <Text style={styles.closed}>Procédure clôturée</Text>}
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
          <TaskPhotos
            task={item}
            readOnly={isClosed}
            disabled={disabled}
            onAdd={(uri) => send(item.id, () => addPhoto(item.id, uri))}
            onDelete={(photoId) => send(item.id, () => deletePhoto(photoId))}
          />
          {!isClosed && (
            <Pressable
              style={[
                styles.button,
                (disabled || lacksPhotos(item)) && styles.buttonDisabled,
              ]}
              disabled={disabled || lacksPhotos(item)}
              onPress={() => changeStatus(item)}
            >
              <Text style={styles.buttonText}>
                {pending === item.id
                  ? "Envoi…"
                  : NEXT_ACTION[item.status].label}
              </Text>
            </Pressable>
          )}
        </View>
      )}
      ListFooterComponent={
        canClose ? (
          <View style={styles.footer}>
            <Text style={styles.storage}>Clôture</Text>
            <TextInput
              style={styles.input}
              placeholder="Observations (facultatif)"
              placeholderTextColor="#94a3b8"
              multiline
              value={observations}
              onChangeText={setObservations}
            />
            <Pressable
              style={[
                styles.button,
                styles.closeButton,
                disabled && styles.buttonDisabled,
              ]}
              disabled={disabled}
              onPress={confirmClose}
            >
              <Text style={styles.buttonText}>
                {pending === "close" ? "Envoi…" : "Clôturer la procédure"}
              </Text>
            </Pressable>
          </View>
        ) : null
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16 },
  header: { gap: 6 },
  footer: { gap: 6 },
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
  closed: { color: "#4ade80", fontWeight: "600" },
  error: { color: "#f87171" },
  input: {
    backgroundColor: "#1e293b",
    color: "#fff",
    borderRadius: 10,
    padding: 14,
    minHeight: 100,
    textAlignVertical: "top",
  },
  button: {
    backgroundColor: "#2563eb",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
    marginTop: 6,
  },
  closeButton: { backgroundColor: "#15803d" },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: "#fff", fontWeight: "600" },
});
