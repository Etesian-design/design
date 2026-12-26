/**
 * Dragging to a workspace in the desktop's Overview (XShell with `spaces`): windows, apps, and what the host's own panes show.
 * A thing is dragged with the mouse or a pen at once, with a finger after holding it (so that a list still scrolls). Ctrl + click
 * picks several, and dragging one of them takes all. What each workspace does with them is XShell's.
 */
import { onBeforeUnmount, ref, shallowRef } from 'vue';
import type { IconTone } from '../../lighting';

/** something that can be dragged to a workspace. `data` is the host's, given back with the drop */
export interface ShellThing { key: string; kind: 'window' | 'app' | 'thing'; id: string; title: string; icon: string; color: string; tone?: IconTone; data?: unknown }
/** what the thing under the pointer needs: put it on its element with v-bind */
export type ShellSource = Record<string, unknown>;
export interface ShellDragOptions { over(space: string | null, things: ShellThing[]): string | null; drop(space: string, things: ShellThing[], e: PointerEvent): void }

const START = 5, HOLD = 380, HOLD_SLOP = 10;

export function useShellDrag(opts: ShellDragOptions) {
  const picked = shallowRef<ShellThing[]>([]);
  const drag = ref<{ things: ShellThing[]; x: number; y: number; over: string | null } | null>(null);
  const known = new Map<string, ShellThing>();
  let press: { thing: ShellThing; id: number; x: number; y: number; hold: number } | null = null, swallow = false;

  function begin(e: { clientX: number; clientY: number }) {
    const t = press!.thing;
    if (!picked.value.some((p) => p.key === t.key)) picked.value = [];
    drag.value = { things: picked.value.length ? [t, ...picked.value.filter((p) => p.key !== t.key)] : [t], x: e.clientX, y: e.clientY, over: null };
    document.documentElement.classList.add('x-shell-grab'); window.getSelection()?.removeAllRanges();
  }
  function move(e: PointerEvent) {
    if (!press || e.pointerId !== press.id) return;
    const far = Math.hypot(e.clientX - press.x, e.clientY - press.y);
    if (!drag.value) {
      if (press.hold) { if (far > HOLD_SLOP) end(); return; } // a finger that moves before the time scrolls
      if (far < START) return;
      begin(e);
    }
    const d = drag.value!, at = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-space]')?.dataset.space ?? null;
    d.x = e.clientX; d.y = e.clientY; d.over = opts.over(at, d.things);
  }
  function up(e: PointerEvent) {
    if (!press || e.pointerId !== press.id) return;
    const d = drag.value; end();
    if (!d) return;
    swallow = true; window.setTimeout(() => (swallow = false)); // the click that follows is the drop's
    if (d.over !== null) { picked.value = []; opts.drop(d.over, d.things, e); }
  }
  const still = (e: Event) => { if (drag.value) e.preventDefault(); };
  /** ends the drag; nothing is dropped. True when there was one */
  function end(): boolean {
    const was = !!drag.value;
    if (press?.hold) window.clearTimeout(press.hold);
    press = null; drag.value = null;
    document.documentElement.classList.remove('x-shell-grab');
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel);
    document.removeEventListener('touchmove', still);
    return was;
  }
  function cancel(e: PointerEvent) { if (press && e.pointerId === press.id) end(); }

  function source(thing: ShellThing): ShellSource {
    known.set(thing.key, thing);
    return {
      'data-thing': thing.key,
      class: { 'is-picked': picked.value.some((p) => p.key === thing.key), 'is-dragged': !!drag.value?.things.some((p) => p.key === thing.key) },
      onPointerdown(e: PointerEvent) {
        if (e.button || e.ctrlKey || e.metaKey || press) return;
        const { clientX, clientY } = e;
        press = { thing, id: e.pointerId, x: clientX, y: clientY, hold: 0 };
        if (e.pointerType === 'touch') press.hold = window.setTimeout(() => { if (press) { press.hold = 0; begin({ clientX, clientY }); } }, HOLD);
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', cancel);
        document.addEventListener('touchmove', still, { passive: false });
      },
      onClickCapture(e: MouseEvent) {
        const pick = e.ctrlKey || e.metaKey;
        if (!pick && !swallow) return;
        e.preventDefault(); e.stopImmediatePropagation();
        if (swallow) { swallow = false; return; }
        picked.value = picked.value.some((p) => p.key === thing.key) ? picked.value.filter((p) => p.key !== thing.key) : [...picked.value, thing];
      },
      onDragstart(e: DragEvent) { e.preventDefault(); }, // a picture or link in it would start the browser's own
    };
  }
  onBeforeUnmount(end);
  return { picked, drag, source, end, thing: (key?: string) => (key ? known.get(key) : undefined), clear: () => { picked.value = []; } };
}
export type ShellDrag = ReturnType<typeof useShellDrag>;
