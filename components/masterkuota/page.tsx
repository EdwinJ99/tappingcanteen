"use client";

import { useEffect, useState } from "react";

type Kuota = { id: number; hari: string; jumlah: number };

export default function KuotaPageClient() {
  const [kuotaList, setKuotaList] = useState<Kuota[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchKuota() {
    const res = await fetch("/api/masterkuota");
    const data = await res.json();
    setKuotaList(data);
    setLoading(false);
  }

  useEffect(() => { fetchKuota(); }, []);

  async function handleUpdate(id: number, jumlah: number) {
    await fetch("/api/kuota", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, jumlah }),
    });
    fetchKuota();
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Master Kuota Harian</h1>
        <p className="text-sm text-slate-500">Atur batasan kuota untuk setiap hari dalam seminggu.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {loading ? <p>Memuat...</p> : kuotaList.map((k) => (
          <div key={k.id} className="rounded-xl border bg-white p-4 shadow-sm">
            <label className="block text-sm font-semibold text-slate-700">{k.hari}</label>
            <div className="mt-2 flex gap-2">
              <input
                type="number"
                value={k.jumlah}
                onChange={(e) => {
                  const newList = kuotaList.map(item => item.id === k.id ? {...item, jumlah: parseInt(e.target.value) || 0} : item);
                  setKuotaList(newList);
                }}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
              <button 
                onClick={() => handleUpdate(k.id, k.jumlah)}
                className="rounded-lg bg-slate-900 px-4 text-sm text-white hover:bg-slate-700"
              >
                Simpan
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}