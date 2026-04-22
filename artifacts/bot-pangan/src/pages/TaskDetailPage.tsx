import { useState, useEffect, useRef } from "react";
import { useLocation, useRoute } from "wouter";
import { ArrowLeft, RefreshCw, Bot, CheckCircle, XCircle, Clock, X, AlertCircle, Download, QrCode } from "lucide-react";
import { getTask, getTaskLogs, cancelTask, type RegistrationTask, type TaskLogs, formatStatus, getStatusColor } from "@/lib/api";

export default function TaskDetailPage() {
  const [, navigate] = useLocation();
  const [, params] = useRoute("/tasks/:id");
  const taskId = parseInt(params?.id ?? "0", 10);

  const [task, setTask] = useState<RegistrationTask | null>(null);
  const [logs, setLogs] = useState<TaskLogs | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const logsEndRef = useRef<HTMLDivElement>(null);

  const loadData = async () => {
    try {
      const [taskData, logsData] = await Promise.all([
        getTask(taskId),
        getTaskLogs(taskId),
      ]);
      setTask(taskData);
      setLogs(logsData);
    } catch (err: any) {
      setError(err.message || "Gagal memuat data task");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!taskId) return;
    loadData();
    const interval = setInterval(() => loadData(), 2000);
    return () => clearInterval(interval);
  }, [taskId]);

  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs?.logs.length]);

  const handleCancel = async () => {
    if (!task) return;
    if (!confirm("Yakin ingin membatalkan task ini?")) return;
    try {
      const updated = await cancelTask(task.id);
      setTask(updated);
    } catch (err) {
      alert("Gagal membatalkan task");
    }
  };

  const StatusIcon = ({ status }: { status: string }) => {
    switch (status) {
      case "pending": return <Clock className="w-5 h-5" />;
      case "running": return <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />;
      case "success": return <CheckCircle className="w-5 h-5" />;
      case "failed": return <XCircle className="w-5 h-5" />;
      case "cancelled": return <X className="w-5 h-5" />;
      default: return <AlertCircle className="w-5 h-5" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-green-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-500">Memuat detail task...</p>
        </div>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm p-8 max-w-md w-full text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Task tidak ditemukan</h3>
          <p className="text-gray-500 mb-6">{error}</p>
          <button onClick={() => navigate("/tasks")} className="bg-green-600 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-green-700 transition-colors">
            Kembali ke Daftar Task
          </button>
        </div>
      </div>
    );
  }

  const isActive = task.status === "pending" || task.status === "running";

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
      <header className="bg-white border-b border-green-100 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/tasks")} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div className="bg-green-600 rounded-xl p-2">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold text-gray-900">Detail Task #{task.id}</h1>
              <p className="text-xs text-gray-500">
                {task.website === "dharma_jaya" ? "Dharma Jaya" : "Pasar Jaya"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border ${getStatusColor(task.status)}`}>
              <StatusIcon status={task.status} />
              {formatStatus(task.status)}
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* Info card */}
        <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Informasi Task</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Website Target</span>
              <p className="font-medium text-gray-800">
                {task.website === "dharma_jaya" ? "Dharma Jaya" : "Pasar Jaya"}
              </p>
            </div>
            <div>
              <span className="text-gray-500">Status</span>
              <p className="font-medium text-gray-800">{formatStatus(task.status)}</p>
            </div>
            <div>
              <span className="text-gray-500">Waktu Dijadwalkan</span>
              <p className="font-medium text-gray-800">
                {new Date(task.scheduledTime).toLocaleString("id-ID")}
              </p>
            </div>
            <div>
              <span className="text-gray-500">Dibuat</span>
              <p className="font-medium text-gray-800">
                {new Date(task.createdAt).toLocaleString("id-ID")}
              </p>
            </div>
            <div>
              <span className="text-gray-500">Diperbarui</span>
              <p className="font-medium text-gray-800">
                {new Date(task.updatedAt).toLocaleString("id-ID")}
              </p>
            </div>
            {task.result && (
              <div className="col-span-2">
                <span className="text-gray-500">Hasil</span>
                <p className={`font-medium ${task.status === "success" ? "text-green-700" : "text-red-700"}`}>
                  {task.result}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Data card */}
        <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Data Pendaftaran</h2>
          {task.dharmaJayaData && (
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-gray-500">Jenis Kartu</span><p className="font-medium">{task.dharmaJayaData.jenisKartu}</p></div>
              <div><span className="text-gray-500">Nomor Kartu</span><p className="font-medium font-mono">{task.dharmaJayaData.nomorKartu}</p></div>
              <div><span className="text-gray-500">NIK</span><p className="font-medium font-mono">{task.dharmaJayaData.nik}</p></div>
              <div><span className="text-gray-500">Nomor KK</span><p className="font-medium font-mono">{task.dharmaJayaData.nomorKK}</p></div>
              <div className="col-span-2"><span className="text-gray-500">Lokasi Pengambilan</span><p className="font-medium">{task.dharmaJayaData.lokasiPengambilan}</p></div>
              <div className="col-span-2"><span className="text-gray-500">Sesi</span><p className="font-medium">Otomatis (dipilih bot)</p></div>
            </div>
          )}
          {task.pasarJayaData && (
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-gray-500">Nama</span><p className="font-medium">{task.pasarJayaData.nama}</p></div>
              <div><span className="text-gray-500">Nomor KJP</span><p className="font-medium font-mono">{task.pasarJayaData.nomorKJP}</p></div>
              <div><span className="text-gray-500">NIK</span><p className="font-medium font-mono">{task.pasarJayaData.nik}</p></div>
              <div><span className="text-gray-500">Nomor KK</span><p className="font-medium font-mono">{task.pasarJayaData.nomorKK}</p></div>
              <div><span className="text-gray-500">TTL</span><p className="font-medium">{task.pasarJayaData.ttl}</p></div>
              <div><span className="text-gray-500">Wilayah</span><p className="font-medium">{task.pasarJayaData.wilayahPengambilan}</p></div>
              <div className="col-span-2"><span className="text-gray-500">Lokasi</span><p className="font-medium">{task.pasarJayaData.lokasiPengambilan}</p></div>
              <div className="col-span-2"><span className="text-gray-500">Captcha & Disclaimer</span><p className="font-medium text-purple-600">Otomatis oleh AI</p></div>
            </div>
          )}
        </div>

        {/* Logs */}
        <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Log Eksekusi Bot</h2>
            <div className="flex items-center gap-2">
              {isActive && (
                <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full font-medium flex items-center gap-1">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                  Live
                </span>
              )}
              <button onClick={loadData} className="text-xs text-gray-500 hover:text-gray-800 flex items-center gap-1">
                <RefreshCw className="w-3 h-3" />
                Refresh
              </button>
            </div>
          </div>
          <div className="bg-gray-900 rounded-xl p-4 h-72 overflow-y-auto font-mono text-xs">
            {!logs?.logs.length ? (
              <p className="text-gray-500 italic">Belum ada log...</p>
            ) : (
              logs.logs.map((log, i) => (
                <div key={i} className={`mb-1 ${log.includes("ERROR") ? "text-red-400" : log.includes("BERHASIL") ? "text-green-400" : "text-gray-300"}`}>
                  {log}
                </div>
              ))
            )}
            <div ref={logsEndRef} />
          </div>
        </div>

        {/* QR Screenshot */}
        {task.qrScreenshot && (
          <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                <QrCode className="w-5 h-5 text-green-600" />
                QR Code Pendaftaran
              </h2>
              <a
                href={`data:image/png;base64,${task.qrScreenshot}`}
                download={`qr-pendaftaran-${task.id}.png`}
                className="flex items-center gap-1.5 text-xs bg-green-50 text-green-700 hover:bg-green-100 px-3 py-1.5 rounded-lg transition-colors font-medium"
              >
                <Download className="w-3.5 h-3.5" />
                Unduh QR
              </a>
            </div>
            <div className="flex justify-center bg-gray-50 rounded-xl p-4">
              <img
                src={`data:image/png;base64,${task.qrScreenshot}`}
                alt="QR Code Pendaftaran"
                className="max-w-full max-h-96 rounded-lg shadow"
              />
            </div>
            <p className="text-xs text-gray-500 text-center mt-3">
              Simpan QR code ini sebagai bukti pendaftaran Anda.
            </p>
          </div>
        )}

        {/* Actions */}
        {isActive && (
          <div className="flex gap-3">
            <button
              onClick={handleCancel}
              className="flex items-center gap-2 bg-yellow-50 text-yellow-700 border border-yellow-200 px-4 py-2.5 rounded-xl font-medium hover:bg-yellow-100 transition-colors text-sm"
            >
              <X className="w-4 h-4" />
              Batalkan Task
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
