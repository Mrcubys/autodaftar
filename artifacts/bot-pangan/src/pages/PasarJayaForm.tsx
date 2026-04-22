import { useState } from "react";
import { useLocation } from "wouter";
import { Bot, Clock, ArrowLeft, AlertCircle, CheckCircle, Cpu } from "lucide-react";
import { scheduleRegistration } from "@/lib/api";

const WILAYAH_OPTIONS = [
  "Jakarta Pusat",
  "Jakarta Selatan",
  "Jakarta Utara",
  "Jakarta Barat",
  "Jakarta Timur",
];

const LOKASI_BY_WILAYAH: Record<string, string[]> = {
  "Jakarta Pusat": [
    "Pasar Senen",
    "Pasar Tanah Abang",
    "Pasar Cikini",
    "Pasar Johar Baru",
    "Pasar Gondangdia",
  ],
  "Jakarta Selatan": [
    "Pasar Blok M",
    "Pasar Mampang",
    "Pasar Kebayoran",
    "Pasar Simatupang",
    "Pasar Pondok Indah",
  ],
  "Jakarta Utara": [
    "Pasar Tanjung Priok",
    "Pasar Koja",
    "Pasar Pademangan",
    "Pasar Sunter",
    "Pasar Pluit",
  ],
  "Jakarta Barat": [
    "Pasar Grogol",
    "Pasar Palmerah",
    "Pasar Cengkareng",
    "Pasar Kalideres",
    "Pasar Kemanggisan",
  ],
  "Jakarta Timur": [
    "Pasar Kramat Jati",
    "Pasar Cakung",
    "Pasar Duren Sawit",
    "Pasar Jatinegara",
    "Pasar Pondok Gede",
  ],
};

