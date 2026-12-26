import type { Meta, StoryObj } from '@storybook/vue3-vite';
import KdeApps, { type KdeState } from './KdeApps.vue';
const meta: Meta = { title: 'Ideas/KDE apps', parameters: { layout: 'fullscreen' } };
export default meta;
export const Apps: StoryObj<{ state: KdeState }> = {
  args: { state: 'people' }, argTypes: { state: { control: 'select', options: ['people', 'agent', 'small', 'connect', 'news', 'story', 'search'] } },
  render: (args) => ({ components: { KdeApps }, setup: () => ({ args }), template: '<div style="width:1920px;height:1104px;display:flex;overflow:hidden"><KdeApps :state="args.state" /></div>' }),
};
