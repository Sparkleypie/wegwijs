<script setup>
import { Pencil, Plus } from '@lucide/vue';
import { computed, ref } from 'vue';
import FormDialog from '../components/FormDialog.vue';
import { ago } from '../format.js';
import { change, nameOf, store } from '../store.js';

const form = ref(null);
const open = (topic) => { form.value = { name: '', note: '', personId: null, backupId: null, ...topic }; };
// What nobody looks after comes first: that is where newcomers get stuck.
const topics = computed(() => [...store.data.topics].sort((a, b) => Boolean(a.personId) - Boolean(b.personId)));

async function save() {
  const { id, ...topic } = form.value;
  if (await change(id ? 'PUT' : 'POST', id ? `/topics/${id}` : '/topics', topic, 'Opgeslagen.')) form.value = null;
}
async function remove() {
  if (await change('DELETE', `/topics/${form.value.id}`, undefined, 'Het onderwerp is weg.')) form.value = null;
}
</script>

<template>
  <div class="head">
    <div><h1>Wie doet wat</h1><p>Bij wie moet je zijn? En wie weet het als diegene er niet is?</p></div>
    <button class="button" @click="open()"><Plus :size="18" />Onderwerp toevoegen</button>
  </div>
  <ul class="card list">
    <li v-for="topic in topics" :key="topic.id">
      <div class="break"><h2>{{ topic.name }}</h2><p v-if="topic.note" class="small muted">{{ topic.note }}</p></div>
      <div class="contact">
        <template v-if="topic.personId"><strong>{{ nameOf(topic.personId) }}</strong><span class="small muted">{{ topic.backupId ? `Anders ${nameOf(topic.backupId)}` : 'Nog geen vervanger' }}</span></template>
        <span v-else class="tag warn">Nog niemand</span>
      </div>
      <button class="edit" :aria-label="`Wijzig: ${topic.name}`" @click="open(topic)"><Pencil :size="17" /></button>
    </li>
  </ul>

  <h2 class="team">Het team</h2>
  <ul class="people">
    <li v-for="person in store.data.people" :key="person.id" class="card">
      <h3>{{ person.name }}</h3><p class="small muted">{{ person.role }}</p>
      <p v-if="person.buddyId" class="small"><span class="tag blue">Nieuw</span> {{ ago(person.startedAt) }} begonnen, begeleid door {{ nameOf(person.buddyId) }}</p>
    </li>
  </ul>

  <FormDialog v-if="form" :heading="form.id ? 'Onderwerp wijzigen' : 'Onderwerp toevoegen'" :removable="Boolean(form.id)" @close="form = null" @save="save" @remove="remove">
    <div><label for="c-name">Onderwerp</label><input id="c-name" v-model="form.name" maxlength="80" required></div>
    <div><label for="c-note">Toelichting (mag leeg blijven)</label><input id="c-note" v-model="form.note" maxlength="200"></div>
    <div><label for="c-person">Bij wie moet je zijn?</label><select id="c-person" v-model="form.personId"><option :value="null">Nog niemand</option><option v-for="person in store.data.people" :key="person.id" :value="person.id">{{ person.name }}</option></select></div>
    <div><label for="c-backup">En anders?</label><select id="c-backup" v-model="form.backupId"><option :value="null">Nog geen vervanger</option><option v-for="person in store.data.people" :key="person.id" :value="person.id">{{ person.name }}</option></select></div>
  </FormDialog>
</template>

<style scoped>
.list li { display: grid; grid-template-columns: minmax(0, 1fr) 180px 36px; gap: 16px; align-items: center; }
.list h2 { font-size: 17px; }
.contact { display: grid; justify-items: start; }
.contact strong { font-size: 17px; }
.edit { display: grid; place-items: center; width: 36px; height: 36px; border: 0; border-radius: 6px; background: none; color: var(--muted); cursor: pointer; }
.edit:hover { background: var(--sign-soft); color: var(--sign); }
.team { margin: 32px 0 12px; }
.people { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 12px; }
.people .card { padding: 14px 16px; }
.people .tag { margin-right: 4px; }
@media (max-width: 620px) { .list li { grid-template-columns: minmax(0, 1fr) 36px; gap: 6px 12px; } .contact { grid-row: 2; } .edit { grid-column: 2; grid-row: 1; } }
</style>
