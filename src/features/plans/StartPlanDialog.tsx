import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Asks for the new plan's property name, which also names its folder. */
export function StartPlanDialog({ open, onClose, onStart }: { open: boolean; onClose: () => void; onStart: (name: string) => void }) {
  const [name, setName] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setName("");
    onStart(trimmed);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-md">
        <DialogTitle>Start a new plan</DialogTitle>
        <DialogDescription>Each plan is separate and has its own folder. Next you'll choose where to keep it.</DialogDescription>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="new-plan-name">Property name</Label>
            <Input id="new-plan-name" value={name} onChange={(event) => setName(event.target.value)} autoFocus />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!name.trim()}>
              Choose a place…
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
