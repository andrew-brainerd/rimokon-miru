// The menu bar remote: a small window that drops down from the tray icon.
use std::{
    sync::Mutex,
    time::{Duration, Instant},
};

use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    App, AppHandle, Emitter, LogicalPosition, LogicalSize, Manager, PhysicalPosition, TitleBarStyle,
    WebviewUrl, WebviewWindowBuilder,
};
use tauri_plugin_global_shortcut::GlobalShortcutExt;

use crate::mac;

pub const LABEL: &str = "popover";
const TRAY_ID: &str = "remote";
const WIDTH: f64 = 300.0;
const MAX_HEIGHT: f64 = 760.0;
const GAP: f64 = 6.0;
const HOTKEY: &str = "Ctrl+Alt+R";
// Clicking the icon of an open popover blurs it shut first; that same click must not reopen it
const REOPEN_GUARD: Duration = Duration::from_millis(250);

#[derive(Default)]
struct HiddenAt(Mutex<Option<Instant>>);

pub fn setup(app: &App) -> tauri::Result<()> {
    app.manage(HiddenAt::default());

    // A titled window gets macOS's rounded corners; its window buttons are moved out of view.
    WebviewWindowBuilder::new(app, LABEL, WebviewUrl::default())
        .title("Rimokon Miru Remote")
        .inner_size(WIDTH, 560.0)
        .title_bar_style(TitleBarStyle::Overlay)
        .hidden_title(true)
        .traffic_light_position(LogicalPosition::new(-100.0, -100.0))
        .resizable(false)
        .minimizable(false)
        .maximizable(false)
        .always_on_top(true)
        .visible_on_all_workspaces(true)
        .accept_first_mouse(true)
        .focused(false)
        .visible(false)
        .build()?;

    let menu = Menu::with_items(
        app,
        &[
            &MenuItem::with_id(app, mac::OPEN_ID, "Open Rimokon Miru", true, None::<&str>)?,
            &MenuItem::with_id(app, mac::SETTINGS_ID, "Settings…", true, None::<&str>)?,
            &PredefinedMenuItem::separator(app)?,
            &PredefinedMenuItem::quit(app, None)?,
        ],
    )?;

    TrayIconBuilder::with_id(TRAY_ID)
        .icon(tauri::include_image!("icons/tray.png"))
        .icon_as_template(true)
        .tooltip("Rimokon Miru")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Down,
                ..
            } = event
            {
                toggle(tray.app_handle());
            }
        })
        .build(app)?;
    Ok(())
}

pub fn toggle(app: &AppHandle) {
    let Some(window) = app.get_webview_window(LABEL) else { return };
    if window.is_visible().unwrap_or(false) {
        dismiss(app);
        return;
    }
    let hidden_at = *app.state::<HiddenAt>().0.lock().unwrap();
    if hidden_at.is_some_and(|at| at.elapsed() < REOPEN_GUARD) {
        return;
    }
    let _ = app.show();
    place(app);
    let _ = window.show();
    let _ = window.set_focus();
    // The window alone taking focus leaves the page without the keyboard
    let webview: &tauri::Webview = window.as_ref();
    let _ = webview.set_focus();
}

pub fn hide(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(LABEL) {
        if window.is_visible().unwrap_or(false) {
            *app.state::<HiddenAt>().0.lock().unwrap() = Some(Instant::now());
            let _ = window.hide();
        }
    }
}

// Closed from the keyboard: hand focus back to the app the user came from, unless our main window is open
fn dismiss(app: &AppHandle) {
    hide(app);
    let main_visible = app
        .get_webview_window("main")
        .is_some_and(|main| main.is_visible().unwrap_or(false));
    if !main_visible {
        let _ = app.hide();
    }
}

// Centered under the tray icon, kept inside that screen
fn place(app: &AppHandle) {
    let Some(window) = app.get_webview_window(LABEL) else { return };
    let Some(rect) = app.tray_by_id(TRAY_ID).and_then(|tray| tray.rect().ok().flatten()) else { return };
    let scale = window.scale_factor().unwrap_or(1.0);
    let icon = rect.position.to_physical::<f64>(scale);
    let icon_size = rect.size.to_physical::<f64>(scale);
    let width = WIDTH * scale;
    let gap = GAP * scale;

    let mut x = icon.x + (icon_size.width - width) / 2.0;
    if let Ok(Some(monitor)) = app.monitor_from_point(icon.x, icon.y) {
        let left = f64::from(monitor.position().x) + gap;
        let right = f64::from(monitor.position().x) + f64::from(monitor.size().width) - width - gap;
        x = x.min(right).max(left);
    }
    let _ = window.set_position(PhysicalPosition::new(x, icon.y + icon_size.height + gap));
}

#[tauri::command]
pub fn popover_resize(app: AppHandle, height: f64) {
    if let Some(window) = app.get_webview_window(LABEL) {
        let _ = window.set_size(LogicalSize::new(WIDTH, height.clamp(120.0, MAX_HEIGHT)));
        place(&app);
    }
}

#[tauri::command]
pub fn popover_dismiss(app: AppHandle) {
    dismiss(&app);
}

#[tauri::command]
pub fn popover_open_main(app: AppHandle, settings: bool) {
    hide(&app);
    mac::show_main(&app);
    if settings {
        let _ = app.emit("menu-action", mac::SETTINGS_ID);
    }
}

#[tauri::command]
pub fn set_global_hotkey(app: AppHandle, enabled: bool) -> Result<(), String> {
    let shortcuts = app.global_shortcut();
    if enabled == shortcuts.is_registered(HOTKEY) {
        return Ok(());
    }
    if enabled {
        shortcuts.register(HOTKEY)
    } else {
        shortcuts.unregister(HOTKEY)
    }
    .map_err(|e| e.to_string())
}
