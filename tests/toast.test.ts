import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import HdToastStack from '../src/components/HdToastStack.vue';

// a toast's background is drawn by the squircle fill (.hd-sqf): without it the text floats on the page, unreadable
describe('toasts', () => {
  it('a stacked toast has the squircle background, as a single toast does', async () => {
    const stack = mount(HdToastStack, { props: { toasts: [{ id: 1, text: 'Saved', timeout: 0 }], inline: true } });
    await stack.vm.$nextTick();
    const t = stack.find('.hd-toast');
    expect(t.exists()).toBe(true);
    expect(t.classes()).toContain('hd-sqf');
    expect(t.classes()).toContain('hd-on-banner');
  });
});
