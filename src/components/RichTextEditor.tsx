import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Heading2, Italic, List, ListOrdered } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { openRichTextLink } from "./richTextLinks";

/**
 * A TipTap rich-text field, styled as plan-document content (see
 * docs/design-notes.md). Shared by every plan section that captures free
 * text — Vision, the property description, and later assessment findings.
 *
 * `initialContent` is read once, at mount — this is meant to be rendered
 * only after the real content has loaded (see `VisionEditor`), so there's
 * no async prop-syncing to get right. Changes are reported via `onChange`.
 */
interface RichTextEditorProps {
  initialContent: string;
  onChange: (html: string) => void;
  /** id of the visible label this field belongs to, for screen readers. */
  ariaLabelledBy: string;
  /** id(s) of help text for this field, e.g. its prompt. */
  ariaDescribedBy?: string;
  id?: string;
  /** Short boxes for one of several fields on a page; tall for a page's single field. */
  size?: "short" | "tall";
}

export function RichTextEditor({
  initialContent,
  onChange,
  ariaLabelledBy,
  ariaDescribedBy,
  id,
  size = "tall",
}: RichTextEditorProps) {
  const editor = useEditor({
    // Links are edited like text; ⌘-click (Ctrl-click) opens one in the browser.
    extensions: [StarterKit.configure({ link: { openOnClick: false } })],
    content: initialContent,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        ...(id ? { id } : {}),
        class: cn("plan-prose focus:outline-none", size === "tall" ? "min-h-64" : "min-h-28"),
        // A bare contenteditable isn't announced as a text field — say so.
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": ariaLabelledBy,
        ...(ariaDescribedBy ? { "aria-describedby": ariaDescribedBy } : {}),
      },
      handleClick: (_view, _pos, event) => (event.metaKey || event.ctrlKey) && openRichTextLink(event.target),
    },
  });

  return (
    <div className="rounded-md border border-input bg-background focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
      <Toolbar editor={editor} />
      <div className="px-4 py-3">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor | null }) {
  const actions = [
    {
      label: "Bold",
      icon: Bold,
      isActive: () => editor?.isActive("bold") ?? false,
      run: () => editor?.chain().focus().toggleBold().run(),
    },
    {
      label: "Italic",
      icon: Italic,
      isActive: () => editor?.isActive("italic") ?? false,
      run: () => editor?.chain().focus().toggleItalic().run(),
    },
    {
      label: "Heading",
      icon: Heading2,
      isActive: () => editor?.isActive("heading", { level: 2 }) ?? false,
      run: () => editor?.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: "Bullet list",
      icon: List,
      isActive: () => editor?.isActive("bulletList") ?? false,
      run: () => editor?.chain().focus().toggleBulletList().run(),
    },
    {
      label: "Numbered list",
      icon: ListOrdered,
      isActive: () => editor?.isActive("orderedList") ?? false,
      run: () => editor?.chain().focus().toggleOrderedList().run(),
    },
  ];

  return (
    <div
      role="toolbar"
      aria-label="Text formatting"
      className="flex items-center gap-1 border-b border-input px-2 py-1.5"
    >
      {actions.map(({ label, icon: Icon, isActive, run }) => (
        <Button
          key={label}
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          aria-pressed={isActive()}
          className={cn(isActive() && "bg-accent text-accent-foreground")}
          onClick={run}
          disabled={!editor}
        >
          <Icon />
        </Button>
      ))}
    </div>
  );
}
