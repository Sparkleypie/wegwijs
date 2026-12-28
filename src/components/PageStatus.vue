<script setup>
import { CircleCheck, TriangleAlert } from '@lucide/vue';
import { ago } from '../format.js';

defineProps({ page: { type: Object, required: true } });
</script>

<template>
  <span v-if="page.needsCheck === 'new'" class="tag warn"><TriangleAlert :size="14" />Nog niet gecontroleerd</span>
  <span v-else-if="page.needsCheck === 'gap'" class="tag warn"><TriangleAlert :size="14" />Nog iets navragen</span>
  <span v-else-if="page.needsCheck" class="tag warn"><TriangleAlert :size="14" />Controle nodig, laatste keer {{ ago(page.checkedAt) }}</span>
  <span v-else class="tag good"><CircleCheck :size="14" />Klopt, {{ ago(page.checkedAt) }} gecontroleerd</span>
</template>
