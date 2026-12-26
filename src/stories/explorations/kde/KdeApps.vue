<script setup lang="ts">
/**
 * Messages and Glance as native windows on the Plasma desktop. Messages: people and agents in one list, the conversation beside
 * it, the toolbar in the title bar. Glance: the panes of docs/21 (cards, news by category, a story beside its list), the search in
 * the title bar. Below 700 px each is one pane, as on the phone. Both begin with the address of a Cloud Companion.
 */
import { computed } from 'vue';
import XDesktop from '../../../shell/desktop/XDesktop.vue';
import XMenuBar from '../../../shell/desktop/XMenuBar.vue';
import XDock from '../../../shell/desktop/XDock.vue';
import XWindow from '../../../shell/desktop/XWindow.vue';
import HdAvatar from '../../../components/HdAvatar.vue';
import HdButton from '../../../components/HdButton.vue';
import HdIcon from '../../../components/HdIcon.vue';
import HdToolIcon from '../../../components/HdToolIcon.vue';
import HdSearchField from '../../../components/HdSearchField.vue';
import HdSquircle from '../../../components/HdSquircle.vue';
import HdTextField from '../../../components/HdTextField.vue';
import glanceIcon from './glance.svg?url';
export type KdeState = 'people' | 'agent' | 'small' | 'connect' | 'news' | 'story' | 'search';
const props = defineProps<{ state: KdeState }>();
const glance = computed(() => ['news', 'story', 'search'].includes(props.state));

interface Row { name: string; last: string; time: string; agent?: boolean; unread?: boolean; via?: string }
const ROWS: Row[] = [
  { name: 'Anna Virtanen', last: 'Four works. Bring the good coffee', time: '12:41', via: 'Text message' },
  { name: 'Planner', last: 'You are free from one to three on Monday', time: '12:30', agent: true },
  { name: 'Lake weekend', last: 'Mikko: I can take three in my car', time: '11:58', unread: true, via: 'Matrix' },
  { name: 'News editor', last: 'The ferries run again from Monday', time: '08:00', agent: true },
  { name: 'Sara Koski', last: 'You: Thanks, that helped', time: 'Fri', via: 'Signal' },
  { name: 'Library', last: 'Your book is ready until Friday', time: 'Thu', via: 'Text message' },
  { name: 'Olli Mäkelä', last: 'See you at the match', time: 'Wed', via: 'Jabber' },
];
interface Bubble { me?: boolean; t: string; at: string; file?: string; prepared?: string; app?: string }
const TALK: Record<string, Bubble[]> = {
  'Anna Virtanen': [
    { t: 'Are you coming to the barbecue on Monday?', at: '12:31' }, { me: true, t: 'Yes! I can bring the salad.', at: '12:33 · Delivered' },
    { t: 'Perfect. Is three too early for you?', at: '12:36' }, { me: true, t: 'A little. Four?', at: '12:38 · Delivered' }, { t: 'Four works. Bring the good coffee', at: '12:41' },
  ],
  Planner: [
    { me: true, t: 'When can I have lunch with Sara on Monday? This is what she sent me.', at: '12:29', file: 'Saras week.pdf' },
    { t: 'You are free from one to three on Monday, and Sara is in town until two. One o’clock would suit you both.', at: '12:30', prepared: 'New event: Lunch with Sara, Mon 28 Dec, 13:00', app: 'Opens Calendar' },
  ],
};
const open = computed(() => (props.state === 'agent' ? 'Planner' : 'Anna Virtanen'));
const TOOLS = computed(() => [{ icon: 'edit', label: 'New message' }, ...(props.state === 'agent' ? [] : [{ icon: 'phone', label: 'Call' }]), { icon: 'person', label: 'People and options' }, { icon: 'refresh', label: 'Refresh' }, { icon: 'settings', label: 'Settings' }].slice(0, 4));

