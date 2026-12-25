<template>
  <span
    contenteditable="plaintext-only"
    role="textbox"
    spellcheck="false"
    :aria-label="label"
    class="-mx-1.5 inline-block min-h-6 min-w-8 cursor-text rounded-sm px-1.5 py-0.5 hover:bg-raised focus:bg-raised"
    @blur="commit"
    @keydown.enter.prevent="$event.target.blur()"
    @keydown.esc="cancel"
    >{{ value }}</span
  >
</template>

<script>
// Click to edit, Enter or click away to save, Esc to undo. Emits only real changes.
export default {
  props: {
    value: { type: [String, Number], default: '' },
    label: { type: String, default: '' }
  },
  emits: ['edit'],
  methods: {
    commit(event) {
      const el = event.target
      const text = el.textContent.trim()
      if (text !== String(this.value)) this.$emit('edit', text)
      // The parent may reject the text or turn "" back into the calculated value
      this.$nextTick(() => {
        if (el.textContent !== String(this.value)) el.textContent = this.value
      })
    },
    cancel(event) {
      event.target.textContent = this.value
      event.target.blur()
    }
  }
}
</script>
