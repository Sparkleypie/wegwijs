<script setup>
import { computed, ref } from 'vue';
import { change, me, nameOf, pageOf } from '../store.js';

const props = defineProps({ task: { type: Object, required: true }, person: { type: Object, required: true } });
const busy = ref(false);
const page = computed(() => pageOf(props.task.pageId));
const helper = computed(() => nameOf(props.task.helperId ?? props.person.buddyId));
const mine = computed(() => props.person.id === me.value.id);

async function toggle() {
  busy.value = true;
  await change(props.task.isDone ? 'DELETE' : 'PUT', `/tasks/${props.task.id}/done`);
  busy.value = false;
}
</script>

<template>
  <li class="task" :class="{ done: task.isDone }">
    <input :id="`task-${task.id}`" type="checkbox" :checked="task.isDone" :disabled="!mine || busy" @click.prevent="toggle">
    <div class="break">
      <label :for="`task-${task.id}`">{{ task.title }}</label>
      <p v-if="task.detail" class="small muted">{{ task.detail }}</p>
      <p class="small muted extra"><RouterLink v-if="page" :to="`/uitleg/${page.id}`">Lees: {{ page.title }}</RouterLink><span>Hulp nodig? Vraag {{ helper }}</span></p>
    </div>
    <slot />
  </li>
</template>

<style scoped>
.task { display: grid; grid-template-columns: 28px minmax(0, 1fr) auto; gap: 12px; align-items: start; }
input { appearance: none; display: grid; place-items: center; width: 28px; height: 28px; margin: 0; border: 2px solid var(--sign); border-radius: 6px; background: #fff; cursor: pointer; }
input:hover:not(:disabled) { background: var(--sign-soft); }
input:checked { background: var(--green); border-color: var(--green); }
input:checked::after { content: ''; width: 7px; height: 13px; margin-top: -3px; border: solid #fff; border-width: 0 3px 3px 0; rotate: 45deg; }
input:disabled { cursor: default; }
input:disabled:not(:checked) { border-color: #a9bad3; }
label { margin: 2px 0 0; font-size: 16px; cursor: pointer; }
.extra { display: flex; flex-wrap: wrap; gap: 0 18px; }
.done label { color: var(--muted); font-weight: 500; text-decoration: line-through; }
</style>
