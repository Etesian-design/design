<script setup lang="ts">
/**
 * The Overview's workspace row, along the top of the open-windows pane. Each workspace is a small card showing
 * its windows as plain shapes; the current one is lit; a full-screen app is a workspace of its own (its squircle and name);
 * '+' adds an empty one. The AI workspace (`agents`, or `people` with their pictures) shows its agents over its windows, and
 * `empty` while there is nothing on it. `drop` marks the card a window is being dragged onto ('+' is one more after the last).
 * One with `own` can be removed, by its × or with Delete, while there is another. Left and Right go along the row.
 */
import { computed, onMounted, ref, watch } from 'vue';
import HdSquircle from '../../components/HdSquircle.vue';
import HdIcon from '../../components/HdIcon.vue';
import HdAvatar from '../../components/HdAvatar.vue';
import { app as appOf } from '../parts/data';
export interface Workspace { id?: string; name: string; wins?: [number, number, number, number][]; full?: string; agents?: string[]; people?: { name: string; src?: string }[]; empty?: string; own?: boolean }
const props = withDefaults(defineProps<{ items: Workspace[]; current?: number; drop?: number | null }>(), { current: 0, drop: null });
const emit = defineEmits<{ pick: [i: number]; add: []; remove: [i: number] }>();
const removable = computed(() => props.items.filter((w) => w.own).length > 1);
const who = (w: Workspace) => w.people ?? w.agents?.map((name) => ({ name, src: undefined }));
const EMPTY = 'Drag agents, windows and events here';
const emptyOf = (w: Workspace) => (w.wins?.length || who(w)?.length ? '' : w.empty ?? (w.agents ? EMPTY : ''));
const label = (w: Workspace) => (w.full ? `${w.full}, full screen` : [w.name, w.id !== undefined && w.wins ? (w.wins.length === 1 ? '1 window' : `${w.wins.length || 'no'} windows`) : '', w.people?.map((p) => p.name).join(', ')].filter(Boolean).join(', '));
/* in a row that is longer than its place, the current one is in sight */
const row = ref<HTMLElement>();
const show = () => row.value?.querySelector('.is-current')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
onMounted(show); watch(() => props.current, show, { flush: 'post' });
function onKey(e: KeyboardEvent, i: number) {
  if (e.key === 'Delete' && props.items[i]?.own && removable.value) { e.preventDefault(); e.stopPropagation(); emit('remove', i); return; }
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const l = [...row.value!.querySelectorAll<HTMLElement>('.x-ws__card')];
  const d = (e.key === 'ArrowRight') === (getComputedStyle(row.value!).direction !== 'rtl') ? 1 : -1;
  e.preventDefault(); e.stopPropagation(); l[i + d]?.focus();
}
</script>
<template>
  <ul ref="row" class="x-ws" aria-label="Workspaces">
    <li v-for="(w, i) in items" :key="w.id ?? w.name" class="x-ws__item">
      <button type="button" class="x-ws__card hd-focusable" :class="{ 'is-current': i === current, 'is-drop': i === drop, 'is-full': !!w.full }" :data-space="w.id"
        :aria-current="i === current ? 'true' : undefined" :aria-label="label(w)" @click="emit('pick', i)" @keydown="onKey($event, i)">
        <template v-if="w.full">
          <HdSquircle :size="40" :color="appOf(w.full).color" lighting="lit" :tone="appOf(w.full).tone"><HdIcon :name="appOf(w.full).icon" :size="20" lit /></HdSquircle>
        </template>
        <span v-for="(r, k) in w.wins ?? []" v-else :key="k" class="x-ws__win" :style="{ left: `${r[0]}%`, top: `${r[1]}%`, width: `${r[2]}%`, height: `${r[3]}%` }"></span>
        <span v-if="who(w)?.length" class="x-ws__who"><HdAvatar v-for="(a, k) in who(w)!.slice(0, who(w)!.length > 5 ? 4 : 5)" :key="k" :name="a.name" :src="a.src" :size="26" /><b v-if="who(w)!.length > 5" class="x-ws__more">+{{ who(w)!.length - 4 }}</b></span>
        <span v-else-if="emptyOf(w)" class="x-ws__empty">{{ emptyOf(w) }}</span>
      </button>
      <button v-if="w.own && removable" type="button" class="x-ws__rm hd-focusable" :aria-label="`Remove ${w.name}`" title="Remove: its windows go to the one beside it" @click="emit('remove', i)"><HdIcon name="close" :size="12" /></button>
      <span class="x-ws__name">{{ w.full ?? w.name }}<HdIcon v-if="w.full" name="fullscreen" :size="12" /></span>
    </li>
    <li class="x-ws__item">
      <button type="button" class="x-ws__card x-ws__add hd-focusable" :class="{ 'is-drop': drop === items.length }" data-space="+" aria-label="Add a workspace" @click="emit('add')" @keydown="onKey($event, items.length)"><HdIcon name="add" :size="24" /></button>
      <span class="x-ws__name">&nbsp;</span>
    </li>
  </ul>
