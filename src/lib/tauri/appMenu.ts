import { isTauri } from "@tauri-apps/api/core";
import { Menu, MenuItem, PredefinedMenuItem, Submenu } from "@tauri-apps/api/menu";
import { log } from "@/lib/log";
import { platform } from "@/lib/platform";

/**
 * Adds File → Print… (⌘P, docs/printing.md, decision 4), Settings… (⌘,,
 * docs/settings.md) and Help → Groundwork Help (⌘?, docs/help.md, Decision 5)
 * to the app's standard menu, and swaps its Quit (⌘Q) for
 * one that asks before dropping unsaved changes, built from TypeScript with
 * Tauri's menu API — no Rust. Only in the Mac app: a browser has its own menus,
 * and Windows and Linux use `installShortcuts`.
 */
export async function installAppMenu(actions: { onPrint: () => void; onSettings: () => void; onHelp: () => void; onQuit: () => void }): Promise<void> {
  if (!isTauri() || platform() !== "mac") return;
  try {
    const menu = await Menu.default();
    const print = await MenuItem.new({ id: "print", text: "Print…", accelerator: "CmdOrCtrl+P", action: actions.onPrint });
    const settings = await MenuItem.new({ id: "settings", text: "Settings…", accelerator: "CmdOrCtrl+,", action: actions.onSettings });
    // ⌘? is ⇧⌘/ — the shortcut every Mac app gives its own help.
    const help = await MenuItem.new({ id: "help", text: "Groundwork Help", accelerator: "CmdOrCtrl+Shift+/", action: actions.onHelp });
    const items = await menu.items();
    let file: Submenu | undefined;
    let helpMenu: Submenu | undefined;
    for (const item of items) {
      if (!(item instanceof Submenu)) continue;
      const text = await item.text();
      if (text === "File") file = item;
      if (text === "Help") helpMenu = item;
    }
    if (file) {
      await file.append([await PredefinedMenuItem.new({ item: "Separator" }), print]);
    } else {
      // After the app menu, where File usually sits.
      await menu.insert(await Submenu.new({ text: "File", items: [print] }), 1);
    }
    // First in the Help menu, so it isn't left empty (macOS still adds its own search field).
    if (helpMenu) {
      await helpMenu.insert(help, 0);
    } else {
      helpMenu = await Submenu.new({ text: "Help", items: [help] });
      await menu.append(helpMenu);
    }
    await helpMenu.setAsHelpMenuForNSApp();
    // In the app menu, just after About, where every Mac app keeps it.
    const appMenu = items[0];
    if (appMenu instanceof Submenu) {
      await appMenu.insert([await PredefinedMenuItem.new({ item: "Separator" }), settings], 1);
      // The standard Quit can't be stopped, so it would drop unsaved changes
      // without asking. Our own item asks first (docs/audit-2026-11.md, A-02).
      const appItems = await appMenu.items();
      for (const [position, item] of appItems.entries()) {
        if (!(item instanceof PredefinedMenuItem) || !(await item.text()).startsWith("Quit")) continue;
        const quit = await MenuItem.new({ id: "quit", text: await item.text(), accelerator: "CmdOrCtrl+Q", action: actions.onQuit });
        await appMenu.removeAt(position);
        await appMenu.insert(quit, position);
        break;
      }
    }
    await menu.setAsAppMenu();
  } catch (cause) {
    log.error(`Couldn't add to the menu: ${cause instanceof Error ? cause.message : String(cause)}`);
  }
}

/**
 * The menu's shortcuts on Windows and Linux, which have no menu bar
 * (docs/windows-and-linux.md, Decision 3): Ctrl+P, Ctrl+, and F1 for Help.
 * Closing the window already asks about unsaved changes. Returns a function
 * that removes them.
 */
export function installShortcuts(actions: { onPrint: () => void; onSettings: () => void; onHelp: () => void }): () => void {
  if (!isTauri() || platform() === "mac") return () => {};
  function onKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.shiftKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    const action = event.ctrlKey
      ? { p: actions.onPrint, ",": actions.onSettings }[key]
      : key === "f1"
        ? actions.onHelp
        : undefined;
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) action();
  }
  window.addEventListener("keydown", onKeyDown);
  return () => window.removeEventListener("keydown", onKeyDown);
}
