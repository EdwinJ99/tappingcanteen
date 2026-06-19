import DefaultLayout from "@/components/Layout/DefaultLayout";
import { requireSession } from "@/lib/session";
import Link from "next/link";

type ShortcutItem = {
  title: string;
  description: string;
  href: string;
  accent: string;
};

const shortcutItems: ShortcutItem[] = [
  {
    title: "Tapping",
    description:
      "Halaman operasional utama untuk menangkap input kartu RFID dan menampilkan log tapping harian secara langsung.",
    href: "/operator/tapping", // Mengarah ke halaman operator tempat tap kartu
    accent: "from-emerald-500 to-teal-500",
  },
  {
    title: "Transaction",
    description:
      "Akses penuh ke data tabel untuk memantau, memfilter, dan meninjau seluruh riwayat transaksi tapping yang masuk.",
    href: "/transactions", // Mengarah ke tabel data semua transaksi
    accent: "from-sky-500 to-emerald-500",
  },
  {
    title: "Analysis",
    description:
      "Visualisasi data interaktif dan grafik tren untuk mempermudah analisis aktivitas harian di setiap area.",
    href: "/analysis", // Mengarah ke halaman chart dan grafik
    accent: "from-indigo-500 to-sky-500",
  }
];

export default async function Home() {
  await requireSession();

  return (
    <DefaultLayout>
      <section className="space-y-6">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white/90 shadow-sm">
          <div className="bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.18),_transparent_36%),linear-gradient(135deg,_#0f172a,_#1e293b_58%,_#334155)] px-6 py-7 text-white md:px-8">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-200">
              Home
            </p>
            <h1 className="mt-3 text-3xl font-bold leading-tight md:text-4xl">
              Canteen Tapping Dashboard
            </h1>
            <p className="mt-3 max-w-3xl text-sm text-slate-200 md:text-base">
              Akses cepat ke modul manajemen kantin dan monitoring riwayat tapping utama dari satu home
              page.
            </p>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Quick Access
              </p>
              <h2 className="mt-2 text-xl font-bold text-slate-900">
                Modul Utama
              </h2>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {shortcutItems.length} menu
            </span>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {shortcutItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
              >
                <div
                  className={`h-2 w-20 rounded-full bg-gradient-to-r ${item.accent}`}
                />
                <h3 className="mt-4 text-lg font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">
                  {item.description}
                </p>
                <span className="mt-4 inline-flex items-center text-sm font-semibold text-slate-900">
                  Buka modul
                  <svg
                    viewBox="0 0 24 24"
                    className="ml-2 h-4 w-4 transition group-hover:translate-x-0.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path d="M5 12h14" />
                    <path d="m13 6 6 6-6 6" />
                  </svg>
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Workflow</p>
          <h2 className="mt-2 text-xl font-bold text-slate-900">Urutan Operasional</h2>

          <div className="mt-6 grid gap-4 lg:grid-cols-4">
            <WorkflowStep step="01" title="Planning" description="Set stock awal dan plan produksi harian." accent="bg-emerald-500" />
            <WorkflowStep step="02" title="Ordering" description="Buat order berdasarkan planning dan kebutuhan aktual." accent="bg-slate-900" />
            <WorkflowStep step="03" title="Delivery" description="Konfirmasi quantity yang benar-benar dikirim." accent="bg-amber-500" />
            <WorkflowStep step="04" title="Receiving" description="Input qty received dan ubah status order menjadi checked." accent="bg-sky-500" />
          </div>
        </section> */}
      </section>
    </DefaultLayout>
  );
}
