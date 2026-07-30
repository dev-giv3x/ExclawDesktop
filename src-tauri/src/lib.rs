use tauri::{Emitter, Manager, WindowEvent};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use std::fs;

#[tauri::command]
fn get_app_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[tauri::command]
async fn show_window(window: tauri::Window) {
    let _ = window.show();
    let _ = window.set_focus();
}

#[tauri::command]
fn write_text_file_native(path: String, contents: String) -> Result<(), String> {
    fs::write(path, contents).map_err(|error| error.to_string())
}

#[tauri::command]
fn write_binary_file_native(path: String, contents: Vec<u8>) -> Result<(), String> {
    fs::write(path, contents).map_err(|error| error.to_string())
}

#[tauri::command]
fn read_binary_file_native(path: String) -> Result<Vec<u8>, String> {
    fs::read(path).map_err(|error| error.to_string())
}

#[tauri::command]
fn window_action(window: tauri::WebviewWindow, action: String) -> Result<(), String> {
    match action.as_str() {
        "hide" => window.hide(),
        "maximize" => window.maximize(),
        "unmaximize" => window.unmaximize(),
        "close" => window.close(),
        _ => return Err(format!("unknown window action: {action}")),
    }.map_err(|error| error.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            get_app_version, show_window, write_text_file_native,
            write_binary_file_native, read_binary_file_native, window_action
        ])
        .setup(|app| {
            let show = MenuItem::with_id(app, "show", "Show Excalidraw", true, None::<&str>)?;
            let new_drawing = MenuItem::with_id(app, "new", "New drawing", true, Some("Ctrl+N"))?;
            let language = MenuItem::with_id(app, "language", "Русский / English", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show, &new_drawing, &language, &quit])?;

            let tray = TrayIconBuilder::with_id("main-tray")
                .tooltip("Excalidraw Desktop")
                .icon(app.default_window_icon().cloned().expect("application icon is required"))
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "show" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.unminimize();
                            let _ = window.set_focus();
                        }
                    }
                    "new" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                            let _ = window.emit("tray-new", ());
                        }
                    }
                    "language" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.emit("tray-toggle-locale", ());
                        }
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        let app = tray.app_handle();
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.unminimize();
                            let _ = window.set_focus();
                        }
                    }
                })
                .build(app)?;

            // Keep the tray alive for the lifetime of the application.
            app.manage(tray);
            Ok(())
        })
        .on_window_event(|_window, event| {
            if let WindowEvent::CloseRequested { .. } = event {
                // Normal close exits the app; the tray Quit item is also available.
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
