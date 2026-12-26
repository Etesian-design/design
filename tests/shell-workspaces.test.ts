import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, inject, mergeProps, nextTick, ref } from 'vue';
import XShell from '../src/shell/desktop/XShell.vue';
import XWorkspaces from '../src/shell/desktop/XWorkspaces.vue';
import XAiPage from '../src/shell/desktop/XAiPage.vue';
import XAiQuestion from '../src/shell/desktop/XAiQuestion.vue';
import { createWindowManager } from '../src/shell/desktop/windowManager';
import { SHELL, type ShellSpace } from '../src/shell/desktop/shell';

const area = ref({ x: 0, y: 0, w: 1600, h: 900 });
const names = (wm: ReturnType<typeof createWindowManager>) => wm.spaces.value.map((s) => s.name);
const AI = { id: 'ai', name: 'AI workspace' };

describe('workspaces in the window manager', () => {
  beforeEach(() => localStorage.clear());

  it('without them, a window has no workspace and what is kept is as it was', async () => {
    const wm = createWindowManager({ area, storageKey: 'k' });
    wm.open('a'); await nextTick();
    expect(wm.spaces.value).toEqual([]);
    expect(Object.keys(JSON.parse(localStorage.getItem('k')!)[0])).toEqual(['id', 'x', 'y', 'w', 'h', 'snap', 'z', 'min']);
    expect(localStorage.getItem('k:spaces')).toBeNull();
    wm.goSpace('2'); wm.moveToSpace('a', '2'); wm.removeSpace('1');
    expect(wm.shown.value.map((w) => w.id)).toEqual(['a']);
  });

  it('shows and focuses only the windows of the current one, and goes to a window that is opened again', () => {
    const wm = createWindowManager({ area, spaces: ref([]) });
    wm.open('a'); wm.open('b');
    const two = wm.addSpace(); wm.goSpace(two);
    expect(wm.shown.value).toEqual([]); expect(wm.focused.value).toBeNull();
    wm.open('c'); expect(wm.recent.value.map((w) => w.id)).toEqual(['c']);
    wm.open('a'); expect(wm.space.value).toBe('1'); expect(wm.focused.value).toBe('a');
    wm.goSpace(two); wm.activate('a'); // from the dock: it is not minimised, though it had the focus there
    expect(wm.space.value).toBe('1'); expect(wm.get('a')!.min).toBe(false);
  });

  it('moves a window to another without going there, and minimising and Show desktop stay on one', () => {
    const wm = createWindowManager({ area, spaces: ref([AI]) });
    wm.open('a'); wm.open('b'); wm.minimise('a');
    wm.moveToSpace('a', 'ai');
    expect(wm.space.value).toBe('1'); expect(wm.focused.value).toBe('b');
    wm.showDesktop(); expect(wm.get('a')!.min).toBe(false); expect(wm.get('b')!.min).toBe(true);
    wm.showDesktop(); expect(wm.get('b')!.min).toBe(false);
  });

  it('removing one puts its windows on the one beside it; the last of the user\'s stays, and the host\'s can\'t be removed', () => {
    const wm = createWindowManager({ area, spaces: ref([AI]) });
    const two = wm.addSpace(); wm.goSpace(two); wm.open('a');
    expect(names(wm)).toEqual(['Desktop 1', 'Desktop 2', 'AI workspace']);
    wm.removeSpace(two);
    expect(names(wm)).toEqual(['Desktop 1', 'AI workspace']); expect(wm.space.value).toBe('1'); expect(wm.focused.value).toBe('a');
    wm.removeSpace('1'); wm.removeSpace('ai');
    expect(names(wm)).toEqual(['Desktop 1', 'AI workspace']);
  });

  it('is kept with the windows, and the host\'s workspace may come later than the desktop', async () => {
    const wm = createWindowManager({ area, storageKey: 'k', spaces: ref([AI]) });
    wm.open('a'); wm.addSpace(); wm.moveToSpace('a', 'ai'); wm.goSpace('ai'); await nextTick();
    const host = ref<{ id: string; name: string }[]>([]);
    const again = createWindowManager({ area, storageKey: 'k', spaces: host });
    expect(again.spaces.value.length).toBe(2); expect(again.space.value).toBe('1'); // it does not know of it yet
    host.value = [AI];
    expect(again.space.value).toBe('ai'); expect(again.spaceOf(again.get('a')!)).toBe('ai');
  });

  it('when the host takes its workspace away the windows stay on the first, also when it comes back', () => {
    const host = ref([AI]), wm = createWindowManager({ area, spaces: host });
    wm.open('a'); wm.moveToSpace('a', 'ai'); wm.goSpace('ai');
    host.value = []; expect(wm.space.value).toBe('1'); expect(wm.focused.value).toBe('a');
    host.value = [AI]; expect(wm.space.value).toBe('1'); expect(wm.spaceOf(wm.get('a')!)).toBe('1');
  });

  it('starts with one when what was kept is not understood', () => {
    localStorage.setItem('k:spaces', '{"list":[1,null,"x"],"now":5}');
    expect(names(createWindowManager({ area, storageKey: 'k', spaces: ref([]) }))).toEqual(['Desktop 1']);
  });
});

