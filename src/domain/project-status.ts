import type { ProjectStatus } from "./project-financials";

export type StatusTransition = {
  from: ProjectStatus;
  to: ProjectStatus;
};

export function canTransitionStatus(
  from: ProjectStatus,
  to: ProjectStatus,
): boolean {
  if (from === to) {
    return false;
  }

  if (from === "active" || from === "paused") {
    return to === "paused" || to === "completed" || to === "cancelled";
  }

  return to === "active";
}

export function validateStatusTransition(transition: StatusTransition): void {
  if (!canTransitionStatus(transition.from, transition.to)) {
    throw new Error(
      `Transition de statut interdite : ${transition.from} vers ${transition.to}`,
    );
  }
}
