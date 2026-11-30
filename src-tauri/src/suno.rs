//! Suno, as a page inside the Verse window.
//!
//! suno.com refuses to be framed — `frame-ancestors 'none'` and `X-Frame-Options:
//! SAMEORIGIN` — so it cannot be an iframe. Instead the app window hosts a child
//! webview: a real WebView2 surface placed exactly over the page's content area and
//! hidden whenever another page is open. No second window, no address bar, and it
//! runs on the app's own WebView2 profile, so signing in once is kept through
//! restarts and updates — Verse never has to store a Suno password.

use std::sync::Mutex;
use tauri::{
    webview::WebviewBuilder, AppHandle, LogicalPosition, LogicalSize, Manager, WebviewUrl,
};

/// Label of the embedded page; unique in the app.
const LABEL: &str = "suno";

/// The page the mini browser shows.
const HOME: &str = "https://suno.com";

/// Several layout reports can arrive before the first webview exists; creating them
/// at once would make every call after the winner fail on a duplicate label.
static CREATION: Mutex<()> = Mutex::new(());

/// Draws no scrollbar while leaving scrolling itself alone: `overflow` and the scroll
/// containers are untouched, so the wheel, trackpad and touch still move the page;
/// only the bars painted over it are gone.
const HIDE_SCROLLBARS: &str = r#"
(() => {
  const CSS =
    "html,body,*{scrollbar-width:none !important;-ms-overflow-style:none !important}" +
    "::-webkit-scrollbar,::-webkit-scrollbar-corner{display:none !important;width:0 !important;height:0 !important}";
  const ID = "verse-hide-scrollbars";
  const paint = () => {
    if (!document.head || document.getElementById(ID)) return;
    const style = document.createElement("style");
    style.id = ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  };
  paint();
  document.addEventListener("DOMContentLoaded", paint);
  // Suno re-renders parts of its own document; put the rule back if it is ever dropped.
  const watch = () => {
    if (!document.head) return;
    new MutationObserver(paint).observe(document.head, { childList: true });
  };
  if (document.head) watch();
  else document.addEventListener("DOMContentLoaded", watch, { once: true });
})();
"#;

/// Shows suno.com inside the app window, sized to the content area the page reports.
///
/// `x` and `y` are logical pixels from the window's client area, which is exactly what
/// `getBoundingClientRect()` returns for the element the page reserves.
#[tauri::command]
pub async fn suno_show(
    app: AppHandle,
    x: f64,
    y: f64,
    width: f64,
    height: f64,
) -> Result<(), String> {
    // This command stays async because creating a webview from a synchronous command
    // deadlocks on Windows, but the work itself must not be interleaved: `place` holds
    // the creation lock from the not-there-yet check to the finished webview.
    place(app, x, y, width, height)
}

fn place(app: AppHandle, x: f64, y: f64, width: f64, height: f64) -> Result<(), String> {
    let _creating = CREATION
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner());

    // A collapsed rectangle would leave a 0px surface: keep it at least one pixel.
    let position = LogicalPosition::new(x, y);
    let size = LogicalSize::new(width.max(1.0), height.max(1.0));

    if let Some(webview) = app.get_webview(LABEL) {
        webview
            .set_position(position)
            .map_err(|error| error.to_string())?;
        webview.set_size(size).map_err(|error| error.to_string())?;
        webview.show().map_err(|error| error.to_string())?;
        return Ok(());
    }

    let window = app
        .get_window("main")
        .ok_or_else(|| "the Verse window is not open".to_string())?;
    let url: tauri::Url = HOME.parse().map_err(|e| format!("bad Suno address: {e}"))?;

    if let Err(error) = window.add_child(
        WebviewBuilder::new(LABEL, WebviewUrl::External(url))
            .initialization_script(HIDE_SCROLLBARS),
        position,
        size,
    ) {
        // Losing a race is not a failure: use the page the other call made.
        if let Some(webview) = app.get_webview(LABEL) {
            let _ = webview.set_position(position);
            let _ = webview.set_size(size);
            let _ = webview.show();
            return Ok(());
        }
        eprintln!("[verse] suno webview failed: {error}");
        return Err(format!("could not open Suno: {error}"));
    }

    eprintln!("[verse] suno webview created");
    Ok(())
}

/// Hides the Suno page without unloading it, so the sign-in, the scroll position and
/// anything playing in the page are still there when it is shown again.
#[tauri::command]
pub async fn suno_hide(app: AppHandle) {
    if let Some(webview) = app.get_webview(LABEL) {
        let _ = webview.hide();
    }
}
