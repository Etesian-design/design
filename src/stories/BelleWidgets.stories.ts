import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { ref } from 'vue';
import BelleWidget from '../shell/widgets/BelleWidget.vue';
import { BELLE_KINDS, SIZE, MIN, RESIZE, allowedSizes, type BelleKind } from '../shell/widgets/belleSizes';
import BellePlacePicker, { type Place } from './belle/BellePlacePicker.vue';
import HdTaskEditBar from '../components/HdTaskEditBar.vue';

const meta: Meta<typeof BelleWidget> = {
  title: 'OS/Belle widgets',
  component: BelleWidget,
  tags: ['autodocs'],
  parameters: { docs: { description: { component: '**ROM** (launcher BelleClassic*.kt, bc_*.xml / belle_*.xml): Belle-style home-screen widgets, dp → px 1:1 on a 4-column grid (90px cells, 6px gap round each widget, so a widget is n × 90 − 12 px). Classic widgets are lit objects (glass, brushed metal, paper); the modern set shares one translucent black panel. Album art and photos are shown as is (square); only placeholders and icons are squircles. Each widget has a default size, a minimum and a resize mode from the launcher\'s provider xml (`belleSizes.ts`); sizes outside them are clamped, and the content follows the size. Rules: Guide / Home widgets.' } } },
  argTypes: { kind: { control: 'select', options: BELLE_KINDS }, cols: { control: { type: 'number', min: 1, max: 4 } }, rows: { control: { type: 'number', min: 1, max: 8 } } },
  args: { kind: 'music', on: true, editing: false },
  decorators: [() => ({ template: '<div class="hd-on-home" style="padding:24px;background:linear-gradient(160deg,#4d5a63,#1b2226 60%,#0b0e10);display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start"><story /></div>' })],
};
export default meta;
type S = StoryObj<typeof BelleWidget>;
const W = (items: string) => ({ components: { BelleWidget }, template: items });

export const Playground: S = {};
export const Switches: S = {
  name: 'Switches (1×1, 2×1, 4×1) and data ring',
  render: () => W(`<BelleWidget kind="switch" glyph="wifi" on /><BelleWidget kind="switch" glyph="bluetooth" /><BelleWidget kind="switch" glyph="data" on />
    <BelleWidget kind="switch" glyph="silent" /><BelleWidget kind="switch" glyph="flight" /><BelleWidget kind="switch" word="VPN" /><BelleWidget kind="switch" word="3G" on />
    <BelleWidget kind="data" /><BelleWidget kind="wifi" on /><BelleWidget kind="wifi" /><BelleWidget kind="fm" /><BelleWidget kind="fm" on /><BelleWidget kind="toggles" />`),
};
export const Clocks: S = {
  render: () => W(`<BelleWidget kind="analog" /><BelleWidget kind="m-analog" /><BelleWidget kind="flipclock" /><BelleWidget kind="lcdclock" /><BelleWidget kind="wordclock" />
    <BelleWidget kind="m-clock" /><BelleWidget kind="bigclock" /><BelleWidget kind="gearclock" />`),
};
export const CalendarNotes: S = {
  name: 'Calendar and notes',
  render: () => W('<BelleWidget kind="today" /><BelleWidget kind="notes" /><BelleWidget kind="agenda" /><BelleWidget kind="m-calendar" />'),
};
export const MediaInfo: S = {
  name: 'Music, weather, feeds, web, contact',
  render: () => W(`<BelleWidget kind="music-large" art="linear-gradient(135deg,#d24b6a,#3b1d5a)" title="Polar night · The Swipes" on /><BelleWidget kind="music-large" /><BelleWidget kind="music" on /><BelleWidget kind="m-music" art="linear-gradient(135deg,#d24b6a,#3b1d5a)" /><BelleWidget kind="m-music" />
    <BelleWidget kind="weather" /><BelleWidget kind="m-weather" /><BelleWidget kind="rss" /><BelleWidget kind="mail" /><BelleWidget kind="stackmail" /><BelleWidget kind="m-feeds" />
    <BelleWidget kind="web" /><BelleWidget kind="contact" /><BelleWidget kind="m-shortcuts" />`),
};
const home = `<div style="width:360px;display:grid;grid-template-columns:repeat(4,90px);grid-auto-rows:90px;justify-items:center;align-items:center">
  <BelleWidget kind="switch" word="VPN" :editing="edit" /><BelleWidget kind="switch" word="3G" :editing="edit" /><BelleWidget kind="switch" glyph="bluetooth" on :editing="edit" /><BelleWidget kind="data" :editing="edit" />
  <BelleWidget kind="agenda" :editing="edit" style="grid-column:span 4;grid-row:span 3" />
  <BelleWidget kind="music" on art="linear-gradient(135deg,#d24b6a,#3b1d5a)" :editing="edit" style="grid-column:span 4;grid-row:span 2" /></div>`;
