import type { OverallCondition } from "@/lib/schema/assessment";

/** Column headings for every answer, as the publications print them. */
export const ANSWER_LABELS: Record<string, string> = {
  yes: "Yes",
  no: "No",
  "not-sure": "Not sure",
  na: "N/A",
  ongoing: "Ongoing",
  completed: "Completed",
  "need-to-do": "Need to do",
  consider: "Consider",
};

/**
 * A column heading: the worksheet's own wording where it prints one
 * (`columnLabels`), else the usual — where the practice scale's N/A is
 * printed "N/A or not feasible".
 */
export function answerLabel(value: string, scale: string, columnLabels?: Record<string, string>): string {
  const own = columnLabels?.[value];
  if (own) return own;
  return scale === "practice" && value === "na" ? "N/A or not feasible" : (ANSWER_LABELS[value] ?? value);
}

export const CONDITION_LABELS: Record<OverallCondition, string> = {
  excellent: "Excellent",
  good: "Good",
  fair: "Fair",
  poor: "Poor",
  "not-sure": "Not sure",
};
