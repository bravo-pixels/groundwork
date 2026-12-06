import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WrappingInput } from "@/components/ui/wrapping-input";

interface NewActionFormProps {
  id: string;
  label: string;
  addLabel: string;
  onAdd: (title: string) => void;
}

/** A title box and an Add button — a new action starts with just its title. */
export function NewActionForm({ id, label, addLabel, onAdd }: NewActionFormProps) {
  const [title, setTitle] = useState("");
  const add = () => {
    if (!title.trim()) return;
    onAdd(title.trim());
    setTitle("");
  };
  return (
    <div className="flex items-end gap-2">
      <div className="grid flex-1 gap-1">
        <label htmlFor={id} className="text-xs text-muted-foreground">
          {label}
        </label>
        <WrappingInput
          id={id}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              add();
            }
          }}
        />
      </div>
      <Button type="button" variant="outline" onClick={add} disabled={!title.trim()}>
        <Plus aria-hidden="true" />
        {addLabel}
      </Button>
    </div>
  );
}
