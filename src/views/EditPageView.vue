<script setup>
import { Copy, Sparkles } from '@lucide/vue';
import { computed, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import PageText from '../components/PageText.vue';
import { change, me, nameOf, pageOf, say, store } from '../store.js';
import { countGaps, promptFor } from '../text.js';
import { EMPTY_CARD } from '../trip.js';

const route = useRoute();
const router = useRouter();
const page = pageOf(Number(route.params.id));
const question = store.data.questions.find(({ id }) => id === Number(route.query.vraag));
const isCard = !page && Boolean(route.query.locatie);
const form = reactive({
  title: page?.title ?? question?.text ?? (isCard ? 'Locatiekaart: ' : ''), category: page?.category ?? (isCard ? 'Op locatie' : ''),
  body: page?.body ?? (isCard ? EMPTY_CARD : ''), ownerId: page?.ownerId ?? me.value.id, isLocation: page?.isLocation ?? isCard
});
const helping = ref(false);
const notes = ref('');
const busy = ref(false);
const categories = computed(() => [...new Set(store.data.pages.map(({ category }) => category))].sort());
const gaps = computed(() => countGaps(form.body));

async function copy() {
  try {
    await navigator.clipboard.writeText(promptFor(form.title.trim(), notes.value));
    say('Gekopieerd. Plak het nu in het AI-hulpmiddel van je werk.');
  } catch {
    say('Kopiëren lukt niet in deze browser.', 'error');
  }
}
async function save() {
  busy.value = true;
  const message = form.ownerId === me.value.id ? 'Opgeslagen.' : `Opgeslagen. ${nameOf(form.ownerId)} krijgt de vraag om het na te kijken.`;
  const saved = await change(page ? 'PUT' : 'POST', page ? `/pages/${page.id}` : '/pages', { ...form, questionId: question?.id }, message);
  busy.value = false;
  if (saved) router.push(`/uitleg/${saved.id}`);
}
</script>

<template>
  <div class="head"><div>
    <h1>{{ page ? 'Pagina wijzigen' : isCard ? 'Nieuwe locatiekaart' : 'Nieuwe pagina' }}</h1>
    <p v-if="question">Hiermee beantwoord je de vraag van {{ nameOf(question.askedBy) }}: “{{ question.text }}”</p>
    <p v-else>{{ isCard ? 'Vul in wat je weet. Wat je openlaat, blijft gemarkeerd om na te vragen.' : 'Schrijf het zoals je het aan een nieuwe collega zou vertellen.' }}</p>
  </div></div>

  <form class="stack" @submit.prevent="save">
    <div><label for="p-title">Titel</label><input id="p-title" v-model="form.title" maxlength="120" required placeholder="Bijvoorbeeld: Een afspraak verzetten"></div>
    <div class="two">
      <div><label for="p-category">Onderwerp</label><input id="p-category" v-model="form.category" list="categories" maxlength="40" required placeholder="Kies er een of typ iets nieuws"><datalist id="categories"><option v-for="category in categories" :key="category" :value="category" /></datalist></div>
      <div><label for="p-owner">Wie houdt dit bij?</label><select id="p-owner" v-model="form.ownerId"><option v-for="person in store.data.people" :key="person.id" :value="person.id">{{ person.name }}, {{ person.role.toLowerCase() }}</option></select></div>
    </div>

    <label class="location"><input v-model="form.isLocation" type="checkbox"> Dit is de kaart van een locatie. Collega's kunnen die kiezen als ze op pad gaan.</label>

    <section class="helper">
      <button v-if="!helping" type="button" class="button light" @click="helping = true"><Sparkles :size="18" />Heb je alleen losse notities? Laat AI helpen</button>
      <template v-else>
        <h2>Van losse notities naar uitleg</h2>
        <div><label for="p-notes">1. Typ of plak hier wat je weet, zo rommelig als je wilt</label><textarea id="p-notes" v-model="notes" rows="5" placeholder="eerst contactpersoon bellen, dan toegang regelen, let op: niet op vrijdag..." /></div>
        <div><p class="label">2. Kopieer de opdracht en plak die in het AI-hulpmiddel dat je op je werk mag gebruiken</p>
          <button type="button" class="button" :disabled="!notes.trim()" @click="copy"><Copy :size="17" />Kopieer de opdracht</button>
          <p class="hint">Laat wachtwoorden en gegevens van klanten weg. Wegwijs verstuurt zelf niets.</p></div>
        <p class="label">3. Plak het antwoord hieronder bij De uitleg, en lees het goed na</p>
      </template>
    </section>

    <div class="two write">
      <div><label for="p-body">De uitleg</label><textarea id="p-body" v-model="form.body" rows="16" maxlength="20000" required placeholder="Wanneer heb je dit nodig?&#10;&#10;## Stappen&#10;1. Eerst dit&#10;2. Dan dat&#10;&#10;## Let op&#10;- Iets dat vaak misgaat" />
        <p class="hint">Een kop begint met ##, een stap met 1. en een punt met een streepje.</p></div>
      <div><p class="label">Zo ziet het eruit</p><div class="card preview"><PageText v-if="form.body.trim()" :body="form.body" /><p v-else class="muted">Hier zie je de pagina terwijl je typt.</p></div></div>
    </div>
    <p v-if="gaps" class="gaps">Er {{ gaps === 1 ? 'staat nog één ding' : `staan nog ${gaps} dingen` }} in om na te vragen. Je kunt wel alvast opslaan.</p>
    <div class="row"><button class="button" :disabled="busy">Opslaan</button><RouterLink :to="page ? `/uitleg/${page.id}` : '/uitleg'" class="button light">Annuleren</RouterLink></div>
  </form>
</template>

<style scoped>
.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 20px; }
.location { display: flex; align-items: center; gap: 10px; margin: 0; font-weight: 500; font-size: 15px; cursor: pointer; }
.location input { flex: none; width: 20px; height: 20px; margin: 0; accent-color: var(--sign); }
.helper { display: grid; gap: 16px; justify-items: start; }
.helper > div { width: 100%; }
.helper:has(h2) { padding: 20px; border-radius: 6px; background: var(--sign-soft); }
.helper .label { margin-bottom: 8px; }
.write textarea { min-height: 380px; }
.preview { min-height: 380px; }
.gaps { padding: 10px 14px; border-left: 6px solid var(--yellow); background: var(--yellow-soft); }
@media (max-width: 900px) { .two { grid-template-columns: minmax(0, 1fr); } .write textarea, .preview { min-height: 240px; } }
</style>
