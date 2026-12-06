//! Zipping a plan folder and unpacking one (docs/backup.md).
//!
//! This is in Rust because a plan with years of photos can pass 4 GB, and the
//! work has to stream from disk. Apart from the read-me it adds, it knows about
//! folders and zips, not plans: choosing what to unpack and checking the result
//! is TypeScript's job.
//!
//! Error strings are shown to the user as they are.

use std::fs::{self, File};
use std::io::{self, BufReader, BufWriter, Read, Write};
use std::path::{Component, Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use tauri::AppHandle;
use tauri_plugin_fs::FsExt;
use zip::write::SimpleFileOptions;
use zip::{CompressionMethod, ZipArchive, ZipWriter};

/// Above this, an entry needs Zip64 sizes.
const LARGE_FILE: u64 = u32::MAX as u64;

/// Already compressed, so compressing again costs time and saves nothing.
const STORED_EXTENSIONS: [&str; 9] = [
    "jpg", "jpeg", "png", "heic", "heif", "webp", "pdf", "zip", "gz",
];

/// Added at the top of every backup and left out when one is restored. A name
/// of its own, so it can't be mistaken for a file someone keeps in their plan.
const READ_ME_NAME: &str = "Read me - Groundwork backup.txt";

/// A real backup unpacks to about its own size: photos and PDFs are stored as
/// they are, and only the small JSON files compress. A zip that would unpack to
/// more than this many times its size, and more than `UNPACK_FLOOR`, is refused
/// before anything is written, so a "zip bomb" can't fill the disk.
const UNPACK_RATIO: u64 = 20;

/// Small plans are mostly JSON, which can compress further than `UNPACK_RATIO`.
/// Below this, any ratio is fine.
const UNPACK_FLOOR: u64 = 100 * 1024 * 1024;

const NOT_A_BACKUP: &str =
    "This zip would unpack to far more than a Groundwork backup does, so it was left alone. Nothing was restored.";

/// Whether files adding up to `declared` bytes are too much to unpack from a
/// zip of `zip_size` bytes.
fn unpacks_too_large(declared: u64, zip_size: u64) -> bool {
    declared > UNPACK_FLOOR.max(zip_size.saturating_mul(UNPACK_RATIO))
}

const READ_ME: &str = "\
This is a backup of your Groundwork plan.

Keep this zip file somewhere other than your computer, such as an external
drive or a cloud folder.


TO RESTORE IT

Open Groundwork, go to Settings, and choose
Restore from a backup. On a new computer, the same choice is on the Welcome
screen. Choose the zip file itself. You don't need to unzip it first. It's
added to your list of plans in a new folder, and your other plans aren't
changed.


WHAT'S INSIDE

Your photos, maps and attached files are in the \"properties\" folder, in their
original formats. You can open those directly.

The files ending in .json hold the rest of your plan, in the form Groundwork
reads. They aren't meant for reading, and changing them could stop the backup
from restoring, so it's best to leave them as they are.


TO READ OR SHARE YOUR PLAN

Open Groundwork, go to Settings, and choose Save a readable copy.
That makes a PDF of your plan.
";

struct PlanFile {
    /// `/`-separated, relative to the plan folder.
    relative: String,
    absolute: PathBuf,
    size: u64,
}

/// Leftovers from an interrupted save look like `name.json.tmp-<36-character id>`.
fn is_temp_file(name: &str) -> bool {
    name.rfind(".tmp-")
        .is_some_and(|at| name.len() - at - ".tmp-".len() == 36)
}

/// Files that aren't part of the plan.
fn is_skipped(name: &str) -> bool {
    name == ".DS_Store" || name == "Thumbs.db" || is_temp_file(name)
}

/// iCloud Drive's stand-in for a file that hasn't been downloaded.
fn is_cloud_placeholder(name: &str) -> bool {
    name.starts_with('.') && name.ends_with(".icloud")
}

fn collect_files(dir: &Path, prefix: &str, files: &mut Vec<PlanFile>) -> Result<(), String> {
    let cannot_read = |error: io::Error| format!("Couldn't read {}: {error}", dir.display());
    let mut entries = fs::read_dir(dir)
        .map_err(cannot_read)?
        .collect::<Result<Vec<_>, _>>()
        .map_err(cannot_read)?;
    entries.sort_by_key(|entry| entry.file_name());

    for entry in entries {
        let os_name = entry.file_name();
        let name = os_name
            .to_str()
            .ok_or_else(|| format!("Couldn't back up {}: its name isn't valid text.", entry.path().display()))?;
        // A folder unzipped by hand and used as a plan has the old read-me in it.
        if is_skipped(name) || (prefix.is_empty() && name == READ_ME_NAME) {
            continue;
        }
        if is_cloud_placeholder(name) {
            let place = if prefix.is_empty() {
                "your plan folder".to_string()
            } else {
                format!("“{}”", prefix.trim_end_matches('/'))
            };
            return Err(format!(
                "Some files in {place} are still in iCloud. Download them in Finder, then save the backup again."
            ));
        }
        let kind = entry.file_type().map_err(cannot_read)?;
        let relative = format!("{prefix}{name}");
        if kind.is_dir() {
            collect_files(&entry.path(), &format!("{relative}/"), files)?;
        } else if kind.is_file() {
            let size = entry.metadata().map_err(cannot_read)?.len();
            files.push(PlanFile { relative, absolute: entry.path(), size });
        }
        // Symbolic links are left out: a backup holds the plan's own files.
    }
    Ok(())
}

fn compression_for(path: &str) -> CompressionMethod {
    let extension = path.rsplit('.').next().unwrap_or("").to_ascii_lowercase();
    if STORED_EXTENSIONS.contains(&extension.as_str()) {
        CompressionMethod::Stored
    } else {
        CompressionMethod::Deflated
    }
}

fn write_zip(path: &Path, top: &str, files: &[PlanFile]) -> Result<(), String> {
    let failed = |error: String| format!("Couldn't write the backup: {error}");
    let output = File::create(path).map_err(|e| failed(e.to_string()))?;
    let mut zip = ZipWriter::new(BufWriter::new(output));

    for file in files {
        let options = SimpleFileOptions::default()
            .compression_method(compression_for(&file.relative))
            .large_file(file.size >= LARGE_FILE)
            .unix_permissions(0o644);
        zip.start_file(format!("{top}/{}", file.relative), options)
            .map_err(|e| failed(e.to_string()))?;
        let mut input = File::open(&file.absolute)
            .map_err(|e| format!("Couldn't read “{}”: {e}", file.relative))?;
        io::copy(&mut input, &mut zip)
            .map_err(|e| format!("Couldn't back up “{}”: {e}", file.relative))?;
    }

    // Last, so entries line up with `files` when the zip is checked.
    zip.start_file(
        format!("{top}/{READ_ME_NAME}"),
        SimpleFileOptions::default().unix_permissions(0o644),
    )
    .map_err(|e| failed(e.to_string()))?;
    zip.write_all(READ_ME.as_bytes())
        .map_err(|e| failed(e.to_string()))?;

    let mut buffered = zip.finish().map_err(|e| failed(e.to_string()))?;
    buffered.flush().map_err(|e| failed(e.to_string()))?;
    buffered
        .get_ref()
        .sync_all()
        .map_err(|e| failed(e.to_string()))
}

/// Reads every entry back: reaching the end of one checks its checksum.
fn verify_zip(path: &Path, top: &str, files: &[PlanFile]) -> Result<(), String> {
    let failed = |detail: String| format!("The backup didn't pass its check, so it wasn't saved: {detail}");
    let input = File::open(path).map_err(|e| failed(e.to_string()))?;
    let mut archive = ZipArchive::new(BufReader::new(input)).map_err(|e| failed(e.to_string()))?;
    let expected_entries = files.len() + 1; // the read-me
    if archive.len() != expected_entries {
        return Err(failed(format!(
            "it holds {} files, not {expected_entries}.",
            archive.len()
        )));
    }
    for (index, file) in files.iter().enumerate() {
        let mut entry = archive.by_index(index).map_err(|e| failed(e.to_string()))?;
        let expected = format!("{top}/{}", file.relative);
        let name = entry.name().map_err(|e| failed(e.to_string()))?.to_string();
        if name != expected {
            return Err(failed(format!("found “{name}” where “{expected}” belongs.")));
        }
        let copied = io::copy(&mut entry, &mut io::sink())
            .map_err(|e| failed(format!("“{}”: {e}", file.relative)))?;
        if copied != file.size {
            return Err(failed(format!("“{}” is the wrong size.", file.relative)));
        }
    }
    Ok(())
}

fn temp_path_for(dest: &Path) -> PathBuf {
    let stamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|elapsed| elapsed.as_nanos())
        .unwrap_or(0);
    let mut name = dest.as_os_str().to_os_string();
    name.push(format!(".partial-{stamp}"));
    PathBuf::from(name)
}

