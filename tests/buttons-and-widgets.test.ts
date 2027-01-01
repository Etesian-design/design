import { describe, it, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { readFileSync } from 'node:fs';
import HdButton from '../src/components/HdButton.vue';
import HdSlider from '../src/components/HdSlider.vue';
import BelleWidget from '../src/shell/widgets/BelleWidget.vue';

const read = (p: string) => readFileSync(`${process.cwd()}/${p}`, 'utf8');

// 2026-10-25, from the N9 and the ROM launcher (Util.kt N9.button / editButton).
describe('buttons', () => {
  const css = read('src/components/HdButton.vue');
  it('dark is the measured N9 ramp with the #393839 rim', () => {
    expect(css).toMatch(/\.hd-button--dark:not\(\.hd-button--flat\):not\(\.hd-sq\) \{ background: linear-gradient\(#1C1C1C, #101010 50%, #080808\); border-color: #393839;/);
  });
  it('bar size is the 180x41 n9px edit-bar button', () => expect(css).toMatch(/\.hd-button--bar \{ --hd-btn-h: 27\.5px; height: 27\.5px; min-height: 0; width: 120px;/));
  it('corners are 21% of the height at every size', () => expect(css).toContain('border-radius: calc(var(--hd-btn-h) * .21)'));
  it('edit bar buttons keep 21% corners too', () => expect(read('src/components/HdButton.vue')).toContain('.hd-button { --hd-btn-base: var(--hd-c-button-bg); border-radius: calc(var(--hd-btn-h) * .21); }'));
  it('renders variant, size and pressed classes', () => {
    const w = mount(HdButton, { props: { variant: 'dark', size: 'bar', pressed: true }, slots: { default: 'Done' } });
    expect(w.classes()).toEqual(expect.arrayContaining(['hd-button--dark', 'hd-button--bar', 'is-pressed']));
    expect(mount(HdButton, { slots: { default: 'OK' } }).classes().some((c) => c.startsWith('hd-button--bar') || c === 'is-pressed')).toBe(false);
  });
  it('the docs list every kind with n9px and px', () => {
    const s = read('src/stories/Buttons.stories.ts');
    for (const k of ['180 × 41', '120 × 27.5', '51 × 49', '34 × 33', '322 × 60']) expect(s).toContain(k);
  });
});

describe('Belle widgets', () => {
  it('sizes are clamped to the launcher provider xml: minimum, resize mode, 4 × 8 grid', () => {
    const cells = (props: Record<string, unknown>) => mount(BelleWidget, { props: props as any }).attributes('data-cells');
    expect(cells({ kind: 'mail', cols: 1, rows: 1 })).toBe('3x2');
    expect(cells({ kind: 'bigclock', cols: 2, rows: 2 })).toBe('4x3'); // resizeMode none
    expect(cells({ kind: 'music', cols: 3, rows: 5 })).toBe('3x2'); // horizontal only
    expect(cells({ kind: 'm-analog', cols: 9, rows: 12 })).toBe('4x8');
    expect(cells({ kind: 'music', free: true, rows: 1.5 })).toBe('4x1.5');
  });
  it('edit chrome: ✕ emits remove, a corner handle drag emits resize in whole cells', async () => {
    // handles only on the picked widget; an unpicked one asks to be picked when tapped
    const other = mount(BelleWidget, { props: { kind: 'm-clock', editing: true } });
    expect(other.findAll('.bw-handle')).toHaveLength(0);
    await other.find('.bw').trigger('click'); expect(other.emitted('select')).toHaveLength(1);
    const w = mount(BelleWidget, { props: { kind: 'm-clock', editing: true, selected: true } });
    await w.find('.bw-close').trigger('click');
    expect(w.emitted('remove')).toHaveLength(1);
    expect(w.findAll('.bw-handle')).toHaveLength(3);
    const h = w.find('.bw-handle--br');
    const ev = async (type: string, clientX: number, clientY: number) => { h.element.dispatchEvent(new MouseEvent(type, { clientX, clientY, bubbles: true, cancelable: true })); await w.vm.$nextTick(); };
    await ev('pointerdown', 0, 0);
    await ev('pointermove', -180, 95);
    expect(w.emitted('resize')?.at(-1)).toEqual([2, 3]);
    await ev('pointermove', -900, -900);
    expect(w.emitted('resize')?.at(-1)).toEqual([2, 2]); // not below the minimum
    expect(mount(BelleWidget, { props: { kind: 'bigclock', editing: true } }).findAll('.bw-handle')).toHaveLength(0);
    expect(w.find('.bw-in').attributes('inert')).toBeDefined();
  });
  it('music play toggles and emits; notes buttons are real buttons', async () => {
    const w = mount(BelleWidget, { props: { kind: 'music', art: '#333' } });
    await w.find('[aria-label=Play]').trigger('click');
    expect(w.emitted('play')).toHaveLength(1);
    await w.find('[aria-label=Pause]').trigger('click');
    expect(w.emitted('pause')).toHaveLength(1);
    await w.find('[aria-label=Next]').trigger('click'); expect(w.emitted('next')).toHaveLength(1);
    const n = mount(BelleWidget, { props: { kind: 'notes' } });
    expect(n.findAll('.bw-notes__bar button')).toHaveLength(4);
    await n.find('[aria-label="Next note"]').trigger('click'); expect(n.emitted('note-down')).toHaveLength(1);
    await n.find('[aria-label="Delete note"]').trigger('click'); expect(n.emitted('note-delete')).toHaveLength(1);
  });
  it('sizes follow the 4-column grid (n x 90 - 12)', () => {
    const cases: [string, number, number][] = [['switch', 78, 78], ['wifi', 168, 78], ['music', 348, 168], ['mail', 348, 168], ['agenda', 348, 258], ['analog', 168, 168]];
    for (const [kind, w, h] of cases) {
      const el = mount(BelleWidget, { props: { kind: kind as any } }).element as HTMLElement;
      expect([el.style.width, el.style.height]).toEqual([`${w}px`, `${h}px`]);
    }
  });
  it('album art and web thumbnails are shown as is, not squircled', () => {
    for (const kind of ['music', 'web', 'contact'] as const) expect(mount(BelleWidget, { props: { kind, art: '#333' } }).find('[aria-label="Album art"].hd-squircle, .hd-squircle [aria-label="Album art"]').exists()).toBe(false);
    expect(mount(BelleWidget, { props: { kind: 'm-music', art: '#333' } }).find('.hd-squircle').exists()).toBe(false);
    expect(mount(BelleWidget, { props: { kind: 'm-music' } }).find('.bw-mmusic__ph').exists()).toBe(true);
  });
  it('edit mode adds the 30px red squircle badge at the top right', () => {
    const w = mount(BelleWidget, { props: { kind: 'notes', editing: true } });
    const b = w.find('.bw-close');
    expect(b.exists()).toBe(true);
    expect(b.find('.hd-squircle').attributes('style')).toContain('width: 30px');
    // centred on the top right corner, 44px to touch, so it covers no content (the agenda's Next arrow, the data amount)
    expect(read('src/shell/widgets/BelleWidget.vue')).toMatch(/\.bw-close \{ position: absolute; top: -22px; right: -22px;[^}]*width: 44px; height: 44px;/);
    expect(mount(BelleWidget, { props: { kind: 'notes' } }).find('.bw-close').exists()).toBe(false);
  });
  // Regression 2026-10-30: the feed and mail widgets showed a fixed few rows; Belle's hold up to 20 and scroll.
  it('feed and mail widgets hold more than fits and scroll', () => {
    for (const [kind, row] of [['rss', '.bw-rss__row'], ['mail', '.bw-mail__row']] as const) {
      const w = mount(BelleWidget, { props: { kind } });
      expect(w.findAll(row).length).toBeGreaterThan(5);
      expect(w.find('.bw-scroll').exists()).toBe(true);
    }
    const css = read('src/shell/widgets/BelleWidget.vue');
    expect(css).toMatch(/\.bw-scroll \{ overflow-y: auto;/);
    expect(css).toMatch(/\.bw-rss__row \{ flex: none; min-height: 66px;/);
    expect(css).toMatch(/-webkit-line-clamp: 3/);
  });
  it('agenda steps through days and its events scroll; latest mail steps one at a time', async () => {
    const a = mount(BelleWidget, { props: { kind: 'agenda' } });
    const first = a.find('[data-test=agenda-day]').text();
    expect(a.findAll('.bw-agenda__row').length).toBeGreaterThan(3);
    expect(a.find('.bw-agenda__list.bw-scroll').exists()).toBe(true);
    await a.find('[aria-label="Next day"]').trigger('click');
    expect(a.find('[data-test=agenda-day]').text()).not.toBe(first);
    const m = mount(BelleWidget, { props: { kind: 'stackmail' } });
    expect(m.find('[aria-label="Newer mail"]').attributes('disabled')).toBeDefined();
    const sender = m.find('.bw-stack__mail b').text();
    await m.find('[aria-label="Older mail"]').trigger('click');
    expect(m.find('.bw-stack__mail b').text()).not.toBe(sender);
  });
  it('edit bar offers Done and Add widget', () => expect(read('src/stories/BelleWidgets.stories.ts')).toContain('done-label="Done" close-all-label="Add widget"'));
});

describe('content shown as is, headers', () => {
  it('gallery and events photos are not squircled', () => {
    expect(read('src/shell/apps/XGallery.vue')).not.toContain('HdSquircle');
    expect(read('src/stories/explorations/parts/XEvents.vue')).not.toMatch(/HdSquircle[^>]*photo\(/);
    expect(read('src/shell/apps/XMusic.vue')).not.toContain('HdThumbnail');
  });
  it('app main pages use the brand colour, sub pages stay plain', () => {
    const ex = read('src/stories/quasar/Examples.stories.ts');
    expect(ex).toMatch(/head\('Inbox', .*'#0067BC'\)/);
    expect(ex).toContain("head('Messages', '', '#09A7CC')");
    expect(ex).toContain("head('Anna Virtanen')");
    expect(ex).toContain("head('New event')");
  });
});

// 2026-10-25 follow-ups (user answers).
import HdFastScroll from '../src/components/HdFastScroll.vue';
import HdEventsFeedItem from '../src/components/HdEventsFeedItem.vue';
describe('follow-ups', () => {
  const ex = read('src/stories/quasar/Examples.stories.ts');
  const pages = read('src/stories/pages/Examples.stories.ts');
  it('Settings main page has no brand colour', () => expect(ex).toContain("head('Settings')}"));
  it('Settings has quick-access, pinned and pin-menu variants', () => {
    for (const n of ['OSSettingsQuick', 'OSSettingsPinned', 'OSSettingsPinMenu', 'Pin to Settings']) expect(pages).toContain(n);
  });
  it('phone frames have rounded display corners', () => {
    // N9: 10 n9px = 7px, top corners of the app window only (status bar and toolbar edge square)
    expect(ex).toContain('.hd-q-story { --hd-q-screen-radius: 7px; }');
    expect(ex).toMatch(/const phone = [^\n]*border-radius:var\(--hd-q-screen-radius\) var\(--hd-q-screen-radius\) 0 0;overflow:hidden/);
    expect(ex).not.toContain('22px; }');
    expect(pages).toContain('.x-frame > .hd-status-bar + * { border-radius: 7px 7px 0 0; overflow: hidden; }');
    expect(pages).not.toContain('border-radius:22px');
    expect((pages.match(/class="(hd-on-home )?x-frame"/g) ?? []).length).toBe(2);
  });
  it('contacts: no letter rail, letters on the right, fast scroll idle + active, compact detail', () => {
    expect(ex).not.toContain('hd-q-rail');
    expect(ex).toMatch(/\.hd-q-letter \{[^}]*flex-direction:row-reverse/);
    expect(ex).toMatch(/<HdFastScroll :position="0\.3" :sections="secs"/);
    expect(ex).toMatch(/<HdFastScroll [^>]*active letter="K"/);
    expect(ex).toMatch(/phoneSmall\([\s\S]*width:43px;height:43px[\s\S]*hd-q-sqart|hd-q-sqart" style="width:43px/);
  });
  it('fast scroll: dot only when idle, big letter box on the left when active', () => {
    expect(mount(HdFastScroll, { props: { position: .5, letter: 'J' } }).find('.hd-fast-scroll__letter').exists()).toBe(false);
    const a = mount(HdFastScroll, { props: { position: .5, active: true, letter: 'J' } });
    expect(a.find('.hd-fast-scroll__letter').text()).toBe('J');
    expect(a.find('.hd-fast-scroll__dot').exists()).toBe(false);
  });
  it('feed post photos are square, icons stay squircles', () => {
    expect(mount(HdEventsFeedItem, { props: { title: 't', time: 'now', image: 'x.png' } }).find('.hd-squircle').exists()).toBe(false);
    expect(mount(HdEventsFeedItem, { props: { title: 't', time: 'now', icon: 'mail' } }).find('.hd-squircle').exists()).toBe(true);
    const q = read('src/quasar/etesian-quasar.css');
    expect(q).toContain('.hd-quasar .q-carousel__thumbnail { border-radius: 0; }');
    expect(q).toMatch(/\.q-item__section--thumbnail img \{ width: 43px; height: 43px; border-radius: 0; object-fit: cover; \}/);
  });
  it('music playing item is #C4008F', () => expect(read('src/shell/apps/XMusic.vue')).toContain('--hd-accent: #C4008F'));
});

// 2026-10-25, n9-contacts-fastscroll*.png, n9-settings-main.png.
describe('N9 fast scroll and Settings main page', () => {
  const fs = read('src/components/HdFastScroll.vue');
  const secs = [{ letter: 'A', top: 14 }, { letter: 'K', top: 300 }, { letter: 'L', top: 600 }];
  it('idle: only the section letters on the right; swipe-scrolling adds the dimmed bar with the dot on top', () => {
    // 2026-11-20 (user): letters whenever the list scrolls; the bar and dot only while it moves; never drawn transparent
    expect(fs).toMatch(/--hd-fast-scroll-width: 47px;/);
    expect(fs).toContain('.hd-fast-scroll__bar { position: absolute; inset: 0; background: rgba(184,184,188,.7);');
    expect(fs).not.toMatch(/rgba\(184,184,188,0\)/);
    const w = mount(HdFastScroll, { props: { sections: secs, position: .2 } });
    expect(w.findAll('.hd-fast-scroll__sec').map((x) => x.text())).toEqual(['A', 'K', 'L']);
    expect(w.find('.hd-fast-scroll__bar').exists()).toBe(false);
    expect(w.find('.hd-fast-scroll__dot').exists()).toBe(false);
    const s = mount(HdFastScroll, { props: { sections: secs, position: .2, scrolling: true } });
    expect(s.find('.hd-fast-scroll__bar .hd-fast-scroll__dot').exists()).toBe(true);
    expect(s.find('.hd-fast-scroll__finger').exists()).toBe(false);
  });
  it('detects overflow from the container: no fast scroll when the list does not scroll; its scroll shows the bar', async () => {
    const el = document.createElement('div');
    Object.defineProperty(el, 'clientHeight', { value: 300 });
    let sh = 200; Object.defineProperty(el, 'scrollHeight', { get: () => sh });
    expect(mount(HdFastScroll, { props: { sections: secs, container: el } }).find('.hd-fast-scroll').exists()).toBe(false);
    sh = 900;
    const w = mount(HdFastScroll, { props: { sections: secs, container: el } });
    expect(w.find('.hd-fast-scroll__sec').exists()).toBe(true);
    expect(w.find('.hd-fast-scroll__bar').exists()).toBe(false);
    el.scrollTop = 300; el.dispatchEvent(new Event('scroll')); await w.vm.$nextTick();
    expect(w.find('.hd-fast-scroll__dot').exists()).toBe(true);
    expect(w.find('[role=scrollbar]').attributes('aria-valuenow')).toBe('50');
  });
  it('finger on the bar: dark band across the list up to the scroll band, big light letter at the left', () => {
    expect(fs).toMatch(/\.hd-fast-scroll__finger \{ position: absolute; left: 0; right: 0; z-index: 1; height: var\(--hd-fast-scroll-finger, 100px\);[^}]*background: rgba\(26,26,26,\.85\);/);
    expect(fs).toMatch(/\.hd-fast-scroll__letter \{[^}]*color: #fff; font: 200 72px/);
  });
  it('only when the list scrolls: scrollable=false draws nothing (the list takes its full width)', () => {
    expect(mount(HdFastScroll, { props: { sections: secs, scrollable: false } }).find('.hd-fast-scroll').exists()).toBe(false);
  });
  it('a touch brings the bar; the letters come only once the finger moves', async () => {
    const w = mount(HdFastScroll, { props: { sections: secs }, attachTo: document.body });
    const band = w.find('.hd-fast-scroll__band');
    (band.element as HTMLElement).getBoundingClientRect = () => ({ top: 0, height: 300, left: 0, right: 47, bottom: 300, width: 47, x: 0, y: 0, toJSON: () => ({}) });
    const fire = async (type: string, clientY = 0) => { band.element.dispatchEvent(new MouseEvent(type, { clientY, bubbles: true })); await w.vm.$nextTick(); };
    expect(w.find('.hd-fast-scroll').classes()).not.toContain('is-touched');
    await fire('pointerdown', 150);
    expect(w.find('.hd-fast-scroll').classes()).toContain('is-touched');
    expect(w.find('.hd-fast-scroll__finger').exists()).toBe(false);
    await fire('pointermove', 152);
    expect(w.find('.hd-fast-scroll__finger').exists()).toBe(false);
    await fire('pointermove', 170);
    expect(w.find('.hd-fast-scroll__letter').text()).toBe('K');
    await fire('pointerup');
    w.unmount();
  });
  it('dragging snaps section by section and emits one jump per section', async () => {
    const w = mount(HdFastScroll, { props: { sections: secs }, attachTo: document.body });
    const band = w.find('.hd-fast-scroll__band');
    (band.element as HTMLElement).getBoundingClientRect = () => ({ top: 0, height: 300, left: 0, right: 47, bottom: 300, width: 47, x: 0, y: 0, toJSON: () => ({}) });
    const fire = async (type: string, clientY = 0) => { band.element.dispatchEvent(new MouseEvent(type, { clientY, bubbles: true })); await w.vm.$nextTick(); };
    await fire('pointerdown', 10);
    await fire('pointermove', 40);
    await fire('pointermove', 110);
    await fire('pointermove', 130);
    await fire('pointermove', 290);
    expect(w.emitted('jump')).toEqual([[0, 'A'], [1, 'K'], [2, 'L']]);
    expect(w.find('.hd-fast-scroll__letter').text()).toBe('L');
    expect(w.find('.hd-fast-scroll__dot').exists()).toBe(false);
    await fire('pointerup');
    expect(w.find('.hd-fast-scroll__finger').exists()).toBe(false);
    expect(w.find('.hd-fast-scroll').classes()).not.toContain('is-touched');
    w.unmount();
  });
  it('contacts: brand header, search, dark squircle initials, + left and ≡ right, no Back; list snaps to the section', () => {
    const ex = read('src/stories/quasar/Examples.stories.ts');
    const c = ex.slice(ex.indexOf('const contactsList'), ex.indexOf('const cPeople'));
    expect(c).toContain("head('Contacts', '', '#0A7FD6')");
    expect(c).toContain("<q-footer><q-toolbar>${tool('add', 'New contact')}${tool('lines', 'Menu')}</q-toolbar></q-footer>");
    expect(c).not.toContain('${back}');
    expect(c).toMatch(/q-input rounded outlined dense placeholder="Search"/);
    expect(c).toMatch(/\.hd-q-cav \{[^}]*background: linear-gradient\(#3a3a3a, #0a0a0a\); color: #fff; font: 700/);
    expect(ex).toContain('@jump="(i) => (at = secs[i].top - 14)"');
  });
  it('Settings main page: plain rows on top, icon list, no tiles, no bottom bar', () => {
    const pg = read('src/stories/pages/Examples.stories.ts');
    const q = pg.slice(pg.indexOf('export const OSSettingsQuick'), pg.indexOf('export const OSSettingsPinMenu'));
    expect(q).not.toMatch(/x-set__q(i|uick)/);
    expect(q).not.toContain('HdToolBar');
    for (const t of ['Flight mode', 'Internet connection', 'Mobile network', 'Brightness']) expect(pg).toContain(t);
    expect(pg).toContain("['bluetooth', 'Bluetooth'], ['music', 'Sounds and vibration'], ['photo', 'Wallpaper'], ['clock', 'Time and language']");
  });
});

// 2026-10-25: Messaging / Accounts / Store from the N9, toolbar tabs, contacts snapped under K.
import HdEmptyState from '../src/components/HdEmptyState.vue';
import HdToolBar from '../src/components/HdToolBar.vue';
import HdTabButton from '../src/components/HdTabButton.vue';
describe('Messaging, Accounts, Store, tabs', () => {
  const m = read('src/stories/pages/Messaging.stories.ts');
  it('contacts finger-on-bar example shows the list snapped to K', () => {
    const ex = read('src/stories/quasar/Examples.stories.ts');
    expect(ex).toMatch(/active letter="K" :sections="secs\.map\(\(x\) => \(\{ \.\.\.x, top: x\.top - kTop \}\)\)"[^\n]*'kTop'\)/);
    expect(ex).toContain("kTop: cSecs.find((x) => x.letter === 'K')!.top - SEC / 2");
  });
  it('empty state: no chrome, light grey text, stacked dark lit buttons', () => {
    const w = mount(HdEmptyState, { props: { text: 'Nothing yet', actions: ['Send a text', 'Add chat account'] } });
    expect(w.findAll('.hd-empty-state__btn').map((b) => b.text())).toEqual(['Send a text', 'Add chat account']);
    const css = read('src/components/HdEmptyState.vue');
    expect(css).toMatch(/font: 200 37px\/1\.2 var\(--hd-font-family-light\)/);
    expect(css).toContain('#1A1A1C');
    expect(css).toMatch(/\.hd-empty-state__btn\.hd-button \{ --hd-btn-h: 33px;/);
    expect(w.findAll('.hd-empty-state__btn.hd-button--dark.hd-sqf')).toHaveLength(2);
    const e = m.slice(m.indexOf('export const MessagingEmpty'), m.indexOf('export const MessagingCompose'));
    expect(e).not.toContain('HdToolBar');
  });
  it('compose: sheet with Cancel + title, blue chip, counter, Send, keyboard, no toolbar', () => {
    const c = m.slice(m.indexOf('export const MessagingCompose'), m.indexOf('export const MessagingConversation'));
    for (const t of ['Cancel', 'New text message', 'xm-chip', '155<small>(1)</small>', 'xm-send', '${keyboard}']) expect(c).toContain(t);
    expect(read('src/components/HdKeyboard.vue')).toContain('?123'); expect(read('src/stories/parts/N9Keyboard.vue')).toContain('<HdKeyboard'); expect(m).toContain('<N9Keyboard />');
    expect(c).not.toContain('HdToolBar');
  });
  it('conversation as captured on the N9: received cyan on the right (tail top-right), sent white on the left (tail bottom-left), Send only in the keyboard strip', () => {
    expect(m).toMatch(/\.xm-bub--in \{ align-self: flex-end;[^}]*border-top-right-radius: 0; background: linear-gradient\(#31B6D5, #08A5CD 12px\)/);
    expect(m).toMatch(/\.xm-bub--out \{ align-self: flex-start;[^}]*border-bottom-left-radius: 0; background: linear-gradient\(#FFFAFF, #F6F6F6\)/);
    expect(m).not.toContain('unverified guess');
    expect(m).not.toContain('<button v-if="draft"'); // Send lives in the keyboard strip, not the composer
  });
  it('group conversation: received on the left by the sender\'s picture, tail top-left pointing at it; sent on the right', () => {
    expect(m).toContain("name: 'Messaging: group conversation'");
    expect(m).toMatch(/\.xm-grow > \.xm-bub--in \{[^}]*border-top-left-radius: 0/);
    expect(m).toMatch(/\.xm-grow > \.xm-bub--in::after \{[^}]*left: -8px; transform: scaleX\(-1\)/); // the outlined tail, mirrored
    expect(m).toContain('.xm-grow--me { flex-direction: row-reverse; }');
  });
  it('page owned by another app: owner icon instead of Back', () => {
    const w = mount(HdToolBar, { props: { variant: 'dark', owner: { icon: 'wrench', label: 'Accounts' } } });
    expect(w.find('.hd-toolbar__back').exists()).toBe(false);
    expect(w.find('.hd-toolbar__owner').attributes('aria-label')).toBe('Accounts');
    expect(m).toContain(`:owner="{ icon: 'wrench', label: 'Accounts' }"`);
  });
  it('no third-party trademarks in the samples', () => expect(m).not.toMatch(/Skype|Facebook|Google|Nokia|Ovi/));
  it('selected toolbar tab is a lighter full-height square-edged cell', () => {
    expect(mount(HdTabButton, { props: { label: 'Home', icon: 'home', selected: true } }).classes()).not.toContain('hd-sq');
    expect(read('src/components/HdTabButton.vue')).toMatch(/\.hd-tab-button--icon \{ align-self: stretch; min-width: 64px; height: auto; border: 0; border-radius: 0;/);
    expect(read('src/components/HdToolBar.vue')).toContain('.hd-toolbar--light { --hd-tab-selected: linear-gradient(#F4F4F5, #D2D2D5); }');
    const q = read('src/quasar/etesian-quasar.css');
    expect(q).toMatch(/\.q-footer \.q-tab::before \{ left: 0; top: 0; right: 0; bottom: 0;[^}]*mask-image: none; \}/);
    expect(q).toContain('.hd-quasar .q-footer .q-tab--active::before { background: linear-gradient(#F4F4F5, #D2D2D5); }');
  });
  it('store: plain header, hero with dark title band, Featured band, FREE, tabs with Back', () => {
    const st = m.slice(m.indexOf('export const StoreHome'));
    for (const t of ['xm-store-h">Store', 'Welcome to the Store', 'xm-feat">Featured', 'FREE', '<HdToolBar back', 'HdTabBar']) expect(st).toContain(t);
  });
});

// 2026-10-25 (measured): first / last centres 44 n9px from the edges, the rest evenly spaced; tabs in equal cells; one button left or right; actions hit only their squircle.
import HdToolIcon from '../src/components/HdToolIcon.vue';
describe('bottom bar layout', () => {
  const tb = read('src/components/HdToolBar.vue');
  const q = read('src/quasar/etesian-quasar.css');
  it('several buttons: space-between with the 44 n9px edge inset (not equal slots), groups dissolved; tabs equal cells', () => {
    expect(tb).toContain('--hd-toolbar-inset: calc(88px / 3 - 20px);');
    expect(tb).toMatch(/display: flex; justify-content: space-between; align-items: center; height: var\(--hd-size-toolbar\); padding: 0 var\(--hd-toolbar-inset\);/);
    expect(tb).toContain('.hd-toolbar__back { margin: 0 3px; }');
    expect(tb).toMatch(/\.hd-toolbar:has\(\.hd-tab-button--icon\):not\(:has\(\.hd-toolbar__back, \.hd-toolbar__owner, \.hd-tool-icon\)\) \{ display: grid; grid-auto-flow: column; grid-auto-columns: minmax\(0, 1fr\); justify-items: center; padding: 1px 0 0; \}/); // 2026-12-13: the selected cell covered the top line
    // 2026-12-13: a bar mixing back / actions with tabs went to equal cells, so its first and last buttons left the edges
    expect(tb).toContain('.hd-toolbar:not(.hd-toolbar--tabbed):has(.hd-toolbar__back, .hd-toolbar__owner, .hd-tool-icon) .hd-tab-button--icon { flex: none; align-self: center; width: 40px; height: 40px; min-width: 0; padding: 0; opacity: 1; background: transparent;');
    // and those are buttons: no selected cell, the squircle only on hover / press
    expect(tb).not.toMatch(/__back, \.hd-toolbar__owner, \.hd-tool-icon\) \.hd-tab-button--icon\.is-selected/);
    // the third-party tabbed bar (Warehouse) opts in: Back and the menu disable, labelled tabs show their words
    const t = mount(HdToolBar, { props: { tabbed: true, back: true, backDisabled: true, menu: true, menuDisabled: true } });
    expect(t.classes()).toContain('hd-toolbar--tabbed');
    // Back and the menu keep button size at the edges; only the tabs between share the width
    expect(tb).toContain('.hd-toolbar--tabbed .hd-toolbar__back, .hd-toolbar--tabbed .hd-tool-icon { flex: none; align-self: center; }');
    expect(tb).toContain('.hd-toolbar--tabbed .hd-tab-button--icon { flex: 1 1 0; min-width: 0; }');
    expect(t.get('.hd-toolbar__back').attributes('disabled')).toBeDefined();
    expect(t.get('.hd-tool-icon').attributes('disabled')).toBeDefined();
    expect(88 / 3).toBeCloseTo(44 * 2 / 3);
    expect(tb).toContain('.hd-toolbar__side, .hd-toolbar__center, .hd-toolbar .hd-tab-bar { display: contents; }');
    expect(q).toContain('.q-footer .q-toolbar:not(.hd-q-free) { display: flex; justify-content: space-between; align-items: center; padding: 0 calc(88px / 3 - var(--hd-size-touch-target) / 2); }');
    const ex = read('src/stories/quasar/Examples.stories.ts');
    expect(ex).not.toMatch(/<q-footer[^`]*<q-space \/>/);
  });
  it('one button: left or right by action', () => {
    expect(mount(HdToolBar, { props: { back: true } }).classes()).toContain('hd-toolbar--start');
    expect(mount(HdToolBar, { props: { align: 'end' }, slots: { right: '<button>≡</button>' } }).classes()).toContain('hd-toolbar--end');
    const many = mount(HdToolBar, { props: { back: true }, slots: { default: '<button>a</button><button>b</button>' } });
    expect(many.classes().some((c) => c === 'hd-toolbar--start' || c === 'hd-toolbar--end')).toBe(false);
    expect(tb).toContain('.hd-toolbar--end { justify-content: flex-end; }');
    expect(q).toContain('.hd-quasar .q-footer .q-toolbar.hd-q-bar--end { justify-content: flex-end; }');
  });
  // 2026-12-13: transparent buttons show their box only on hover and press, like header links
  it('plain text buttons draw a squircle-half box only on hover and press', async () => {
    const { default: HdButton } = await import('../src/components/HdButton.vue');
    expect(mount(HdButton, { props: { variant: 'plain' }, slots: { default: 'Cancel' } }).classes()).toContain('hd-sqh');
    expect(read('src/components/HdButton.vue')).toContain('.hd-button--plain.hd-sqh:hover:not(:disabled) {');
  });
  it('action buttons hit only their squircle; only tabs fill the slot', () => {
    expect(tb).toContain('.hd-toolbar .hd-tool-icon { width: 40px; height: 40px; }');
    expect(tb).toContain('.hd-toolbar .hd-tab-button--icon { justify-self: stretch; align-self: stretch; }');
    expect(read('src/components/HdToolIcon.vue')).toContain('--hd-sq-size: 40px');
    expect(mount(HdToolIcon, { props: { icon: 'add', label: 'Add' } }).classes()).toContain('hd-sq');
  });
  it('documented on the toolbar and the Buttons page', () => {
    expect(tb).toContain('44 n9px (29.33px) from the bar edges');
    expect(read('src/stories/Buttons.stories.ts')).toContain('not equal-width slots');
    expect(read('src/stories/Buttons.stories.ts')).toContain('Bottom bar layout');
  });
});

// 2026-10-25: the phone's answer to every Android 16 gap, as mocks (agreed, built or declined: not proposals).
import PhoneV2 from '../src/stories/explorations/phone2/PhoneV2.vue';
import { STATES, STATUS, CORE, SMALL, NO_MOCK, LEAVE_OUT, QUESTIONS, storyId, type P2State } from '../src/stories/explorations/phone2/states';
describe('Phone: Android features', () => {
  const all = [...CORE, ...SMALL];
  it('every gap row is either mocked or listed as done / left out', () => {
    const covered = new Set([...all.flatMap((s) => STATES[s].gaps), ...NO_MOCK.map((r) => r[0])]);
    for (let n = 1; n <= 33; n++) expect(covered.has(n), `gap #${n}`).toBe(true);
  });
  it('every state renders a 360 x 640 phone with 7px app corners', () => {
    for (const s of all) expect(mount(PhoneV2, { props: { state: s } }).attributes('data-state')).toBe(s);
    const v = read('src/stories/explorations/phone2/PhoneV2.vue');
    expect(v).toMatch(/\.p2 \{ position: relative; width: 360px; height: 640px;/);
    expect(v).toMatch(/\.p2__app \{[^}]*border-radius: 7px 7px 0 0;/);
  });
  it('every mock is tagged with what became of it (2026-11-01: they are decisions, not proposals)', () => {
    const tag = (s: P2State) => mount(PhoneV2, { props: { state: s } }).find('.p2__status').text();
    for (const s of all) expect(STATUS[s], s).toBeTruthy();
    expect(tag('power')).toBe('Built'); expect(tag('banner')).toBe('Built, changed'); expect(tag('lock-music')).toBe('Not built yet');
    expect(tag('split-drag')).toBe('Declined'); expect(tag('back-callback')).toBe('Partly built');
    // a built mock names its device test, and that test exists on the phone side
    for (const s of all.filter((x) => STATUS[x][0] === 'built')) expect(STATUS[s][1], s).toMatch(/^[a-z_0-9]+/);
    expect(read('src/stories/explorations/phone2/PhoneV2.vue') + read('src/stories/explorations/phone2/states.ts')).not.toMatch(/Proposal/);
  });
  it('status menu matches n9-status-menu.png: no panel card, Profile segments, flat magenta Volume, squircle rows, no switches', () => {
    const w = mount(PhoneV2, { props: { state: 'status-more' } });
    expect(w.findAll('.p2-seg > span').map((e) => e.text())).toEqual(['Silent', 'Beep', 'Ringing']);
    expect(w.find('.p2-fill').exists()).toBe(true);
    expect(w.find('.p2-sm .hd-slider, .p2-sm .hd-switch, .p2-sm input[type=range]').exists()).toBe(false);
    expect(w.findAll('.p2-row .hd-squircle').length).toBe(3);
    expect(w.text()).toContain('Transfers');
    expect(w.text()).not.toMatch(/\bMore\b/);
    const v = read('src/stories/explorations/phone2/PhoneV2.vue');
    expect(v).toMatch(/\.p2-fill i \{[^}]*background: #C800B4/);
    expect(v).not.toMatch(/\.p2-(sm|fill|seg)[^{]*\{[^}]*(border-radius|box-shadow)/);
  });
  it('status menu customisation: toggle strip placements, max rows + handle (not a row), swipe pull, edit, settings page', () => {
    const m = (st: string) => mount(PhoneV2, { props: { state: st as never } });
    const c = m('status-more');
    expect(c.findAll('.p2-sm__rows .p2-row').length).toBe(3);
    expect(c.find('button.p2-handle-line').attributes('aria-label')).toBe('Show 3 more rows');
    expect(c.find('.p2-handle-line').classes()).not.toContain('p2-row');
    expect(c.find('.p2-tg').element.previousElementSibling?.className).toBe('p2-fill');
    // Belle toggle caps (2026-11-22), as the ROM's status menu: six, each a BelleCap that slides between off and on.
    expect(c.findAll('.p2-tg [role=switch] .bcap').length).toBe(6);
    expect(c.find('[aria-label=Flashlight] .hd-icon').html() + c.find('[aria-label="Mobile data"] .hd-icon').html()).not.toMatch(/M12 2l3|phone/);
    expect(read('src/stories/explorations/phone2/PhoneV2.vue')).toMatch(/\['torch', 'Flashlight'[\s\S]*\['data', 'Mobile data'/);
    const o = m('status-more-open');
    expect(o.find('.p2-tg').element.previousElementSibling?.className).toBe('p2-seg');
    expect(o.findAll('.p2-row--pulled').length).toBe(3);
    expect(o.find('.p2-sm--pull').exists()).toBe(true);
    const e = m('status-edit');
    expect(e.findAll('.p2-blk').length).toBe(7);
    expect(e.findAll('.p2-blk > .p2-x').length).toBe(7);
    expect(e.findAll('.p2-blk > .p2-x:not(.p2-pen)').length).toBe(6);
    expect(e.findAll('.p2-blk [aria-label="Drag to reorder"]').length).toBe(7);
    expect(e.find('.p2-blk--drag').text()).toContain('Brightness');
    expect(e.findAll('.p2-add .p2-add__plus.hd-sq').length).toBe(4);
    expect(e.text()).toContain('Add item');
    const b = m('status-brightness');
    expect(b.find('[role=slider][aria-label=Brightness] i').attributes('style')).toContain('rgb(42, 134, 216)');
    expect(b.find('[role=slider] .hd-slider, [role=slider] input').exists()).toBe(false);
    expect(b.findAll('.p2-sm__label').map((l) => l.text())).toEqual(['Profile', 'Volume', 'Brightness']);
    expect(m('privacy').find('.p2-tg, .p2-handle-line').exists()).toBe(false);
    expect(m('privacy').findAll('.p2-sm__rows .p2-row').length).toBe(7);
    const st = m('status-settings').text();
    for (const t of ['Sliders', 'Brightness', 'Add slider', 'Toggle strip', 'Below Profile', 'Below Volume', 'Below the rows', 'Visible rows', 'All', 'Swipe down', 'Both']) expect(st).toContain(t);
  });
  it('squircle rule: no border-radius on phone mock icon tiles, avatars, badges or icon buttons', () => {
    const v = read('src/stories/explorations/phone2/PhoneV2.vue');
    const allowed = ['p2-mu', 'p2-wt', 'p2__status', 'p2-extra', 'p2-sb__rec', 'p2__app', 'p2-menu__card', 'p2-code i', 'p2-send', 'p2-kb span'];
    for (const m of v.matchAll(/^\.([^{]+)\{[^}]*border-radius/gm)) expect(allowed.some((a) => m[1].includes(a)), m[1]).toBe(true);
    expect(v).not.toMatch(/(tile|avatar|icon|badge|p2-x)[^{]*\{[^}]*border-radius/);
    expect(read('src/components/HdSlider.vue')).toMatch(/slider-thumb \{[^}]*border: 0; background: var\(--hd-slider-thumb\)/);
  });
  it('web leakage gone: no chips, no light card sheet, snooze via a sheet row; extras are optional', () => {
    const v = read('src/stories/explorations/phone2/PhoneV2.vue');
    for (const c of ['p2-snz', 'p2-prof__p', 'p2-sheet', 'BelleWidget kind="switch"', 'HdSlider']) expect(v).not.toContain(c);
    expect(mount(PhoneV2, { props: { state: 'events-sheet' } }).find('.p2-menu').text()).toContain('Snooze');
    const ex = mount(PhoneV2, { props: { state: 'extras' } });
    const names = [...CORE, ...SMALL].map((s) => STATES[s].extra).filter(Boolean);
    expect(ex.findAll('.p2-set .hd-switch').length).toBe(new Set(names).size);
    expect(ex.findAll('input:checked').length).toBe(0);
    for (const s of [...CORE, ...SMALL]) if (STATES[s].extra) expect(mount(PhoneV2, { props: { state: s } }).find('.p2-extra').text()).toBe('Optional · off by default');
    expect(mount(PhoneV2, { props: { state: 'banner' } }).find('.p2-extra').exists()).toBe(false);
  });
  it('N9 slider: thin dark groove, accent fill, end icons outside the track', () => {
    const w = mount(HdSlider, { props: { label: 'Brightness', modelValue: 40, startIcon: 'star', endIcon: 'star' } });
    expect(w.findAll('.hd-slider__end').length).toBe(2);
    expect(read('src/components/HdSlider.vue')).toMatch(/height: 4px;/);
  });
  it('heads-up banner has no buttons and animates drop / hold / swipe up', () => {
    const w = mount(PhoneV2, { props: { state: 'banner' } });
    expect(w.find('.p2-banner').exists()).toBe(true);
    expect(w.find('.p2-banner button').exists()).toBe(false);
    expect(read('src/stories/explorations/phone2/PhoneV2.vue')).toMatch(/@keyframes p2-banner \{ 0% \{ transform: translateY\(-140%\); opacity: 0; \}/);
    expect(w.find('.p2-banner .hd-lock-card, .p2-banner [class*="hd-lock"]').exists()).toBe(true);
    expect(w.find('.p2-tags').element.parentElement?.classList.contains('p2')).toBe(true); expect(w.find('.p2-tags--banner').exists()).toBe(true);
  });
  it('album art, screenshot thumbnail and gallery are content shown as is', () => {
    const v = read('src/stories/explorations/phone2/PhoneV2.vue');
    expect(read('src/shell/widgets/BelleWidget.vue')).toMatch(/class="bw-music__art"[^>]*role="img"/);
    expect(v).toMatch(/class="p2-info__thumb"/);
    expect(v.slice(v.indexOf('<template>'))).not.toMatch(/<HdSquircle[^>]*(art|Screenshot)/);
  });
  it('docs page lists every mock with its story id, the leave-out list and the open questions', () => {
    const mdx = read('src/stories/guide/Phone.mdx');
    for (const k of ['storyId(s)', 'STATUS_LABEL[STATUS[s][0]]', 'LEAVE_OUT.map', 'QUESTIONS.map', 'NO_MOCK.map']) expect(mdx).toContain(k);
    expect(mdx).toContain('<Meta title="Guide/The phone" />'); expect(mdx).not.toMatch(/v2/); expect(mdx).not.toMatch(/[Pp]roposal|Roadmap/);
    expect(storyId('banner')).toBe('phone-android-features--all-features'); // one page story holds every state
    expect(LEAVE_OUT.map((l) => l[0])).toEqual(expect.arrayContaining(['One-handed mode', 'Bubbles', 'App pairs']));
    expect(QUESTIONS.length).toBe(2); // the rest were answered by building them
  });
  it('no third-party trademarks', () => expect(read('src/stories/explorations/phone2/PhoneV2.vue') + read('src/stories/explorations/phone2/states.ts')).not.toMatch(/Google|Skype|Facebook|Nokia|Ovi|Spotify|WhatsApp/));
});

// 2026-10-25: edit modes (✕ right, handle left), N9 Back arrow geometry, identical edit-bar buttons.
import { BACK_ARROW_PATH } from '../src/components/backArrow';
import HdTaskEditBar from '../src/components/HdTaskEditBar.vue';
describe('edit modes, Back, edit bar', () => {
  it('✕ remove badge always right of the item, drag handle left', () => {
    for (const st of ['status-edit', 'status-settings'] as const) {
      const w = mount(PhoneV2, { props: { state: st } });
      for (const el of w.findAll('.p2-blk, .p2-set').filter((e) => e.find('.p2-x').exists() || e.find('.p2-handle').exists())) {
        const kids = [...el.element.children];
        const x = kids.findIndex((k) => k.classList.contains('p2-x') && !k.classList.contains('p2-pen')); const h = kids.findIndex((k) => k.classList.contains('p2-handle'));
        if (x >= 0) {
          expect(x, st).toBe(kids.length - 1);
          const badge = kids[x];
          expect(badge.classList.contains('hd-squircle') || !!badge.querySelector('.hd-squircle'), 'badge is a squircle').toBe(true);
          expect(badge.querySelector('.hd-squircle svg.p2-x__g') ?? (badge.classList.contains('hd-squircle') && badge.querySelector('svg.p2-x__g')), '✕ inside the squircle').toBeTruthy();
          expect(badge.querySelector('svg.p2-x__g path')?.getAttribute('d'), 'badge contains the ✕').toMatch(/^M9\.3 9\.3/);
          expect(badge.querySelector('svg.p2-x__g path')?.getAttribute('stroke')).toBe('#fff');
          expect(el.element.contains(badge)).toBe(true);
        }
        if (h >= 0) expect(h, st).toBe(0);
      }
    }
    expect(read('src/stories/explorations/phone2/PhoneV2.vue')).toMatch(/\.p2-x \{ flex: none; margin-left: auto; \}/);
    expect(read('src/stories/explorations/phone2/PhoneV2.vue')).not.toMatch(/p2-x[^{]*\{[^}]*position: static/);
    const ed = mount(PhoneV2, { props: { state: 'status-edit' } });
    expect(ed.findAll('.p2-tg__t .p2-x').length, 'no per-tile badges in the menu edit mode').toBe(0);
    const tb = ed.findAll('.p2-blk').find((b) => b.find('.p2-tgblk').exists())!;
    expect(tb.find('.hd-button').exists()).toBe(false);
    const pen = tb.element.lastElementChild!;
    expect(pen.classList.contains('p2-pen')).toBe(true);
    expect(pen.getAttribute('aria-label') ?? pen.querySelector('[aria-label]')?.getAttribute('aria-label')).toBe('Edit toggles');
    const box = (el: Element) => [((el.querySelector('.hd-squircle') ?? el).getAttribute('style') ?? '').replace(/--hd-sq-fill:[^;]*;?|background[^;]*;?/g, ''), el.querySelector('svg.p2-x__g')?.getAttribute('width'), el.querySelector('svg.p2-x__g')?.getAttribute('height'), el.className.replace(' p2-pen', '')];
    expect(box(pen), 'pencil badge = ✕ badge box').toEqual(box(ed.find('.p2-blk > .p2-x:not(.p2-pen)').element));
    expect(tb.find('[aria-label="Remove Toggles"]').exists(), 'the strip cannot be removed').toBe(false);
    expect(read("src/stories/explorations/phone2/PhoneV2.vue")).toContain(`class="p2-x p2-pen" color="linear-gradient(#FFFFFF, #ECECEE 50%, #CFCFD3)"`);
    const em = mount(PhoneV2, { props: { state: 'status-edit-empty' } });
    expect(em.find('.p2-tg-empty').text()).toContain('No toggles — tap ✎ to add');
    expect(em.findAll('.p2-tg-empty svg path[stroke-dasharray]').length).toBe(6);
    expect(em.find('.p2-tg').exists()).toBe(false);
    expect(em.find('.p2-pen').exists()).toBe(true);
    const ns = mount(PhoneV2, { props: { state: 'status-no-strip' } });
    expect(ns.find('.p2-tg, .p2-tg-empty').exists()).toBe(false);
    expect(ns.find('.p2-fill').element.nextElementSibling?.className).toContain('p2-sm__rows');
    const te = mount(PhoneV2, { props: { state: 'toggles-editor' } });
    expect(te.findAll('.p2-set--tile:not(.p2-set--avail)').length).toBe(6);
    for (const r of te.findAll('.p2-set--tile:not(.p2-set--avail)')) { const k = [...r.element.children]; expect(k[0].classList.contains('p2-handle')).toBe(true); expect(k[k.length - 1].querySelector('svg.p2-x__g path')).toBeTruthy(); }
    expect(te.find('.p2-sec').text()).toBe('Available');
    expect(te.text()).toContain('VPN switch · from an app');
    const two = mount(PhoneV2, { props: { state: 'status-two-rows' } });
    expect(two.findAll('.p2-tg [role=switch]').length).toBe(10);
    expect(read('src/stories/explorations/phone2/PhoneV2.vue')).toContain('.p2-tg { display: grid; grid-template-columns: repeat(6, auto); justify-content: space-between;');
    expect(mount(PhoneV2, { props: { state: 'status-settings' } }).text()).toContain('Opens the toggles editor');
    expect(read('src/shell/widgets/BelleWidget.vue')).toMatch(/\.bw-close \{[^}]*right: -22px;/);
    expect(read('src/components/HdTaskCard.vue')).toMatch(/\.hd-task-card__close \{[\s\S]*?right: calc/);
  });
  it('Back arrow: bounding box (with stroke) centred ±1px and padded inside the 33px squircle', () => {
    const n = BACK_ARROW_PATH.match(/-?\d+(\.\d+)?/g)!.map(Number);
    const xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1), k = 33 / 24, sw = 2.6 / 2;
    const [x0, x1, y0, y1] = [Math.min(...xs) - sw, Math.max(...xs) + sw, Math.min(...ys) - sw, Math.max(...ys) + sw].map((v) => v * k);
    expect(Math.abs((x0 + x1) / 2 - 16.5)).toBeLessThanOrEqual(1);
    expect(Math.abs((y0 + y1) / 2 - 16.5)).toBeLessThanOrEqual(1);
    expect(x0).toBeGreaterThanOrEqual(6); expect(33 - x1).toBeGreaterThanOrEqual(6);
    expect((x1 - x0) / 33).toBeGreaterThan(.5); expect((x1 - x0) / 33).toBeLessThan(.62);
    const tb = mount(HdToolBar, { props: { back: true } });
    expect(tb.find('.hd-toolbar__back svg').attributes()).toMatchObject({ width: '33', height: '33' });
    expect(tb.find('.hd-toolbar__back path').attributes('d')).toBe(BACK_ARROW_PATH);
    expect(read('src/stories/quasar/Examples.stories.ts')).toContain('${BACK_ARROW_PATH}');
    expect(read('src/components/HdToolBar.vue') + read('src/quasar/etesian-quasar.css')).toContain('--hd-sq-ring: rgba(255,255,255,.1)');
  });
  it('all edit-bar buttons are the same HdButton dark / bar', () => {
    const w = mount(HdTaskEditBar, { props: { closeAllLabel: 'Add item' } });
    const b = w.findAll('.hd-task-edit-bar button');
    expect(b.length).toBe(2);
    expect(b[0].classes().sort()).toEqual(b[1].classes().sort());
    expect(b[0].classes()).toEqual(expect.arrayContaining(['hd-button--dark', 'hd-button--bar']));
    for (const f of ['src/stories/explorations/phone2/PhoneV2.vue', 'src/stories/BelleWidgets.stories.ts', 'src/stories/Home.stories.ts']) expect(read(f)).not.toMatch(/hd-task-edit-bar__btn|class="[^"]*edit-bar__done/);
  });
});

describe('phone mock review pass', () => {
  it('dev tags sit in the status bar (never over content); sheets are the N9 toolbar menu', () => {
    for (const st of ['events-sheet', 'lock-music', 'status-edit'] as const) {
      const w = mount(PhoneV2, { props: { state: st } });
      for (const t of w.findAll('.p2-extra, .p2__status')) expect(t.element.closest('.p2-tags'), st).toBeTruthy();
      expect(read('src/stories/explorations/phone2/PhoneV2.vue')).toContain('.p2-tags { position: absolute; z-index: 12; left: 50%; top: 4px;');
    }
    const v = read('src/stories/explorations/phone2/PhoneV2.vue');
    expect(v).toContain('.p2-menu__card::before { content: \'\'; position: absolute; z-index: -2; inset: -12px; background: #DCDADE; }');
    expect(v).toMatch(/\.p2-menu \{[^}]*padding: 0 11px 11px; background: rgba\(0,0,0,\.45\);/);
    expect(mount(PhoneV2, { props: { state: 'events-sheet' } }).findAll('.p2-menu__r').map((r) => r.text().split('15')[0])).toEqual(['Reply', 'Mark as read', 'Snooze', 'Dismiss']);
  });
});

import * as Msg from '../src/stories/pages/Messaging.stories';
import { composeStories } from '@storybook/vue3-vite';
describe('N9 composer: Send / counter / attach live in the keyboard strip', () => {
  const M = composeStories(Msg);
  it('idle conversation: field + service icon only, no Send, no counter', () => {
    const w = mount(M.MessagingConversation());
    expect(w.find('.xm-compose .hd-squircle').exists()).toBe(true);
    expect(w.find('.xm-send, .xm-count, .xm-strip, .xm-kb').exists()).toBe(false);
  });
  it('typing: composer, then the white strip (attach, emoticon, counter, Send), then the keys', () => {
    for (const st of [M.MessagingConversationTyping, M.MessagingCompose]) {
      const w = mount(st());
      expect(w.find('.xm-compose .xm-send, .xm-body .xm-send').exists()).toBe(false);
      const strip = w.find('.xm-strip');
      expect(strip.find('.xm-send').text()).toBe('Send');
      expect(strip.find('.xm-count').text()).toMatch(/^\d+\(1\)$/);
      expect(strip.element.nextElementSibling?.classList.contains('xm-kb')).toBe(true);
    }
  });
  it('phone mock inline reply uses the same split', () => {
    const w = mount(PhoneV2, { props: { state: 'events-reply' } });
    expect(w.find('.p2-reply__f .p2-send').exists()).toBe(false);
    expect(w.find('.p2-kstrip .p2-send').exists()).toBe(true);
    expect(w.find('.p2-kstrip').element.nextElementSibling?.classList.contains('xm-kb')).toBe(true);
  });
});

describe('one N9 keyboard everywhere', () => {
  it('every mock keyboard has Shift and Backspace on the third row', () => {
    const M = composeStories(Msg);
    const ws = [mount(M.MessagingCompose()), mount(M.MessagingConversationTyping()), mount(PhoneV2, { props: { state: 'events-reply' } })];
    for (const w of ws) { const row = w.findAll('.xm-kb > div')[2]; expect(row.find('[aria-label=Shift]').exists()).toBe(true); expect(row.find('[aria-label=Backspace]').exists()).toBe(true); }
    expect(read('src/stories/explorations/phone2/PhoneV2.vue')).not.toContain('p2-kb');
  });
});

describe('readable grey text on black (N9 sampled)', () => {
  const lum = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const onBlack = (h: string) => (lum(h) + .05) / .05;
  it('dark secondary / tertiary tokens reach 4.5:1 on #000', () => {
    const t = read('src/styles/tokens.css'); const d = t.slice(t.indexOf('[data-hd-mode="dark"], .hd-mode-dark'));
    for (const k of ['secondary', 'tertiary']) { const h = d.match(new RegExp(`--hd-c-fg-${k}: (#[0-9A-Fa-f]{6})`))![1]; expect(onBlack(h), k).toBeGreaterThanOrEqual(4.5); }
  });
  it('phone mock is dark-themed and uses no dark grey text outside light surfaces / dimmed layers', () => {
    expect(mount(PhoneV2, { props: { state: 'events-reply' } }).classes()).toContain('hd-theme-dark');
    const v = read('src/stories/explorations/phone2/PhoneV2.vue');
    const light = /p2-wt|p2-sugg|p2-reply|p2-row--light|p2-appbg|p2-kstrip|p2-count|p2-seg|p2-dimmed|p2-tg--avail|p2-card|p2-share/;
    for (const m of v.matchAll(/^([^{\n]+)\{([^}]*)\}/gm)) for (const c of m[2].matchAll(/(?:^|[;\s])color: (#[0-9A-Fa-f]{6})/g)) {
      const h = c[1]; const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
      if (Math.max(r, g, b) - Math.min(r, g, b) < 24 && !light.test(m[1])) expect(onBlack(h), `${m[1]} ${h}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

// fg-tertiary must come from tokens.json (tokens.css is generated and gets overwritten), 2026-10-25
describe('tertiary text token survives regeneration', () => {
  it('is defined in tokens.json and in the generated tokens.css', () => {
    const fs = require('node:fs');
    expect(fs.readFileSync(`${process.cwd()}/tokens/tokens.json`, 'utf8')).toContain('"fg-tertiary"');
    expect(fs.readFileSync(`${process.cwd()}/src/styles/tokens.css`, 'utf8')).toMatch(/--hd-c-fg-tertiary: #A0A0A0;/);
  });
});

describe('status music', () => {
  it('07 shows the music row (art as is, title, ⏸) without the dialog; 07b the Play on dialog over a ≥90% backdrop', () => {
    const a = mount(PhoneV2, { props: { state: 'status-music' } });
    expect(a.find('.p2-sm .bw-music .bw-music__art[role=img]').exists()).toBe(true);
    expect(a.find('.bw-mlarge').exists()).toBe(false);
    expect(a.findAll('.bw-music__ctl .btr__b').length).toBe(3); expect(a.find('.bw-music__out').text()).toBe('Headset');
    expect(mount(BelleWidget, { props: { kind: 'music' } }).find('.bw-music__title').text()).toBe('Go to Music library');
    const e = mount(BelleWidget, { props: { kind: 'music-large' } });
    expect(e.find('.bw-mlarge__art--empty').text()).toBe('Go to Music library'); expect(e.attributes('data-cells')).toBe('4x3');
    expect(read('docs/22-home-widgets.md')).toMatch(/music-large[^\n]*belle-music-widget-large/);
    expect(mount(PhoneV2, { props: { state: 'status-music-output' } }).find('.bw-music').exists()).toBe(true);
    const d = mount(PhoneV2, { props: { state: 'dictionary-tracker' } });
    expect(d.find('.p2-wordwrap > .p2-cur + .p2-wt').exists()).toBe(true);
    expect(a.find('.p2-sel').exists()).toBe(false);
    const b = mount(PhoneV2, { props: { state: 'status-music-output' } });
    expect(b.find('.p2-sel h3').text()).toBe('Play on');
    expect(read('src/stories/explorations/phone2/PhoneV2.vue')).toMatch(/\.p2-sel \{[^}]*background: rgba\(0,0,0,\.9[0-9]\)/);
    expect(STATES['lock-music'].note).toMatch(/album art/);
  });
});

describe('hardware keyboard + dictionary', () => {
  const M = composeStories(Msg);
  it('hardware keyboard: white strip alone at the bottom, no keys; landscape 640 x 360', () => {
    for (const st of [M.MessagingConversationHw, M.MessagingComposeHw, M.MessagingConversationHwLandscape, M.MessagingComposeHwLandscape]) {
      const w = mount(st());
      expect(w.find('.xm-kb').exists()).toBe(false);
      expect(w.find('.xm-win').element.lastElementChild?.classList.contains('xm-strip')).toBe(true);
      expect(w.find('.xm-strip .xm-send').exists()).toBe(true);
    }
    expect(mount(M.MessagingComposeHwLandscape()).find('.xm-phone--land').exists()).toBe(true);
    for (const st of ['events-reply-hw', 'events-reply-hw-land'] as const) {
      const w = mount(PhoneV2, { props: { state: st } });
      expect(w.find('.xm-kb').exists()).toBe(false);
      expect(w.find('.p2-reply').element.lastElementChild?.classList.contains('p2-kstrip')).toBe(true);
    }
    expect(mount(PhoneV2, { props: { state: 'events-reply-hw-land' } }).classes()).toContain('p2--land');
  });
  it('dictionary: word tracker bubble, candidate list, hw suggestions (not built yet)', () => {
    const t = mount(PhoneV2, { props: { state: 'dictionary-tracker' } });
    expect(t.find('.p2-cur').text()).toBe('lste'); expect(t.find('.p2-wt').text()).toBe('late'); expect(t.find('.xm-kb').exists()).toBe(true);
    const l = mount(PhoneV2, { props: { state: 'dictionary-list' } });
    expect(l.findAll('.p2-wl__r').map((r) => r.text())).toEqual(['late', 'list', 'lose', 'lste']);
    const h = mount(PhoneV2, { props: { state: 'dictionary-hwkb' } });
    expect(h.find('.p2-kstrip .p2-sugg b').text()).toBe('late'); expect(h.find('.p2__status').text()).toBe('Not built yet'); expect(h.find('.xm-kb').exists()).toBe(false);
    expect(read('src/stories/explorations/phone2/PhoneV2.vue')).toMatch(/\.p2-wt \{[^}]*background: #F7F7F7;[^}]*color: #282828;/);
  });
});

it('empty music widgets always show a dimmed Play, even with on', () => {
  for (const kind of ['music', 'music-large'] as const) {
    const w = mount(BelleWidget, { props: { kind, on: true } });
    expect(w.find('[aria-label=Play]').exists(), kind).toBe(true);
    expect(w.find('[aria-label=Pause]').exists(), kind).toBe(false);
    expect(w.findAll('.is-dim').length, kind).toBe(3);
  }
});

it('Messages list follows n9-messages-list.jpg', () => {
  const w = mount(composeStories(Msg).MessagingList());
  expect(w.find('.xm-lh').text()).toContain('Messages');
  expect(w.findAll('.xm-sec').map((x) => x.text())).toEqual(['Today', 'Yesterday']);
  const th = w.findAll('.xm-th');
  expect(th[0].classes()).toContain('is-unread');
  for (const t of th) expect(t.element.lastElementChild?.classList.contains('xm-av'), 'avatar on the right').toBe(true);
  expect(w.find('.xm-meta--fail').text()).toBe('Failed');
  expect(w.findAll('.xm-av .hd-squircle').length).toBeGreaterThanOrEqual(5);
  expect(w.findAll('.hd-toolbar .hd-tool-icon').length).toBe(2);
});

it('Messages list meta rule: service thread "time | Service", SMS = time only, failed SMS = red "Failed"', () => {
  const metas = mount(composeStories(Msg).MessagingList()).findAll('.xm-meta');
  const t = metas.map((m) => m.text());
  expect(t.some((x) => /^\d{1,2}:\d\d \| \S/.test(x)), 'service thread').toBe(true);
  expect(t.some((x) => /^\d{1,2}:\d\d$/.test(x)), 'plain SMS').toBe(true);
  for (const m of metas) expect(m.classes().includes('xm-meta--fail')).toBe(m.text() === 'Failed');
});

it('08 banner is a floating bubble: lock card, inset, no band', () => {
  const css = read('src/stories/explorations/phone2/PhoneV2.vue');
  const rule = css.match(/\.p2-banner \{[^}]*\}/)![0];
  expect(rule).toMatch(/top: 30px; left: 12px; right: 12px;/);
  expect(rule).not.toMatch(/background/);
  expect(css).toMatch(/time="14:12"/);
});

it('Profile strip: Ringing segment is the ringer volume slider; Mode strip has no remainder', () => {
  const css = read('src/stories/explorations/phone2/PhoneV2.vue');
  expect(css).toMatch(/class="p2-seg__ring"[^>]*role="slider"[^>]*aria-label="Ringing volume"/);
  expect(css).toMatch(/\.p2-seg__ring\.sel \{ background: linear-gradient\(90deg, #4A9BFF var\(--ring\), #3A3A3A var\(--ring\)\)/);
  expect(css).not.toMatch(/p2-seg[^"]*">.*?<i \/><\/div>/);
  expect(css).toMatch(/is\('status-ring-low'\) \? 25 : 60/);
  expect(css).toMatch(/\.p2-seg--4 > span \{ flex: 1 1 auto;/);
});

it('Share sheet: Filter field, many squircle targets, Pinned, filter matches word starts, people optional', () => {
  const v = read('src/stories/explorations/phone2/PhoneV2.vue');
  expect(v).toMatch(/<HdSearchField[^>]*placeholder="Filter"/);
  expect((v.match(/const TARGETS[\s\S]*?\];\n/)![0].match(/\['[^']+', '/g) || []).length).toBeGreaterThanOrEqual(12);
  expect(v).toMatch(/p2-share__sec">Pinned/);
  expect(v).toMatch(/is\('share-people'\)[^\n]*Suggested people/);
  const st = read('src/stories/explorations/phone2/states.ts');
  expect(st).toMatch(/'share-people': \{ extra: 'Suggested people in share'/);
  const words = (n: string, q: string) => n.toLowerCase().split(/\s+/).some((w) => w.startsWith(q));
  expect(['Notes', 'Nearby', 'Mail'].filter((n) => words(n, 'no'))).toEqual(['Notes']);
});

it('share Filter is an N9 text field (light, control radius, sunken), not a pill', () => {
  const v = read('src/stories/explorations/phone2/PhoneV2.vue');
  expect(v).toMatch(/class="p2-share__f hd-theme-light"/);
  expect(v).toMatch(/\.p2-share__f \.hd-search \.hd-field__box \{ border-radius: var\(--hd-radius-control\); background: #fff; box-shadow: inset/);
});

it('every phone mock banner/toast is the lock-card bubble; screenshot uses a square thumbnail', () => {
  for (const s of ['banner', 'screenshot', 'pinning', 'copied'] as const) {
    const w = mount(PhoneV2, { props: { state: s } });
    expect(w.find('.p2-banner .hd-lock-card').exists(), s).toBe(true);
    expect(w.find('.hd-info-banner').exists(), s).toBe(false);
  }
  const w = mount(PhoneV2, { props: { state: 'screenshot' } });
  expect(w.find('.hd-lock-card .p2-info__thumb').exists()).toBe(true);
  expect(w.find('.hd-lock-card .hd-squircle').exists()).toBe(false);
});

it('query/selection dialog backdrops are near-opaque (>= 90% black)', () => {
  const v = read('src/stories/explorations/phone2/PhoneV2.vue');
  const a = Number(v.match(/\.p2-dim \{[^}]*background: rgba\(0,0,0,(\.\d+)\)/)![1]);
  expect(a).toBeGreaterThanOrEqual(0.9);
  for (const s of ['power', 'permission', 'wifi-qr'] as const) expect(mount(PhoneV2, { props: { state: s } }).find('.p2-dim').exists(), s).toBe(true);
});

it('live update lives only in Events (pinned item with progress), never in the status bar', () => {
  const w = mount(PhoneV2, { props: { state: 'live-update' } });
  expect(w.find('.p2-strip').exists()).toBe(false);
  expect(w.find('.p2-sb').text()).not.toContain('Timer');
  const it0 = w.find('.p2-ev .hd-event');
  expect(it0.classes()).toContain('p2-live');
  expect(it0.find('.p2-prog').exists()).toBe(true);
});

it('phone mock Events matches the real pane: date + weather header, Notifications/Feed sections, no bottom bar; live Timer first', () => {
  for (const s of ['events-sheet', 'events-reply', 'live-update', 'dictionary-tracker'] as const) {
    const w = mount(PhoneV2, { props: { state: s } });
    expect(w.find('.hd-events-header').text(), s).toContain('Monday');
    expect(w.find('.hd-events-header__city').text()).toBe('Athens');
    expect(w.text()).toContain('Notifications');
    expect(w.text()).toContain('Feed');
    expect(w.find('.p2-ev ~ .hd-toolbar').exists(), s).toBe(false);
  }
  const w = mount(PhoneV2, { props: { state: 'live-update' } });
  expect(w.findAll('.p2-ev .hd-event')[0].classes()).toContain('p2-live');
});

it('lock screen = the real Pro1-X lock: right-aligned thin clock, full date, glance line right-aligned and tagged optional', () => {
  const v = read('src/stories/explorations/phone2/PhoneV2.vue');
  expect(v).toMatch(/\.p2-lock__clock \{ align-self: flex-end;[^}]*font: 200/);
  expect(v).toMatch(/\.p2-lock__date \{ align-self: flex-end;/);
  expect(v).toMatch(/\.p2-lock__glance \{ align-self: flex-end;[^}]*var\(--hd-c-fg-secondary\)/);
  const w = mount(PhoneV2, { props: { state: 'lock-glance' } });
  expect(w.find('.p2-lock__date').text()).toBe('Monday, 26 October 2026');
  expect(w.find('.p2-extra').exists()).toBe(true);
});

it('gallery tiles follow approved rules: per-stream rows Media/Alarm/Call (no duplicate), split-drag uses real app cards', () => {
  const v = mount(PhoneV2, { props: { state: 'volume-row' } });
  const labels = v.findAll('.p2-sm__label').map((e) => e.text());
  expect(labels).toContain('Media'); expect(labels).not.toContain('Volume');
  expect(labels.filter((l) => l === 'Media').length).toBe(1);
  const d = mount(PhoneV2, { props: { state: 'split-drag' } });
  expect(d.findAll('.p2-oa__c').length).toBe(4); // reorder: real app cards, one lifted, a dashed landing slot
  expect(d.findAll('.p2-oa__c--lift').length).toBe(1); expect(d.findAll('.p2-oa__c--gap').length).toBe(1);
  const m = mount(PhoneV2, { props: { state: 'split-merge' } });
  expect(m.findAll('.p2-oa__f').length).toBe(2); // two fingers
  expect(m.find('.p2-oa__hint').text()).toContain('spread to cancel');
  expect(read('src/stories/explorations/phone2/PhoneV2.vue')).not.toMatch(/p2-card--drag \{[^}]*rotate/);
});

// Regression 2026-10-31: the Belle clocks were frozen at 10:08 and their faces, the switches and the data meter were rounded
// rectangles. Faces are squircles and the clocks keep time. Since 2027-01-01 every look is checked against the screenshots of
// real phones (screenshots/review/belle-*), not against the art files of a custom firmware.
describe('Belle clocks and switches (real screenshots)', () => {
  const angle = (el: Element | undefined) => Number(/rotate\(([-\d.]+)/.exec(el?.getAttribute('transform') ?? '')?.[1]);
  it('the hands show the given time', () => {
    const w = mount(BelleWidget, { props: { kind: 'bigclock', at: '03:30:15' } });
    expect(angle(w.find('.bd-hour').element)).toBeCloseTo(105.125, 2);
    expect(angle(w.find('.bd-minute').element)).toBeCloseTo(181.5, 2);
    expect(angle(w.find('.bd-second').element)).toBe(90);
    expect(w.find('.bd-second').attributes('stroke')).toBe('#4B8FD6');
  });
  it('the clocks keep time', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 9, 31, 9, 0, 0));
    const w = mount(BelleWidget, { props: { kind: 'bigclock' } });
    expect(angle(w.find('.bd-second').element)).toBe(0);
    await vi.advanceTimersByTimeAsync(5000);
    expect(angle(w.find('.bd-second').element)).toBe(30);
    w.unmount(); vi.useRealTimers();
  });
  it('an on cap glows brightest at the bottom of its well, as the 701 draws it', () => {
    const g = mount(BelleWidget, { props: { kind: 'switch', glyph: 'wifi', on: true } }).find('linearGradient[id$="b"]');
    expect(g.attributes('y1')).toBe('1'); expect(g.attributes('y2')).toBe('0');
    expect(g.find('stop').attributes('stop-color')).toBe('#2FA7DD');
  });
  it('the switches row has dark caps, a blue crescent under the ones that are on (belle-ref4)', () => {
    const w = mount(BelleWidget, { props: { kind: 'toggles' } });
    expect(w.findAll('.bcap--dark')).toHaveLength(4); expect(w.findAll('.bcap--dark.on')).toHaveLength(2);
    expect(w.html()).not.toContain('#A6B6C1');
  });
  it('a glyph on an on cap is Belle blue, and light grey when off', () => {
    expect(readFileSync('src/shell/widgets/BelleCap.vue', 'utf8')).toMatch(/\.bcap\.on \.bcap__glyph \{ color: #3A76C4/);
    expect(readFileSync('src/shell/widgets/BelleCap.vue', 'utf8')).toMatch(/place-items: center; color: #BDC1C4/);
  });
  it('the data meter is one solid blue ring, a tenth of the squircle wide (belle-ref9)', () => {
    const d = mount(BelleWidget, { props: { kind: 'data' } }).findAll('.bw-data path').at(-1)!;
    const xs = [...d.attributes("d")!.matchAll(/[ML]([\d.]+) /g)].map((m) => Number(m[1]));
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(58, 0);
    expect(mount(BelleWidget, { props: { kind: 'data' } }).text()).toContain('MB USED');
  });
  it('the digital and word clocks read the same time', () => {
    expect(mount(BelleWidget, { props: { kind: 'flipclock', at: '07:05' } }).text()).toContain('07');
    expect(mount(BelleWidget, { props: { kind: 'wordclock', at: '07:45' } }).text()).toContain('Forty Five');
    expect(mount(BelleWidget, { props: { kind: 'wordclock', at: '12:00' } }).text()).toContain("O'clock");
  });
  it('the dials are near black, as on the real phones (belle-ref2, belle-ref10)', () => {
    const grey = (c: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number]; return Math.max(r, g, b) - Math.min(r, g, b) <= 4 && r <= 0x36; };
    for (const kind of ['analog', 'bigclock'] as const) {
      const w = mount(BelleWidget, { props: { kind } });
      for (const g of w.findAll(`linearGradient[id$="${kind === 'analog' ? 's' : 'f'}"]`)) for (const st of g.findAll('stop')) expect(grey(st.attributes('stop-color')!), kind).toBe(true);
    }
    expect(read('src/shell/widgets/BelleDial.vue')).toContain('squircleRectPath(126, 126, FACE_EXPONENT)');
  });
  it('the modern clocks have no panel behind them', () => {
    for (const kind of ['m-clock', 'm-analog'] as const) expect(mount(BelleWidget, { props: { kind } }).find('.bw-panel').exists(), kind).toBe(false);
  });
  it('no switch, toggle, data meter or dial face is a rounded rectangle', () => {
    const css = read('src/shell/widgets/BelleWidget.vue');
    for (const sel of ['.bw-sw', '.bw-tg__face', '.bw-power', '.bw-sqdial', '.bw-data']) {
      const rule = new RegExp(`\\${sel} \\{[^}]*\\}`).exec(css)?.[0] ?? '';
      expect(rule, sel).not.toMatch(/border-radius/);
    }
    expect(mount(BelleWidget, { props: { kind: 'switch', on: true, glyph: 'wifi' } }).find('.bcap.on path').exists()).toBe(true);
  });
});
