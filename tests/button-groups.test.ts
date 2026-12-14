import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(`${process.cwd()}/${p}`, 'utf8');

// 2026-11-04: groups had a rounded-rect outline with squircle-ended buttons inside. A group (QBtnGroup, QBtnToggle,
// HdTabBar segments, the time picker's AM/PM) follows the text field: squircle-half ends, flat everywhere else.
describe('button groups and toggles have the text field shape', () => {
  const base = read('src/styles/base.css');
  const q = read('src/quasar/etesian-quasar.css');
  const rule = (sel: string) => base.slice(base.lastIndexOf(sel), base.indexOf('}', base.lastIndexOf(sel)));
  it('the caps are n = 2.8 squircle halves for all four sides', () => {
    for (const k of ['l', 'r', 't', 'b']) expect(base).toContain(`--hd-sq-cap-${k}: url(`);
  });
  it('the group is masked by a start and an end cap, never a border radius', () => {
    const g = rule('.hd-btn-group-lit, .hd-quasar .q-btn-group {');
    expect(g).toMatch(/border-radius: 0 !important/);
    expect(g).toContain('mask-composite: intersect');
    expect(g).toContain('--hd-cap-a: var(--hd-sq-cap-l); --hd-cap-b: var(--hd-sq-cap-r)');
  });
  it('vertical groups round their top and bottom corners, a button tall (not caps as wide as the column)', () => {
    const v = rule('.hd-btn-group-lit.hd-tab-bar--vertical, .hd-btn-group-lit.hd-vertical, .hd-quasar .q-btn-group.column, .hd-quasar .q-btn-group.hd-vertical {');
    expect(v).toContain('--hd-vcap: calc(var(--hd-size-button) + 2px)');
    for (const c of ['left top', 'right top', 'left bottom', 'right bottom']) expect(v).toContain(`var(--hd-squircle-mask) ${c} / var(--hd-vcap) var(--hd-vcap)`);
  });
  it('middle buttons are flat and share the space; only the first and last take a cap', () => {
    const all = rule('.hd-btn-group-lit > *, ');
    expect(all).toContain('flex: 1 1 0'); expect(all).toContain('border-radius: 0 !important'); expect(all).toContain('mask: none !important');
    expect(rule('.hd-btn-group-lit > :first-child')).toContain('var(--hd-cap-a)');
    expect(rule('.hd-btn-group-lit > :last-child')).toContain('var(--hd-cap-b)');
  });
  it('horizontal Quasar groups give every segment the widest label\'s width (a longer label never wraps)', () => {
    const g = rule('.hd-quasar .q-btn-group:not(.column):not(.hd-vertical) {');
    expect(g).toContain('display: inline-grid'); expect(g).toContain('grid-auto-flow: column'); expect(g).toContain('grid-auto-columns: 1fr');
    expect(rule('.hd-quasar .q-btn-group--spread:not(.column):not(.hd-vertical) {')).toContain('display: grid');
  });
  it("a grouped Quasar button drops its own squircle face", () => {
    expect(q).toContain('.hd-quasar .q-btn-group > .q-btn-item::before { content: none !important; }');
    expect(q).not.toMatch(/\.q-btn-group \{[^}]*border-radius: calc/);
  });
});

