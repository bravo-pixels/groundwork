import { CalendarPlus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { chooseCalendarDestination, writeCalendarFile } from "@/lib/tauri/calendarFile";
import { openFile } from "@/lib/tauri/opener";
import { calendarSummary } from "./calendarEvents";
import { calendarFileName, icsText } from "./icsText";
import { useCalendarEvents } from "./useCalendarEvents";

/** *Add to calendar…* on the Timeline page (docs/calendar.md): the plan's upcoming dates as one calendar file. */
export function AddToCalendar() {
  const calendar = useCalendarEvents();
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!calendar) return null;
  const { events, propertyName } = calendar;
  const parts = calendarSummary(events);

  function openChange(next: boolean) {
    setOpen(next);
    if (next) return;
    setSaved(null);
    setError(null);
  }

  async function saveFile() {
    setError(null);
    setSaved(null);
    const dest = await chooseCalendarDestination(calendarFileName(propertyName));
    if (!dest.ok) return setError(`Couldn't save the calendar file: ${dest.message}`);
    if (dest.value === null) return;
    const written = await writeCalendarFile(dest.value, icsText(events, new Date()));
    if (!written.ok) return setError(`Couldn't save the calendar file: ${written.message}`);
    setSaved(dest.value);
  }

  async function openInCalendar(path: string) {
    setError(null);
    const opened = await openFile(path);
    if (!opened.ok) setError(`Couldn't open it in Calendar: ${opened.message}`);
  }

  return (
    <>
      {/* Opened with state, not DialogTrigger: Button has no forwardRef under React 18. */}
      <Button variant="outline" onClick={() => setOpen(true)}>
        <CalendarPlus aria-hidden="true" />
        Add to calendar…
      </Button>
      <Dialog open={open} onOpenChange={openChange}>
        <DialogContent className="max-w-md">
          <DialogTitle>Add to calendar</DialogTitle>
          <DialogDescription>
            Saves your plan's upcoming dates as one calendar file. Each is a reminder at 9 a.m. on its day.
          </DialogDescription>

          {events.length === 0 ? (
            <p className="text-sm text-foreground">
              Nothing to add yet. Give a priority action a start or target date, or ask to be reminded to retake a photo,
              and it will go in.
            </p>
          ) : (
            <>
              <p className="text-sm text-foreground">
                {events.length} {events.length === 1 ? "thing" : "things"} from your plan: {parts.join(" · ")}.
              </p>
              <p className="text-sm text-muted-foreground">
                Add it to a calendar of its own called “Groundwork”. To bring it up to date later, delete that calendar
                and add a new file.
              </p>
            </>
          )}

          {saved ? (
            <div role="status" className="flex flex-col items-start gap-2 text-sm text-foreground">
              <p className="break-words">Saved {saved.split(/[/\\]/).pop()}.</p>
              <Button onClick={() => void openInCalendar(saved)}>Open in Calendar</Button>
              <p className="text-muted-foreground">
                Using Google Calendar? On its website, open Settings, then Import, and choose this file.
              </p>
            </div>
          ) : (
            <div className="flex justify-end">
              <Button onClick={() => void saveFile()} disabled={events.length === 0}>
                Save calendar file…
              </Button>
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm break-words text-destructive">
              {error}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
