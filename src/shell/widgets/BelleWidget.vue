<script setup lang="ts">
/**
 * Belle home-screen widget mocks, matched to the ROM launcher (BelleClassic*.kt, bc_*.xml / belle_*.xml).
 * dp → px 1:1. Grid: 4 columns, cell = width / 4 (90px on a 360px screen), 6px gap round each widget.
 * Sizes, minimums and resize modes come from the launcher's provider xml (belleSizes.ts); props are clamped to them.
 * The widget is a size container: type, dials and art follow its size, and smaller sizes drop secondary lines.
 * Classic (bc_*): lit glass / metal / paper bodies. Modern (belle_*): one translucent black panel, 12px corners.
 * editing: the launcher's edit chrome (WidgetsPage.kt): 2px accent outline, red ✕ squircle (30px drawn, 44px to
 * touch) on the top right corner, and 44px resize handles on the other three corners that snap to whole cells.
 */
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import BelleDial from './BelleDial.vue';
import BelleGearDial from './BelleGearDial.vue';
import BelleCap from './BelleCap.vue';
import BelleOnOff from './BelleOnOff.vue';
import { SIZE, RESIZE, clampSize, type BelleKind } from './belleSizes';
import { squircleRectPath, SQUIRCLE_EXPONENT } from '../../squircle';
import { tokens } from '../../tokens';
import type { FeedPost } from '../apps/feeds';
import HdIcon from '../../components/HdIcon.vue';
import HdSquircle from '../../components/HdSquircle.vue';
export type { BelleKind } from './belleSizes';
/** a mail for the mail widgets: when is shown as given ("10:02", "Yesterday") */
export interface BelleMail { from: string; subject: string; when: string; unread: boolean }
const props = withDefaults(defineProps<{ kind: BelleKind; cols?: number; rows?: number; on?: boolean; glyph?: string; word?: string; editing?: boolean; selected?: boolean; cell?: number; art?: string; title?: string; out?: string; place?: string; at?: string;
  /** not on the home grid (the status menu's music block): any size, no clamping to the widget's minimum */
  free?: boolean;
  /** the mail widgets' mails and account (a host's real ones; sample mail without them) */
  mails?: BelleMail[]; account?: string;
  /** shown when there is no mail (a host's reason: not set up, offline) */
  empty?: string;
  /** the feeds widget's posts (a host's real ones; sample posts without them), and the feed's name when it shows one feed */
  posts?: FeedPost[]; source?: string; updated?: string }>(), { cell: 90, place: 'Tampere', empty: 'No mail.' });
/** place: tapping the place on a weather widget opens the place picker (BellePlacePicker); open: a mail was tapped (its index);
 *  remove / resize: the edit chrome (resize fires for every cell step while dragging, as the launcher re-lays the widget out);
 *  play / pause / prev / next / library: the music transport; note-*: the notes bar */
const emit = defineEmits<{ place: []; open: [index: number]; post: [id: string]; refresh: []; remove: []; resize: [cols: number, rows: number];
  play: []; pause: []; prev: []; next: []; library: []; 'note-up': []; 'note-down': []; 'note-add': []; 'note-delete': []; select: [] }>();
/** sample posts and mails: more than fit, as the Belle list widgets scroll (they hold up to 20) */
const POSTS = ['City opens new tram line to the harbour', 'Northern lights expected again tonight', 'Local team wins the winter cup', 'Library extends its weekend hours',
  'Ferry timetable changes for the winter season', 'New cycle lanes along the lake shore', 'Museum night returns this Saturday', 'Snow expected by the end of the week',
  'Market square gets a skating rink', 'University opens its observatory to visitors', 'Bakery on Hämeenkatu wins best rye bread', 'Concert hall announces the spring programme'];
const MAILS: [string, string, string, boolean][] = [['Mikko Lahti', 'Photos from the weekend', '10:02', true], ['Travel desk', 'Your booking is confirmed', '09:41', true],
  ['Anna Virtanen', 'Re: Lunch on Friday?', '08:15', true], ['Library', 'Your loan is due next week', 'Yesterday', false], ['Sauna club', 'Winter evenings are back', 'Yesterday', false],
  ['Electricity company', 'Your October bill', 'Mon', false], ['Jussi K', 'Slides for Thursday', 'Mon', false], ['Cycling club', 'Last ride of the season', 'Sun', false],
  ['Bookshop', 'New in: winter reading', 'Sat', false], ['Mikko Lahti', 'Re: Cabin dates', 'Fri', false]];
