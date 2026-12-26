<script setup lang="ts">
/**
 * The AI workspace's page in the Overview, under its windows: what is in the workspace, each with ✕, and the text field that
 * writes to its agents. The host brings all words and does everything: `things` in the order they show, `note` (who reads it and
 * where they run), and in the default slot the newest question and answer (classes x-ai__talk, x-ai__me, x-ai__it, x-ai__say, x-ai__do).
 */
import HdAvatar from '../../components/HdAvatar.vue';
import HdButton from '../../components/HdButton.vue';
import HdIcon from '../../components/HdIcon.vue';
import HdSquircle from '../../components/HdSquircle.vue';
import HdTextField from '../../components/HdTextField.vue';
import type { IconTone } from '../../lighting';
/** one thing in the workspace: somebody (`person`, with a picture or initials) or something of an app (its icon) */
export interface AiPageThing { id: string; title: string; note?: string; person?: boolean; src?: string; icon?: string; color?: string; tone?: IconTone; /** it can't be read (any more): `note` says why */ problem?: boolean }
withDefaults(defineProps<{ things: AiPageThing[]; note?: string; placeholder?: string; heading?: string; label?: string; send?: string; busy?: boolean; disabled?: boolean }>(),
  { note: '', placeholder: '', heading: 'In this workspace', label: 'AI workspace', send: 'Send' });
const text = defineModel<string>('text', { default: '' });
const emit = defineEmits<{ out: [id: string]; send: [] }>();
</script>
<template>
  <section class="x-ai" :aria-label="label">
    <slot />
    <h3 class="x-ai__h">{{ heading }}</h3>
    <ul class="x-ai__in">
      <li v-for="t in things" :key="t.id" class="x-ai__chip" :class="{ 'is-problem': t.problem }">
        <HdAvatar v-if="t.person" :name="t.title" :src="t.src" :size="30" />
        <HdSquircle v-else :size="30" :color="t.color" lighting="lit" :tone="t.tone"><HdIcon :name="t.icon ?? 'list'" :size="16" :lit="t.tone === 'light' ? 'dark' : true" /></HdSquircle>
        <span><span class="x-ai__t" :title="t.title">{{ t.title }}</span><small v-if="t.note">{{ t.note }}</small></span>
        <button type="button" class="x-ai__x hd-focusable" :aria-label="`Take ${t.title} out`" @click="emit('out', t.id)"><HdIcon name="close" :size="14" /></button>
      </li>
    </ul>
    <form class="x-ai__ask" @submit.prevent="emit('send')">
      <HdTextField v-model="text" :placeholder="placeholder" :aria-label="placeholder" :disabled="disabled" />
      <HdButton variant="accent" type="submit" :disabled="busy || disabled">{{ send }}</HdButton>
    </form>
    <p v-if="note" class="x-ai__note">{{ note }}</p>
  </section>
</template>
<style>
.x-ai { display: flex; flex-direction: column; min-height: 0; color: var(--hd-c-fg); font: 400 var(--hd-font-size-small)/1.3 var(--hd-font-family-base); }
.x-ai > * { flex: none; }
.x-ai__h { margin: 0 0 10px; font: 700 var(--hd-font-size-small)/1 var(--hd-font-family-base); color: var(--hd-c-fg-secondary); }
/* the field stays in sight: many things, and a long answer, scroll in their own place */
.x-ai__in { display: flex; flex-wrap: wrap; gap: 8px; max-height: 152px; overflow: auto; margin: 0 0 16px; padding: 0; list-style: none; }
.x-ai__chip { display: inline-flex; align-items: center; gap: 9px; padding: 6px 4px 6px 7px; border-radius: var(--hd-radius-card); background: color-mix(in srgb, var(--hd-c-fg) 9%, transparent); }
.x-ai__chip > span { display: flex; flex-direction: column; gap: 3px; line-height: 1; }
.x-ai__t { max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.2; }
.x-ai__chip.is-problem small { color: var(--hd-color-palette-warning); }
.x-ai__chip small { max-width: 280px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.2; font-size: var(--hd-font-size-xsmall); color: var(--hd-c-fg-secondary); }
.x-ai__x { display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 8px; background: none; color: var(--hd-c-fg-secondary); cursor: pointer; }
.x-ai__x:hover { background: var(--hd-c-pressed); color: var(--hd-c-fg); }
.x-ai__ask { display: flex; align-items: center; gap: 10px; }
.x-ai__ask .hd-field { flex: 1; min-width: 0; margin: 0; }
.x-ai__note { margin: 10px 0 0; color: var(--hd-c-fg-secondary); }
.x-ai > .x-ai__talk { flex: 0 1 auto; min-height: 72px; overflow: auto; }
.x-ai__talk { display: flex; flex-direction: column; gap: 10px; margin: 0 0 18px; padding: 16px; border-radius: var(--hd-radius-card); background: color-mix(in srgb, var(--hd-c-fg) 6%, transparent); }
.x-ai__me { align-self: flex-end; max-width: 75%; margin: 0; padding: 9px 13px; border-radius: 12px; background: var(--hd-accent-fill); color: #fff; }
.x-ai__it { display: flex; gap: 10px; }
.x-ai__say { min-width: 0; overflow-wrap: anywhere; }
.x-ai__say p { margin: 4px 0 12px; line-height: 1.4; }
.x-ai__do { display: flex; flex-wrap: wrap; gap: 8px; }
</style>
