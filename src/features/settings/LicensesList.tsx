import { useEffect, useState } from "react";
import { LicenseEntry } from "./LicenseEntry";
import { loadLicenses, type LicensedPackage, type Licenses } from "./licenses";

/** Open-source licenses, from Settings › About (docs/going-public.md, *License notices*). */
export function LicensesList() {
  const [licenses, setLicenses] = useState<Licenses | null | "loading">("loading");

  useEffect(() => {
    let cancelled = false;
    void loadLicenses().then((loaded) => !cancelled && setLicenses(loaded));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="heading-1">Open-source licenses</h1>
        <p className="text-sm text-muted-foreground">
          Groundwork is built on open-source software. These are the packages inside this copy, each with its license.
          Open one to read its license in full. The source code of each one is published: the window's on npmjs.com,
          the program's on crates.io, under the name and version shown.
        </p>
      </div>
      {licenses === "loading" ? null : licenses === null ? (
        <p className="text-sm text-muted-foreground">
          This list is made when Groundwork is built, so this preview doesn't have one.
        </p>
      ) : (
        groups(licenses).map(({ title, items }) => (
          <section key={title} className="flex flex-col gap-1">
            <h2 className="heading-2">
              {title} <span className="text-base font-normal text-muted-foreground">({items.length})</span>
            </h2>
            <ul>
              {items.map((item) => (
                <li key={`${item.name}@${item.version}`}>
                  <LicenseEntry item={item} text={licenses.texts[item.text] ?? ""} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

function groups(licenses: Licenses): { title: string; items: LicensedPackage[] }[] {
  return [
    { title: "The window and its fonts", items: licenses.npm },
    { title: "The program underneath", items: licenses.rust },
  ];
}
