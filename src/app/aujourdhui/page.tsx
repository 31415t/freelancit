import { connection } from "next/server";

import { db } from "@/data";
import { TodayList } from "@/features/today/components/today-list";

export default async function TodayPage() {
  await connection();
  const projects = await db.projects.list("active");
  const workLogs = (
    await Promise.all(
      projects.map((project) => db.workLogs.listByProject(project.id)),
    )
  ).flat();

  return <TodayList projects={projects} workLogs={workLogs} />;
}
