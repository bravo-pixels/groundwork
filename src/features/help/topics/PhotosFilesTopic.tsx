import { Link } from "react-router";
import { HelpQuestion } from "../HelpQuestion";

/*
 * Describes: docs/photos.md, docs/field-notes.md, docs/margin-objects.md
 * (Attachments), and the pages that show them (PhotosPage, NotesPage,
 * AttachmentsList, SectionPhotos, SectionAttachments).
 */

const linkClass = "underline underline-offset-2 hover:text-foreground";

/** Photos, notes and attachments (docs/help.md, topic 6). */
export function PhotosFilesTopic() {
  return (
    <>
      <p>
        Photos, field notes and files each have their own page in the sidebar, where you can see all of them at once.
        Each can also be placed with the parts of your plan it's about, so it shows up there too.
      </p>
      <p>
        <strong className="font-medium">Photos.</strong> Three things to know:
      </p>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        <li>
          <strong className="font-medium">Add photos on any page that shows them</strong>: a zone, an action, an
          assessment's summary, the property description, or the <em>Photos</em> page itself. Each photo is kept once,
          and the <em>Photos</em> page shows every one.
        </li>
        <li>
          <strong className="font-medium">Open a photo to change it</strong>: its date, its caption, its tags, where it
          belongs in your plan, or to delete it. A change shows everywhere the photo is used.
        </li>
        <li>
          <strong className="font-medium">To watch a spot change over the years, make a photo point</strong> on the{" "}
          <em>Photos</em> page: a spot you photograph from again and again. Its photos make a timeline, each marked with
          how long after the first it was taken; <em>Before</em> and <em>After</em> choose which two show large.{" "}
          <em>Choose from your photos</em> puts photos already in your plan on the point, such as an old print. Zones
          and actions show their photo points and link there. Take the photos at the same time of year, with the same
          thing in the frame.
        </li>
      </ul>
      <p>
        <strong className="font-medium">Field notes.</strong> <em>Field notes</em> is your journal of what you notice on
        the land: the first bluebird, where the broom came back. Give a note a date and, if you like, the zones, photo
        points or assessments it's about, and add photos to it. Search finds any word you wrote.
      </p>
      <p>
        <strong className="font-medium">Attachments.</strong> <em>Attachments</em> keeps documents with your plan:
        deeds, soil tests, receipts, a forester's report. <em>Add files</em> copies each one into your plan folder, so
        the original stays where it was. Search looks inside PDFs too.
      </p>

      <h3 className="heading-3 mt-2">Questions</h3>
      <HelpQuestion id="photos-files-one-place" question="Can one photo belong to more than one place?">
        Yes. A photo from a photo point can also go on your Forests summary, for example. Open the photo, choose{" "}
        <em>Edit photo details</em>, and tick each place under <em>Where it belongs in your plan</em>. It isn't copied:
        a change to it shows everywhere.
      </HelpQuestion>
      <HelpQuestion id="photos-files-action" question="On an action, should I use Photos or a photo point?">
        Use a photo point for its before and after: a spot you photograph before the work starts, when it's done, and in
        later years. The action shows the Before and After of the first photo point it's watched from. Use{" "}
        <em>Photos</em> for other pictures of the job, like the work going on. A photo can be in both.
      </HelpQuestion>
      <HelpQuestion id="photos-files-remove" question="How do I take a photo off a section without deleting it?">
        Open it, choose <em>Edit photo details</em>, and untick that section. It stays on the <em>Photos</em> page and
        anywhere else it's ticked. To delete it from your plan, open it and choose <em>Delete photo</em>.
      </HelpQuestion>
      <HelpQuestion id="photos-files-where" question="Where did I put that picture?">
        Every photo is on the <em>Photos</em> page, newest first, with where it's been placed written under it. Photos
        that aren't anywhere in your plan yet wait at the top, under <em>Not placed yet</em>. Under <em>All photos</em>,
        click one of your tags or, on the <em>Places</em> tab, a place to show only its photos; click another to
        narrow further, to photos that have both. <em>Arrange</em> groups them by year or by tag.
      </HelpQuestion>
      <HelpQuestion id="photos-files-tags" question="What are tags for?">
        Tags are words you choose to find photos by: wildlife, erosion, blackberry, old prints. Open a photo, choose{" "}
        <em>Edit photo details</em>, and type each tag under <em>Tags</em>, pressing Return after each; tags you've
        used before are offered as you type. A tag lasts as long as a photo has it.
      </HelpQuestion>
      <HelpQuestion id="photos-files-several" question="Can I tag or place several photos at once?">
        Yes. On the <em>Photos</em> page, choose <em>Select</em> (or switch to <em>List</em>, where every photo has a
        box), tick the photos — hold Shift to tick a run of them — and choose <em>Add tags</em>, <em>Remove tags</em>{" "}
        or <em>Place in…</em>. Narrow the photos first to work on, say, everything tagged creek, then{" "}
        <em>Select all</em>. Captions and dates are changed one photo at a time.
      </HelpQuestion>
      <HelpQuestion id="photos-files-open" question="How do I open an attachment in its own app?">
        Open it on <em>Attachments</em>, then choose <em>Open in its app</em>. PDFs and pictures also show right inside
        Groundwork.
      </HelpQuestion>

      <p>
        Go to{" "}
        <Link to="/photos" className={linkClass}>
          Photos
        </Link>
        ,{" "}
        <Link to="/notes" className={linkClass}>
          Field notes
        </Link>{" "}
        or{" "}
        <Link to="/attachments" className={linkClass}>
          Attachments
        </Link>
        .
      </p>
    </>
  );
}
