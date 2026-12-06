import { Link } from "react-router";
import { HelpQuestion } from "../HelpQuestion";

/*
 * Describes: docs/assessments.md (Choosing guidelines; Lists and suggestions),
 * docs/goals.md (How it joins the rest of the plan). Checked against
 * ReviewStep.tsx, SummaryStep.tsx, GoalsEditor.tsx and ActionsList.tsx. If a
 * label quoted here changes on screen, change it here too.
 */

const linkClass = "underline underline-offset-2 hover:text-foreground";

/** How your assessments shape your plan (docs/help.md, topic 2). */
export function AssessmentsTopic() {
  return (
    <>
      <p>
        Each assessment you do feeds the next part of your plan, so by the time you set your goals and actions
        you're choosing from your own thinking, not starting from a blank page.
      </p>
      <p>
        <strong className="font-medium">Choosing your assessments.</strong> On <em>Choose assessments</em>, under
        Resource assessments in the sidebar, choose the guidelines that fit your land. You don't need all eight. Each one you choose gets its own page in
        the sidebar, its own summary in your printed plan, and its own references.
      </p>
      <p>
        <strong className="font-medium">From your answers to the review.</strong> As you answer a worksheet,
        Groundwork notices which answers point to a concern, which show something in good shape, and which you
        marked <em>Not sure</em>. Where an assessment has a <em>Review</em> step, they're listed there under each
        box, ready to add with one click. You decide what goes in, and you can change the wording.
      </p>
      <p>
        <strong className="font-medium">From your answers to your summary.</strong> On <em>Summary for your plan</em>{" "}
        you write the goals and the follow-up actions for that part of your land. Practices you marked{" "}
        <em>Need to do</em> or <em>Consider</em>, and the concerns from your answers, are listed below the follow-ups,
        ready to add.
      </p>
      <p>
        <strong className="font-medium">From your summaries to your plan.</strong> Those goals and follow-ups come
        back later. On the <em>Goals</em> page, the goals from every assessment are listed under{" "}
        <em>Goals from your assessments</em>; choose three to five with <em>Add as a major goal</em>. On{" "}
        <em>Priority actions</em>, your follow-ups are waiting, grouped by assessment; <em>Make it an action</em>{" "}
        turns one into a project with dates and steps.
      </p>

      <h3 className="heading-3 mt-2">Questions</h3>
      <HelpQuestion id="assessments-disappeared" question="Something I added disappeared from the list below.">
        It moved up into your list. The list below only shows what you haven't added yet. Remove a line from your list
        and it comes back.
      </HelpQuestion>
      <HelpQuestion id="assessments-reworded" question="I reworded a goal. Is it still linked to my answers?">
        Yes. Change the wording as much as you like.
      </HelpQuestion>
      <HelpQuestion id="assessments-status" question="Why does a follow-up show “in progress”?">
        You made it into an action, and it shows how that action is going. You mark progress on the action itself, not
        on the follow-up.
      </HelpQuestion>
      <HelpQuestion id="assessments-no-goals" question="I don't see my worksheet answers on the Goals page.">
        Goals come from each assessment's <em>Summary for your plan</em>. Add a goal there first, and it will show up.
      </HelpQuestion>
      <HelpQuestion id="assessments-unchosen" question="I un-chose a guideline. Did I lose my work?">
        No. Its answers are kept, and they come back if you choose it again. Major goals and actions you already made
        from it stay in your plan.
      </HelpQuestion>

      <p>
        Go to{" "}
        <Link to="/assessments" className={linkClass}>
          Choose assessments
        </Link>
        ,{" "}
        <Link to="/goals" className={linkClass}>
          Goals
        </Link>{" "}
        or{" "}
        <Link to="/actions" className={linkClass}>
          Priority actions
        </Link>
        .
      </p>
    </>
  );
}
