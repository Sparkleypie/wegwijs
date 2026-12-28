<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import PageStatus from '../components/PageStatus.vue';
import { search } from '../search.js';
import { nameOf, pageOf, store } from '../store.js';

const route = useRoute();
const query = computed(() => (route.query.q ?? '').trim());
const found = computed(() => search(store.data, query.value));
const nothing = computed(() => !found.value.pages.length && !found.value.topics.length && !found.value.questions.length);
</script>

<template>
  <div class="head"><div><h1>Zoeken</h1><p v-if="query">Dit vonden we voor “{{ query }}”.</p><p v-else>Typ hierboven waar je naar zoekt.</p></div></div>
  <div v-if="query && nothing" class="card stack">
    <p><strong>Hier is nog niets over geschreven.</strong> Zet het bij de vragen, dan ziet het team wat er mist.</p>
    <div><RouterLink :to="{ path: '/vragen', query: { q: query } }" class="button">Maak er een vraag van</RouterLink></div>
  </div>
  <div v-else class="stack">
    <section v-if="found.topics.length" class="card">
      <h2>Bij wie moet je zijn?</h2>
      <ul class="list"><li v-for="topic in found.topics" :key="topic.id"><h3>{{ topic.name }}</h3><p>{{ topic.personId ? nameOf(topic.personId) : 'Nog niemand' }}<span v-if="topic.backupId" class="muted">, anders {{ nameOf(topic.backupId) }}</span></p></li></ul>
    </section>
    <section v-if="found.pages.length" class="card">
      <h2>Uitleg</h2>
      <ul class="list"><li v-for="page in found.pages" :key="page.id" class="page"><h3><RouterLink :to="`/uitleg/${page.id}`">{{ page.title }}</RouterLink></h3><PageStatus :page="page" /></li></ul>
    </section>
    <section v-if="found.questions.length" class="card">
      <h2>Vragen</h2>
      <ul class="list"><li v-for="question in found.questions" :key="question.id" class="break"><h3>{{ question.text }}</h3>
        <p v-if="question.answer">{{ question.answer }}</p>
        <p v-else-if="question.answerPageId">Het antwoord staat hier: <RouterLink :to="`/uitleg/${question.answerPageId}`">{{ pageOf(question.answerPageId)?.title }}</RouterLink></p>
        <p v-else class="muted">Nog zonder antwoord. <RouterLink to="/vragen">Weet jij het?</RouterLink></p></li></ul>
    </section>
  </div>
</template>

<style scoped>
.page { display: grid; justify-items: start; gap: 6px; }
</style>
