import { DashboardOverview } from "@/features/dashboard/components/dashboard-overview";
import { getDashboardMetrics } from "@/features/dashboard/queries";

export default async function Home() {
  const metrics = await getDashboardMetrics();
  return <DashboardOverview metrics={metrics} />;
}
