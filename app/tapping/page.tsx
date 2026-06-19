"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";

type LogItem = {
  noreg: string;
  nama: string;
  divisi: string;
  waktu: string;
};

export default function TappingPage() {
  const [inputVal, setInputVal] = useState("");
  const [orderQty, setOrderQty] = useState<number>(0);
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [flashEmployee, setFlashEmployee] = useState<LogItem | null>(null);
  const [flashError, setFlashError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  // ✨ FIX: Mengambil string tanggal (YYYY-MM-DD) berdasarkan zona waktu lokal (WIB) murni tanpa terpengaruh jam UTC
  const getTodayString = () => {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return formatter.format(new Date()); // Menghasilkan format pasti murni "YYYY-MM-DD"
  };

  const [filterDate, setFilterDate] = useState(getTodayString());

  const inputRef = useRef<HTMLInputElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // 🔄 Fetch data log transaksi
  const fetchTappingLogs = async (dateStr: string) => {
    setIsLoadingLogs(true);
    try {
      const res = await fetch(`/api/tapping?date=${dateStr}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
        setOrderQty(data.orderQty || 0);
      }
    } catch (err) {
      console.error("Gagal memuat data tapping:", err);
    } finally {
      setIsLoadingLogs(false);
    }
  };

  useEffect(() => {
    fetchTappingLogs(filterDate);
  }, [filterDate]);

  useEffect(() => {
    inputRef.current?.focus();

    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch((err) => {
        console.error(`Gagal masuk mode fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  const playBeep = (frequency: number, duration: number) => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext ||
        (window as any).webkitAudioContext)();
    }
    const ctx = audioContextRef.current;
    const osc = ctx.createOscillator();
    osc.frequency.value = frequency;
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  };

  const handleKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (!inputVal.trim()) return;
      setErrorMessage("");
      setFlashError(null);

      try {
        const res = await fetch("/api/tapping", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ inputRaw: inputVal }),
        });

        const data = await res.json();

        if (!res.ok) {
          setFlashError(`${data.error} (${inputVal})`);
          playBeep(220, 0.35);
          setInputVal("");
          setTimeout(() => {
            setFlashError(null);
            inputRef.current?.focus();
          }, 1500);
          return;
        }

        const newLog: LogItem = {
          noreg: data.noreg,
          nama: data.nama,
          divisi: data.divisi,
          waktu: data.waktu,
        };

        playBeep(850, 0.1);
        setFlashEmployee(newLog);

        //  KODE BARU (Sudah diperbaiki)
        const tanggalTransaksiBaru = getTodayString();

        if (filterDate === tanggalTransaksiBaru) {
          setLogs((prev) => [newLog, ...prev]);
        }

        setTimeout(() => {
          setFlashEmployee(null);
          inputRef.current?.focus();
        }, 1500);
      } catch (err) {
        setErrorMessage("Koneksi ke server terputus");
        setFlashError("Koneksi ke server terputus");
        playBeep(220, 0.35);
        setTimeout(() => setFlashError(null), 1500);
      }

      setInputVal("");
    }
  };

  const totalTap = logs.length;
  const sisaOrder = Math.max(orderQty - totalTap, 0);

  return (
    <div
      ref={containerRef}
      className="h-screen w-screen bg-slate-50 text-slate-800 p-6 font-sans flex flex-col justify-between relative overflow-hidden"
    >
      {/* HEADER NAVIGASI */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-800 transition shadow-sm"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Kembali ke Home
          </Link>
          <div className="h-4 w-px bg-slate-300" />
          <h2 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <span>🍽️</span> OPERATOR MODE — CANTEEN TAPPING
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleFullscreen}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-medium transition shadow-sm ${
              isFullscreen
                ? "bg-amber-50 border-amber-300 text-amber-700 hover:bg-amber-100"
                : "bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {isFullscreen ? (
                <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7" />
              ) : (
                <path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" />
              )}
            </svg>
            {isFullscreen ? "Keluar Fullscreen" : "Aktifkan Layar Penuh"}
          </button>

          <div className="text-xs bg-emerald-100 text-emerald-800 font-semibold px-2.5 py-1 rounded-full border border-emerald-200">
            Kantin Terhubung
          </div>
        </div>
      </div>

      {/* BODY UTAMA LAYOUT */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 my-6 overflow-hidden">
        <div className="lg:col-span-1 flex flex-col gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Sensor Reader Input
            </label>
            <input
              ref={inputRef}
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={() => inputRef.current?.focus()}
              placeholder="Tap Card / NoReg"
              className="w-full text-3xl text-center p-4 bg-slate-50 border-2 border-slate-200 text-slate-800 rounded-xl focus:outline-none focus:border-emerald-500 font-mono tracking-widest transition-all shadow-inner"
            />
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Target Order Hari Ini
            </span>
            <div className="text-3xl font-black text-slate-700 mt-2 font-mono">
              {orderQty}{" "}
              <span className="text-sm font-normal text-slate-400">Porsi</span>
            </div>
            <p className="text-[10px] text-amber-500 font-medium mt-1">
              🔒 Dikunci oleh Sistem Admin
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex-1 flex flex-col justify-around gap-3">
            <div className="text-center bg-slate-50 p-3 rounded-xl border border-slate-100 flex-1 flex flex-col justify-center">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Total Input (Tap)
              </span>
              <b className="text-4xl text-slate-800 font-mono mt-1">
                {totalTap}
              </b>
            </div>
            <div className="text-center bg-amber-50/60 p-3 rounded-xl border border-amber-100 flex-1 flex flex-col justify-center">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600/80">
                Target Order
              </span>
              <b className="text-4xl text-amber-600 font-mono mt-1">
                {orderQty}
              </b>
            </div>
            <div className="text-center bg-emerald-50 p-3 rounded-xl border border-emerald-100 flex-1 flex flex-col justify-center">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Sisa Kuota
              </span>
              <b className="text-4xl text-emerald-600 font-mono mt-1">
                {sisaOrder}
              </b>
            </div>
          </div>
        </div>

        {/* PANEL KANAN */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <span>📋</span> Live Log Tapping Harian
            </h3>
            <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Tanggal Log:
              </span>
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="bg-white border border-slate-300 text-sm font-semibold text-slate-700 px-2 py-0.5 rounded-md focus:outline-none focus:border-emerald-500 text-center font-mono cursor-pointer"
              />
            </div>
          </div>

          <div className="overflow-x-auto flex-1 border border-slate-100 rounded-xl relative">
            {isLoadingLogs && (
              <div className="absolute inset-0 bg-white/50 backdrop-blur-[1px] flex items-center justify-center z-20 font-semibold text-sm text-slate-500">
                Memuat data log...
              </div>
            )}
            <table className="w-full border-collapse text-left text-sm text-slate-600">
              <thead className="sticky top-0 bg-slate-100 z-10 border-b border-slate-200">
                <tr className="text-xs font-bold uppercase text-slate-500">
                  <th className="p-3">NoReg</th>
                  <th className="p-3">Nama</th>
                  <th className="p-3">Divisi</th>
                  <th className="p-3">Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((item, index) => (
                  <tr
                    key={index}
                    className={`font-mono transition-colors ${
                      index === 0 && filterDate === getTodayString()
                        ? "bg-emerald-50 text-emerald-800 font-bold border-y-2 border-emerald-200/80"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <td className="p-3 font-medium">{item.noreg}</td>
                    <td className="p-3 font-sans text-slate-800">
                      {item.nama}
                    </td>
                    <td className="p-3 font-sans text-slate-500">
                      {item.divisi}
                    </td>
                    <td className="p-3 text-slate-400">{item.waktu}</td>
                  </tr>
                ))}
                {logs.length === 0 && !isLoadingLogs && (
                  <tr>
                    <td
                      colSpan={4}
                      className="text-center py-16 text-slate-400 font-sans"
                    >
                      Belum ada transaksi tapping masuk pada tanggal ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div className="text-center text-xs text-slate-400 border-t border-slate-200 pt-3">
        Toyota HR Division © 2026 — Canteen System v1.0
      </div>

      {/* OVERLAY SUKSES */}
      {flashEmployee && (
        <div className="fixed inset-0 bg-white/95 backdrop-blur-md flex flex-col justify-center items-center z-[999]">
          <div className="bg-emerald-50 border border-emerald-100 px-8 py-10 rounded-3xl shadow-xl flex flex-col items-center max-w-xl w-full mx-4">
            <div className="w-16 h-16 bg-emerald-500 text-white rounded-full flex items-center justify-center mb-6">
              <svg
                viewBox="0 0 24 24"
                className="h-8 w-8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div className="text-2xl text-slate-400 font-mono mb-2 tracking-widest">
              {flashEmployee.noreg}
            </div>
            <div className="text-5xl font-black text-slate-800 text-center leading-tight tracking-tight mb-4">
              {flashEmployee.nama}
            </div>
            <div className="text-lg font-medium text-emerald-600 bg-emerald-100/50 px-4 py-1 rounded-full">
              {flashEmployee.divisi}
            </div>
            <div className="text-xs text-slate-400 mt-6 font-mono">
              Tapped at: {flashEmployee.waktu}
            </div>
          </div>
        </div>
      )}

      {/* OVERLAY GAGAL / ERROR */}
      {flashError && (
        <div className="fixed inset-0 bg-white/95 backdrop-blur-md flex flex-col justify-center items-center z-[999]">
          <div className="bg-rose-50 border border-rose-100 px-8 py-10 rounded-3xl shadow-xl flex flex-col items-center max-w-xl w-full mx-4">
            <div className="w-16 h-16 bg-rose-500 text-white rounded-full flex items-center justify-center mb-6">
              <svg
                viewBox="0 0 24 24"
                className="h-8 w-8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </div>
            <div className="text-xl text-rose-400 font-semibold tracking-wider uppercase mb-2">
              Akses Ditolak
            </div>
            <div className="text-4xl font-black text-rose-700 text-center leading-tight tracking-tight mb-4">
              {flashError.split(" (")[0]}
            </div>
            <div className="text-md font-mono font-bold text-slate-500 bg-slate-100 px-4 py-1.5 rounded-lg border border-slate-200">
              Input:{" "}
              {flashError.substring(
                flashError.indexOf("(") + 1,
                flashError.lastIndexOf(")")
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
