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

let nextId = 1;
const tasks: Map<number, RegistrationTask> = new Map();
const taskLogs: Map<number, string[]> = new Map();
const cancelledTasks: Set<number> = new Set();

export function createTask(data: {
  website: Website;
  scheduledTime: string;
  dharmaJayaData?: DharmaJayaData;
  pasarJayaData?: PasarJayaData;
}): RegistrationTask {
  const id = nextId++;
  const now = new Date().toISOString();
  const task: RegistrationTask = {
    id,
    website: data.website,
    scheduledTime: data.scheduledTime,
    status: "pending",
    createdAt: now,
    updatedAt: now,
    result: null,
    qrScreenshot: null,
    dharmaJayaData: data.dharmaJayaData ?? null,
    pasarJayaData: data.pasarJayaData ?? null,
  };
  tasks.set(id, task);
  taskLogs.set(id, []);
  return task;
}

export function getTask(id: number): RegistrationTask | undefined {
  return tasks.get(id);
}

export function getAllTasks(): RegistrationTask[] {
  return Array.from(tasks.values()).sort((a, b) => b.id - a.id);
}

export function updateTask(id: number, updates: Partial<RegistrationTask>): RegistrationTask | undefined {
  const task = tasks.get(id);
  if (!task) return undefined;
  const updated = { ...task, ...updates, updatedAt: new Date().toISOString() };
  tasks.set(id, updated);
  return updated;
}

export function deleteTask(id: number): boolean {
  cancelledTasks.add(id);
  return tasks.delete(id);
}

export function cancelTask(id: number): RegistrationTask | undefined {
  cancelledTasks.add(id);
  return updateTask(id, { status: "cancelled" });
}

export function isCancelled(id: number): boolean {
  return cancelledTasks.has(id);
}

export function addLog(id: number, message: string): void {
  const logs = taskLogs.get(id) ?? [];
  const timestamp = new Date().toLocaleTimeString("id-ID", { hour12: false });
  logs.push(`[${timestamp}] ${message}`);
  taskLogs.set(id, logs);
}

export function getLogs(id: number): string[] {
  return taskLogs.get(id) ?? [];
}
