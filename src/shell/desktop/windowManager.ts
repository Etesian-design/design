/**
 * The desktop's window manager, without any look: the windows (their floating rectangle, snap, stacking order, minimised),
 * focus, snapping to halves, to maximised and to the zones of a snap layout, moving and resizing, Show desktop, the Windows
 * switcher (arrows or Tab, Enter, Escape; Ctrl + wheel zooms), and the keys inside the desktop's overlays (no Super or
 * Ctrl+Alt shortcuts: the operating system takes those). Shared by the website and cloud-companion; the windows'
 * contents are theirs. Optionally kept under `storageKey`, in `storage` (default: this device's localStorage).
 * With `spaces`, the windows are on several workspaces and only those of the current one show; without it nothing changes.
 */
import { computed, reactive, ref, watch, type Ref } from 'vue';
import { GAP, LAYOUTS, zoneRects, type LayoutId, type Rect, type ZoomLevel } from './geometry';

/** where a window is: floating at its own rectangle, maximised, or in a zone of a snap layout (the halves are layout "halves") */
export type Snap = null | 'max' | { layout: LayoutId; zone: number };
export interface WmWin { id: string; x: number; y: number; w: number; h: number; snap: Snap; z: number; min: boolean; /** the workspace it is on; none: the first (only with `spaces`) */ ws?: string }
/** a workspace: the user's own have no name (they are counted: Desktop 1, Desktop 2), the host's have theirs */
export interface WmSpace { id: string; name: string; own: boolean }
export const LAYOUT_IDS = Object.keys(LAYOUTS) as LayoutId[];
export const HALF_LEFT: Snap = { layout: 'halves', zone: 0 };
export const HALF_RIGHT: Snap = { layout: 'halves', zone: 1 };
export const MIN_W = 320, MIN_H = 220;
/** how much of a window stays on the desktop when it is dragged off an edge (its header bar stays reachable) */
const KEEP = 120, BAR = 44;

export interface WmOptions {
  /** the desktop area the windows live in, in its own coordinates (x, y are usually 0) */
  area: Ref<Rect>;
  /** the size and place a newly opened window gets (n: how many windows are showing, for the cascade) */
  place?: (id: string, n: number, area: Rect) => Partial<Rect>;
  /** keep the windows under this key */
  storageKey?: string;
  /** where they are kept (defaults to this device's localStorage); a host can keep them on its server */
  storage?: ShellStorage;
  /** the windows are on several workspaces: the user's, and after them these of the host's, which nobody can remove */
  spaces?: Ref<{ id: string; name: string }[]>;
}

/** a place to keep the desktop's state: read when the desktop starts, written on every change */
export interface ShellStorage { get(key: string): string | null; set(key: string, value: string): void }
export const localShellStorage: ShellStorage = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window: not kept */ } },
};