export default function PasarJayaForm() {
  const [, navigate] = useLocation();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");

  const [scheduledDate, setScheduledDate] = useState(
    `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  );
  const [scheduledHour, setScheduledHour] = useState(pad(now.getHours()));
  const [scheduledMinute, setScheduledMinute] = useState(pad(now.getMinutes()));
  const [scheduledSecond, setScheduledSecond] = useState("00");

  const [formData, setFormData] = useState({
    nama: "",
    nomorKJP: "",
    nik: "",
    nomorKK: "",
    ttl: "",
    wilayahPengambilan: "",
    lokasiPengambilan: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const newData = { ...prev, [name]: value };
      if (name === "wilayahPengambilan") {
        newData.lokasiPengambilan = "";
      }
      return newData;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const required = ["nama", "nomorKJP", "nik", "nomorKK", "ttl", "wilayahPengambilan", "lokasiPengambilan"] as const;
    for (const key of required) {
      if (!formData[key]) {
        setError(`Field ${key} wajib diisi!`);
        return;
      }
    }

    if (formData.nik.length !== 16) {
      setError("NIK harus 16 digit!");
      return;
    }

    if (formData.nomorKK.length !== 16) {
      setError("Nomor KK harus 16 digit!");
      return;
    }

    const scheduledTime = new Date(
      `${scheduledDate}T${scheduledHour}:${scheduledMinute}:${scheduledSecond}`
    ).toISOString();

    setLoading(true);
    try {
      const task = await scheduleRegistration({
        website: "pasar_jaya",
        scheduledTime,
        pasarJayaData: formData,
      });
      setSuccess(task.id);
    } catch (err: any) {
      setError(err.message || "Gagal membuat task pendaftaran");
    } finally {
      setLoading(false);
    }
  };

  if (success !== null) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="bg-green-100 rounded-full p-4 w-fit mx-auto mb-4">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Task Berhasil Dibuat!</h2>
          <p className="text-gray-600 mb-6">
            Bot akan mendaftar ke Pasar Jaya pada waktu yang ditentukan. Captcha akan diselesaikan otomatis oleh AI.
            <br />
            <strong>Task ID: #{success}</strong>
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => navigate(`/tasks/${success}`)}
              className="flex-1 bg-green-600 text-white py-2.5 rounded-xl font-medium hover:bg-green-700 transition-colors"
            >
              Pantau Status
            </button>
            <button
              onClick={() => navigate("/")}
              className="flex-1 bg-gray-100 text-gray-800 py-2.5 rounded-xl font-medium hover:bg-gray-200 transition-colors"
            >
              Kembali ke Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const availableLokasi = formData.wilayahPengambilan
    ? LOKASI_BY_WILAYAH[formData.wilayahPengambilan] ?? []
    : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
      <header className="bg-white border-b border-green-100 shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <button onClick={() => navigate("/")} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div className="bg-emerald-600 rounded-xl p-2">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold text-gray-900">Pendaftaran Pasar Jaya</h1>
            <p className="text-xs text-gray-500">antrianpanganbersubsidi.pasarjaya.co.id</p>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 mb-6 flex gap-3">
          <Cpu className="w-5 h-5 text-purple-500 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-purple-700">
            <strong>AI Captcha Solver:</strong> Captcha gambar angka akan otomatis dibaca dan diisi oleh AI. Disclaimer juga akan otomatis diceklis oleh bot.
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-green-100 p-6 space-y-5">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-green-600" />
            Atur Waktu Pendaftaran
          </h2>

          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
            <label className="text-sm font-medium text-gray-700">Tanggal Pendaftaran</label>
            <input
              type="date"
              value={scheduledDate}
              onChange={e => setScheduledDate(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              required
            />
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Jam Pendaftaran (Jam : Menit : Detik)
              </label>
              <div className="flex gap-2 items-center">
                <div className="flex-1">
                  <select
                    value={scheduledHour}
                    onChange={e => setScheduledHour(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    {Array.from({ length: 24 }, (_, i) => pad(i)).map(h => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
                <span className="font-bold text-gray-400">:</span>
                <div className="flex-1">
                  <select
                    value={scheduledMinute}
                    onChange={e => setScheduledMinute(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    {Array.from({ length: 60 }, (_, i) => pad(i)).map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <span className="font-bold text-gray-400">:</span>
                <div className="flex-1">
                  <select
                    value={scheduledSecond}
                    onChange={e => setScheduledSecond(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    {Array.from({ length: 60 }, (_, i) => pad(i)).map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Waktu yang dipilih: <strong>{scheduledDate} {scheduledHour}:{scheduledMinute}:{scheduledSecond}</strong>
              </p>
            </div>
          </div>

          <hr className="border-gray-100" />
          <h2 className="text-lg font-bold text-gray-900">Data Pendaftaran Pasar Jaya</h2>

          {/* Nama */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Nama Lengkap <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="nama"
              value={formData.nama}
              onChange={handleChange}
              placeholder="Nama lengkap sesuai KTP"
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              required
            />
          </div>

          {/* Nomor KJP */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Nomor KJP <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="nomorKJP"
              value={formData.nomorKJP}
              onChange={handleChange}
              placeholder="Nomor Kartu Jakarta Pintar"
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              required
            />
          </div>

          {/* NIK */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Nomor KTP (NIK) <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="nik"
              value={formData.nik}
              onChange={e => {
                const val = e.target.value.replace(/\D/g, "").slice(0, 16);
                setFormData(prev => ({ ...prev, nik: val }));
              }}
              placeholder="16 digit NIK"
              maxLength={16}
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 font-mono"
              required
            />
            <p className="text-xs text-gray-500 mt-1">{formData.nik.length}/16 digit</p>
          </div>

          {/* Nomor KK */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Nomor KK (Kartu Keluarga) <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="nomorKK"
              value={formData.nomorKK}
              onChange={e => {
                const val = e.target.value.replace(/\D/g, "").slice(0, 16);
                setFormData(prev => ({ ...prev, nomorKK: val }));
              }}
              placeholder="16 digit Nomor KK"
              maxLength={16}
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 font-mono"
              required
            />
            <p className="text-xs text-gray-500 mt-1">{formData.nomorKK.length}/16 digit</p>
          </div>

          {/* TTL */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Tempat, Tanggal Lahir (TTL) <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="ttl"
              value={formData.ttl}
              onChange={handleChange}
              placeholder="Contoh: Jakarta, 01/01/1990"
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Format: Kota, DD/MM/YYYY</p>
          </div>

          {/* Wilayah Pengambilan */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Wilayah Pengambilan <span className="text-red-500">*</span>
            </label>
            <select
              name="wilayahPengambilan"
              value={formData.wilayahPengambilan}
              onChange={handleChange}
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              required
            >
              <option value="">-- Pilih Wilayah --</option>
              {WILAYAH_OPTIONS.map(w => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>

          {/* Lokasi Pengambilan */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Lokasi Pengambilan <span className="text-red-500">*</span>
            </label>
            <select
              name="lokasiPengambilan"
              value={formData.lokasiPengambilan}
              onChange={handleChange}
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              required
              disabled={!formData.wilayahPengambilan}
            >
              <option value="">
                {formData.wilayahPengambilan ? "-- Pilih Lokasi --" : "-- Pilih wilayah dahulu --"}
              </option>
              {availableLokasi.map(l => (
                <option key={l} value={l}>{l}</option>
              ))}
              {formData.wilayahPengambilan && <option value="other">Lainnya (ketik manual)</option>}
            </select>
            {formData.lokasiPengambilan === "other" && (
              <input
                type="text"
                placeholder="Masukkan lokasi pengambilan"
                onChange={e => setFormData(prev => ({ ...prev, lokasiPengambilan: e.target.value }))}
                className="w-full mt-2 border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            )}
          </div>

          <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 text-sm text-purple-700">
            <strong>Captcha & Disclaimer:</strong> Otomatis dikerjakan oleh AI bot
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex gap-2 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 text-white py-3 rounded-xl font-semibold hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Menjadwalkan...
              </>
            ) : (
              <>
                <Bot className="w-4 h-4" />
                Jadwalkan Pendaftaran Bot
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
