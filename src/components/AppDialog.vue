<template>
  <!-- Native dialog: keeps focus inside, closes on Esc, returns focus afterwards -->
  <dialog
    ref="dialog"
    :aria-label="title"
    class="m-auto w-[calc(100%-2rem)] max-w-md rounded-card bg-panel p-6 text-ink shadow-2xl backdrop:bg-black/60"
    @cancel.prevent="$emit('close')"
    @mousedown.self="$emit('close')"
  >
    <h2 class="type-display mb-4 text-2xl">{{ title }}</h2>
    <slot />
  </dialog>
</template>

<script>
export default {
  props: {
    title: { type: String, default: '' }
  },
  emits: ['close'],
  mounted() {
    this.$refs.dialog.showModal()
  }
}
</script>
