import { Router, type IRouter } from "express";
import {
  createTask,
  getTask,
  getAllTasks,
  deleteTask,
  cancelTask,
  getLogs,
  type DharmaJayaData,
  type PasarJayaData,
  type Website,
} from "../../lib/taskStore";
import { scheduleTask } from "../../lib/botRunner";
import { logger } from "../../lib/logger";

const router: IRouter = Router();

// POST /bot/schedule - Create and schedule a new bot task
router.post("/bot/schedule", async (req, res): Promise<void> => {
  const { website, scheduledTime, dharmaJayaData, pasarJayaData } = req.body;

  if (!website || !scheduledTime) {
    res.status(400).json({ error: "website dan scheduledTime wajib diisi" });
    return;
  }

  if (!["dharma_jaya", "pasar_jaya"].includes(website)) {
    res.status(400).json({ error: "website harus 'dharma_jaya' atau 'pasar_jaya'" });
    return;
  }

  if (website === "dharma_jaya" && !dharmaJayaData) {
    res.status(400).json({ error: "dharmaJayaData wajib diisi untuk website Dharma Jaya" });
    return;
  }

  if (website === "pasar_jaya" && !pasarJayaData) {
    res.status(400).json({ error: "pasarJayaData wajib diisi untuk website Pasar Jaya" });
    return;
  }

  const task = createTask({
    website: website as Website,
    scheduledTime,
    dharmaJayaData: website === "dharma_jaya" ? (dharmaJayaData as DharmaJayaData) : undefined,
    pasarJayaData: website === "pasar_jaya" ? (pasarJayaData as PasarJayaData) : undefined,
  });

  req.log.info({ taskId: task.id, website, scheduledTime }, "Bot task created");

  // Schedule the task (non-blocking)
  scheduleTask(task).catch((err) => {
    logger.error({ err, taskId: task.id }, "Error scheduling task");
  });

  res.status(201).json(task);
});

// GET /bot/tasks - List all tasks
router.get("/bot/tasks", async (_req, res): Promise<void> => {
  const tasks = getAllTasks();
  res.json(tasks);
});

// GET /bot/tasks/:id - Get task by ID
router.get("/bot/tasks/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  if (isNaN(id)) {
    res.status(400).json({ error: "ID tidak valid" });
    return;
  }

  const task = getTask(id);
  if (!task) {
    res.status(404).json({ error: "Task tidak ditemukan" });
    return;
  }

  res.json(task);
});

// DELETE /bot/tasks/:id - Delete a task
router.delete("/bot/tasks/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  if (isNaN(id)) {
    res.status(400).json({ error: "ID tidak valid" });
    return;
  }

  const deleted = deleteTask(id);
  if (!deleted) {
    res.status(404).json({ error: "Task tidak ditemukan" });
    return;
  }

  res.sendStatus(204);
});

// POST /bot/tasks/:id/cancel - Cancel a task
router.post("/bot/tasks/:id/cancel", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  if (isNaN(id)) {
    res.status(400).json({ error: "ID tidak valid" });
    return;
  }

  const task = cancelTask(id);
  if (!task) {
    res.status(404).json({ error: "Task tidak ditemukan" });
    return;
  }

  res.json(task);
});

// GET /bot/tasks/:id/logs - Get task logs
router.get("/bot/tasks/:id/logs", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  if (isNaN(id)) {
    res.status(400).json({ error: "ID tidak valid" });
    return;
  }

  const task = getTask(id);
  if (!task) {
    res.status(404).json({ error: "Task tidak ditemukan" });
    return;
  }

  const logs = getLogs(id);
  res.json({ taskId: id, logs });
});

export default router;
