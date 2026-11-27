import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { n9Deck, canDrop, drop, missing, swipe, removeAction, onDeck, card, loops, alone, shortcutOf, forFingers, setForFingers, ACTIONS } from '../src/shell/parts/gestureDeck';
import XGestureDeck from '../src/shell/parts/XGestureDeck.vue';
import HdInfoButton from '../src/components/HdInfoButton.vue';

const idx = (d: ReturnType<typeof n9Deck>, t: string) => d.cards.findIndex((c) => c.type === t);

describe('gesture deck rules', () => {
  it('a fresh phone is the N9: Events, Applications, Task list; Close app on top', () => {
    const d = n9Deck();
    expect(d.cards.map((c) => c.type)).toEqual(['events', 'apps', 'tasks']);
    expect(d.hooks.top.actions).toEqual(['close']);
    expect(['left', 'right', 'bottom'].every((h) => !d.hooks[h as 'left'].card && !d.hooks[h as 'left'].actions.length)).toBe(true);
    expect(loops(d)).toBe(true);
  });
  it('empty hooks do what the N9 does from an app; nothing on home', () => {
    const d = n9Deck();
    expect(swipe(d, 'top', 'app')).toEqual({ result: 'tasks', closes: true });
    expect(swipe(d, 'left', 'app')).toEqual({ result: 'tasks', closes: false });
    expect(swipe(d, 'bottom', 'home').result).toBe('nothing');
  });
  it('a deck card on a hook lands there from an app and does nothing on home; it stays on the deck', () => {
    let d = n9Deck();
    d = drop(d, { kind: 'card', type: 'apps', from: 'deck', index: idx(d, 'apps') }, 'hook:bottom');
    expect(idx(d, 'apps')).toBe(1);
    expect(swipe(d, 'bottom', 'app')).toMatchObject({ result: 'deck', card: { type: 'apps' } });
    expect(swipe(d, 'bottom', 'home').result).toBe('nothing');
  });
  it('a tray card on a hook is a swipe-only page; its own swipe again goes home', () => {
    let d = drop(n9Deck(), { kind: 'card', type: 'glance', from: 'tray' }, 'hook:left');
    expect(onDeck(d, d.hooks.left.card!)).toBe(false);
    expect(swipe(d, 'left', 'home')).toMatchObject({ result: 'page', card: { type: 'glance' } });
    expect(swipe(d, 'left', 'glance').result).toBe('home');
  });
  it('the same card may sit on several hooks; widgets can be added many times', () => {
    let d = n9Deck();
    d = drop(d, { kind: 'card', type: 'apps', from: 'deck', index: 1 }, 'hook:bottom');
    d = drop(d, { kind: 'card', type: 'apps', from: 'deck', index: 1 }, 'hook:right');
    expect(d.hooks.bottom.card?.type).toBe('apps'); expect(d.hooks.right.card?.type).toBe('apps');
    d = drop(d, { kind: 'card', type: 'widgets', from: 'tray' }, 'deck', 0);
    expect(canDrop(d, { kind: 'card', type: 'widgets', from: 'tray' }, 'deck')).toBe(true);
    d = drop(d, { kind: 'card', type: 'widgets', from: 'tray' }, 'hook:left');
    expect(d.cards[0]!.variant).not.toBe(d.hooks.left.card!.variant);
    expect(canDrop(d, { kind: 'card', type: 'events', from: 'tray' }, 'deck')).toBe(false);
  });
  it('Status menu is top only, takes over the hook; another action puts the page back, another card clears it', () => {
    let d = n9Deck();
    expect(canDrop(d, { kind: 'action', action: 'status' }, 'hook:left')).toBe(false);
    d = drop(d, { kind: 'action', action: 'status' }, 'hook:top');
    expect(d.hooks.top).toEqual({ card: null, actions: ['status'] });
    expect(swipe(d, 'top', 'app').result).toBe('status');
    const a = drop(d, { kind: 'action', action: 'close' }, 'hook:top');
    expect(a.hooks.top).toEqual({ card: null, actions: ['close'] });
    const c = drop(d, { kind: 'card', type: 'glance', from: 'tray' }, 'hook:top');
    expect(c.hooks.top.actions).toEqual([]); expect(c.hooks.top.card?.type).toBe('glance');
  });
  it('Back is alone on its hook, on any edge: it clears the hook, and anything dropped there replaces it', () => {
    for (const e of ['top', 'left', 'right', 'bottom'] as const) {
      let d = drop(n9Deck(), { kind: 'card', type: 'glance', from: 'tray' }, `hook:${e}`);
      d = drop(d, { kind: 'action', action: 'torch' }, `hook:${e}`);
      expect(canDrop(d, { kind: 'action', action: 'back' }, `hook:${e}`)).toBe(true);
      expect(drop(d, { kind: 'action', action: 'back' }, `hook:${e}`).hooks[e]).toEqual({ card: null, actions: ['back'] });
    }
    const d = drop(n9Deck(), { kind: 'action', action: 'back' }, 'hook:right');
    expect(drop(d, { kind: 'action', action: 'torch' }, 'hook:right').hooks.right).toEqual({ card: null, actions: ['torch'] });
    const c = drop(d, { kind: 'card', type: 'glance', from: 'tray' }, 'hook:right');
    expect(c.hooks.right.actions).toEqual([]); expect(c.hooks.right.card?.type).toBe('glance');
    expect(swipe(d, 'right', 'home').result).toBe('nothing');
  });
  it('shortcuts are alone on their hook; actions go with a card and each other (2026-11-27)', () => {
    const shortcuts = Object.entries(ACTIONS).filter(([, a]) => a.shortcut).map(([k]) => k).sort();
    expect(shortcuts).toEqual(['back', 'lock', 'previous', 'screenshot', 'silent', 'status', 'torch']);
    let d = drop(n9Deck(), { kind: 'card', type: 'glance', from: 'tray' }, 'hook:left');
    d = drop(d, { kind: 'action', action: 'media' }, 'hook:left');
    d = drop(d, { kind: 'action', action: 'close' }, 'hook:left');
    expect(d.hooks.left.card?.type).toBe('glance'); expect(d.hooks.left.actions).toEqual(['media', 'close']);
    expect(alone(d.hooks.left)).toBe(false);
    const s = drop(d, { kind: 'action', action: 'silent' }, 'hook:left');
    expect(s.hooks.left).toEqual({ card: null, actions: ['silent'] }); expect(shortcutOf(s.hooks.left)).toBe('silent');
    expect(drop(s, { kind: 'action', action: 'rotation' }, 'hook:left').hooks.left).toEqual({ card: null, actions: ['rotation'] });
  });
  it('two and three fingers have their own hooks over the shared cards, one finger\'s until set', () => {
    const one = n9Deck();
    let ds = { one, more: {} };
    expect(forFingers(ds, 2)).toBe(one);
    const two = drop(one, { kind: 'action', action: 'torch' }, 'hook:left');
    ds = setForFingers(ds, 2, two);
    expect(forFingers(ds, 2).hooks.left.actions).toEqual(['torch']);
    expect(forFingers(ds, 1).hooks.left.actions).toEqual([]);
    expect(forFingers(ds, 3)).toBe(one);
    expect(forFingers(ds, 2).cards).toBe(one.cards);
  });
  it('Close app can go on any hook; without it the top still lands on the task list', () => {
    let d = drop(n9Deck(), { kind: 'action', action: 'close' }, 'hook:left');
    expect(swipe(d, 'left', 'app').closes).toBe(true);
    d = removeAction(d, 'top', 'close');
    expect(swipe(d, 'top', 'app')).toEqual({ result: 'tasks', closes: false });
  });
  it('Applications and Task list must be placed; until then only they can move', () => {
    let d = n9Deck();
    d = drop(d, { kind: 'card', type: 'tasks', from: 'deck', index: 2 }, 'tray');
    expect(missing(d)).toEqual(['tasks']);
    expect(canDrop(d, { kind: 'card', type: 'events', from: 'deck', index: 0 }, 'tray')).toBe(false);
    expect(canDrop(d, { kind: 'action', action: 'torch' }, 'hook:left')).toBe(false);
    expect(canDrop(d, { kind: 'card', type: 'tasks', from: 'tray' }, 'hook:top')).toBe(true);
    d = drop(d, { kind: 'card', type: 'tasks', from: 'tray' }, 'hook:top');
    expect(missing(d)).toEqual([]);
  });
  it('one card does not loop', () => {
    const d = n9Deck(); d.cards = [card('apps')]; d.hooks.top.card = card('tasks');
    expect(loops(d)).toBe(false);
  });
});

