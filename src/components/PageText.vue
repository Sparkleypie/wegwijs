<script setup>
import { computed, h } from 'vue';
import { parse } from '../text.js';

const props = defineProps({ body: { type: String, required: true } });
const blocks = computed(() => parse(props.body));

const Parts = ({ parts }) => parts.map((part) => {
  if (part.type === 'bold') return h('strong', part.text);
  if (part.type === 'ask') return h('mark', `Nog navragen: ${part.text || 'dit klopt nog niet'}`);
  if (part.type === 'link') return h('a', { href: part.href, target: '_blank', rel: 'noopener noreferrer' }, part.text);
  return part.text;
});
Parts.props = ['parts'];
</script>

<template>
  <div class="text break">
    <template v-for="(block, index) in blocks" :key="index">
      <h2 v-if="block.type === 'heading'"><Parts :parts="block.parts" /></h2>
      <ol v-else-if="block.type === 'steps'"><li v-for="(item, n) in block.items" :key="n"><div><Parts :parts="item" /></div></li></ol>
      <ul v-else-if="block.type === 'points'"><li v-for="(item, n) in block.items" :key="n"><Parts :parts="item" /></li></ul>
      <p v-else><Parts :parts="block.parts" /></p>
    </template>
  </div>
</template>

<style scoped>
.text { display: grid; gap: 14px; max-width: 66ch; font-size: 17px; line-height: 1.6; }
h2 { margin-top: 12px; }
ol { counter-reset: step; display: grid; gap: 12px; }
ol li { counter-increment: step; display: grid; grid-template-columns: 30px minmax(0, 1fr); gap: 12px; }
ol li::before { content: counter(step); width: 30px; height: 30px; border-radius: 4px; background: var(--sign); color: #fff; font-size: 15px; font-weight: 750; line-height: 30px; text-align: center; }
ol li div { padding-top: 1px; }
ul { display: grid; gap: 8px; }
ul li { position: relative; padding-left: 20px; }
ul li::before { content: ''; position: absolute; left: 3px; top: 10px; width: 7px; height: 7px; background: var(--sign); clip-path: polygon(0 0, 100% 50%, 0 100%); }
:deep(mark) { padding: 1px 6px; border-radius: 3px; background: var(--yellow); color: #3d2f00; font-weight: 650; }
</style>
