import { Image } from "expo-image";
import { Asset } from "expo-asset";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Task, getToken, photoUrl } from "../api";

type Props = {
  task: Task;
  readOnly: boolean;
  disabled: boolean;
  onAdd: (uri: string) => void;
  onDelete: (photoId: string) => void;
};

const OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  quality: 0.5,
};

export function TaskPhotos({
  task,
  readOnly,
  disabled,
  onAdd,
  onDelete,
}: Props) {
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    getToken().then(setToken);
  }, []);

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Appareil photo",
        "Autorisez l'accès à l'appareil photo dans les réglages.",
      );
      return;
    }
    try {
      const result = await ImagePicker.launchCameraAsync(OPTIONS);
      if (!result.canceled) onAdd(result.assets[0].uri);
    } catch {
      Alert.alert(
        "Appareil photo",
        "Aucun appareil photo disponible sur cet appareil.",
      );
    }
  };

  // Développement uniquement : envoie une image du projet, sans appareil photo
  const sendTestPhoto = async () => {
    const asset = await Asset.fromModule(
      require("@/assets/images/tutorial-web.png"),
    ).downloadAsync();
    if (asset.localUri) onAdd(asset.localUri);
  };

  const confirmDelete = (photoId: string) =>
    Alert.alert("Supprimer cette photo ?", undefined, [
      { text: "Annuler", style: "cancel" },
      {
        text: "Supprimer",
        style: "destructive",
        onPress: () => onDelete(photoId),
      },
    ]);

  return (
    <View style={styles.container}>
      <Text style={styles.count}>
        Photos : {task.photos.length} (minimum {task.minPhotos})
      </Text>

      <View style={styles.row}>
        {token &&
          task.photos.map((photoId) => (
            <View key={photoId}>
              <Image
                style={styles.photo}
                contentFit="cover"
                source={{
                  uri: photoUrl(photoId),
                  headers: { Authorization: `Bearer ${token}` },
                }}
              />
              {!readOnly && (
                <Pressable
                  style={styles.delete}
                  hitSlop={8}
                  disabled={disabled}
                  onPress={() => confirmDelete(photoId)}
                >
                  <Text style={styles.deleteText}>✕</Text>
                </Pressable>
              )}
            </View>
          ))}
      </View>

      {!readOnly && (
        <View style={styles.row}>
          <Pressable
            style={styles.action}
            disabled={disabled}
            onPress={takePhoto}
          >
            <Text style={styles.actionText}>Prendre une photo</Text>
          </Pressable>
          {__DEV__ && (
            <Pressable
              style={styles.action}
              disabled={disabled}
              onPress={sendTestPhoto}
            >
              <Text style={styles.actionText}>Photo de test</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8, marginTop: 6 },
  count: { color: "#94a3b8" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  photo: { width: 72, height: 72, borderRadius: 8, backgroundColor: "#334155" },
  delete: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#dc2626",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteText: { color: "#fff", fontSize: 12, fontWeight: "bold" },
  action: {
    borderWidth: 1,
    borderColor: "#60a5fa",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  actionText: { color: "#60a5fa", fontWeight: "600" },
});
