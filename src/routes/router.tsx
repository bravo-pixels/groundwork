import { createHashRouter } from "react-router";
import { ActionPage } from "./ActionPage";
import { ActionsPage } from "./ActionsPage";
import { ProjectRecordPage } from "./ProjectRecordPage";
import { AppShell } from "./AppShell";
import { AssessmentRoute } from "./AssessmentRoute";
import { AssessmentsPage } from "./AssessmentsPage";
import { AttachmentsPage } from "./AttachmentsPage";
import { ContactsPage } from "./ContactsPage";
import { DescriptionPage } from "./DescriptionPage";
import { GoalsPage } from "./GoalsPage";
import { HelpPage } from "./HelpPage";
import { LicensesPage } from "./LicensesPage";
import { MapPage } from "./MapPage";
import { ZonePage } from "./ZonePage";
import { Onboarding } from "./Onboarding";
import { NotesPage } from "./NotesPage";
import { OnboardingProperty } from "./OnboardingProperty";
import { OverviewPage } from "./OverviewPage";
import { PhotoPointPage } from "./PhotoPointPage";
import { PhotosPage } from "./PhotosPage";
import { PrintPage } from "./PrintPage";
import { PropertyPage } from "./PropertyPage";
import { ReferencesPage } from "./ReferencesPage";
import { RequirePlanFolder } from "./RequirePlanFolder";
import { ResourcesPage } from "./ResourcesPage";
import { SettingsPage } from "./SettingsPage";
import { TimelinePage } from "./TimelinePage";
import { ReviewPage } from "./ReviewPage";
import { ReviewsPage } from "./ReviewsPage";
import { ValuesPage } from "./ValuesPage";
import { VisionPage } from "./VisionPage";

// A hash router, not a browser router: Tauri serves the built app from a
// custom asset scheme with no server-side route fallback, so a real path
// would 404 on refresh. The hash fragment never round-trips there.
export const router = createHashRouter([
  { path: "/onboarding", element: <Onboarding /> },
  {
    element: <RequirePlanFolder />,
    children: [
      // Step 2 of onboarding — RequirePlanFolder routes here on its own
      // once a plan folder is picked but has no property yet.
      { path: "/onboarding/property", element: <OnboardingProperty /> },
      // The printable plan — outside AppShell, so no sidebar (docs/printing.md).
      { path: "/print", element: <PrintPage /> },
      {
        path: "/",
        element: <AppShell />,
        children: [
          // The app opens on Overview (docs/overview.md).
          { index: true, element: <OverviewPage /> },
          { path: "values", element: <ValuesPage /> },
          { path: "assessments", element: <AssessmentsPage /> },
          { path: "assessments/:guideline/:step?", element: <AssessmentRoute /> },
          { path: "vision", element: <VisionPage /> },
          { path: "goals", element: <GoalsPage /> },
          { path: "actions", element: <ActionsPage /> },
          { path: "actions/:actionId", element: <ActionPage /> },
          { path: "project-record", element: <ProjectRecordPage /> },
          { path: "timeline", element: <TimelinePage /> },
          { path: "property", element: <PropertyPage /> },
          { path: "map", element: <MapPage /> },
          { path: "map/zones/:zoneId", element: <ZonePage /> },
          { path: "description", element: <DescriptionPage /> },
          { path: "photos", element: <PhotosPage /> },
          { path: "photos/:pointId", element: <PhotoPointPage /> },
          { path: "notes", element: <NotesPage /> },
          { path: "review", element: <ReviewsPage /> },
          { path: "review/:year", element: <ReviewPage /> },
          { path: "contacts", element: <ContactsPage /> },
          { path: "references", element: <ReferencesPage /> },
          { path: "attachments", element: <AttachmentsPage /> },
          { path: "resources", element: <ResourcesPage /> },
          { path: "settings", element: <SettingsPage /> },
          { path: "settings/licenses", element: <LicensesPage /> },
          { path: "help", element: <HelpPage /> },
        ],
      },
    ],
  },
]);
