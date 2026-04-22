export type Website = "dharma_jaya" | "pasar_jaya";
export type TaskStatus = "pending" | "running" | "success" | "failed" | "cancelled";

export interface DharmaJayaData {
  jenisKartu: string;
  nomorKartu: string;
  nik: string;
  nomorKK: string;
  lokasiPengambilan: string;
}

export interface PasarJayaData {
  nama: string;
  nomorKJP: string;
  nik: string;
  nomorKK: string;
  ttl: string;
  wilayahPengambilan: string;
  lokasiPengambilan: string;
}

export interface RegistrationTask {
  id: number;
  website: Website;
  scheduledTime: string;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
  result: string | null;
  qrScreenshot: string | null;
  dharmaJayaData: DharmaJayaData | null;
  pasarJayaData: PasarJayaData | null;
}

export interface TaskLogs {
  taskId: number;
  logs: string[];
}

const BASE = "/api";

export async function scheduleRegistration(data: {
  website: Website;
  scheduledTime: string;
  dharmaJayaData?: DharmaJayaData;
  pasarJayaData?: PasarJayaData;
}): Promise<RegistrationTask> {
  const res = await fetch(`${BASE}/bot/schedule`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Gagal membuat task");
  }
  return res.json();
}

export async function listTasks(): Promise<RegistrationTask[]> {
  const res = await fetch(`${BASE}/bot/tasks`);
  if (!res.ok) throw new Error("Gagal memuat tasks");
  return res.json();
}

export async function getTask(id: number): Promise<RegistrationTask> {
  const res = await fetch(`${BASE}/bot/tasks/${id}`);
  if (!res.ok) throw new Error("Task tidak ditemukan");
  return res.json();
}

export async function cancelTask(id: number): Promise<RegistrationTask> {
  const res = await fetch(`${BASE}/bot/tasks/${id}/cancel`, { method: "POST" });
  if (!res.ok) throw new Error("Gagal membatalkan task");
  return res.json();
}

export async function deleteTask(id: number): Promise<void> {
  const res = await fetch(`${BASE}/bot/tasks/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Gagal menghapus task");
}

export async function getTaskLogs(id: number): Promise<TaskLogs> {
  const res = await fetch(`${BASE}/bot/tasks/${id}/logs`);
  if (!res.ok) throw new Error("Gagal memuat logs");
  return res.json();
}

export function formatStatus(status: TaskStatus): string {
  const map: Record<TaskStatus, string> = {
    pending: "Menunggu",
    running: "Sedang Proses",
    success: "Berhasil",
    failed: "Gagal",
    cancelled: "Dibatalkan",
  };
  return map[status] || status;
}

export function getStatusColor(status: TaskStatus): string {
  const map: Record<TaskStatus, string> = {
    pending: "text-yellow-600 bg-yellow-50 border-yellow-200",
    running: "text-blue-600 bg-blue-50 border-blue-200",
    success: "text-green-600 bg-green-50 border-green-200",
    failed: "text-red-600 bg-red-50 border-red-200",
    cancelled: "text-gray-600 bg-gray-50 border-gray-200",
  };
  return map[status] || "";
}
