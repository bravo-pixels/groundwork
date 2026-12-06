import { useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { formatPlanDate, formatSeason } from "@/lib/schema/planDate";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { actionsWithReminderDone, currentSeason, pointsWithReminderDone, type Reminder } from "./reminderRules";
import { useReminders } from "./useReminders";

const linkClass = "text-foreground underline-offset-2 hover:underline";

function ReminderText({ reminder }: { reminder: Reminder }) {
  switch (reminder.kind) {
    case "action":
      return (
        <>
          <Link to={`/actions/${reminder.action.id}`} className={linkClass}>
            {reminder.which === "start" ? "Start: " : "Due: "}
            {reminder.action.title}
          </Link>
          <span className="block text-xs text-muted-foreground">
            {reminder.which === "start" ? "Planned to start" : "Planned to finish"} {formatPlanDate(reminder.date)}
          </span>
        </>
      );
    case "retake":
      return (
        <>
          <Link to={`/photos/${reminder.point.id}`} className={linkClass}>
            Retake the photo at {reminder.point.name}
          </Link>
          <span className="block text-xs text-muted-foreground">Photo point</span>
        </>
      );
    case "upkeep":
      return (
        <>
          <Link to={`/actions/${reminder.action.id}`} className={linkClass}>
            Upkeep: {reminder.action.title}
          </Link>
          <span className="block text-xs whitespace-pre-line text-muted-foreground">{reminder.visit.followUp}</span>
        </>
      );
  }
}

/** The *Reminders* note at the top of Overview (docs/reminders.md). Nothing when none are due. */
export function RemindersNote({ adapter }: { adapter: StorageAdapter }) {
  const reminders = useReminders();
  const actions = usePlanStore((state) => state.actions?.actions);
  const points = usePlanStore((state) => state.photoPoints?.points);
  const saveActions = usePlanStore((state) => state.saveActions);
  const savePhotoPoints = usePlanStore((state) => state.savePhotoPoints);
  const [saving, setSaving] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  if (!reminders || reminders.length === 0 || !actions || !points) return null;

  async function done(reminder: Reminder) {
    setSaving(reminder.key);
    const now = new Date();
    const ok =
      reminder.kind === "retake"
        ? await savePhotoPoints(adapter, pointsWithReminderDone(points!, reminder, now))
        : await saveActions(adapter, actionsWithReminderDone(actions!, reminder, now));
    setFailed(!ok);
    setSaving(null);
  }

  return (
    <section aria-labelledby="reminders-heading" className="rounded-lg border border-border bg-card p-4">
      <h2 id="reminders-heading" className="heading-2">
        Reminders for {formatSeason(currentSeason(new Date()))}
      </h2>
      <ul className="mt-1 divide-y divide-border">
        {reminders.map((reminder) => (
          <li key={reminder.key} className="flex items-start justify-between gap-4 py-2">
            <span className="min-w-0 text-sm">
              <ReminderText reminder={reminder} />
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="shrink-0"
              disabled={saving !== null}
              onClick={() => void done(reminder)}
            >
              Done for this season
            </Button>
          </li>
        ))}
      </ul>
      {failed && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          Couldn't save that. Try again.
        </p>
      )}
    </section>
  );
}
