import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, RefreshCw, Clock, CheckCircle, XCircle, AlertCircle, Bot, Trash2, X } from "lucide-react";
import { listTasks, cancelTask, deleteTask, type RegistrationTask, formatStatus, getStatusColor } from "@/lib/api";

export default function TasksPage() {
  const [, navigate] = useLocation();
  const [tasks, setTasks] = useState<RegistrationTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadTasks = async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const data = await listTasks();
      setTasks(data);
    } catch (err) {
      console.error("Failed to load tasks", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadTasks();
    const interval = setInterval(() => loadTasks(), 3000);
    return () => clearInterval(interval);
  }, []);

  const handleCancel = async (id: number) => {
    if (!confirm("Yakin ingin membatalkan task ini?")) return;
    try {
      await cancelTask(id);
      await loadTasks();
    } catch (err) {
      alert("Gagal membatalkan task");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Yakin ingin menghapus task ini?")) return;
    try {
      await deleteTask(id);
      await loadTasks();
    } catch (err) {
      alert("Gagal menghapus task");
    }
  };

  const StatusIcon = ({ status }: { status: string }) => {
    switch (status) {
      case "pending": return <Clock className="w-4 h-4" />;
      case "running": return <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />;
      case "success": return <CheckCircle className="w-4 h-4" />;
      case "failed": return <XCircle className="w-4 h-4" />;
      case "cancelled": return <X className="w-4 h-4" />;
      default: return <AlertCircle className="w-4 h-4" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
      <header className="bg-white border-b border-green-100 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/")} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div className="bg-green-600 rounded-xl p-2">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-base font-bold text-gray-900">Daftar Task Bot</h1>
          </div>
          <button
            onClick={() => loadTasks(true)}
            disabled={refreshing}
            className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-lg transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {loading ? (
          <div className="text-center py-16">
            <div className="w-8 h-8 border-2 border-green-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-gray-500">Memuat tasks...</p>
          </div>
        ) : tasks.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-12 text-center">
            <Bot className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Belum ada task</h3>
            <p className="text-gray-500 mb-6">Buat jadwal pendaftaran pertama Anda</p>
            <button
              onClick={() => navigate("/")}
              className="bg-green-600 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-green-700 transition-colors"
            >
              Buat Task Baru
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-gray-500">{tasks.length} task ditemukan — auto-refresh setiap 3 detik</p>
            {tasks.map(task => (
              <div key={task.id} className="bg-white rounded-2xl shadow-sm border border-green-100 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-sm font-bold text-gray-500">#{task.id}</span>
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${getStatusColor(task.status)}`}>
                        <StatusIcon status={task.status} />
                        {formatStatus(task.status)}
                      </span>
                      <span className="text-sm font-semibold text-gray-800">
                        {task.website === "dharma_jaya" ? "Dharma Jaya" : "Pasar Jaya"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                      <div>
                        <span className="text-gray-500">Jadwal:</span>{" "}
                        <span className="font-medium text-gray-800">
                          {new Date(task.scheduledTime).toLocaleString("id-ID")}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-500">Dibuat:</span>{" "}
                        <span className="text-gray-700">
                          {new Date(task.createdAt).toLocaleString("id-ID")}
                        </span>
                      </div>
                    </div>

                    {/* Data summary */}
                    {task.dharmaJayaData && (
                      <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2.5 mb-2">
                        NIK: {task.dharmaJayaData.nik} | KJP: {task.dharmaJayaData.nomorKartu} | Lokasi: {task.dharmaJayaData.lokasiPengambilan}
                      </div>
                    )}
                    {task.pasarJayaData && (
                      <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2.5 mb-2">
                        {task.pasarJayaData.nama} | NIK: {task.pasarJayaData.nik} | {task.pasarJayaData.lokasiPengambilan}
                      </div>
                    )}

                    {task.result && (
                      <div className={`text-sm rounded-lg px-3 py-2 ${task.status === "success" ? "bg-green-50 text-green-700" : task.status === "failed" ? "bg-red-50 text-red-700" : "bg-gray-50 text-gray-700"}`}>
                        {task.result}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 flex-shrink-0">
                    <button
                      onClick={() => navigate(`/tasks/${task.id}`)}
                      className="text-xs bg-green-50 text-green-700 hover:bg-green-100 px-3 py-1.5 rounded-lg transition-colors font-medium"
                    >
                      Detail
                    </button>
                    {(task.status === "pending" || task.status === "running") && (
                      <button
                        onClick={() => handleCancel(task.id)}
                        className="text-xs bg-yellow-50 text-yellow-700 hover:bg-yellow-100 px-3 py-1.5 rounded-lg transition-colors font-medium flex items-center gap-1"
                      >
                        <X className="w-3 h-3" />
                        Batal
                      </button>
                    )}
                    {(task.status === "success" || task.status === "failed" || task.status === "cancelled") && (
                      <button
                        onClick={() => handleDelete(task.id)}
                        className="text-xs bg-red-50 text-red-700 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-colors font-medium flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
