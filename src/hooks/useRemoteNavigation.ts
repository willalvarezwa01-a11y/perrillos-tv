import { useEffect } from 'react';

/**
 * Adds basic TV remote / D-pad (Media Station X) keyboard navigation support.
 * Moves focus geometrically across visible focusable elements on arrow keys
 * whenever focus is not inside a text input/select/range slider.
 */
export function useRemoteNavigation(disabled = false): void {
  useEffect(() => {
    if (disabled) return;

    const onKeyDown = (ev: KeyboardEvent) => {
      const key = ev.key;
      if (
        key !== 'ArrowUp' &&
        key !== 'ArrowDown' &&
        key !== 'ArrowLeft' &&
        key !== 'ArrowRight'
      ) {
        return;
      }

      const active = document.activeElement as HTMLElement | null;
      if (active) {
        const tag = active.tagName.toLowerCase();
        if (tag === 'select' || tag === 'textarea') return;
        if (tag === 'input') {
          const type = (active as HTMLInputElement).type;
          if (type === 'range') return;
          if (
            (type === 'text' || type === 'password' || type === 'url' || type === 'search') &&
            (key === 'ArrowLeft' || key === 'ArrowRight')
          ) {
            return;
          }
        }
      }

      const container =
        (document.querySelector('[data-remote-scope="modal"]') as HTMLElement | null) ||
        document.body;

      const candidates = Array.from(
        container.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => {
        if (el.hidden || el.getAttribute('aria-hidden') === 'true') return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });

      if (!candidates.length) return;

      if (!active || !candidates.includes(active)) {
        ev.preventDefault();
        candidates[0].focus();
        return;
      }

      const cur = active.getBoundingClientRect();
      const cx = cur.left + cur.width / 2;
      const cy = cur.top + cur.height / 2;

      let best: HTMLElement | null = null;
      let bestScore = Infinity;

      for (const el of candidates) {
        if (el === active) continue;
        const r = el.getBoundingClientRect();
        const ex = r.left + r.width / 2;
        const ey = r.top + r.height / 2;
        const dx = ex - cx;
        const dy = ey - cy;

        if (key === 'ArrowRight' && dx <= 4) continue;
        if (key === 'ArrowLeft' && dx >= -4) continue;
        if (key === 'ArrowDown' && dy <= 4) continue;
        if (key === 'ArrowUp' && dy >= -4) continue;

        const primary = key === 'ArrowLeft' || key === 'ArrowRight' ? Math.abs(dx) : Math.abs(dy);
        const secondary = key === 'ArrowLeft' || key === 'ArrowRight' ? Math.abs(dy) : Math.abs(dx);
        const score = primary + secondary * 2.2;

        if (score < bestScore) {
          bestScore = score;
          best = el;
        }
      }

      if (best) {
        ev.preventDefault();
        best.focus();
        try {
          best.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        } catch {
          // Older TV WebViews fallback
          best.scrollIntoView(false);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled]);
}
