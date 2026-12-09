use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};

use serde::Serialize;
#[cfg(target_os = "macos")]
use tauri::Emitter;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct MarkdownDocument {
    content: String,
    base_dir: String,
    name: String,
    path: String,
}

/// Files delivered via macOS Apple Events before the webview is ready.
type PendingFiles = Arc<Mutex<Vec<String>>>;

#[tauri::command]
fn read_markdown(path: String) -> Result<MarkdownDocument, String> {
    let file = PathBuf::from(&path);
    if !file.is_file() {
        return Err(format!("Not a file: {path}"));
    }
    let content = fs::read_to_string(&file).map_err(|e| format!("Failed to read file: {e}"))?;
    Ok(MarkdownDocument {
        content,
        base_dir: file
            .parent()
            .unwrap_or_else(|| Path::new(""))
            .to_string_lossy()
            .into_owned(),
        name: file
            .file_name()
            .unwrap_or_default()
            .to_string_lossy()
            .into_owned(),
        path: file.to_string_lossy().into_owned(),
    })
}

/// Returns a file to open at startup: CLI argument first, then a pending
/// Apple Event delivery (macOS double-click).
#[tauri::command]
fn initial_file(state: tauri::State<'_, PendingFiles>) -> Option<String> {
    let from_args = std::env::args_os().skip(1).find_map(|arg| {
        let path = PathBuf::from(arg);
        let ext = path.extension()?.to_str()?.to_lowercase();
        if matches!(ext.as_str(), "md" | "markdown" | "mdown" | "mkd" | "txt") && path.is_file() {
            Some(path.to_string_lossy().into_owned())
        } else {
            None
        }
    });
    from_args.or_else(|| state.lock().unwrap().drain(..).next())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let pending: PendingFiles = Arc::new(Mutex::new(Vec::new()));
    let pending_for_command = pending.clone();

    tauri::Builder::<tauri::Wry>::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(pending_for_command)
        .invoke_handler(tauri::generate_handler![read_markdown, initial_file])
        .build(tauri::generate_context!())
        .expect("error while building markdown-zen")
        .run(move |app: &tauri::AppHandle<tauri::Wry>, event| {
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Opened { urls } = event {
                for url in urls {
                    if let Ok(path) = url.to_file_path() {
                        let path = path.to_string_lossy().into_owned();
                        pending.lock().unwrap().push(path.clone());
                        let _ = app.emit("open-file", path);
                    }
                }
            }
            #[cfg(not(target_os = "macos"))]
            let _ = (app, event);
        });
}
