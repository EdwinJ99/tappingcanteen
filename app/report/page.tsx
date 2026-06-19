import DefaultLayout from "@/components/Layout/DefaultLayout";
import ReportPageClient from "@/components/report/ReportPageClient";
import { requireRole } from "@/lib/session";

export default async function ReportPage() {
  await requireRole(["ADMIN", "OPERATOR"]);
  return (
    <DefaultLayout>
      <ReportPageClient />
    </DefaultLayout>
  );
}