import type { ComponentType } from "react";
import { AssessmentsTopic } from "./topics/AssessmentsTopic";
import { BackupsTopic } from "./topics/BackupsTopic";
import { NewerVersionTopic } from "./topics/NewerVersionTopic";
import { PlanFolderTopic } from "./topics/PlanFolderTopic";
import { PhotosFilesTopic } from "./topics/PhotosFilesTopic";
import { PlansTopic } from "./topics/PlansTopic";
import { PlanTopic } from "./topics/PlanTopic";
import { PrintingTopic } from "./topics/PrintingTopic";
import { RemindersTopic } from "./topics/RemindersTopic";
import { ReviewTopic } from "./topics/ReviewTopic";
import { UpdatesTopic } from "./topics/UpdatesTopic";

/**
 * The Help page's topics, in order (docs/help.md, *Topics*). The contents and
 * the page are both built from this list, so they can't disagree. A topic's
 * slug is its anchor (`/help#assessments`): fixed, never made from the title,
 * so rewording a title doesn't break a Learn more link to it.
 */
export interface HelpTopic {
  slug: string;
  title: string;
  /** The question the topic answers, shown under its title in the contents. */
  question: string;
  Body: ComponentType;
}

export const HELP_TOPICS: HelpTopic[] = [
  {
    slug: "plan",
    title: "How your plan is put together",
    question: "What are all these sections, and do I have to go in order?",
    Body: PlanTopic,
  },
  {
    slug: "assessments",
    title: "How your assessments shape your plan",
    question: "How does what I write in one place show up in another?",
    Body: AssessmentsTopic,
  },
  {
    slug: "plan-folder",
    title: "Where your plan is saved",
    question: "Where is my plan, and can I keep it in iCloud Drive or Dropbox?",
    Body: PlanFolderTopic,
  },
  {
    slug: "backups",
    title: "Backups",
    question: "How do I make a backup, and how do I get my plan back from one?",
    Body: BackupsTopic,
  },
  {
    slug: "printing",
    title: "Printing and saving a PDF",
    question: "How do I get my plan on paper, or as a PDF to send someone?",
    Body: PrintingTopic,
  },
  {
    slug: "photos-files",
    title: "Photos, notes and attachments",
    question: "Where do photos and documents go, and how do I find them again?",
    Body: PhotosFilesTopic,
  },
  {
    slug: "reminders",
    title: "Reminders and your calendar",
    question: "How will Groundwork remind me, and can I put dates in my calendar?",
    Body: RemindersTopic,
  },
  {
    slug: "annual-review",
    title: "The annual review",
    question: "What is the annual review, and when do I do it?",
    Body: ReviewTopic,
  },
  {
    slug: "plans",
    title: "More than one plan, or a new computer",
    question: "How do I keep a second plan, or move mine to another computer?",
    Body: PlansTopic,
  },
  {
    slug: "newer-version",
    title: "A plan you can read but not change",
    question: "Why can I read my plan but not change it?",
    Body: NewerVersionTopic,
  },
  {
    slug: "updates",
    title: "Getting a new version",
    question: "How do I update Groundwork, and what does it send?",
    Body: UpdatesTopic,
  },
];
