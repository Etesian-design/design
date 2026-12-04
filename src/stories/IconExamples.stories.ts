import type { Meta, StoryObj } from '@storybook/vue3-vite';
import HdSquircle from '../components/HdSquircle.vue';
import { ICON_EXAMPLES } from '../icon-examples';
import './icon-examples.css';

const ABOUT = [
  'These icons are examples of the iconography rules, not the Etesian icon set and not a set to copy as it is.',
  'They come from the Reversal icon theme (GPL-3.0, by yeyushengfan258), put on the Etesian squircle with the N9 lighting. Their style is closer to Samsung\'s than to Nokia\'s: the N9\'s own artwork, and packs drawn in its spirit such as Meeye, remain the standard to aim for.',
  'What they show: the object takes over the squircle instead of sitting in it like a font glyph (Contacts\' shoulders run off the bottom edge). An object that is the tile, such as a page or a note, fills it and keeps its own colour. Every tile is lit from above.',
];

const meta: Meta = {
  title: 'OS/App icons: examples',
  tags: ['autodocs'],
  parameters: { docs: { description: { component: ABOUT.join('\n\n') } } },
};
export default meta;
type S = StoryObj;

const Tile = {
  components: { HdSquircle },
  props: { ex: { type: Object, required: true }, size: { type: Number, default: 80 } },
  template: `<div style="display:inline-flex;flex-direction:column;align-items:center;gap:6px;width:96px">
    <span :style="ex.paper ? { '--hd-icon-top': ex.paper.top, '--hd-icon-bottom': ex.paper.bottom } : undefined">
      <HdSquircle :size="size" lighting="lit" :tone="ex.tone" :color="ex.paper ? undefined : ex.color">
        <span class="hd-icon-example" v-html="ex.svg" />
      </HdSquircle>
    </span>
    <span style="font-size:13px">{{ ex.name }}</span></div>`,
};

export const Examples: S = {
  name: 'Examples, not the rule',
  render: () => ({ components: { Tile }, setup: () => ({ icons: ICON_EXAMPLES, about: ABOUT }), template: `<div style="display:grid;gap:20px;max-width:900px">
    <div class="hd-icon-examples__about" style="display:grid;gap:6px"><p v-for="(l, i) in about" :key="i" style="margin:0">{{ l }}</p></div>
    <div style="display:flex;flex-wrap:wrap;gap:12px;background:#000;color:#fff;padding:20px;border-radius:12px"><Tile v-for="x in icons" :key="x.name" :ex="x" /></div>
    <div style="display:flex;flex-wrap:wrap;gap:12px;background:#000;color:#fff;padding:20px;border-radius:12px"><Tile v-for="x in icons" :key="x.name" :ex="x" :size="54" /></div></div>` }),
};
