<script setup lang="ts">
/**
 * Etesian settings → Gestures (2026-11-25): the home screen as a deck of cards, with the four edge swipes as hooks
 * around it. Drag cards between the deck, the hooks and the tray; drag actions onto hooks; tap a card for Move to….
 * On touch a card is picked up by holding it (as on the N9), so a plain swipe scrolls the row. Each section has an N9
 * info button; its guide shows once as a bubble. Rules: gestureDeck.ts.
 */
import { computed, onBeforeUnmount, ref } from 'vue';
import HdInfoButton from '../../components/HdInfoButton.vue';
import {
  ACTIONS, CARDS, HOOKS, canDrop, drop, missing, n9Deck, onDeck, placed, removeAction,
  type ActionId, type Card, type CardType, type Deck, type Drag, type HookId, type Zone,
} from './gestureDeck';

const props = withDefaults(defineProps<{ modelValue?: Deck; guides?: boolean }>(), { guides: true });
const emit = defineEmits<{ 'update:modelValue': [d: Deck]; info: [section: string] }>();

const deck = ref<Deck>(props.modelValue ?? n9Deck());
const history = ref<Deck[]>([]);
const set = (d: Deck) => { history.value.push(deck.value); deck.value = d; emit('update:modelValue', d); };
const miss = computed(() => missing(deck.value));
const tray = computed(() => (Object.keys(CARDS) as CardType[]).filter((t) => CARDS[t].multi || !placed(deck.value, t)));

/* Card drawings: a 60 × 90 page, black, as each page looks. */
const ICON = ['#0082c9', '#e36f1e', '#3b8c5a', '#8a5ad6', '#c23b5a', '#d6a21e', '#2aa7a0', '#6c7a89'];
const SQ = (x: number, y: number, s: number, c: string) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * 0.3}" fill="${c}"/>`;
const L = (x: number, y: number, w: number, c = '#8c8c8c', h = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${c}"/>`;
const DRAW: Record<CardType | 'status', (v: number) => string> = {
  apps: () => { let s = ''; for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) s += SQ(5 + c * 13.2, 8 + r * 15.5, 9.5, ICON[(r * 4 + c * 3) % 8]!); return s; },
  tasks: () => [[4, 6], [31, 6], [4, 48], [31, 48]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="25" height="38" rx="3" fill="#1c1c1e" stroke="#5a5a5a" stroke-width=".6"/>`
    + L(x! + 3, y! + 4, 12, '#fff', 1.6) + L(x! + 3, y! + 9, 19, '#555', 1.2) + L(x! + 3, y! + 13, 15, '#555', 1.2) + SQ(x! + 3, y! + 28, 7, ICON[i + 1]!)).join(''),
  events: () => { let s = L(5, 6, 26, '#fff', 3); for (let i = 0; i < 6; i++) { const y = 16 + i * 12.5; s += SQ(5, y, 8, ICON[(i * 3) % 8]!) + L(16, y + 1, 30, '#fff', 1.8) + L(16, y + 5, 22); } return s; },
  widgets: (v) => ([
    [[4, 6, 52, 24, '#1c3a5c'], [4, 34, 24, 24, '#3a2a52'], [32, 34, 24, 24, '#1e4a3a'], [4, 62, 52, 22, '#4a2e1c']],
    [[4, 6, 24, 30, '#3a2a52'], [32, 6, 24, 30, '#1c3a5c'], [4, 40, 52, 44, '#1e4a3a']],
    [[4, 6, 52, 40, '#4a2e1c'], [4, 50, 52, 34, '#1c3a5c']],
  ][v % 3] as [number, number, number, number, string][]).map(([x, y, w, h, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c}"/>` + L(x + 4, y + 5, w * 0.4, '#fff', 1.6)).join(''),
  glance: () => { let s = L(5, 6, 30, '#fff', 3); for (let i = 0; i < 3; i++) { const y = 16 + i * 24; s += `<rect x="5" y="${y}" width="18" height="18" rx="2" fill="${ICON[i * 2 + 1]}"/>` + L(26, y + 2, 28, '#fff', 1.8) + L(26, y + 7, 24) + L(26, y + 11, 18); } return s; },
  status: () => {
    let s = '<rect width="60" height="52" fill="#1c1c1e"/>' + L(5, 5, 18, '#fff', 2) + L(42, 5, 13, '#aaa', 2);
    for (let i = 0; i < 4; i++) s += `<circle cx="${10 + i * 13.3}" cy="18" r="4.5" fill="${i < 2 ? '#00a5e5' : '#3a3a3c'}"/>`;
    return s + L(5, 30, 50, '#3a3a3c', 3) + L(5, 30, 32, '#00a5e5', 3) + L(5, 40, 50, '#3a3a3c', 3) + L(5, 40, 20, '#00a5e5', 3);
  },
};
const art = (t: CardType | 'status', v = 0) => `<svg viewBox="0 0 60 90" aria-hidden="true">${DRAW[t](v)}</svg>`;
const name = (c: { type: CardType; variant: number }) => CARDS[c.type].name + (c.type === 'widgets' ? ` ${c.variant + 1}` : '');

