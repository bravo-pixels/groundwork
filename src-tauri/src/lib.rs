// Commands exposed to the frontend live in `src/commands/` and are
// registered here.
mod commands;

use tauri::Manager;
use tauri_plugin_fs::FsExt;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_process::init())
        // Saves the window's size and position on quit and restores them at launch.
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .setup(|app| {
            // Only GitHub's release builds carry the updater's settings
            // (tauri.release.conf.json); the plugin won't start without them.
            if app.config().plugins.0.contains_key("updater") {
                app.handle()
                    .plugin(tauri_plugin_updater::Builder::new().build())?;
            }
            // The remembered-plan-folder pointer (app-settings.json) lives
            // here, and planFolder.ts needs to read it before any plan
            // folder is even known — so, unlike the plan folder itself,
            // this is granted once, unconditionally, rather than
            // dynamically from the frontend. See commands::set_plan_folder_scope.
            let config_dir = app.path().app_config_dir()?;
            app.fs_scope().allow_directory(config_dir, true)?;
            // The problem log (docs/logging.md), in the system's own log folder.
            let log_dir = app.path().app_log_dir()?;
            app.fs_scope().allow_directory(log_dir, true)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::set_plan_folder_scope,
            commands::backup::zip_folder,
            commands::backup::list_zip,
            commands::backup::unzip_to_folder,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
