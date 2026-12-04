import type { StatusHistory, WorkLog } from "@/data/repositories/types";

const statusLabels = {
  active: "Actif",
  paused: "En pause",
  completed: "Terminé",
  cancelled: "Annulé",
};

export function ProjectActivity({
  workLogs,
  statusHistory,
}: {
  workLogs: WorkLog[];
  statusHistory: StatusHistory[];
}) {
  const events = [
    ...workLogs.map((log) => ({
      id: log.id,
      date: log.workDate,
      text: log.note
        ? `Journée travaillée · ${log.note}`
        : "Journée travaillée",
    })),
    ...statusHistory.map((entry) => ({
      id: entry.id,
      date: entry.changedOn,
      text: entry.fromStatus
        ? `Statut : ${statusLabels[entry.fromStatus]} → ${statusLabels[entry.toStatus]}`
        : `Projet créé · ${statusLabels[entry.toStatus]}`,
    })),
  ].sort((left, right) => right.date.localeCompare(left.date));

  if (events.length === 0) {
    return (
      <p className="text-sm text-muted">
        Aucune journée ni modification de statut enregistrée.
      </p>
    );
  }

  return (
    <ol className="divide-y divide-border border-y border-border">
      {events.map((event) => (
        <li key={event.id} className="min-h-14 py-3 text-sm">
          <time dateTime={event.date} className="text-muted">
            {event.date}
          </time>
          <p className="mt-1">{event.text}</p>
        </li>
      ))}
    </ol>
  );
}
