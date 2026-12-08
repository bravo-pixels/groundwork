import { useState } from "react";
import { Button } from "@/components/ui/button";
import { fileManagerName } from "@/lib/platform";
import { HAS_LOG_FILE, logFilePath, readLog } from "@/lib/tauri/logFile";
import { revealFile } from "@/lib/tauri/opener";

/**
 * Settings › About's *Problem log* lines (docs/logging.md): where the log is,
 * and a way to copy it into a report. Only in the desktop app; the browser
 * preview keeps no file.
 */
export function ProblemLog() {
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!HAS_LOG_FILE) return null;

  async function show() {
    setNotice(null);
    setError(null);
    const path = await logFilePath();
    const shown = path ? await revealFile(path) : { ok: false as const, message: "Its folder couldn't be found." };
    if (!shown.ok) setError(`Couldn't show it in ${fileManagerName()}: ${shown.message}`);
  }

  async function copy() {
    setNotice(null);
    setError(null);
    const text = await readLog();
    if (text === null) return setError("Couldn't read the log.");
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Copied. Read it over before you paste it into a report.");
    } catch {
      setError(`Couldn't copy the log. Show it in ${fileManagerName()} instead, and open the file.`);
    }
  }

  return (
    <div className="flex flex-col gap-1 text-sm text-muted-foreground">
      <p>
        <span className="font-medium text-foreground">Problem log.</span> Groundwork keeps a short record of errors on
        this computer. It holds no names, notes or folder locations, and it stays here unless you send it.
      </p>
      <p className="flex flex-wrap gap-x-4">
        <Button variant="link" className="h-auto p-0" onClick={() => void show()}>
          Show in {fileManagerName()}
        </Button>
        <Button variant="link" className="h-auto p-0" onClick={() => void copy()}>
          Copy the log
        </Button>
      </p>
      {notice && (
        <p role="status" className="text-foreground">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="break-words text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
