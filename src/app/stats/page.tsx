import { StatisticsReportView } from "@/features/statistics/components/statistics-report";
import { getStatisticsReport } from "@/features/statistics/queries";

export default async function StatsPage() {
  const report = await getStatisticsReport();
  return <StatisticsReportView report={report} />;
}