/// Zips `source` to `dest`, holding one folder named after `dest`. Returns how
/// many files went in. `dest` only appears once the zip has been checked.
pub fn zip_dir(source: &Path, dest: &Path) -> Result<u64, String> {
    let source = source
        .canonicalize()
        .map_err(|e| format!("Couldn't find your plan folder: {e}"))?;
    let parent = dest
        .parent()
        .ok_or("Choose a folder to save the backup in.")?
        .canonicalize()
        .map_err(|e| format!("Couldn't find the folder to save the backup in: {e}"))?;
    if parent.starts_with(&source) {
        return Err("Save the backup somewhere outside your plan folder.".to_string());
    }
    let top = dest
        .file_stem()
        .and_then(|stem| stem.to_str())
        .ok_or("Give the backup a file name.")?;

    let mut files = Vec::new();
    collect_files(&source, "", &mut files)?;
    if files.is_empty() {
        return Err("Your plan folder is empty, so there's nothing to back up.".to_string());
    }

    let temp = temp_path_for(dest);
    let saved = write_zip(&temp, top, &files)
        .and_then(|()| verify_zip(&temp, top, &files))
        .and_then(|()| {
            fs::rename(&temp, dest).map_err(|e| format!("Couldn't save the backup: {e}"))
        });
    if saved.is_err() {
        let _ = fs::remove_file(&temp);
    }
    saved.map(|()| files.len() as u64)
}

