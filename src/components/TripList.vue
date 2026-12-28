<script setup>
import { ArrowRight } from '@lucide/vue';
import { computed } from 'vue';
import { dayKey, dayName, plural } from '../format.js';
import { me, nameOf, pageOf, store } from '../store.js';
import { leftToDo, placeOf } from '../trip.js';
import StandbyAnswer from './StandbyAnswer.vue';

// What someone has to do something about comes first.
const trips = computed(() => store.data.trips.map((trip) => ({
  ...trip, isMine: trip.personId === me.value.id, isForMe: trip.standbyId === me.value.id, isPast: trip.day < dayKey(), left: leftToDo(trip)
})).sort((a, b) => rank(a) - rank(b)));
const rank = (trip) => (trip.isForMe && !trip.standbySays ? 0 : trip.isMine ? 1 : trip.isForMe ? 2 : 3);

function headline(trip) {
  const place = placeOf(pageOf(trip.pageId));
  if (trip.isPast) return trip.isMine ? `Je was ${dayName(trip.day)} bij ${place}` : `${nameOf(trip.personId)} was ${dayName(trip.day)} bij ${place}`;
  return `${trip.isMine ? 'Je' : nameOf(trip.personId)} gaat ${dayName(trip.day)} naar ${place}`;
}
function detail(trip) {
  const standby = trip.isForMe ? 'jij' : nameOf(trip.standbyId);
  if (trip.isMine && trip.isPast) return 'Ben je terug? Rond je bezoek dan af.';
  if (trip.isMine) return trip.left ? `Nog ${plural(trip.left, 'ding', 'dingen')} te regelen.` : `Alles is geregeld. ${standby} neemt op als je belt.`;
  if (trip.isPast) return 'Dit bezoek is nog niet afgerond.';
  if (trip.isForMe && !trip.standbySays) return `Ben jij de achterwacht? Je neemt dan de telefoon op zolang ${nameOf(trip.personId)} er is.`;
  return trip.standbySays === 'ja' ? `Achterwacht: ${standby}.` : 'Er is nog geen achterwacht.';
}
</script>

<template>
  <section class="card">
    <h2>Op pad</h2>
    <ul class="list">
      <li v-for="trip in trips" :key="trip.id" class="trip">
        <div class="break">
          <h3>{{ headline(trip) }}</h3>
          <p class="small muted">{{ detail(trip) }}</p>
        </div>
        <StandbyAnswer v-if="trip.isForMe && !trip.standbySays" :trip="trip" />
        <RouterLink v-else :to="`/op-pad/${trip.id}`" class="small go">{{ trip.isMine ? 'Verder' : 'Bekijken' }} <ArrowRight :size="16" /></RouterLink>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.trip { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 16px; }
.trip > div:first-child { flex: 1 1 240px; }
.go { display: inline-flex; align-items: center; gap: 6px; min-height: 36px; font-weight: 650; }
</style>
