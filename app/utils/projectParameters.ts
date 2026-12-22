import type { ExtendedProjectAccess } from "~~/shared/types";

export function fieldsTooltips(project: FullProject): string[] {
  return project.fields.map((p) => {
    return `${p.index}. "${p.label}" [${getFieldLabel(p.type)}]`;
  });
}

export function getPrettyRole(
  projectId: number,
  projectAccesses: ExtendedProjectAccess[] | undefined,
): string {
  const acc = projectAccesses?.find((pa) => pa.project.id === projectId);
  if (!acc) return "No access";
  let res = acc.role?.toLowerCase();
  if (!res) return "No access";
  res = `${res[0]?.toUpperCase()}${res.slice(1)}`;
  return res;
}
