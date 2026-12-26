import { File } from "expo-file-system";
import * as SecureStore from "expo-secure-store";
import { API_URL } from "./config";

const TOKEN_KEY = "auth_token";

export async function login(email: string, password: string): Promise<void> {
  const response = await fetch(`${API_URL}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    throw new Error("Identifiants incorrects");
  }

  const data = await response.json();
  await SecureStore.setItemAsync(TOKEN_KEY, data.token);
}

export async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function logout(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export type Process = {
  id: string;
  name: string;
  description: string | null;
  status: "pending" | "in_progress" | "done";
  tasksTotal: number;
  tasksDone: number;
};

export class UnauthorizedError extends Error {}

export type Task = {
  id: string;
  title: string;
  description: string | null;
  status: "todo" | "in_progress" | "done";
  dueDate: string | null;
  completionNote: string | null;
  minPhotos: number;
  photos: string[];
};

export type ProcessDetail = {
  id: string;
  name: string;
  description: string | null;
  status: Process["status"];
  storages: { id: string; name: string; tasks: Task[] }[];
};

async function apiRequest<T>(
  path: string,
  method: "GET" | "PATCH" | "POST" | "DELETE" = "GET",
  body?: object,
): Promise<T> {
  const token = await getToken();
  if (!token) throw new UnauthorizedError("Non connecté");

  const isForm = body instanceof FormData;
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(isForm ? {} : { "Content-Type": "application/json" }),
    },
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401) {
    await logout();
    throw new UnauthorizedError("Session expirée");
  }
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.message ?? `Erreur du serveur (${response.status})`);
  }

  return response.json();
}

export const getMyProcesses = () => apiRequest<Process[]>("/api/me/processes");

export const getProcess = (id: string) =>
  apiRequest<ProcessDetail>(`/api/me/processes/${id}`);

export const updateTask = (id: string, status: "in_progress" | "done") =>
  apiRequest<Pick<Task, "id" | "status" | "completionNote">>(
    `/api/me/tasks/${id}`,
    "PATCH",
    { status },
  );

export const closeProcess = (id: string, content: string) =>
  apiRequest<{
    id: string;
    status: Process["status"];
    reportReference: string;
  }>(`/api/me/processes/${id}/close`, "POST", { content });

export const photoUrl = (id: string) => `${API_URL}/api/me/photos/${id}`;

export const addPhoto = (taskId: string, uri: string) => {
  const form = new FormData();
  form.append("photo", new File(uri));
  return apiRequest<{ id: string }>(
    `/api/me/tasks/${taskId}/photos`,
    "POST",
    form,
  );
};

export const deletePhoto = (id: string) =>
  apiRequest<{ deleted: boolean }>(`/api/me/photos/${id}`, "DELETE");
