import { useOutletContext } from "react-router";
import { ContactsList } from "@/features/contacts/ContactsList";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

/** Contacts (docs/margin-objects.md). */
export function ContactsPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const contacts = usePlanStore((state) => state.contacts);
  const actions = usePlanStore((state) => state.actions);

  // RequirePlanFolder only renders this route once the plan (and so all of these) is ready.
  if (!contacts || !actions) return null;

  return <ContactsList adapter={adapter} contacts={contacts.contacts} actions={actions.actions} />;
}
