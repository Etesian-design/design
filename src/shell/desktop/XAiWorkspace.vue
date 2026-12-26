<script setup lang="ts">
/**
 * The AI workspace's part of the Overview, under its windows: what is in the workspace (agents, apps' smart features, events,
 * text and files; as many of each as the user drags in), each with ✕, and the text field that writes to its agents. The
 * conversation itself is an ordinary one in Messages. `answer` shows the newest answer, with what the agent prepared as a
 * button: the user does the last step.
 */
import HdAvatar from '../../components/HdAvatar.vue';
import HdButton from '../../components/HdButton.vue';
import HdIcon from '../../components/HdIcon.vue';
import HdSquircle from '../../components/HdSquircle.vue';
import HdTextField from '../../components/HdTextField.vue';
import { app as appOf } from '../parts/data';
export interface AiThing { app: string; title: string; note: string }
withDefaults(defineProps<{ agents: string[]; things: AiThing[]; where?: string; prompt?: string; asked?: string; answer?: string; prepared?: string }>(), { where: '', prompt: '', asked: '', answer: '', prepared: '' });
const names = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
</script>
<template>
  <section class="x-ai" aria-label="AI workspace">
    <div v-if="answer" class="x-ai__talk">
      <p class="x-ai__me">{{ asked }}</p>
      <div class="x-ai__it">
        <HdAvatar :name="agents[agents.length - 1]!" :size="32" />
        <div class="x-ai__say"><b>{{ agents[agents.length - 1] }}</b><p>{{ answer }}</p>
          <div class="x-ai__do"><HdButton v-if="prepared" size="small" variant="accent" icon="calendar">{{ prepared }}</HdButton><HdButton size="small" variant="dark">Open in Messages</HdButton></div>
        </div>
      </div>
    </div>
    <h3 class="x-ai__h">In this workspace</h3>
    <ul class="x-ai__in">
      <li v-for="a in agents" :key="a" class="x-ai__chip">
        <HdAvatar :name="a" :size="30" /><span>{{ a }}<small>Agent</small></span>
        <button type="button" class="x-ai__x hd-focusable" :aria-label="`Take ${a} out`"><HdIcon name="close" :size="14" /></button>
      </li>
      <li v-for="t in things" :key="t.title" class="x-ai__chip">
        <HdSquircle :size="30" :color="appOf(t.app).color" lighting="lit" :tone="appOf(t.app).tone"><HdIcon :name="appOf(t.app).icon" :size="16" lit /></HdSquircle>
        <span>{{ t.title }}<small>{{ t.note }}</small></span>
        <button type="button" class="x-ai__x hd-focusable" :aria-label="`Take ${t.title} out`"><HdIcon name="close" :size="14" /></button>
      </li>
    </ul>
    <form class="x-ai__ask" @submit.prevent>
      <HdTextField :model-value="prompt" :placeholder="`Write to ${names(agents)}`" :aria-label="`Write to ${names(agents)}`" />
      <HdButton variant="accent" type="submit">Send</HdButton>
    </form>
    <p class="x-ai__note">They can read the windows above and what is listed here, nothing else. {{ where }}</p>
  </section>
