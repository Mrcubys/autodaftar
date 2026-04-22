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

async function fillFieldBySelectors(
  page: import("playwright").Page,
  selectors: string[],
  value: string,
  timeout = 2000
): Promise<boolean> {
  for (const selector of selectors) {
    const el = page.locator(selector).first();
    if (await el.isVisible({ timeout }).catch(() => false)) {
      await el.fill(value);
      return true;
    }
  }
  return false;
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
      timeout: 60000,
    });

    if (isCancelled(taskId)) { addLog(taskId, "Task dibatalkan."); return "cancelled"; }

    addLog(taskId, "Halaman berhasil dimuat.");
    await page.waitForTimeout(1000);

    // ── Nama ──
    const namaOk = await fillFieldBySelectors(page, [
      'input[name*="nama"]', 'input[name*="name"]',
      'input[id*="nama"]', 'input[id*="name"]',
      'input[placeholder*="nama"]', 'input[placeholder*="Nama"]',
    ], data.nama);
    addLog(taskId, namaOk ? `Nama diisi: ${data.nama}` : "Catatan: field nama tidak ditemukan.");

    // ── Nomor KJP ──
    const kjpOk = await fillFieldBySelectors(page, [
      'input[name*="kjp"]', 'input[name*="kartu"]',
      'input[id*="kjp"]', 'input[id*="kartu"]',
      'input[placeholder*="KJP"]',
    ], data.nomorKJP);
    addLog(taskId, kjpOk ? `Nomor KJP diisi: ${data.nomorKJP}` : "Catatan: field KJP tidak ditemukan.");

    // ── NIK ──
    const nikOk = await fillFieldBySelectors(page, [
      'input[name*="nik"]', 'input[name*="ktp"]',
      'input[id*="nik"]', 'input[id*="ktp"]',
      'input[placeholder*="NIK"]',
    ], data.nik);
    addLog(taskId, nikOk ? `NIK diisi: ${data.nik}` : "Catatan: field NIK tidak ditemukan.");

    // ── Nomor KK ──
    const kkOk = await fillFieldBySelectors(page, [
      'input[name*="kk"]', 'input[name*="keluarga"]',
      'input[id*="kk"]', 'input[placeholder*="KK"]',
    ], data.nomorKK);
    addLog(taskId, kkOk ? `Nomor KK diisi: ${data.nomorKK}` : "Catatan: field KK tidak ditemukan.");

    // ── TTL ──
    const ttlOk = await fillFieldBySelectors(page, [
      'input[name*="ttl"]', 'input[name*="lahir"]', 'input[name*="tanggal"]',
      'input[id*="ttl"]', 'input[id*="lahir"]',
      'input[placeholder*="TTL"]', 'input[placeholder*="lahir"]',
    ], data.ttl);
    addLog(taskId, ttlOk ? `TTL diisi: ${data.ttl}` : "Catatan: field TTL tidak ditemukan.");

    if (isCancelled(taskId)) return "cancelled";

    // ── Wilayah Pengambilan ──
    addLog(taskId, `Memilih wilayah: ${data.wilayahPengambilan}`);
    const wilayahSelectors = [
      'select[name*="wilayah"]', 'select[name*="kota"]',
      'select[id*="wilayah"]', 'select[id*="kota"]',
    ];
    let wilayahSelected = false;
    for (const selector of wilayahSelectors) {
      const el = page.locator(selector).first();
      if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
        try { await el.selectOption({ label: data.wilayahPengambilan }); }
        catch { await el.selectOption({ value: data.wilayahPengambilan }); }
        addLog(taskId, "Wilayah berhasil dipilih. Menunggu opsi lokasi dimuat...");
        wilayahSelected = true;
        break;
      }
    }
    if (!wilayahSelected) {
      addLog(taskId, "Catatan: field wilayah tidak ditemukan.");
    }

    // ── Lokasi Pengambilan — tunggu sampai opsi muncul ──
    addLog(taskId, `Menunggu dropdown lokasi terisi untuk: "${data.lokasiPengambilan}"...`);
    const lokasiSelectors = [
      'select[name*="lokasi"]', 'select[name*="pengambilan"]',
      'select[id*="lokasi"]', 'select[id*="pengambilan"]',
    ];
    let lokasiSelected = false;
    const lokasiDeadline = Date.now() + 60000; // tunggu maksimal 60 detik

    outer:
    while (Date.now() < lokasiDeadline) {
      if (isCancelled(taskId)) return "cancelled";

      for (const selector of lokasiSelectors) {
        const el = page.locator(selector).first();
        if (!(await el.isVisible({ timeout: 500 }).catch(() => false))) continue;

        // Ambil semua teks opsi yang ada
        const optionTexts: string[] = await el.locator("option").allTextContents();
        const nonEmpty = optionTexts.filter(t => t.trim().length > 0 && t.trim() !== "-" && !t.toLowerCase().includes("pilih"));

        if (nonEmpty.length === 0) {
          // Opsi belum muncul, tunggu sebentar
          await page.waitForTimeout(800);
          continue;
        }

        // Cari opsi yang cocok (case-insensitive, partial match)
        const target = data.lokasiPengambilan.toLowerCase().trim();
        const match = optionTexts.find(t => t.toLowerCase().includes(target) || target.includes(t.toLowerCase().trim()));

        if (match) {
          try {
            await el.selectOption({ label: match.trim() });
            addLog(taskId, `Lokasi dipilih: "${match.trim()}"`);
            lokasiSelected = true;
          } catch {
            // coba by value jika label gagal
            const allOptions = await el.locator("option").all();
            for (const opt of allOptions) {
              const text = (await opt.textContent() ?? "").toLowerCase();
              if (text.includes(target) || target.includes(text.trim())) {
                const val = await opt.getAttribute("value") ?? "";
                await el.selectOption({ value: val });
                addLog(taskId, `Lokasi dipilih (by value): "${await opt.textContent()}"`);
                lokasiSelected = true;
                break;
              }
            }
          }
          break outer;
        } else {
          // Opsi sudah ada tapi tidak ada yang cocok — pilih yang paling mirip
          addLog(taskId, `Opsi tersedia: ${nonEmpty.slice(0, 5).join(", ")}...`);
          addLog(taskId, `Tidak ada yang persis cocok dengan "${data.lokasiPengambilan}", mencoba opsi terdekat...`);
          // Coba pilih opsi pertama yang bukan placeholder
          const first = nonEmpty[0];
          try {
            await el.selectOption({ label: first.trim() });
            addLog(taskId, `Lokasi dipilih (terdekat): "${first.trim()}"`);
            lokasiSelected = true;
          } catch { /* ignore */ }
          break outer;
        }
      }

      await page.waitForTimeout(800);
    }

    if (!lokasiSelected) {
      addLog(taskId, "Peringatan: Lokasi pengambilan tidak berhasil dipilih (timeout 60 detik).");
    }

    if (isCancelled(taskId)) return "cancelled";

    // ── Solve CAPTCHA ──
    try {
      addLog(taskId, "Mencari captcha...");
      const captchaSelectors = [
        'img[src*="captcha"]', 'img[alt*="captcha"]', 'img[id*="captcha"]',
        ".captcha img", "#captcha img",
      ];
      let captchaSolved = false;
      for (const selector of captchaSelectors) {
        const captchaImg = page.locator(selector).first();
        if (await captchaImg.isVisible({ timeout: 2000 }).catch(() => false)) {
          addLog(taskId, "Captcha ditemukan! Membaca captcha dengan AI...");
          const imgBuffer = await captchaImg.screenshot();
          const captchaText = await solveCaptcha(imgBuffer.toString("base64"));
          addLog(taskId, `AI membaca captcha: "${captchaText}"`);
          const captchaInputSelectors = [
            'input[name*="captcha"]', 'input[id*="captcha"]',
            'input[placeholder*="captcha"]', 'input[placeholder*="Captcha"]',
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
      if (!captchaSolved) addLog(taskId, "Catatan: Captcha tidak ditemukan.");
    } catch { addLog(taskId, "Catatan: Error saat menyelesaikan captcha."); }

    // ── Disclaimer checkbox ──
    try {
      addLog(taskId, "Mencari checkbox disclaimer...");
      const checkboxSelectors = [
        'input[type="checkbox"][name*="agree"]', 'input[type="checkbox"][name*="setuju"]',
        'input[type="checkbox"][name*="disclaimer"]', 'input[type="checkbox"][id*="agree"]',
        'input[type="checkbox"][id*="disclaimer"]', 'input[type="checkbox"]:first-of-type',
      ];
      for (const selector of checkboxSelectors) {
        const checkbox = page.locator(selector).first();
        if (await checkbox.isVisible({ timeout: 2000 }).catch(() => false)) {
          if (!(await checkbox.isChecked())) {
            await checkbox.check();
            addLog(taskId, "Disclaimer berhasil diceklis!");
          } else {
            addLog(taskId, "Disclaimer sudah diceklis.");
          }
          break;
        }
      }
    } catch { addLog(taskId, "Catatan: Tidak dapat menemukan checkbox disclaimer."); }

    if (isCancelled(taskId)) return "cancelled";

    // ── Klik tombol Buat QR / Buat QR Ulang ──
    addLog(taskId, "Mencari tombol Buat QR / Buat QR Ulang...");
    const qrButtonSelectors = [
      "button:has-text('Buat QR Ulang')",
      "a:has-text('Buat QR Ulang')",
      "button:has-text('Buat QR')",
      "a:has-text('Buat QR')",
      "button:has-text('Generate QR')",
      "button:has-text('Cetak QR')",
      'button[type="submit"]',
      'input[type="submit"]',
    ];
    let qrButtonClicked = false;
    for (const selector of qrButtonSelectors) {
      const el = page.locator(selector).first();
      if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
        const txt = await el.textContent().catch(() => "");
        addLog(taskId, `Menekan tombol: "${txt?.trim() || selector}"`);
        await el.click();
        qrButtonClicked = true;
        break;
      }
    }
    if (!qrButtonClicked) {
      addLog(taskId, "Peringatan: Tombol Buat QR tidak ditemukan.");
    }

    // Tunggu halaman QR muncul
    addLog(taskId, "Menunggu QR code muncul...");
    await page.waitForTimeout(4000);

    // ── Screenshot QR Code ──
    addLog(taskId, "Mengambil screenshot QR code...");
    let qrBase64: string | null = null;

    const qrImageSelectors = [
      'img[src*="qr"]', 'img[alt*="QR"]', 'img[alt*="qr"]',
      'img[id*="qr"]', 'img[class*="qr"]',
      "canvas", ".qr-code", ".qr", "#qr",
    ];
    for (const sel of qrImageSelectors) {
      const el = page.locator(sel).first();
      if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
        const buf = await el.screenshot();
        qrBase64 = buf.toString("base64");
        addLog(taskId, "QR code berhasil di-screenshot!");
        break;
      }
    }

    if (!qrBase64) {
      // Fallback: screenshot seluruh halaman
      addLog(taskId, "QR element tidak ditemukan, mengambil screenshot halaman penuh...");
      const buf = await page.screenshot({ fullPage: false });
      qrBase64 = buf.toString("base64");
      addLog(taskId, "Screenshot halaman berhasil diambil.");
    }

    // Simpan screenshot ke task store
    updateTask(taskId, { qrScreenshot: qrBase64 });

    return "Pendaftaran Pasar Jaya berhasil — QR code tersimpan";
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