export function createWindowManager(opts: WmOptions) {
  const store = opts.storage ?? localShellStorage;
  const wins = reactive<WmWin[]>(load());
  const focused = ref<string | null>(null);
  let zTop = Math.max(0, ...wins.map((w) => w.z));
  /** the windows Show desktop minimised, so it brings back the same ones */
  let hidden: string[] = [];

  /* ---------- workspaces ---------- */
  const spacesKey = opts.spaces && opts.storageKey ? `${opts.storageKey}:spaces` : undefined;
  const own = reactive<{ list: string[]; now: string }>({ list: ['1'], now: '1' });
  if (spacesKey) try {
    const s = JSON.parse(store.get(spacesKey) || '{}'), l = Array.isArray(s.list) ? [...new Set(s.list.filter((x: unknown) => typeof x === 'string' && /^\d{1,6}$/.test(x)))] as string[] : [];
    if (l.length) Object.assign(own, { list: l, now: typeof s.now === 'string' ? s.now : l[0] });
  } catch { /* one workspace */ }
  if (spacesKey) watch(own, () => store.set(spacesKey, JSON.stringify(own)), { deep: true });
  const spaces = computed<WmSpace[]>(() => (opts.spaces ? [...own.list.map((id, i) => ({ id, name: `Desktop ${i + 1}`, own: true })), ...opts.spaces.value.map((s) => ({ ...s, own: false }))] : []));
  /** a workspace that is not there (yet: the host's come when it knows of them) counts as the first */
  const real = (id?: string) => (id !== undefined && spaces.value.some((s) => s.id === id) ? id : own.list[0]!);
  const space = computed(() => real(own.now));
  const spaceOf = (w: WmWin) => real(w.ws);
  const here = (w: WmWin) => !opts.spaces || spaceOf(w) === space.value;
  /** when the host takes a workspace of its own away, its windows stay, on the first one, also if it comes back */
  if (opts.spaces) watch(() => opts.spaces!.value.map((s) => s.id), (is, was) => {
    const gone = was.filter((id) => !is.includes(id)); if (!gone.length) return;
    wins.forEach((w) => { if (w.ws && gone.includes(w.ws)) w.ws = own.list[0]!; });
    if (gone.includes(own.now)) goSpace(own.list[0]!); else if (!focusedWin.value) focusTopmost();
  }, { flush: 'sync' });
  function goSpace(id: string) { if (!opts.spaces || (id = real(id)) === own.now) return; own.now = id; hidden = []; focusTopmost(); }
  function addSpace(): string { const id = String(Math.max(...own.list.map(Number)) + 1); own.list.push(id); return id; }
  /** its windows go to the one before it (from the first: to the next); the last of the user's own stays */
  function removeSpace(id: string) {
    const i = own.list.indexOf(id); if (i < 0 || own.list.length < 2) return;
    const to = own.list[i ? i - 1 : 1]!, now = space.value === id;
    wins.forEach((w) => { if (spaceOf(w) === id) w.ws = to; });
    own.list.splice(i, 1);
    if (now) { own.now = to; hidden = []; }
    if (!focusedWin.value) focusTopmost();
  }
  /** puts a window on another workspace; it is brought up there, not here */
  function moveToSpace(id: string, to: string) { const w = get(id); if (!w || !opts.spaces || spaceOf(w) === real(to)) return; w.ws = real(to); w.min = false; w.z = ++zTop; if (focused.value === id && !here(w)) focusTopmost(); else if (here(w)) focus(id); }
  /** the workspace beside the current one; undefined at the ends */
  const spaceBeside = (d: 1 | -1) => spaces.value[spaces.value.findIndex((s) => s.id === space.value) + d]?.id;

  function load(): WmWin[] {
    if (!opts.storageKey) return [];
    try {
      const s = JSON.parse(store.get(opts.storageKey) || '[]');
      return Array.isArray(s) ? s.filter((w: WmWin) => w && typeof w.id === 'string' && Number.isFinite(w.w) && Number.isFinite(w.h)) : [];
    } catch { return []; }
  }
  if (opts.storageKey) watch(wins, () => store.set(opts.storageKey!, JSON.stringify(wins)), { deep: true });

  const get = (id: string) => wins.find((w) => w.id === id);
  const shown = computed(() => wins.filter((w) => !w.min && here(w)));
  const focusedWin = computed(() => { const w = focused.value ? get(focused.value) : undefined; return w && !w.min && here(w) ? w : undefined; });
  /** most recently used first (of the current workspace) */
  const recent = computed(() => wins.filter(here).sort((a, b) => b.z - a.z));

  /** where a window is drawn: its zone, the whole area, or its floating rectangle kept reachable */
  function rectOf(w: WmWin): Rect {
    const a = opts.area.value;
    if (w.snap === 'max') return { x: a.x + GAP, y: a.y + GAP, w: a.w - 2 * GAP, h: a.h - 2 * GAP };
    if (w.snap) { const r = zoneRects(w.snap.layout, a)[w.snap.zone]; if (r) return r; }
    const ww = Math.min(w.w, a.w - 2 * GAP), hh = Math.min(w.h, a.h - 2 * GAP);
    return { x: Math.min(Math.max(w.x, a.x + KEEP - ww), a.x + a.w - KEEP), y: Math.min(Math.max(w.y, a.y), a.y + a.h - BAR), w: ww, h: hh };
  }

  /** keeps the stacking numbers small (under the dock and the overlays) while keeping the order */
  function renumber() { [...wins].sort((a, b) => a.z - b.z).forEach((w, i) => (w.z = i + 1)); zTop = wins.length; }
  function focus(id: string) { const w = get(id); if (!w) return; if (!here(w)) goSpace(spaceOf(w)); w.min = false; if (focused.value !== id || w.z !== zTop) { w.z = ++zTop; if (zTop > 1000) renumber(); } focused.value = id; }
  function focusTopmost() { focused.value = [...shown.value].sort((a, b) => b.z - a.z)[0]?.id ?? null; }
  /** opens a window, or brings an open one forward */
  function open(id: string, rect?: Partial<Rect>) {
    if (!get(id)) {
      const a = opts.area.value, n = shown.value.length;
      const def = { x: a.x + 32 + (n % 6) * 36, y: a.y + 16 + (n % 6) * 32, w: Math.min(1040, a.w - KEEP), h: Math.min(720, a.h - 64) };
      wins.push({ id, ...def, ...opts.place?.(id, n, a), ...rect, snap: null, z: 0, min: false, ...(opts.spaces ? { ws: space.value } : {}) });
    }
    focus(id);
  }
  function close(id: string) { const i = wins.findIndex((w) => w.id === id); if (i < 0) return; wins.splice(i, 1); if (focused.value === id) focusTopmost(); }
  function minimise(id: string) { const w = get(id); if (!w) return; w.min = true; if (focused.value === id) focusTopmost(); }
  function toggleMax(id: string) { const w = get(id); if (!w) return; w.snap = w.snap === 'max' ? null : 'max'; focus(id); }
  function snap(id: string, s: Snap) { const w = get(id); if (!w) return; w.snap = s; focus(id); }
  /** the dock and the Overview: bring a window forward, or minimise it when it is already in front */
  function activate(id: string) { const w = get(id); if (w && !w.min && here(w) && focused.value === id) minimise(id); else open(id); }
  /** Show the desktop: minimise every window; again brings the same ones back */
  function showDesktop() {
    if (shown.value.length) { hidden = shown.value.map((w) => w.id); shown.value.forEach((w) => (w.min = true)); focused.value = null; }
    else { hidden.forEach((id) => { const w = get(id); if (w && here(w)) w.min = false; }); hidden = []; focusTopmost(); }
  }
  /** Left / Right to that half, Up maximises, Down floats a snapped window again or minimises a floating one */
  function arrow(key: 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown') {
    const w = focusedWin.value; if (!w) return;
    if (key === 'ArrowLeft') snap(w.id, HALF_LEFT); else if (key === 'ArrowRight') snap(w.id, HALF_RIGHT);
    else if (key === 'ArrowUp') snap(w.id, 'max'); else if (w.snap) w.snap = null; else minimise(w.id);
  }

  /* ---------- moving: a snapped window comes off at its floating size with the pointer at the same share of the bar ---------- */
  let grab: { id: string; dx: number; dy: number; sx: number; sy: number; moved: boolean; from: { x: number; y: number } | null } | null = null;
  function moveStart(id: string, px: number, py: number) {
    const w = get(id); if (!w) return; focus(id);
    const r = rectOf(w);
    grab = { id, dx: px - r.x, dy: py - r.y, sx: px, sy: py, moved: false, from: w.snap ? null : { x: w.x, y: w.y } };
  }
  /** returns whether the window is moving (a press that has not travelled 4 px is still a click) */
  function moveTo(px: number, py: number): boolean {
    const g = grab; if (!g) return false;
    const w = get(g.id); if (!w) return false;
    if (!g.moved) {
      if (Math.hypot(px - g.sx, py - g.sy) < 4) return false;
      g.moved = true;
      if (w.snap) { const r = rectOf(w); g.dx = Math.min(w.w - 40, Math.max(40, ((px - r.x) / r.w) * w.w)); g.dy = Math.min(BAR / 2, py - r.y); w.snap = null; }
    }
    w.x = Math.round(px - g.dx); w.y = Math.round(py - g.dy);
    return true;
  }
  /** ends a move; dropped into `to` it snaps there, and later floats back to where it was before the drag */
  function moveEnd(to: Snap = null) {
    const g = grab; grab = null; if (!g?.moved) return;
    const w = get(g.id); if (!w || !to) return;
    if (g.from) { w.x = g.from.x; w.y = g.from.y; }
    w.snap = to;
  }
  const moving = () => (grab?.moved ? grab.id : null);

  /* ---------- resizing from any edge or corner ---------- */
  let rs: { id: string; h: string; px: number; py: number; r: Rect } | null = null;
  function resizeStart(id: string, handle: string, px: number, py: number) {
    const w = get(id); if (!w) return;
    const r0 = rectOf(w); Object.assign(w, r0); w.snap = null; focus(id);
    rs = { id, h: handle, px, py, r: r0 };
  }
  function resizeTo(px: number, py: number) {
    if (!rs) return; const w = get(rs.id); if (!w) return;
    const a = opts.area.value, r0 = rs.r, dx = px - rs.px, dy = py - rs.py;
    let { x, y, w: ww, h: hh } = r0;
    if (rs.h.includes('e')) ww = Math.min(a.x + a.w - x, Math.max(MIN_W, r0.w + dx));
    if (rs.h.includes('s')) hh = Math.min(a.y + a.h - y, Math.max(MIN_H, r0.h + dy));
    if (rs.h.includes('w')) { x = Math.max(a.x, Math.min(r0.x + r0.w - MIN_W, r0.x + dx)); ww = r0.x + r0.w - x; }
    if (rs.h.includes('n')) { y = Math.max(a.y, Math.min(r0.y + r0.h - MIN_H, r0.y + dy)); hh = r0.y + r0.h - y; }
    Object.assign(w, { x: Math.round(x), y: Math.round(y), w: Math.round(ww), h: Math.round(hh) });
  }
  function resizeEnd() { rs = null; }

  /* ---------- the Windows switcher ---------- */
  /** list: most recent first; held: a key is still down, so letting go switches (unused in the browser: always false) */
  const switcher = ref<{ list: string[]; i: number; level: ZoomLevel; held: boolean } | null>(null);
  function switchStep(back: boolean, held = false) {
    const sw = switcher.value;
    if (!sw) { const list = recent.value.map((w) => w.id); if (!list.length) return; switcher.value = { list, i: list.length > 1 ? (back ? list.length - 1 : 1) : 0, level: 1, held }; return; }
    const n = sw.list.length; sw.i = (sw.i + (back ? n - 1 : 1)) % n;
  }
  function switchMove(d: number) { const sw = switcher.value; if (sw) sw.i = Math.min(sw.list.length - 1, Math.max(0, sw.i + d)); }
  function switchLevel(l: ZoomLevel) { const sw = switcher.value; if (!sw) return; sw.level = l; if (l > 1) sw.held = false; }
  function switchEnd(commit: boolean) { const sw = switcher.value; switcher.value = null; if (commit && sw?.list[sw.i]) open(sw.list[sw.i]!); }

  return {
    wins, focused, focusedWin, shown, recent, rectOf, focus, focusTopmost, open, close, minimise, toggleMax, snap, activate, showDesktop, arrow,
    moveStart, moveTo, moveEnd, moving, resizeStart, resizeTo, resizeEnd, switcher, switchStep, switchMove, switchLevel, switchEnd, get,
    spaces, space, spaceOf, goSpace, addSpace, removeSpace, moveToSpace, spaceBeside,
  };
}
export type WindowManager = ReturnType<typeof createWindowManager>;

