import { chromium } from "playwright";
import { logger } from "./logger";
import { solveCaptcha } from "./captchaSolver";
import {
  RegistrationTask,
  addLog,
  updateTask,
  isCancelled,
} from "./taskStore";

async function runDharmaJayaBot(task: RegistrationTask): Promise<string> {
  const data = task.dharmaJayaData!;
  const taskId = task.id;

  addLog(taskId, "Memulai bot Dharma Jaya...");
  addLog(taskId, "Membuka browser headless...");

  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  try {
    const context = await browser.newContext({
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      viewport: { width: 1280, height: 720 },
    });

    const page = await context.newPage();

    addLog(taskId, "Mengakses website https://antreanpangsub.dharmajaya.co.id");
    await page.goto("https://antreanpangsub.dharmajaya.co.id", {
      waitUntil: "networkidle",
      timeout: 30000,
    });

    if (isCancelled(taskId)) {
      addLog(taskId, "Task dibatalkan oleh pengguna.");
      return "cancelled";
    }

    addLog(taskId, "Halaman berhasil dimuat.");
    addLog(taskId, "Mencari form pendaftaran...");

    await page.waitForTimeout(1000);

    const pageContent = await page.content();
    logger.info({ taskId, urlFinal: page.url() }, "Page loaded for Dharma Jaya");

    // Try to find and fill form fields
    // Jenis Kartu
    try {
      addLog(taskId, `Memilih jenis kartu: ${data.jenisKartu}`);
      const jenisKartuSelectors = [
        'select[name*="jenis"]',
        'select[name*="kartu"]',
        'select[id*="jenis"]',
        'select[id*="kartu"]',
        "select:first-of-type",
      ];

      for (const selector of jenisKartuSelectors) {
        const el = page.locator(selector).first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
          await el.selectOption({ label: data.jenisKartu });
          addLog(taskId, `Jenis kartu dipilih: ${data.jenisKartu}`);
          break;
        }
      }
    } catch (err) {
      addLog(taskId, `Catatan: Tidak dapat memilih jenis kartu otomatis.`);
    }

    if (isCancelled(taskId)) return "cancelled";

    // Nomor Kartu / KJP
    try {
      addLog(taskId, `Mengisi nomor kartu: ${data.nomorKartu}`);
      const nomorKartuSelectors = [
        'input[name*="kartu"]',
        'input[name*="kjp"]',
        'input[id*="kartu"]',
        'input[id*="kjp"]',
        'input[placeholder*="kartu"]',
        'input[placeholder*="KJP"]',
      ];
      for (const selector of nomorKartuSelectors) {
        const el = page.locator(selector).first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
          await el.fill(data.nomorKartu);
          addLog(taskId, "Nomor kartu berhasil diisi.");
          break;
        }
      }
    } catch (err) {
      addLog(taskId, "Catatan: Tidak dapat mengisi nomor kartu.");
    }

    // NIK
    try {
      addLog(taskId, `Mengisi NIK: ${data.nik}`);
      const nikSelectors = [
        'input[name*="nik"]',
        'input[name*="ktp"]',
        'input[id*="nik"]',
        'input[id*="ktp"]',
        'input[placeholder*="NIK"]',
        'input[placeholder*="KTP"]',
      ];
      for (const selector of nikSelectors) {
        const el = page.locator(selector).first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
          await el.fill(data.nik);
          addLog(taskId, "NIK berhasil diisi.");
          break;
        }
      }
    } catch (err) {
      addLog(taskId, "Catatan: Tidak dapat mengisi NIK.");
    }

    // Nomor KK
    try {
      addLog(taskId, `Mengisi Nomor KK: ${data.nomorKK}`);
      const kkSelectors = [
        'input[name*="kk"]',
        'input[name*="keluarga"]',
        'input[id*="kk"]',
        'input[id*="keluarga"]',
        'input[placeholder*="KK"]',
        'input[placeholder*="Keluarga"]',
      ];
      for (const selector of kkSelectors) {
        const el = page.locator(selector).first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
          await el.fill(data.nomorKK);
          addLog(taskId, "Nomor KK berhasil diisi.");
          break;
        }
      }
    } catch (err) {
      addLog(taskId, "Catatan: Tidak dapat mengisi Nomor KK.");
    }

    // Lokasi Pengambilan
    try {
      addLog(taskId, `Memilih lokasi pengambilan: ${data.lokasiPengambilan}`);
      const lokasiSelectors = [
        'select[name*="lokasi"]',
        'select[name*="pengambilan"]',
        'select[id*="lokasi"]',
        'select[id*="pengambilan"]',
      ];
      for (const selector of lokasiSelectors) {
        const el = page.locator(selector).first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
          try {
            await el.selectOption({ label: data.lokasiPengambilan });
          } catch {
            await el.selectOption({ value: data.lokasiPengambilan });
          }
          addLog(taskId, "Lokasi pengambilan berhasil dipilih.");
          break;
        }
      }
    } catch (err) {
      addLog(taskId, "Catatan: Tidak dapat memilih lokasi pengambilan.");
    }

    if (isCancelled(taskId)) return "cancelled";

    // Submit form
    try {
      addLog(taskId, "Mencari tombol submit...");
      const submitSelectors = [
        'button[type="submit"]',
        'input[type="submit"]',
        "button:has-text('Daftar')",
        "button:has-text('Submit')",
        "button:has-text('Kirim')",
        "button:has-text('Simpan')",
      ];
      for (const selector of submitSelectors) {
        const el = page.locator(selector).first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
          addLog(taskId, "Menekan tombol daftar...");
          await el.click();
          await page.waitForTimeout(3000);
          addLog(taskId, "Form berhasil disubmit!");
          break;
        }
      }
    } catch (err) {
      addLog(taskId, "Catatan: Tidak dapat menemukan tombol submit.");
    }

    const finalUrl = page.url();
    const finalContent = await page.content();

    const successIndicators = [
      "berhasil",
      "sukses",
      "success",
      "terdaftar",
      "registered",
      "thank",
      "terima kasih",
    ];
    const isSuccess = successIndicators.some(
      (s) =>
        finalContent.toLowerCase().includes(s) ||
        finalUrl.toLowerCase().includes(s)
    );

    if (isSuccess) {
      addLog(taskId, "Pendaftaran Dharma Jaya BERHASIL!");
      return "Pendaftaran Dharma Jaya berhasil";
    } else {
      addLog(taskId, "Proses pendaftaran selesai. Silakan cek status di website.");
      return "Proses selesai - cek website untuk konfirmasi";
    }
  } finally {
    await browser.close();
    addLog(taskId, "Browser ditutup.");
  }
}

