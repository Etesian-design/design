import type { Meta, StoryObj } from '@storybook/vue3-vite';
import XGestureDeck from '../../shell/parts/XGestureDeck.vue';
import { card, n9Deck, type Deck } from '../../shell/parts/gestureDeck';

/* Etesian settings → Gestures (2026-11-25): the home screen as a deck of cards and the four edge swipes as hooks. */
const meta: Meta<typeof XGestureDeck> = {
  title: 'OS/Gesture deck',
  component: XGestureDeck,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: { description: { component: 'The Gestures page. **Deck**: the home pages in swipe order (loops from two cards). **Hooks**: a swipe from each edge; an empty hook keeps the N9 behaviour and shrinks to its label. A deck card on a hook lands there from an app (on home it does nothing); a card from the tray on a hook is a page only that swipe opens, like an app but never in the task list. **Actions** run at the end of the swipe; Status menu is a page and an action in one, top only, and replaces the status-bar tap. Applications and Task list must be on the deck or a hook; until they are, nothing else changes. Touch: hold a card to pick it up, swipe to scroll; tap for Move to…. Each section has the N9 info button.' } },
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