describe('gesture deck page', () => {
  it('draws the deck as cards with their names under them, and shrinks empty hooks', () => {
    const w = mount(XGestureDeck, { props: { guides: false } });
    expect(w.findAll('.gd-deck .gd-card .gd-nm').map((n) => n.text())).toEqual(['Events', 'Applications', 'Task list']);
    expect(w.findAll('.gd-deck .gd-card svg').length).toBe(3);
    expect(w.find('.gd-hook--left').classes()).toContain('is-empty');
    expect(w.find('.gd-hook--top').classes()).not.toContain('is-empty');
    expect(w.text()).not.toContain('Left to right is the order');
  });
  it('the guide shows once as a bubble and the N9 info button brings it back', async () => {
    const w = mount(XGestureDeck, { props: { guides: true } });
    expect(w.findAll('.gd-bubble').length).toBe(1);
    await w.find('.gd-bubble button').trigger('click');
    expect(w.findAll('.gd-bubble').length).toBe(0);
    await w.findAll('.hd-info-button')[0]!.trigger('click');
    expect(w.findAll('.gd-bubble').length).toBe(1);
  });
  it('has no title of its own: the finger buttons come first (2026-11-27)', () => {
    const w = mount(XGestureDeck, { props: { guides: false } });
    expect(w.find('.gd-h').exists()).toBe(false);
    expect(w.find('.gd-fingers').text()).toContain('1 finger');
    expect(w.find('.gd-fingers .hd-info-button').exists()).toBe(true);
  });
  it('the palette is Pages | Actions | Shortcuts, one group at a time, each with its line', async () => {
    const w = mount(XGestureDeck, { props: { guides: false } });
    expect(w.find('.gd-tray').exists()).toBe(true); expect(w.find('.gd-actions').exists()).toBe(false);
    expect(w.text()).toContain('Drop on the deck to add a home page');
    (w.vm as unknown as { tab: string }).tab = 'actions'; await nextTick();
    const chips = () => w.findAll('.gd-actions .gd-chip').map((c) => c.text());
    expect(chips()).toContain('Close app'); expect(chips()).not.toContain('Torch');
    expect(w.text()).toContain('Run when the swipe ends');
    (w.vm as unknown as { tab: string }).tab = 'shortcuts'; await nextTick();
    expect(chips()).toContain('Torch'); expect(chips()).toContain('Back'); expect(chips()).not.toContain('Close app');
    expect(w.find('.gd-tray').exists()).toBe(false);
    expect(w.text()).toContain('Replace the swipe');
  });
  it('a shortcut fills its whole hook', () => {
    const d = drop(n9Deck(), { kind: 'action', action: 'torch' }, 'hook:left');
    const w = mount(XGestureDeck, { props: { guides: false, modelValue: d } });
    const s = w.find('.gd-hook--left .gd-shortcut');
    expect(s.exists()).toBe(true); expect(s.text()).toContain('Torch');
    expect(w.find('.gd-hook--left .gd-slots').classes()).toContain('is-alone');
    expect(w.findAll('.gd-hook--left .gd-chip').length).toBe(0);
  });
  it('two fingers: own hooks, the pages fixed, Same as one finger', async () => {
    const w = mount(XGestureDeck, { props: { guides: false, fingers: 2 } });
    const vm = w.vm as unknown as { decks: { one: { hooks: Record<string, { actions: string[] }> } }; deck: { hooks: Record<string, { actions: string[] }> }; reset: () => void };
    expect(w.text()).toContain('here only the swipes change');
    expect(w.find('.gd-deck .gd-card').classes()).toContain('is-fixed');
    expect(w.findAll('.gd-btn').map((b) => b.text())).toContain('Same as one finger');
    await w.findAll('.gd-deck .gd-card')[0]!.trigger('keydown', { key: 'Enter' });
    await w.findAll('.gd-sheet button').find((x) => x.text() === 'Swipe from left')!.trigger('click'); await nextTick();
    expect((vm.deck.hooks.left as unknown as { card: { type: string } }).card.type).toBe('events');   // two fingers' left
    expect(w.findAll('.gd-deck .gd-card').length).toBe(3);                       // the pages stay
    expect((vm.decks.one.hooks.left as unknown as { card: unknown }).card).toBeNull();   // one finger untouched
    vm.reset(); await nextTick();
    expect(w.find('.gd-hook--left').classes()).toContain('is-empty');
  });
  it('Enter on a card opens Move to…, which moves it', async () => {
    const w = mount(XGestureDeck, { props: { guides: false } });
    await w.findAll('.gd-deck .gd-card')[0]!.trigger('keydown', { key: 'Enter' });
    const b = w.findAll('.gd-sheet button').find((x) => x.text() === 'Take out')!;
    await b.trigger('click'); await nextTick();
    expect(w.findAll('.gd-deck .gd-card').length).toBe(2);
    expect(w.findAll('.gd-tray .gd-nm').map((n) => n.text())).toContain('Events');
  });
  it('locks and warns while the task list is out', async () => {
    const w = mount(XGestureDeck, { props: { guides: false } });
    await w.findAll('.gd-deck .gd-card')[2]!.trigger('keydown', { key: 'Enter' });
    await w.findAll('.gd-sheet button').find((x) => x.text() === 'Take out')!.trigger('click');
    expect(w.find('.gd-warn').text()).toBe('Place Task list on the home screen or a swipe.');
    expect(w.find('.gd').classes()).toContain('is-locked');
  });
});

describe('N9 info button', () => {
  it('is a squircle with a bold i and a label', () => {
    const w = mount(HdInfoButton, { props: { label: 'About Flight mode' } });
    expect(w.classes()).toContain('hd-squircle');
    expect(w.text()).toBe('i');
    expect(w.attributes('aria-label')).toBe('About Flight mode');
  });
});