/* Guides: the N9 i per section; shown once as a bubble. */
const GUIDES: Record<string, string> = {
  deck: 'Left to right is the order you swipe through on the home screen; it loops from two cards up. Each hook is a swipe from that edge; an empty one keeps the N9 behaviour.',
  cards: 'Drop on the deck to add a home page; drop on a hook to make a page that swipe opens like an app, never in the task list. Widgets can be added as often as you like.',
  actions: "They run at the end of the swipe and don't change where you land. Status menu is a page and an action in one, top only.",
};
const open = ref<Record<string, boolean>>(props.guides ? { deck: true, cards: true, actions: true } : {});
const info = (k: string) => { open.value[k] = !open.value[k]; emit('info', k); };

/* Drag and drop. Mouse: straight away. Touch: hold 280 ms, then drag; a swipe before that scrolls. */
type Live = { drag: Drag; el: HTMLElement; x: number; y: number; held: boolean; ghost?: HTMLElement; timer?: number };
let live: Live | null = null;
const over = ref<{ zone: Zone; ok: boolean } | null>(null);
const zoneAt = (x: number, y: number): Zone | null => {
  const n = document.elementFromPoint(x, y)?.closest('[data-zone]') as HTMLElement | null;
  return (n?.dataset.zone as Zone) ?? null;
};
function start(e: PointerEvent, drag: Drag) {
  if (e.button > 0 || (e.target as HTMLElement).closest('button')) return;
  const touch = e.pointerType !== 'mouse';
  if (!touch) e.preventDefault();
  const el = e.currentTarget as HTMLElement;
  live = { drag, el, x: e.clientX, y: e.clientY, held: !touch };
  if (touch) live.timer = window.setTimeout(() => { if (live?.el === el) { live.held = true; el.classList.add('is-lifted'); navigator.vibrate?.(15); } }, 280);
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up, { once: true });
  window.addEventListener('pointercancel', cancel, { once: true });
}
function cancel() {
  if (!live) return; clearTimeout(live.timer); live.ghost?.remove(); live.el.classList.remove('is-lifted'); live = null; over.value = null;
  window.removeEventListener('pointermove', move);
}
const noScroll = (e: TouchEvent) => { if (live?.held) e.preventDefault(); };
window.addEventListener('touchmove', noScroll, { passive: false });
onBeforeUnmount(() => window.removeEventListener('touchmove', noScroll));
function move(e: PointerEvent) {
  if (!live) return;
  const far = Math.hypot(e.clientX - live.x, e.clientY - live.y);
  if (!live.held) { if (far > 8) cancel(); return; }
  if (!live.ghost) { if (far < 6) return; live.ghost = live.el.cloneNode(true) as HTMLElement; live.ghost.classList.add('gd-ghost'); document.body.append(live.ghost); live.el.classList.add('is-lifted'); }
  live.ghost.style.left = `${e.clientX - 30}px`; live.ghost.style.top = `${e.clientY - 40}px`;
  const z = zoneAt(e.clientX, e.clientY);
  over.value = z ? { zone: z, ok: canDrop(deck.value, live.drag, z) } : null;
}
function up(e: PointerEvent) {
  window.removeEventListener('pointermove', move); window.removeEventListener('pointercancel', cancel);
  const l = live; live = null; over.value = null; if (!l) return; clearTimeout(l.timer);
  l.el.classList.remove('is-lifted');
  if (!l.ghost) { if (l.drag.kind === 'card') menuFor.value = l.drag; return; }
  l.ghost.remove();
  const z = zoneAt(e.clientX, e.clientY);
  if (!z || !canDrop(deck.value, l.drag, z)) return;
  let at: number | undefined;
  if (z === 'deck') {
    const cs = [...document.querySelectorAll<HTMLElement>('.gd-deck .gd-card:not(.is-lifted)')];
    at = cs.findIndex((c) => { const r = c.getBoundingClientRect(); return e.clientX < r.left + r.width / 2; });
    if (at < 0) at = cs.length;
  }
  set(drop(deck.value, l.drag, z, at));
}

