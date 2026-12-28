<script setup>
import { ArrowLeft, Check, MapPin, Pencil } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import PageStatus from '../components/PageStatus.vue';
import PageText from '../components/PageText.vue';
import { ago } from '../format.js';
import { change, me, myTrip, nameOf, openQuestions, pageOf } from '../store.js';
import { countGaps } from '../text.js';

const route = useRoute();
const page = computed(() => pageOf(Number(route.params.id)));
const questions = computed(() => openQuestions.value.filter((question) => question.aboutPageId === page.value?.id));
const isOwner = computed(() => page.value?.ownerId === me.value.id);
const asking = ref(false);
const words = ref('');

const confirm = () => change('POST', `/pages/${page.value.id}/check`, {}, countGaps(page.value.body) ? 'Bedankt. Er moet alleen nog iets worden nagevraagd.' : 'Bedankt. Over drie maanden vragen we het weer.');
async function ask() {
  if (!await change('POST', '/questions', { text: words.value, aboutPageId: page.value.id }, `Je vraag staat klaar voor ${nameOf(page.value.ownerId)}.`)) return;
  words.value = '';
  asking.value = false;
}
</script>

<template>
  <RouterLink to="/uitleg" class="back small"><ArrowLeft :size="16" />Alle uitleg</RouterLink>
  <p v-if="!page" class="empty">Deze pagina bestaat niet meer.</p>
  <article v-else>
    <div class="head">
      <div class="stack tight"><h1 class="break">{{ page.title }}</h1>
        <div class="row"><PageStatus :page="page" /><span class="small muted">Bijgehouden door {{ nameOf(page.ownerId) }}</span></div></div>
      <div class="row"><RouterLink v-if="page.isLocation && !myTrip" :to="{ path: '/op-pad', query: { naar: page.id } }" class="button"><MapPin :size="18" />Ik ga hierheen</RouterLink>
        <RouterLink :to="`/uitleg/${page.id}/wijzigen`" class="button light"><Pencil :size="17" />Wijzigen</RouterLink></div>
    </div>

    <div v-if="page.needsCheck" class="check">
      <template v-if="page.needsCheck === 'gap'">
        <p><strong>Nog niet compleet.</strong> {{ isOwner ? 'Zoek uit wat geel gemarkeerd is en vul het aan.' : `Wat geel gemarkeerd is, zoekt ${nameOf(page.ownerId)} nog uit.` }}</p>
      </template>
      <template v-else-if="isOwner">
        <p><strong>Klopt dit nog?</strong> {{ page.needsCheck === 'new' ? `${nameOf(page.updatedBy)} heeft dit ${ago(page.updatedAt)} geschreven of gewijzigd.` : `Je keek dit ${ago(page.checkedAt)} voor het laatst na.` }}</p>
        <button class="button" @click="confirm"><Check :size="18" />Ja, dit klopt</button>
      </template>
      <p v-else>{{ page.needsCheck === 'new' ? `${nameOf(page.ownerId)} heeft deze versie nog niet nagekeken.` : 'Deze pagina is al een tijd niet nagekeken.' }} Twijfel je? Vraag het aan {{ nameOf(page.ownerId) }}.</p>
    </div>

    <div class="card"><PageText :body="page.body" /></div>

    <section class="below">
      <h2>Niet duidelijk?</h2>
      <ul v-if="questions.length" class="questions"><li v-for="question in questions" :key="question.id" class="break">{{ question.text }} <span class="small muted">Gevraagd door {{ nameOf(question.askedBy) }}, {{ ago(question.askedAt) }}</span></li></ul>
      <button v-if="!asking" class="button light" @click="asking = true">Stel een vraag over deze pagina</button>
      <form v-else class="stack" @submit.prevent="ask">
        <div><label for="ask">Wat mis je of wat klopt er niet?</label><textarea id="ask" v-model="words" maxlength="300" required /></div>
        <div class="row"><button class="button" :disabled="!words.trim()">Vraag stellen</button><button type="button" class="button light" @click="asking = false">Annuleren</button></div>
      </form>
    </section>
  </article>
</template>

<style scoped>
.back { display: inline-flex; align-items: center; gap: 6px; margin-bottom: 14px; }
.tight { gap: 10px; }
.check { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; margin-bottom: 20px; padding: 14px 18px; border-left: 6px solid var(--yellow); border-radius: 0 6px 6px 0; background: var(--yellow-soft); }
.card { padding: 28px; }
.below { display: grid; justify-items: start; gap: 14px; margin-top: 28px; max-width: 66ch; }
.below form { width: 100%; }
.questions { display: grid; gap: 8px; }
@media (max-width: 760px) { .card { padding: 18px; } }
</style>
