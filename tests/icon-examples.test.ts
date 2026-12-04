import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { mount } from '@vue/test-utils';
import { composeStories } from '@storybook/vue3-vite';
import { ICON_EXAMPLES } from '../src/icon-examples';
import * as stories from '../src/stories/IconExamples.stories';

describe('example app icons', () => {
  it('each has its drawing, a tile colour and its Reversal source', () => {
    expect(ICON_EXAMPLES.length).toBe(12);
    for (const x of ICON_EXAMPLES) {
      expect(x.svg, x.name).toMatch(/^<svg[\s\S]*<\/svg>\s*$/);
      expect(x.color, x.name).toMatch(/^#[0-9a-f]{6}$/);
      // Reversal's own tile and its drop shadow are gone: the Etesian squircle is the tile
      expect(x.svg, x.name).not.toMatch(/data-big|sodipodi|inkscape:/);
    }
    // ids are unique across icons, so several can share a page
    const ids = ICON_EXAMPLES.flatMap((x) => [...x.svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('paper keeps its own colour: Notes is lit without the hue shift', () => {
    const notes = ICON_EXAMPLES.find((x) => x.name === 'Notes')!;
    expect(notes.paper?.top).toContain(notes.color);
    expect(notes.paper?.bottom).toContain(notes.color);
  });

  it('are credited and licensed', () => {
    const readme = readFileSync('src/icon-examples/README.md', 'utf8');
    for (const x of ICON_EXAMPLES) expect(readme).toContain(`| ${x.name.toLowerCase()}.svg | ${x.source}.svg |`);
    expect(readFileSync('src/icon-examples/COPYING', 'utf8')).toContain('GNU GENERAL PUBLIC LICENSE');
    expect(readFileSync('NOTICE', 'utf8')).toContain('Reversal icon theme');
  });

  it('the story says they are examples, not the set to copy, and draws every icon lit', () => {
    const { Examples } = composeStories(stories);
    const w = mount(Examples as any, { attachTo: document.body });
    const about = w.find('.hd-icon-examples__about').text();
    expect(about).toContain('examples of the iconography rules, not the Etesian icon set');
    expect(about).toContain('Meeye');
    expect(w.findAll('.hd-icon-lit .hd-icon-example > svg').length).toBe(24);
    w.unmount();
  });
});
