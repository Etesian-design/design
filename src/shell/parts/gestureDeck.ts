/* The gesture deck (Etesian settings → Gestures, 2026-11-25): the home screen's pages as an ordered deck of cards, and
 * four edge hooks (top, left, right, bottom), each with at most one card and any actions. The rules, as settled with the
 * owner:
 * - A fresh phone is the N9: Events, Applications, Task list on the deck; Close app on the top hook; nothing else.
 * - An empty hook does what the N9 does: from an app, every edge lands on the task list (the top also closes it).
 * - A deck card on a hook: from an app it lands there; on the home screen the swipe does nothing.
 * - A card that is not on the deck, on a hook: a page only that swipe opens, like an app but never in the task list.
 * - The same card may sit on several hooks; each widgets card has its own widgets.
 * - Status menu is a page and an action in one, top hook only; it replaces the status-bar tap. Another action dropped
 *   there puts the page back to default; another card dropped there clears the hook.
 * - Actions and shortcuts (2026-11-27). An action runs at the end of the swipe and changes nothing else: it goes with a
 *   card and other actions (Close app). A shortcut replaces the swipe: it answers the finger at once (the status menu
 *   follows it, the others show their icon), letting go back where it began cancels it, and it is alone on its hook.
 *   Dropped on a hook a shortcut clears it; anything dropped on a shortcut's hook replaces it. Back is a shortcut on any
 *   edge (2026-11-26: the N9's are the only gestures, so Android's back swipe is this).
 * - Two and three fingers (2026-11-27) have their own hooks, one finger's until changed; the deck's cards are shared.
 * - Applications and the task list must be on the deck or a hook. While one is not, nothing else may change.
 * - One card does not loop; two or more loop. */

export type CardType = 'events' | 'apps' | 'tasks' | 'widgets' | 'glance';
export type ActionId = 'close' | 'status' | 'back' | 'previous' | 'lock' | 'screenshot' | 'torch' | 'silent' | 'onehand' | 'rotation' | 'media';
export type HookId = 'top' | 'left' | 'right' | 'bottom';
export interface Card { id: string; type: CardType; variant: number }
export interface Hook { card: Card | null; actions: ActionId[] }
export interface Deck { cards: Card[]; hooks: Record<HookId, Hook> }

export const HOOKS: HookId[] = ['top', 'left', 'right', 'bottom'];
export const CARDS: Record<CardType, { name: string; required?: boolean; multi?: boolean }> = {
  events: { name: 'Events' },
  apps: { name: 'Applications', required: true },
  tasks: { name: 'Task list', required: true },
  widgets: { name: 'Widgets', multi: true },
  glance: { name: 'Glance news' },
};
/* Actions (shortcut false) run at the end of the swipe and never change where you land; shortcuts are the swipe itself. */
export const ACTIONS: Record<ActionId, { name: string; topOnly?: boolean; shortcut?: boolean }> = {
  close: { name: 'Close app' },
  status: { name: 'Status menu', topOnly: true, shortcut: true },
  back: { name: 'Back', shortcut: true },
  previous: { name: 'Previous app', shortcut: true },
  lock: { name: 'Lock screen', shortcut: true },
  screenshot: { name: 'Screenshot', shortcut: true },
  torch: { name: 'Torch', shortcut: true },
  silent: { name: 'Silent', shortcut: true },
  onehand: { name: 'Single hand' },
  rotation: { name: 'Rotation lock' },
  media: { name: 'Play / pause' },
};

let uid = 0;
export const card = (type: CardType, variant = 0): Card => ({ id: `c${++uid}`, type, variant });

export function n9Deck(): Deck {
  return {
    cards: [card('events'), card('apps'), card('tasks')],
    hooks: { top: { card: null, actions: ['close'] }, left: { card: null, actions: [] }, right: { card: null, actions: [] }, bottom: { card: null, actions: [] } },
  };
}

export const clone = (d: Deck): Deck => JSON.parse(JSON.stringify(d));
export const onDeck = (d: Deck, c: Card) => d.cards.some((x) => x.id === c.id || (x.type === c.type && !CARDS[c.type].multi));
export const placed = (d: Deck, t: CardType) => d.cards.some((c) => c.type === t) || HOOKS.some((h) => d.hooks[h].card?.type === t);
export const missing = (d: Deck): CardType[] => (['apps', 'tasks'] as CardType[]).filter((t) => !placed(d, t));
export const statusOnTop = (d: Deck) => d.hooks.top.actions.includes('status');
export const loops = (d: Deck) => d.cards.length > 1;
/** What an empty hook does, the N9 way. */
export const n9Default = (_h: HookId) => 'the task list';

export type Zone = 'deck' | 'tray' | `hook:${HookId}`;
export type Drag = { kind: 'card'; type: CardType; from: 'deck' | 'tray' | `hook:${HookId}`; index?: number } | { kind: 'action'; action: ActionId };

