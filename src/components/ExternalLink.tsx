import { useState, type ReactNode } from "react";
import { log } from "@/lib/log";
import { openExternal } from "@/lib/tauri/opener";

/**
 * A link to a web page, opened in the user's browser. It stays a real
 * link (the address shows on hover and can be copied), but the click goes
 * through the opener — the app's window would otherwise ignore it.
 */
export function ExternalLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className={className}
        onClick={(event) => {
          event.preventDefault();
          setFailed(false);
          void openExternal(href).then((result) => {
            if (result.ok) return;
            log.warn(`Couldn't open ${href}`, result.message);
            setFailed(true);
          });
        }}
      >
        {children}
      </a>
      {failed && (
        <span role="alert" className="text-destructive">
          {" "}
          Couldn't open that — the address is {href}
        </span>
      )}
    </>
  );
}
