import type { Project } from "@/data/repositories/types";

export function sortProjectsByDueDate(projects: Project[]): Project[] {
  return [...projects].sort((left, right) => {
    if (left.dueDate === null) return right.dueDate === null ? 0 : 1;
    if (right.dueDate === null) return -1;
    return left.dueDate.localeCompare(right.dueDate);
  });
}
