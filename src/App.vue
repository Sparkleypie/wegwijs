<script setup>
import { BookOpen, CircleHelp, Home, Route, Search, Users } from '@lucide/vue';
import { onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import DemoNotice from './components/DemoNotice.vue';
import EnterScreen from './components/EnterScreen.vue';
import { become, change, me, openQuestions, refresh, store } from './store.js';

const route = useRoute();
const router = useRouter();
const query = ref('');
const confirming = ref(false);

const tabs = [
  { to: '/', label: 'Vandaag', icon: Home },
  { to: '/startplan', label: 'Startplan', icon: Route },
  { to: '/uitleg', label: 'Uitleg', icon: BookOpen },
  { to: '/wie', label: 'Wie doet wat', icon: Users },
  { to: '/vragen', label: 'Vragen', icon: CircleHelp }
];
const isHere = (to) => (to === '/' ? route.path === '/' || route.path.startsWith('/op-pad') : route.path.startsWith(to));

watch(() => route.query.q, (value) => { if (route.path === '/zoeken') query.value = value ?? ''; });
watch(() => route.path, (path) => { if (path !== '/zoeken') query.value = ''; });
function search() {
  const to = { path: '/zoeken', query: { q: query.value } };
  if (route.path === '/zoeken') router.replace(to);
  else if (query.value.trim()) router.push(to);
}
async function reset() {
  confirming.value = false;
  if (await change('POST', '/reset', {}, 'De demo begint weer bij het begin.')) router.push('/');
}
onMounted(refresh);
</script>

<template>
  <EnterScreen v-if="store.locked" />
  <p v-else-if="!store.data" class="loading">{{ store.offline ? 'Geen verbinding. Staat Wegwijs nog aan?' : 'Even laden...' }}</p>
  <div v-else class="shell">
    <aside>
      <RouterLink to="/" class="brand sign">Wegwijs</RouterLink>
      <nav aria-label="Hoofdmenu">
        <RouterLink v-for="tab in tabs" :key="tab.to" :to="tab.to" :class="{ here: isHere(tab.to) }" :aria-current="isHere(tab.to) ? 'page' : undefined">
          <component :is="tab.icon" :size="20" /><span>{{ tab.label }}</span>
          <b v-if="tab.to === '/vragen' && openQuestions.length" class="count">{{ openQuestions.length }}<span class="sr-only"> zonder antwoord</span></b>
        </RouterLink>
      </nav>
      <div class="who">
        <label for="who">Je kijkt als</label>
        <select id="who" :value="me?.id" @change="become(Number($event.target.value))">
          <option v-for="person in store.data.people" :key="person.id" :value="person.id">{{ person.name }}, {{ person.buddyId ? 'nieuw' : person.role.toLowerCase() }}</option>
        </select>
        <p class="small demo">
          <button v-if="!confirming" class="link" @click="confirming = true">Demo opnieuw beginnen</button>
          <template v-else>Alle wijzigingen gaan weg{{ store.data.isShared ? ', voor iedereen' : '' }}. <button class="link red" @click="reset">Ja, opnieuw</button> <button class="link" @click="confirming = false">Nee</button></template>
        </p>
      </div>
    </aside>
    <div class="page">
      <DemoNotice class="notice" />
      <form class="search" role="search" @submit.prevent="search">
        <Search :size="20" /><label class="sr-only" for="search">Zoeken</label>
        <input id="search" v-model="query" type="search" placeholder="Zoek in uitleg, collega's en vragen" autocomplete="off" @input="search">
      </form>
      <p v-if="store.offline" class="offline" role="status">Geen verbinding. Wat je nu ziet, kan verouderd zijn.</p>
      <main><RouterView :key="`${me?.id}-${route.path}`" /></main>
    </div>
    <Transition name="toast"><p v-if="store.toast" class="toast" :class="store.toast.kind" role="status">{{ store.toast.message }}</p></Transition>
  </div>
</template>

<style scoped>
.loading { padding: 40px; text-align: center; color: var(--muted); }
.shell { display: grid; grid-template-columns: 248px minmax(0, 1fr); min-height: 100dvh; }
aside { position: sticky; top: 0; height: 100dvh; display: flex; flex-direction: column; gap: 28px; padding: 24px 16px 20px 0; background: #fff; border-right: 1px solid var(--line); overflow-y: auto; }
.brand { width: 200px; padding: 10px 40px 10px 24px; font-size: 23px; font-weight: 800; text-decoration: none; }
.brand:hover { color: #fff; background: var(--sign-dark); }
nav { display: grid; gap: 2px; }
nav a { display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 6px 12px 6px 20px; border-left: 4px solid transparent; border-radius: 0 6px 6px 0; color: var(--ink); font-weight: 600; text-decoration: none; }
nav a:hover { background: var(--bg); color: var(--ink); }
nav a.here { border-left-color: var(--yellow); background: var(--sign-soft); color: var(--sign-dark); font-weight: 750; }
.count { margin-left: auto; min-width: 24px; padding: 0 7px; border-radius: 4px; background: var(--yellow); color: #3d2f00; font-size: 13px; text-align: center; }
.who { margin-top: auto; padding-left: 20px; }
.demo { margin-top: 10px; color: var(--muted); line-height: 1.4; }
.demo .link { padding: 4px 0; }
.page { padding: 24px 40px 64px; min-width: 0; }
.notice { max-width: 1020px; margin-bottom: 20px; }
.search { position: relative; max-width: 560px; margin-bottom: 32px; }
.search svg { position: absolute; left: 13px; top: 13px; color: var(--muted); pointer-events: none; }
.search input { min-height: 46px; padding-left: 44px; }
main { max-width: 1020px; }
.offline { max-width: 1020px; margin-bottom: 20px; padding: 10px 14px; border-radius: 6px; background: var(--yellow-soft); }
.toast { position: fixed; left: 50%; bottom: 28px; z-index: 20; translate: -50%; max-width: min(520px, calc(100vw - 32px)); padding: 12px 18px; border-radius: 6px; background: var(--ink); color: #fff; font-weight: 600; box-shadow: 0 8px 24px #15233b40; }
.toast.error { background: var(--red); }
.toast-enter-active, .toast-leave-active { transition: opacity .2s; }
.toast-enter-from, .toast-leave-to { opacity: 0; }

@media (max-width: 860px) {
  .shell { display: block; padding-bottom: 72px; }
  aside { position: static; height: auto; flex-direction: row; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 16px 12px 0; border-right: 0; border-bottom: 1px solid var(--line); overflow: visible; }
  .brand { width: auto; padding: 7px 34px 7px 16px; font-size: 19px; }
  .who { margin: 0; padding: 0; flex: 1; max-width: 220px; }
  .who label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .demo { display: none; }
  nav { position: fixed; inset: auto 0 0; z-index: 10; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0; padding-bottom: env(safe-area-inset-bottom); background: #fff; border-top: 1px solid var(--line); }
  nav a { position: relative; flex-direction: column; justify-content: center; gap: 2px; min-height: 60px; padding: 6px 2px; border-left: 0; border-top: 3px solid transparent; border-radius: 0; font-size: 12px; text-align: center; line-height: 1.2; }
  nav a.here { border-top-color: var(--yellow); }
  .count { position: absolute; top: 4px; left: calc(50% + 8px); min-width: 18px; padding: 0 5px; font-size: 11px; }
  .page { padding: 16px 16px 40px; }
  .search { max-width: none; margin-bottom: 20px; }
  .toast { bottom: 84px; }
}
</style>
