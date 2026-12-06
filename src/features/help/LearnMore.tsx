import { Link } from "react-router";
import { HELP_TOPICS } from "./topics";

/**
 * *Learn more* at the end of a page's intro paragraph, going to one Help topic
 * (docs/help.md, Decision 4). Only on the pages in that table: the ones that
 * depend on an idea they can't explain themselves. Its accessible name says
 * which topic, since "Learn more" alone doesn't.
 */
export function LearnMore({ topic }: { topic: string }) {
  const title = HELP_TOPICS.find((t) => t.slug === topic)?.title;
  return (
    <>
      {" "}
      <Link
        to={{ pathname: "/help", hash: topic }}
        aria-label={title ? `Learn more: ${title}` : "Learn more in Help"}
        className="whitespace-nowrap text-foreground underline underline-offset-2"
      >
        Learn more
      </Link>
    </>
  );
}
