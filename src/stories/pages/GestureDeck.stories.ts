import type { Meta, StoryObj } from '@storybook/vue3-vite';
import XGestureDeck from '../../shell/parts/XGestureDeck.vue';
import { card, n9Deck, type Deck } from '../../shell/parts/gestureDeck';

/* Etesian settings → Home screen and gestures (2026-11-25, 2026-11-27): the home screen as a deck of cards and the four
 * edge swipes as hooks; 1 | 2 | 3 fingers; the palette as Pages | Actions | Shortcuts tabs. */
const meta: Meta<typeof XGestureDeck> = {
  title: 'OS/Gesture deck',
  component: XGestureDeck,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: { description: { component: 'The deck on Home screen and gestures (no title of its own: the page has it). **Fingers**: 1 | 2 | 3, each with its own hooks; two and three edit only hooks, the pages are one finger\'s. **Deck**: the home pages in swipe order (loops from two cards). **Hooks**: a swipe from each edge; an empty hook keeps the N9 behaviour and shrinks to its label. A deck card on a hook lands there from an app (on home it does nothing); a card from the tray on a hook is a page only that swipe opens, like an app but never in the task list. The palette is **Pages | Actions | Shortcuts**, one group at a time. **Actions** run at the end of the swipe and go with a page; **shortcuts** replace the swipe (they follow the finger, letting go back cancels) and fill their hook alone. Status menu is a shortcut, top only. Applications and Task list must be on the deck or a hook; until they are, nothing else changes. Touch: hold a card to pick it up, swipe to scroll; tap for Move to…. The N9 info button sits at the end of the finger buttons.' } },
  },
};
export default meta;
type S = StoryObj<typeof XGestureDeck>;
const render: S['render'] = (args) => ({ components: { XGestureDeck }, setup: () => ({ args }), template: '<div style="width:400px"><XGestureDeck v-bind="args" /></div>' });

export const N9Defaults: S = { name: 'N9 defaults (first visit)', args: { guides: true }, render };
const custom = (): Deck => {
  const d = n9Deck();
  d.cards.unshift(card('widgets', 0));
  d.hooks.bottom.card = d.cards.find((c) => c.type === 'apps')!;
  d.hooks.left.card = card('glance');
  d.hooks.top = { card: null, actions: ['status'] };
  d.hooks.right.actions = ['close'];
  return d;
};
export const Customised: S = { name: 'Customised', args: { guides: false, modelValue: custom() }, render };
const broken = (): Deck => { const d = n9Deck(); d.cards = d.cards.filter((c) => c.type !== 'tasks'); return d; };
export const TaskListMissing: S = { name: 'Task list taken out (locked)', args: { guides: false, modelValue: broken() }, render };
const shortcuts = (): Deck => { const d = n9Deck(); d.hooks.left = { card: null, actions: ['torch'] }; d.hooks.right = { card: null, actions: ['back'] }; return d; };
export const ShortcutsTab: S = { name: 'Shortcuts tab, shortcuts on the sides', args: { guides: false, modelValue: shortcuts(), tab: 'shortcuts' }, render };
export const TwoFingers: S = { name: 'Two fingers (hooks only)', args: { guides: false, fingers: 2 }, render };