fn open_archive(zip: &Path) -> Result<ZipArchive<BufReader<File>>, String> {
    let input = File::open(zip).map_err(|e| format!("Couldn't open the backup: {e}"))?;
    ZipArchive::new(BufReader::new(input))
        .map_err(|e| format!("This file isn't a zip Groundwork can read: {e}"))
}

/// Every name in the zip.
pub fn zip_entries(zip: &Path) -> Result<Vec<String>, String> {
    open_archive(zip)?
        .file_names()
        .map(|name| {
            name.map(|name| name.into_owned())
                .map_err(|e| format!("This zip has a name Groundwork can't read: {e}"))
        })
        .collect()
}

/// Makes `<parent>/<name>`, or `<name> 2`, `<name> 3`…: always a new folder.
fn create_new_folder(parent: &Path, name: &str) -> Result<PathBuf, String> {
    for attempt in 1..=1000 {
        let candidate = if attempt == 1 {
            parent.join(name)
        } else {
            parent.join(format!("{name} {attempt}"))
        };
        match fs::create_dir(&candidate) {
            Ok(()) => return Ok(candidate),
            Err(error) if error.kind() == io::ErrorKind::AlreadyExists => continue,
            Err(error) => return Err(format!("Couldn't make a folder for the plan: {error}")),
        }
    }
    Err("Couldn't find an unused folder name there. Choose another place.".to_string())
}

