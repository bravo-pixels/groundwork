import { Link } from "react-router";
import { HelpQuestion } from "../HelpQuestion";

/*
 * Describes: docs/reminders.md, docs/calendar.md, and their screens
 * (RemindersNote on Overview, the sidebar count, ActionEditor's Remind me
 * boxes, PhotoPointDetails, ActionMonitoring, AddToCalendar on the Timeline).
 */

const linkClass = "underline underline-offset-2 hover:text-foreground";

/** Reminders and your calendar (docs/help.md, topic 7). */
export function RemindersTopic() {
  return (
    <>
      <p>
        Groundwork can remind you when work in your plan comes round. Reminders appear in the app, so you'll see them the
        next time you open it. To be reminded when you don't, add your plan's dates to your own calendar.
      </p>
      <p>
        <strong className="font-medium">Asking to be reminded.</strong> On a priority action, tick{" "}
        <em>Remind me when it’s time to start</em> or <em>Remind me when it’s due</em>. On a photo point, choose the
        seasons under <em>Remind me to retake it each</em>. When a project visit notes maintenance that's needed, you
        can choose the seasons to be reminded of it. Retakes and maintenance come back every year.
      </p>
      <p>
        <strong className="font-medium">Seeing your reminders.</strong> When a reminder's season comes, it's listed
        at the top of <em>Overview</em>, and the sidebar shows how many are waiting beside Overview. Choose{" "}
        <em>Done for this season</em> once you've done it; a retake clears itself when you add that season's photo at
        the point. Once your plan has been through a whole year, Overview also says when the annual review of the year
        just past is due, from January until you've done it.
      </p>
      <p>
        <strong className="font-medium">Adding them to your calendar.</strong> On the <em>Timeline</em>, choose{" "}
        <em>Add to calendar…</em>, then <em>Save calendar file…</em>. The file holds your upcoming action dates, your
        repeating reminders and the annual review, each as a reminder at 9 a.m. on its day. <em>Open in Calendar</em>{" "}
        opens it in your calendar app; Google Calendar can import it on its website.
      </p>

      <h3 className="heading-3 mt-2">Questions</h3>
      <HelpQuestion id="reminders-update" question="I changed my plan. Does my calendar change too?">
        No. The calendar keeps the copy you added. Keep Groundwork's dates in a calendar of their own called
        "Groundwork"; to bring it up to date, delete that calendar and add a new file from the Timeline.
      </HelpQuestion>
      <HelpQuestion id="reminders-notifications" question="Why doesn't Groundwork pop up a notification?">
        It only shows reminders while it's open. The calendar file is how a reminder reaches you when the app is closed,
        on your phone or any device your calendar is on.
      </HelpQuestion>
      <HelpQuestion id="reminders-season" question="My plan date is a season. When does the reminder come?">
        In the app, when that season comes, and it stays on Overview until you mark it done. In your calendar, a start
        comes on the season's first day, and a due date on the first day of its last month, so there's still time to
        finish.
      </HelpQuestion>

      <p>
        Go to{" "}
        <Link to="/" className={linkClass}>
          Overview
        </Link>{" "}
        or{" "}
        <Link to="/timeline" className={linkClass}>
          Timeline
        </Link>
        .
      </p>
    </>
  );
}
