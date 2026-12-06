import { Link } from "react-router";
import { HelpQuestion } from "../HelpQuestion";

/*
 * Describes: the sidebar (NAV_GROUPS in src/lib/navigation.ts, docs/sidebar.md), the status
 * marker (StatusMarker.tsx, docs/overview.md), docs/plan-template-mapping.md.
 * If a sidebar group or label changes, change it here too.
 */

const linkClass = "underline underline-offset-2 hover:text-foreground";

/** How your plan is put together (docs/help.md, topic 1). */
export function PlanTopic() {
  return (
    <>
      <p>
        Groundwork follows the Land Steward Property Management Plan you work through in the course, section by
        section and in the same order. The sidebar is your plan's table of contents: click a section's title to
        show or hide its pages. The section you're working in opens by itself.
      </p>
      <p>
        <strong className="font-medium">The sections, in plan order.</strong> <em>Your property</em> describes the
        land as it is today. <em>Your vision</em> is what you want it to become, starting from what you value about
        it. <em>Resource assessments</em> look closely at each part of your land. <em>Your plan</em> turns all of
        that into goals and the actions that reach them, and keeps a record of the work once it's done. <em>Monitoring</em> is how you keep track over the years,
        with photos, field notes and an annual review. <em>Records</em>, at the bottom, holds what you keep alongside
        the plan: contacts, references, files and the program's own publications.
      </p>
      <p>
        <strong className="font-medium">You don't have to go in order.</strong> The order is the one the course
        suggests, and later sections draw on earlier ones, but you can start wherever you like and come back to any
        page at any time. If you leave a page with changes you haven't saved, Groundwork asks first.
      </p>
      <p>
        <strong className="font-medium">Seeing where you are.</strong> The small circle beside a section shows how far
        along it is: empty when you haven't started, half full once you have, and full when it has what the plan asks
        for. <em>Overview</em>, at the top of the sidebar, shows every section's progress on one page, along with your
        major goals and this season's work. Once your plan is filled in, you can turn the circles off in{" "}
        <em>Settings</em>, under <em>Section progress</em>.
      </p>

      <h3 className="heading-3 mt-2">Questions</h3>
      <HelpQuestion id="plan-everything" question="Do I need to fill in every section?">
        No. Fill in what fits your land and your plan. Some sections are optional on paper too, such as the property
        description, and you choose only the resource assessments that apply to you.
      </HelpQuestion>
      <HelpQuestion id="plan-no-circle" question="Why do some sections have no circle?">
        Pages like Photos, Contacts and the Timeline grow as you go and are never finished, so they don't show
        progress. A closed section shows one circle for all its pages together.
      </HelpQuestion>
      <HelpQuestion id="plan-full" question="A circle is full. Can I still change that section?">
        Yes. A full circle means the section has what the plan asks for, not that it's closed. Your plan is meant to
        change as your land does.
      </HelpQuestion>

      <p>
        Go to{" "}
        <Link to="/" className={linkClass}>
          Overview
        </Link>
        .
      </p>
    </>
  );
}