/// Unpacks the part of `zip` under `prefix` into a new folder inside `parent`,
/// refusing the whole zip if any entry is a link or would land outside the
/// folder. Returns the new folder and how many files went in.
pub fn unpack(
    zip: &Path,
    parent: &Path,
    name: &str,
    prefix: &str,
    avoid: Option<&Path>,
) -> Result<(PathBuf, u64), String> {
    let mut parts = Path::new(name).components();
    if !matches!((parts.next(), parts.next()), (Some(Component::Normal(_)), None)) {
        return Err("The restored plan's folder needs a plain name.".to_string());
    }
    let parent = parent
        .canonicalize()
        .map_err(|e| format!("Couldn't find that folder: {e}"))?;
    if let Some(avoid) = avoid.and_then(|path| path.canonicalize().ok()) {
        if parent.starts_with(avoid) {
            return Err("Choose a place outside your current plan folder.".to_string());
        }
    }

    let zip_size = fs::metadata(zip).map_err(|e| format!("Couldn't open the backup: {e}"))?.len();
    let mut archive = open_archive(zip)?;
    let unsafe_zip = "This zip has files Groundwork won't unpack, such as links or paths outside its folder. Nothing was restored.";
    let mut wanted = Vec::new();
    for index in 0..archive.len() {
        let entry = archive
            .by_index_raw(index)
            .map_err(|e| format!("This zip is damaged: {e}"))?;
        if entry.is_symlink() {
            return Err(unsafe_zip.to_string());
        }
        // `enclosed_name` drops a leading root instead of refusing it.
        let raw = entry.name().map_err(|_| unsafe_zip)?;
        if raw.starts_with(['/', '\\']) || raw.as_bytes().get(1) == Some(&b':') {
            return Err(unsafe_zip.to_string());
        }
        let path = entry.enclosed_name().ok_or(unsafe_zip)?;
        if entry.is_dir() || path.starts_with("__MACOSX") {
            continue;
        }
        if path.file_name().and_then(|n| n.to_str()).is_some_and(is_skipped) {
            continue;
        }
        if let Ok(relative) = path.strip_prefix(prefix) {
            if relative != Path::new(READ_ME_NAME) {
                wanted.push((index, relative.to_path_buf(), entry.size()));
            }
        }
    }
    if wanted.is_empty() {
        return Err("This zip doesn't contain a Groundwork plan.".to_string());
    }
    let declared = wanted.iter().fold(0u64, |total, (_, _, size)| total.saturating_add(*size));
    if unpacks_too_large(declared, zip_size) {
        return Err(NOT_A_BACKUP.to_string());
    }

    let folder = create_new_folder(&parent, name)?;
    let unpacked = wanted.iter().try_for_each(|(index, relative, size)| {
        let shown = relative.display();
        let damaged = |e: String| format!("Couldn't unpack “{shown}”: {e}");
        let mut entry = archive.by_index(*index).map_err(|e| damaged(e.to_string()))?;
        let target = folder.join(relative);
        if let Some(directory) = target.parent() {
            fs::create_dir_all(directory).map_err(|e| damaged(e.to_string()))?;
        }
        let mut output = File::create_new(&target).map_err(|e| damaged(e.to_string()))?;
        // One byte past what it declared is enough to know it lied.
        let written = io::copy(&mut (&mut entry).take(size.saturating_add(1)), &mut output)
            .map_err(|e| damaged(e.to_string()))?;
        if written > *size {
            return Err(NOT_A_BACKUP.to_string());
        }
        Ok::<(), String>(())
    });
    if let Err(error) = unpacked {
        // Only ever the folder made just above.
        let _ = fs::remove_dir_all(&folder);
        return Err(error);
    }
    Ok((folder, wanted.len() as u64))
}

/// Rust isn't bound by the `fs` scope, so each command applies it itself: the
/// plan folder is granted when it's opened, and the dialogs grant what's chosen.
fn require_allowed(app: &AppHandle, path: &str) -> Result<(), String> {
    if app.fs_scope().is_allowed(path) {
        Ok(())
    } else {
        Err(format!("Groundwork doesn't have access to {path}. Choose it again."))
    }
}

#[tauri::command(async)]
pub fn zip_folder(app: AppHandle, source: String, dest: String) -> Result<u64, String> {
    require_allowed(&app, &source)?;
    require_allowed(&app, &dest)?;
    zip_dir(Path::new(&source), Path::new(&dest))
}

#[tauri::command(async)]
pub fn list_zip(app: AppHandle, zip: String) -> Result<Vec<String>, String> {
    require_allowed(&app, &zip)?;
    zip_entries(Path::new(&zip))
}

