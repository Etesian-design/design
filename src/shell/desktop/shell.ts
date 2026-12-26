/** Types and the injection key of the shared desktop (XShell.vue). */
import type { InjectionKey } from 'vue';
import type { IconTone } from '../../lighting';
import type { XMenuItem } from '../parts/types';
import type { WindowManager } from './windowManager';
import type { ShellSource, ShellThing } from './useShellDrag';

/** an app the desktop can open: in the dock (unless pinned is false), the Overview and Search */
export interface ShellApp { id: string; title: string; icon: string; /** the icon's drawing (app-art.ts) */ art?: string; color: string; tone?: IconTone; pinned?: boolean }
export interface ShellMenu { label: string; items: XMenuItem[] }
/** what a page inside a window can do with the desktop: open another app as a window instead of leaving the desktop */
export interface ShellApi {
  open(id: string): void; close(id: string): void; wm: WindowManager;
  /** opens an app's window on a workspace without going there (only with `spaces`) */
  openOn?(id: string, space: string): void;
  /** makes something in the host's Events pane go to a workspace by dragging: `v-bind="shell.source(thing)"` (only with `spaces`) */
  source?(thing: ShellThing): ShellSource;
}
/** a workspace of the host's own, after the user's: the AI workspace. `id` is not a number (the user's are) */
export interface ShellSpace {
  id: string; name: string;
  /** who is in it, on its card */
  people?: { name: string; src?: string }[];
  /** on its card while nothing is on it */
  empty?: string;
  /** shown while something is picked or dragged in the Overview: what this workspace does with it */
  hint?: string;
  /** why something can't go there, in one line; undefined: it can */
  refuses?(thing: ShellThing): string | undefined;
}
/** what was dropped on one of the host's workspaces, without the windows (they are there now). `x`, `y`: where, in the desktop's area */
export interface ShellDrop { space: string; things: ShellThing[]; text?: string; x: number; y: number }
export const SHELL: InjectionKey<ShellApi> = Symbol('etesian-shell');
