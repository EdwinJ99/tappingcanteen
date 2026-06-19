import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (
    !session ||
    (session.user?.role !== "ADMIN" && session.user?.role !== "OPERATOR")
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);

  // --- LOGIKA DEFAULT BULAN INI (WIB) ---
  const now = new Date();
  const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
  const defaultEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0];

  const startStr = searchParams.get("start") || defaultStart;
  const endStr = searchParams.get("end") || defaultEnd;

  // 1. ✨ FIX UTAMA: Query presisi langsung mengarah ke kolom tanggal (@db.Date)
  const logs = await prisma.transaksi.findMany({
    where: {
      tanggal: {
        gte: new Date(`${startStr}T00:00:00.000Z`),
        lte: new Date(`${endStr}T00:00:00.000Z`),
      },
    },
    orderBy: { 
      createdAt: "desc" 
    },
  });

  // 2. Ambil target order sesuai rentang tanggal filter
  const orderHarian = await prisma.orderHarian.findMany({
    where: {
      tanggal: { gte: startStr, lte: endStr },
    },
  });

  const totalOrder = orderHarian.reduce(
    (acc, curr) => acc + (curr.totalOrder || 0),
    0
  );

  // 3. Logic Distribusi Divisi
  const dist = logs.reduce((acc: any, curr) => {
    const divisi = curr.divisi || "Unknown";
    acc[divisi] = (acc[divisi] || 0) + 1;
    return acc;
  }, {});

  // 4. ✨ FIX UTAMA: Ambil tanggal murni dari database tanpa bias .toISOString() UTC
  const trend = logs.reduce((acc: any, curr) => {
    // Karena curr.tanggal adalah objek Date murni dari PostgreSQL (@db.Date),
    // kita ekstrak string YYYY-MM-DD murni dengan memisahkan ISO stringnya langsung.
    const d = new Date(curr.tanggal).toISOString().split("T")[0];
    acc[d] = (acc[d] || 0) + 1;
    return acc;
  }, {});

  const sortedTrend = Object.entries(trend)
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return NextResponse.json({
    logs,
    totalTap: logs.length,
    totalOrder,
    chartDistribusi: Object.entries(dist).map(([name, value]) => ({
      name,
      value,
    })),
    chartTren: sortedTrend,
  });
}