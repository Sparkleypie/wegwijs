<script setup>
import { change, nameOf } from '../store.js';

const props = defineProps({ trip: { type: Object, required: true } });
const answer = (says) => change('PUT', `/trips/${props.trip.id}/answer`, { says },
  says === 'ja' ? `${nameOf(props.trip.personId)} weet dat jij opneemt.` : `${nameOf(props.trip.personId)} kiest iemand anders.`);
</script>

<template>
  <div class="row">
    <button class="button compact" @click="answer('ja')">Ja, ik neem op</button>
    <button class="button light compact" @click="answer('nee')">Ik kan niet</button>
  </div>
</template>