const apps = [{ id: 'mail', title: 'Mail', icon: 'mail', color: '#00f' }, { id: 'notes', title: 'Notes', icon: 'edit', color: '#f80' }, { id: 'set', title: 'Settings', icon: 'settings', color: '#888' }];
/** the host's Events pane: one thing that can be dragged */
const Pane = defineComponent({ setup() { const shell = inject(SHELL)!; return () => h('button', mergeProps({ class: 'ev' }, shell.source?.({ key: 'ev:1', kind: 'thing', id: '1', title: 'Lunch', icon: 'calendar', color: '#f80', data: 7 }) ?? {}), 'Lunch'); } });
const ai: ShellSpace = { ...AI, empty: 'Drag here', hint: 'Drop them here', people: [{ name: 'Cook' }], refuses: (t) => (t.id === 'set' ? 'Settings can\'t go in' : undefined) };

let w: VueWrapper<any>, under: Element | null = null;
const wm = () => (w.vm as any).wm as ReturnType<typeof createWindowManager>;
function start(spaces?: ShellSpace[], slots = {}) {
  w = mount(XShell, { props: { apps, ...(spaces ? { spaces } : {}), storageKey: 's' }, slots: { events: () => h(Pane), space: '<textarea class="write"></textarea>', window: ({ id }: { id: string }) => h('p', `in ${id}`), ...slots }, attachTo: document.body });
}
const overview = async () => { await w.find('.x-shell-dock__overview').trigger('click'); await nextTick(); };
const card = (id: string) => w.find(`.x-ws [data-space="${id}"]`);
const pointer = (el: Element | Window, type: string, x: number, y: number, more: object = {}) => {
  const e = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, ...more }) as any;
  Object.defineProperties(e, { pointerId: { value: 1 }, pointerType: { value: (more as any).pointerType ?? 'mouse' } }); el.dispatchEvent(e); return e;
};
async function dragTo(from: Element, to: Element | null, more: object = {}) {
  pointer(from, 'pointerdown', 10, 10, more); pointer(window, 'pointermove', 40, 40, more); under = to; pointer(window, 'pointermove', 60, 60, more); await nextTick();
}
const drop = async () => { pointer(window, 'pointerup', 60, 60); await nextTick(); };

