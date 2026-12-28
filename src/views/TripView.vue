<script setup>
import { ArrowRight, Phone } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import PageStatus from '../components/PageStatus.vue';
import PageText from '../components/PageText.vue';
import StandbyAnswer from '../components/StandbyAnswer.vue';
import { dayKey, dayName, plural } from '../format.js';
import { change, me, myTrip, nameOf, pageOf, store } from '../store.js';
import { CHECKS, leftToDo, placeOf } from '../trip.js';

const route = useRoute();
const router = useRouter();
const planning = !route.params.id;
if (planning && myTrip.value) router.replace(`/op-pad/${myTrip.value.id}`);

const TOMORROW = Date.now() + 24 * 60 * 60 * 1000;
const locations = computed(() => store.data.pages.filter((page) => page.isLocation));
const experienced = computed(() => store.data.people.filter((person) => !person.buddyId && person.id !== me.value.id));
const form = ref({ pageId: Number(route.query.naar) || null, day: dayKey(TOMORROW), standbyId: me.value.buddyId ?? null });
const busy = ref(false);
async function start() {
  busy.value = true;
  const made = await change('POST', '/trips', form.value, `${nameOf(form.value.standbyId)} krijgt de vraag om je achterwacht te zijn.`);
  busy.value = false;
  if (made) router.replace(`/op-pad/${made.id}`);
}

const trip = computed(() => store.data.trips.find(({ id }) => id === Number(route.params.id)));
const card = computed(() => pageOf(trip.value?.pageId));
const isMine = computed(() => trip.value?.personId === me.value.id);
const isForMe = computed(() => trip.value?.standbyId === me.value.id);
const traveller = computed(() => nameOf(trip.value?.personId));
const standby = computed(() => nameOf(trip.value?.standbyId));
const isPast = computed(() => trip.value?.day < dayKey());
const left = computed(() => leftToDo(trip.value));
const summary = computed(() => {
  const day = dayName(trip.value.day);
  const who = isMine.value ? 'Je' : traveller.value;
  if (isPast.value) return `${who} was hier ${day}. Het bezoek is nog niet afgerond.`;
  if (left.value) return `${who} gaat ${day}. Er ${left.value === 1 ? 'is' : 'zijn'} nog ${plural(left.value, 'ding', 'dingen')} te regelen.`;
  return isMine.value ? `Je gaat ${day}. Alles is geregeld.` : `${who} gaat ${day}. Alles is geregeld.`;
});

const isReady = (id) => trip.value.ready.includes(id);
const toggle = (id) => change(isReady(id) ? 'DELETE' : 'PUT', `/trips/${trip.value.id}/ready/${id}`);

const choosing = ref(false);
const other = ref(null);
async function askOther() {
  if (!await change('PUT', `/trips/${trip.value.id}/standby`, { standbyId: other.value }, `${nameOf(other.value)} krijgt de vraag om je achterwacht te zijn.`)) return;
  choosing.value = false;
  other.value = null;
}

const leaving = ref(false);
async function finish(to, message) {
  leaving.value = true;
  if (await change('DELETE', `/trips/${trip.value.id}`, undefined, message)) router.push(to);
  else leaving.value = false;
}
</script>

