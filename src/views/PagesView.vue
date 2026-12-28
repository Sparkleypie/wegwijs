<script setup>
import { Plus } from '@lucide/vue';
import { computed, ref } from 'vue';
import PageStatus from '../components/PageStatus.vue';
import { nameOf, store } from '../store.js';

const onlyChecks = ref(false);
const checks = computed(() => store.data.pages.filter((page) => page.needsCheck).length);
const groups = computed(() => {
  const pages = store.data.pages.filter((page) => !onlyChecks.value || page.needsCheck);
  return [...new Set(pages.map((page) => page.category))].sort((a, b) => a.localeCompare(b, 'nl'))
    .map((category) => ({ category, pages: pages.filter((page) => page.category === category) }));
});
</script>

<template>
  <div class="head">
    <div><h1>Uitleg</h1><p>Zo doen we het hier. Elke pagina heeft iemand die zorgt dat die blijft kloppen.</p></div>
    <RouterLink to="/uitleg/nieuw" class="button"><Plus :size="18" />Nieuwe pagina</RouterLink>
  </div>
  <label v-if="checks" class="filter"><input v-model="onlyChecks" type="checkbox"> Laat alleen zien wat gecontroleerd moet worden ({{ checks }})</label>
  <section v-for="group in groups" :key="group.category" class="group">
    <h2>{{ group.category }}</h2>
    <ul class="card list">
      <li v-for="page in group.pages" :key="page.id">
        <h3 class="break"><RouterLink :to="`/uitleg/${page.id}`">{{ page.title }}</RouterLink></h3>
        <PageStatus :page="page" />
        <span class="small muted">Bijgehouden door {{ nameOf(page.ownerId) }}</span>
      </li>
    </ul>
  </section>
  <p v-if="!groups.length" class="empty">{{ onlyChecks ? 'Alles is nagekeken.' : 'Er is nog geen uitleg. Begin met de vraag die je het vaakst krijgt.' }}</p>
</template>

<style scoped>
.filter { display: flex; align-items: center; gap: 10px; min-height: 44px; margin: -8px 0 16px; font-weight: 500; font-size: 15px; cursor: pointer; }
.filter input { width: 20px; height: 20px; margin: 0; accent-color: var(--sign); }
.group { margin-bottom: 26px; }
.group h2 { margin-bottom: 10px; }
.list li { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; }
h3 { flex: 1 1 100%; font-size: 17px; }
</style>
