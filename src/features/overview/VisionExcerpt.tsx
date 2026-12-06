import { Link } from "react-router";
import { excerpt, htmlText } from "./text";

/** The opening of the vision statement — the anchor for the rest of the plan (EM 9335). */
export function VisionExcerpt({ html }: { html: string }) {
  const text = htmlText(html);
  return (
    <section aria-labelledby="overview-vision" className="flex flex-col gap-2">
      <h2 id="overview-vision" className="heading-2">
        Your vision
      </h2>
      {text ? (
        <>
          <p className="max-w-prose font-serif text-base text-foreground">“{excerpt(text)}”</p>
          <p className="text-sm">
            <Link to="/vision" className="underline underline-offset-2">
              Edit vision
            </Link>
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          No vision yet —{" "}
          <Link to="/vision" className="text-foreground underline underline-offset-2">
            write one
          </Link>
          .
        </p>
      )}
    </section>
  );
}
