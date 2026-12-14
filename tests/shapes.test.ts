import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(`${process.cwd()}/${p}`, 'utf8');

// 2026-11-05: chips, badges, count bubbles and tags were still pills (border-radius 999px) while buttons and fields
// had the N9 squircle-half ends. Every one of them takes the same n = 2.8 ends now; scripts/shape-audit.mjs checks
// every Storybook story in a real browser.
describe('chips, badges and count bubbles have squircle-half ends, never pills', () => {
  const base = read('src/styles/base.css');
  const q = read('src/quasar/etesian-quasar.css');
  const rule = (css: string, sel: string) => { const i = css.indexOf(sel); return css.slice(i, css.indexOf('}', i)); };
  it('.hd-sqm masks with the two end caps, sized by the height', () => {
    const r = rule(base, '.hd-sqm, ');
    expect(r).toContain('var(--hd-sq-cap-l) left center / auto 100%');
    expect(r).toContain('mask-composite: intersect');
    expect(r).toContain('border-radius: 0 !important');
  });
  it('count bubbles, app icon and tool icon badges use it', () => {
    const sel = base.slice(base.indexOf('.hd-sqm, '), base.indexOf('{', base.indexOf('.hd-sqm, ')));
    for (const c of ['.hd-count', '.hd-app-icon__badge', '.hd-tool-icon__badge']) expect(sel).toContain(c);
  });
  it('Quasar badges and chips are masked by the caps, and no rule gives them a pill radius', () => {
    expect(rule(q, '.hd-quasar .q-badge {')).toContain('var(--hd-sq-cap-l)');
    expect(rule(q, '.hd-quasar .q-chip {')).toContain('var(--hd-sq-cap-l)');
    expect(rule(q, '.hd-quasar .q-chip::before {')).toContain('var(--hd-sq-cap-l)');
    expect(q).not.toMatch(/\.q-(badge|chip)[^{]*\{[^}]*border-radius: var\(--hd-radius-pill\)/);
  });
  it('a button with a floating badge draws its shape with layers, so the badge is not cut off', () => {
    expect(q).toMatch(/:has\(\.q-badge--floating\) \{ -webkit-mask: none; mask: none; background-clip: text !important; \}/);
  });
  it('segmented Quasar tabs take the text field shape', () => {
    expect(q).toContain('.q-tabs:not(.q-tabs--vertical):not(:is(.q-header, .q-footer) *) .q-tabs__content { gap: 1px;');
  });
  // 2026-12-13: the time picker had AM/PM buttons, a grey band and light digits; the N9 tumbler (com.nokia.extras) has AM/PM as a
  // third column, the selected row on the blue selection band, bold white rows and the labels under the frame
  it('the time picker follows the N9 tumbler: AM/PM a column, a blue selection band, bold rows', () => {
    const t = read('src/components/HdTimePicker.vue');
    expect(t).not.toContain('hd-btn-group-lit');
    expect(t).toMatch(/\.hd-timepicker__item\.is-sel \{ color: #fff; background: linear-gradient\(oklch\(from #1080DD min\(l, 0\.56\)/);
    expect(t).toMatch(/\.hd-timepicker__item \{[^}]*font: 700 var\(--hd-font-size-default\)/);
  });
  // 2026-11-05: AM/PM read as an eye: the column was capped with squircle halves as wide as the column, and its
  // buttons had collapsed to 16px. Corners are now a button tall (--hd-vcap) and the buttons keep their height.
  it('vertical groups round only their corners, a button tall, and keep their buttons\' height', () => {
    expect(base).toMatch(/\.hd-btn-group-lit\.hd-vertical[^{]*\{ --hd-vcap: calc\(var\(--hd-size-button\) \+ 2px\); -webkit-mask: var\(--hd-squircle-mask\) left top \/ var\(--hd-vcap\) var\(--hd-vcap\)/);
    expect(base).toMatch(/\.hd-btn-group-lit\.hd-vertical > \*[^{]*\{ flex: 1 1 auto; \}/);
  });
  // 2026-12-13: these drew their own copies of the dark button (one with other colours); they use HdButton, so the shape follows
  it('the pickers\', empty state\'s and task edit bar\'s dark buttons are HdButton variant="dark", not copies', () => {
    for (const f of ['HdTimePicker', 'HdColorPicker', 'HdEmptyState', 'HdTaskEditBar']) {
      const src = read(`src/components/${f}.vue`);
      expect(src).toMatch(/<HdButton[^>]*variant="(dark|default)"/);
      expect(src.slice(src.indexOf('<style'))).not.toMatch(/linear-gradient\(#1C1C1C|solid #393839|--hd-sqf-edge: #/i);
    }
  });
  // 2026-11-05: the site header links (and the desktop menu bar) lit up as rounded rectangles on hover
  it('hover highlights draw a squircle-half ::before and a matching focus ring', () => {
    for (const c of ['.hd-site-header__link', '.x-mbar__menu', '.x-mbar__events', '.x-mbar__sicons', '.x-mbar__clock', '.q-bottom-sheet__item'])
      expect(base).toMatch(new RegExp(`\\${c.replace(/[-.]/g, (m) => '\\' + m).slice(2)}::before[^{]*\\{[^}]*mask: var\\(--hd-sq-cap-l\\)`));
    expect(base).toMatch(/\.hd-site-header__link:focus-visible::after[^{]*\{[^}]*mask-composite: intersect, exclude, intersect, add/);
  });
  // 2026-11-05: on the 701 the calendar widget's Create new event is a button like any other
  it('the Belle calendar widget\'s Create new event button has the .hd-sqf shape', () => {
    const w = read('src/shell/widgets/BelleWidget.vue');
    expect(w).toContain('class="bw-lightpill hd-sqf"');
    expect(w).not.toMatch(/\.bw-lightpill \{[^}]*border-radius: 18px/);
  });
});