<template>
  <template v-if="planning">
    <div class="head"><div><h1>Ik ga op pad</h1><p>Kies waar je heen gaat. Je ziet daarna wat je moet weten en wat je nog moet regelen.</p></div></div>
    <form class="stack plan" @submit.prevent="start">
      <fieldset>
        <legend class="label">Waar ga je heen?</legend>
        <div class="places">
          <label v-for="page in locations" :key="page.id" class="place" :class="{ chosen: form.pageId === page.id }">
            <input v-model="form.pageId" type="radio" name="place" :value="page.id" required>
            <span class="break">{{ placeOf(page) }}</span><PageStatus :page="page" />
          </label>
        </div>
        <p class="hint">Staat je locatie er niet bij? <RouterLink to="/uitleg/nieuw?locatie=1">Maak een locatiekaart</RouterLink></p>
      </fieldset>
      <div class="two">
        <div><label for="o-day">Wanneer?</label><input id="o-day" v-model="form.day" type="date" :min="dayKey()" required></div>
        <div><label for="o-standby">Wie neemt op als jij belt?</label><select id="o-standby" v-model="form.standbyId" required>
          <option :value="null" disabled>Kies je achterwacht</option>
          <option v-for="person in experienced" :key="person.id" :value="person.id">{{ person.name }}, {{ person.role.toLowerCase() }}</option></select></div>
      </div>
      <div class="row"><button class="button" :disabled="busy || !form.pageId || !form.standbyId">Zet mijn bezoek klaar <ArrowRight :size="18" /></button><RouterLink to="/" class="button light">Annuleren</RouterLink></div>
    </form>
  </template>

  <p v-else-if="!trip" v-show="!leaving" class="empty">Dit bezoek is afgerond. <RouterLink to="/">Terug naar Vandaag</RouterLink></p>

  <template v-else-if="!leaving">
    <div class="head"><div><h1 class="break">{{ isMine ? `Op pad naar ${placeOf(card)}` : `${traveller} gaat naar ${placeOf(card)}` }}</h1><p>{{ summary }}</p></div></div>
    <div class="columns">
      <div class="stack">
        <section class="card standby">
          <h2><Phone :size="19" />{{ isMine ? 'Je achterwacht' : 'De achterwacht' }}</h2>
          <template v-if="isForMe">
            <template v-if="trip.standbySays === 'ja'"><p>Jij neemt op als {{ traveller }} belt. De locatiekaart staat ook op deze pagina.</p><button class="link" @click="change('PUT', `/trips/${trip.id}/answer`, { says: 'nee' }, `${traveller} kiest iemand anders.`)">Ik kan toch niet</button></template>
            <template v-else-if="trip.standbySays === 'nee'"><p>Je hebt gezegd dat je niet kunt. {{ traveller }} kiest iemand anders.</p><button class="link" @click="change('PUT', `/trips/${trip.id}/answer`, { says: 'ja' }, `${traveller} weet dat jij opneemt.`)">Ik kan toch wel</button></template>
            <template v-else><p>{{ traveller }} vraagt of jij de achterwacht bent. Je neemt dan de telefoon op zolang {{ traveller }} er is.</p><StandbyAnswer :trip="trip" /></template>
          </template>
          <template v-else>
            <p v-if="trip.standbySays === 'ja'"><strong>{{ standby }} neemt op.</strong> {{ isMine ? 'Kom je er na een half uur niet uit? Bel, ook als je denkt dat je er bijna bent.' : '' }}</p>
            <p v-else-if="trip.standbySays === 'nee'"><strong>{{ standby }} kan niet.</strong> {{ isMine ? 'Kies iemand anders, zodat je niet alleen op pad gaat.' : `${traveller} kiest nog iemand anders.` }}</p>
            <p v-else>{{ standby }} is gevraagd, maar heeft nog niet geantwoord.</p>
            <template v-if="isMine">
              <form v-if="choosing || trip.standbySays === 'nee'" class="ask" @submit.prevent="askOther">
                <label for="o-other">Wie vraag je?</label>
                <div class="row"><select id="o-other" v-model="other" required><option :value="null" disabled>Kies een collega</option><option v-for="person in experienced.filter(({ id }) => id !== trip.standbyId)" :key="person.id" :value="person.id">{{ person.name }}, {{ person.role.toLowerCase() }}</option></select><button class="button" :disabled="!other">Vragen</button></div>
              </form>
              <button v-else class="link" @click="choosing = true">Iemand anders vragen</button>
            </template>
          </template>
        </section>

        <section class="card">
          <h2>Voordat {{ isMine ? 'je' : traveller }} gaat</h2>
          <ul class="list">
            <li v-for="item in CHECKS" :key="item.id" class="item" :class="{ done: isReady(item.id) }">
              <input :id="`c-${item.id}`" type="checkbox" class="tick" :checked="isReady(item.id)" :disabled="!isMine" @click.prevent="toggle(item.id)">
              <div class="break"><label :for="`c-${item.id}`">{{ item.title }}</label><p v-if="item.detail && isMine" class="small muted">{{ item.detail }}</p></div>
            </li>
          </ul>
        </section>
      </div>

      <section class="card place-card">
        <div class="stack status"><h2>{{ card.title }}</h2><div class="row"><PageStatus :page="card" /><span class="small muted">Bijgehouden door {{ nameOf(card.ownerId) }}</span></div>
          <p v-if="card.needsCheck" class="old">Deze kaart kan verouderd zijn. Vraag {{ card.ownerId === me.id ? 'na' : `aan ${nameOf(card.ownerId)}` }} of alles nog klopt.</p></div>
        <PageText :body="card.body" />
      </section>

      <section v-if="isMine" class="card">
        <h2>Ben je terug?</h2>
        <p>Klopte de locatiekaart met wat je aantrof?</p>
        <div class="row back"><button class="button" @click="finish('/', 'Je bezoek is afgerond.')">Ja, alles klopte</button>
          <button class="button light" @click="finish(`/uitleg/${card.id}/wijzigen`, 'Je bezoek is afgerond. Pas de kaart aan voor de volgende collega.')">Nee, ik pas de kaart aan</button></div>
        <button class="link" @click="finish('/', 'Je bezoek is weggehaald.')">Het bezoek gaat niet door</button>
      </section>
    </div>
  </template>
