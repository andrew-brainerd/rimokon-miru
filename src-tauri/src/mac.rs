use std::{thread, time::Duration};

use tauri::{
    menu::{Menu, MenuEvent, MenuItem, MenuItemKind, PredefinedMenuItem},
    AppHandle, Emitter, Manager, Window, WindowEvent, Wry,
};

const SETTINGS_ID: &str = "settings";
// Ids match the frontend's TabId
const TABS: [(&str, &str); 5] = [
    ("remote", "Remote"),
    ("watch", "Watch"),
    ("favorites", "Favorites"),
    ("library", "Library"),
    ("shortcuts", "Shortcuts"),
];
// Hiding a window while it's still leaving full screen strands an empty Space
const FULLSCREEN_EXIT: Duration = Duration::from_millis(900);

// Tauri's default menu plus Settings (⌘,) and the tabs (⌘1–5) under View
pub fn menu(app: &AppHandle) -> tauri::Result<Menu<Wry>> {
    let menu = Menu::default(app)?;
    let submenus = menu.items()?;

    if let Some(MenuItemKind::Submenu(app_menu)) = submenus.first() {
        let settings = MenuItem::with_id(app, SETTINGS_ID, "Settings…", true, Some("CmdOrCtrl+,"))?;
        app_menu.insert_items(&[&settings, &PredefinedMenuItem::separator(app)?], 2)?;
    }

    for item in &submenus {
        let MenuItemKind::Submenu(view) = item else { continue };
        if view.text()? != "View" {
            continue;
        }
        view.prepend(&PredefinedMenuItem::separator(app)?)?;
        for (index, (id, label)) in TABS.iter().enumerate() {
            let shortcut = format!("CmdOrCtrl+{}", index + 1);
            view.insert(&MenuItem::with_id(app, *id, *label, true, Some(shortcut))?, index)?;
        }
    }

    Ok(menu)
}

pub fn on_menu_event(app: &AppHandle, event: MenuEvent) {
    let id = event.id().as_ref();
    if id == SETTINGS_ID || TABS.iter().any(|(tab, _)| *tab == id) {
        show_main(app);
        let _ = app.emit("menu-action", id);
    }
}

// Closing hides the window so the app keeps running; ⌘Q quits
pub fn on_window_event(window: &Window, event: &WindowEvent) {
    let WindowEvent::CloseRequested { api, .. } = event else { return };
    api.prevent_close();

    if window.is_fullscreen().unwrap_or(false) {
        let window = window.clone();
        let _ = window.set_fullscreen(false);
        thread::spawn(move || {
            thread::sleep(FULLSCREEN_EXIT);
            let _ = window.hide();
        });
    } else {
        let _ = window.hide();
    }
}

pub fn show_main(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}
