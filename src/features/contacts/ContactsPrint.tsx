import { byName, CONTACT_KIND_LABELS, type Contact } from "@/lib/schema/contacts";

/** Contacts on paper (docs/margin-objects.md, *Print*): one table, by name. */
export function ContactsPrint({ contacts }: { contacts: Contact[] }) {
  const cell = "border border-foreground/40 px-1.5 py-1 align-top";
  const head = `${cell} text-left font-sans text-[0.65rem] leading-tight font-semibold`;
  return (
    <table className="w-full table-fixed border-collapse text-xs">
      <thead>
        <tr>
          <th scope="col" className={`${head} w-[17%]`}>
            Name
          </th>
          <th scope="col" className={`${head} w-[20%]`}>
            Role and organization
          </th>
          <th scope="col" className={`${head} w-[16%]`}>
            Phone
          </th>
          <th scope="col" className={`${head} w-[23%]`}>
            Email
          </th>
          <th scope="col" className={head}>
            Notes
          </th>
        </tr>
      </thead>
      <tbody className="font-serif">
        {byName(contacts).map((contact) => (
          <tr key={contact.id} className="break-inside-avoid">
            <th scope="row" className={`${cell} text-left font-normal`}>
              {contact.name}
              {contact.kind && <span className="block font-sans text-[0.6rem]">{CONTACT_KIND_LABELS[contact.kind]}</span>}
            </th>
            <td className={cell}>{[contact.role, contact.organization].filter(Boolean).join(", ")}</td>
            <td className={`${cell} tabular-nums`}>{contact.phone}</td>
            <td className={`${cell} wrap-break-word`}>{contact.email}</td>
            <td className={`${cell} whitespace-pre-line`}>
              {[contact.address, contact.website, contact.notes].filter(Boolean).join("\n")}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
