import economicsJson from "../../../program-resources/assessments/economics.json";
import forestsJson from "../../../program-resources/assessments/forests.json";
import pasturesJson from "../../../program-resources/assessments/pastures.json";
import riparianJson from "../../../program-resources/assessments/riparian.json";
import soilsJson from "../../../program-resources/assessments/soils.json";
import waterJson from "../../../program-resources/assessments/water.json";
import wildfireJson from "../../../program-resources/assessments/wildfire.json";
import wildlifeJson from "../../../program-resources/assessments/wildlife.json";
import {
  AssessmentGuidelineSchema,
  GUIDELINE_IDS,
  type AssessmentGuideline,
  type GuidelineId,
} from "./assessmentGuideline";

/**
 * The eight Land Steward Rural Resource Guidelines (EM 9335, p. 4), in the
 * order the plan template lists their summaries. Every guideline can be
 * chosen for a property; a guideline's worksheets appear once its content
 * has been transcribed into `program-resources/assessments/` — until then,
 * `content` is `null`.
 */
export interface GuidelineEntry {
  id: GuidelineId;
  publication: string;
  title: string;
  /** For the sidebar and headings. */
  shortTitle: string;
  url: string;
  content: AssessmentGuideline | null;
}

const FORESTS = AssessmentGuidelineSchema.parse(forestsJson);
const WILDFIRE = AssessmentGuidelineSchema.parse(wildfireJson);
const WILDLIFE = AssessmentGuidelineSchema.parse(wildlifeJson);
const RIPARIAN = AssessmentGuidelineSchema.parse(riparianJson);
const PASTURES = AssessmentGuidelineSchema.parse(pasturesJson);
const SOILS = AssessmentGuidelineSchema.parse(soilsJson);
const WATER = AssessmentGuidelineSchema.parse(waterJson);
const ECONOMICS = AssessmentGuidelineSchema.parse(economicsJson);

/** A guideline whose content is in Groundwork. */
function fromContent(content: AssessmentGuideline): Omit<GuidelineEntry, "id"> {
  return {
    publication: content.publication,
    title: content.title,
    shortTitle: content.shortTitle,
    url: content.url,
    content,
  };
}

export const GUIDELINES: readonly GuidelineEntry[] = [
  { id: "forests", ...fromContent(FORESTS) },
  { id: "wildfire", ...fromContent(WILDFIRE) },
  { id: "wildlife", ...fromContent(WILDLIFE) },
  { id: "riparian", ...fromContent(RIPARIAN) },
  { id: "soils", ...fromContent(SOILS) },
  { id: "pastures", ...fromContent(PASTURES) },
  { id: "water", ...fromContent(WATER) },
  { id: "economics", ...fromContent(ECONOMICS) },
];

export function guideline(id: GuidelineId): GuidelineEntry {
  return GUIDELINES.find((entry) => entry.id === id)!;
}

export function isGuidelineId(value: string | undefined): value is GuidelineId {
  return (GUIDELINE_IDS as readonly string[]).includes(value ?? "");
}
