import { useEffect } from "react";
import { RouterProvider } from "react-router";
import { TitleBar } from "./components/TitleBar";
import { installAppMenu, installShortcuts } from "./lib/tauri/appMenu";
import { printWindow } from "./lib/tauri/print";
import { closeWindow } from "./lib/tauri/windowClose";
import { router } from "./routes/router";
import { useSettingsStore } from "./stores/settings";
import { useUiStore } from "./stores/ui";
import { useUpdatesStore } from "./stores/updates";

function App() {
  const loadRememberedPlanFolder = useSettingsStore(
    (state) => state.loadRememberedPlanFolder,
  );

  useEffect(() => {
    void loadRememberedPlanFolder();
  }, [loadRememberedPlanFolder]);

  useEffect(() => {
    void useUpdatesStore.getState().checkOnOpen();
  }, []);

  // File → Print… (⌘P) opens the print view, or prints from it if it's already
  // open. Settings… (⌘,) opens Settings, and Groundwork Help (⌘?) opens Help.
  // Windows and Linux have the shortcuts without the menu.
  useEffect(() => {
    const actions = {
      onPrint() {
        if (router.state.location.pathname === "/print") void printWindow();
        else void router.navigate("/print");
      },
      onSettings() {
        void router.navigate("/settings");
      },
      onHelp() {
        void router.navigate("/help");
      },
      // Asks first if a form has unsaved changes (UnsavedChangesGuard).
      onQuit() {
        const ui = useUiStore.getState();
        if (ui.unsavedForms.length > 0) ui.setAsksToQuit(true);
        else void closeWindow();
      },
    };
    void installAppMenu(actions);
    return installShortcuts(actions);
  }, []);

  return (
    <>
      <TitleBar />
      <RouterProvider router={router} />
    </>
  );
}

export default App;
