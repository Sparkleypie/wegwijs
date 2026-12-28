<script setup>
import { ref } from 'vue';
import { enter } from '../store.js';
import DemoNotice from './DemoNotice.vue';

const password = ref('');
const error = ref('');
const busy = ref(false);

async function submit() {
  busy.value = true;
  error.value = await enter(password.value) ?? '';
  busy.value = false;
}
const vFocus = { mounted: (element) => element.focus() };
</script>

<template>
  <main>
    <p class="brand sign">Wegwijs</p>
    <h1>Eén plek om je weg te vinden</h1>
    <p class="muted">Dit is een demo. Je hebt het wachtwoord gekregen van degene die je heeft uitgenodigd.</p>
    <form class="stack" @submit.prevent="submit">
      <div>
        <label for="password">Wachtwoord</label>
        <input id="password" v-model="password" v-focus type="password" autocomplete="current-password" maxlength="200" required :aria-invalid="Boolean(error)" aria-describedby="enter-error">
        <p id="enter-error" class="error" role="alert">{{ error }}</p>
      </div>
      <button class="button" :disabled="busy || !password">Naar binnen</button>
    </form>
    <DemoNotice />
  </main>
</template>

<style scoped>
main { display: grid; gap: 18px; width: min(440px, 100%); margin: 0 auto; padding: 12vh 20px 40px; }
.brand { justify-self: start; margin-left: -20px; padding: 10px 40px 10px 20px; font-size: 23px; font-weight: 800; }
.error:not(:empty) { margin-top: 8px; color: var(--red); font-weight: 600; }
</style>
