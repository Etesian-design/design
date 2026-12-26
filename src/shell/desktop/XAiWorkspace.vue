<script setup lang="ts">
/**
 * The AI workspace's part of the Overview as the mock desktop shows it (XAiPage with names from the mock apps): what is in the
 * workspace (agents, apps' smart features, events, text and files; as many of each as the user drags in), and the text field that
 * writes to its agents. The conversation itself is an ordinary one in Messages. `answer` shows the newest answer, with what the
 * agent prepared as a button: the user does the last step.
 */
import { computed } from 'vue';
import HdAvatar from '../../components/HdAvatar.vue';
import HdButton from '../../components/HdButton.vue';
import XAiPage, { type AiPageThing } from './XAiPage.vue';
import { app as appOf } from '../parts/data';
export interface AiThing { app: string; title: string; note: string }
const props = withDefaults(defineProps<{ agents: string[]; things: AiThing[]; where?: string; prompt?: string; asked?: string; answer?: string; prepared?: string }>(), { where: '', prompt: '', asked: '', answer: '', prepared: '' });
const names = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const all = computed<AiPageThing[]>(() => [...props.agents.map((a) => ({ id: a, title: a, note: 'Agent', person: true })),
  ...props.things.map((t) => ({ id: t.title, title: t.title, note: t.note, icon: appOf(t.app).icon, color: appOf(t.app).color, tone: appOf(t.app).tone }))]);
</script>
<template>
  <XAiPage class="x-ai--mock" :things="all" :text="prompt" :placeholder="`Write to ${names(agents)}`" :note="`They can read the windows above and what is listed here, nothing else. ${where}`">
    <div v-if="answer" class="x-ai__talk">
      <p class="x-ai__me">{{ asked }}</p>
      <div class="x-ai__it">
        <HdAvatar :name="agents[agents.length - 1]!" :size="32" />
        <div class="x-ai__say"><b>{{ agents[agents.length - 1] }}</b><p>{{ answer }}</p>
          <div class="x-ai__do"><HdButton v-if="prepared" size="small" variant="accent" icon="calendar">{{ prepared }}</HdButton><HdButton size="small" variant="dark">Open in Messages</HdButton></div>
        </div>
      </div>
    </div>
  </XAiPage>
</template>
<style>
/* it stands at the bottom of the windows pane */
.x-ov__wins:has(> .x-ai) { position: relative; }
.x-ai--mock { position: absolute; left: 40px; right: 40px; bottom: 28px; }
/* what was picked to be dragged (Ctrl + click) */
.x-v2--idea-ai-drag .x-ev__feed > button.hd-event:nth-of-type(1), .x-v2--idea-ai-drag .x-ev__feed > button.hd-event:nth-of-type(5) { outline: 2px solid var(--hd-accent); outline-offset: -2px; border-radius: 8px; }
.x-v2--idea-ai-drag .x-open__item:nth-child(2) { outline: 2px solid var(--hd-accent); outline-offset: 4px; border-radius: 8px; }
</style>