</template>
<style>
.x-ws { display: flex; gap: 18px; margin: 0 0 26px; padding: 0 0 22px; list-style: none; border-bottom: 1px solid var(--hd-c-divider); }
.x-ws__item { position: relative; flex: none; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.x-ws__card { position: relative; display: grid; place-items: center; width: 176px; height: 99px; padding: 0; border: 0; border-radius: var(--hd-radius-card); overflow: hidden; cursor: pointer; color: var(--hd-c-fg);
  background: radial-gradient(160px 90px at 70% 30%, color-mix(in srgb, var(--hd-accent) 22%, transparent), transparent 70%), var(--hd-surface-home); box-shadow: 0 0 0 1px var(--hd-c-divider); }
.x-ws__card.is-full { background: var(--hd-surface-chrome); }
.x-ws__card.is-current { box-shadow: 0 0 0 3px var(--hd-accent); }
.x-ws__card.is-drop { box-shadow: none; outline: 2px dashed var(--hd-accent); outline-offset: 3px; background: color-mix(in srgb, var(--hd-accent) 28%, var(--hd-surface-home)); }
.x-ws__win { position: absolute; border-radius: 4px; background: var(--hd-surface-chrome); box-shadow: 0 1px 3px rgba(0,0,0,.3); border-top: 4px solid color-mix(in srgb, var(--hd-c-fg) 22%, var(--hd-surface-chrome)); }
.x-ws__who { position: absolute; right: 8px; bottom: 8px; display: flex; gap: 4px; }
.x-ws__empty { padding: 0 14px; font: 400 var(--hd-font-size-xsmall)/1.3 var(--hd-font-family-base); color: var(--hd-c-fg-secondary); }
/* removing one: its × shows with the pointer or the keyboard on the card, and always where there is no pointer to hover */
.x-ws__rm { position: absolute; z-index: 1; top: 4px; inset-inline-end: 4px; display: grid; place-items: center; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 8px; opacity: 0; cursor: pointer; color: var(--hd-c-fg);
  background: linear-gradient(var(--hd-c-pressed), var(--hd-c-pressed)), var(--hd-surface-home); }
.x-ws__item:hover .x-ws__rm, .x-ws__item:focus-within .x-ws__rm { opacity: 1; }
@media (hover: none) { .x-ws__item .x-ws__rm { opacity: 1; width: 32px; height: 32px; } }
.x-ws__more { display: grid; place-items: center; height: 26px; font: 700 var(--hd-font-size-xsmall)/1 var(--hd-font-family-base); }
.x-ws__add { width: 99px; background: transparent; box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--hd-c-fg) 25%, transparent); color: var(--hd-c-fg-secondary); }
.x-ws__add:hover { background: var(--hd-c-pressed); }
.x-ws__name { display: inline-flex; align-items: center; gap: 5px; font: 400 var(--hd-font-size-small)/1 var(--hd-font-family-base); color: var(--hd-c-fg-secondary); }
.x-ws__item:has(.is-current) .x-ws__name { color: var(--hd-c-fg); font-weight: 700; }
</style>
