import { Fragment, useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Printer } from "lucide-react";
import { SavePdfHint } from "@/components/SavePdfHint";
import { Button } from "@/components/ui/button";
import { ActionPlanPrint, PriorityListPrint, ProjectRecordPrint } from "@/features/actions/ActionsPrint";
import { MonitoringSheetPrint, PhotoMonitoringPrint } from "@/features/actions/MonitoringPrint";
import { AttachmentsPrint } from "@/features/attachments/AttachmentsPrint";
import { ContactsPrint } from "@/features/contacts/ContactsPrint";
import { NotesPrint } from "@/features/notes/NotesPrint";
import { ReferencesPrint, ResourcesPrint } from "@/features/references/ReferencesPrint";
import { ReviewPrint } from "@/features/reviews/ReviewPrint";
import { newestYearFirst } from "@/lib/schema/reviews";
import { actionsToMonitor } from "@/features/actions/monitoring";
import { SummaryPrint } from "@/features/assessments/SummaryPrint";
import { WorksheetsPrint } from "@/features/assessments/WorksheetsPrint";
import { DescriptionPrint } from "@/features/description/DescriptionPrint";
import { GoalsPrint } from "@/features/goals/GoalsPrint";
import { MapsPrint } from "@/features/map/MapsPrint";
import { oldestFirst, photosAtPoint } from "@/features/photos/photoList";
import { PhotoPointPrint } from "@/features/photos/PhotoPointPrint";
import { PhotosPrint } from "@/features/photos/PhotosPrint";
import { hasText } from "@/features/overview/text";
import { CoverPrint } from "@/features/property/CoverPrint";
import { PropertyInfoPrint } from "@/features/property/PropertyInfoPrint";
import { VisionPrint } from "@/features/vision/VisionPrint";
import { TimelinePrint } from "@/features/timeline/TimelinePrint";
import { buildTimeline } from "@/features/timeline/timelineRules";
import { DESCRIPTION_PARTS } from "@/lib/schema/description";
import { guideline, isGuidelineId } from "@/lib/schema/guidelines";
import { place, type Place } from "@/lib/schema/photo";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { printWindow } from "@/lib/tauri/print";
import { usePlanStore } from "@/stores/plan";
import { PrintSheet } from "./PrintSheet";
import { PrintChoices } from "./PrintChoices";
import {
  PHOTO_POINTS,
  printOptions,
  printPath,
  readPrintChoice,
  type PrintChoice,
  type PrintSectionId,
} from "./printSections";

/** One section of the printed plan, starting on its own sheet. */
interface Sheet {
  key: string;
  title: string;
  subtitle?: string;
  body: ReactNode;
}

/**
 * The plan as a printed document (docs/printing.md): each chosen section on
 * its own sheets, in the template's order, then any worksheet appendix. On
 * screen it's a preview under a toolbar for choosing what to print; in print
 * only the sheets remain. The choice is the page's address, so "Print this
 * section" links straight here.
 */
