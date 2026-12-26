<script setup lang="ts">
/**
 * The Overview's workspace row, along the top of the open-windows pane. Each workspace is a small card showing
 * its windows as plain shapes; the current one is lit; a full-screen app is a workspace of its own (its squircle and name);
 * '+' adds an empty one. The AI workspace (`agents`) shows its agents over its windows. `drop` marks the card a window is being dragged onto.
 */
import HdSquircle from '../../components/HdSquircle.vue';
import HdIcon from '../../components/HdIcon.vue';
import HdAvatar from '../../components/HdAvatar.vue';
import { app as appOf } from '../parts/data';
export interface Workspace { name: string; wins?: [number, number, number, number][]; full?: string; agents?: string[] }
withDefaults(defineProps<{ items: Workspace[]; current?: number; drop?: number | null }>(), { current: 0, drop: null });
</script>
<template>
  <ul class="x-ws" aria-label="Workspaces">
    <li v-for="(w, i) in items" :key="w.name" class="x-ws__item">
      <button type="button" class="x-ws__card hd-focusable" :class="{ 'is-current': i === current, 'is-drop': i === drop, 'is-full': !!w.full }"
        :aria-current="i === current ? 'true' : undefined" :aria-label="w.full ? `${w.full}, full screen` : w.name">
        <template v-if="w.full">
          <HdSquircle :size="40" :color="appOf(w.full).color" lighting="lit" :tone="appOf(w.full).tone"><HdIcon :name="appOf(w.full).icon" :size="20" lit /></HdSquircle>
        </template>
        <span v-for="(r, k) in w.wins ?? []" v-else :key="k" class="x-ws__win" :style="{ left: `${r[0]}%`, top: `${r[1]}%`, width: `${r[2]}%`, height: `${r[3]}%` }"></span>
        <span v-if="w.agents?.length" class="x-ws__who"><HdAvatar v-for="a in w.agents" :key="a" :name="a" :size="26" /></span>
        <span v-else-if="w.agents" class="x-ws__empty">Drag agents, windows and events here</span>
      </button>
      <span class="x-ws__name">{{ w.full ?? w.name }}<HdIcon v-if="w.full" name="fullscreen" :size="12" /></span>
    </li>
    <li class="x-ws__item">
      <button type="button" class="x-ws__card x-ws__add hd-focusable" aria-label="Add a workspace"><HdIcon name="add" :size="24" /></button>
      <span class="x-ws__name">&nbsp;</span>
    </li>
  </ul>
</template>
<style>
.x-ws { display: flex; gap: 18px; margin: 0 0 26px; padding: 0 0 22px; list-style: none; border-bottom: 1px solid var(--hd-c-divider); }
.x-ws__item { display: flex; flex-direction: column; align-items: center; gap: 8px; }
.x-ws__card { position: relative; display: grid; place-items: center; width: 176px; height: 99px; padding: 0; border: 0; border-radius: var(--hd-radius-card); overflow: hidden; cursor: pointer; color: var(--hd-c-fg);
  background: radial-gradient(160px 90px at 70% 30%, color-mix(in srgb, var(--hd-accent) 22%, transparent), transparent 70%), var(--hd-surface-home); box-shadow: 0 0 0 1px var(--hd-c-divider); }
.x-ws__card.is-full { background: var(--hd-surface-chrome); }
.x-ws__card.is-current { box-shadow: 0 0 0 3px var(--hd-accent); }
.x-ws__card.is-drop { box-shadow: none; outline: 2px dashed var(--hd-accent); outline-offset: 3px; background: color-mix(in srgb, var(--hd-accent) 28%, var(--hd-surface-home)); }
.x-ws__win { position: absolute; border-radius: 4px; background: var(--hd-surface-chrome); box-shadow: 0 1px 3px rgba(0,0,0,.3); border-top: 4px solid color-mix(in srgb, var(--hd-c-fg) 22%, var(--hd-surface-chrome)); }
.x-ws__who { position: absolute; right: 8px; bottom: 8px; display: flex; gap: 4px; }
.x-ws__empty { padding: 0 14px; font: 400 var(--hd-font-size-xsmall)/1.3 var(--hd-font-family-base); color: var(--hd-c-fg-secondary); }
.x-ws__add { width: 99px; background: transparent; box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--hd-c-fg) 25%, transparent); color: var(--hd-c-fg-secondary); }
.x-ws__add:hover { background: var(--hd-c-pressed); }
.x-ws__name { display: inline-flex; align-items: center; gap: 5px; font: 400 var(--hd-font-size-small)/1 var(--hd-font-family-base); color: var(--hd-c-fg-secondary); }
.x-ws__item:has(.is-current) .x-ws__name { color: var(--hd-c-fg); font-weight: 700; }
</style>