async function runPasarJayaBot(task: RegistrationTask): Promise<string> {
  const data = task.pasarJayaData!;
  const taskId = task.id;

  addLog(taskId, "Memulai bot Pasar Jaya...");
  addLog(taskId, "Membuka browser headless...");

  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  try {
    const context = await browser.newContext({
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      viewport: { width: 1280, height: 720 },
    });

    const page = await context.newPage();

    addLog(taskId, "Mengakses website https://antrianpanganbersubsidi.pasarjaya.co.id");
    await page.goto("https://antrianpanganbersubsidi.pasarjaya.co.id", {
      waitUntil: "networkidle",
      timeout: 30000,
    });

    if (isCancelled(taskId)) {
      addLog(taskId, "Task dibatalkan oleh pengguna.");
      return "cancelled";
    }

    addLog(taskId, "Halaman berhasil dimuat.");
    await page.waitForTimeout(1000);

    // Nama
    try {
      addLog(taskId, `Mengisi nama: ${data.nama}`);
      const namaSelectors = [
        'input[name*="nama"]',
        'input[name*="name"]',
        'input[id*="nama"]',
        'input[id*="name"]',
        'input[placeholder*="nama"]',
        'input[placeholder*="Nama"]',
      ];
      for (const selector of namaSelectors) {
        const el = page.locator(selector).first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
          await el.fill(data.nama);
          addLog(taskId, "Nama berhasil diisi.");
          break;
        }
      }
    } catch (err) {
      addLog(taskId, "Catatan: Tidak dapat mengisi nama.");
    }

    // Nomor KJP
    try {
      addLog(taskId, `Mengisi nomor KJP: ${data.nomorKJP}`);
      const kjpSelectors = [
        'input[name*="kjp"]',
        'input[name*="kartu"]',
        'input[id*="kjp"]',
        'input[id*="kartu"]',
        'input[placeholder*="KJP"]',
      ];
      for (const selector of kjpSelectors) {
        const el = page.locator(selector).first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
          await el.fill(data.nomorKJP);
          addLog(taskId, "Nomor KJP berhasil diisi.");
          break;
        }
      }
    } catch (err) {
      addLog(taskId, "Catatan: Tidak dapat mengisi nomor KJP.");
    }

    // NIK
    try {
      addLog(taskId, `Mengisi NIK: ${data.nik}`);
      const nikSelectors = [
        'input[name*="nik"]',
        'input[name*="ktp"]',
        'input[id*="nik"]',
        'input[id*="ktp"]',
        'input[placeholder*="NIK"]',
      ];
      for (const selector of nikSelectors) {
        const el = page.locator(selector).first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
          await el.fill(data.nik);
          addLog(taskId, "NIK berhasil diisi.");
          break;
        }
      }
    } catch (err) {
      addLog(taskId, "Catatan: Tidak dapat mengisi NIK.");
    }

    // Nomor KK
    try {
      addLog(taskId, `Mengisi Nomor KK: ${data.nomorKK}`);
      const kkSelectors = [
        'input[name*="kk"]',
        'input[name*="keluarga"]',
        'input[id*="kk"]',
        'input[placeholder*="KK"]',
      ];
      for (const selector of kkSelectors) {
        const el = page.locator(selector).first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
          await el.fill(data.nomorKK);
          addLog(taskId, "Nomor KK berhasil diisi.");
          break;
        }
      }
    } catch (err) {
      addLog(taskId, "Catatan: Tidak dapat mengisi Nomor KK.");
    }

    // TTL
    try {
      addLog(taskId, `Mengisi TTL: ${data.ttl}`);
      const ttlSelectors = [
        'input[name*="ttl"]',
        'input[name*="lahir"]',
        'input[name*="tanggal"]',
        'input[id*="ttl"]',
        'input[id*="lahir"]',
        'input[placeholder*="TTL"]',
        'input[placeholder*="lahir"]',
      ];
      for (const selector of ttlSelectors) {
        const el = page.locator(selector).first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
          await el.fill(data.ttl);
          addLog(taskId, "TTL berhasil diisi.");
          break;
        }
      }
    } catch (err) {
      addLog(taskId, "Catatan: Tidak dapat mengisi TTL.");
    }

    // Wilayah Pengambilan
    try {
      addLog(taskId, `Memilih wilayah: ${data.wilayahPengambilan}`);
      const wilayahSelectors = [
        'select[name*="wilayah"]',
        'select[name*="kota"]',
        'select[id*="wilayah"]',
        'select[id*="kota"]',
      ];
      for (const selector of wilayahSelectors) {
        const el = page.locator(selector).first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
          try {
            await el.selectOption({ label: data.wilayahPengambilan });
          } catch {
            await el.selectOption({ value: data.wilayahPengambilan });
          }
          addLog(taskId, "Wilayah berhasil dipilih.");
          break;
        }
      }
    } catch (err) {
      addLog(taskId, "Catatan: Tidak dapat memilih wilayah.");
    }

    // Lokasi Pengambilan
    try {
      addLog(taskId, `Memilih lokasi: ${data.lokasiPengambilan}`);
      const lokasiSelectors = [
        'select[name*="lokasi"]',
        'select[name*="pengambilan"]',
        'select[id*="lokasi"]',
        'select[id*="pengambilan"]',
      ];
      for (const selector of lokasiSelectors) {
        const el = page.locator(selector).first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
          try {
            await el.selectOption({ label: data.lokasiPengambilan });
          } catch {
            await el.selectOption({ value: data.lokasiPengambilan });
          }
          addLog(taskId, "Lokasi berhasil dipilih.");
          break;
        }
      }
    } catch (err) {
      addLog(taskId, "Catatan: Tidak dapat memilih lokasi.");
    }

    if (isCancelled(taskId)) return "cancelled";

    // Solve CAPTCHA
    try {
      addLog(taskId, "Mencari captcha...");
      const captchaSelectors = [
        'img[src*="captcha"]',
        'img[alt*="captcha"]',
        'img[id*="captcha"]',
        ".captcha img",
        "#captcha img",
      ];

      let captchaSolved = false;
      for (const selector of captchaSelectors) {
        const captchaImg = page.locator(selector).first();
        if (await captchaImg.isVisible({ timeout: 2000 }).catch(() => false)) {
          addLog(taskId, "Captcha ditemukan! Membaca captcha dengan AI...");
          const imgBuffer = await captchaImg.screenshot();
          const base64 = imgBuffer.toString("base64");
          const captchaText = await solveCaptcha(base64);
          addLog(taskId, `AI membaca captcha: "${captchaText}"`);

          // Fill captcha input
          const captchaInputSelectors = [
            'input[name*="captcha"]',
            'input[id*="captcha"]',
            'input[placeholder*="captcha"]',
            'input[placeholder*="Captcha"]',
          ];
          for (const inputSel of captchaInputSelectors) {
            const input = page.locator(inputSel).first();
            if (await input.isVisible({ timeout: 1000 }).catch(() => false)) {
              await input.fill(captchaText);
              addLog(taskId, "Captcha berhasil diisi!");
              captchaSolved = true;
              break;
            }
          }
          break;
        }
      }

      if (!captchaSolved) {
        addLog(taskId, "Catatan: Captcha tidak ditemukan atau tidak berhasil diselesaikan.");
      }
    } catch (err) {
      addLog(taskId, "Catatan: Error saat menyelesaikan captcha.");
    }

    // Check and click disclaimer
    try {
      addLog(taskId, "Mencari checkbox disclaimer/persetujuan...");
      const checkboxSelectors = [
        'input[type="checkbox"][name*="agree"]',
        'input[type="checkbox"][name*="setuju"]',
        'input[type="checkbox"][name*="disclaimer"]',
        'input[type="checkbox"][id*="agree"]',
        'input[type="checkbox"][id*="disclaimer"]',
        'input[type="checkbox"]:first-of-type',
      ];
      for (const selector of checkboxSelectors) {
        const checkbox = page.locator(selector).first();
        if (await checkbox.isVisible({ timeout: 2000 }).catch(() => false)) {
          const checked = await checkbox.isChecked();
          if (!checked) {
            await checkbox.check();
            addLog(taskId, "Disclaimer/persetujuan berhasil diceklis!");
          } else {
            addLog(taskId, "Disclaimer sudah diceklis.");
          }
          break;
        }
      }
    } catch (err) {
      addLog(taskId, "Catatan: Tidak dapat menemukan checkbox disclaimer.");
    }

    if (isCancelled(taskId)) return "cancelled";

    // Submit form
    try {
      addLog(taskId, "Mencari tombol submit...");
      const submitSelectors = [
        'button[type="submit"]',
        'input[type="submit"]',
        "button:has-text('Daftar')",
        "button:has-text('Submit')",
        "button:has-text('Kirim')",
        "button:has-text('Simpan')",
        "button:has-text('Selanjutnya')",
      ];
      for (const selector of submitSelectors) {
        const el = page.locator(selector).first();
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
          addLog(taskId, "Menekan tombol daftar...");
          await el.click();
          await page.waitForTimeout(3000);
          addLog(taskId, "Form berhasil disubmit!");
          break;
        }
      }
    } catch (err) {
      addLog(taskId, "Catatan: Tidak dapat menemukan tombol submit.");
    }

    const finalContent = await page.content();
    const successIndicators = [
      "berhasil",
      "sukses",
      "success",
      "terdaftar",
      "registered",
      "thank",
      "terima kasih",
    ];
    const isSuccess = successIndicators.some((s) =>
      finalContent.toLowerCase().includes(s)
    );

    if (isSuccess) {
      addLog(taskId, "Pendaftaran Pasar Jaya BERHASIL!");
      return "Pendaftaran Pasar Jaya berhasil";
    } else {
      addLog(taskId, "Proses pendaftaran selesai. Silakan cek status di website.");
      return "Proses selesai - cek website untuk konfirmasi";
    }
  } finally {
    await browser.close();
    addLog(taskId, "Browser ditutup.");
  }
}

