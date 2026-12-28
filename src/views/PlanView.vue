<script setup>
import { Pencil, Plus } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import FormDialog from '../components/FormDialog.vue';
import TaskItem from '../components/TaskItem.vue';
import { PHASES, ago } from '../format.js';
import { change, isNew, me, nameOf, newcomers, personOf, planOf, store } from '../store.js';

const route = useRoute();
const router = useRouter();

// Newcomers see their own plan. Everyone else picks one, starting with the person they guide.
const person = computed(() => {
  if (isNew.value) return me.value;
  return newcomers.value.find(({ id }) => id === Number(route.query.wie)) ?? newcomers.value.find(({ buddyId }) => buddyId === me.value.id) ?? newcomers.value[0];
});
const plan = computed(() => planOf(person.value?.id));
const phases = computed(() => PHASES.map((phase) => {
  const tasks = plan.value.tasks.filter((task) => task.phase === phase.id);
  return { ...phase, tasks, done: tasks.filter((task) => task.isDone).length };
}));

const form = ref(null);
const open = (task) => { form.value = { phase: 'week', title: '', detail: '', pageId: null, helperId: null, ...task }; };
async function save() {
  const { id, ...task } = form.value;
  if (await change(id ? 'PUT' : 'POST', id ? `/tasks/${id}` : '/tasks', task, id ? 'De stap is gewijzigd.' : 'De stap staat in het plan.')) form.value = null;
}
async function remove() {
  if (await change('DELETE', `/tasks/${form.value.id}`, undefined, 'De stap is weg.')) form.value = null;
}
</script>

<template>
  <div class="head">
    <div>
      <h1>{{ isNew ? 'Je startplan' : 'Startplan' }}</h1>
      <p>{{ isNew ? `Vink af wat je hebt gedaan. ${nameOf(me.buddyId)} ziet hoe ver je bent.` : 'Elke nieuwe collega volgt hetzelfde plan. Je ziet hier hoe ver iedereen is.' }}</p>
    </div>
    <button v-if="!isNew" class="button" @click="open()"><Plus :size="18" />Stap toevoegen</button>
  </div>

  <div v-if="!isNew && newcomers.length" class="people" role="group" aria-label="Kies een nieuwe collega">
    <button v-for="entry in newcomers" :key="entry.id" class="person" :class="{ chosen: entry.id === person.id }" :aria-pressed="entry.id === person.id" @click="router.replace({ query: { wie: entry.id } })">
      <strong>{{ entry.name }}</strong>
      <span class="small">{{ entry.role }}, {{ ago(entry.startedAt) }} begonnen</span>
      <span class="bar"><span :style="{ width: `${planOf(entry.id).done / planOf(entry.id).total * 100}%` }" /></span>
      <span class="small">Begeleider: {{ personOf(entry.buddyId).name }}</span>
    </button>
  </div>

  <section v-for="phase in phases" :key="phase.id" class="phase">
    <h2 class="sign">{{ isNew ? phase.name : phase.name.replace('Je e', 'E') }}</h2>
    <span class="small muted tally">{{ phase.done }} van de {{ phase.tasks.length }}</span>
    <ul class="route">
      <TaskItem v-for="task in phase.tasks" :key="task.id" :task="task" :person="person">
        <button v-if="!isNew" class="edit" :aria-label="`Wijzig: ${task.title}`" @click="open(task)"><Pencil :size="17" /></button>
      </TaskItem>
      <li v-if="!phase.tasks.length" class="muted">Hier staan nog geen stappen.</li>
    </ul>
  </section>

  <FormDialog v-if="form" :heading="form.id ? 'Stap wijzigen' : 'Stap toevoegen'" :removable="Boolean(form.id)" @close="form = null" @save="save" @remove="remove">
    <div><label for="t-title">Wat moet iemand doen?</label><input id="t-title" v-model="form.title" maxlength="120" required></div>
    <div><label for="t-detail">Toelichting (mag leeg blijven)</label><textarea id="t-detail" v-model="form.detail" maxlength="300" rows="2" /></div>
    <div><label for="t-phase">Wanneer?</label><select id="t-phase" v-model="form.phase"><option v-for="phase in PHASES" :key="phase.id" :value="phase.id">{{ phase.name.replace('Je e', 'E') }}</option></select></div>
    <div><label for="t-page">Welke uitleg hoort erbij?</label><select id="t-page" v-model="form.pageId"><option :value="null">Geen</option><option v-for="page in store.data.pages" :key="page.id" :value="page.id">{{ page.title }}</option></select></div>
    <div><label for="t-helper">Wie helpt?</label><select id="t-helper" v-model="form.helperId"><option :value="null">De begeleider</option><option v-for="entry in store.data.people" :key="entry.id" :value="entry.id">{{ entry.name }}</option></select></div>
  </FormDialog>
</template>

<style scoped>
.people { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; margin-bottom: 32px; }
.person { display: grid; gap: 6px; padding: 14px 16px; border: 2px solid var(--line); border-radius: 6px; background: #fff; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.person:hover { border-color: #a9bad3; }
.person.chosen { border-color: var(--sign); }
.person .bar, .person .bar span { display: block; }
.phase { position: relative; margin-bottom: 12px; }
.tally { margin-left: 14px; }
/* The road between the signs. Every step is a stop along it. */
.route { display: grid; gap: 22px; margin-left: 14px; padding: 22px 0 28px 0; background: linear-gradient(var(--sign), var(--sign)) 13px 0 / 3px 100% no-repeat; }
.phase:last-of-type .route { background-size: 3px calc(100% - 50px); }
.route > li.muted { padding-left: 40px; }
.edit { display: grid; place-items: center; width: 36px; height: 36px; border: 0; border-radius: 6px; background: none; color: var(--muted); cursor: pointer; }
.edit:hover { background: var(--sign-soft); color: var(--sign); }
</style>
