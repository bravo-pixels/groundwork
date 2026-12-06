import { PrintHeading } from "@/features/export/PrintHeading";
import { PrintRichText } from "@/features/export/PrintRichText";
import { DESCRIPTION_PARTS, type Description } from "@/lib/schema/description";
import { PARTS } from "./descriptionParts";

/** Template p. 4, the property description's four parts. */
export function DescriptionPrint({ description }: { description: Description }) {
  return DESCRIPTION_PARTS.map((part) => (
    <div key={part}>
      <PrintHeading>{PARTS[part].heading}</PrintHeading>
      <div className="mt-2">
        <PrintRichText html={description[part]} prompt={PARTS[part].prompt} lines={5} />
      </div>
    </div>
  ));
}
