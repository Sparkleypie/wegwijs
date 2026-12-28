<script setup>
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ago, plural } from '../format.js';
import { search, suggest } from '../search.js';
import { change, me, nameOf, openQuestions, pageOf, store } from '../store.js';

const route = useRoute();
const words = ref(route.query.q ?? '');
const answering = ref(null);
const answer = ref('');

const answered = computed(() => store.data.questions.filter((question) => question.answeredAt).sort((a, b) => b.answeredAt.localeCompare(a.answeredAt)));
const suggestions = computed(() => (words.value.trim().length > 5 ? suggest(store.data, words.value) : []));
const same = computed(() => (words.value.trim().length > 5 ? search({ ...store.data, pages: [], topics: [] }, words.value).questions.slice(0, 2) : []));

async function ask() {
  if (await change('POST', '/questions', { text: words.value }, 'Je vraag staat erbij. Iedereen kan hem nu zien.')) words.value = '';
}
async function reply(question) {
  if (await change('POST', `/questions/${question.id}/answer`, { answer: answer.value }, `Bedankt. ${nameOf(question.askedBy)} kan verder.`)) answering.value = null;
}
const start = (question) => { answering.value = question.id; answer.value = ''; };
const isCurious = (question) => question.alsoAskedBy.includes(me.value.id);
const toggle = (question) => change(isCurious(question) ? 'DELETE' : 'PUT', `/questions/${question.id}/same`);
</script>

<template>
  <div class="head"><div><h1>Vragen</h1><p>Wat hier staat, is nog nergens uitgelegd. Zo zien we samen wat er mist.</p></div></div>

  <form class="card ask" @submit.prevent="ask">
    <label for="q">Wat wil je weten?</label>
    <div class="line"><input id="q" v-model="words" maxlength="300" placeholder="Er zijn geen domme vragen" autocomplete="off"><button class="button" :disabled="!words.trim()">Vraag stellen</button></div>
    <div v-if="suggestions.length || same.length" class="maybe" aria-live="polite">
      <strong>Misschien staat het hier al:</strong>
      <ul><li v-for="page in suggestions" :key="page.id"><RouterLink :to="`/uitleg/${page.id}`">{{ page.title }}</RouterLink></li>
        <li v-for="question in same" :key="`q${question.id}`">Eerder gevraagd: “{{ question.text }}”</li></ul>
    </div>
  </form>

  <h2 class="title">Nog zonder antwoord</h2>
  <ul v-if="openQuestions.length" class="stack">
    <li v-for="question in openQuestions" :key="question.id" class="card question">
      <h3 class="break">{{ question.text }}</h3>
      <p class="small muted">{{ nameOf(question.askedBy) }}, {{ ago(question.askedAt) }}<template v-if="pageOf(question.aboutPageId)">, over <RouterLink :to="`/uitleg/${question.aboutPageId}`">{{ pageOf(question.aboutPageId).title }}</RouterLink></template></p>
      <p v-if="question.alsoAskedBy.length" class="small"><strong>{{ plural(question.alsoAskedBy.length, 'collega wil', 'collega\'s willen') }} dit ook weten:</strong> {{ question.alsoAskedBy.map(nameOf).join(', ') }}</p>
      <form v-if="answering === question.id" class="stack" @submit.prevent="reply(question)">
        <div><label :for="`a${question.id}`">Je antwoord</label><textarea :id="`a${question.id}`" v-model="answer" maxlength="1000" required /></div>
        <div class="row"><button class="button compact" :disabled="!answer.trim()">Antwoord plaatsen</button><button type="button" class="button light compact" @click="answering = null">Annuleren</button></div>
      </form>
      <div v-else class="row">
        <button class="button compact" @click="start(question)">Kort antwoord geven</button>
        <RouterLink v-if="!question.aboutPageId" :to="{ path: '/uitleg/nieuw', query: { vraag: question.id } }" class="button light compact">Maak er uitleg van</RouterLink>
        <RouterLink v-else :to="`/uitleg/${question.aboutPageId}/wijzigen`" class="button light compact">Pas de pagina aan</RouterLink>
        <button v-if="question.askedBy !== me.id" class="link" :aria-pressed="isCurious(question)" @click="toggle(question)">{{ isCurious(question) ? 'Ik hoef dit niet meer te weten' : 'Dit wil ik ook weten' }}</button>
      </div>
    </li>
  </ul>
  <p v-else class="empty">Alle vragen hebben een antwoord.</p>

  <template v-if="answered.length">
    <h2 class="title">Beantwoord</h2>
    <ul class="card list">
      <li v-for="question in answered" :key="question.id" class="break">
        <h3>{{ question.text }}</h3>
        <p v-if="question.answer">{{ question.answer }}</p>
        <p v-else-if="pageOf(question.answerPageId)">Het antwoord staat hier: <RouterLink :to="`/uitleg/${question.answerPageId}`">{{ pageOf(question.answerPageId).title }}</RouterLink></p>
        <p class="small muted">Beantwoord door {{ nameOf(question.answeredBy) }}, {{ ago(question.answeredAt) }}</p>
      </li>
    </ul>
  </template>
</template>

<style scoped>
.line { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; }
.maybe { margin-top: 14px; padding: 12px 16px; border-radius: 6px; background: var(--sign-soft); font-size: 15px; }
.title { margin: 30px 0 12px; }
.question { display: grid; gap: 8px; }
.question .row { margin-top: 6px; }
h3 { font-size: 17px; }
@media (max-width: 560px) { .line { grid-template-columns: minmax(0, 1fr); } }
</style>
