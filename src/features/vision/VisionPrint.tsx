import { PrintRichText } from "@/features/export/PrintRichText";
import { ValuesPrint } from "@/features/values/ValuesPrint";
import type { Values } from "@/lib/schema/values";
import type { Vision } from "@/lib/schema/vision";

/** Template p. 5, the long-term vision — with Worksheet 1's values after it, as they inform it. */
export function VisionPrint({ vision, values }: { vision: Vision; values: Values }) {
  return (
    <>
      <PrintRichText
        html={vision.html}
        prompt="Your five-to-10-year vision: what do you want this land to look like, and why does it matter to you?"
        lines={14}
      />
      <ValuesPrint values={values} />
    </>
  );
}
