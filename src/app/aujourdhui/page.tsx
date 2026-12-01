import { connection } from "next/server";

import { db } from "@/data";
import { todayInTimezone } from "@/domain/dates";
import { TodayList } from "@/features/today/components/today-list";

export default async function TodayPage() {
  await connection();
  const [profile, projects] = await Promise.all([
    db.auth.getCurrentUser(),
    db.projects.list("active"),
  ]);
  const workLogGroups = await Promise.all(
    projects.map((project) => db.workLogs.listByProject(project.id)),
  );
  const workLogs = workLogGroups.flat();

  return (
    <TodayList
      projects={projects}
      workLogs={workLogs}
      today={todayInTimezone(profile.timezone)}
    />
  );
}
