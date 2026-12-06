import * as React from "react"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

/**
 * A one-line answer that may be long: looks like an Input, but wraps and
 * grows to show all of its text. Like an Input, it holds no line breaks —
 * Enter submits its form, and pasted line breaks become spaces.
 */
const WrappingInput = React.forwardRef<HTMLTextAreaElement, Omit<React.ComponentProps<"textarea">, "rows">>(
  ({ className, onChange, onKeyDown, ...props }, ref) => {
    const inner = React.useRef<HTMLTextAreaElement | null>(null)
    React.useImperativeHandle(ref, () => inner.current!)

    // Older system webviews can't size a field to its text (CSS field-sizing).
    const grow = () => {
      const field = inner.current
      if (!field || CSS.supports("field-sizing", "content")) return
      field.style.height = "auto"
      field.style.height = `${field.scrollHeight + field.offsetHeight - field.clientHeight}px`
    }
    React.useLayoutEffect(grow)

    return (
      <Textarea
        {...props}
        ref={inner}
        rows={1}
        className={cn("min-h-9 resize-none overflow-hidden py-1.5 [overflow-wrap:anywhere]", className)}
        onChange={(event) => {
          const field = event.target
          // Only touched when there is a line break to take out, so ordinary typing is left alone.
          if (field.value.includes("\n")) {
            const caret = field.selectionStart
            field.value = field.value.replace(/\n/g, " ")
            field.setSelectionRange(caret, caret)
          }
          grow()
          return onChange?.(event)
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          if (event.key !== "Enter" || event.defaultPrevented || event.nativeEvent.isComposing) return
          event.preventDefault()
          // As in an Input: presses the form's submit button, which does nothing while disabled.
          event.currentTarget.form?.querySelector<HTMLButtonElement>('button[type="submit"]')?.click()
        }}
      />
    )
  }
)
WrappingInput.displayName = "WrappingInput"

export { WrappingInput }