const sizeLabel = (k: BelleKind) => `${k}: default ${SIZE[k].join('×')}, min ${MIN[k].join('×')}, resize ${RESIZE[k]}`;
/** every kind at every size it allows (rows up to 4 here; the probe checks up to 8) */
export const SizeMatrix: S = {
  name: 'Size matrix (every kind at every allowed size)',
  parameters: { docs: { description: { story: 'Each widget at each size the launcher lets it take, smallest first. Nothing may spill out of its box: the type, dials and art follow the size, and the smallest sizes drop secondary lines.' } } },
  render: () => ({ components: { BelleWidget }, setup: () => ({ rows: BELLE_KINDS.map((k) => ({ k, label: sizeLabel(k), sizes: allowedSizes(k, 4) })), art: 'linear-gradient(135deg,#d24b6a,#3b1d5a)' }),
    template: `<div style="display:flex;flex-direction:column;gap:18px;color:#fff;font:13px/1.3 sans-serif">
      <section v-for="r in rows" :key="r.k"><div style="margin-bottom:6px;opacity:.8">{{ r.label }}</div>
        <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start">
          <BelleWidget v-for="[c, h] in r.sizes" :key="c + 'x' + h" :kind="r.k" :cols="c" :rows="h" on at="10:08:30" :art="r.k.includes('music') ? art : undefined" title="Polar night · The Swipes" /></div></section></div>` }),
};
export const HomeScreen: S = {
  name: 'Home screen (4-column grid)',
  render: () => ({ components: { BelleWidget }, setup: () => ({ edit: false }), template: home }),
};
export const EditMode: S = {
  name: 'Edit mode (✕ removes, corner handles resize, Done / Add widget bar)',
  parameters: { docs: { description: { story: 'Long-press: every widget gets the accent outline and the red ✕ on its top right corner (removes it). Tap a widget to pick it: only the picked one, if it can be resized, shows handles on its other three corners. Dragging a handle snaps to whole cells within the widget\'s minimum and the grid; the widget re-lays itself out at each step. Content does not take touches while editing.' } } },
  render: () => ({ components: { BelleWidget, HdTaskEditBar }, setup: () => {
    const start = (): { id: number; kind: BelleKind; cols: number; rows: number; on?: boolean; word?: string; glyph?: string; art?: string }[] => [
      { id: 1, kind: 'switch', cols: 1, rows: 1, word: 'VPN' }, { id: 2, kind: 'switch', cols: 1, rows: 1, glyph: 'bluetooth', on: true }, { id: 3, kind: 'data', cols: 1, rows: 1 }, { id: 4, kind: 'wifi', cols: 1, rows: 1, on: true },
      { id: 5, kind: 'agenda', cols: 4, rows: 3 }, { id: 6, kind: 'music', cols: 4, rows: 2, on: true, art: 'linear-gradient(135deg,#d24b6a,#3b1d5a)' }, { id: 7, kind: 'm-weather', cols: 2, rows: 1 }, { id: 8, kind: 'm-clock', cols: 2, rows: 2 }];
    const items = ref(start()); const edit = ref(true); const log = ref(''); const sel = ref(5);
    return { items, edit, log, sel, reset: () => (items.value = start()),
      remove: (id: number) => { items.value = items.value.filter((w) => w.id !== id); log.value = `removed #${id}`; },
      resize: (w: { id: number; cols: number; rows: number }, c: number, r: number) => { w.cols = c; w.rows = r; log.value = `#${w.id} → ${c} × ${r}`; } };
  }, template: `<div style="width:360px;color:#fff">
    <label><input type="checkbox" v-model="edit"> Edit mode (long-press)</label> <button type="button" @click="reset">Reset</button> <output data-test="edit-log">{{ log }}</output>
    <div style="margin-top:12px;display:grid;grid-template-columns:repeat(4,90px);grid-auto-rows:90px;grid-auto-flow:row dense;justify-items:center;align-items:center">
      <BelleWidget v-for="w in items" :key="w.id" :kind="w.kind" :cols="w.cols" :rows="w.rows" :on="w.on" :word="w.word" :glyph="w.glyph" :art="w.art" :editing="edit" :selected="sel === w.id" @select="sel = w.id"
        :style="{ gridColumn: 'span ' + w.cols, gridRow: 'span ' + w.rows }" @remove="remove(w.id)" @resize="(c, r) => resize(w, c, r)" /></div>
    <HdTaskEditBar v-if="edit" done-label="Done" close-all-label="Add widget" @done="edit = false" /></div>` }),
};
export const MusicAndNotes: S = {
  name: 'Music transport and notes bar (working buttons)',
  render: () => ({ components: { BelleWidget }, setup: () => ({ log: ref('') }), template: `<div style="display:flex;flex-direction:column;gap:12px;color:#fff">
    <output data-test="log">{{ log || 'Tap a button' }}</output>
    <BelleWidget kind="music" art="linear-gradient(135deg,#d24b6a,#3b1d5a)" title="Polar night · The Swipes" @play="log = 'play'" @pause="log = 'pause'" @prev="log = 'prev'" @next="log = 'next'" />
    <BelleWidget kind="music-large" art="linear-gradient(135deg,#d24b6a,#3b1d5a)" title="Polar night · The Swipes" @play="log = 'play'" @pause="log = 'pause'" @prev="log = 'prev'" @next="log = 'next'" />
    <BelleWidget kind="m-music" art="linear-gradient(135deg,#d24b6a,#3b1d5a)" @play="log = 'play'" @pause="log = 'pause'" @prev="log = 'prev'" @next="log = 'next'" />
    <BelleWidget kind="notes" @note-up="log = 'note-up'" @note-down="log = 'note-down'" @note-add="log = 'note-add'" @note-delete="log = 'note-delete'" /></div>` }),
};
export const WeatherPlace: S = {
  name: 'Weather place picker (tap the place)',
  render: () => ({ components: { BelleWidget, BellePlacePicker }, setup: () => {
    const place = ref<string | null>('Tampere'); const picking = ref(false);
    return { place, picking, pick: (p: Place | null) => { place.value = p?.name ?? null; picking.value = false; } };
  }, template: `<div style="width:360px">
    <BellePlacePicker v-if="picking" :current="place ?? ''" @pick="pick" />
    <template v-else><BelleWidget kind="weather" :place="place ?? 'Here'" @place="picking = true" />
      <BelleWidget kind="m-weather" :place="place ?? 'Here'" @place="picking = true" /></template></div>` }),
};
