// SPDX-License-Identifier: GPL-3.0-only
/**
 * Example app icons: icons from the Reversal icon theme (GPL-3.0, see README.md here), put on the Etesian squircle with
 * the N9 lighting. Examples of the rules in docs/06-iconography.md, not a set to copy: see the "App icons: examples" story.
 */
import contacts from './contacts.svg?raw';
import calendar from './calendar.svg?raw';
import search from './search.svg?raw';
import notes from './notes.svg?raw';
import documents from './documents.svg?raw';
import calculator from './calculator.svg?raw';
import settings from './settings.svg?raw';
import maps from './maps.svg?raw';
import music from './music.svg?raw';
import videos from './videos.svg?raw';
import mail from './mail.svg?raw';
import weather from './weather.svg?raw';

export interface IconExample {
  name: string;
  /** the object layer: an SVG drawn over the lit tile */
  svg: string;
  /** the tile's colour (HdSquircle `color`) */
  color: string;
  tone: 'colour' | 'light';
  /** paper and other objects that are the tile: lit in their own colour, no hue shift */
  paper?: { top: string; bottom: string };
  /** the Reversal icon it comes from */
  source: string;
}

export const ICON_EXAMPLES: IconExample[] = [
  { name: 'Contacts', svg: contacts, color: '#329bff', tone: 'colour', source: 'addressbook' },
  { name: 'Calendar', svg: calendar, color: '#f1f3f5', tone: 'light', source: 'office-calendar' },
  { name: 'Search', svg: search, color: '#329bff', tone: 'colour', source: 'preferences-system-search' },
  { name: 'Notes', svg: notes, color: '#ffbe37', tone: 'colour', paper: { top: 'color-mix(in oklab, #ffbe37 55%, #fff6c0)', bottom: 'color-mix(in oklab, #ffbe37 85%, #ffd84a)' }, source: 'accessories-text-editor' },
  { name: 'Documents', svg: documents, color: '#f1f3f5', tone: 'light', source: 'tomboy' },
  { name: 'Calculator', svg: calculator, color: '#ffa53c', tone: 'colour', source: 'calc' },
  { name: 'Settings', svg: settings, color: '#a0b4c3', tone: 'colour', source: 'preferences-system' },
  { name: 'Maps', svg: maps, color: '#3250e6', tone: 'colour', source: 'gnome-maps' },
  { name: 'Music', svg: music, color: '#ff4b5a', tone: 'colour', source: 'rhythmbox' },
  { name: 'Videos', svg: videos, color: '#ffbe37', tone: 'colour', source: 'totem' },
  { name: 'Mail', svg: mail, color: '#0b56c7', tone: 'colour', source: 'internet-mail' },
  { name: 'Weather', svg: weather, color: '#329bff', tone: 'colour', source: 'indicator-weather' },
];
