"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from "recharts";
import * as XLSX from "xlsx";

export default function ReportPageClient() {
  // Fungsi untuk mendapatkan tanggal lokal format YYYY-MM-DD (Aman dari pergeseran timezone ISO)
  const getLocalDateString = (date: Date) => {
    const offset = date.getTimezoneOffset();
    const localDate = new Date(date.getTime() - (offset * 60 * 1000));
    return localDate.toISOString().split('T')[0];
  };

  // Default: Tanggal 1 bulan ini s.d Hari ini waktu lokal
  const defaultStart = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  }, []);

  const defaultEnd = useMemo(() => {
    return getLocalDateString(new Date());
  }, []);

  const [dateRange, setDateRange] = useState({ start: defaultStart, end: defaultEnd });
  const [data, setData] = useState({ logs: [], chartDistribusi: [], chartTren: [], totalTap: 0, totalOrder: 0 });
  const [loading, setLoading] = useState(false);
  
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Fungsi Fetch Data Utama
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Ditambahkan t= agar browser tidak melakukan caching data API
      const res = await fetch(`/api/report?start=${dateRange.start}&end=${dateRange.end}&t=${Date.now()}`);
      if (!res.ok) throw new Error("Gagal mengambil data server");
      const json = await res.json();
      setData(json);
      setCurrentPage(1); // Reset halaman ke awal setiap data berubah
    } catch (error) {
      console.error("Error fetching report:", error);
    } finally {
      setLoading(false);
    }
  }, [dateRange.start, dateRange.end]);

  // Trigger otomatis saat halaman pertama kali dibuka
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totalPages = Math.ceil(data.logs.length / itemsPerPage);
  
  const currentLogs = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return data.logs.slice(start, start + itemsPerPage);
  }, [data.logs, currentPage, itemsPerPage]);

  const downloadExcel = () => {
    const ws = XLSX.utils.json_to_sheet(data.logs);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Laporan");
    XLSX.writeFile(wb, `Report_${dateRange.start}_to_${dateRange.end}.xlsx`);
  };

  return (
    <section className="space-y-6">
      {/* HEADER & FILTER */}
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Laporan Transaksi</h1>
          <div className="flex gap-2 mt-3">
            <input 
              type="date" 
              value={dateRange.start} 
              onChange={(e) => setDateRange({...dateRange, start: e.target.value})} 
              className="border rounded-lg px-3 py-1.5 text-sm"
            />
            <input 
              type="date" 
              value={dateRange.end} 
              onChange={(e) => setDateRange({...dateRange, end: e.target.value})} 
              className="border rounded-lg px-3 py-1.5 text-sm"
            />
            <button 
              onClick={fetchData} 
              className="bg-emerald-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-emerald-700 disabled:bg-slate-400"
              disabled={loading}
            >
              {loading ? "Memuat..." : "Filter"}
            </button>
          </div>
        </div>
        <button onClick={downloadExcel} className="bg-slate-900 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-slate-800 transition">Download Excel</button>
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-5 rounded-2xl border shadow-sm text-center">
            <p className="text-xs font-bold text-slate-400 uppercase">Total Tapping</p>
            <b className="text-4xl text-slate-800 mt-2 block">{loading ? "..." : data.totalTap}</b>
        </div>
        <div className="bg-amber-50 p-5 rounded-2xl border border-amber-100 text-center">
            <p className="text-xs font-bold text-amber-600 uppercase">Target Order</p>
            <b className="text-4xl text-amber-600 mt-2 block">{loading ? "..." : data.totalOrder}</b>
        </div>
        <div className="bg-emerald-50 p-5 rounded-2xl border border-emerald-100 text-center">
            <p className="text-xs font-bold text-emerald-600 uppercase">Sisa Kuota</p>
            <b className="text-4xl text-emerald-600 mt-2 block">{loading ? "..." : Math.max(0, data.totalOrder - data.totalTap)}</b>
        </div>
      </div>

      {/* CHARTS (Diberikan key unik dari stringify data agar otomatis re-render saat data bergeser) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" key={JSON.stringify(data)}>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-80">
          <h3 className="text-sm font-bold text-slate-400 mb-4 uppercase">Distribusi Divisi</h3>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.chartDistribusi}>
              <XAxis dataKey="name" fontSize={10}/>
              <Tooltip/>
              <Bar dataKey="value" fill="#0ea5e9" radius={[4,4,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-80">
          <h3 className="text-sm font-bold text-slate-400 mb-4 uppercase">Tren Harian</h3>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.chartTren}>
              <CartesianGrid strokeDasharray="3 3"/>
              <XAxis dataKey="date" fontSize={10}/>
              <Tooltip/>
              <Line type="monotone" dataKey="count" stroke="#10b981" strokeWidth={3}/>
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* TABEL DETAIL TRANSAKSI */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-center mb-4 gap-3">
          <h3 className="font-bold text-slate-800 uppercase tracking-wider text-sm">Detail Transaksi</h3>
          <select 
            value={itemsPerPage} 
            onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
            className="border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 focus:outline-none"
          >
            {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n} Data</option>)}
          </select>
        </div>

        <div className="border rounded-xl border-slate-100 overflow-hidden">
          <div className="overflow-y-auto" style={{ maxHeight: '450px' }}>
            <table className="w-full text-sm text-left border-collapse">
              <thead className="text-slate-400 uppercase text-xs bg-slate-50 sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="p-4 border-b">NoReg</th>
                  <th className="p-4 border-b">Nama</th>
                  <th className="p-4 border-b">Divisi</th>
                  <th className="p-4 border-b">Tanggal Transaksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={4} className="p-8 text-center text-slate-400">Memuat data...</td></tr>
                ) : currentLogs.length > 0 ? (
                  currentLogs.map((l: any, i: number) => (
                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 font-mono font-medium text-slate-700">{l.noreg}</td>
                      <td className="p-4 text-slate-800">{l.nama}</td>
                      <td className="p-4 text-slate-600">{l.divisi}</td>
                      {/* 🛠️ PERBAIKAN FORMAT TAMPILAN DI TERNARY TABLE ROW */}
<td className="p-4 text-slate-500 font-mono flex flex-col">
  <span className="font-sans font-medium text-slate-800">
    {l.tanggal ? new Date(l.tanggal).toLocaleDateString("id-ID", { year: 'numeric', month: 'long', day: 'numeric' }) : "-"}
  </span>
  <span className="text-xs text-slate-400">
    Jam: {l.waktu ? (() => {
      const d = new Date(l.waktu);
      const h = String(d.getUTCHours()).padStart(2, "0");
      const m = String(d.getUTCMinutes()).padStart(2, "0");
      const s = String(d.getUTCSeconds()).padStart(2, "0");
      return `${h}:${m}:${s}`;
    })() : "-"}
  </span>
</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={4} className="p-8 text-center text-slate-400">Tidak ada transaksi ditemukan</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* FOOTER PAGINATION */}
        <div className="flex items-center justify-between mt-4">
          <span className="text-xs text-slate-400">Menampilkan {currentLogs.length} dari {data.logs.length} data</span>
          <div className="flex gap-1">
            <button disabled={currentPage === 1 || loading} onClick={() => setCurrentPage(p => p - 1)} className="px-3 py-1 text-xs border rounded-lg hover:bg-slate-50 disabled:opacity-50">Prev</button>
            <span className="px-3 py-1 text-xs font-bold text-slate-700">{currentPage} / {totalPages || 1}</span>
            <button disabled={currentPage >= totalPages || loading} onClick={() => setCurrentPage(p => p + 1)} className="px-3 py-1 text-xs border rounded-lg hover:bg-slate-50 disabled:opacity-50">Next</button>
          </div>
        </div>
      </div>
    </section>
  );
}