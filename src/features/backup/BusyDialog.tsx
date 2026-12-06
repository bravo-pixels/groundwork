import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

/**
 * Holds the window while a backup or restore runs, so nothing is edited
 * partway through. It can't be dismissed, so its close button is hidden.
 */
export function BusyDialog({ message }: { message: string | null }) {
  return (
    <Dialog open={message !== null} onOpenChange={() => undefined}>
      <DialogContent className="max-w-sm [&>button]:hidden" aria-describedby={undefined}>
        <DialogTitle>{message}</DialogTitle>
        <p className="text-sm text-muted-foreground">A plan with many photos can take a few minutes.</p>
      </DialogContent>
    </Dialog>
  );
}