/* Move to… */
const menuFor = ref<Drag | null>(null);
const TARGETS: [Zone, string][] = [['deck', 'Home screen'], ['hook:top', 'Swipe from top'], ['hook:bottom', 'Swipe from bottom'], ['hook:left', 'Swipe from left'], ['hook:right', 'Swipe from right'], ['tray', 'Take out']];
const moveTo = (z: Zone) => { const d = menuFor.value; menuFor.value = null; if (d && canDrop(deck.value, d, z)) set(drop(deck.value, d, z)); };

const unset = (h: HookId, a: ActionId) => { if (!miss.value.length) set(removeAction(deck.value, h, a)); };
const clearStatus = () => set(removeAction(deck.value, 'top', 'status'));
const undo = () => { const p = history.value.pop(); if (p) { deck.value = p; emit('update:modelValue', p); } };
const reset = () => set(n9Deck());
const hookEmpty = (h: HookId) => !deck.value.hooks[h].card && !deck.value.hooks[h].actions.length;
const zoneClass = (z: Zone) => (over.value?.zone === z ? (over.value.ok ? 'is-over' : 'is-deny') : '');
const cardOnly = (c: Card) => !onDeck(deck.value, c);
defineExpose({ deck, undo, reset });
</script>

<template>
  <div class="gd" :class="{ 'is-locked': miss.length }">
    <h2 class="gd-h">Home screen and swipes<HdInfoButton label="About home screen and swipes" @click="info('deck')" /></h2>
    <p v-if="open.deck" class="gd-bubble">{{ GUIDES.deck }}<button type="button" @click="open.deck = false">Got it</button></p>
    <div class="gd-board">
      <div v-for="h in HOOKS" :key="h" class="gd-hook" :class="['gd-hook--' + h, { 'is-empty': hookEmpty(h) }, zoneClass(('hook:' + h) as Zone)]" :data-zone="'hook:' + h">
        <div class="gd-lbl"><b>{{ { top: '↓', left: '→', right: '←', bottom: '↑' }[h] }}</b> {{ { top: 'From top', left: 'Left', right: 'Right', bottom: 'From bottom' }[h] }}<span v-if="hookEmpty(h)"> · N9</span></div>
        <div v-if="!hookEmpty(h)" class="gd-slots">
          <template v-if="deck.hooks[h].actions.includes('status')">
            <div class="gd-card gd-card--mini"><span class="gd-art" v-html="art('status')" /><span class="gd-nm">Status menu</span></div>
            <span class="gd-chip gd-chip--combo">Status menu <button type="button" aria-label="Remove Status menu" @click="clearStatus">×</button></span>
          </template>
          <template v-else>
            <div v-if="deck.hooks[h].card" class="gd-card gd-card--mini" :class="{ 'is-only': cardOnly(deck.hooks[h].card!), 'is-req': CARDS[deck.hooks[h].card!.type].required }"
              tabindex="0" role="button" :aria-label="name(deck.hooks[h].card!)"
              @pointerdown="start($event, { kind: 'card', type: deck.hooks[h].card!.type, from: ('hook:' + h) as Zone & `hook:${HookId}` })"
              @keydown.enter.prevent="menuFor = { kind: 'card', type: deck.hooks[h].card!.type, from: ('hook:' + h) as `hook:${HookId}` }">
              <span class="gd-art" v-html="art(deck.hooks[h].card!.type, deck.hooks[h].card!.variant)" /><span class="gd-nm">{{ name(deck.hooks[h].card!) }}</span>
            </div>
            <span v-for="a in deck.hooks[h].actions" :key="a" class="gd-chip">{{ ACTIONS[a].name }} <button type="button" :aria-label="'Remove ' + ACTIONS[a].name" @click="unset(h, a)">×</button></span>
          </template>
        </div>
      </div>
      <div class="gd-deck" :class="zoneClass('deck')" data-zone="deck">
        <div v-for="(c, i) in deck.cards" :key="c.id" class="gd-card" :class="{ 'is-req': CARDS[c.type].required }" tabindex="0" role="button" :aria-label="name(c)"
          @pointerdown="start($event, { kind: 'card', type: c.type, from: 'deck', index: i })" @keydown.enter.prevent="menuFor = { kind: 'card', type: c.type, from: 'deck', index: i }">
          <span class="gd-art" v-html="art(c.type, c.variant)" /><span class="gd-nm">{{ name(c) }}</span>
        </div>
        <span class="gd-loop">{{ deck.cards.length > 1 ? '↺ loops' : '' }}</span>
      </div>
    </div>

    <h2 class="gd-h">Cards<HdInfoButton label="About cards" @click="info('cards')" /></h2>
    <p v-if="open.cards" class="gd-bubble">{{ GUIDES.cards }}<button type="button" @click="open.cards = false">Got it</button></p>
    <div class="gd-tray" :class="zoneClass('tray')" data-zone="tray">
      <div v-for="t in tray" :key="t" class="gd-card" :class="{ 'is-req': CARDS[t].required, 'is-need': miss.includes(t) }" tabindex="0" role="button" :aria-label="CARDS[t].name"
        @pointerdown="start($event, { kind: 'card', type: t, from: 'tray' })" @keydown.enter.prevent="menuFor = { kind: 'card', type: t, from: 'tray' }">
        <span class="gd-art" v-html="art(t)" /><span class="gd-nm">{{ CARDS[t].name }}</span>
      </div>
    </div>

    <h2 class="gd-h">Actions<HdInfoButton label="About actions" @click="info('actions')" /></h2>
    <p v-if="open.actions" class="gd-bubble">{{ GUIDES.actions }}<button type="button" @click="open.actions = false">Got it</button></p>
    <div class="gd-actions">
      <span v-for="(a, id) in ACTIONS" :key="id" class="gd-chip" :class="{ 'gd-chip--combo': id === 'status' }" @pointerdown="start($event, { kind: 'action', action: id })">{{ a.name }}</span>
    </div>

    <p v-if="miss.length" class="gd-warn" role="alert">Place {{ miss.map((t) => CARDS[t].name).join(' and ') }} on the home screen or a swipe.</p>
    <div class="gd-btns"><button type="button" class="gd-btn" :disabled="!history.length" @click="undo">Undo</button><button type="button" class="gd-btn" @click="reset">Back to N9 defaults</button></div>

    <div v-if="menuFor" class="gd-sheet" role="dialog" aria-label="Move to">
      <h3>Move {{ menuFor.kind === 'card' ? CARDS[menuFor.type].name : '' }} to…</h3>
      <button v-for="[z, l] in TARGETS" :key="z" type="button" :disabled="!canDrop(deck, menuFor, z) || (menuFor.kind === 'card' && menuFor.from === z)" @click="moveTo(z)">{{ l }}</button>
      <button type="button" @click="menuFor = null">Cancel</button>
    </div>
  </div>