interface St { t: string; s: string; hue: number }
const NEWS: { title: string; list: St[] }[] = [
  { title: 'Your country', list: [{ t: 'Ferry crews end strike after deal on pay', s: 'Harbour Post · 12 min', hue: 150 }, { t: 'Heavy snow on the way for the north', s: 'Weather Desk · 22 min', hue: 310 }, { t: 'Old harbour bridge to close until spring', s: 'City Desk · 32 min', hue: 265 }] },
  { title: 'Science', list: [{ t: 'Comet visible to the naked eye this week', s: 'Sky Weekly · 52 min', hue: 225 }, { t: 'Reef coral recovers faster than thought', s: 'Ocean Letters · 1 h', hue: 160 }, { t: 'Gliders map the floor of the deep ocean', s: 'Science Weekly · 3 h', hue: 200 }, { t: 'A new clock loses a second in ages', s: 'Lab Notes · 5 h', hue: 20 }] },
  { title: 'Your feeds', list: [{ t: 'Plasma: what is new this month', s: 'Desktop Journal · 2 h', hue: 210 }, { t: 'Baking bread with less work', s: 'Slow Kitchen · 4 h', hue: 35 }, { t: 'Twenty photographs of winter light', s: 'Aperture · 6 h', hue: 280 }, { t: 'How the old tram maps were drawn', s: 'City Times · 9 h', hue: 345 }, { t: 'A walk along the northern coast', s: 'Footpaths · 1 d', hue: 175 }] },
];
const SUM = [['The ferry crews return to work on Monday after a deal on pay.', 'Harbour Post'], ['Heavy snow is expected in the north from tonight; two mountain roads are closed.', 'Weather Desk'], ['The old harbour bridge closes for repairs until spring.', 'City Desk · Harbour Post']];
const tile = (h: number) => `linear-gradient(to bottom right, hsl(${h} 38% 42%), hsl(${(h + 40) % 360} 43% 22%))`;
const menus = computed(() => (glance.value ? ['File', 'Edit', 'View', 'News', 'Help'] : ['File', 'Edit', 'Conversation', 'Help']).map((label) => ({ label, items: [] })));
</script>
<template>
  <XDesktop label="Etesian on KDE Plasma">
    <XMenuBar :app="glance ? 'Glance' : 'Messages'" :menus="menus" :hints="false" date="Sat 26 Dec" time="12:45" />
    <div class="x-desktop__area kd">
      <!-- Messages: list and conversation -->
      <XWindow v-if="state === 'people' || state === 'agent'" title="Messages" :views="['Messages', 'People', 'Agents', 'Archived']" view="Messages" icon="message" color="#09A7CC" :x="330" :y="90" :w="1240" :h="800" focused :tools="TOOLS">
        <div class="kd-msg">
          <section class="kd-list" aria-label="Conversations">
            <HdSearchField placeholder="Search messages" class="kd-list__q" />
            <button v-for="r in ROWS" :key="r.name" type="button" class="kd-row" :class="{ 'is-on': r.name === open, 'is-unread': r.unread }">
              <HdAvatar :name="r.name" :size="42" /><span class="kd-row__t"><b>{{ r.name }}<i v-if="r.agent" class="kd-badge">Agent</i></b><small>{{ r.last }}</small></span><time>{{ r.time }}</time>
            </button>
          </section>
          <section class="kd-conv" :aria-label="open">
            <header class="kd-conv__h"><HdAvatar :name="open" :size="36" /><span><b>{{ open }}</b><small>{{ state === 'agent' ? 'Runs on your Cloud Companion' : '+358 40 555 0100' }}</small></span></header>
            <div class="kd-conv__b">
              <p class="kd-day">Today</p>
              <div v-for="b in TALK[open]" :key="b.t" class="kd-b" :class="{ 'is-me': b.me }">
                <HdAvatar v-if="!b.me" :name="open" :size="34" />
                <div class="kd-b__c"><span v-if="b.file" class="kd-file"><HdIcon name="attach" :size="16" />{{ b.file }}</span>{{ b.t }}
                  <button v-if="b.prepared" type="button" class="kd-do"><b>{{ b.prepared }}</b><small>{{ b.app }}</small></button>
                  <small class="kd-b__at">{{ b.at }}</small></div>
              </div>
            </div>
            <form class="kd-ask" @submit.prevent>
              <HdToolIcon icon="add" label="Add a file" />
              <button v-if="state === 'people'" type="button" class="kd-via">Text message · Phone<HdIcon name="chevron-down" :size="14" /></button>
              <HdTextField :placeholder="`Write to ${open.split(' ')[0]}`" :aria-label="`Write to ${open}`" /><HdButton variant="accent" type="submit">Send</HdButton>
            </form>
          </section>
        </div>
      </XWindow>
      <!-- Messages: a small window -->
      <template v-else-if="state === 'small'">
        <XWindow title="Messages" icon="message" color="#09A7CC" :views="['Messages', 'People', 'Agents', 'Archived']" view="Messages" :x="520" :y="130" :w="420" :h="720" :tools="[{ icon: 'edit', label: 'New message' }, { icon: 'refresh', label: 'Refresh' }, { icon: 'settings', label: 'Settings' }]">
          <section class="kd-list is-alone"><HdSearchField placeholder="Search messages" class="kd-list__q" />
            <button v-for="r in ROWS" :key="r.name" type="button" class="kd-row" :class="{ 'is-unread': r.unread }">
              <HdAvatar :name="r.name" :size="42" /><span class="kd-row__t"><b>{{ r.name }}<i v-if="r.agent" class="kd-badge">Agent</i></b><small>{{ r.last }}</small></span><time>{{ r.time }}</time>
            </button></section>
        </XWindow>
        <XWindow title="Anna Virtanen" back icon="message" color="#09A7CC" :x="990" :y="130" :w="420" :h="720" focused :tools="[{ icon: 'phone', label: 'Call' }, { icon: 'person', label: 'People and options' }, { icon: 'search', label: 'Search' }]">
          <section class="kd-conv">
            <div class="kd-conv__b"><p class="kd-day">Today</p>
              <div v-for="b in TALK['Anna Virtanen']" :key="b.t" class="kd-b" :class="{ 'is-me': b.me }"><HdAvatar v-if="!b.me" name="Anna Virtanen" :size="34" /><div class="kd-b__c">{{ b.t }}<small class="kd-b__at">{{ b.at }}</small></div></div></div>
            <form class="kd-ask" @submit.prevent><HdToolIcon icon="add" label="Add a file" /><HdTextField placeholder="Text message, Phone" aria-label="Write to Anna" /><HdButton variant="accent" type="submit">Send</HdButton></form>
          </section>
        </XWindow>
      </template>
      <!-- first start, the same in both -->
      <XWindow v-else-if="state === 'connect'" title="Messages" icon="message" color="#09A7CC" :x="640" :y="190" :w="640" :h="560" focused>
        <form class="kd-start" @submit.prevent>
          <h2>Connect to your Cloud Companion</h2>
          <p>Your conversations, contacts and agents come from there. Glance and the other Etesian apps on this computer then use the same connection.</p>
          <HdTextField label="Address" model-value="cloud.home" /><HdTextField label="Pairing code" placeholder="From Settings, Pair a new device" />
          <div class="kd-start__b"><HdButton variant="accent" type="submit">Connect</HdButton><HdButton>Sign in instead</HdButton></div>
        </form>
      </XWindow>
      <!-- Glance -->
      <XWindow v-else class="kd-glance" :style="{ '--kd-icon': `url(${JSON.stringify(glanceIcon)})` }" title="Glance" icon="globe" color="#1C51AF" :x="110" :y="40" :w="1770" :h="940" focused>
        <template #title><h2 class="x-win__title">Glance</h2><div class="kd-q" role="search"><HdIcon name="search" :size="16" /><span :class="{ 'is-typed': state === 'search' }">{{ state === 'search' ? 'ferry' : 'Search your apps, messages, news and the web' }}</span></div></template>
        <template #actions><HdToolIcon icon="refresh" label="Refresh" /><HdToolIcon icon="settings" label="Settings" /></template>
        <div class="kd-panes" :class="{ 'has-story': state === 'story' }">
          <section class="kd-pane kd-cards" aria-label="Cards">
            <div class="kd-card" style="background: linear-gradient(#4E8FBF, #2F6C9C)"><small>Helsinki</small><b>−4°</b><span>Light snow · −7° to −2°</span></div>
            <div class="kd-card" style="background: linear-gradient(#5A5F66, #34383E)"><small>Next</small><b class="is-text">Dentist</b><span>Today 14:00 · Main street 4</span></div>
            <div class="kd-card" style="background: linear-gradient(#C77B3A, #8E4A20)"><small>Sunset</small><b>15:16</b><span>In 2 h 31 min</span></div>
          </section>
          <template v-for="(p, i) in NEWS" :key="p.title">
            <section v-if="state !== 'story' || i === 0" class="kd-pane" :aria-label="p.title"><h3>{{ p.title }}</h3>
              <div v-if="i === 0" class="kd-sum"><h4>Summary<a>Summarise again</a></h4><p v-for="s in SUM" :key="s[0]">{{ s[0] }}<small>{{ s[1] }}</small></p><small>08:00 · News editor</small></div>
              <button v-for="(s, n) in p.list" :key="s.t" type="button" class="kd-story" :class="{ 'is-on': state === 'story' && n === 0 }"><span class="kd-story__p" :style="{ background: tile(s.hue) }"></span><span><b>{{ s.t }}</b><small>{{ s.s }}</small></span></button>
            </section>
            <article v-if="state === 'story' && i === 0" class="kd-pane kd-read"><h3>Harbour Post<span><HdToolIcon icon="message" label="Ask an agent about it" /><HdToolIcon icon="globe" label="Open in the browser" /><HdToolIcon icon="share" label="Share" /><HdToolIcon icon="close" label="Close" /></span></h3>
              <div class="kd-read__t"><span class="kd-read__p" :style="{ background: tile(150) }"></span><h1>Ferry crews end strike after deal on pay</h1><p class="is-by">Harbour Post · 26 December</p>
                <p>The ferry crews go back to work on Monday. The two sides signed a deal on pay late on Friday, after nine days in which no boat left for the islands.</p>
                <p>The first boats leave at six in the morning. Freight goes first, the company said, and passengers who hold a ticket from the last nine days can use it until the end of January.</p>
                <p>“We are glad to be back,” said a spokesperson for the crews. On the islands the shops expect full shelves by the middle of the week.</p></div></article>
          </template>
          <button v-if="state === 'story'" type="button" class="kd-edge">2 panes ›</button>
        </div>
        <div v-if="state === 'search'" class="kd-found hd-on-overlay">
          <h4>Messages</h4><div class="kd-hit"><HdAvatar name="News editor" :size="32" /><span class="kd-hit__t"><b>News editor</b><small>The ferries run again from Monday</small></span><time>08:00</time></div>
          <div class="kd-hit"><HdAvatar name="Lake weekend" :size="32" /><span class="kd-hit__t"><b>Lake weekend</b><small>Sara: which ferry do we take?</small></span><time>Fri</time></div>
          <h4>Calendar</h4><div class="kd-hit"><HdSquircle :size="32" color="#EF5500" lighting="lit"><HdIcon name="calendar" :size="17" lit /></HdSquircle><span class="kd-hit__t"><b>Ferry to the island</b><small>Wed 30 Dec, 08:15</small></span></div>
          <h4>News</h4><div class="kd-hit"><span class="kd-story__p is-s" :style="{ background: tile(150) }"></span><span class="kd-hit__t"><b>Ferry crews end strike after deal on pay</b><small>Harbour Post · 12 min</small></span></div>
          <h4>Web</h4><div class="kd-hit"><HdSquircle :size="32" color="#3A3A3A" lighting="lit"><HdIcon name="search" :size="17" lit /></HdSquircle><span class="kd-hit__t"><b>Search the web for “ferry”</b></span></div>
        </div>
      </XWindow>
      <XDock :pinned="['Browser', 'Mail', 'Messages', 'Calendar', 'Music', 'Notes']" :running="glance ? [] : ['Messages']" :active="glance ? undefined : 'Messages'" />
    </div>
  </XDesktop>
