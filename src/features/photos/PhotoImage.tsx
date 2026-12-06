import { useState } from "react";
import { photoType } from "@/lib/schema/photo";
import { photoPath } from "@/lib/schema/planPaths";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { useFilePicture } from "@/lib/useFilePicture";
import { cn } from "@/lib/utils";

interface PhotoImageProps {
  adapter: StorageAdapter;
  propertyId: string;
  file: string;
  alt: string;
  className?: string;
  /** Read the file now rather than when it scrolls near. */
  eager?: boolean;
}

/**
 * One saved photo. Phone photos run 3–12 MB, so it's read from the plan folder
 * only when it comes near the screen, and let go once it's well past. Until
 * then, or if it can't be shown (a HEIC photo in a browser other than the
 * app's own), a quiet placeholder takes its place.
 */
export function PhotoImage({ adapter, propertyId, file, alt, className, eager }: PhotoImageProps) {
  const { ref, picture } = useFilePicture(adapter, photoPath(propertyId, file), { type: photoType(file), lazy: !eager });
  const [broken, setBroken] = useState<string | null>(null);

  if (picture.status === "ready" && broken !== picture.url) {
    return (
      <img
        ref={ref}
        src={picture.url}
        alt={alt}
        className={className}
        onError={() => setBroken(picture.url)}
      />
    );
  }

  const text =
    picture.status === "error" ? "Couldn't read this photo." : picture.status === "ready" ? "Can't show this photo here." : "";
  return (
    <div
      ref={ref}
      role={text ? "img" : undefined}
      aria-label={text ? `${alt}. ${text}` : undefined}
      className={cn("flex items-center justify-center bg-muted p-2 text-center text-xs text-muted-foreground", className)}
    >
      {text}
    </div>
  );
}
