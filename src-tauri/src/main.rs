// Evita abrir um console junto com o app no Windows em release.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod desktop;
mod spell;

use windows::core::{w, HSTRING};
use windows::Win32::UI::WindowsAndMessaging::{MessageBoxW, MB_ICONERROR, MB_OK};

/// Sem console, uma falha na abertura fecharia o app sem dizer nada.
fn show_failures() {
    let default = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        default(info);
        if std::thread::current().name() == Some("main") {
            let text = HSTRING::from(format!(
                "O Tradugamer não conseguiu abrir ou parou de funcionar.\n\nEspere alguns segundos e abra de novo. Se continuar, reinicie o PC.\n\nDetalhe: {info}"
            ));
            unsafe { MessageBoxW(None, &text, w!("Tradugamer"), MB_OK | MB_ICONERROR) };
        }
    }));
}

fn main() {
    show_failures();
    tauri::Builder::default()
        // Primeiro da lista: abrir de novo só traz a janela que já existe. Duas abertas
        // gravariam o mesmo arquivo, e uma apagaria o glossário da outra.
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            desktop::show_main(app);
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_autostart::Builder::new().args([desktop::MINIMIZED]).build())
        .manage(desktop::Desktop::default())
        .setup(|app| Ok(desktop::setup(app.handle())?))
        .on_window_event(desktop::on_window_event)
        .invoke_handler(tauri::generate_handler![
            spell::misspellings,
            desktop::started_minimized,
            desktop::apply_settings,
            desktop::set_shortcuts,
            desktop::quick_mode,
            desktop::close_quick,
            desktop::clipboard_text,
            desktop::copy_text,
            desktop::autostart_enabled,
            desktop::set_autostart,
        ])
        .run(tauri::generate_context!())
        .expect("erro ao abrir o Tradugamer");
}
