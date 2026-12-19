mod commands;
mod discovery;
#[cfg(target_os = "macos")]
mod mac;
#[cfg(target_os = "macos")]
mod popover;
mod roku;

use commands::{
    ping, roku_app_icon, roku_apps, roku_device_info, roku_discover, roku_install, roku_keypress,
    roku_launch, roku_media_player, roku_type, watch_api,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default().plugin(tauri_plugin_haptics::init());

    // Visibility is left out: quitting with the window closed must not relaunch to a hidden window.
    #[cfg(desktop)]
    let builder = {
        use tauri_plugin_window_state::{Builder, StateFlags};
        let flags = StateFlags::SIZE | StateFlags::POSITION | StateFlags::MAXIMIZED | StateFlags::FULLSCREEN;
        builder.plugin(Builder::new().with_state_flags(flags).with_denylist(&["popover"]).build())
    };

    #[cfg(target_os = "macos")]
    let builder = builder
        .menu(mac::menu)
        .on_menu_event(mac::on_menu_event)
        .on_window_event(mac::on_window_event)
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    if event.state() == tauri_plugin_global_shortcut::ShortcutState::Pressed {
                        popover::toggle(app);
                    }
                })
                .build(),
        )
        .setup(|app| Ok(popover::setup(app)?));

    builder
        .invoke_handler(tauri::generate_handler![
            ping,
            roku_launch,
            roku_install,
            roku_keypress,
            roku_type,
            roku_device_info,
            roku_discover,
            roku_apps,
            roku_app_icon,
            roku_media_player,
            watch_api,
            #[cfg(target_os = "macos")]
            popover::popover_resize,
            #[cfg(target_os = "macos")]
            popover::popover_dismiss,
            #[cfg(target_os = "macos")]
            popover::popover_open_main,
            #[cfg(target_os = "macos")]
            popover::set_global_hotkey
        ])
        .build(tauri::generate_context!())
        .expect("error while running tauri application")
        .run(|_app, _event| {
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { .. } = _event {
                mac::show_main(_app);
            }
        });
}