/** what the keyboard can do inside the desktop's own overlays; the desktop component owns them */
export interface DesktopKeyActions {
  closeAll(): boolean;
  /** the snap layouts are open and waiting for a layout digit, then a zone digit */
  pickerDigit?(n: number): boolean;
}

/**
 * The desktop runs in a browser, so it has no Super or Ctrl+Alt shortcuts: the operating system takes those first and
 * the two would fight. Everything opens from the dock, the menu bar and right-click; once something is open, plain keys
 * work in it: the switcher's arrows, Tab, Enter and Escape, the snap layouts' digits, Escape to close.
 */
export function createDesktopKeys(wm: WindowManager, act: DesktopKeyActions) {
  function down(e: KeyboardEvent): boolean {
    if (e.metaKey || e.ctrlKey || e.altKey) return false;
    const sw = wm.switcher.value;
    if (sw) {
      const step: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: sw.level, ArrowUp: -sw.level };
      if (e.key === 'Escape') { e.preventDefault(); wm.switchEnd(false); return true; }
      if (e.key === 'Enter') { e.preventDefault(); wm.switchEnd(true); return true; }
      if (e.key === 'Tab') { e.preventDefault(); wm.switchStep(e.shiftKey, false); return true; }
      if (step[e.key] !== undefined) { e.preventDefault(); wm.switchMove(step[e.key]!); return true; }
      return false;
    }
    if (/^[1-9]$/.test(e.key) && act.pickerDigit?.(Number(e.key) - 1)) { e.preventDefault(); return true; }
    if (e.key === 'Escape') return act.closeAll();
    return false;
  }
  return { down };
}
