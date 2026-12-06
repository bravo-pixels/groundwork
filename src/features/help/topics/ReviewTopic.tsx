import { Link } from "react-router";
import { HelpQuestion } from "../HelpQuestion";

/*
 * Describes: docs/annual-review.md, ReviewsList.tsx, ReviewEditor.tsx and
 * ReviewDueLine.tsx on Overview. If a heading quoted here changes, change it
 * here too.
 */

const linkClass = "underline underline-offset-2 hover:text-foreground";

/** The annual review (docs/help.md, topic 8). */
export function ReviewTopic() {
  return (
    <>
      <p>
        The course asks you to look over your plan once a year: see what got done, notice what's changed, and decide
        what to work on next. The annual review is a page for doing that, one for each year.
      </p>
      <p>
        <strong className="font-medium">When.</strong> Once your plan has been through a whole year, Overview says{" "}
        <em>Time to review</em> each January, for the year just past. You don't have to wait for it: on{" "}
        <em>Annual review</em>, choose <em>Review</em> and the year whenever you're ready.
      </p>
      <p>
        <strong className="font-medium">What's on the page.</strong> The year at a glance is gathered for you from your
        projects, monitoring visits, photos and field notes, so there's nothing to type there. Any{" "}
        <em>Maintenance needed</em> you noted on a visit is listed too, and <em>Make it an action</em> adds it to your
        plan. Then you write about the year under <em>Looking back</em>, tick each part of the plan once you've looked it
        over under <em>Your plan still fits?</em>, and under <em>Looking ahead</em> tick the actions you'll work on next
        year. Choose <em>Save review</em> when you're done.
      </p>
      <p>
        <strong className="font-medium">Every five years.</strong> The course suggests a fuller update every five
        years. When it's time, the review says so, with links to your vision, assessments and goals. Tick{" "}
        <em>This was a five-year update</em> once you've done one, and the count starts again.
      </p>

      <h3 className="heading-3 mt-2">Questions</h3>
      <HelpQuestion id="review-change-plan" question="Does the review change my plan?">
        Only where you ask it to, by making maintenance into an action or ticking actions for next year. To change your
        vision, goals or anything else, follow the links to those pages.
      </HelpQuestion>
      <HelpQuestion id="review-missed" question="I missed a year. Can I still review it?">
        Yes. Each year has its own review, and you can do one whenever you like.
      </HelpQuestion>
      <HelpQuestion id="review-print" question="Can I print my reviews?">
        Yes. On <em>Print your plan</em>, tick <em>Annual reviews</em>. Each review prints on its own page, newest first.
      </HelpQuestion>

      <p>
        Go to{" "}
        <Link to="/review" className={linkClass}>
          Annual review
        </Link>
        .
      </p>
    </>
  );
}
