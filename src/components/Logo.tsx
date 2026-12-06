import logoUrl from "../../src-tauri/icons/icon-artwork.png";
import { cn } from "@/lib/utils";

/**
 * The Groundwork logo: the app icon's artwork (`src-tauri/icons/icon-artwork.png`,
 * docs/design-notes.md "Logo"), so there's only ever one logo image. The artwork
 * is full-bleed; its corners are rounded here in the same proportion as the app
 * icon's tile.
 *
 * The artwork carries the name "Groundwork", so where the logo stands in for
 * the name (the sidebar) pass `label`; where the name is already in text
 * beside it, leave it out and the logo is decorative.
 */
export function Logo({ size, label, className }: { size: number; label?: string; className?: string }) {
  return (
    <img
      src={logoUrl}
      alt={label ?? ""}
      aria-hidden={label ? undefined : true}
      width={size}
      height={size}
      draggable={false}
      className={cn("shrink-0", className)}
      style={{ borderRadius: size * (22 / 92) }}
    />
  );
}
