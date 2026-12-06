pub mod backup;

use std::fs;
use std::path::Path;

use tauri::AppHandle;
use tauri_plugin_fs::FsExt;

/// Whether `path` may become a plan folder: one a dialog has already let
/// through, one that already holds a plan (`groundwork.json`), or an empty one
/// for a new plan. Anything else — a home folder, `/` — is refused, so the
/// webview can't widen its own file access (docs/audit-2026-11.md, A-03).
fn may_be_plan_folder(already_allowed: bool, path: &Path) -> bool {
    if already_allowed {
        return true;
    }
    if !path.is_dir() {
        return false;
    }
    // iCloud may hold the index as a placeholder until it's downloaded.
    if path.join("groundwork.json").is_file() || path.join(".groundwork.json.icloud").is_file() {
        return true;
    }
    fs::read_dir(path).is_ok_and(|mut entries| {
        entries.all(|entry| {
            entry.is_ok_and(|entry| entry.file_name() == ".DS_Store")
        })
    })
}

/// Grants filesystem scope to `new_path`, recursively: the runtime half of the
/// `fs` capability's scope, which is otherwise empty (see ROADMAP.md, "tighten
/// the fs capability scope"). The frontend calls this from
/// `src/stores/settings.ts` for each plan folder it learns of, before ever
/// handing that path to a `FolderAdapter`. Only a folder that may be a plan
/// folder (`may_be_plan_folder`) is granted.
///
/// Access lasts until the app quits. Nothing is forbidden when switching plans,
/// because Tauri's forbids can't be undone and would block going back
/// (docs/plans.md).
///
/// The app config directory (where the list of plans lives) is granted
/// separately and permanently at startup, in `lib.rs`'s `setup` hook.
#[tauri::command]
pub fn set_plan_folder_scope(app: AppHandle, new_path: String) -> Result<(), String> {
    let scope = app.fs_scope();
    if !may_be_plan_folder(scope.is_allowed(&new_path), Path::new(&new_path)) {
        return Err(format!(
            "{new_path} doesn't hold a Groundwork plan. Choose the plan's folder again."
        ));
    }
    scope
        .allow_directory(&new_path, true)
        .map_err(|error| error.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    fn scratch(name: &str) -> PathBuf {
        let path = std::env::temp_dir().join(format!("groundwork-scope-test-{}-{name}", std::process::id()));
        let _ = fs::remove_dir_all(&path);
        fs::create_dir_all(&path).unwrap();
        path
    }

    #[test]
    fn grants_a_plan_an_empty_folder_or_what_a_dialog_allowed() {
        let plan = scratch("plan");
        fs::write(plan.join("groundwork.json"), "{}").unwrap();
        assert!(may_be_plan_folder(false, &plan));

        let in_icloud = scratch("icloud");
        fs::write(in_icloud.join(".groundwork.json.icloud"), "x").unwrap();
        assert!(may_be_plan_folder(false, &in_icloud));

        let empty = scratch("empty");
        fs::write(empty.join(".DS_Store"), "x").unwrap();
        assert!(may_be_plan_folder(false, &empty));

        let other = scratch("other");
        fs::write(other.join("notes.txt"), "x").unwrap();
        assert!(may_be_plan_folder(true, &other));

        for path in [plan, in_icloud, empty, other] {
            fs::remove_dir_all(path).unwrap();
        }
    }

    #[test]
    fn refuses_any_other_folder() {
        let other = scratch("refused");
        fs::write(other.join("notes.txt"), "x").unwrap();
        assert!(!may_be_plan_folder(false, &other));
        assert!(!may_be_plan_folder(false, &other.join("missing")));
        fs::remove_dir_all(other).unwrap();
    }
}
