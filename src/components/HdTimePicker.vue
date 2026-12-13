<script setup lang="ts">
/**
 * TimePicker: the N9's time picker is the round dial (HdTimeDial, the default, kind="dial"), as in the Calendar's event
 * times: just the dial under the title, minutes on the outer ring, hours on the inner disc, the values on the knobs (the
 * Clock's alarm editor adds the time in large type above it, HdTimeDial on its own).
 * showTime: the time in large type above the dial, as in the alarm editor. Show it when the picker covers what it sets (a
 * modal); leave it off when the field it fills stays in view (an expansion item under a time field).
 * kind="tumbler" is the alternative, the N9 com.nokia.extras TimePickerDialog + Tumbler, from its QML and constants.js; n9px x 2/3): a dark dialog
 * with a bold title in the accent (32 n9px), a tumbler framed by a 1px selection-blue line on black, columns split by 1px
 * white lines at 10%, rows of 64 n9px in bold white 24 n9px, the selected row on the blue selection band
 * (meegotouch-list-fullwidth-background-selected: #1080DD to #3F99E4), the column labels HR / MIN under the frame in
 * light grey #8C8C8C 22 n9px, AM/PM as a third column that doesn't loop, and two dark buttons 6 n9px apart.
 * Columns flick vertically (drag, wheel, Up/Down keys, or tap a value).
 * v-model: "HH:mm" (24-hour).
 */
import { ref, computed, watch } from 'vue';
import HdButton from './HdButton.vue';
import HdTimeDial from './HdTimeDial.vue';
const props = withDefaults(defineProps<{ kind?: 'dial' | 'tumbler'; showTime?: boolean; modelValue?: string; title?: string; hour24?: boolean; acceptLabel?: string; cancelLabel?: string; minuteStep?: number }>(),
  { kind: 'dial', showTime: false, modelValue: '10:45', title: 'Pick time', hour24: false, acceptLabel: 'Done', cancelLabel: 'Cancel', minuteStep: 1 });
const emit = defineEmits<{ 'update:modelValue': [v: string]; accept: [v: string]; cancel: [] }>();
const parse = (v: string) => { const [h, m] = v.split(':').map((n) => parseInt(n, 10)); return { h: (h ?? 0) % 24, m: (m ?? 0) % 60 }; };
const h = ref(parse(props.modelValue).h);
const m = ref(parse(props.modelValue).m);
watch(() => props.modelValue, (v) => { const p = parse(v); h.value = p.h; m.value = p.m; });
const pm = computed(() => h.value >= 12);
const value = computed(() => `${String(h.value).padStart(2, '0')}:${String(m.value).padStart(2, '0')}`);
function setValue(v: string) { const p = parse(v); h.value = p.h; m.value = p.m; commit(); }
function commit() { emit('update:modelValue', value.value); }
/** column models: values shown and the selected index */
const hours = computed(() => (props.hour24 ? Array.from({ length: 24 }, (_, i) => i) : Array.from({ length: 12 }, (_, i) => (i === 0 ? 12 : i))));
const hourIndex = computed(() => (props.hour24 ? h.value : h.value % 12));
const minutes = computed(() => Array.from({ length: Math.ceil(60 / props.minuteStep) }, (_, i) => i * props.minuteStep));
const minuteIndex = computed(() => Math.round(m.value / props.minuteStep) % minutes.value.length);
function setHourIndex(i: number) { const n = hours.value.length; i = ((i % n) + n) % n; h.value = props.hour24 ? i : i + (pm.value ? 12 : 0); commit(); }
function setMinuteIndex(i: number) { const n = minutes.value.length; i = ((i % n) + n) % n; m.value = minutes.value[i]!; commit(); }
function setPm(on: boolean) { if (on !== pm.value) { h.value = (h.value + 12) % 24; commit(); } }
const ROW = 43, VISIBLE = 5; // 64 n9px rows; the frame shows the selected row with the ones around it cut
/** the rows around the selection (loops), offset -2..+2 */
const around = (list: number[], idx: number) => Array.from({ length: VISIBLE }, (_, k) => { const o = k - 2; const n = list.length; return { o, v: list[(((idx + o) % n) + n) % n]! }; });
const pad = (n: number, hourCol: boolean) => (hourCol && !props.hour24 ? String(n) : String(n).padStart(2, '0'));
/* flick: drag vertically, one step per row height; wheel steps one */
let drag: { y: number; col: 'h' | 'm'; start: number } | null = null;
function down(e: PointerEvent, col: 'h' | 'm') { drag = { y: e.clientY, col, start: col === 'h' ? hourIndex.value : minuteIndex.value }; (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); }
function move(e: PointerEvent) { if (!drag) return; const steps = Math.round((drag.y - e.clientY) / ROW); (drag.col === 'h' ? setHourIndex : setMinuteIndex)(drag.start + steps); }
function up() { drag = null; }
function wheel(e: WheelEvent, col: 'h' | 'm') { e.preventDefault(); const d = e.deltaY > 0 ? 1 : -1; if (col === 'h') setHourIndex(hourIndex.value + d); else setMinuteIndex(minuteIndex.value + d); }
function key(e: KeyboardEvent, col: 'h' | 'm') {
  const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : e.key === 'PageDown' ? 5 : e.key === 'PageUp' ? -5 : 0;
  if (!d) return; e.preventDefault();
  if (col === 'h') setHourIndex(hourIndex.value + d); else setMinuteIndex(minuteIndex.value + d);
}
</script>
<template>
  <section class="hd-timepicker" :class="`hd-timepicker--${kind}`" role="dialog" :aria-label="title">
    <h2 class="hd-timepicker__title">{{ title }}</h2>
    <template v-if="kind === 'dial'">
      <HdTimeDial class="hd-timepicker__dial" :model-value="value" :size="260" :label="title" :show-time="showTime" @update:model-value="setValue" />
    </template>
    <div v-else class="hd-timepicker__tumbler" :style="{ '--hd-tp-row': `${ROW}px` }">
      <div v-for="col in (['h', 'm'] as const)" :key="col" class="hd-timepicker__col">
        <div class="hd-timepicker__view hd-focusable" role="spinbutton" tabindex="0"
          :aria-label="col === 'h' ? 'Hours' : 'Minutes'" :aria-valuenow="col === 'h' ? (hour24 ? h : hours[hourIndex]) : m"
          :aria-valuemin="col === 'h' ? (hour24 ? 0 : 1) : 0" :aria-valuemax="col === 'h' ? (hour24 ? 23 : 12) : 59"
          @pointerdown="down($event, col)" @pointermove="move" @pointerup="up" @pointercancel="up" @wheel="wheel($event, col)" @keydown="key($event, col)">
          <button v-for="r in around(col === 'h' ? hours : minutes, col === 'h' ? hourIndex : minuteIndex)" :key="r.o" type="button" tabindex="-1"
            class="hd-timepicker__item" :class="{ 'is-sel': r.o === 0 }" :style="{ top: `calc(50% + ${r.o} * var(--hd-tp-row) - var(--hd-tp-row) / 2)` }"
            @click="r.o && (col === 'h' ? setHourIndex(hourIndex + r.o) : setMinuteIndex(minuteIndex + r.o))">{{ pad(r.v, col === 'h') }}</button>
        </div>
        <span class="hd-timepicker__label">{{ col === 'h' ? 'HR' : 'MIN' }}</span>
      </div>
      <div v-if="!hour24" class="hd-timepicker__col">
        <div class="hd-timepicker__view" role="radiogroup" aria-label="AM or PM">
          <button v-for="(ap, k) in ['AM', 'PM']" :key="ap" type="button" role="radio" class="hd-timepicker__item hd-focusable" :class="{ 'is-sel': (k === 1) === pm }"
            :aria-checked="(k === 1) === pm ? 'true' : 'false'" :style="{ top: `calc(50% + ${k - (pm ? 1 : 0)} * var(--hd-tp-row) - var(--hd-tp-row) / 2)` }"
            @click="setPm(k === 1)">{{ ap }}</button>
        </div>
        <span class="hd-timepicker__label"></span>
      </div>
    </div>
    <footer class="hd-timepicker__buttons">
      <HdButton :variant="kind === 'tumbler' ? 'dark' : 'default'" class="hd-picker-btn" @click="emit('accept', value)">{{ acceptLabel }}</HdButton>
      <HdButton :variant="kind === 'tumbler' ? 'dark' : 'default'" class="hd-picker-btn" @click="emit('cancel')">{{ cancelLabel }}</HdButton>
    </footer>
  </section>
