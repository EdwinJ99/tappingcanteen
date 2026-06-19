import DefaultLayout from "@/components/Layout/DefaultLayout";
import KuotaPageClient from "@/components/masterkuota/page";
import { requireRole } from "@/lib/session";

export default async function KuotaPage() {
  await requireRole(["ADMIN"]);
  return (
    <DefaultLayout>
      <KuotaPageClient />
    </DefaultLayout>
  );
}