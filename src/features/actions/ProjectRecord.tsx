import { useNavigate } from "react-router";
import { SaveStatus } from "@/components/SaveStatus";
import { newAction, type Action } from "@/lib/schema/actions";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { projectRecord } from "./actionLinks";
import { NewActionForm } from "./NewActionForm";
import { ProjectRecordTable } from "./ProjectRecordTable";

interface ProjectRecordProps {
  adapter: StorageAdapter;
  actions: Action[];
}

/**
 * Template p. 13: every action marked Done, newest first, each linking to its
 * page — the plan's history (docs/goals.md, *One list of actions*).
 */
export function ProjectRecord({ adapter, actions }: ProjectRecordProps) {
  const navigate = useNavigate();
  const saveActions = usePlanStore((state) => state.saveActions);
  const saveStatus = usePlanStore((state) => state.saves.actions.status);
  const saveError = usePlanStore((state) => state.saves.actions.error);

  async function recordFinished(title: string) {
    const action = newAction(title, { status: "done" });
    if (await saveActions(adapter, [...actions, action])) {
      void navigate(`/actions/${action.id}`);
      window.scrollTo(0, 0);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="heading-1">Project record</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          Keep track of your completed projects: every priority action marked Done, newest first. Marking one Done
          on its page asks when it finished, what it cost and any notes.
        </p>
        <div className="mt-2">
          <SaveStatus isDirty={false} status={saveStatus} error={saveError?.message} fallbackError="Couldn't save your actions." />
        </div>
      </div>
      <ProjectRecordTable actions={projectRecord(actions)} />
      <NewActionForm
        id="new-finished-project"
        label="A finished project that wasn't in your plan"
        addLabel="Record a finished project"
        onAdd={(title) => void recordFinished(title)}
      />
    </div>
  );
}
