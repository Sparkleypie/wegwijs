<script setup>
import { onMounted, ref } from 'vue';

defineProps({ heading: { type: String, required: true }, removable: Boolean });
const emit = defineEmits(['close', 'save', 'remove']);
const dialog = ref(null);
const confirming = ref(false);
onMounted(() => dialog.value.showModal());
</script>

<template>
  <dialog ref="dialog" aria-labelledby="dialog-heading" @close="emit('close')" @click="$event.target === dialog && dialog.close()">
    <form class="stack" @submit.prevent="emit('save')">
      <h2 id="dialog-heading">{{ heading }}</h2>
      <slot />
      <div class="row">
        <button class="button">Opslaan</button>
        <button type="button" class="button light" @click="dialog.close()">Annuleren</button>
        <button v-if="removable" type="button" class="link red" @click="confirming ? emit('remove') : (confirming = true)">{{ confirming ? 'Zeker weten? Verwijder' : 'Verwijderen' }}</button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
dialog { width: min(520px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); padding: 0; border: 0; border-radius: 8px; color: inherit; box-shadow: 0 20px 60px #15233b59; }
dialog::backdrop { background: #15233b80; }
form { padding: 24px; }
.link { margin-left: auto; }
</style>
