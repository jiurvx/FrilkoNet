// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
use tauri::{LogicalPosition, LogicalSize, Manager, WebviewUrl, WindowBuilder};
use tauri::webview::WebviewBuilder;

#[tauri::command]
fn navigate(app: tauri::AppHandle, url: String) -> Result<(), String> {
    if let Some(webview) = app.get_webview("content") {
        let parsed_url = url.parse().map_err(|e| format!("Неверный URL: {}", e))?;
        webview.navigate(parsed_url).map_err(|e| e.to_string())?;
    }
    Ok(())
}
#[tauri::command]
fn home(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(webview) = app.get_webview("content") {
        webview.navigate("https://google.com".parse().unwrap()).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn reload(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(webview) = app.get_webview("content") {
        webview.reload().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let window = WindowBuilder::new(app, "main").title("FrilkoNet").inner_size(1366.0, 786.0).build()?;
            let _toolbar = window.add_child(
                WebviewBuilder::new("toolbar", WebviewUrl::App("index.html".into())).auto_resize(),
                LogicalPosition::new(0.0, 0.0),
                LogicalSize::new(1366.0, 80.0),
            )?;
            let _content = window.add_child(
                WebviewBuilder::new("content", WebviewUrl::External("https://google.com".parse().unwrap())).auto_resize(),
                LogicalPosition::new(0.0,80.0),
                LogicalSize::new(1366.0, 706.0),
            )?;

            Ok(())
        })
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![navigate, reload, home])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}