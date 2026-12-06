import { Button } from "@/components/ui/button";
import { RestoreDialogs } from "./RestoreDialogs";
import { useRestore } from "./useRestore";

/** A button that restores a backup: on the backups page and, as a quiet link, on the Welcome screen. */
export function RestoreFromBackup({ quiet = false }: { quiet?: boolean }) {
  const restore = useRestore();

  return (
    <div className={quiet ? "flex flex-col items-center gap-2" : "flex flex-col items-start gap-2"}>
      <Button variant={quiet ? "link" : "outline"} onClick={() => void restore.start()} disabled={restore.busy}>
        Restore from a backup{quiet ? "" : "…"}
      </Button>
      {restore.error && (
        <p role="alert" className="text-sm break-words text-destructive">
          {restore.error}
        </p>
      )}
      {restore.notice && <p className="text-sm text-muted-foreground">{restore.notice}</p>}
      <RestoreDialogs restore={restore} />
    </div>
  );
}
