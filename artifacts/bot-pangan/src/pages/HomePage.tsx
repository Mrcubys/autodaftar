import { useState } from "react";
import { useLocation } from "wouter";
import { Bot, Clock, Shield, Zap, ChevronRight, CheckCircle } from "lucide-react";

export default function HomePage() {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
      {/* Header */}
      <header className="bg-white border-b border-green-100 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-3">
          <div className="bg-green-600 rounded-xl p-2">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900">Bot Pangan Bersubsidi</h1>
            <p className="text-xs text-gray-500">Otomatis & Tepat Waktu</p>
          </div>
        </div>
      </header>

      {/* Hero */}
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-green-100 text-green-700 rounded-full px-4 py-2 text-sm font-medium mb-6">
            <Zap className="w-4 h-4" />
            Pendaftaran Otomatis & Super Cepat
          </div>
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Bot Pendaftaran<br />
            <span className="text-green-600">Pangan Bersubsidi</span>
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Isi data sekali, atur waktu pendaftaran, dan biarkan bot kami mendaftar secara otomatis dengan cepat dan tepat — termasuk mengerjakan captcha secara otomatis dengan AI.
          </p>
        </div>

        {/* Feature cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-green-100">
            <div className="bg-green-100 rounded-xl p-3 w-fit mb-4">
              <Clock className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Jadwal Presisi</h3>
            <p className="text-sm text-gray-600">
              Atur waktu pendaftaran hingga ke detik. Bot akan otomatis mendaftar tepat pada waktu yang ditentukan.
            </p>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-green-100">
            <div className="bg-green-100 rounded-xl p-3 w-fit mb-4">
              <Bot className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">AI Solver Captcha</h3>
            <p className="text-sm text-gray-600">
              Captcha gambar angka diselesaikan otomatis oleh AI. Tidak perlu input manual sama sekali.
            </p>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-green-100">
            <div className="bg-green-100 rounded-xl p-3 w-fit mb-4">
              <Shield className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Data Aman</h3>
            <p className="text-sm text-gray-600">
              Data hanya disimpan sementara di server dan digunakan khusus untuk proses pendaftaran.
            </p>
          </div>
        </div>

        {/* Website selection */}
        <h3 className="text-xl font-bold text-gray-900 text-center mb-6">Pilih Website Pendaftaran</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <button
            onClick={() => navigate("/daftar/dharma-jaya")}
            className="bg-white rounded-2xl p-6 shadow-sm border-2 border-green-100 hover:border-green-400 hover:shadow-md transition-all text-left group cursor-pointer"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="bg-green-600 rounded-xl p-3">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-green-600 group-hover:translate-x-1 transition-all" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">Dharma Jaya</h3>
            <p className="text-sm text-gray-500 mb-4">antreanpangsub.dharmajaya.co.id</p>
            <div className="space-y-2">
              {["Jenis Kartu", "Nomor Kartu / KJP", "NIK (KTP)", "Nomor KK", "Lokasi Pengambilan"].map(f => (
                <div key={f} className="flex items-center gap-2 text-sm text-gray-600">
                  <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                  {f}
                </div>
              ))}
            </div>
          </button>

          <button
            onClick={() => navigate("/daftar/pasar-jaya")}
            className="bg-white rounded-2xl p-6 shadow-sm border-2 border-green-100 hover:border-green-400 hover:shadow-md transition-all text-left group cursor-pointer"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="bg-emerald-600 rounded-xl p-3">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">Pasar Jaya</h3>
            <p className="text-sm text-gray-500 mb-4">antrianpanganbersubsidi.pasarjaya.co.id</p>
            <div className="space-y-2">
              {["Nama Lengkap", "Nomor KJP", "NIK (KTP)", "Nomor KK", "TTL", "Wilayah Pengambilan", "Lokasi Pengambilan", "Captcha (AI Otomatis)"].map(f => (
                <div key={f} className="flex items-center gap-2 text-sm text-gray-600">
                  <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  {f}
                </div>
              ))}
            </div>
          </button>
        </div>

        {/* Task monitor button */}
        <div className="text-center">
          <button
            onClick={() => navigate("/tasks")}
            className="inline-flex items-center gap-2 bg-gray-800 text-white px-6 py-3 rounded-xl font-medium hover:bg-gray-700 transition-colors"
          >
            <Clock className="w-4 h-4" />
            Lihat Status Task Pendaftaran
          </button>
        </div>
      </div>
    </div>
  );
}
