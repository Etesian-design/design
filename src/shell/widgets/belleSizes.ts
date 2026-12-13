/**
 * Belle widget sizes, copied from the ROM launcher's appwidget-provider xml (bc_*_info.xml / belle_*_info.xml).
 * The launcher turns dp into cells as ceil(dp / 90) (WidgetsPage.kt cellsFor), on a 4-column grid up to 8 rows,
 * and uses minResizeWidth / minResizeHeight before minWidth / minHeight as the smallest a drag may make a widget.
 */
export type BelleKind = 'switch' | 'wifi' | 'fm' | 'toggles' | 'data' | 'notes' | 'today' | 'agenda' | 'bigclock' | 'gearclock' | 'analog'
  | 'flipclock' | 'lcdclock' | 'wordclock' | 'web' | 'contact' | 'weather' | 'rss' | 'mail' | 'stackmail' | 'music' | 'music-large' | 'm-clock' | 'm-analog' | 'm-calendar'
  | 'm-feeds' | 'm-music' | 'm-weather' | 'm-shortcuts';
/** resizeMode: none, horizontal, vertical or both */
export type BelleResize = 'none' | 'h' | 'v' | 'hv';
export const BELLE_COLUMNS = 4;
export const BELLE_MAX_ROWS = 8;

/** default size (targetCellWidth / Height) */
export const SIZE: Record<BelleKind, [number, number]> = {
  switch: [1, 1], wifi: [2, 1], fm: [2, 1], toggles: [4, 1], data: [1, 1], notes: [4, 2], today: [4, 1], agenda: [4, 3], bigclock: [4, 3],
  gearclock: [4, 3], analog: [2, 2], flipclock: [4, 2], lcdclock: [4, 2], wordclock: [4, 2], web: [2, 2], contact: [2, 2], weather: [4, 2],
  rss: [4, 3], mail: [4, 2], stackmail: [4, 2], music: [4, 2], 'music-large': [4, 3], 'm-clock': [4, 2], 'm-analog': [2, 2], 'm-calendar': [4, 2],
  'm-feeds': [4, 2], 'm-music': [4, 2], 'm-weather': [4, 1], 'm-shortcuts': [4, 1],
};
/** smallest size: ceil(minResize ?? min dp / 90) */
export const MIN: Record<BelleKind, [number, number]> = {
  switch: [1, 1], wifi: [1, 1], fm: [2, 1], toggles: [3, 1], data: [1, 1], notes: [3, 2], today: [3, 1], agenda: [3, 3], bigclock: [3, 3],
  gearclock: [3, 3], analog: [2, 2], flipclock: [3, 2], lcdclock: [3, 2], wordclock: [3, 2], web: [2, 2], contact: [2, 2], weather: [3, 2],
  rss: [3, 3], mail: [3, 2], stackmail: [3, 2], music: [3, 2], 'music-large': [3, 3], 'm-clock': [2, 2], 'm-analog': [2, 2], 'm-calendar': [2, 2],
  'm-feeds': [2, 2], 'm-music': [2, 2], 'm-weather': [2, 1], 'm-shortcuts': [2, 1],
};
/** resizeMode (music-large has no provider yet: it follows bc_music) */
export const RESIZE: Record<BelleKind, BelleResize> = {
  switch: 'none', wifi: 'h', fm: 'h', toggles: 'h', data: 'none', notes: 'hv', today: 'hv', agenda: 'hv', bigclock: 'none', gearclock: 'none',
  analog: 'none', flipclock: 'hv', lcdclock: 'h', wordclock: 'hv', web: 'hv', contact: 'hv', weather: 'h', rss: 'hv', mail: 'hv', stackmail: 'hv',
  music: 'h', 'music-large': 'h', 'm-clock': 'hv', 'm-analog': 'hv', 'm-calendar': 'hv', 'm-feeds': 'hv', 'm-music': 'hv', 'm-weather': 'hv', 'm-shortcuts': 'hv',
};
export const BELLE_KINDS = Object.keys(SIZE) as BelleKind[];

/** a size clamped to what the widget allows: a fixed axis keeps its default, a resizable one stays within min .. grid */
export function clampSize(kind: BelleKind, cols: number, rows: number): [number, number] {
  const [dc, dr] = SIZE[kind], [mc, mr] = MIN[kind], mode = RESIZE[kind];
  const c = mode.includes('h') ? Math.min(BELLE_COLUMNS, Math.max(mc, Math.round(cols))) : dc;
  const r = mode.includes('v') ? Math.min(BELLE_MAX_ROWS, Math.max(mr, Math.round(rows))) : dr;
  return [c, r];
}
/** every size the widget allows, smallest first */
export function allowedSizes(kind: BelleKind, maxRows = BELLE_MAX_ROWS): [number, number][] {
  const [dc, dr] = SIZE[kind], [mc, mr] = MIN[kind], mode = RESIZE[kind];
  const cs = mode.includes('h') ? Array.from({ length: BELLE_COLUMNS - mc + 1 }, (_, i) => mc + i) : [dc];
  const rs = mode.includes('v') ? Array.from({ length: maxRows - mr + 1 }, (_, i) => mr + i) : [dr];
  return rs.flatMap((r) => cs.map((c) => [c, r] as [number, number]));
}