describe('the desktop with workspaces', () => {
  beforeEach(() => { localStorage.clear(); under = null; (document as any).elementFromPoint = () => under; });
  afterEach(() => { w.unmount(); vi.useRealTimers(); });

  it('a host that does not ask for them gets none of it', async () => {
    start(); (w.vm as any).open('mail'); await overview();
    expect(w.find('.x-ws, .x-shell-hint, .has-spaces, [data-thing], .x-shell-ov__mid').exists()).toBe(false);
    expect(w.find('.x-shell-ov').attributes('style')).toBeUndefined();
    expect((w.vm as any).wm.spaces.value).toEqual([]);
    const items = w.findAllComponents({ name: 'XMenuBar' })[0]!.props('menus').flatMap((m: any) => m.items.map((i: any) => i.label));
    expect(items.join()).not.toMatch(/workspace/i);
  });

  it('shows the row in the Overview: one lit, + for an empty one, the host\'s after the user\'s', async () => {
    start([ai]); (w.vm as any).open('mail'); await overview();
    expect(w.findAll('.x-ws__name').map((n) => n.text())).toEqual(['Desktop 1', 'AI workspace', '']);
    expect(card('1').classes()).toContain('is-current'); expect(card('1').attributes('aria-label')).toBe('Desktop 1, 1 window');
    expect(card('ai').text()).not.toContain('Drag here'); // there is an agent on it
    await card('+').trigger('click');
    expect(card('2').classes()).toContain('is-current'); expect(w.find('.x-shell-card').exists()).toBe(false);
    await w.find('.x-ws__rm[aria-label="Remove Desktop 2"]').trigger('click');
    expect(card('2').exists()).toBe(false); expect(card('1').classes()).toContain('is-current');
  });

  it('a window on another workspace is not seen on this one, and what is open in it is still there', async () => {
    let made = 0;
    const Page = defineComponent({ setup() { made++; const n = ref(0); return () => h('button', { class: 'n', onClick: () => n.value++ }, String(n.value)); } });
    start([ai], { window: () => h(Page) }); (w.vm as any).open('mail'); await nextTick();
    const mail = () => w.find('[data-win="mail"]').element as HTMLElement;
    await w.find('.n').trigger('click');
    wm().goSpace(wm().addSpace()); await nextTick(); expect(mail().style.display).toBe('none');
    await overview(); expect(mail().style.display).toBe('none'); await overview();
    wm().moveToSpace('mail', 'ai'); await nextTick(); expect(mail().style.display).toBe('none');
    wm().goSpace('ai'); await nextTick(); expect(mail().style.display).toBe('');
    expect(w.find('.n').text()).toBe('1'); expect(made).toBe(1);
  });

  it('a window dragged onto a card moves there, onto + to a new one, and beside the cards nowhere', async () => {
    start([ai]); (w.vm as any).open('mail'); await overview();
    const mail = () => w.find('.x-shell-card').element;
    await dragTo(mail(), null); expect(w.find('.x-aidrag').text()).toContain('Mail'); await drop();
    expect(wm().spaceOf(wm().get('mail')!)).toBe('1'); expect(w.find('.x-aidrag').exists()).toBe(false);
    await dragTo(mail(), card('ai').element); expect(card('ai').classes()).toContain('is-drop'); await drop();
    expect(wm().spaceOf(wm().get('mail')!)).toBe('ai'); expect(w.find('.x-shell-hint').text()).toBe('Mail is on AI workspace');
    expect(w.emitted('drop')).toBeUndefined();
    await card('ai').trigger('click');
    await dragTo(mail(), card('+').element); await drop();
    expect(wm().spaceOf(wm().get('mail')!)).toBe('2'); expect(wm().space.value).toBe('ai');
  });

  it('Ctrl + click picks several from all panes, and one drag takes them all; the host gets what is not a window', async () => {
    start([ai]); (w.vm as any).open('mail'); await overview();
    const ev = w.find('.ev'), win = w.find('.x-shell-card'), app = w.findAll('.x-shell-ov .hd-app-icon')[1]!;
    await ev.trigger('click', { ctrlKey: true }); await win.trigger('click', { ctrlKey: true }); await app.trigger('click', { ctrlKey: true });
    expect(w.find('.x-shell-ov').exists()).toBe(true); expect(w.findAll('.is-picked')).toHaveLength(3);
    expect(w.find('.x-shell-hint').text()).toBe('Drop them here');
    await dragTo(ev.element, card('ai').element); expect(w.find('.x-aidrag .hd-count').text()).toBe('3'); await drop();
    expect(wm().spaceOf(wm().get('mail')!)).toBe('ai');
    const d = w.emitted('drop')![0]![0] as any;
    expect(d.space).toBe('ai'); expect(d.things.map((t: any) => [t.kind, t.id, t.data])).toEqual([['thing', '1', 7], ['app', 'notes', undefined]]);
    expect(w.findAll('.is-picked')).toHaveLength(0);
  });

  it('the host\'s things go to the host\'s workspaces only, an app opens on any', async () => {
    start([ai]); await overview();
    await dragTo(w.find('.ev').element, card('1').element); expect(card('1').classes()).not.toContain('is-drop'); await drop();
    expect(w.emitted('drop')).toBeUndefined();
    await card('+').trigger('click');
    await dragTo(w.findAll('.x-shell-ov .hd-app-icon')[1]!.element, card('1').element); await drop();
    expect(wm().spaceOf(wm().get('notes')!)).toBe('1'); expect(wm().space.value).toBe('2'); expect(w.emitted('open')).toEqual([['notes']]);
  });

  it('what a workspace refuses stays where it is, and one line says why: while dragging, after it, from a menu and on opening', async () => {
    start([ai]); (w.vm as any).open('set'); await overview();
    await dragTo(w.find('.x-shell-card').element, card('ai').element); expect(w.find('.x-shell-hint').text()).toBe('Settings can\'t go in'); await drop();
    expect(wm().spaceOf(wm().get('set')!)).toBe('1'); expect(w.find('.x-shell-hint').text()).toBe('Settings can\'t go in');
    (w.vm as any).close('set'); wm().goSpace('ai'); (w.vm as any).open('set'); await nextTick();
    expect(wm().space.value).toBe('1'); expect(wm().spaceOf(wm().get('set')!)).toBe('1'); expect(w.find('.x-shell-hint').text()).toBe('Settings can\'t go in');
  });

  it('needs no pointer: arrows and Delete in the row, the menu key on a thing, and the Window and View menus', async () => {
    start([ai]); (w.vm as any).open('mail'); await overview();
    await card('+').trigger('click');
    (card('2').element as HTMLElement).focus(); await card('2').trigger('keydown', { key: 'ArrowLeft' }); expect(document.activeElement).toBe(card('1').element);
    await card('2').trigger('keydown', { key: 'Delete' }); expect(card('2').exists()).toBe(false);
    await card('ai').trigger('keydown', { key: 'Delete' }); expect(card('ai').exists()).toBe(true);
    await w.find('.ev').trigger('contextmenu');
    const it = w.findAll('.x-cmenu [role=menuitem]'); expect(it.map((i) => i.text())).toEqual(['Add to AI workspace']); await it[0]!.trigger('click');
    expect((w.emitted('drop')![0]![0] as any).things[0].id).toBe('1');
    const bar = w.findComponent({ name: 'XMenuBar' }), all = () => bar.props('menus').flatMap((m: any) => m.items) as any[];
    expect(all().find((i) => i.id === 's:to:ai').label).toBe('Move to AI workspace');
    bar.vm.$emit('select', 's:to:ai'); await nextTick(); expect(wm().spaceOf(wm().get('mail')!)).toBe('ai');
    bar.vm.$emit('select', 's:next'); await nextTick(); expect(wm().space.value).toBe('ai'); expect(all().find((i) => i.id === 's:next').disabled).toBe(true);
  });

  it('Escape ends a drag before it closes anything, and a click after a drop opens nothing', async () => {
    start([ai]); (w.vm as any).open('mail'); await overview();
    const c = w.find('.x-shell-card').element;
    await dragTo(c, card('ai').element); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await nextTick();
    expect(w.find('.x-aidrag').exists()).toBe(false); expect(w.find('.x-shell-ov').exists()).toBe(true); expect(wm().spaceOf(wm().get('mail')!)).toBe('1');
    await dragTo(c, null); await drop(); c.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); await nextTick();
    expect(w.find('.x-shell-ov').exists()).toBe(true);
  });

  it('with a finger, only after it was held: before that the list scrolls', async () => {
    vi.useFakeTimers(); start([ai]); await overview();
    const ev = w.find('.ev').element, touch = { pointerType: 'touch' };
    await dragTo(ev, card('ai').element, touch); expect(w.find('.x-aidrag').exists()).toBe(false); await drop();
    under = null; pointer(ev, 'pointerdown', 10, 10, touch); vi.advanceTimersByTime(400); await nextTick(); expect(w.find('.x-aidrag').exists()).toBe(true);
    const scroll = new Event('touchmove', { bubbles: true, cancelable: true }); ev.dispatchEvent(scroll); expect(scroll.defaultPrevented).toBe(true);
    under = card('ai').element; pointer(window, 'pointermove', 60, 60, touch); await drop(); expect(w.emitted('drop')).toHaveLength(1);
  });

  it('takes text from outside the page on the host\'s card, and no files', async () => {
    start([ai]); await overview();
    const drag = (type: string, el: Element, types: string[], text = '') => { const e = new Event(type, { bubbles: true, cancelable: true }) as any; e.dataTransfer = { types, getData: () => text, dropEffect: '' }; el.dispatchEvent(e); return e; };
    expect(drag('dragover', card('ai').element, ['Files']).defaultPrevented).toBe(false);
    expect(drag('dragover', card('1').element, ['text/plain']).defaultPrevented).toBe(false);
    expect(drag('dragover', card('ai').element, ['text/plain']).defaultPrevented).toBe(true);
    drag('drop', card('ai').element, ['text/plain'], 'a note'); await nextTick();
    expect((w.emitted('drop')![0]![0] as any)).toMatchObject({ space: 'ai', things: [], text: 'a note' });
  });

  it('typing in the page of a host\'s workspace stays there, everywhere else it goes to the search', async () => {
    start([ai]); await overview(); await card('ai').trigger('click');
    const t = w.find('.write').element as HTMLElement; t.focus();
    t.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true })); expect(document.activeElement).toBe(t);
    (card('1').element as HTMLElement).focus(); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' })); expect(document.activeElement).toBe(w.find('.x-shell-search input').element);
  });
});