/** Whether [drag] may be dropped on [zone]. While a required card is missing, only moving a required card is allowed. */
export function canDrop(d: Deck, drag: Drag, zone: Zone): boolean {
  const miss = missing(d);
  if (miss.length && !(drag.kind === 'card' && (drag.type === 'apps' || drag.type === 'tasks'))) return false;
  if (drag.kind === 'action') {
    if (!zone.startsWith('hook:')) return false;
    const h = zone.slice(5) as HookId;
    if (ACTIONS[drag.action].topOnly && h !== 'top') return false;
    return !d.hooks[h].actions.includes(drag.action);
  }
  if (zone === drag.from && zone !== 'deck') return false;
  if (zone === 'tray') return drag.from !== 'tray';
  if (zone === 'deck') return drag.from === 'deck' || !!CARDS[drag.type].multi || !d.cards.some((c) => c.type === drag.type);
  return true;
}

/** Applies a drop (call canDrop first). [at] is the deck index for a deck drop. Returns the new deck. */
export function drop(prev: Deck, drag: Drag, zone: Zone, at?: number): Deck {
  const d = clone(prev);
  if (drag.kind === 'action') {
    const h = d.hooks[zone.slice(5) as HookId];
    if (ACTIONS[drag.action].shortcut) { h.actions = [drag.action]; h.card = null; }
    else { if (alone(h)) h.actions = []; h.actions.push(drag.action); }
    return d;
  }
  let c: Card;
  if (drag.from === 'deck') c = d.cards.splice(drag.index!, 1)[0]!;
  else if (drag.from.startsWith('hook:')) { const h = d.hooks[drag.from.slice(5) as HookId]; c = h.card!; h.card = null; }
  else c = card(drag.type, drag.type === 'widgets' ? nextWidgets(d) : 0);
  if (zone === 'tray') return d;
  if (zone === 'deck') { d.cards.splice(at ?? d.cards.length, 0, c); return d; }
  const h = d.hooks[zone.slice(5) as HookId];
  if (drag.from === 'deck') { d.cards.splice(drag.index!, 0, c); c = { ...c }; }   // a home page on a hook stays on the deck
  if (alone(h)) h.actions = [];                                                     // a card replaces a shortcut
  h.card = c;
  return d;
}

/** Status menu or Back: an action that is its hook's only content. */
export function alone(h: { actions: ActionId[] }) { return h.actions.some((a) => ACTIONS[a].shortcut); }
export const shortcutOf = (h: Hook): ActionId | undefined => h.actions.find((a) => ACTIONS[a].shortcut);

/* Two and three fingers: their own hooks over the shared cards; one finger's until set. */
export type Fingers = 1 | 2 | 3;
export interface Decks { one: Deck; more: Partial<Record<2 | 3, Record<HookId, Hook>>> }
export const forFingers = (ds: Decks, n: Fingers): Deck =>
  n === 1 || !ds.more[n] ? ds.one : { cards: ds.one.cards, hooks: ds.more[n]! };
export function setForFingers(ds: Decks, n: Fingers, d: Deck): Decks {
  if (n === 1) return { ...ds, one: d };
  return { ...ds, more: { ...ds.more, [n]: d.hooks } };
}

export function removeAction(prev: Deck, h: HookId, a: ActionId): Deck {
  const d = clone(prev);
  d.hooks[h].actions = d.hooks[h].actions.filter((x) => x !== a);
  return d;
}

function nextWidgets(d: Deck) {
  const used = [...d.cards, ...HOOKS.map((h) => d.hooks[h].card).filter(Boolean) as Card[]].filter((c) => c.type === 'widgets').map((c) => c.variant);
  let v = 0; while (used.includes(v)) v++; return v;
}

/** Where a swipe from [h] goes. `where` is 'home' (on a deck page), 'app', or the card type of a swipe-only page open. */
export function swipe(d: Deck, h: HookId, where: 'home' | 'app' | CardType):
  { result: 'nothing' | 'status' | 'deck' | 'page' | 'home' | 'tasks'; card?: Card; closes: boolean } {
  const hook = d.hooks[h];
  const inApp = where !== 'home';
  if (hook.actions.includes('status')) return { result: 'status', closes: false };
  const closes = inApp && hook.actions.includes('close');
  if (hook.card) {
    if (onDeck(d, hook.card)) return inApp ? { result: 'deck', card: hook.card, closes } : { result: 'nothing', closes: false };
    if (where === hook.card.type) return { result: 'home', closes };                // its own swipe again: home, as from any app
    return { result: 'page', card: hook.card, closes };
  }
  if (!inApp) return { result: 'nothing', closes: false };
  return { result: 'tasks', closes };
}
