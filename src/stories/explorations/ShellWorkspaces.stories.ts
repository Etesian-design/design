import { computed, defineComponent, inject, nextTick, onMounted, ref } from 'vue';
import type { Meta, StoryObj } from '@storybook/vue3-vite';
import XShell from '../../shell/desktop/XShell.vue';
import XMiniApp from '../../shell/parts/XMiniApp.vue';
import XAiPage, { type AiPageThing } from '../../shell/desktop/XAiPage.vue';
import XAiQuestion from '../../shell/desktop/XAiQuestion.vue';
import HdAvatar from '../../components/HdAvatar.vue';
import HdButton from '../../components/HdButton.vue';
import HdEventsFeedItem from '../../components/HdEventsFeedItem.vue';
import HdSectionHeader from '../../components/HdSectionHeader.vue';
import { SHELL, type ShellDrop, type ShellSpace } from '../../shell/desktop/shell';
import { APPS, app } from '../../shell/parts/data';

/** Desktop / Workspaces: the real desktop with workspaces, and the AI workspace after them. */
const meta: Meta = {
  title: 'Desktop/Workspaces',
  parameters: { layout: 'fullscreen', docs: { description: { component: 'XShell with `spaces`: a row of workspaces in the Overview. Drag a window onto a card to move it there, or onto + for a new workspace; Ctrl + click picks several things, and one drag takes them all. An AI workspace is one of the host\'s own: the host says who is in it and what it takes, and fills its page (XAiPage). Without `spaces` the desktop has none of this.' } } },
};
export default meta;
const SHOWN = ['Mail', 'Messages', 'Browser', 'Calendar', 'Music', 'Notes', 'Settings'];
const apps = APPS.filter((a) => SHOWN.includes(a.name)).map((a) => ({ id: a.name, title: a.name, icon: a.icon, color: a.color, tone: a.tone }));
const EVENTS = [
  { id: 'anna', app: 'Messages', title: 'Anna Virtanen', body: 'Are we still on for lunch? I can be there by 12:30.', time: '5 min ago' },
  { id: 'design', app: 'Mail', title: 'Design weekly', body: 'Why squircles feel softer than rounded rectangles', time: '1 h ago' },
  { id: 'review', app: 'Calendar', title: 'Design review', body: 'Today 14:00, Room Etesian', time: '14:00' },
];
const Events = defineComponent({
  components: { HdEventsFeedItem, HdSectionHeader },
  setup() { const shell = inject(SHELL); return { EVENTS, app, of: (e: (typeof EVENTS)[number]) => shell?.source?.({ key: `event:${e.id}`, kind: 'thing', id: e.id, title: e.title, icon: app(e.app).icon, color: app(e.app).color }) }; },
  template: `<div style="padding: 16px 10px"><HdSectionHeader>Notifications</HdSectionHeader><HdEventsFeedItem v-for="e in EVENTS" :key="e.id" v-bind="of(e)" :title="e.title" :body="e.body" :time="e.time" :icon="app(e.app).icon" :accent="app(e.app).color" /></div>`,
});
const AGENTS = [{ id: 'news', title: 'News editor', note: 'On this server' }, { id: 'travel', title: 'Travel helper', note: 'api.example.com' }, { id: 'cook', title: 'Cook', note: 'On this server' }];