describe('the parts of the AI workspace', () => {
  it('the row keeps working for a mock without ids, and shows at most five people', () => {
    const r = mount(XWorkspaces, { props: { items: [{ name: 'Desktop 1' }, { name: 'AI workspace', agents: [] }, { id: 'x', name: 'X', people: 'abcdefg'.split('').map((name) => ({ name })) }], current: 1 } });
    expect(r.findAll('.x-ws__card')[1]!.text()).toBe('Drag agents, windows and events here');
    expect(r.findAll('.x-ws__who .hd-avatar')).toHaveLength(4); expect(r.find('.x-ws__more').text()).toBe('+3');
    expect(r.find('.x-ws__rm').exists()).toBe(false); r.unmount();
  });
  it('the page takes things out and sends', async () => {
    const p = mount(XAiPage, { props: { things: [{ id: 'a:1', title: 'Cook', note: 'Agent', person: true }, { id: 'i:2', title: 'Lunch', note: 'It is gone', problem: true, icon: 'calendar', color: '#f80' }], placeholder: 'Write to Cook', text: 'Hi' }, slots: { default: '<p class="talk">x</p>' } });
    await p.find('[aria-label="Take Lunch out"]').trigger('click'); expect(p.emitted('out')).toEqual([['i:2']]);
    await p.find('form').trigger('submit'); expect(p.emitted('send')).toHaveLength(1);
    await p.find('input').setValue('Hello'); expect(p.emitted('update:text')!.at(-1)).toEqual(['Hello']);
    expect(p.find('.is-problem').text()).toContain('It is gone'); expect(p.find('.talk').exists()).toBe(true);
  });
  it('the question ticks with the row or the box, and Escape closes it', async () => {
    const q = mount(XAiQuestion, { props: { title: 'Add Chats', choices: [{ id: 'a', title: 'Cook', person: true }, { id: 'b', title: 'Baker', person: true }], picked: ['a'] } });
    await q.findAll('.x-aiq__a')[1]!.trigger('click'); expect(q.emitted('update:picked')!.at(-1)).toEqual([['a', 'b']]);
    await q.find('input').setValue(false); expect((q.emitted('update:picked')!.at(-1) as string[][])[0]).not.toContain('a');
    await q.trigger('keydown', { key: 'Escape' }); expect(q.emitted('close')).toHaveLength(1);
  });
});
