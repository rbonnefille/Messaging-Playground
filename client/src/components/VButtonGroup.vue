<template>
  <div class="col-auto" role="group" :aria-label="label">
    <template v-for="(button, key) in buttons" :key="key">
      <VButton
        v-if="button.isVisible ?? true"
        :class="button.className ?? className"
        :text="button.text"
        :type="button.type"
        @click="handleClick(button, $event)" />
    </template>
  </div>
</template>

<script setup>
  import VButton from '@/components/VButton.vue';

  const emit = defineEmits(['show-code']);

  defineProps({
    label: { type: String, required: true },
    buttons: { type: Object, required: true },
    className: { type: String, default: '' },
  });

  async function handleClick(button, event) {
    await button.click?.(event);
    if (button.code) emit('show-code', button.code);
  }
</script>