</template>

<style>
.gd { --gd-line: #3a3b3e; --gd-dim: #8c8c8c; --gd-accent: #00a5e5; --gd-warn: #ff6b5e; --gd-act: #ffd27a;
  background: #000; color: #fff; font-family: var(--hd-font-family-base); padding: 12px 16px 20px; position: relative; }
.gd-h { display: flex; align-items: center; gap: 10px; font: 300 24px/1.2 var(--hd-font-family-light); margin: 16px 0 8px; padding-bottom: 8px; border-bottom: 1px solid #5a5a5a; }
.gd-h .hd-info-button { margin-left: auto; }
.gd-bubble { position: relative; background: #1c2a33; color: #cfe9f5; border: 1px solid #00a5e555; border-radius: 12px; padding: 10px 12px; font-size: 13px; margin: 0 0 10px; display: flex; gap: 12px; align-items: flex-start; }
.gd-bubble button { all: unset; cursor: pointer; color: var(--gd-accent); white-space: nowrap; font-weight: 500; margin-left: auto; }
.gd-board { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 8px; background: #111214; border-radius: 18px; padding: 10px; }
.gd-hook { border: 1.5px dashed var(--gd-line); border-radius: 14px; padding: 8px; display: flex; flex-direction: column; gap: 6px; align-items: center; min-height: 110px; }
.gd-hook--top { grid-column: 2; grid-row: 1; } .gd-hook--bottom { grid-column: 2; grid-row: 3; }
.gd-hook--left { grid-column: 1; grid-row: 2; } .gd-hook--right { grid-column: 3; grid-row: 2; }
.gd-hook.is-empty { min-height: 0; padding: 4px 8px; justify-content: center; }
.gd-hook--left.is-empty .gd-lbl, .gd-hook--right.is-empty .gd-lbl { writing-mode: vertical-rl; }
.gd-lbl { font-size: 11px; color: var(--gd-dim); letter-spacing: .06em; text-transform: uppercase; } .gd-lbl b { color: var(--gd-accent); }
.gd-slots { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; align-items: center; }
.gd-deck { grid-column: 2; grid-row: 2; display: flex; gap: 2px; justify-content: safe center; overflow-x: auto; padding: 10px 4px 22px; border: 1.5px solid var(--gd-line); border-radius: 14px; position: relative; min-height: 170px; }
.gd-loop { position: absolute; left: 0; right: 0; bottom: 4px; font-size: 10px; color: #555; text-align: center; }
.gd-tray { display: flex; gap: 2px; overflow-x: auto; padding: 8px 4px; border: 1.5px dashed var(--gd-line); border-radius: 14px; min-height: 150px; }
.gd .is-over { border-color: var(--gd-accent); background: #00a5e512; } .gd .is-deny { border-color: var(--gd-warn); background: #ff6b5e14; }
.gd-card { flex: none; width: 78px; display: flex; flex-direction: column; align-items: center; gap: 5px; cursor: grab; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; touch-action: pan-x pan-y; }
.gd-art svg { display: block; width: 78px; height: 118px; border-radius: 11px; background: #000; border: 1px solid #4a4b4f; }
.gd-nm { font-size: 11px; color: #ddd; text-align: center; line-height: 1.15; }
.gd-card.is-req .gd-nm::before { content: '● '; color: var(--gd-warn); font-size: 8px; vertical-align: 1px; }
.gd-card.is-only svg { border-style: dashed; border-color: var(--gd-accent); }
.gd-card.is-need svg { box-shadow: 0 0 0 3px var(--gd-warn); }
.gd-card--mini { width: 52px; } .gd-card--mini svg { width: 52px; height: 78px; border-radius: 8px; } .gd-card--mini .gd-nm { font-size: 9px; }
.gd-card.is-lifted { opacity: .25; }
.gd-ghost { position: fixed; pointer-events: none; z-index: 50; transform: rotate(-4deg) scale(1.06); filter: drop-shadow(0 12px 20px #000); opacity: 1 !important; }
.gd-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.gd-chip { font-size: 11px; padding: 3px 9px; border-radius: 99px; background: #26272a; border: 1px solid #47484c; color: var(--gd-act); cursor: grab; user-select: none; touch-action: pan-x pan-y; white-space: nowrap; }
.gd-chip--combo { color: #fff; background: #3a3b40; }
.gd-chip button { all: unset; cursor: pointer; margin-left: 4px; color: var(--gd-dim); }
.gd.is-locked .gd-tray .gd-card:not(.is-need), .gd.is-locked .gd-actions { opacity: .35; }
.gd-warn { margin: 14px 0 0; border-radius: 12px; padding: 10px 14px; font-size: 14px; background: #ff6b5e18; color: #ffb3ab; border: 1px solid #ff6b5e55; }
.gd-btns { display: flex; gap: 8px; margin-top: 12px; }
.gd-btn { font: inherit; color: #fff; background: linear-gradient(#3a3a3c, #1a1a1c); border: 0; border-radius: 99px; padding: 8px 18px; cursor: pointer; }
.gd-btn:disabled { opacity: .4; cursor: default; }
.gd-sheet { position: absolute; left: 0; right: 0; bottom: 0; background: #1c1c1e; border-radius: 18px 18px 0 0; padding: 14px 16px 16px; z-index: 10; }
.gd-sheet h3 { font: 300 20px var(--hd-font-family-light); margin: 0 0 8px; }
.gd-sheet button { display: block; width: 100%; text-align: left; font: inherit; color: #fff; background: none; border: 0; border-top: 1px solid #333; padding: 12px 4px; cursor: pointer; }
.gd-sheet button:disabled { color: #555; cursor: default; }
.gd :focus-visible { outline: 2px solid var(--gd-accent); outline-offset: 2px; }
</style>