</template>
<style>
/* it stands at the bottom of the windows pane */
.x-ov__wins:has(> .x-ai) { position: relative; }
.x-ai { position: absolute; left: 40px; right: 40px; bottom: 28px; color: var(--hd-c-fg); font: 400 var(--hd-font-size-small)/1.3 var(--hd-font-family-base); }
.x-ai__h { margin: 0 0 10px; font: 700 var(--hd-font-size-small)/1 var(--hd-font-family-base); color: var(--hd-c-fg-secondary); }
.x-ai__in { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 16px; padding: 0; list-style: none; }
.x-ai__chip { display: inline-flex; align-items: center; gap: 9px; padding: 6px 4px 6px 7px; border-radius: var(--hd-radius-card); background: color-mix(in srgb, var(--hd-c-fg) 9%, transparent); }
.x-ai__chip > span { display: flex; flex-direction: column; gap: 3px; line-height: 1; }
.x-ai__chip small { font-size: var(--hd-font-size-xsmall); color: var(--hd-c-fg-secondary); }
.x-ai__x { display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 8px; background: none; color: var(--hd-c-fg-secondary); cursor: pointer; }
.x-ai__x:hover { background: var(--hd-c-pressed); color: var(--hd-c-fg); }
.x-ai__ask { display: flex; align-items: center; gap: 10px; }
.x-ai__ask .hd-field { flex: 1; min-width: 0; margin: 0; }
.x-ai__note { margin: 10px 0 0; color: var(--hd-c-fg-secondary); }
.x-ai__talk { display: flex; flex-direction: column; gap: 10px; margin: 0 0 18px; padding: 16px; border-radius: var(--hd-radius-card); background: color-mix(in srgb, var(--hd-c-fg) 6%, transparent); }
.x-ai__me { align-self: flex-end; max-width: 75%; margin: 0; padding: 9px 13px; border-radius: 12px; background: var(--hd-accent-fill); color: #fff; }
.x-ai__it { display: flex; gap: 10px; }
.x-ai__say p { margin: 4px 0 12px; line-height: 1.4; }
.x-ai__do { display: flex; gap: 8px; }
/* the question when an app with a smart feature is dropped */
.x-aiq { position: absolute; z-index: 47; width: 330px; padding: 16px; border-radius: var(--hd-radius-card); background: linear-gradient(var(--hd-surface-overlay), var(--hd-surface-overlay)), var(--hd-surface-home); color: var(--hd-c-fg); box-shadow: var(--hd-shadow-overlay), 0 0 0 1px var(--hd-c-divider); font: 400 var(--hd-font-size-small)/1.3 var(--hd-font-family-base); }
.x-aiq h3 { margin: 0 0 4px; font: var(--hd-font-weight-light) var(--hd-font-size-large)/1.1 var(--hd-font-family-light); }
.x-aiq p { margin: 0 0 12px; color: var(--hd-c-fg-secondary); }
.x-aiq__a { display: flex; align-items: center; gap: 10px; padding: 7px 0; }
.x-aiq__t { flex: 1; }
.x-aiq__a small { display: block; color: var(--hd-c-fg-secondary); font-size: var(--hd-font-size-xsmall); }
.x-aiq__b { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
/* several things dragged together */
.x-aidrag { position: absolute; z-index: 47; width: 200px; pointer-events: none; }
.x-aidrag__c { display: flex; align-items: center; gap: 9px; padding: 8px 10px; margin-top: -6px; border-radius: var(--hd-radius-card); background: linear-gradient(var(--hd-surface-overlay), var(--hd-surface-overlay)), var(--hd-surface-home); color: var(--hd-c-fg); box-shadow: var(--hd-shadow-overlay), 0 0 0 1px var(--hd-c-divider); font: 400 var(--hd-font-size-small)/1 var(--hd-font-family-base); }
.x-aidrag__c:nth-child(1) { margin: 0 0 0 0; }
.x-aidrag__c:nth-child(2) { margin-left: 8px; }
.x-aidrag__c:nth-child(3) { margin-left: 16px; }
.x-aidrag__n { position: absolute; right: -8px; top: -10px; }
/* what was picked to be dragged (Ctrl + click) */
.x-v2--idea-ai-drag .x-ev__feed > button.hd-event:nth-of-type(1), .x-v2--idea-ai-drag .x-ev__feed > button.hd-event:nth-of-type(5) { outline: 2px solid var(--hd-accent); outline-offset: -2px; border-radius: 8px; }
.x-v2--idea-ai-drag .x-open__item:nth-child(2) { outline: 2px solid var(--hd-accent); outline-offset: 4px; border-radius: 8px; }
</style>