// 2026-11-19 (user): the N9 camera settings are the reference for grouped buttons and tabs, and Quasar must match.
// Measured: unselected #434343 -> #181818, the selected segment FLAT blue (no gloss), dividers a groove (dark gap,
// then a light line on the next segment's leading edge).
describe('segments follow the N9 camera settings, in our components and in Quasar alike', () => {
  const base = readFileSync(`${process.cwd()}/src/styles/base.css`, 'utf8');
  const q = readFileSync(`${process.cwd()}/src/quasar/etesian-quasar.css`, 'utf8');
  const tab = readFileSync(`${process.cwd()}/src/components/HdTabButton.vue`, 'utf8');
  it('the selected segment is flat accent, without a gradient', () => {
    const sel = tab.slice(tab.indexOf('.hd-tab-bar--segments > .hd-tab-button.is-selected'));
    expect(sel.slice(0, sel.indexOf('}'))).toMatch(/background: var\(--hd-accent-fill\); box-shadow: none/);
    const qs = q.slice(q.indexOf('.q-btn-toggle .q-btn-item[aria-pressed="true"]'));
    expect(qs.slice(0, qs.indexOf('}'))).toMatch(/background: var\(--hd-accent-fill\) !important;.*box-shadow: none/);
    expect(q).toMatch(/\.q-tab--active \{ background: var\(--hd-accent-fill\)/);
  });
  it('dividers are a groove: a light leading line on every segment after the first, horizontal and vertical', () => {
    expect(base).toContain('.hd-btn-group-lit > * + *, .hd-quasar .q-btn-group > * + * { box-shadow: inset 1px 0 0 var(--hd-btn-rim-top) !important; }');
    expect(base).toMatch(/\.hd-quasar \.q-btn-group\.hd-vertical > \* \+ \* \{ box-shadow: inset 0 1px 0 var\(--hd-btn-rim-top\)/);
    expect(q).toContain('.q-tab + .q-tab:not(.q-tab--active) { box-shadow: inset 1px 0 0 var(--hd-btn-rim-top); }');
  });
  it('segmented Quasar tabs are lit like the other groups', () => {
    expect(base).toContain('.hd-quasar .q-btn-group, .hd-quasar .q-tabs {');
    expect(q).toContain('.q-tab:not(.q-tab--active) { background: var(--hd-lit-fill); }');
  });
});

// 2026-11-19 (user): match the N9's padding around the text too. Camera settings: a segment 50 n9px (33px) tall,
// 13px bold text centred, the group's length shared equally; never less than 11px either side of the text.
describe('segments have the N9 size and padding, in our components and in Quasar alike', () => {
  const q = readFileSync(`${process.cwd()}/src/quasar/etesian-quasar.css`, 'utf8');
  const tab = readFileSync(`${process.cwd()}/src/components/HdTabButton.vue`, 'utf8');
  it('33px tall with 11px either side of the text', () => {
    expect(tab).toContain('flex: 1 1 0; min-height: 33px; min-width: var(--hd-size-touch-target); padding: 0 var(--hd-space-xlarge);');
    expect(q).toContain('.q-btn-toggle .q-btn-item { font-size: var(--hd-font-size-small); font-weight: var(--hd-font-weight-bold); min-height: 33px; padding: 0 var(--hd-space-xlarge); }');
    expect(q).toMatch(/\.hd-quasar \.q-tab \{ text-transform: none; min-height: 33px; padding: 0 var\(--hd-space-xlarge\)/);
  });
});

describe('an icon in a segment is the N9 size', () => {
  it('20px in Quasar toggles and groups', () => {
    expect(readFileSync(`${process.cwd()}/src/quasar/etesian-quasar.css`, 'utf8')).toContain('.hd-quasar .q-btn-toggle .q-btn-item .q-icon, .hd-quasar .q-btn-group > .q-btn-item .q-icon { font-size: 20px; }');
  });
});

// 2026-11-19 (user): on Quasar the default primary is the N9's selection blue #268CE1; a developer can override it,
// and the override reaches every Etesian part through --hd-accent.
describe('Quasar defaults to the N9 selection blue', () => {
  it('primary and info are #268CE1, and the accent inside Quasar defaults to it', async () => {
    const { etesianBrand } = await import('../src/quasar/index');
    expect(etesianBrand.primary.toUpperCase()).toBe('#268CE1');
    expect(etesianBrand.info.toUpperCase()).toBe('#268CE1');
    expect(readFileSync(`${process.cwd()}/src/quasar/etesian-quasar.css`, 'utf8')).toContain('.hd-quasar { --hd-accent: var(--hd-color-accent-selected, #268CE1); }');
  });
});

// 2026-11-19 (user): add the N9 camera's on-picture switch, in our components and in Quasar alike.
describe('the overlay switch (N9 camera photo/video)', () => {
  const base = readFileSync(`${process.cwd()}/src/styles/base.css`, 'utf8');
  it('is a see-through dark group with a light rim, the selected option a white squircle with a dark glyph', () => {
    expect(base).toContain('.hd-overlay, .hd-quasar .q-btn-toggle.hd-overlay {');
    expect(base).toMatch(/background: rgba\(0,0,0,\.6\) !important;\s+box-shadow: inset 0 0 0 1px rgba\(255,255,255,\.4\)/);
    expect(base).toContain('.hd-overlay > .is-selected, .hd-quasar .q-btn-toggle.hd-overlay > [aria-pressed="true"] { background: linear-gradient(#FFFFFF, #E4E4E4) !important; color: #1A1A1A !important; }');
  });
  it('HdTabBar takes it as variant="overlay"', async () => {
    const { mount } = await import('@vue/test-utils');
    const HdTabBar = (await import('../src/components/HdTabBar.vue')).default;
    const w = mount(HdTabBar, { props: { tabs: [{ id: 'photo', label: 'Photo', icon: 'camera' }, { id: 'video', label: 'Video', icon: 'record' }], modelValue: 'photo', variant: 'overlay' } });
    expect(w.classes()).toContain('hd-overlay');
    expect(w.find('[aria-selected="true"]').attributes('aria-label')).toBe('Photo');
  });
});

// 2026-11-19 (user): adopt the N9 switch everywhere. Measured on the user's N9 (camera settings).
describe('the N9 switch', () => {
  const sw = readFileSync(`${process.cwd()}/src/components/HdSwitch.vue`, 'utf8');
  it('has the measured track, squircle ends, and a white squircle knob inset 3px', () => {
    // 26px (the N9's 41 n9px): an even height, so the 20px knob sits exactly 3px from the top and the bottom (27 left
    // it a pixel low: 3.5px rounds to 4 at the top) - user 2026-11-19
    // 2026-11-20 (user): exact N9 measure, track 42 x 26, knob 18-19 inset 3: 18 keeps it on whole pixels (4 top/bottom)
    expect(sw).toContain('width: 42px; height: 26px;');
    expect(sw).toMatch(/hd-switch__knob \{[^}]*top: 4px;/);
    expect(sw).toContain('--hd-sw-fill: #2D2E2D; background: #181818;');
    // the rim follows the squircle ends: a 1px smaller masked fill, never a (rectangular) inset shadow
    expect(sw).toMatch(/hd-switch__track::before \{[^}]*inset: 1px; background: var\(--hd-sw-fill\);[^}]*--hd-sq-cap-l/);
    expect(sw).not.toMatch(/hd-switch__track[^{]*\{[^}]*box-shadow: inset/);
    expect(sw).toMatch(/hd-switch__track \{[^}]*--hd-sq-cap-l/);
    expect(sw).toMatch(/hd-switch__knob \{[^}]*left: 3px; width: 18px; height: 18px; background: #fff;[^}]*--hd-squircle-mask/);
    expect(sw).toContain("[aria-checked='true'] .hd-switch__knob { transform: translateX(18px); }");
    expect(sw).not.toContain('border-radius: 999px');
    // on: the N9's gradient (#4195DE to #107DD6), made from the accent so an override still reaches it; no white sheen
    expect(sw).toContain("--hd-sw-fill: linear-gradient(color-mix(in srgb, var(--hd-accent) 82%, #fff), var(--hd-accent) 35%, color-mix(in srgb, var(--hd-accent) 95%, #000));");
    expect(sw).not.toContain('rgba(255,255,255,.18)');
  });
});
describe('Quasar QToggle is the N9 switch too', () => {
  const q = readFileSync(`${process.cwd()}/src/quasar/etesian-quasar.css`, 'utf8');
  it('matches HdSwitch: 42 x 26 squircle-ended track, 18px squircle knob travelling 18px, centred', () => {
    // track top 9 + 3 = knob top 12; knob bottom 32 + 3 = track bottom 35
    expect(q).toMatch(/q-toggle__track \{[^}]*height: 26px; width: 42px; left: 11px; top: 9px;[^}]*--hd-sw-fill: #2D2E2D; background: #181818;[^}]*--hd-sq-cap-l/);
    expect(q).toMatch(/q-toggle__track::before \{[^}]*inset: 1px; background: var\(--hd-sw-fill\);[^}]*--hd-sq-cap-l/);
    expect(q).toMatch(/q-toggle__thumb::after \{[^}]*--hd-squircle-mask/);
    expect(q).toContain('.q-toggle__thumb { position: absolute; width: 18px; height: 18px; top: 13px; left: 14px; }');
    expect(q).toContain('.q-toggle__inner--truthy .q-toggle__thumb { left: 32px; }');
  });
});
describe('the Quasar accent resolves (no variable cycle)', () => {
  const q = readFileSync(`${process.cwd()}/src/quasar/etesian-quasar.css`, 'utf8');
  it('never points --hd-accent at --q-primary, which points back at it', () => {
    expect(q).toContain('--q-primary: var(--hd-accent-fill);');
    expect(q).not.toMatch(/--hd-accent:\s*var\(--q-primary/);
    expect(q).toContain('.hd-quasar { --hd-accent: var(--hd-color-accent-selected, #268CE1); }');
  });
});

// 2026-11-19 (user): check-squircles and squircle radio buttons, in Etesian and in Quasar; the rim follows the curve.
describe('squircle checkboxes and radio buttons', () => {
  const rd = (f: string) => readFileSync(`${process.cwd()}/${f}`, 'utf8');
  it('draws HdCheckBox and HdRadioButton as squircles with a 2px rim, never rounded rectangles', () => {
    for (const f of ['src/components/HdCheckBox.vue', 'src/components/HdRadioButton.vue']) {
      const c = rd(f);
      expect(c, f).not.toMatch(/border-radius: (5px|50%)/);
      expect(c, f).toMatch(/::before \{ inset: 0; background: var\(--hd-(ck|rd)-rim\); \}/);
      expect(c, f).toMatch(/::after \{ inset: 2px; background: var\(--hd-(ck-fill|c-surface)\); \}/);
      expect(c, f).toContain('--hd-squircle-mask');
    }
    expect(rd('src/components/HdRadioButton.vue')).toMatch(/hd-radio__mark \{[^}]*--hd-squircle-mask/);
  });
  it('gives Quasar QCheckbox and QRadio the same shapes', () => {
    const q = rd('src/quasar/etesian-quasar.css');
    expect(q).toMatch(/q-checkbox__bg \{ border: 0; border-radius: 0;/);
    expect(q).toMatch(/q-checkbox__bg::after \{ inset: 2px;/);
    expect(q).toMatch(/q-radio__inner::after \{[^}]*--hd-squircle-mask/);
    expect(q).toMatch(/q-radio__inner::before \{[^}]*--hd-squircle-mask/);
    expect(q).toContain('.q-radio .q-radio__inner--truthy::before { transform: scale(1) !important; }');
    expect(q).toContain('.q-radio__bg path { display: none; }');
  });
  it('makes banners, toasts and notifications squircle cards whose shadow follows the shape', () => {
    for (const f of ['src/components/HdInfoBanner.vue', 'src/components/HdToast.vue']) {
      const c = rd(f);
      expect(c, f).toContain('hd-sqf');
      expect(c, f).toContain('filter: var(--hd-shadow-overlay-filter)');
      expect(c, f).not.toContain('border-radius: var(--hd-radius-card)');
    }
    expect(rd('src/quasar/etesian-quasar.css')).toMatch(/\.q-notification \{[^}]*filter: var\(--hd-shadow-overlay-filter\)/);
  });
});