</template>

<style scoped>
.plan { gap: 24px; max-width: 720px; }
fieldset { margin: 0; padding: 0; border: 0; min-width: 0; }
legend { padding: 0; }
.places { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 250px), 1fr)); gap: 12px; }
.place { display: grid; justify-items: start; align-content: space-between; gap: 8px; margin: 0; padding: 14px 16px; border: 2px solid var(--line); border-radius: 6px; background: #fff; font-size: 17px; cursor: pointer; }
.place .break::first-letter { text-transform: uppercase; }
.place:hover { border-color: #a9bad3; }
.place.chosen { border-color: var(--sign); background: var(--sign-soft); }
.place:has(:focus-visible) { outline: 3px solid var(--yellow); outline-offset: 2px; }
.place input { position: absolute; width: 1px; height: 1px; min-height: 0; padding: 0; opacity: 0; }
.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 20px; }
.columns { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); grid-template-rows: auto 1fr; gap: 16px 20px; align-items: start; }
.place-card { grid-column: 2; grid-row: 1 / span 2; }
.standby { border-top: 5px solid var(--yellow); }
.standby h2 { display: flex; align-items: center; gap: 8px; }
.standby .row { margin-top: 14px; }
.ask { margin-top: 14px; }
.ask .row { flex-wrap: nowrap; margin-top: 0; }
.item { display: grid; grid-template-columns: 28px minmax(0, 1fr); gap: 12px; align-items: start; }
.item label { margin: 2px 0 0; font-size: 16px; cursor: pointer; }
.item.done label { color: var(--muted); font-weight: 500; }
.back { margin: 14px 0 6px; }
.status { gap: 8px; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid var(--line); }
.old { padding: 8px 12px; border-left: 5px solid var(--yellow); background: var(--yellow-soft); font-size: 15px; }
/* On a phone the card comes before the question whether it was right. */
@media (max-width: 1080px) { .columns { grid-template: none / minmax(0, 1fr); } .place-card { grid-area: auto; } }
@media (max-width: 560px) { .two { grid-template-columns: minmax(0, 1fr); } }
</style>