#[tauri::command(async)]
pub fn unzip_to_folder(
    app: AppHandle,
    zip: String,
    parent: String,
    name: String,
    prefix: String,
    avoid: Option<String>,
) -> Result<(String, u64), String> {
    require_allowed(&app, &zip)?;
    require_allowed(&app, &parent)?;
    let (folder, files) = unpack(
        Path::new(&zip),
        Path::new(&parent),
        &name,
        &prefix,
        avoid.as_deref().map(Path::new),
    )?;
    Ok((folder.to_string_lossy().into_owned(), files))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{Read, Seek, SeekFrom};
    use std::sync::atomic::{AtomicU32, Ordering};

    static NEXT: AtomicU32 = AtomicU32::new(0);

    /// A folder of its own for one test, removed when the test ends.
    struct Scratch(PathBuf);

    impl Scratch {
        fn new() -> Self {
            let id = NEXT.fetch_add(1, Ordering::SeqCst);
            let path = std::env::temp_dir()
                .join(format!("groundwork-backup-test-{}-{id}", std::process::id()));
            fs::create_dir_all(&path).unwrap();
            Scratch(path.canonicalize().unwrap())
        }
        fn path(&self, relative: &str) -> PathBuf {
            self.0.join(relative)
        }
        fn write(&self, relative: &str, contents: &[u8]) {
            let path = self.path(relative);
            fs::create_dir_all(path.parent().unwrap()).unwrap();
            fs::write(path, contents).unwrap();
        }
    }

    impl Drop for Scratch {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    fn sample_plan(scratch: &Scratch) -> PathBuf {
        scratch.write("plan/groundwork.json", b"{\"schemaVersion\":1}");
        scratch.write("plan/properties/p1/property.json", b"{\"name\":\"Oak Hollow\"}");
        scratch.write("plan/properties/p1/photos/2026 gate ab12.jpg", &[0xFF, 0xD8, 1, 2, 3]);
        scratch.path("plan")
    }

    /// Builds a zip by hand, for layouts Groundwork would never write.
    fn zip_of(path: &Path, build: impl FnOnce(&mut ZipWriter<File>)) {
        let mut zip = ZipWriter::new(File::create(path).unwrap());
        build(&mut zip);
        zip.finish().unwrap();
    }

    fn add(zip: &mut ZipWriter<File>, name: &str, contents: &[u8]) {
        zip.start_file(name, SimpleFileOptions::default()).unwrap();
        zip.write_all(contents).unwrap();
    }

    #[test]
    fn round_trips_a_plan_under_one_top_folder() {
        let scratch = Scratch::new();
        let plan = sample_plan(&scratch);
        let backup = scratch.path("My backup.zip");

        assert_eq!(zip_dir(&plan, &backup).unwrap(), 3);

        let names = zip_entries(&backup).unwrap();
        assert!(names.contains(&"My backup/groundwork.json".to_string()));
        assert!(names.iter().all(|name| name.starts_with("My backup/")));

        let (folder, files) = unpack(&backup, &scratch.0, "Restored", "My backup", None).unwrap();
        assert_eq!(files, 3);
        assert_eq!(folder, scratch.path("Restored"));
        assert_eq!(
            fs::read(folder.join("properties/p1/photos/2026 gate ab12.jpg")).unwrap(),
            vec![0xFF, 0xD8, 1, 2, 3]
        );
        assert_eq!(
            fs::read(folder.join("groundwork.json")).unwrap(),
            b"{\"schemaVersion\":1}"
        );
    }

    #[test]
    fn leaves_out_system_files_and_interrupted_saves_but_keeps_unknown_files() {
        let scratch = Scratch::new();
        let plan = sample_plan(&scratch);
        scratch.write("plan/.DS_Store", b"x");
        scratch.write("plan/properties/Thumbs.db", b"x");
        scratch.write("plan/goals.json.tmp-12345678-1234-1234-1234-123456789012", b"x");
        scratch.write("plan/my notes.txt", b"keep me");
        let backup = scratch.path("b.zip");

        assert_eq!(zip_dir(&plan, &backup).unwrap(), 4);
        let names = zip_entries(&backup).unwrap();
        assert!(names.contains(&"b/my notes.txt".to_string()));
        assert!(!names.iter().any(|n| n.contains(".DS_Store") || n.contains("Thumbs") || n.contains(".tmp-")));
    }

    #[test]
    fn adds_a_read_me_that_restoring_leaves_out() {
        let scratch = Scratch::new();
        let plan = sample_plan(&scratch);
        let backup = scratch.path("b.zip");
        zip_dir(&plan, &backup).unwrap();

        let mut archive = open_archive(&backup).unwrap();
        let mut text = String::new();
        archive
            .by_name(&format!("b/{READ_ME_NAME}"))
            .unwrap()
            .read_to_string(&mut text)
            .unwrap();
        assert!(text.contains("Restore from a backup"));

        let (folder, files) = unpack(&backup, &scratch.0, "Restored", "b", None).unwrap();
        assert_eq!(files, 3);
        assert!(!folder.join(READ_ME_NAME).exists());
    }

    #[test]
    fn backing_up_a_hand_unzipped_folder_has_one_read_me() {
        let scratch = Scratch::new();
        let plan = sample_plan(&scratch);
        scratch.write(&format!("plan/{READ_ME_NAME}"), b"from an earlier backup");
        let backup = scratch.path("b.zip");

        assert_eq!(zip_dir(&plan, &backup).unwrap(), 3);
        let names = zip_entries(&backup).unwrap();
        assert_eq!(names.iter().filter(|n| n.ends_with(READ_ME_NAME)).count(), 1);
    }

    #[test]
    fn stores_photos_and_compresses_json() {
        let scratch = Scratch::new();
        let plan = scratch.path("plan");
        scratch.write("plan/a.json", &vec![b'a'; 10_000]);
        scratch.write("plan/b.JPG", &vec![b'b'; 10_000]);
        let backup = scratch.path("b.zip");
        zip_dir(&plan, &backup).unwrap();

        let mut archive = open_archive(&backup).unwrap();
        assert_eq!(archive.by_name("b/a.json").unwrap().compression(), CompressionMethod::Deflated);
        assert_eq!(archive.by_name("b/b.JPG").unwrap().compression(), CompressionMethod::Stored);
    }

    #[test]
    fn stops_when_files_are_still_in_icloud() {
        let scratch = Scratch::new();
        let plan = sample_plan(&scratch);
        scratch.write("plan/properties/p1/photos/.2026 oak cd34.jpg.icloud", b"x");
        let backup = scratch.path("b.zip");

        let message = zip_dir(&plan, &backup).unwrap_err();
        assert!(message.contains("properties/p1/photos"), "{message}");
        assert!(!backup.exists());
    }

    #[test]
    fn refuses_to_save_inside_the_plan_folder() {
        let scratch = Scratch::new();
        let plan = sample_plan(&scratch);
        let message = zip_dir(&plan, &plan.join("properties/b.zip")).unwrap_err();
        assert!(message.contains("outside your plan folder"), "{message}");
    }

    #[test]
    fn replacing_an_old_backup_only_happens_after_the_check() {
        let scratch = Scratch::new();
        let plan = sample_plan(&scratch);
        let backup = scratch.path("b.zip");
        fs::write(&backup, b"older backup").unwrap();

        zip_dir(&plan, &backup).unwrap();
        assert_eq!(zip_entries(&backup).unwrap().len(), 4); // three files and the read-me
        let leftovers = fs::read_dir(&scratch.0).unwrap().filter_map(Result::ok)
            .filter(|e| e.file_name().to_string_lossy().contains(".partial-")).count();
        assert_eq!(leftovers, 0);
    }

    #[test]
    fn the_check_catches_a_damaged_zip() {
        let scratch = Scratch::new();
        let plan = scratch.path("plan");
        scratch.write("plan/photo.jpg", &vec![7u8; 4096]);
        let mut files = Vec::new();
        collect_files(&plan, "", &mut files).unwrap();
        let zip = scratch.path("b.zip");
        write_zip(&zip, "b", &files).unwrap();
        verify_zip(&zip, "b", &files).unwrap();

        // Flip a byte in the middle of the stored photo.
        let mut file = fs::OpenOptions::new().read(true).write(true).open(&zip).unwrap();
        file.seek(SeekFrom::Start(2048)).unwrap();
        let mut byte = [0u8];
        file.read_exact(&mut byte).unwrap();
        file.seek(SeekFrom::Start(2048)).unwrap();
        file.write_all(&[byte[0] ^ 0xFF]).unwrap();
        drop(file);

        assert!(verify_zip(&zip, "b", &files).is_err());
    }

    #[test]
    fn refuses_a_zip_that_unpacks_far_larger_than_itself() {
        // A real backup: about its own size, or small and mostly JSON.
        assert!(!unpacks_too_large(5 << 30, 5 << 30));
        assert!(!unpacks_too_large(50 << 20, 1 << 10));
        // A zip bomb: 10 KB that claims to hold 4 GB, or 1 GB that claims 1 TB.
        assert!(unpacks_too_large(4 << 30, 10 << 10));
        assert!(unpacks_too_large(1 << 40, 1 << 30));
    }

    #[test]
    fn refuses_a_zip_before_writing_anything_when_it_unpacks_too_large() {
        let scratch = Scratch::new();
        let zip = scratch.path("bomb.zip");
        zip_of(&zip, |z| {
            add(z, "groundwork.json", b"{}");
            z.start_file("zeros.bin", SimpleFileOptions::default()).unwrap();
            let zeros = vec![0u8; 1 << 20];
            for _ in 0..=(UNPACK_FLOOR >> 20) {
                z.write_all(&zeros).unwrap();
            }
        });
        assert_eq!(unpack(&zip, &scratch.0, "Restored", "", None).unwrap_err(), NOT_A_BACKUP);
        assert!(!scratch.path("Restored").exists());
    }

    #[test]
    fn unpacks_a_zip_with_the_plan_at_the_top() {
        let scratch = Scratch::new();
        let zip = scratch.path("flat.zip");
        zip_of(&zip, |z| {
            add(z, "groundwork.json", b"{}");
            add(z, "properties/p1/property.json", b"{}");
        });
        let (folder, files) = unpack(&zip, &scratch.0, "Restored", "", None).unwrap();
        assert_eq!(files, 2);
        assert!(folder.join("properties/p1/property.json").is_file());
    }

    #[test]
    fn skips_what_finder_adds() {
        let scratch = Scratch::new();
        let zip = scratch.path("finder.zip");
        zip_of(&zip, |z| {
            z.add_directory("groundwork data/", SimpleFileOptions::default()).unwrap();
            add(z, "groundwork data/groundwork.json", b"{}");
            add(z, "groundwork data/.DS_Store", b"x");
            add(z, "__MACOSX/groundwork data/._groundwork.json", b"x");
        });
        let (folder, files) = unpack(&zip, &scratch.0, "Restored", "groundwork data", None).unwrap();
        assert_eq!(files, 1);
        assert!(folder.join("groundwork.json").is_file());
        assert!(!folder.join(".DS_Store").exists());
    }

    #[test]
    fn never_reuses_a_folder() {
        let scratch = Scratch::new();
        let zip = scratch.path("flat.zip");
        zip_of(&zip, |z| add(z, "groundwork.json", b"new"));
        scratch.write("Restored/groundwork.json", b"existing");

        let (folder, _) = unpack(&zip, &scratch.0, "Restored", "", None).unwrap();
        assert_eq!(folder, scratch.path("Restored 2"));
        assert_eq!(fs::read(scratch.path("Restored/groundwork.json")).unwrap(), b"existing");
    }

    #[test]
    fn refuses_paths_that_leave_the_folder() {
        for name in ["../escaped.json", "/tmp/groundwork-escaped.json", "a/../../escaped.json"] {
            let scratch = Scratch::new();
            let zip = scratch.path("evil.zip");
            zip_of(&zip, |z| {
                add(z, "groundwork.json", b"{}");
                add(z, name, b"x");
            });
            fs::create_dir(scratch.path("inner")).unwrap();
            let message = unpack(&zip, &scratch.path("inner"), "Restored", "", None).unwrap_err();
            assert!(message.contains("won't unpack"), "{name}: {message}");
            assert!(!scratch.path("inner/Restored").exists(), "{name}");
            assert!(!scratch.path("escaped.json").exists(), "{name}");
            assert!(!Path::new("/tmp/groundwork-escaped.json").exists(), "{name}");
        }
    }

    #[test]
    fn refuses_symlinks() {
        let scratch = Scratch::new();
        let zip = scratch.path("link.zip");
        zip_of(&zip, |z| {
            add(z, "groundwork.json", b"{}");
            z.add_symlink("properties", "/etc", SimpleFileOptions::default()).unwrap();
        });
        let message = unpack(&zip, &scratch.0, "Restored", "", None).unwrap_err();
        assert!(message.contains("won't unpack"), "{message}");
        assert!(!scratch.path("Restored").exists());
    }

    #[test]
    fn refuses_to_unpack_inside_the_open_plan() {
        let scratch = Scratch::new();
        let plan = sample_plan(&scratch);
        let zip = scratch.path("flat.zip");
        zip_of(&zip, |z| add(z, "groundwork.json", b"{}"));

        let message = unpack(&zip, &plan.join("properties"), "Restored", "", Some(&plan)).unwrap_err();
        assert!(message.contains("outside your current plan folder"), "{message}");
    }

    #[test]
    fn refuses_a_folder_name_that_is_a_path() {
        let scratch = Scratch::new();
        let zip = scratch.path("flat.zip");
        zip_of(&zip, |z| add(z, "groundwork.json", b"{}"));
        for name in ["..", "a/b", ""] {
            assert!(unpack(&zip, &scratch.0, name, "", None).is_err(), "{name}");
        }
    }

    #[test]
    fn says_so_when_the_file_is_not_a_zip() {
        let scratch = Scratch::new();
        let path = scratch.path("not.zip");
        fs::write(&path, b"just some text").unwrap();
        assert!(zip_entries(&path).unwrap_err().contains("isn't a zip"));
    }

    #[test]
    fn removes_a_half_unpacked_folder_when_an_entry_is_damaged() {
        let scratch = Scratch::new();
        let zip = scratch.path("damaged.zip");
        let body = vec![9u8; 4096];
        let mut writer = ZipWriter::new(File::create(&zip).unwrap());
        let stored = SimpleFileOptions::default().compression_method(CompressionMethod::Stored);
        writer.start_file("groundwork.json", stored).unwrap();
        writer.write_all(b"{}").unwrap();
        writer.start_file("photo.jpg", stored).unwrap();
        writer.write_all(&body).unwrap();
        writer.finish().unwrap();

        let mut file = fs::OpenOptions::new().read(true).write(true).open(&zip).unwrap();
        file.seek(SeekFrom::Start(2048)).unwrap();
        file.write_all(&[0u8]).unwrap();
        drop(file);

        assert!(unpack(&zip, &scratch.0, "Restored", "", None).is_err());
        assert!(!scratch.path("Restored").exists());
    }

    /// Slow and needs about 9 GB free: `cargo test -- --ignored`. The reason
    /// this is in Rust at all, so worth running when the zip crate changes.
    #[test]
    #[ignore]
    fn handles_a_plan_over_four_gigabytes() {
        let scratch = Scratch::new();
        let plan = scratch.path("plan");
        scratch.write("plan/groundwork.json", b"{}");
        let big = scratch.path("plan/big.jpg");
        let size = LARGE_FILE + 1_000_000;
        File::create(&big).unwrap().set_len(size).unwrap();
        let backup = scratch.path("b.zip");

        assert_eq!(zip_dir(&plan, &backup).unwrap(), 2);
        assert!(fs::metadata(&backup).unwrap().len() > size);

        let (folder, files) = unpack(&backup, &scratch.0, "Restored", "b", None).unwrap();
        assert_eq!(files, 2);
        assert_eq!(fs::metadata(folder.join("big.jpg")).unwrap().len(), size);
    }
}