const mails = computed<BelleMail[]>(() => props.mails ?? MAILS.map(([from, subject, when, unread]) => ({ from, subject, when, unread })));
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const EVENTS: [string, string][][] = [[['Team stand-up', '@Anna Virtanen'], ['Lunch with Mikko', '@Mikko Laine'], ['Design review', '14:00'], ['Dentist', '16:30'], ['Sauna evening', '19:00']], [['Gym', '07:30']], []];
const day = ref(0);
const dayEvents = computed(() => EVENTS[((day.value % 3) + 3) % 3]);
const stack = ref(0);
/** while a resize handle is dragged: the size it has snapped to */
const live = ref<[number, number] | null>(null);
const size = computed<[number, number]>(() => {
  if (live.value) return live.value;
  const [dc, dr] = SIZE[props.kind];
  return props.free ? [props.cols ?? dc, props.rows ?? dr] : clampSize(props.kind, props.cols ?? dc, props.rows ?? dr);
});
const c = computed(() => size.value[0]);
const r = computed(() => size.value[1]);
const W = computed(() => c.value * props.cell - 12), H = computed(() => r.value * props.cell - 12);
const box = computed(() => ({ width: `${W.value}px`, height: `${H.value}px` }));
const resizable = computed(() => !props.free && RESIZE[props.kind] !== 'none');
/** the three resize handles (WidgetsPage.kt): bottom right, bottom left, top left; sx / sy: which way a drag grows the widget */
const HANDLES = [['br', 1, 1], ['bl', -1, 1], ['tl', -1, -1]] as const;
let drag: { x: number; y: number; c: number; r: number; sx: number; sy: number } | null = null;
function grab(e: PointerEvent, sx: number, sy: number) {
  (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, c: c.value, r: r.value, sx, sy };
}
function pull(e: PointerEvent) {
  if (!drag) return;
  const mode = RESIZE[props.kind];
  const want = clampSize(props.kind, mode.includes('h') ? drag.c + Math.round((drag.sx * (e.clientX - drag.x)) / props.cell) : c.value,
    mode.includes('v') ? drag.r + Math.round((drag.sy * (e.clientY - drag.y)) / props.cell) : r.value);
  if (want[0] !== c.value || want[1] !== r.value) { live.value = want; emit('resize', want[0], want[1]); }
}
function drop() { drag = null; live.value = null; }
/** the edit outline: straight sides and n = 2.8 squircle corners of radius 14 (docs/05: never a rounded rectangle) */
function cornerRect(w: number, h: number, rad: number, inset: number) {
  const pts: string[] = [], e = 2 / SQUIRCLE_EXPONENT, l = inset + rad, t = inset + rad, rr = w - inset - rad, b = h - inset - rad;
  const corner = (cx: number, cy: number, qx: number, qy: number, down: boolean) => {
    for (let i = 0; i <= 12; i++) {
      const th = ((down ? 12 - i : i) / 12) * (Math.PI / 2);
      pts.push(`${(cx + qx * rad * Math.cos(th) ** e).toFixed(2)} ${(cy + qy * rad * Math.sin(th) ** e).toFixed(2)}`);
    }
  };
  corner(rr, t, 1, -1, true); corner(rr, b, 1, 1, false); corner(l, b, -1, 1, true); corner(l, t, -1, -1, false);
  return `M${pts.join('L')}Z`;
}
const outline = computed(() => cornerRect(W.value, H.value, 14, 1));
/** the music transport keeps its own play state, so a host without a player (Storybook) still toggles */
const playing = ref(!!props.on);
watch(() => props.on, (v) => (playing.value = !!v));
function playPause() {
  if (!props.art) return emit('library');
  playing.value = !playing.value;
  if (playing.value) emit('play'); else emit('pause');
}
/** the transport buttons: 0 previous, 1 play / pause, 2 next */
function transport(i: number) { if (i === 1) playPause(); else if (i) emit('next'); else emit('prev'); }
const NOTES = ['Buy coffee filters, call the garage about the winter tyres, return library books.', 'Ask Anna about the cabin dates in February.', 'Sauna club fee is due on Friday.'];
const note = ref(0);
function stepNote(d: number) { note.value = Math.min(NOTES.length - 1, Math.max(0, note.value + d)); if (d < 0) emit('note-up'); else emit('note-down'); }
/** the shortcut tiles take the N9 app accents (litVars needs the colour itself) */
const ACC = tokens.color.accent as Record<string, string>;
const SHORTCUTS = [['Phone', 'phone', ACC.phone], ['Messages', 'message', ACC.conversations], ['Camera', 'photo', ACC.photos], ['', 'add', '']] as const;
const G: Record<string, string> = {
  power: 'M11 3h2v9h-2zM7.05 5.64l1.41 1.42A6 6 0 1 0 15.54 7l1.41-1.41A8 8 0 1 1 7.05 5.64z',
  flight: 'M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z',
  silent: 'M3.3 2.3 2 3.6 6.4 8H3v8h4l5 5v-7.6l4.2 4.2a7 7 0 0 1-2.2 1.2v2a9 9 0 0 0 3.6-1.8l2 2 1.3-1.3zM12 3 9.9 5.1 12 7.2z',
  data: 'M7 3 3 7h3v7h2V7h3zm10 18 4-4h-3v-7h-2v7h-3z',
  prev: 'M6 6h2v12H6zm3.5 6 8.5 6V6z', next: 'M16 6h2v12h-2zM6 18l8.5-6L6 6z', pause: 'M6 5h4v14H6zm8 0h4v14h-4z', play: 'M8 5v14l11-7z',
  people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm0 2c-3 0-7 1.5-7 4.5V20h14v-2.5C16 14.5 12 13 9 13zm7-2a3 3 0 1 0-1-5.8 5.5 5.5 0 0 1 0 5.6c.3.1.6.2 1 .2zm1.7 2.1c1.4 1 2.3 2.4 2.3 4.4V20h3v-2.5c0-2.4-3-3.9-5.3-4.4z',
  up: 'M7 14l5-5 5 5z', down: 'M7 10l5 5 5-5z', left: 'M14 7l-5 5 5 5z', right: 'M10 7l5 5-5 5z',
};
// The clocks keep time (every second), as on the phone; `at` ("HH:MM[:SS]") pins one for tests and screenshots.
const tick = ref(Date.now());
let timer = 0;
onMounted(() => { if (!props.at) timer = window.setInterval(() => (tick.value = Date.now()), 1000); });
/** A list widget's scrollbar shows while it scrolls (and under the pointer, see .bw-scroll), then hides again. */
const scrollTimers = new WeakMap<Element, number>();
function scrolled(e: Event) {
  const el = e.target as Element;
  if (!el.classList?.contains('bw-scroll')) return;
  el.classList.add('is-scrolling');
  window.clearTimeout(scrollTimers.get(el));
  scrollTimers.set(el, window.setTimeout(() => el.classList.remove('is-scrolling'), 1000));
}
onUnmounted(() => clearInterval(timer));
const now = computed(() => {
  if (!props.at) return new Date(tick.value);
  const [h, m, sec = 0] = props.at.split(':').map(Number);
  return new Date(2026, 9, 25, h, m, sec);
});
const hh = computed(() => now.value.getHours()), mm = computed(() => now.value.getMinutes()), ss = computed(() => now.value.getSeconds());
const pad = (n: number) => String(n).padStart(2, '0');
const DAY3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], DAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dmy = computed(() => `${pad(now.value.getDate())}/${pad(now.value.getMonth() + 1)}/${now.value.getFullYear()}`);
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty'];
/** the word clock's words: "Ten" / "Eight", "O'clock" on the hour */
const words = (n: number) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10].toLowerCase() : ''));
const wordH = computed(() => words(hh.value % 12 || 12)), wordM = computed(() => (mm.value ? words(mm.value) : "O'clock"));
/** the data meter's ring: twelve segments from 12 o'clock, the used share brighter */
const used = 0.62;
const M_EVENTS = [['Design review', 'Today 14:00'], ['Dentist', 'Tomorrow 09:30'], ['Sauna evening', 'Fri 18:00'], ['Gym', 'Sat 07:30'], ['Cabin weekend', 'Sat 16:00'], ['Library books due', 'Mon']];
const M_POSTS = [['Tram line opens to the harbour', 'Example News · 1 h'], ['Northern lights tonight', 'Sky Weekly · 2 h'], ['Winter cup final', 'Sports Daily · 3 h'], ['Library extends its hours', 'Example News · 4 h'], ['Ferry timetable changes', 'Example News · 5 h'], ['Snow by the end of the week', 'Sky Weekly · 6 h']];
const dataOuter = squircleRectPath(80, 80, 2.7, 0, 0), dataInner = squircleRectPath(62, 62, 2.7, 9, 9);
const wedge = (from: number, to: number) => { const p = (a: number) => `${40 + 60 * Math.sin(a * Math.PI * 2)} ${40 - 60 * Math.cos(a * Math.PI * 2)}`; let d = `M40 40L${p(from)}`; for (let a = from + 0.05; a < to; a += 0.05) d += `L${p(a)}`; return `${d}L${p(to)}Z`; };
</script>
<template>
  <div class="bw" :class="[`bw--${kind}`, `bw--r${Math.floor(r)}`, { 'bw--editing': editing, 'bw--selected': editing && selected, 'bw--resizing': live }]" :style="box" :data-cells="`${c}x${r}`"
    @scroll.capture="scrolled" @click="editing && !selected && emit('select')">
    <!-- the content: a size container, clipped to the widget; inert while editing (the launcher takes the touches) -->
    <div class="bw-in" :inert="editing || undefined">
    <!-- ---- 1×1 switch: Belle's metal cap (BelleCap), up over a blue glow when on; a glyph or embossed word ---- -->
    <BelleCap v-if="kind === 'switch'" class="bw-sw" :on="on" role="switch" :aria-checked="!!on" :aria-label="word ?? glyph ?? 'Switch'">
      <span v-if="word" class="bw-sw__word">{{ word }}</span>
      <svg v-else-if="G[glyph ?? '']" viewBox="0 0 24 24" class="bw-sw__g"><path :d="G[glyph!]" fill="currentColor" /></svg>
      <HdIcon v-else :name="glyph ?? 'wifi'" :size="34" />
    </BelleCap>
    <!-- ---- 2×1 Wi-Fi / FM switch: dark lit panel with Belle's on/off switch (BelleOnOff: squircle track and knob); 1×1 Wi-Fi: the switch alone ---- -->
    <div v-else-if="kind === 'wifi' || kind === 'fm'" class="bw-pill hd-sqf">
      <span class="bw-power"><BelleOnOff :on="on" /></span>
      <span v-if="kind === 'wifi'" class="bw-pill__side"><HdIcon name="wifi" :size="34" /><b v-if="on" class="bw-badge hd-sqf">4</b></span>
      <span v-else class="bw-pill__freq" :class="{ on }">{{ on ? '98.40 MHz' : 'FM Radio' }}</span>
    </div>
    <!-- ---- 4×1 switches: four of Belle's metal caps (BelleCap), blue glow under the raised ones ---- -->
    <div v-else-if="kind === 'toggles'" class="bw-panel bw-toggles bw-sqc">
      <span v-for="(t, i) in [['wifi', 'Wi-Fi'], ['bluetooth', 'Bluetooth'], ['data', 'Data'], ['silent', 'Silent']]" :key="t[0]" class="bw-tg">
        <BelleCap class="bw-tg__face" :on="i < 2"><svg v-if="G[t[0]]" viewBox="0 0 24 24" width="28" height="28"><path :d="G[t[0]]" fill="currentColor" /></svg><HdIcon v-else :name="t[0]" :size="28" /></BelleCap>
        <span class="bw-tg__label">{{ t[1] }}</span></span>
    </div>
    <!-- ---- 1×1 data tracker (Belle's data meter: a squircle ringed by twelve blue segments from 12 o'clock, brighter for
         what is used, round a dark squircle with the amount) ---- -->
    <div v-else-if="kind === 'data'" class="bw-data" role="img" :aria-label="`620 MB used, ${Math.round(used * 100)}% of the plan`">
      <svg viewBox="-4 -3 88 88" aria-hidden="true"><defs>
        <linearGradient id="bw-dm-o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#58595B" /><stop offset="1" stop-color="#000" /></linearGradient>
        <linearGradient id="bw-dm-i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#58595B" /><stop offset="1" stop-color="#000" /></linearGradient>
        <clipPath id="bw-dm-c"><path :d="dataOuter" /></clipPath></defs>
        <path :d="dataOuter" fill="#000" fill-opacity=".4" transform="translate(0 1)" />
        <path :d="dataOuter" fill="url(#bw-dm-o)" />
        <g clip-path="url(#bw-dm-c)"><path :d="wedge(0, 1)" fill="#27AAE1" fill-opacity=".3" /><path :d="wedge(0, used)" fill="#27AAE1" fill-opacity=".7" />
          <line v-for="k in 12" :key="k" x1="40" y1="40" x2="40" y2="-20" stroke="#000" stroke-opacity=".15" stroke-width=".5" :transform="`rotate(${k * 30} 40 40)`" />
          <line v-for="k in 12" :key="`h${k}`" x1="40.5" y1="40.5" x2="40.5" y2="-20" stroke="#fff" stroke-opacity=".15" stroke-width=".5" :transform="`rotate(${k * 30} 40.5 40.5)`" /></g>
        <path :d="dataOuter" fill="none" stroke="#fff" stroke-opacity=".15" />
        <path :d="dataInner" fill="url(#bw-dm-i)" stroke="#575756" stroke-width="1" /></svg>
      <span class="bw-data__l"><span class="bw-data__n">620</span><span class="bw-data__u">MB</span></span></div>
    <!-- ---- Notes: yellow paper, dark bar with ▲ ▼ + delete (44px to touch, drawn as before) ---- -->
    <div v-else-if="kind === 'notes'" class="bw-notes">
      <div class="bw-notes__paper hd-sqf"><div class="bw-notes__head"><b>Notes</b><span>Today 09:41</span></div>
        <p>{{ NOTES[note] }}</p></div>
      <div class="bw-notes__bar bw-cap-b">
        <button type="button" class="bw-hit" aria-label="Previous note" :disabled="note === 0" @click="stepNote(-1)"><svg viewBox="0 0 24 24" width="20" height="20"><path :d="G.up" fill="currentColor" /></svg></button>
        <button type="button" class="bw-hit" aria-label="Next note" :disabled="note === NOTES.length - 1" @click="stepNote(1)"><svg viewBox="0 0 24 24" width="20" height="20"><path :d="G.down" fill="currentColor" /></svg></button>
        <button type="button" class="bw-hit" aria-label="New note" @click="emit('note-add')"><HdIcon name="add" :size="22" /></button>
        <button type="button" class="bw-hit" aria-label="Delete note" @click="emit('note-delete')"><HdIcon name="delete" :size="22" /></button></div>
    </div>
    <!-- ---- Today (4×1): white paper, binder rings, next event ---- -->
    <div v-else-if="kind === 'today'" class="bw-paperwrap"><i class="bw-ring hd-sqm" style="left:44px" /><i class="bw-ring hd-sqm" style="right:44px" />
      <div class="bw-paper hd-sqf"><div class="bw-paper__day">Today</div><div class="bw-paper__ev"><b>14:00</b><i class="bw-cyan" /><span>Design review</span></div></div></div>
    <!-- ---- Agenda (4×3): day header with arrows, event rows, light "Create new event" button ---- -->
    <div v-else-if="kind === 'agenda'" class="bw-paperwrap"><i class="bw-ring hd-sqm" style="left:44px" /><i class="bw-ring hd-sqm" style="right:44px" />
      <div class="bw-paper bw-agenda hd-sqf">
        <!-- ◀ ▶ step through the days (Belle agenda PrevDay / NextDay); the day's events scroll -->
        <div class="bw-agenda__head"><button type="button" class="bw-agenda__nav bw-hit" aria-label="Previous day" @click="day--"><svg viewBox="0 0 24 24" width="30" height="30"><path :d="G.left" fill="currentColor" /></svg></button>
          <span data-test="agenda-day">{{ DAYS[(day % 7 + 7) % 7] }} | {{ 1 + ((day % 30) + 30) % 30 }} Oct</span>
          <button type="button" class="bw-agenda__nav bw-hit" aria-label="Next day" @click="day++"><svg viewBox="0 0 24 24" width="30" height="30"><path :d="G.right" fill="currentColor" /></svg></button></div>
        <div class="bw-agenda__list bw-scroll" tabindex="0" aria-label="Events">
          <p v-if="!dayEvents.length" class="bw-agenda__none">No events</p>
          <div v-for="e in dayEvents" :key="e[0]" class="bw-agenda__row">
            <svg viewBox="0 0 24 24" width="26" height="26" class="bw-agenda__who"><path :d="G.people" fill="currentColor" /></svg><i class="bw-cyan" /><span><b>{{ e[0] }}</b><small>{{ e[1] }}</small></span></div>
        </div>
        <div class="bw-agenda__foot"><span class="bw-lightpill hd-sqf"><HdIcon name="add" :size="18" /> Create new event</span></div>
      </div></div>
    <!-- ---- clocks ---- -->
    <div v-else-if="kind === 'analog' || kind === 'bigclock'" class="bw-sqdial" :class="{ big: kind === 'bigclock' }">
      <BelleDial :h="hh" :m="mm" :s="ss" :date="now.getDate()" :second="kind === 'bigclock'" />
      <span v-if="kind === 'bigclock'" class="bw-dayname">{{ DAY3[now.getDay()] }}</span>
    </div>
    <div v-else-if="kind === 'gearclock'" class="bw-gear"><BelleGearDial :h="hh" :m="mm" :s="ss" :day="DAY3[now.getDay()]" :date="now.getDate()" /></div>
    <div v-else-if="kind === 'flipclock'" class="bw-flip">
      <div v-for="(t, i) in [pad(hh), pad(mm)]" :key="i" class="bw-flip__tile hd-sqf"><span class="bw-flip__n">{{ t }}</span><i class="bw-flip__hinge" /><i class="bw-pin" style="left:0" /><i class="bw-pin" style="right:0" /><small v-if="i" class="bw-flip__date">{{ DAY3[now.getDay()] }} {{ MON3[now.getMonth()] }} {{ now.getDate() }}</small></div>
    </div>
    <div v-else-if="kind === 'lcdclock'" class="bw-lcd hd-sqf"><div class="bw-lcd__glass hd-sqf"><span class="bw-lcd__t hd-sqf">{{ pad(hh) }}</span><span class="bw-lcd__c">:</span><span class="bw-lcd__t hd-sqf">{{ pad(mm) }}</span><span class="bw-lcd__d hd-sqf">{{ dmy }}</span></div></div>
    <div v-else-if="kind === 'wordclock'" class="bw-word"><span class="bw-word__h">{{ wordH }}</span><span class="bw-word__m">{{ wordM }}</span><span class="bw-word__d">{{ dmy }}</span></div>
    <!-- ---- web / contact shortcut (2×2): picture shown as is, name on a dark strip ---- -->
    <div v-else-if="kind === 'web' || kind === 'contact'" class="bw-photo bw-sqc" :role="'img'" :aria-label="kind === 'web' ? 'Website thumbnail' : 'Contact photo'">
      <div v-if="kind === 'web'" class="bw-web"><i class="bw-web__bar" /><i class="bw-web__hero" /><i style="width:70%" /><i /><i style="width:85%" /><i style="width:60%" /></div>
      <div v-else class="bw-contact" :style="art ? { background: art } : undefined" />
      <span class="bw-strip">{{ kind === 'web' ? 'example.org' : 'Anna Virtanen' }}</span>
    </div>
    <!-- ---- Weather (4×2): grey glass, icon breaking out above, big temp, place tab, two forecast days ---- -->
    <div v-else-if="kind === 'weather'" class="bw-weather">
      <div class="bw-glass bw-weather__body hd-sqf"><div class="bw-weather__now"><div class="bw-weather__t"><span>12°</span><small>14° / 6°</small></div><span class="bw-label bw-weather__place hd-sqf" role="button" tabindex="0" @click.stop="emit('place')" @keydown.enter="emit('place')">{{ place }}</span></div>
        <div v-for="d in [['Tue', '13° / 5°', 'rain'], ['Wed', '15° / 7°', 'sun']]" :key="d[0]" class="bw-weather__day"><svg viewBox="0 0 40 40"><use :href="`#bw-wx-${d[2]}`" /></svg><span>{{ d[1] }}</span><span>{{ d[0] }}</span></div></div>
      <svg class="bw-weather__icon" viewBox="0 0 40 40"><use href="#bw-wx-cloudsun" /></svg>
      <svg width="0" height="0" style="position:absolute"><defs>
        <radialGradient id="bw-sun" cx=".4" cy=".35"><stop offset="0" stop-color="#FFE36A" /><stop offset="1" stop-color="#F59A10" /></radialGradient>
        <linearGradient id="bw-cloud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" /><stop offset="1" stop-color="#B9C2CC" /></linearGradient>
        <g id="bw-wx-sun"><circle cx="20" cy="20" r="10" fill="url(#bw-sun)" /></g>
        <g id="bw-wx-cloudsun"><circle cx="24" cy="15" r="9" fill="url(#bw-sun)" /><path d="M10 32a7 7 0 0 1 1-14 9 9 0 0 1 17 3 5.5 5.5 0 0 1 0 11z" fill="url(#bw-cloud)" /></g>
        <g id="bw-wx-rain"><path d="M9 26a6.5 6.5 0 0 1 1-13 8.5 8.5 0 0 1 16 3 5 5 0 0 1 0 10z" fill="url(#bw-cloud)" /><path d="M13 30l-2 5M20 30l-2 5M27 30l-2 5" stroke="#5AA9F0" stroke-width="2" stroke-linecap="round" /></g>
      </defs></svg>
    </div>
    <!-- ---- RSS for one site (4×3): orange header, white rows with orange dots ---- -->
    <div v-else-if="kind === 'rss'" class="bw-rss">
      <div class="bw-rss__head bw-cap-t"><span><b>{{ source ?? (posts ? 'All feeds' : 'Example News') }}</b><small>Updated {{ updated ?? '09:30' }}</small></span><button type="button" class="bw-rss__refresh bw-hit" aria-label="Refresh" @click="emit('refresh')"><HdIcon name="refresh" :size="26" /></button></div>
      <!-- up to 20 posts that scroll, titles up to three lines (Belle rsswidget3: scrollablebox, feed1..feed20, max-line-amount 3) -->
      <div class="bw-rss__body bw-scroll bw-cap-b" tabindex="0" aria-label="Posts"><template v-if="posts"><p v-if="!posts.length" class="bw-mail__none">No posts yet.</p><div v-for="p in posts.slice(0, 20)" :key="p.id" class="bw-rss__row" :data-post="p.id" @click="emit('post', p.id)"><i class="bw-dot hd-squircle" :class="{ read: !p.unread }" /><span>{{ p.title }}</span></div></template>
        <template v-else><div v-for="(t, i) in POSTS" :key="t" class="bw-rss__row"><i class="bw-dot hd-squircle" :class="{ read: i > 3 }" /><span>{{ t }}</span></div></template></div>
    </div>
    <!-- Mail (Belle Mail widget 4.5): the account and unread count in the blue header, then up to 20 mails that scroll -->
    <div v-else-if="kind === 'mail'" class="bw-mail">
      <div class="bw-mail__head bw-cap-t"><span>{{ account ?? 'anna@example.org' }}</span><b v-if="mails.some((m) => m.unread)" class="bw-mail__count hd-sqm">{{ mails.filter((m) => m.unread).length }}</b></div>
      <div class="bw-mail__body bw-scroll bw-cap-b" tabindex="0" aria-label="Mails"><p v-if="!mails.length" class="bw-mail__none">{{ empty }}</p><div v-for="(m, i) in mails.slice(0, 20)" :key="i" class="bw-mail__row" @click="emit('open', i)"><i class="bw-mail__dot hd-squircle" :class="{ read: !m.unread }" /><span><b>{{ m.from }}</b><small>{{ m.subject }}</small></span><time>{{ m.when }}</time></div></div>
    </div>
    <!-- Latest mail (Belle stackemail): one mail at a time; ▲ ▼ step through, disabled at the ends -->
    <div v-else-if="kind === 'stackmail'" class="bw-mail bw-stack">
      <div class="bw-mail__head bw-cap-t"><span>{{ account ?? 'Latest mail' }}</span></div>
      <div class="bw-stack__body bw-cap-b">
        <span v-if="!mails.length" class="bw-stack__mail"><span>{{ empty }}</span></span>
        <span v-else class="bw-stack__mail" @click="emit('open', Math.min(stack, mails.length - 1))"><b>{{ mails[Math.min(stack, mails.length - 1)]!.from }}</b><small>{{ mails[Math.min(stack, mails.length - 1)]!.when }} · {{ Math.min(stack, mails.length - 1) + 1 }} / {{ mails.length }}</small><span>{{ mails[Math.min(stack, mails.length - 1)]!.subject }}</span></span>
        <span class="bw-stack__nav"><button type="button" class="bw-hit" aria-label="Newer mail" :disabled="stack === 0" @click="stack--"><i class="hd-squircle"><HdIcon name="chevron-up" :size="22" /></i></button>
          <button type="button" class="bw-hit" aria-label="Older mail" :disabled="stack >= mails.length - 1" @click="stack++"><i class="hd-squircle"><HdIcon name="chevron-down" :size="22" /></i></button></span>
      </div>
    </div>
    <!-- small music (Belle, belle-music-widget-small.jpg): dark glossy panel; square art on the left rising above the top edge;
         title on the right above prev / bigger play / next in a recessed groove (squircles by our rule) -->
    <div v-else-if="kind === 'music'" class="bw-music">
      <div class="bw-music__panel hd-sqf" />
      <div class="bw-music__art" :class="{ 'bw-music__art--empty': !art }" :style="art ? { background: art } : undefined" role="img" aria-label="Album art"><svg v-if="!art" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.5V5.5l11-2.5v12" fill="none" stroke="currentColor" stroke-width="2" /><ellipse cx="6.5" cy="17.5" rx="3" ry="2.4" fill="currentColor" /><ellipse cx="17.5" cy="15" rx="3" ry="2.4" fill="currentColor" /></svg></div>
      <div class="bw-music__side"><span class="bw-music__title">{{ art ? (title ?? 'Polar night · The Swipes') : 'Go to Music library' }}</span><u v-if="art && out" class="bw-music__out">{{ out }}</u>
        <div class="bw-music__ctl bw-sqc"><button v-for="(g, i) in [G.prev, playing && art ? G.pause : G.play, G.next]" :key="i" type="button" class="bw-hit" :aria-label="['Previous', playing && art ? 'Pause' : 'Play', 'Next'][i]" :disabled="!art" @click="transport(i)"><HdSquircle :size="i === 1 ? 38 : 30" color="#1E1E21" lighting="lit" :class="{ 'is-dim': !art }"><svg viewBox="0 0 24 24" :width="i === 1 ? 22 : 15" :height="i === 1 ? 22 : 15"><path :d="g" fill="currentColor" /></svg></HdSquircle></button></div></div>
    </div>
    <!-- large music (Belle, belle-music-widget-large.jpg): the square art stands up out of a glossy black tray;
         the tray's lower part holds prev / big play / next (dark glossy; squircles by our rule). Empty: blue tile, note, "Go to Music library". -->
    <div v-else-if="kind === 'music-large'" class="bw-mlarge">
      <div class="bw-mlarge__tray hd-sqf" />
      <div v-if="art" class="bw-mlarge__art" :style="{ background: art }" role="img" aria-label="Album art" />
      <div v-else class="bw-mlarge__art bw-mlarge__art--empty" role="button" tabindex="0" aria-label="Go to Music library" @click="emit('library')" @keydown.enter="emit('library')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.5V5.5l11-2.5v12" fill="none" stroke="currentColor" stroke-width="2" /><ellipse cx="6.5" cy="17.5" rx="3" ry="2.4" fill="currentColor" /><ellipse cx="17.5" cy="15" rx="3" ry="2.4" fill="currentColor" /></svg><span>Go to Music library</span></div>
      <div v-if="art && title" class="bw-mlarge__t"><b>{{ title }}</b><u v-if="out">{{ out }}</u></div>
      <div class="bw-mlarge__ctl"><button v-for="(g, i) in [G.prev, playing && art ? G.pause : G.play, G.next]" :key="i" type="button" class="bw-hit" :aria-label="['Previous', playing && art ? 'Pause' : 'Play', 'Next'][i]" :disabled="!art" @click="transport(i)"><HdSquircle :size="i === 1 ? 50 : 38" color="#1E1E21" lighting="lit" :class="{ 'is-dim': !art }"><svg viewBox="0 0 24 24" :width="i === 1 ? 28 : 18" :height="i === 1 ? 28 : 18"><path :d="g" fill="currentColor" /></svg></HdSquircle></button></div>
    </div>
    <!-- ---- modern (belle_*): one translucent black panel ---- -->
    <div v-else-if="kind === 'm-clock'" class="bw-panel bw-mclock bw-sqc"><span class="bw-mclock__t">{{ pad(hh) }}:{{ pad(mm) }}</span><span class="bw-sec bw-long">{{ DAYS_FULL[now.getDay()] }} {{ now.getDate() }} {{ MONTHS[now.getMonth()] }}</span><span class="bw-sec bw-short">{{ DAY3[now.getDay()] }} {{ now.getDate() }} {{ MON3[now.getMonth()] }}</span></div>
    <div v-else-if="kind === 'm-analog'" class="bw-panel bw-manalog bw-sqc"><div class="bw-mdial hd-squircle"><svg class="bw-marks" viewBox="0 0 120 120"><path stroke="#fff" stroke-width="3" d="M60,8v10M112,60h-10M60,112v-10M8,60h10" /><path stroke="rgba(255,255,255,.6)" stroke-width="1.5" d="M86,15l-3,5.2M105,34l-5.2,3M105,86l-5.2,-3M86,105l-3,-5.2M34,105l3,-5.2M15,86l5.2,-3M15,34l5.2,3M34,15l3,5.2" /></svg><BelleDial :h="hh" :m="mm" :s="ss" face="none" :marks="false" /></div><span class="bw-sec bw-manalog__d">{{ DAY3[now.getDay()] }} {{ now.getDate() }} {{ MON3[now.getMonth()] }}</span></div>
    <div v-else-if="kind === 'm-calendar' || kind === 'm-feeds'" class="bw-panel bw-mlist bw-sqc">
      <div class="bw-mlist__head"><HdIcon :name="kind === 'm-calendar' ? 'calendar' : 'globe'" :size="16" />{{ kind === 'm-calendar' ? 'Calendar' : 'Feeds' }}</div>
      <div class="bw-mlist__body bw-scroll" tabindex="0" :aria-label="kind === 'm-calendar' ? 'Events' : 'Posts'">
        <div v-for="e in (kind === 'm-calendar' ? M_EVENTS : M_POSTS)" :key="e[0]" class="bw-mlist__row"><span>{{ e[0] }}</span><small>{{ e[1] }}</small></div></div>
    </div>
    <div v-else-if="kind === 'm-music'" class="bw-panel bw-mmusic bw-sqc">
      <div v-if="art" class="bw-mmusic__art" :style="{ background: art }" role="img" aria-label="Album art" />
      <HdSquircle v-else size="var(--bw-mm-art)" color="rgba(255,255,255,.08)" class="bw-mmusic__ph"><HdIcon name="music" :size="36" /></HdSquircle>
      <div class="bw-mmusic__side"><span class="bw-mmusic__t">{{ art ? 'Polar night' : 'Music' }}</span><span class="bw-sec bw-mmusic__a">{{ art ? 'The Swipes' : 'Nothing playing' }}</span>
        <div class="bw-mmusic__ctl"><button v-for="(g, i) in [G.prev, playing && art ? G.pause : G.play, G.next]" :key="i" type="button" class="bw-hit" :aria-label="['Previous', playing && art ? 'Pause' : 'Play', 'Next'][i]" :disabled="!art" @click="transport(i)"><svg viewBox="0 0 24 24" :width="i === 1 ? 24 : 20" :height="i === 1 ? 24 : 20"><path :d="g" fill="currentColor" /></svg></button></div></div>
    </div>
    <div v-else-if="kind === 'm-weather'" class="bw-panel bw-mweather bw-sqc"><svg class="bw-mweather__i" viewBox="0 0 40 40"><circle cx="20" cy="20" r="10" fill="#F5B21F" /></svg><span class="bw-mweather__p"><span role="button" tabindex="0" @click.stop="emit('place')" @keydown.enter="emit('place')">{{ place }}</span><small class="bw-sec">Sunny</small></span><span class="bw-mweather__t">12°</span></div>
    <div v-else-if="kind === 'm-shortcuts'" class="bw-panel bw-mshort bw-sqc">
      <span v-for="a in SHORTCUTS" :key="a[1]" class="bw-slot bw-sqc">
        <HdSquircle v-if="a[2]" size="var(--bw-ms-tile)" :color="a[2]" lighting="lit"><HdIcon :name="a[1]" :size="22" lit /></HdSquircle><HdIcon v-else name="add" :size="32" class="bw-slot__add" />
        <span>{{ a[0] }}</span></span>
    </div>
    </div>
    <!-- ---- edit chrome (WidgetsPage.kt): outline, ✕ on the top right corner, resize handles on the other three ---- -->
    <div v-if="editing" class="bw-chrome">
      <svg class="bw-outline" :viewBox="`0 0 ${W} ${H}`" aria-hidden="true"><path :d="outline" /></svg>
      <button type="button" class="bw-close" aria-label="Remove widget" @click="emit('remove')"><HdSquircle :size="30" color="linear-gradient(var(--hd-belle-accent-close-top), var(--hd-belle-accent-close-bottom))"><svg viewBox="0 0 30 30" width="30" height="30"><path d="M9.3 9.3l11.4 11.4M20.7 9.3 9.3 20.7" stroke="#fff" stroke-width="3.9" stroke-linecap="round" /></svg></HdSquircle></button>
      <!-- handles only on the widget being resized (Belle): on every widget at once they crowd the 12px gaps and cover neighbours -->
      <template v-if="resizable && selected"><span v-for="[k, sx, sy] in HANDLES" :key="k" class="bw-handle" :class="`bw-handle--${k}`" role="slider" :aria-label="`Resize widget (${c} × ${r} cells)`" :aria-valuenow="c * 10 + r" aria-valuetext="" tabindex="-1"
        @pointerdown.prevent="grab($event, sx, sy)" @pointermove="pull" @pointerup="drop" @pointercancel="drop"><i class="hd-squircle" /></span></template>
    </div>
  </div>
