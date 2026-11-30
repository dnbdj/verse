import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { insideTauri } from "../lib/platform";
import { openExternal } from "../lib/services";
import { SunoMark } from "./SunoMark";

/**
 * Suno: suno.com in the app window, with no address bar.
 *
 * The site cannot be framed, so Rust puts a child webview over this element's
 * rectangle — a real page inside Verse rather than an iframe or a second window. It
 * runs on the app's WebView2 profile, so signing in once is kept through restarts and
 * updates.
 */
export function SunoView({ covered }: { covered: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const lastBounds = useRef("");
  const veiled = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  /**
   * Tells Rust where the page belongs; the native surface tracks this element.
   * An unchanged rectangle is skipped unless `force` asks for it again, which is how a
   * page hidden behind an overlay comes back.
   */
  const place = useCallback(async (force = false) => {
    const element = host.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    const bounds = { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
    const key = `${bounds.x}:${bounds.y}:${bounds.width}:${bounds.height}`;
    if (!force && key === lastBounds.current) return;
    lastBounds.current = key;
    // A resize can arrive while an overlay is open; showing the page then would paint
    // it over the overlay. It comes back when the overlay closes.
    if (veiled.current) return;
    try {
      await api.sunoShow(bounds);
      setReady(true);
      setError(null);
    } catch (failure) {
      lastBounds.current = "";
      setError(String(failure));
      setReady(false);
    }
  }, []);

  useEffect(() => {
    if (!insideTauri()) return;
    const element = host.current;
    if (!element) return;

    let frame = 0;
    let disposed = false;
    const schedule = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        if (!disposed) void place();
      });
    };

    schedule();
    // The content area moves when the window resizes, the sidebar collapses or the
    // player bar appears, and the native surface has to move with it.
    const observer = new ResizeObserver(schedule);
    observer.observe(element);
    window.addEventListener("resize", schedule);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      void api.sunoHide();
    };
  }, [place]);

  // The child webview paints above the app, so anything Verse draws over the page —
  // the palette, an overlay, a banner — would sit behind it. Get out of the way.
  useEffect(() => {
    if (!insideTauri()) return;
    veiled.current = covered;
    if (covered) {
      lastBounds.current = "";
      void api.sunoHide();
    } else {
      void place(true);
    }
  }, [covered, place]);

  if (!insideTauri()) {
    return (
      <div className="panel suno-card">
        <span className="suno-mark" aria-hidden>
          <SunoMark size={26} />
        </span>
        <div className="suno-copy">
          <div className="service-label">Suno</div>
          <div className="suno-sub">
            Suno lives inside the Verse desktop app, with no address bar. Sign in once
            there and Verse keeps the session.
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => void openExternal("https://suno.com")}>
          Open suno.com
        </button>
      </div>
    );
  }

  return (
    <div className="suno-host" ref={host}>
      {error ? (
        <div className="suno-loading" data-kind="error">
          <span className="suno-mark" aria-hidden>
            <SunoMark size={26} />
          </span>
          <p>Could not open Suno: {error}</p>
          <button className="btn btn-primary" onClick={() => void place(true)}>
            Try again
          </button>
        </div>
      ) : (
        !ready && (
          <div className="suno-loading" role="status">
            <span className="suno-mark" aria-hidden>
              <SunoMark size={26} />
            </span>
            <p>Opening Suno…</p>
          </div>
        )
      )}
    </div>
  );
}
