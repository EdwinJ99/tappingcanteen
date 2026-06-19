import { authOptions } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const kuota = await prisma.masterKuota.findMany({ orderBy: { id: "asc" } });
  return NextResponse.json(kuota);
}

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id, jumlah } = await req.json();
  const updated = await prisma.masterKuota.update({
    where: { id },
    data: { jumlah: parseInt(jumlah) }
  });
  return NextResponse.json(updated);
}