</template>
<style>
/* The widget box is n × cell − 12; the content (.bw-in) is a size container clipped to it, so nothing spills.
   --u: one design px at the widget's default size, following the box down (and a little up); type and art use it. */
.bw { position: relative; flex: none; box-sizing: border-box; color: #fff; font: 400 15px/1.2 var(--hd-font-family-base); container-type: size; --u: 1px; }
.bw-in { position: absolute; inset: 0; display: grid; overflow: clip; overflow-clip-margin: 6px; }
.bw-in > * { grid-area: 1 / 1; min-width: 0; min-height: 0; box-sizing: border-box; }
.bw--editing .bw-in { pointer-events: none; }
.bw--notes, .bw--flipclock, .bw--lcdclock, .bw--wordclock, .bw--weather, .bw--mail, .bw--stackmail, .bw--m-clock, .bw--m-calendar, .bw--m-feeds, .bw--m-music { --u: clamp(.6px, min(100cqw / 348, 100cqh / 168), 1.25px); }
.bw--today, .bw--toggles, .bw--m-weather, .bw--m-shortcuts { --u: clamp(.6px, min(100cqw / 348, 100cqh / 78), 1.25px); }
.bw--agenda, .bw--rss, .bw--music-large { --u: clamp(.6px, min(100cqw / 348, 100cqh / 258), 1.25px); }
.bw--music { --u: clamp(.6px, min(100cqw / 348, 100cqh / 123), 1.25px); }
.bw--wifi, .bw--fm { --u: clamp(.6px, min(100cqw / 168, 100cqh / 78), 1.25px); }
.bw--web, .bw--contact, .bw--m-analog { --u: clamp(.6px, min(100cqw / 168, 100cqh / 168), 1.25px); }
.bw-sec { color: var(--hd-belle-panel-fg-secondary); }
/* Shapes (docs/05): no rounded rectangles. Bodies with a rim use .hd-sqf (an edge and a fill layer, squircle corners
   --hd-sqf-h across); see-through or rimless ones are masked: .bw-sqc all four corners, .bw-cap-t / -b the top / bottom
   two, --bw-c across. */
.bw-sqc, .bw-cap-t, .bw-cap-b { --c: var(--bw-c, 24px); }
.bw-sqc { -webkit-mask: var(--hd-squircle-mask) left top / var(--c) var(--c) no-repeat, var(--hd-squircle-mask) right top / var(--c) var(--c) no-repeat,
    var(--hd-squircle-mask) left bottom / var(--c) var(--c) no-repeat, var(--hd-squircle-mask) right bottom / var(--c) var(--c) no-repeat,
    linear-gradient(#000 0 0) center / calc(100% - var(--c)) 100% no-repeat, linear-gradient(#000 0 0) center / 100% calc(100% - var(--c)) no-repeat;
  mask: var(--hd-squircle-mask) left top / var(--c) var(--c) no-repeat, var(--hd-squircle-mask) right top / var(--c) var(--c) no-repeat,
    var(--hd-squircle-mask) left bottom / var(--c) var(--c) no-repeat, var(--hd-squircle-mask) right bottom / var(--c) var(--c) no-repeat,
    linear-gradient(#000 0 0) center / calc(100% - var(--c)) 100% no-repeat, linear-gradient(#000 0 0) center / 100% calc(100% - var(--c)) no-repeat; }
.bw-cap-t { -webkit-mask: var(--hd-squircle-mask) left top / var(--c) var(--c) no-repeat, var(--hd-squircle-mask) right top / var(--c) var(--c) no-repeat,
    linear-gradient(#000 0 0) center top / calc(100% - var(--c)) calc(var(--c) / 2) no-repeat, linear-gradient(#000 0 0) center bottom / 100% calc(100% - var(--c) / 2) no-repeat;
  mask: var(--hd-squircle-mask) left top / var(--c) var(--c) no-repeat, var(--hd-squircle-mask) right top / var(--c) var(--c) no-repeat,
    linear-gradient(#000 0 0) center top / calc(100% - var(--c)) calc(var(--c) / 2) no-repeat, linear-gradient(#000 0 0) center bottom / 100% calc(100% - var(--c) / 2) no-repeat; }
.bw-cap-b { -webkit-mask: var(--hd-squircle-mask) left bottom / var(--c) var(--c) no-repeat, var(--hd-squircle-mask) right bottom / var(--c) var(--c) no-repeat,
    linear-gradient(#000 0 0) center bottom / calc(100% - var(--c)) calc(var(--c) / 2) no-repeat, linear-gradient(#000 0 0) center top / 100% calc(100% - var(--c) / 2) no-repeat;
  mask: var(--hd-squircle-mask) left bottom / var(--c) var(--c) no-repeat, var(--hd-squircle-mask) right bottom / var(--c) var(--c) no-repeat,
    linear-gradient(#000 0 0) center bottom / calc(100% - var(--c)) calc(var(--c) / 2) no-repeat, linear-gradient(#000 0 0) center top / 100% calc(100% - var(--c) / 2) no-repeat; }
/* a control drawn smaller than a finger: the hit box is 44px, the drawing as it was */
.bw-hit { display: grid; place-items: center; flex: none; min-width: 44px; min-height: 44px; padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
.bw-hit:disabled { cursor: default; }
.bw-hit:focus-visible { outline: 2px solid var(--hd-color-accent-default); outline-offset: -2px; }
/* modern panel: #B3000000, 12px corners, 1px #26FFFFFF rim, a faint top-light */
.bw-panel { --bw-c: 24px; box-shadow: inset 0 0 0 1px var(--hd-belle-panel-rim); background: linear-gradient(rgba(255,255,255,.12), rgba(255,255,255,0) 50%), var(--hd-belle-panel-bg); }
/* classic glass (music, weather): grey glass, 14px corners, top sheen */
.bw-glass { --hd-sqf-h: 28px; --hd-sqf-edge: var(--hd-belle-glass-rim);
  --hd-sqf-fill: linear-gradient(rgba(255,255,255,.15), rgba(255,255,255,0) 30px), linear-gradient(color-mix(in srgb, var(--hd-belle-glass-top) 90%, transparent), color-mix(in srgb, var(--hd-belle-glass-mid) 90%, transparent) 50%, color-mix(in srgb, var(--hd-belle-glass-bottom) 90%, transparent)); }
.bw-label { --hd-sqf-edge: rgba(255,255,255,.25); --hd-sqf-fill: linear-gradient(rgba(64,65,68,.88), rgba(21,21,23,.88)); }
/* 1×1 switch, 72 × 82 cap fitted to the cell */
.bw-sw { place-self: center; height: min(100%, 82px); width: auto; aspect-ratio: 72 / 82; }
.bw-sw__g { width: 34px; height: 34px; }
.bw-sw__word { font: 700 24px/1 var(--hd-font-family-base); text-shadow: 0 1.5px .5px #E6E7EA; }
/* 2×1 pill + power squircle; 1×1 Wi-Fi: the switch alone */
.bw-pill { display: flex; align-items: center; gap: 0; padding: 5px; --hd-sqf-h: 32px; --hd-sqf-edge: var(--hd-belle-pill-rim); --hd-sqf-edge-w: 1.5px;
  --hd-sqf-fill: linear-gradient(var(--hd-belle-pill-top), var(--hd-belle-pill-mid) 50%, var(--hd-belle-pill-bottom)); }
.bw-power { flex: none; width: 66px; height: 44px; }
.bw-pill__side { position: relative; flex: 1; display: grid; place-items: center; height: 100%; color: #fff; }
.bw-badge { position: absolute; top: 2px; left: calc(50% + 6px); width: 22px; height: 22px; --hd-sqf-h: 22px; --hd-sqf-edge: #fff; --hd-sqf-edge-w: 1.5px; --hd-sqf-fill: linear-gradient(#9AD24A, var(--hd-belle-accent-green-bottom)); font: 700 11px/22px var(--hd-font-family-base); text-align: center; }
.bw-pill__freq { flex: 1; text-align: center; font-size: calc(17 * var(--u)); color: var(--hd-belle-state-idle); white-space: nowrap; }
.bw-pill__freq.on { color: #fff; }
@container (max-width: 120px) { .bw-pill { justify-content: center; } .bw-pill__side { display: none; } }
/* 4×1 toggles: Belle's 72 × 82 metal caps, scaled to 54 × 62 */
.bw-toggles { display: flex; align-items: center; padding: 4px; }
.bw-tg { flex: 1; display: flex; flex-direction: column; align-items: center; min-width: 0; }
.bw-tg__face { width: 54px; height: 62px; }
.bw-tg__label { margin-top: 2px; font-size: 13px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* data meter: 78, the cell */
.bw-data { position: relative; place-self: center; width: min(78px, 100%); aspect-ratio: 1; }
.bw-data svg { display: block; width: 100%; height: 100%; }
.bw-data__l { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.bw-data__n { font-size: 25px; font-weight: 700; line-height: 1; color: #F0EFF0; text-shadow: 0 1px 1px #000; } .bw-data__u { font-size: 19px; font-weight: 700; line-height: 1; color: #F0EFF0; text-shadow: 0 1px 1px #000; }
/* notes: yellow paper over a 40px dark bar; the bar's buttons reach 4px up into the paper */
.bw-notes { display: flex; flex-direction: column; }
.bw-notes__paper { flex: 1; min-height: 0; padding: 12px; --hd-sqf-h: 8px; --hd-sqf-edge: #D9C46E; --hd-sqf-fill: linear-gradient(#FBF3C4, #F0DC8A); color: #3A3A3A; overflow: hidden; }
.bw-notes__head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; color: var(--hd-belle-paper-fg); white-space: nowrap; }
.bw-notes__head b { font-size: max(15px, calc(22 * var(--u))); } .bw-notes__head span { font-size: max(12px, calc(15 * var(--u))); color: #E07A12; }
.bw-notes__paper p { margin: 6px 0 0; font-size: max(13px, calc(18 * var(--u))); line-height: 1.3; }
.bw-notes__bar { flex: none; display: flex; justify-content: space-between; align-items: flex-end; height: 40px; margin: 0 8px; padding: 0; --bw-c: 24px; background: linear-gradient(#3A3B3F, #121214); color: #fff; }
.bw-notes__bar .bw-hit { height: 44px; margin-top: -4px; }
.bw-notes__bar .bw-hit:disabled { color: var(--hd-belle-state-dim); }
/* paper cards: two binder rings, the paper, a dark backing showing 5px below it */
.bw-paperwrap { position: relative; isolation: isolate; display: flex; flex-direction: column; padding: 5px 0 5px; }
.bw-paperwrap::after { content: ''; position: absolute; z-index: -1; left: 1px; right: 1px; top: 11px; bottom: 0; background: var(--hd-belle-paper-backing);
  -webkit-mask: var(--hd-squircle-mask) left top / 22px 22px no-repeat, var(--hd-squircle-mask) right top / 22px 22px no-repeat, var(--hd-squircle-mask) left bottom / 22px 22px no-repeat, var(--hd-squircle-mask) right bottom / 22px 22px no-repeat, linear-gradient(#000 0 0) center / calc(100% - 22px) 100% no-repeat, linear-gradient(#000 0 0) center / 100% calc(100% - 22px) no-repeat;
  mask: var(--hd-squircle-mask) left top / 22px 22px no-repeat, var(--hd-squircle-mask) right top / 22px 22px no-repeat, var(--hd-squircle-mask) left bottom / 22px 22px no-repeat, var(--hd-squircle-mask) right bottom / 22px 22px no-repeat, linear-gradient(#000 0 0) center / calc(100% - 22px) 100% no-repeat, linear-gradient(#000 0 0) center / 100% calc(100% - 22px) no-repeat; }
.bw-ring { position: absolute; top: 0; z-index: 1; width: 8px; height: 14px; background: linear-gradient(90deg, #8E8F94, #F4F4F6, #8E8F94); }
.bw-paper { flex: 1; min-height: 0; box-sizing: border-box; display: flex; flex-direction: column; --hd-sqf-h: 24px; --hd-sqf-edge: var(--hd-belle-paper-rim);
  --hd-sqf-fill: linear-gradient(var(--hd-belle-paper-top), var(--hd-belle-paper-bottom)); color: var(--hd-belle-paper-fg); }
.bw-paper__day { padding: 4px 0 3px; text-align: center; font-size: max(13px, calc(17 * var(--u))); border-bottom: 1px solid #C9C9CC; }
.bw-paper__ev { flex: 1; display: flex; align-items: center; padding: 0 14px; font-size: max(13px, calc(17 * var(--u))); white-space: nowrap; }
.bw-paper__ev b { font-size: max(12px, calc(15 * var(--u))); } .bw-paper__ev span { overflow: hidden; text-overflow: ellipsis; }
.bw-cyan { flex: none; width: 3px; height: 26px; margin: 0 10px; background: var(--hd-belle-accent-cyan); }
.bw-agenda__head { flex: none; display: flex; align-items: center; justify-content: space-between; height: 44px; padding: 0 6px; font-size: 17px; border-bottom: 1px solid #C9C9CC; }
.bw-agenda__head > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bw-agenda__row { flex: none; height: 60px; box-sizing: border-box; display: flex; align-items: center; padding: 0 12px; border-bottom: 1px solid var(--hd-belle-paper-rule); }
.bw-agenda__who { flex: none; color: var(--hd-belle-paper-icon); }
.bw-agenda__list { flex: 1; min-height: 0; } .bw-agenda__none { margin: 0; padding: 24px 0; text-align: center; color: var(--hd-belle-paper-fg-secondary); }
.bw-agenda__nav { color: var(--hd-belle-paper-fg); } .bw-agenda__nav:first-child { color: var(--hd-belle-state-idle); }
.bw-agenda__row .bw-cyan { width: 4px; height: 70%; }
.bw-agenda__row span { display: flex; flex-direction: column; min-width: 0; } .bw-agenda__row b, .bw-agenda__row small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bw-agenda__row b { font-weight: 400; font-size: 17px; } .bw-agenda__row small { font-size: 15px; color: var(--hd-belle-paper-fg-secondary); }
.bw-agenda__foot { flex: none; padding: 10px 0; display: grid; place-items: center; }
/* a button like any other: squircle-half ends (checked on the 701, 2026-11-05) */
.bw-lightpill { display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 22px; font-size: 16px; white-space: nowrap; --hd-sqf-h: 36px; --hd-sqf-edge: #B5B5B8; --hd-sqf-fill: linear-gradient(#F6F6F7, #D8D8DB); border: 0; background: none; }
/* Latest mail */
.bw-stack__body { flex: 1; min-height: 0; display: flex; gap: 4px; padding: 6px 2px 6px 14px; --bw-c: 20px; background: linear-gradient(var(--hd-belle-paper-top), #E9E9EB); color: var(--hd-belle-paper-fg); }
.bw-stack__mail { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; } .bw-stack__mail b { font-size: 17px; } .bw-stack__mail small { font-size: 13px; color: var(--hd-belle-accent-mail-text); }
.bw-stack__mail b, .bw-stack__mail small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bw-stack__mail span { margin-top: 4px; font-size: 15px; color: #444; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.bw-stack__nav { display: flex; flex-direction: column; justify-content: center; }
.bw-stack__nav i { display: grid; place-items: center; width: 36px; height: 36px; color: #0E5E9E; background: linear-gradient(#F6F6F7, #D8D8DB); }
.bw-stack__nav button:disabled i { opacity: .35; }
/* square dial 120 (2×2) / 220 (4×3): a share of the box */
.bw-sqdial, .bw-gear { position: relative; place-self: center; width: 71cqmin; aspect-ratio: 1; }
.bw-sqdial { filter: drop-shadow(0 2px 3px rgba(0,0,0,.5)); }
.bw-sqdial.big, .bw-gear { width: 85cqmin; }
.bw-gear > svg { width: 100%; height: 100%; }
.bw-marks { position: absolute; inset: 6px; width: calc(100% - 12px); height: calc(100% - 12px); fill: none; }
.bw-datebub { position: absolute; top: 50%; transform: translate(-50%, -50%); z-index: 1; }
.big .bw-datebub { font-size: 14px; }
.bw-dayname { position: absolute; left: 24.5%; top: 50%; transform: translate(-50%, -50%); font-size: calc(6.4cqmin); color: #B4B5B9; z-index: 1; }
/* Gear clock (belle-ref11): the day low on the left, a round date at 3 o'clock. */
.bw-gear { filter: drop-shadow(0 4px 8px rgba(0, 0, 0, .5)); }
/* flip clock 4×2: two black tiles, 16px corners, hinge + pins; digits half the height */
.bw-flip { display: flex; gap: 6px; padding: 2px 2px 5px; }
.bw-flip__tile { position: relative; flex: 1; min-width: 0; display: grid; place-items: center; --hd-sqf-h: 32px; --hd-sqf-edge: #000; --hd-sqf-edge-w: 1.5px;
  --hd-sqf-fill: linear-gradient(rgba(255,255,255,.12), rgba(255,255,255,0) 40%), linear-gradient(#2C2D31, #111214 50%, #000); filter: drop-shadow(0 3px 0 rgba(0,0,0,.4)); }
.bw-flip__n { font: 700 clamp(32px, min(50cqh, 24.2cqw), 120px)/1 var(--hd-font-family-base); text-shadow: 0 2px 2px rgba(0,0,0,.67); }
.bw-flip__hinge { position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: var(--hd-belle-state-dim); }
.bw-pin { position: absolute; top: calc(50% - 6px); width: 4px; height: 12px; border-radius: 2px; background: linear-gradient(90deg, #5A5B60, #C8C9CE, #5A5B60); }
.bw-flip__date { position: absolute; bottom: min(10px, 6cqh); font-size: max(12px, calc(15 * var(--u))); color: #9A9BA0; white-space: nowrap; }
/* LCD 4×2: dark metal frame, black glass, green digits; the date goes below 300px */
.bw-lcd { padding: 8px; --hd-sqf-h: 28px; --hd-sqf-edge: #000; --hd-sqf-fill: linear-gradient(#5A5B60, #2A2B2E 50%, #0E0E10); }
.bw-lcd__glass { height: 100%; box-sizing: border-box; display: flex; align-items: center; justify-content: center; padding: 10px 10px 10px 14px; --hd-sqf-h: 16px; --hd-sqf-edge: #46474B; --hd-sqf-fill: linear-gradient(#2A2B2E, #050506); color: var(--hd-belle-accent-lcd); font-family: ui-monospace, monospace; }
.bw-lcd__t { display: grid; place-items: center; height: min(100%, 1.45em); padding: 0 8px; --hd-sqf-h: 12px; --hd-sqf-edge: #050506; --hd-sqf-fill: linear-gradient(#1E1F22, #111214 50%, #1A1B1D); font-size: clamp(28px, min(33.4cqh, 16.1cqw), 56px); text-shadow: 0 0 6px color-mix(in srgb, var(--hd-belle-accent-lcd) 50%, transparent); }
.bw-lcd__c { padding: 0 3px; font-size: clamp(16px, min(18cqh, 8.6cqw), 30px); } .bw-lcd__d { align-self: flex-end; margin-left: 10px; padding: 2px 5px; --hd-sqf-h: 6px; --hd-sqf-edge: #1E3A24; --hd-sqf-fill: #0B140D; font-size: 14px; white-space: nowrap; }
@container (max-width: 300px) { .bw-lcd__d { display: none; } }
/* word clock 4×2 */
.bw-word { display: flex; flex-direction: column; justify-content: center; padding-left: 16px; white-space: nowrap; }
.bw-word__h { font-size: min(72px, 20cqw, 43cqh); line-height: 1; } .bw-word__m { font-size: min(40px, 11.5cqw, 24cqh); line-height: 1; color: var(--hd-belle-accent-pink); } .bw-word__d { margin-top: min(10px, 6cqh); font-size: min(26px, 7.5cqw, 15.5cqh); }
/* picture shortcut: content as is, 6px frame corners */
.bw-photo { position: relative; overflow: hidden; --bw-c: 12px; background: #3A3A3C; }
.bw-web, .bw-contact { position: absolute; inset: 0; } .bw-web { display: flex; flex-direction: column; gap: 6px; background: #fff; }
.bw-contact { background: linear-gradient(160deg, var(--hd-belle-placeholder-photo-top), var(--hd-belle-placeholder-photo-bottom)); }
.bw-web i { display: block; flex: none; height: 6px; margin: 0 10px; background: var(--hd-belle-placeholder-web-line); border-radius: 2px; }
.bw-web .bw-web__bar { height: 14px; margin: 0; border-radius: 0; background: var(--hd-belle-placeholder-web-bar); } .bw-web .bw-web__hero { height: 25%; margin: 0; border-radius: 0; background: var(--hd-belle-placeholder-web-hero); }
.bw-strip { position: absolute; left: 0; right: 0; bottom: 0; padding: 6px 10px 7px; background: rgba(0,0,0,.65); font-size: max(14px, calc(18 * var(--u))); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
/* weather: glass starts 30px down, the 84px icon breaks out above it */
.bw-weather { position: relative; }
.bw .bw-weather__body { position: absolute; inset: calc(30 * var(--u)) 0 0; display: flex; }
.bw-weather__now { flex: 1.25; display: flex; flex-direction: column; min-width: 0; }
.bw-weather__t { flex: 1; display: flex; align-items: flex-end; gap: 10px; padding-left: 12px; white-space: nowrap; }
.bw-weather__t span { font-size: calc(46 * var(--u)); line-height: 1; } .bw-weather__t small { margin-bottom: 4px; font-size: max(12px, calc(16 * var(--u))); color: #B4B5B9; }
.bw-weather__place { height: 34px; margin: 6px; display: grid; place-items: center; --hd-sqf-h: 34px; font-size: 16px; white-space: nowrap; overflow: hidden; cursor: pointer; }
.bw-weather__day { flex: .75; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: max(12px, calc(15 * var(--u))); white-space: nowrap; }
.bw-weather__day svg { width: calc(40 * var(--u)); height: calc(40 * var(--u)); }
.bw-weather__icon { position: absolute; top: 0; left: calc(60 * var(--u)); width: calc(84 * var(--u)); height: calc(84 * var(--u)); filter: drop-shadow(0 3px 3px rgba(0,0,0,.5)); }
/* rss: orange header 52px, white rows; mail: blue header, the count in a white squircle; white rows, two lines each */
.bw--rss .bw-in, .bw--mail .bw-in, .bw--stackmail .bw-in { filter: drop-shadow(0 2px 3px rgba(0,0,0,.5)); }
.bw-rss { display: flex; flex-direction: column; }
.bw-rss__head { flex: none; display: flex; align-items: center; height: 52px; padding: 0 4px 0 14px; --bw-c: 20px; background: linear-gradient(var(--hd-belle-accent-rss-top), var(--hd-belle-accent-rss-bottom)); }
.bw-rss__head span { flex: 1; min-width: 0; display: flex; flex-direction: column; } .bw-rss__head b { font-size: 18px; text-shadow: 0 1px 1px rgba(0,0,0,.4); } .bw-rss__head small { font-size: 13px; opacity: .9; }
.bw-rss__head b, .bw-rss__head small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bw-rss__body { flex: 1; min-height: 0; display: flex; flex-direction: column; padding-bottom: 4px; --bw-c: 20px; background: linear-gradient(var(--hd-belle-paper-top), #E9E9EB); color: var(--hd-belle-paper-fg); }
.bw-rss__row { flex: none; min-height: 52px; padding: 8px 0; box-sizing: border-box; display: flex; align-items: center; gap: 12px; margin: 0 14px; font-size: 15px; }
.bw-rss__row span { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.bw-dot.read { visibility: hidden; }
/* the list widgets scroll (agenda, mail, news feeds): a thin scrollbar, hidden until the pointer is over the list, the
   list has the keyboard focus, or it is scrolling (then a second more) - user 2026-11-19 */
.bw-scroll { overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: transparent transparent; }
.bw-scroll:hover, .bw-scroll:focus-visible, .bw-scroll.is-scrolling { scrollbar-color: rgba(128,128,133,.5) transparent; }
.bw-scroll::-webkit-scrollbar { width: 3px; } .bw-scroll::-webkit-scrollbar-thumb { background: transparent; border-radius: 2px; }
.bw-scroll:hover::-webkit-scrollbar-thumb, .bw-scroll:focus-visible::-webkit-scrollbar-thumb, .bw-scroll.is-scrolling::-webkit-scrollbar-thumb { background: rgba(128,128,133,.5); }
.bw-mail { display: flex; flex-direction: column; }
.bw-mail__head { flex: none; position: relative; display: flex; align-items: center; justify-content: center; height: 40px; padding: 0 44px; --bw-c: 20px; background: linear-gradient(var(--hd-belle-accent-mail-top), var(--hd-belle-accent-mail-bottom)); font-size: 18px; text-shadow: 0 1px 1px rgba(0,0,0,.5); }
.bw-mail__head > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bw--editing .bw-mail__count { right: 20px; }
.bw-mail__count { position: absolute; right: 6px; display: grid; place-items: center; width: 32px; height: 32px; background: linear-gradient(#fff, #D6E6F2); color: #0E5E9E; font-size: 15px; text-shadow: none; }
.bw-mail__body { flex: 1; min-height: 0; --bw-c: 20px; background: linear-gradient(var(--hd-belle-paper-top), #E9E9EB); color: var(--hd-belle-paper-fg); }
.bw-rss__refresh { color: inherit; }
.bw-mail__none { margin: 8px 10px; opacity: .7; }
.bw-mail__row { display: flex; align-items: center; gap: 9px; height: 58px; padding: 0 12px 0 10px; box-sizing: border-box; } .bw-mail__row + .bw-mail__row { border-top: 1px solid var(--hd-belle-paper-rule); }
.bw-mail__row span { flex: 1; min-width: 0; display: flex; flex-direction: column; } .bw-mail__row b, .bw-mail__row small { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.bw-mail__row b { font-size: 16px; } .bw-mail__row small { font-size: 14px; color: var(--hd-belle-paper-fg-secondary); } .bw-mail__row time { align-self: flex-start; margin-top: 9px; font-size: 14px; color: var(--hd-belle-accent-mail-text); }
.bw-mail__dot { flex: none; width: 9px; height: 9px; background: linear-gradient(var(--hd-belle-accent-mail-top), var(--hd-belle-accent-mail-text)); } .bw-mail__dot.read { visibility: hidden; } .bw-rss__row + .bw-rss__row { border-top: 1px solid var(--hd-belle-paper-rule); }
.bw-dot { flex: none; width: 10px; height: 10px; background: linear-gradient(#F79A3A, #D9560C); }
/* the music placeholders: blue tile, a dark note */
.bw-music__art--empty, .bw-mlarge__art--empty { background: radial-gradient(circle at 50% 40%, var(--hd-belle-placeholder-art-top), var(--hd-belle-placeholder-art-mid) 70%, var(--hd-belle-placeholder-art-bottom)); color: #050508; }
/* large music: art half the width centred, rising above the tray (tray starts at ~2/3 of the art) */
.bw-mlarge { position: relative; display: flex; flex-direction: column; align-items: center; }
.bw .bw-mlarge__tray { position: absolute; left: 0; right: 0; bottom: 0; height: 52%; --hd-sqf-h: 28px; --hd-sqf-edge: #000;
  --hd-sqf-fill: linear-gradient(rgba(255,255,255,.25) 0 1px, transparent 1px), linear-gradient(#3C3C40, #18181A 18%, #0B0B0C 60%, #1A1A1C); }
.bw-mlarge__art { position: relative; flex: none; width: min(52cqw, 100cqh - 84px); aspect-ratio: 1; box-shadow: 0 2px 6px rgba(0,0,0,.6); }
.bw-mlarge__art--empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; font-size: max(12px, calc(15 * var(--u))); cursor: pointer; }
.bw-mlarge__art--empty span { color: #fff; } .bw-mlarge__art--empty svg { width: 46%; height: auto; filter: drop-shadow(0 1px 1px rgba(255,255,255,.5)); }
.bw-mlarge__t { position: relative; display: flex; gap: 10px; align-items: baseline; max-width: 100%; margin-top: 4px; font-size: 14px; color: #fff; white-space: nowrap; } .bw-mlarge__t u { color: var(--hd-belle-accent-link); font-size: 13px; }
.bw-mlarge__t b { overflow: hidden; text-overflow: ellipsis; }
.bw-mlarge__ctl { position: relative; margin-top: auto; margin-bottom: 7px; display: flex; align-items: center; gap: 12px; color: #fff; } .bw-mlarge__ctl .is-dim { opacity: .55; }
/* small music: panel below a 10px lip so the art can rise above it; groove = recessed dark channel */
.bw-music { position: relative; display: flex; align-items: flex-end; gap: 12px; padding: 0 10px 10px; }
.bw .bw-music__panel { position: absolute; left: 0; right: 0; bottom: 0; top: 10px; --hd-sqf-h: 24px; --hd-sqf-edge: #000;
  --hd-sqf-fill: linear-gradient(rgba(255,255,255,.25) 0 1px, transparent 1px), linear-gradient(#3C3C40, #18181A 22%, #0B0B0C 70%, #1A1A1C); }
.bw-music__art { position: relative; flex: none; align-self: flex-start; width: min(100cqh - 31px, 40cqw, 100cqw - 176px); aspect-ratio: 1; display: grid; place-items: center; box-shadow: 0 2px 6px rgba(0,0,0,.6); } /* album art as is: square */
.bw-music__art svg { width: 43%; height: 43%; }
.bw-music__side { position: relative; flex: 1; min-width: 0; align-self: stretch; padding-top: 10px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; }
.bw-music__title { max-width: 100%; font-size: 14px; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .bw-music__out { margin-top: -3px; font-size: 12px; color: var(--hd-belle-accent-link); }
.bw-music__ctl .is-dim { opacity: .55; }
.bw-music__ctl { flex: none; display: flex; align-items: center; justify-content: space-around; width: 100%; height: 46px; padding: 0 6px; box-sizing: border-box; --bw-c: 24px; background: linear-gradient(#050506, #141416); box-shadow: inset 0 2px 4px rgba(0,0,0,.9); color: #fff; }
/* modern */
.bw-mclock { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 8px; white-space: nowrap; }
.bw-mclock, .bw-manalog { text-shadow: 0 1px 3px rgba(0,0,0,.6); }
.bw-mclock__t { font: 300 clamp(32px, min(16.1cqw, 33.4cqh), 112px)/1 var(--hd-font-family-light); } .bw-mclock .bw-sec { margin-top: 2px; font-size: max(13px, calc(15 * var(--u))); }
.bw-short { display: none; }
@container (max-width: 300px) { .bw-long { display: none; } .bw-short { display: inline; } }
.bw-manalog { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 8px; }
.bw-mdial { position: relative; flex: none; width: min(100cqw - 16px, 100cqh - 40px); aspect-ratio: 1; background: rgba(20,20,20,.9); box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.25); }
.bw-mdial .bw-marks { inset: 0; width: 100%; height: 100%; }
.bw-manalog__d { font-size: 13px; white-space: nowrap; }
.bw-mlist { display: flex; flex-direction: column; padding: 8px 14px; }
.bw-mlist__head { flex: none; display: flex; align-items: center; gap: 8px; padding-bottom: 4px; border-bottom: 1px solid rgba(255,255,255,.2); font-size: 12px; color: var(--hd-belle-panel-fg-secondary); }
.bw-mlist__body { flex: 1; min-height: 0; }
.bw-mlist__row { height: 44px; display: flex; flex-direction: column; justify-content: center; font-size: 14px; } .bw-mlist__row small { font-size: 12px; color: var(--hd-belle-panel-fg-secondary); }
.bw-mlist__row span, .bw-mlist__row small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bw-mmusic { --bw-mm-art: 64px; display: flex; align-items: center; gap: 12px; padding: 10px; }
.bw-mmusic__art { flex: none; width: var(--bw-mm-art); height: var(--bw-mm-art); }
.bw-mmusic__ph { flex: none; color: rgba(255,255,255,.7); }
.bw-mmusic__side { flex: 1; display: flex; flex-direction: column; min-width: 0; } .bw-mmusic__t { font-size: 15px; }
.bw-mmusic__t, .bw-mmusic__a { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .bw-mmusic__a { font-size: 12px; }
.bw-mmusic__ctl { display: flex; justify-content: space-around; align-items: center; height: 44px; margin-top: 4px; }
.bw-mmusic__ctl .bw-hit:disabled { opacity: .55; }
@container (max-width: 250px) { .bw-mmusic { --bw-mm-art: 48px; flex-direction: column; justify-content: center; gap: 4px; } .bw-mmusic__side { flex: none; width: 100%; align-items: center; } .bw-mmusic__a { display: none; } .bw-mmusic__ctl { width: 100%; margin-top: 0; } }
.bw-mweather { display: flex; align-items: center; gap: 14px; padding: 0 16px; white-space: nowrap; }
.bw-mweather__i { flex: none; width: 56px; height: 56px; }
.bw-mweather__p { flex: 1; min-width: 0; display: flex; flex-direction: column; font-size: 17px; } .bw-mweather__p small { font-size: 13px; }
.bw-mweather__p > * { overflow: hidden; text-overflow: ellipsis; } .bw-mweather__p [role=button] { cursor: pointer; }
.bw-mweather__t { flex: none; font: 300 44px/1 var(--hd-font-family-light); }
@container (max-width: 250px) { .bw-mweather { gap: 8px; padding: 0 12px; } .bw-mweather__i { display: none; } .bw-mweather__t { font-size: 36px; } }
.bw-mshort { --bw-ms-tile: min(40px, (100cqw - 12px) / 4 - 10px); display: flex; padding: 6px; }
.bw-slot { flex: 1; min-width: 0; margin: 3px; display: flex; flex-direction: column; align-items: center; justify-content: center; --bw-c: 16px; background: rgba(255,255,255,.08); font-size: 11px; }
.bw-slot > span:last-child { max-width: 100%; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bw-slot__add { opacity: .6; }
@container (max-width: 300px) { .bw-slot > span:last-child { display: none; } }
/* edit chrome (WidgetsPage.kt): outline, ✕ on the top right corner, resize handles on the other three; 44px to touch,
   centred on the corners so they cover no content */
.bw-chrome { position: absolute; inset: 0; z-index: 2; pointer-events: none; }
.bw-outline { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; fill: none; stroke: var(--hd-color-accent-default); stroke-width: 2; }
.bw-close { position: absolute; top: -22px; right: -22px; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; background: none; cursor: pointer; pointer-events: auto; }
.bw-close:focus-visible, .bw-handle:focus-visible { outline: 2px solid var(--hd-color-accent-default); }
.bw-handle { position: absolute; display: grid; place-items: center; width: 44px; height: 44px; pointer-events: auto; touch-action: none; cursor: nwse-resize; }
/* inside the widget's own corners: in the 12px gaps they sat under a neighbour's ✕ (content is inert while editing) */
.bw-handle--br { right: -6px; bottom: -6px; } .bw-handle--bl { left: -6px; bottom: -6px; cursor: nesw-resize; } .bw-handle--tl { left: -6px; top: -6px; }
.bw-handle i { position: relative; width: 22px; height: 22px; background: #fff; }
.bw-handle i::after { content: ''; position: absolute; inset: 2px; background: var(--hd-color-accent-default); -webkit-mask: var(--hd-squircle-mask) center / 100% 100% no-repeat; mask: var(--hd-squircle-mask) center / 100% 100% no-repeat; }
</style>
