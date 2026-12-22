//! O que é do Windows e não da tela: bandeja, atalhos globais, janelinha flutuante e início automático.
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;

use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, State, Theme, WebviewUrl, WebviewWindowBuilder, Window, WindowEvent};
use tauri_plugin_autostart::ManagerExt as _;
use tauri_plugin_clipboard_manager::ClipboardExt as _;
use tauri_plugin_global_shortcut::{GlobalShortcutExt as _, Shortcut, ShortcutState};
use windows::Win32::Foundation::HWND;
use windows::Win32::UI::WindowsAndMessaging::{GetForegroundWindow, SetForegroundWindow};

/// Argumento gravado no início automático: o app sobe direto na bandeja.
pub const MINIMIZED: &str = "--minimized";
const TRAY: &str = "tray";
const QUICK: &str = "quick";
/// Sem placa de vídeo na tela: ela fica livre para o jogo e para o modelo. Tem de ser igual ao
/// `additionalBrowserArgs` do tauri.conf.json, senão o WebView2 recusa a segunda janela.
const BROWSER_ARGS: &str = "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --disable-gpu";
const QUICK_SIZE: (f64, f64) = (460.0, 330.0);

#[derive(Default)]
pub struct Desktop {
    /// Fechar a janela principal só a esconde.
    tray: AtomicBool,
    /// Modo pedido pelo último atalho: "received" ou "send".
    mode: Mutex<String>,
    /// Janela que estava na frente (o jogo), para devolver o foco a ela.
    previous: Mutex<isize>,
}

fn started_by_windows() -> bool {
    std::env::args().any(|arg| arg == MINIMIZED)
}

pub fn show_main(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

pub fn setup(app: &AppHandle) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, "open", "Abrir o Tradugamer", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Sair", true, None::<&str>)?;
    let mut tray = TrayIconBuilder::with_id(TRAY)
        .tooltip("Tradugamer")
        .menu(&Menu::with_items(app, &[&open, &quit])?)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "open" => show_main(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                show_main(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?.set_visible(false)?;
    if !started_by_windows() {
        show_main(app);
    }
    Ok(())
}

pub fn on_window_event(window: &Window, event: &WindowEvent) {
    let WindowEvent::CloseRequested { api, .. } = event else { return };
    match window.label() {
        "main" if window.state::<Desktop>().tray.load(Ordering::Relaxed) => {
            api.prevent_close();
            let _ = window.hide();
        }
        // A janelinha escondida manteria o app vivo sem ninguém ver.
        "main" => window.app_handle().exit(0),
        _ => {
            api.prevent_close();
            close_quick(window.app_handle().clone());
        }
    }
}

#[tauri::command]
pub fn started_minimized() -> bool {
    started_by_windows()
}

#[tauri::command(async)]
pub fn apply_settings(app: AppHandle, state: State<Desktop>, tray: bool, light: bool) {
    state.tray.store(tray, Ordering::Relaxed);
    if let Some(icon) = app.tray_by_id(TRAY) {
        let _ = icon.set_visible(tray);
    }
    let theme = if light { Theme::Light } else { Theme::Dark };
    for window in app.webview_windows().values() {
        let _ = window.set_theme(Some(theme));
    }
    // Sem bandeja, uma janela escondida não teria por onde voltar.
    if !tray {
        if let Some(window) = app.get_webview_window("main") {
            if !window.is_visible().unwrap_or(true) {
                show_main(&app);
            }
        }
    }
}

/// Troca os dois atalhos. Texto vazio deixa sem atalho. Devolve os que o Windows recusou.
#[tauri::command(async)]
pub fn set_shortcuts(app: AppHandle, received: String, send: String) -> Vec<String> {
    let manager = app.global_shortcut();
    let _ = manager.unregister_all();
    let mut refused = Vec::new();
    for (keys, mode) in [(received, "received"), (send, "send")] {
        if keys.is_empty() {
            continue;
        }
        let ok = keys.parse::<Shortcut>().is_ok_and(|shortcut| {
            manager
                .on_shortcut(shortcut, move |app, _, event| {
                    if event.state == ShortcutState::Pressed {
                        // Criar janela dentro do tratador de eventos trava no Windows.
                        let app = app.clone();
                        std::thread::spawn(move || open_quick(&app, mode));
                    }
                })
                .is_ok()
        });
        if !ok {
            refused.push(keys);
        }
    }
    refused
}

fn open_quick(app: &AppHandle, mode: &str) {
    let state = app.state::<Desktop>();
    *state.mode.lock().unwrap() = mode.into();
    let front = unsafe { GetForegroundWindow() };
    let window = match app.get_webview_window(QUICK) {
        Some(window) => window,
        None => {
            let built = WebviewWindowBuilder::new(app, QUICK, WebviewUrl::App("quick.html".into()))
                .title("Tradugamer")
                .additional_browser_args(BROWSER_ARGS)
                .inner_size(QUICK_SIZE.0, QUICK_SIZE.1)
                .min_inner_size(340.0, 220.0)
                .decorations(false)
                .always_on_top(true)
                .skip_taskbar(true)
                .visible(false)
                .build();
            let Ok(window) = built else { return };
            window
        }
    };
    if !window.hwnd().is_ok_and(|own| own.0 == front.0) {
        *state.previous.lock().unwrap() = front.0 as isize;
    }
    if !window.is_visible().unwrap_or(false) {
        place(app, &window);
    }
    let _ = window.show();
    let _ = window.set_focus();
    // Na primeira vez a página ainda não escuta; ela pergunta o modo ao carregar.
    let _ = window.emit_to(QUICK, "quick-open", mode);
}

/// Centro do terço de cima do monitor onde está o mouse.
fn place(app: &AppHandle, window: &tauri::WebviewWindow) {
    let Ok(cursor) = app.cursor_position() else { return };
    let Ok(Some(monitor)) = app.monitor_from_point(cursor.x, cursor.y) else { return };
    let scale = monitor.scale_factor();
    let (origin, area) = (monitor.position(), monitor.size());
    let _ = window.set_position(PhysicalPosition::new(
        origin.x + (area.width as f64 - QUICK_SIZE.0 * scale) as i32 / 2,
        origin.y + (area.height as f64 * 0.18) as i32,
    ));
}

#[tauri::command]
pub fn quick_mode(state: State<Desktop>) -> String {
    state.mode.lock().unwrap().clone()
}

#[tauri::command(async)]
pub fn close_quick(app: AppHandle) {
    if let Some(window) = app.get_webview_window(QUICK) {
        let _ = window.hide();
    }
    let previous = std::mem::take(&mut *app.state::<Desktop>().previous.lock().unwrap());
    if previous != 0 {
        unsafe {
            let _ = SetForegroundWindow(HWND(previous as _));
        }
    }
}

#[tauri::command(async)]
pub fn clipboard_text(app: AppHandle) -> String {
    app.clipboard().read_text().unwrap_or_default()
}

#[tauri::command(async)]
pub fn copy_text(app: AppHandle, text: String) -> Result<(), String> {
    app.clipboard().write_text(text).map_err(|e| e.to_string())
}

#[tauri::command(async)]
pub fn autostart_enabled(app: AppHandle) -> bool {
    app.autolaunch().is_enabled().unwrap_or(false)
}

#[tauri::command(async)]
pub fn set_autostart(app: AppHandle, on: bool) -> Result<(), String> {
    let auto = app.autolaunch();
    if on { auto.enable() } else { auto.disable() }.map_err(|e| e.to_string())
}
