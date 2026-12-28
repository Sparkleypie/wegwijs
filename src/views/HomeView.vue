<script setup>
import { ArrowRight, MapPin } from '@lucide/vue';
import { computed } from 'vue';
import TaskItem from '../components/TaskItem.vue';
import TripList from '../components/TripList.vue';
import { midway, plural, today } from '../format.js';
import { isNew, me, myTrip, nameOf, newcomers, openQuestions, personOf, planOf, store } from '../store.js';

const plan = computed(() => planOf(me.value.id));
const buddy = computed(() => personOf(me.value.buddyId));
const toCheck = computed(() => store.data.pages.filter((page) => page.needsCheck && page.ownerId === me.value.id));
const aboutMine = computed(() => openQuestions.value.filter((question) => store.data.pages.some((page) => page.id === question.aboutPageId && page.ownerId === me.value.id)));
const guiding = computed(() => newcomers.value.filter((person) => person.buddyId === me.value.id).map((person) => ({ ...person, plan: planOf(person.id) })));

// Someone's own visit, or a colleague who needs an answer, goes before everything else.
const tripsFirst = computed(() => Boolean(myTrip.value) || store.data.trips.some((trip) => trip.standbyId === me.value.id && !trip.standbySays));

const reasons = {
  new: (page) => `${nameOf(page.updatedBy)} heeft dit geschreven of gewijzigd. Lees jij het na?`,
  gap: () => 'Er staat nog iets in dat je moet navragen.',
  old: () => 'Je hebt deze pagina al meer dan drie maanden niet nagekeken.'
};

const pages = computed(() => store.data.pages.length);
const upToDate = computed(() => store.data.pages.filter((page) => !page.needsCheck).length);
const orphans = computed(() => store.data.topics.filter((topic) => !topic.personId).length);
const buddyTopics = computed(() => store.data.topics.filter((topic) => topic.personId === buddy.value?.id).map((topic) => midway(topic.name)));
</script>

<template>
  <div class="head">
    <div>
      <h1>{{ isNew ? `Welkom, ${me.name}` : `Hoi ${me.name}` }}</h1>
      <p>Het is {{ today() }}. {{ isNew ? 'Dit staat er voor je klaar.' : 'Dit wacht op jou, en zo staat het team ervoor.' }}</p>
    </div>
    <RouterLink v-if="!myTrip" to="/op-pad" class="button"><MapPin :size="18" />Ik ga op pad</RouterLink>
  </div>

  <div class="columns">
    <div class="stack">
      <TripList v-if="tripsFirst" />
      <section v-if="isNew" class="card">
        <h2>Je volgende stappen</h2>
        <div class="progress">
          <div class="bar" role="progressbar" aria-label="Voortgang" :aria-valuenow="plan.done" aria-valuemin="0" :aria-valuemax="plan.total"><span :style="{ width: `${plan.done / plan.total * 100}%` }" /></div>
          <span class="small muted">{{ plan.done }} van de {{ plan.total }} gedaan</span>
        </div>
        <ul v-if="plan.next.length" class="list"><TaskItem v-for="task in plan.next.slice(0, 3)" :key="task.id" :task="task" :person="me" /></ul>
        <p v-else>Je hebt alles gedaan. Goed bezig!</p>
        <RouterLink to="/startplan" class="more">Bekijk je hele startplan <ArrowRight :size="16" /></RouterLink>
      </section>

      <section v-if="guiding.length" class="card">
        <h2>Jij begeleidt</h2>
        <ul class="list">
          <li v-for="person in guiding" :key="person.id" class="stack tight">
            <div class="between"><h3>{{ person.name }}</h3><span class="small muted">{{ person.plan.done }} van de {{ person.plan.total }} gedaan</span></div>
            <div class="bar"><span :style="{ width: `${person.plan.done / person.plan.total * 100}%` }" /></div>
            <p v-if="person.plan.next[0]" class="small">Nu aan de beurt: {{ midway(person.plan.next[0].title) }}. <RouterLink :to="{ path: '/startplan', query: { wie: person.id } }">Bekijk het plan van {{ person.name }}</RouterLink></p>
          </li>
        </ul>
      </section>

      <section v-if="!isNew || toCheck.length" class="card">
        <h2>Klopt dit nog?</h2>
        <ul v-if="toCheck.length || aboutMine.length" class="list">
          <li v-for="page in toCheck" :key="page.id" class="between">
            <div class="break">
              <h3>{{ page.title }}</h3>
              <p class="small muted">{{ reasons[page.needsCheck](page) }}</p>
            </div>
            <RouterLink :to="`/uitleg/${page.id}`" class="button compact">Nakijken</RouterLink>
          </li>
          <li v-for="question in aboutMine" :key="`q${question.id}`" class="between">
            <div class="break"><h3>{{ question.text }}</h3><p class="small muted">Vraag van {{ nameOf(question.askedBy) }} over een pagina van jou.</p></div>
            <RouterLink to="/vragen" class="button light compact">Antwoord geven</RouterLink>
          </li>
        </ul>
        <p v-else class="muted">Al jouw pagina's zijn bij. Er is niets om na te kijken.</p>
      </section>
      <TripList v-if="!tripsFirst && store.data.trips.length" />
    </div>

    <div class="stack">
      <section v-if="buddy" class="card buddy">
        <h2>{{ buddy.name }} is je begeleider</h2>
        <p>Loop gerust binnen, ook met kleine vragen. {{ buddyTopics.length ? `${buddy.name} weet ook alles over ${buddyTopics.join(' en ')}.` : '' }}</p>
        <RouterLink to="/wie" class="more">Voor iets anders bij iemand anders zijn? <ArrowRight :size="16" /></RouterLink>
      </section>
      <section class="card">
        <h2>Zo staat het ervoor</h2>
        <ul class="list numbers">
          <li><RouterLink to="/uitleg"><strong>{{ upToDate }} van de {{ pages }}</strong> pagina's kloppen</RouterLink>
            <div class="bar"><span :style="{ width: `${pages ? upToDate / pages * 100 : 0}%` }" /></div></li>
          <li><RouterLink to="/vragen"><strong>{{ plural(openQuestions.length, 'vraag', 'vragen') }}</strong> zonder antwoord</RouterLink></li>
          <li><RouterLink to="/wie"><strong>{{ plural(orphans, 'onderwerp', 'onderwerpen') }}</strong> waar niemand over gaat</RouterLink></li>
          <li><RouterLink to="/startplan"><strong>{{ plural(newcomers.length, 'nieuwe collega', 'nieuwe collega\'s') }}</strong> met een startplan</RouterLink></li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
.columns { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr); gap: 20px; align-items: start; }
.progress { display: grid; gap: 6px; margin-bottom: 18px; }
.tight { gap: 8px; }
.between { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.between .button { flex: none; }
.more { display: inline-flex; align-items: center; gap: 6px; margin-top: 16px; font-weight: 650; font-size: 15px; }
.buddy { border-top: 5px solid var(--yellow); }
.numbers a { color: inherit; text-decoration: none; }
.numbers a:hover { text-decoration: underline; }
.numbers strong { font-size: 19px; font-weight: 800; color: var(--sign); }
.numbers .bar { margin-top: 8px; }
@media (max-width: 1080px) { .columns { grid-template-columns: minmax(0, 1fr); } }
</style>