</template>
<style>
.kd small { font-size: var(--hd-font-size-xsmall); color: var(--hd-c-fg-secondary); }
.kd-msg { flex: 1; min-width: 0; display: grid; grid-template-columns: 370px 1fr; }
.kd-list { display: flex; flex-direction: column; min-width: 0; border-right: 1px solid var(--hd-c-divider); }
.kd-list.is-alone { flex: 1; border: 0; }
.kd-list__q { padding: 10px 12px; } .kd-list__q .hd-field { margin: 0; }
.kd-row { position: relative; display: flex; align-items: center; gap: 12px; padding: 11px 14px; border: 0; background: none; color: inherit; font: 400 var(--hd-font-size-default)/1.2 var(--hd-font-family-base); text-align: left; cursor: pointer; }
.kd-row.is-on { background: color-mix(in srgb, #09A7CC 20%, transparent); }
.kd-row.is-unread::before { content: ''; position: absolute; left: 4px; top: 12px; bottom: 12px; width: 4px; border-radius: 2px; background: #09A7CC; }
.kd-row.is-unread small { color: var(--hd-c-fg); font-weight: 700; }
.kd-row__t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.kd-row__t b { display: flex; align-items: center; gap: 8px; font-weight: 600; } .kd-row__t small { font-size: var(--hd-font-size-small); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.kd-row time, .kd-hit time { align-self: flex-start; font-size: var(--hd-font-size-xsmall); color: var(--hd-c-fg-secondary); }
.kd-badge { padding: 3px 7px; border-radius: 6px; background: #007DB3; color: #fff; font: 700 11px/1 var(--hd-font-family-base); }
.kd-conv { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; background: color-mix(in srgb, var(--hd-c-bg) 94%, #5b7ea5); }
.kd-conv__h { display: flex; align-items: center; gap: 11px; padding: 9px 18px; border-bottom: 1px solid var(--hd-c-divider); background: var(--hd-c-bg); font: 400 var(--hd-font-size-default)/1.2 var(--hd-font-family-base); }
.kd-conv__h > span { display: flex; flex-direction: column; gap: 3px; } .kd-conv__h b { font-weight: 600; }
.kd-conv__b { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: flex-end; gap: 14px; padding: 18px; overflow: hidden; }
.kd-day { align-self: center; margin: 0; font: 400 var(--hd-font-size-xsmall)/1 var(--hd-font-family-base); color: var(--hd-c-fg-secondary); }
.kd-b { display: flex; gap: 10px; align-self: flex-start; max-width: min(78%, 580px); }
.kd-b.is-me { align-self: flex-end; }
.kd-b__c { padding: 9px 13px 8px; border-radius: 0 12px 12px 12px; background: linear-gradient(#1B97B8, #087F9F 12px); color: #fff; font: 400 var(--hd-font-size-default)/1.4 var(--hd-font-family-base); }
.kd-b.is-me .kd-b__c { border-radius: 12px 12px 0 12px; background: linear-gradient(#fff, #F6F6F6); color: #111; box-shadow: 0 0 0 1px #A9ABAD; }
.kd-b__at { display: block; margin-top: 4px; color: rgba(255,255,255,.88) !important; } .is-me .kd-b__at { color: #5C5C60 !important; }
.kd-file { display: flex; align-items: center; gap: 7px; width: max-content; margin: 2px 0 8px; padding: 7px 11px; border-radius: 8px; background: #E4E6E9; font-size: var(--hd-font-size-small); }
.kd-do { display: flex; flex-direction: column; gap: 4px; margin: 10px 0 6px; padding: 11px 14px; border: 0; border-radius: 10px; background: #F6F6F6; color: #111; font: 400 var(--hd-font-size-default)/1.25 var(--hd-font-family-base); text-align: left; cursor: pointer; }
.kd-do b { font-weight: 600; } .kd-do small { color: #505050; }
.kd-ask { display: flex; align-items: center; gap: 8px; padding: 10px 14px 10px 8px; border-top: 1px solid var(--hd-c-divider); background: var(--hd-c-bg); }
.kd-ask .hd-field { flex: 1; min-width: 0; margin: 0; }
.kd-via { flex: none; display: inline-flex; align-items: center; gap: 6px; padding: 9px 11px; border: 0; border-radius: 8px; background: color-mix(in srgb, var(--hd-c-fg) 9%, transparent); color: inherit; font: 400 var(--hd-font-size-small)/1 var(--hd-font-family-base); }
.kd-start { width: 440px; margin: auto; display: flex; flex-direction: column; gap: 14px; }
.kd-start h2 { margin: 0; font: var(--hd-font-weight-light) var(--hd-font-size-xlarge)/1.2 var(--hd-font-family-light); }
.kd-start p { margin: 0 0 6px; font: 400 var(--hd-font-size-default)/1.45 var(--hd-font-family-base); color: var(--hd-c-fg-secondary); }
.kd-start__b { display: flex; gap: 10px; margin-top: 8px; }
/* Glance, with its own icon */
.kd-glance .x-win__appicon { background: var(--kd-icon) center / contain no-repeat; } .kd-glance .x-win__appicon > * { visibility: hidden; }
.kd-q { flex: 0 1 620px; display: flex; align-items: center; gap: 9px; height: 31px; margin: 0 14px; padding: 0 13px; border-radius: 9px; background: rgba(255,255,255,.12); color: #C8C8C8; font: 400 var(--hd-font-size-small)/1 var(--hd-font-family-base); }
.kd-q .is-typed { color: #fff; }
.kd-panes { flex: 1; min-width: 0; display: grid; grid-template-columns: 270px 1.15fr 1fr 1fr; }
.kd-panes.has-story { grid-template-columns: 270px 470px 1fr 30px; }
.kd-pane { min-width: 0; border-right: 1px solid var(--hd-c-divider); overflow: hidden; }
.kd-pane:last-child { border: 0; }
.kd-pane > h3 { display: flex; align-items: center; justify-content: space-between; height: 45px; margin: 0; padding: 0 8px 0 18px; border-bottom: 1px solid var(--hd-c-divider); }
.kd-pane h3, .kd h4 { font: 700 var(--hd-font-size-xsmall)/1 var(--hd-font-family-base); color: #006FA0; }
.kd-cards { display: flex; flex-direction: column; gap: 12px; padding: 14px; }
.kd-card { display: flex; flex-direction: column; gap: 9px; padding: 16px; border-radius: var(--hd-radius-card); color: #fff; font: 400 var(--hd-font-size-small)/1.2 var(--hd-font-family-base); }
.kd-card small { color: #fff; } .kd-card b { font: var(--hd-font-weight-light) 44px/1 var(--hd-font-family-light); } .kd-card b.is-text { font-size: 28px; }
.kd-sum { padding: 16px 18px; border-bottom: 1px solid var(--hd-c-divider); font: 400 var(--hd-font-size-small)/1.4 var(--hd-font-family-base); }
.kd-sum h4 { display: flex; justify-content: space-between; margin: 0 0 12px; } .kd-sum a { color: #006FA0; } .kd-sum p { margin: 0 0 11px; } .kd-sum p small { display: block; margin-top: 2px; }
.kd-story { display: flex; align-items: center; gap: 13px; width: 100%; padding: 11px 18px; border: 0; background: none; color: inherit; font: 400 var(--hd-font-size-default)/1.3 var(--hd-font-family-base); text-align: left; cursor: pointer; }
.kd-story b { display: block; margin-bottom: 4px; font-weight: 600; } .kd-story.is-on { background: color-mix(in srgb, #00A5E5 18%, transparent); }
.kd-story__p { flex: none; width: 56px; height: 56px; border-radius: 10px; } .kd-story__p.is-s { width: 32px; height: 32px; border-radius: 8px; }
.kd-read > h3 span { display: inline-flex; color: var(--hd-c-fg); }
.kd-read__t { max-width: 700px; margin: 0 auto; padding: 26px 24px; font: 400 18px/1.65 "Noto Serif", Georgia, serif; }
.kd-read__t h1 { margin: 20px 0 8px; font: 700 28px/1.25 var(--hd-font-family-base); } .kd-read__t p { margin: 0 0 1em; } .kd-read__t .is-by { font: 400 var(--hd-font-size-small)/1 var(--hd-font-family-base); color: var(--hd-c-fg-secondary); }
.kd-read__p { display: block; height: 260px; border-radius: var(--hd-radius-card); }
.kd-edge { border: 0; background: none; color: #006FA0; font: 700 var(--hd-font-size-xsmall)/1 var(--hd-font-family-base); writing-mode: vertical-rl; }
.kd-found { position: absolute; z-index: 30; left: 144px; top: 0; width: 620px; padding: 6px 0 12px; border-radius: 0 0 var(--hd-radius-card) var(--hd-radius-card); background: linear-gradient(var(--hd-surface-overlay), var(--hd-surface-overlay)), #000; color: var(--hd-c-fg); box-shadow: var(--hd-shadow-overlay); }
.kd-found h4 { margin: 14px 18px 6px; color: #55C4F0; }
.kd-hit { display: flex; align-items: center; gap: 12px; padding: 8px 18px; font: 400 var(--hd-font-size-default)/1.2 var(--hd-font-family-base); }
.kd-hit__t { flex: 1; min-width: 0; } .kd-hit b { display: block; font-weight: 400; } .kd-hit small { display: block; margin-top: 3px; }
</style>
