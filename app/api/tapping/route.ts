import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { inputRaw, kantinId = 1 } = body;

    if (!inputRaw) {
      return NextResponse.json({ error: "Input kosong" }, { status: 400 });
    }

    // 1. Logika Pemotongan Otomatis 5 Digit di Awal
    const originalInput = inputRaw.trim();
    const alternativeInput =
      originalInput.length > 5 ? originalInput.substring(5) : originalInput;
    const alternativeWithoutZero = originalInput.replace(/^0+/, "");

    // 2. Cari data Employee di database
    const employee = await prisma.employee.findFirst({
      where: {
        OR: [
          { noreg: originalInput },
          { idCard: originalInput },
          { noreg: alternativeInput },
          { idCard: alternativeInput },
          { noreg: alternativeWithoutZero },
          { idCard: alternativeWithoutZero },
        ],
      },
    });

    if (!employee) {
      return NextResponse.json(
        { error: "Karyawan Tidak Ditemukan!" },
        { status: 404 }
      );
    }

    // 3. Set rentang waktu hari ini dengan format yang aman untuk database
    const sekarang = new Date();
    const tahun = sekarang.getFullYear();
    const bulan = String(sekarang.getMonth() + 1).padStart(2, "0");
    const tgl = String(sekarang.getDate()).padStart(2, "0");
    const tanggalHariIniString = `${tahun}-${bulan}-${tgl}`; // Hasil: "2026-06-18"

    const startOfDay = new Date(`${tanggalHariIniString}T00:00:00.000Z`);
    const endOfDay = new Date(`${tanggalHariIniString}T23:59:59.999Z`);

    // 4. VALIDASI DOUBLE TAPPING
    const sudahTapping = await prisma.transaksi.findFirst({
      where: {
        employeeId: employee.id,
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    if (sudahTapping) {
      return NextResponse.json(
        { error: "Sudah Tapping Hari Ini!" },
        { status: 400 }
      );
    }

    // Ambil string format waktu lokal (Contoh: "14:20:05") untuk dimasukkan ke @db.Time(6)
    const jam = String(sekarang.getHours()).padStart(2, "0");
    const menit = String(sekarang.getMinutes()).padStart(2, "0");
    const detik = String(sekarang.getSeconds()).padStart(2, "0");
    const waktuHariIniString = `${jam}:${menit}:${detik}`;

    // 5. SIMPAN ke tabel Transaksi
    await prisma.transaksi.create({
      data: {
        employeeId: employee.id,
        kantinId: Number(kantinId),

        // 🛠️ SINKRONISASI FORMAT TANGGAL & WAKTU UNTUK POSTGRESQL
        tanggal: new Date(tanggalHariIniString), // Mengisi @db.Date dengan objek ISO murni tanpa jam bias
        waktu: new Date(`${tanggalHariIniString}T${waktuHariIniString}.000Z`), // Mengisi @db.Time(6) dengan format ISO terisolasi

        noreg: employee.noreg || "-",
        nama: employee.nama || "Tanpa Nama",
        divisi: employee.divisi || "No Division",
      },
    });

    // 6. Kembalikan response sukses ke frontend
    return NextResponse.json({
      success: true,
      noreg: employee.noreg,
      nama: employee.nama,
      divisi: employee.divisi || "No Division",
      waktu: sekarang.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
    });
  } catch (error) {
    console.error("Prisma Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get("date"); // Contoh: "2026-06-20"

    // 1. Dapatkan string tanggal YYYY-MM-DD yang bersih
    let dateStr = dateParam;
    if (!dateStr) {
      const formatter = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
      dateStr = formatter.format(new Date());
    }

    // =========================================================
    // 🧠 LOGIKA FALLBACK QUOTA ORDER
    // =========================================================
    let targetOrder = 0;

    const planAdmin = await prisma.orderHarian.findUnique({
      where: { tanggal: dateStr },
    });

    if (planAdmin) {
      targetOrder = planAdmin.totalOrder;
    } else {
      // Kunci ke +07:00 agar penentuan "Nama Hari" untuk kuota default tidak meleset
      const targetDateObj = new Date(`${dateStr}T00:00:00+07:00`);
      const namaHari = targetDateObj.toLocaleDateString("en-US", { weekday: "long" });
      const kuotaDefault = await prisma.masterKuota.findUnique({
        where: { hari: namaHari },
      });
      targetOrder = kuotaDefault ? kuotaDefault.jumlah : 0;
    }
    // =========================================================

    // 2. ✨ PERBAIKAN UTAMA: Buat objek Date ISO murni khusus untuk tipe @db.Date PostgreSQL
    // Kita buat objek Date murni UTC berdasarkan string tanggal agar Prisma mencocokkannya secara presisi tanpa bias jam lokal
    const pasangTanggalIso = new Date(`${dateStr}T00:00:00.000Z`);

    const transaksiHariIni = await prisma.transaksi.findMany({
      where: {
        tanggal: pasangTanggalIso, // Menghilangkan bias konversi lokal server
      },
      orderBy: {
        waktu: "desc", 
      },
    });

    // 3. Mapping logs data
    const logs = transaksiHariIni.map((t) => {
      const dateObj = new Date(t.waktu);

      const hours = String(dateObj.getUTCHours()).padStart(2, "0");
      const minutes = String(dateObj.getUTCMinutes()).padStart(2, "0");
      const seconds = String(dateObj.getUTCSeconds()).padStart(2, "0");

      return {
        noreg: t.noreg || "-",
        nama: t.nama || "Tanpa Nama",
        divisi: t.divisi || "No Division",
        waktu: `${hours}:${minutes}:${seconds}`,
      };
    });

    return NextResponse.json({ 
      orderQty: targetOrder, 
      logs 
    });
  } catch (error) {
    console.error("Gagal get data logs:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}