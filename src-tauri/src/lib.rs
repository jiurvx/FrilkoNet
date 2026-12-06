// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
use tauri::{LogicalPosition, LogicalSize, Manager, WebviewUrl, WindowBuilder};
use tauri::webview::WebviewBuilder;

fn auto_size(window: &tauri::Window) {
    if let (Ok(ph_size), Ok(scale)) = (window.inner_size(), window.scale_factor()) {
        let size = ph_size.to_logical::<f64>(scale);
        let toolbar_height = 80.0;

        for webview in window.webviews() {
            if webview.label() == "toolbar" {
                let _ = webview.set_position(LogicalPosition::new(0.0, 0.0));
                let _ = webview.set_size(LogicalSize::new(size.width, toolbar_height));
            } else {
                let _ = webview.set_position(LogicalPosition::new(0.0, toolbar_height));
                let _ = webview.set_size(LogicalSize::new(
                    size.width,
                    (size.height - toolbar_height).max(0.0),
                ));
            }
        }
    }
}

#[tauri::command]
fn navigate(app: tauri::AppHandle, url: String, tab_id: String) -> Result<(), String> {
    if let Some(webview) = app.get_webview(&tab_id) {
        let parsed_url = url.parse().map_err(|e| format!("Неверный URL: {}", e))?;
        webview.navigate(parsed_url).map_err(|e| e.to_string())?;
    }
    Ok(())
}
#[tauri::command]
fn home(app: tauri::AppHandle, tab_id: String) -> Result<(), String> {
    if let Some(webview) = app.get_webview(&tab_id) {
        webview.navigate("https://google.com".parse().unwrap()).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn reload(app: tauri::AppHandle, tab_id: String) -> Result<(), String> {
    if let Some(webview) = app.get_webview(&tab_id) {
        webview.reload().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn close(app: tauri::AppHandle, tab_id: String) -> Result<(), String> {
    if let Some(webview) = app.get_webview(&tab_id) {
        webview.close().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn vkladish(app: tauri::AppHandle, tab_id: String) -> Result<(), String> {
    if let Some(window) = app.get_window("main") {
        let _tab = window.add_child (
        WebviewBuilder::new(&tab_id ,WebviewUrl::External("https://google.com".parse().unwrap())).auto_resize(),
        LogicalPosition::new(0.0, 80.0),
        LogicalSize::new(1366.0, 706.0),

        ).map_err(|e| e.to_string())?;
        auto_size(&window);
    }
    Ok(())
}

#[tauri::command]
fn switch_tab(app: tauri::AppHandle, tab_id: String) -> Result<(), String> {
    if let Some(window) = app.get_window("main") {
        for webview in window.webviews() {
            match webview.label() {
                "toolbar" => continue,
                id if id == tab_id =>{ let _ = webview.show();},
                _ => {let _ = webview.hide();}
            }
        }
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
                WebviewBuilder::new("tab-1", WebviewUrl::External("https://google.com".parse().unwrap())).auto_resize(),
                LogicalPosition::new(0.0,80.0),
                LogicalSize::new(1366.0, 706.0),
            )?;
            let window_clone = window.clone();
            window.on_window_event(move |event| {
                    if let tauri::WindowEvent::Resized(_) = event {
                                auto_size(&window_clone);
                    }
            });

            Ok(())
        })
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![navigate, reload, home, vkladish, switch_tab, close])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}