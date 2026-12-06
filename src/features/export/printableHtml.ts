import { generateHTML, generateJSON } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

/**
 * Saved rich text (TipTap HTML from a plan file), passed back through the
 * editor's own schema so the print view can show it as HTML: anything the
 * editor wouldn't have written — a script, an event attribute from a
 * hand-edited file — is dropped, and the rest comes out exactly as the
 * editor shows it.
 */
export function printableHtml(html: string): string {
  return generateHTML(generateJSON(html, [StarterKit]), [StarterKit]);
}