</template>
<style>
/* the dial follows the colour mode (white by default, as the N9's Calendar and Clock); the tumbler is the dark QML dialog */
.hd-timepicker { display: inline-flex; flex-direction: column; width: 400px; max-width: 100%; padding: var(--hd-space-xlarge); border-radius: var(--hd-radius-card); background: var(--hd-c-surface); color: var(--hd-c-fg); user-select: none; }
.hd-timepicker--tumbler { background: #000; color: #fff; }
.hd-timepicker__title { margin: 0 0 var(--hd-space-xlarge); font: 700 var(--hd-font-size-xlarge)/1.1 var(--hd-font-family-base); color: var(--hd-accent); }
/* the frame: 1px of the selection blue around black (TUMBLER_BORDER_MARGIN) */
.hd-timepicker__tumbler { display: flex; }
.hd-timepicker__col { flex: 1 1 0; display: flex; flex-direction: column; min-width: 0; }
.hd-timepicker__view { position: relative; height: 164px; overflow: hidden; background: #000; border-block: 1px solid var(--hd-color-accent-selected); cursor: ns-resize; touch-action: none; }
.hd-timepicker__col:first-child .hd-timepicker__view { border-inline-start: 1px solid var(--hd-color-accent-selected); }
.hd-timepicker__col:last-child .hd-timepicker__view { border-inline-end: 1px solid var(--hd-color-accent-selected); }
.hd-timepicker__col + .hd-timepicker__col .hd-timepicker__view { box-shadow: inset 1px 0 rgba(255,255,255,.1); }
.hd-timepicker__item { position: absolute; left: 0; right: 0; height: var(--hd-tp-row); padding: 0; border: 0; background: none; color: #fff; font: 700 var(--hd-font-size-default)/1 var(--hd-font-family-base); font-variant-numeric: tabular-nums; cursor: inherit; }
.hd-timepicker__item.is-sel { background: linear-gradient(#1080DD, var(--hd-color-accent-selected) 50%, #3F99E4); }
.hd-timepicker__label { height: 36px; display: flex; align-items: center; justify-content: center; color: var(--hd-color-palette-button-secondary-foreground); font: var(--hd-font-weight-light) var(--hd-font-size-button)/1 var(--hd-font-family-light); }
.hd-timepicker .hd-td__time { color: inherit; }
.hd-timepicker__dial { align-self: center; margin: var(--hd-space-xlarge) 0 var(--hd-space-xxlarge); }
.hd-timepicker__buttons { display: flex; gap: 4px; }
</style>
