import { Link } from "react-router";
import { HELP_TOPICS } from "./topics";

const linkClass = "underline underline-offset-2 hover:text-foreground";

/**
 * Help (docs/help.md): one page — the contents, then every topic in turn.
 * Links are router links with a hash (`/help#assessments`): the app uses a
 * hash router, so a plain `href="#…"` would replace the route.
 * ScrollRestoration brings the named topic into view.
 */
export function HelpGuide() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 id="contents" className="heading-1 scroll-mt-12">
          Help
        </h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          Short notes on the parts of Groundwork that no single page explains: how the sections of your plan connect,
          and the things you do only now and then.
        </p>
      </div>

      <nav aria-labelledby="contents-heading">
        <h2 id="contents-heading" className="heading-2">
          Contents
        </h2>
        <ul className="mt-2 flex flex-col gap-2">
          {HELP_TOPICS.map((topic) => (
            <li key={topic.slug} className="text-sm">
              <Link to={{ hash: topic.slug }} className={linkClass}>
                {topic.title}
              </Link>
              <span className="block text-muted-foreground">{topic.question}</span>
            </li>
          ))}
        </ul>
      </nav>

      {HELP_TOPICS.map(({ slug, title, Body }) => (
        <section key={slug} aria-labelledby={slug}>
          <h2 id={slug} className="heading-2 scroll-mt-12">
            {title}
          </h2>
          <div className="mt-3 flex max-w-prose flex-col gap-3 text-sm leading-relaxed text-foreground">
            <Body />
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            <Link to={{ hash: "contents" }} className={linkClass}>
              Back to contents
            </Link>
          </p>
        </section>
      ))}
    </div>
  );
}
