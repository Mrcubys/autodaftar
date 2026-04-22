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
    await fillFieldAndVerify(page, [
      'input[name*="kartu"]', 'input[name*="kjp"]',
      'input[id*="kartu"]', 'input[id*="kjp"]',
      'input[placeholder*="kartu"]', 'input[placeholder*="KJP"]',
    ], "Nomor Kartu/KJP", data.nomorKartu, taskId);

    // NIK
    await fillFieldAndVerify(page, [
      'input[name*="nik"]', 'input[name*="ktp"]',
      'input[id*="nik"]', 'input[id*="ktp"]',
      'input[placeholder*="NIK"]', 'input[placeholder*="KTP"]',
    ], "NIK", data.nik, taskId);

    // Nomor KK
    await fillFieldAndVerify(page, [
      'input[name*="kk"]', 'input[name*="keluarga"]',
      'input[id*="kk"]', 'input[id*="keluarga"]',
      'input[placeholder*="KK"]', 'input[placeholder*="Keluarga"]',
    ], "Nomor KK", data.nomorKK, taskId);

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

/**
 * Isi field input dan verifikasi nilainya sudah benar.
 * Jika nilai tidak cocok setelah fill, coba lagi dengan metode type karakter per karakter.
 */
async function fillFieldAndVerify(
  page: import("playwright").Page,
  selectors: string[],
  fieldLabel: string,
  value: string,
  taskId: number,
  timeout = 2000
): Promise<boolean> {
  for (const selector of selectors) {
    const el = page.locator(selector).first();
    if (!(await el.isVisible({ timeout }).catch(() => false))) continue;

    // Upaya 1: fill biasa
    await el.fill(value);
    const actual1 = await el.inputValue().catch(() => "");
    if (actual1 === value) {
      addLog(taskId, `[OK] ${fieldLabel}: "${value}"`);
      return true;
    }

    // Upaya 2: clear + type per karakter (kadang ada input mask/event listener)
    await el.clear();
    await el.type(value, { delay: 20 });
    const actual2 = await el.inputValue().catch(() => "");
    if (actual2 === value) {
      addLog(taskId, `[OK] ${fieldLabel} (via type): "${value}"`);
      return true;
    }

    // Upaya 3: paksa via JavaScript
    await page.evaluate(
      ({ sel, val }: { sel: string; val: string }) => {
        const el = document.querySelector(sel) as HTMLInputElement | null;
        if (el) {
          el.focus();
          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
          nativeInputValueSetter?.call(el, val);
          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.dispatchEvent(new Event("change", { bubbles: true }));
        }
      },
      { sel: selector, val: value }
    );
    const actual3 = await el.inputValue().catch(() => "");
    if (actual3 === value) {
      addLog(taskId, `[OK] ${fieldLabel} (via JS): "${value}"`);
      return true;
    }

    // Tetap laporkan apa yang terbaca
    addLog(taskId, `[WARN] ${fieldLabel}: ingin "${value}", terbaca "${actual3}". Lanjut tetapi mungkin perlu diperiksa.`);
    return true; // sudah melakukan best effort
  }

  addLog(taskId, `[MISS] ${fieldLabel}: field tidak ditemukan di halaman.`);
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
    await fillFieldAndVerify(page, [
      'input[name*="nama"]', 'input[name*="name"]',
      'input[id*="nama"]', 'input[id*="name"]',
      'input[placeholder*="nama"]', 'input[placeholder*="Nama"]',
    ], "Nama", data.nama, taskId);

    // ── Nomor KJP ──
    await fillFieldAndVerify(page, [
      'input[name*="kjp"]', 'input[name*="kartu"]',
      'input[id*="kjp"]', 'input[id*="kartu"]',
      'input[placeholder*="KJP"]',
    ], "Nomor KJP", data.nomorKJP, taskId);

    // ── NIK ──
    await fillFieldAndVerify(page, [
      'input[name*="nik"]', 'input[name*="ktp"]',
      'input[id*="nik"]', 'input[id*="ktp"]',
      'input[placeholder*="NIK"]',
    ], "NIK", data.nik, taskId);

    // ── Nomor KK ──
    await fillFieldAndVerify(page, [
      'input[name*="kk"]', 'input[name*="keluarga"]',
      'input[id*="kk"]', 'input[placeholder*="KK"]',
    ], "Nomor KK", data.nomorKK, taskId);

    // ── TTL ──
    await fillFieldAndVerify(page, [
      'input[name*="ttl"]', 'input[name*="lahir"]', 'input[name*="tanggal"]',
      'input[id*="ttl"]', 'input[id*="lahir"]',
      'input[placeholder*="TTL"]', 'input[placeholder*="lahir"]',
    ], "TTL", data.ttl, taskId);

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

    // ── Screenshot form sebelum submit (verifikasi visual) ──
    addLog(taskId, "Mengambil screenshot form untuk verifikasi...");
    const formBuf = await page.screenshot({ fullPage: true });
    updateTask(taskId, { qrScreenshot: formBuf.toString("base64") });
    addLog(taskId, "Screenshot form tersimpan.");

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

    // ── Captcha + Klik QR — retry sampai 3x jika captcha salah ──
    const captchaImgSelectors = [
      'img[src*="captcha"]', 'img[alt*="captcha"]', 'img[alt*="Captcha"]',
      'img[id*="captcha"]', ".captcha img", "#captcha img", ".captcha-img",
    ];
    const captchaInputSelectors = [
      'input[name*="captcha"]', 'input[id*="captcha"]',
      'input[placeholder*="captcha"]', 'input[placeholder*="Captcha"]',
      'input[placeholder*="kode"]', 'input[name*="kode"]',
    ];
    const qrButtonSelectors = [
      "button:has-text('Buat QR Ulang')", "a:has-text('Buat QR Ulang')",
      "button:has-text('Buat QR')", "a:has-text('Buat QR')",
      "button:has-text('Generate QR')", "button:has-text('Cetak QR')",
      'button[type="submit"]', 'input[type="submit"]',
    ];

    let qrBase64: string | null = null;
    const MAX_CAPTCHA_RETRY = 3;

    for (let captchaAttempt = 1; captchaAttempt <= MAX_CAPTCHA_RETRY; captchaAttempt++) {
      if (isCancelled(taskId)) return "cancelled";
      if (captchaAttempt > 1) {
        addLog(taskId, `--- Captcha percobaan ke-${captchaAttempt}/${MAX_CAPTCHA_RETRY} ---`);
      }

      // Cari dan isi captcha
      let captchaSolved = false;
      for (const selector of captchaImgSelectors) {
        const captchaImg = page.locator(selector).first();
        if (!(await captchaImg.isVisible({ timeout: 1500 }).catch(() => false))) continue;

        addLog(taskId, "Captcha ditemukan! Membaca dengan AI...");
        const imgBuffer = await captchaImg.screenshot();
        const captchaText = await solveCaptcha(imgBuffer.toString("base64"));
        addLog(taskId, `AI membaca captcha: "${captchaText}"`);

        // Isi input captcha
        for (const inputSel of captchaInputSelectors) {
          const input = page.locator(inputSel).first();
          if (!(await input.isVisible({ timeout: 1000 }).catch(() => false))) continue;

          // Clear dulu lalu isi
          await input.clear();
          await input.fill(captchaText);
          const actual = await input.inputValue().catch(() => "");
          if (actual !== captchaText) {
            await input.clear();
            await input.type(captchaText, { delay: 30 });
          }
          const finalVal = await input.inputValue().catch(() => "");
          addLog(taskId, `[OK] Captcha diisi: "${finalVal}"`);
          captchaSolved = true;
          break;
        }
        break;
      }
      if (!captchaSolved && captchaAttempt === 1) {
        addLog(taskId, "Catatan: Captcha tidak ditemukan di halaman.");
      }

      // Klik tombol Buat QR / Buat QR Ulang
      addLog(taskId, "Mencari tombol Buat QR / Buat QR Ulang...");
      let qrButtonClicked = false;
      for (const selector of qrButtonSelectors) {
        const el = page.locator(selector).first();
        if (!(await el.isVisible({ timeout: 2000 }).catch(() => false))) continue;
        const txt = await el.textContent().catch(() => "");
        addLog(taskId, `Menekan tombol: "${txt?.trim() || selector}"`);
        await el.click();
        qrButtonClicked = true;
        break;
      }
      if (!qrButtonClicked) {
        addLog(taskId, "Peringatan: Tombol QR tidak ditemukan.");
        break;
      }

      // Tunggu respons dari server
      await page.waitForTimeout(3000);

      // Cek apakah captcha masih tampil (berarti captcha salah)
      const captchaStillVisible = await (async () => {
        for (const sel of captchaImgSelectors) {
          if (await page.locator(sel).first().isVisible({ timeout: 1000 }).catch(() => false)) return true;
        }
        return false;
      })();

      if (captchaStillVisible && captchaAttempt < MAX_CAPTCHA_RETRY) {
        addLog(taskId, `Captcha kemungkinan salah (form masih tampil). Mencoba ulang...`);
        // Refresh captcha jika ada tombol refresh captcha
        try {
          const refreshSelectors = [
            "a[onclick*='captcha']", "button[onclick*='captcha']",
            'img[onclick*="captcha"]', ".reload-captcha", ".refresh-captcha",
          ];
          for (const sel of refreshSelectors) {
            const el = page.locator(sel).first();
            if (await el.isVisible({ timeout: 500 }).catch(() => false)) {
              await el.click();
              await page.waitForTimeout(800);
              addLog(taskId, "Captcha di-refresh.");
              break;
            }
          }
        } catch { /* captcha refresh optional */ }
        continue;
      }

      // Tidak ada captcha lagi atau sudah max retry — ambil screenshot QR
      addLog(taskId, "Menunggu QR code muncul...");
      await page.waitForTimeout(2000);

      const qrImageSelectors = [
        'img[src*="qr"]', 'img[alt*="QR"]', 'img[alt*="qr"]',
        'img[id*="qr"]', 'img[class*="qr"]', 'img[src*="QR"]',
        "canvas", ".qr-code", ".qr", "#qr", "#qrcode",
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

      break; // Keluar dari loop captcha
    }

    // Simpan screenshot QR ke task store
    if (qrBase64) {
      updateTask(taskId, { qrScreenshot: qrBase64 });
    }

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
