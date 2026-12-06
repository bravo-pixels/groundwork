import { ArrowLeft } from "lucide-react";
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";

/**
 * Back to the page before, as a browser's back button would — the desktop
 * app has none. Shown once there is somewhere to go back to (the first page
 * opened has the key "default"). ⌘[ (Ctrl+[ elsewhere) does the same.
 */
export function BackButton() {
  const navigate = useNavigate();
  const location = useLocation();
  const canGoBack = location.key !== "default";

  useEffect(() => {
    if (!canGoBack) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "[" && (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey) {
        event.preventDefault();
        void navigate(-1);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canGoBack, navigate]);

  if (!canGoBack) return null;
  return (
    <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={() => void navigate(-1)}>
      <ArrowLeft aria-hidden="true" />
      Back
    </Button>
  );
}