const Demo = defineComponent({
  components: { XShell, XMiniApp, XAiPage, XAiQuestion, HdAvatar, HdButton, Events },
  props: { show: { type: String, default: '' } },
  setup(props) {
    const filled = props.show === 'page' || props.show === 'answer';
    const agents = ref<string[]>(filled ? ['news', 'travel'] : []), items = ref<AiPageThing[]>([]), feature = ref(filled);
    const text = ref(''), asked = ref(''), question = ref<{ x: number; y: number } | null>(null), picked = ref<string[]>([]);
    const thing = (id: string): AiPageThing => { const e = EVENTS.find((x) => x.id === id)!; return { id, title: e.title, note: `Event, ${e.time}`, icon: app(e.app).icon, color: app(e.app).color }; };
    if (filled) items.value = [thing('review'), thing('anna')];
    const names = computed(() => AGENTS.filter((a) => agents.value.includes(a.id)).map((a) => a.title).join(' and '));
    const spaces = computed<ShellSpace[]>(() => [{ id: 'ai', name: 'AI workspace', people: agents.value.map((id) => ({ name: AGENTS.find((a) => a.id === id)!.title })), empty: 'Drag agents, windows and events here',
      hint: 'Ctrl + click picks several · drop them on the AI workspace to add them all', refuses: (t) => (t.id === 'Settings' ? 'Settings can\'t go into the AI workspace.' : undefined) }]);
    const things = computed<AiPageThing[]>(() => [...agents.value.map((id) => { const a = AGENTS.find((x) => x.id === id)!; return { id, title: a.title, note: 'Agent', person: true }; }),
      ...(feature.value ? [{ id: 'feature', title: 'Calendar', note: 'Reads events, prepares new ones', icon: app('Calendar').icon, color: app('Calendar').color }] : []), ...items.value]);
    const shell = ref<InstanceType<typeof XShell>>();
    function onDrop(d: ShellDrop) {
      for (const t of d.things) {
        if (t.kind === 'thing' && !items.value.some((i) => i.id === t.id)) items.value.push(thing(t.id));
        else if (t.id === 'Messages') { picked.value = [...agents.value]; question.value = { x: d.x, y: d.y }; } else if (t.kind === 'app') shell.value!.openOn(t.id, d.space);
      }
      if (d.text) items.value.push({ id: `t${items.value.length}`, title: d.text.slice(0, 40), note: 'Text', icon: 'edit', color: '#8C9199' });
    }
    function out(id: string) { if (id === 'feature') feature.value = false; agents.value = agents.value.filter((a) => a !== id); items.value = items.value.filter((i) => i.id !== id); }
    function add() { agents.value = picked.value; question.value = null; }
    function send() { if (text.value.trim()) { asked.value = text.value; text.value = ''; } }
    if (props.show === 'answer') asked.value = 'Can I meet Anna for lunch and be back for the review?';
    onMounted(async () => {
      if (!props.show) return;
      const wm = shell.value!.wm;
      for (const id of ['Calendar', 'Messages', 'Browser', 'Mail']) shell.value!.open(id);
      wm.addSpace(); if (filled) { shell.value!.openOn('Mail', 'ai'); shell.value!.openOn('Browser', 'ai'); wm.goSpace('ai'); }
      await nextTick(); document.querySelector<HTMLElement>('.x-shell-dock__overview')?.click();
    });
    return { apps, spaces, shell, onDrop, things, out, text, send, asked, names, question, picked, add, AGENTS, key: props.show ? undefined : 'sb-shell-ws', note: computed(() => (agents.value.length ? 'They can read the windows above and what is listed here, nothing else. News editor runs on this server, Travel helper at api.example.com.' : 'No agent works here yet.')) };
  },
  template: `<div style="height:100vh"><XShell ref="shell" :apps="apps" :spaces="spaces" :storage-key="key" :events-count="3" @drop="onDrop">
    <template #window="{ id }"><XMiniApp :name="id" chrome="none" density="pointer" :hints="false" :id-prefix="'ws-' + id" /></template>
    <template #events><Events /></template>
    <template #space>
      <XAiPage v-model:text="text" :things="things" :placeholder="names ? 'Write to ' + names : 'Drag an agent here first'" :disabled="!names" :note="note" @out="out" @send="send">
        <div v-if="asked" class="x-ai__talk"><p class="x-ai__me">{{ asked }}</p>
          <div class="x-ai__it"><HdAvatar name="Travel helper" :size="32" /><div class="x-ai__say"><b>Travel helper</b><p>Yes. You are free from 10:30 to 14:00, and Anna can be there by 12:30. Lunch until 13:30 leaves half an hour before the design review.</p>
            <div class="x-ai__do"><HdButton size="small" variant="accent" icon="calendar">Add lunch to Calendar</HdButton><HdButton size="small" variant="dark">Open in Messages</HdButton></div></div></div></div>
      </XAiPage>
    </template>
    <template #over>
      <XAiQuestion v-if="question" v-model:picked="picked" title="Add Messages" text="Which agents should work here?" :x="question.x" :y="question.y" focus :choices="AGENTS.map((a) => ({ ...a, person: true }))" @close="question = null">
        <HdButton variant="accent" block :disabled="!picked.length" @click="add">Add {{ picked.length }} {{ picked.length === 1 ? 'agent' : 'agents' }}</HdButton>
        <HdButton variant="dark" block @click="shell.openOn('Messages', 'ai'); question = null">Open Messages here</HdButton>
      </XAiQuestion>
    </template>
  </XShell></div>`,
});
const story = (name: string, show: string): StoryObj => ({ name, render: () => ({ components: { Demo }, template: `<Demo show="${show}" />` }) });
export const TryIt = story('Try it', '');
export const Row = story('The row in the Overview', 'row');
export const AiWorkspace = story('AI workspace', 'page');
export const AiAnswer = story('AI workspace, an answer', 'answer');