const PASAR_JAYA_MAX_RETRY_MS = 30 * 60 * 1000; // 30 menit
const PASAR_JAYA_RETRY_INTERVAL_MS = 30 * 1000; // coba ulang tiap 30 detik

export async function executeTask(task: RegistrationTask): Promise<void> {
  const taskId = task.id;

  try {
    updateTask(taskId, { status: "running" });
    addLog(taskId, `Memulai eksekusi task #${taskId}`);
    addLog(taskId, `Target website: ${task.website === "dharma_jaya" ? "Dharma Jaya" : "Pasar Jaya"}`);

    if (task.website === "dharma_jaya") {
      const result = await runDharmaJayaBot(task);
      if (result === "cancelled") {
        updateTask(taskId, { status: "cancelled", result: "Dibatalkan" });
      } else {
        updateTask(taskId, { status: "success", result });
      }
      return;
    }

    // Pasar Jaya: retry hingga 30 menit jika terjadi error/delay
    const startTime = Date.now();
    let attempt = 0;

    while (true) {
      if (isCancelled(taskId)) {
        updateTask(taskId, { status: "cancelled", result: "Dibatalkan" });
        return;
      }

      attempt++;
      const elapsed = Date.now() - startTime;
      const elapsedMenit = Math.floor(elapsed / 60000);

      if (attempt > 1) {
        addLog(taskId, `--- Percobaan ke-${attempt} (sudah ${elapsedMenit} menit berlalu) ---`);
      }

      try {
        const result = await runPasarJayaBot(task);
        if (result === "cancelled") {
          updateTask(taskId, { status: "cancelled", result: "Dibatalkan" });
        } else {
          updateTask(taskId, { status: "success", result });
        }
        return;
      } catch (err: any) {
        const errMsg = err?.message ?? String(err);
        const elapsed2 = Date.now() - startTime;

        if (elapsed2 >= PASAR_JAYA_MAX_RETRY_MS) {
          // Sudah 30 menit, menyerah
          addLog(taskId, `ERROR: ${errMsg}`);
          addLog(taskId, `Bot telah mencoba selama 30 menit. Pendaftaran dinyatakan GAGAL.`);
          updateTask(taskId, { status: "failed", result: `Gagal setelah 30 menit mencoba: ${errMsg}` });
          logger.error({ err, taskId }, "Pasar Jaya task failed after 30 min");
          return;
        }

        // Masih dalam 30 menit, coba ulang
        const sisaMenit = Math.floor((PASAR_JAYA_MAX_RETRY_MS - elapsed2) / 60000);
        addLog(taskId, `Koneksi/proses gagal: ${errMsg}`);
        addLog(taskId, `Website mungkin sedang delay. Mencoba ulang dalam 30 detik... (sisa waktu ~${sisaMenit} menit)`);
        logger.warn({ err, taskId, attempt }, "Pasar Jaya attempt failed, retrying");

        // Tunggu 30 detik sebelum coba ulang, sambil cek cancel
        const waitUntil = Date.now() + PASAR_JAYA_RETRY_INTERVAL_MS;
        while (Date.now() < waitUntil) {
          if (isCancelled(taskId)) {
            updateTask(taskId, { status: "cancelled", result: "Dibatalkan" });
            return;
          }
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
    }
  } catch (err: any) {
    const errMsg = err?.message ?? String(err);
    addLog(taskId, `ERROR: ${errMsg}`);
    updateTask(taskId, { status: "failed", result: errMsg });
    logger.error({ err, taskId }, "Task failed");
  }
}

export async function scheduleTask(task: RegistrationTask): Promise<void> {
  const now = Date.now();
  const scheduledMs = new Date(task.scheduledTime).getTime();
  const delay = scheduledMs - now;

  if (delay <= 0) {
    // Execute immediately
    addLog(task.id, "Waktu pendaftaran sudah lewat atau sekarang, langsung dieksekusi...");
    await executeTask(task);
  } else {
    const delaySeconds = Math.round(delay / 1000);
    addLog(task.id, `Menunggu ${delaySeconds} detik hingga waktu pendaftaran...`);

    // Wait until the scheduled time
    setTimeout(async () => {
      const currentTask = (await import("./taskStore")).getTask(task.id);
      if (!currentTask || currentTask.status === "cancelled") {
        logger.info({ taskId: task.id }, "Task was cancelled before execution");
        return;
      }
      await executeTask(currentTask);
    }, delay);

    addLog(task.id, `Task dijadwalkan pada: ${new Date(task.scheduledTime).toLocaleString("id-ID")}`);
  }
}
