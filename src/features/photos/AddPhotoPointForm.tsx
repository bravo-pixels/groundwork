import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { newPhotoPoint } from "@/lib/schema/photoPoints";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import type { NewPointRequest } from "./photoList";

interface AddPhotoPointFormProps {
  adapter: StorageAdapter;
  /**
   * Set when the Photos page was opened from a zone or an action
   * (`newPointPath`): the new point looks over these zones, the action is
   * watched from it, and the name field is ready to type in.
   */
  request?: NewPointRequest | null;
}

/** Names a new photo point, saves it and opens its page. Photo points are made only on the Photos page. */
export function AddPhotoPointForm({ adapter, request = null }: AddPhotoPointFormProps) {
  const savePhotoPoints = usePlanStore((state) => state.savePhotoPoints);
  const saveActions = usePlanStore((state) => state.saveActions);
  const zones = usePlanStore((state) => state.zones?.zones ?? []);
  const actions = usePlanStore((state) => state.actions?.actions ?? []);
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const zoneIds = request?.zoneIds ?? [];
  const action = request?.actionId ? actions.find((a) => a.id === request.actionId) : undefined;
  const zoneNames = zoneIds.map((id) => zones.find((zone) => zone.id === id)?.name).filter(Boolean);

  useEffect(() => {
    if (!request) return;
    input.current?.scrollIntoView({ block: "center" });
    input.current?.focus();
  }, [request]);

  async function addPoint(event: React.FormEvent) {
    event.preventDefault();
    if (isAdding) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Name the photo point — where it is, like “North gate” or “Creek crossing”.");
      return;
    }
    setError(null);
    setIsAdding(true);
    const point = newPhotoPoint(trimmed, zoneIds);
    const points = usePlanStore.getState().photoPoints?.points ?? [];
    if (!(await savePhotoPoints(adapter, [...points, point]))) {
      setIsAdding(false);
      setError(`${usePlanStore.getState().saves.photoPoints.error?.message ?? "Couldn't add the photo point."} Try again.`);
      return;
    }
    if (action) {
      const latest = usePlanStore.getState().actions?.actions ?? [];
      const watched = latest.map((a) =>
        a.id === action.id ? { ...a, monitoring: { ...a.monitoring, pointIds: [...a.monitoring.pointIds, point.id] } } : a,
      );
      if (!(await saveActions(adapter, watched))) {
        setIsAdding(false);
        setError(`${trimmed} was added, but it isn't on “${action.title}” yet. Choose it under Before and after on the action's page.`);
        return;
      }
    }
    setIsAdding(false);
    navigate(`/photos/${point.id}`);
  }

  return (
    <>
      <form onSubmit={addPoint} className="flex flex-wrap items-end gap-2">
        <div className="grid gap-1">
          <Label htmlFor="new-photo-point-name" className="text-xs text-muted-foreground">
            New photo point
          </Label>
          <Input
            ref={input}
            id="new-photo-point-name"
            className="w-64"
            placeholder="Pond outlet"
            value={name}
            aria-invalid={error ? true : undefined}
            aria-describedby={[error && "new-photo-point-error", request && "new-photo-point-for"].filter(Boolean).join(" ") || undefined}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <Button type="submit" variant="outline" disabled={isAdding}>
          <Plus aria-hidden="true" />
          Add photo point
        </Button>
      </form>
      {request && (zoneNames.length > 0 || action) && (
        <p id="new-photo-point-for" className="max-w-prose text-sm text-muted-foreground">
          {zoneNames.length > 0 && `It will look over ${zoneNames.join(" and ")}. `}
          {action && `It will give “${action.title}” its before and after.`}
        </p>
      )}
      {error && (
        <p id="new-photo-point-error" role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </>
  );
}