export function PrintView({ adapter }: { adapter: StorageAdapter }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [printError, setPrintError] = useState<string | null>(null);
  const {
    propertyId,
    property,
    description,
    vision,
    values,
    maps,
    zones,
    photoPoints,
    photos,
    assessments,
    goals,
    actions,
    reviews,
    notes,
    contacts,
    references,
    attachments,
  } = usePlanStore();

  const name = property?.name;
  useEffect(() => {
    if (!name) return;
    // Becomes the print dialog's header and the saved PDF's suggested file name.
    const before = document.title;
    document.title = `${name} — Land Steward Property Management Plan`;
    return () => {
      document.title = before;
    };
  }, [name]);

  // RequirePlanFolder only renders this once the plan is ready.
  if (
    !propertyId ||
    !property ||
    !description ||
    !vision ||
    !values ||
    !maps ||
    !zones ||
    !photoPoints ||
    !photos ||
    !assessments ||
    !goals ||
    !actions ||
    !reviews ||
    !notes ||
    !contacts ||
    !references ||
    !attachments
  )
    return null;

  const chosen = property.assessments;
  const options = printOptions(chosen);
  const hasDescription = DESCRIPTION_PARTS.some((part) => hasText(description[part]));
  const choice = readPrintChoice(params, chosen, {
    description: hasDescription,
    photoPoints: photoPoints.points.length > 0,
    reviews: reviews.reviews.length > 0,
    notes: notes.notes.length > 0,
    contacts: contacts.contacts.length > 0,
  });

  /** A section's photos, printed at its end unless the choice leaves them out. */
  const sectionPhotos = (where: Place, heading?: string | null) =>
    choice.sectionPhotos && (
      <PhotosPrint
        adapter={adapter}
        propertyId={propertyId}
        photos={oldestFirst(photos.photos.filter((photo) => photo.places.includes(where)))}
        heading={heading}
      />
    );
  const printedOn = new Date().toLocaleDateString(undefined, { dateStyle: "long" });

  function change(next: PrintChoice) {
    void navigate(printPath(next), { replace: true });
  }

  async function print() {
    setPrintError(null);
    const result = await printWindow();
    if (!result.ok) setPrintError(result.message);
  }

  const sectionSheet = (id: Exclude<PrintSectionId, typeof PHOTO_POINTS | "actions" | "monitoring" | "reviews" | "notes">): Omit<Sheet, "key"> => {
    if (isGuidelineId(id)) {
      const entry = guideline(id);
      return {
        title: entry.title,
        subtitle: `Natural resource assessment summary · ${entry.publication}`,
        body: (
          <>
            <SummaryPrint entry={entry} assessment={assessments[id]} />
            {sectionPhotos(place.assessment(id))}
          </>
        ),
      };
    }
    switch (id) {
      case "cover":
        return { title: "Land Steward Property Management Plan", subtitle: property.name, body: <CoverPrint cover={property.cover} /> };
      case "property":
        return { title: "Property information", body: <PropertyInfoPrint property={property} zones={zones} /> };
      case "map":
        return {
          title: "Property map and management zones",
          body: (
            <>
              <MapsPrint adapter={adapter} propertyId={propertyId} maps={maps} zones={zones} />
              {zones.zones.map((zone) => (
                <Fragment key={zone.id}>{sectionPhotos(place.zone(zone.id), `Photos: ${zone.name}`)}</Fragment>
              ))}
            </>
          ),
        };
      case "description":
        return {
          title: "Property description",
          body: (
            <>
              <DescriptionPrint description={description} />
              {sectionPhotos(place.description)}
            </>
          ),
        };
      case "vision":
        return { title: "Long-term vision", body: <VisionPrint vision={vision} values={values} /> };
      case "goals":
        return { title: "Major goals", subtitle: "Goals and reality check", body: <GoalsPrint goals={goals} /> };
      case "record":
        return { title: "Project record", body: <ProjectRecordPrint actions={actions.actions} /> };
      case "timeline": {
        const timeline = buildTimeline({ actions: actions.actions, reviews: reviews.reviews, planDate: property.cover.planDate, now: new Date() });
        return { title: "Timeline", subtitle: "Upcoming work, season by season", body: <TimelinePrint timeline={timeline} /> };
      }
      case "contacts":
        return { title: "Contacts", body: <ContactsPrint contacts={contacts.contacts} /> };
      case "references":
        return { title: "References", body: <ReferencesPrint chosen={chosen} references={references} /> };
      case "attachments":
        return {
          title: "Attachments",
          subtitle: "Files kept with this plan",
          body: (
            <AttachmentsPrint
              attachments={attachments.attachments}
              context={{ points: photoPoints.points, zones: zones.zones, assessments: chosen, actions: actions.actions, notes: notes.notes }}
            />
          ),
        };
      case "resources":
        return { title: "Resources", subtitle: "Bibliography", body: <ResourcesPrint references={references} /> };
    }
  };

  // Each photo point is a sheet of its own, as each project is on the template's p. 14; with
  // none yet, one blank to fill in by hand.
  const photoPointSheets = (): Sheet[] => {
    const points = photoPoints.points.length > 0 ? photoPoints.points : [null];
    return points.map((point) => ({
      key: `photo-point-${point?.id ?? "blank"}`,
      title: point ? `Photo point: ${point.name}` : "Photo point",
      subtitle: "Photo monitoring",
      body: (
        <PhotoPointPrint
          adapter={adapter}
          propertyId={propertyId}
          point={point}
          photos={point ? photosAtPoint(photos.photos, point.id) : []}
          zones={zones.zones}
        />
      ),
    }));
  };

  // Template pp. 11–12: the list of priority actions, then their plan as a table.
  const actionSheets = (): Sheet[] => [
    { key: "priority-actions", title: "Priority actions/objectives", body: <PriorityListPrint actions={actions.actions} /> },
    {
      key: "action-plan",
      title: "Priority action plan",
      body: <ActionPlanPrint actions={actions.actions} goals={goals.goals} />,
    },
  ];

  // Template pp. 14–15 for each action being monitored; with none, one blank pair to fill in by hand.
  const monitoringSheets = (): Sheet[] => {
    const monitored = actionsToMonitor(actions.actions, photos.photos);
    return (monitored.length > 0 ? monitored : [null]).flatMap((action) => [
      {
        key: `photo-monitoring-${action?.id ?? "blank"}`,
        title: "Project photo monitoring",
        body: (
          <PhotoMonitoringPrint
            adapter={adapter}
            propertyId={propertyId}
            action={action}
            points={photoPoints.points}
            photos={photos.photos}
          />
        ),
      },
      {
        key: `monitoring-sheet-${action?.id ?? "blank"}`,
        title: "Project monitoring information sheet",
        body: <MonitoringSheetPrint action={action} />,
      },
    ]);
  };

  // One sheet per annual review, newest first. The paper has no such page, so none prints blank.
  const reviewSheets = (): Sheet[] =>
    newestYearFirst(reviews.reviews).map((review) => ({
      key: `review-${review.year}`,
      title: `Annual review: ${review.year}`,
      body: <ReviewPrint review={review} actions={actions.actions} photos={photos.photos} notes={notes.notes} />,
    }));

  const sheets: Sheet[] = [
    ...choice.sections.flatMap((id) =>
      id === PHOTO_POINTS
        ? photoPointSheets()
        : id === "actions"
          ? actionSheets()
          : id === "monitoring"
            ? monitoringSheets()
            : id === "reviews"
              ? reviewSheets()
              : id === "notes"
                ? [
                    {
                      key: "notes",
                      title: "Field notes",
                      body: (
                        <NotesPrint
                          notes={notes.notes}
                          context={{
                            points: photoPoints.points,
                            zones: zones.zones,
                            assessments: chosen,
                            actions: actions.actions,
                            notes: notes.notes,
                          }}
                          photosOf={(at) => sectionPhotos(at, null)}
                        />
                      ),
                    },
                  ]
                : [{ key: id, ...sectionSheet(id) }],
    ),
    ...choice.worksheets.map((id) => {
      const entry = guideline(id);
      return {
        key: `worksheets-${id}`,
        title: `${entry.shortTitle}: worksheets`,
        subtitle: `Appendix · ${entry.publication}, ${entry.title}`,
        body: entry.content && <WorksheetsPrint guideline={entry.content} assessment={assessments[id]} />,
      };
    }),
  ];


  return (
    <div className="min-h-screen bg-background print:min-h-0 print:bg-transparent">
      <div className="border-b border-border px-8 pt-10 pb-4 print:hidden">
        <div className="mx-auto flex max-w-[8.5in] flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="font-serif text-2xl text-foreground">Print your plan</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Each section starts on a new page, as in the paper plan. To save a PDF instead, <SavePdfHint />.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link to="/" className="text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground">
                Back to your plan
              </Link>
              <Button type="button" onClick={print} disabled={sheets.length === 0}>
                <Printer aria-hidden="true" />
                Print…
              </Button>
            </div>
          </div>
          {printError && (
            <p role="alert" className="text-sm text-destructive">
              Couldn't open the print dialog: {printError}
            </p>
          )}
          <div className="flex flex-wrap gap-x-10 gap-y-4">
            <PrintChoices
              legend="Sections"
              options={options.sections}
              selected={choice.sections}
              onChange={(sections) => change({ ...choice, sections })}
            />
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-foreground">Photos</legend>
              <label className="flex items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={choice.sectionPhotos}
                  onChange={(event) => change({ ...choice, sectionPhotos: event.target.checked })}
                />
                Photos at the end of each section
              </label>
            </fieldset>
            {options.worksheets.length > 0 && (
              <PrintChoices
                legend="Appendix: filled-in worksheets"
                options={options.worksheets}
                selected={choice.worksheets}
                onChange={(worksheets) => change({ ...choice, worksheets })}
              />
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-6 px-8 py-8 print:block print:p-0">
        {sheets.length === 0 ? (
          <p className="mx-auto text-sm text-muted-foreground">Nothing chosen to print — tick a section above.</p>
        ) : (
          sheets.map((sheet, i) => (
            <PrintSheet
              key={sheet.key}
              id={sheet.key}
              title={sheet.title}
              subtitle={sheet.subtitle}
              propertyName={property.name}
              printedOn={printedOn}
              first={i === 0}
            >
              {sheet.body}
            </PrintSheet>
          ))
        )}
      </div>
    </div>
  );
}
