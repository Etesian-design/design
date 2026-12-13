import type { Preview } from '@storybook/vue3-vite';
import { setup } from '@storybook/vue3-vite';
import { installQuasar } from '../src/stories/quasar/quasar-app';
import '../src/styles/tokens.css';
import '../src/styles/base.css';
import '../src/styles/font-alternatives.css';
import HdTheme from '../src/components/HdTheme.vue';
import { FONT_ALTERNATIVES, fontVars } from '../src/fonts';

setup((app) => installQuasar(app));

/** Etesian's typeface is Fira Sans (the free look-alike the ROM and the website ship): the default for every story and
 * for the guide pages, which Storybook would otherwise set in its own docs font */
const ETESIAN_FONT = 'fira-sans';
for (const [k, v] of Object.entries(fontVars(ETESIAN_FONT))) document.documentElement.style.setProperty(k, v);

const preview: Preview = {
  globalTypes: {
    mode: {
      description: 'Colour mode',
      toolbar: { title: 'Mode', icon: 'mirror', items: [{ value: 'hybrid', title: 'Hybrid (N9, default)' }, { value: 'dark', title: 'Dark' }, { value: 'light', title: 'Light' }, { value: 'all', title: 'All three side by side' }], dynamicTitle: true },
    },
    accent: {
      description: 'Accent colour',
      toolbar: { title: 'Accent', icon: 'paintbrush', items: [
        { value: '', title: 'Default #4591FF' }, { value: '#62B700', title: 'Phone' }, { value: '#09A7CC', title: 'Conversations' },
        { value: '#0067BC', title: 'Email' }, { value: '#821DDE', title: 'Photos' }, { value: '#CC09BA', title: 'Music' },
        { value: '#EF5500', title: 'Calendar' }, { value: '#F2B111', title: 'Notes' }], dynamicTitle: true },
    },
    font: {
      description: 'Typeface: Fira Sans is Etesian\'s; Nokia Pure is bring-your-own (never bundled); the rest are other free look-alikes',
      toolbar: { title: 'Font', icon: 'edit', items: FONT_ALTERNATIVES.map((f) => ({ value: f.key, title: f.key === ETESIAN_FONT ? `${f.family} (Etesian)` : f.key === 'nokia-pure' ? 'Nokia Pure (if installed)' : `${f.family} (${f.score})` })), dynamicTitle: true },
    },
  },
  initialGlobals: { mode: 'hybrid', accent: '', font: ETESIAN_FONT },
  decorators: [
    (story, ctx) => ({
      components: { story, HdTheme },
      setup: () => ({ mode: ctx.globals.mode ?? 'hybrid', accent: ctx.globals.accent || undefined, full: ctx.parameters.layout === 'fullscreen', fv: fontVars(ctx.globals.font || ETESIAN_FONT) }),
      template: `<div v-if="mode === 'all'" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));min-height:100%">
          <HdTheme v-for="m in ['hybrid','dark','light']" :key="m" :mode="m" :accent="accent" :style="[fv, 'padding:16px;position:relative;overflow:hidden']"><div style="font:700 11px/1 var(--hd-font-family-base, sans-serif);color:var(--hd-c-fg-secondary, inherit);margin-bottom:8px;text-transform:uppercase">{{ m }}</div><story /></HdTheme></div>
        <HdTheme v-else :mode="mode" :accent="accent" :style="[fv, full ? 'min-height:100vh;position:relative' : 'padding:16px;position:relative']"><story /></HdTheme>`,
    }),
  ],
  parameters: {
    // Each story at its own size: the theme box fits what it shows. Padded (full width, its own height) by default;
    // a phone screen, keyboard or dialog is centred and as big as itself; whole desktops and tablets ask for fullscreen.
    layout: 'padded',
    // the accessibility panel: the page-landmark rules are about whole pages; here a story is one piece, and the colour-mode
    // comparison shows each story three times, so one page holds three of every landmark. Everything else is checked.
    a11y: { config: { rules: ['landmark-unique', 'landmark-no-duplicate-main', 'landmark-no-duplicate-banner', 'landmark-no-duplicate-contentinfo',
      'landmark-main-is-top-level'].map((id) => ({ id, enabled: false })) } },
    controls: { matchers: { color: /(background|color|accent)$/i } },
    options: { storySort: { order: ['Guide', ['Introduction', 'Principles', 'Colour', 'Colour modes', 'Typography', 'Font alternatives', 'Spacing & sizing', 'Shape (squircle)', 'Iconography', 'Icon lighting', 'Motion', 'Sound & haptics', 'Layout & grids', 'Components', 'Patterns', 'Accessibility', 'The desktop', 'The phone', 'Home widgets', 'Contributing & gaps'], 'OS', 'Controls', 'Overlays', 'Web', 'Examples', 'Quasar', ['Using with Quasar', 'Examples', 'Components'], 'Desktop', ['The desktop', 'Try it'], 'Phone', 'Explorations', ['Tablet']] } },
  },
};
export default preview;
