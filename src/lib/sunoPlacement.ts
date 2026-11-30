import type { SunoBounds } from "./api";

/** What a layout report does with the native Suno page. */
export type SunoPlacement = {
  /** Identifies the rectangle, so an unchanged report can be skipped. */
  key: string;
  bounds: SunoBounds;
  /** False while an overlay covers the page: remember the rectangle, leave it hidden. */
  show: boolean;
};

/**
 * Decides how the page follows a layout report. Suno is a native surface painted above
 * the app window, so while Verse draws over it — the command palette, an overlay — a
 * resize must only record the new rectangle. Showing it there paints Suno back on top
 * of the overlay. `force` re-shows an unchanged rectangle, which is how closing the
 * overlay brings the page back; the page also comes back at a new rectangle, so it can
 * never be left hidden once nothing covers it.
 */
export function planSunoPlacement(
  rect: { left: number; top: number; width: number; height: number },
  lastKey: string,
  state: { covered: boolean; force: boolean },
): SunoPlacement | null {
  // A collapsed rectangle would leave a 0px surface; there is nothing to place.
  if (rect.width < 2 || rect.height < 2) return null;
  const bounds = { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
  const key = `${bounds.x}:${bounds.y}:${bounds.width}:${bounds.height}`;
  if (!state.force && key === lastKey) return null;
  return { key, bounds, show: !state.covered };
}
