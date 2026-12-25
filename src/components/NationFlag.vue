<template>
  <span
    v-if="country"
    class="inline-block h-4 w-6 shrink-0 overflow-hidden"
    role="img"
    :aria-label="country.name"
    :title="country.name"
    v-html="country.flag"
  ></span>
  <span v-else class="inline-block h-4 w-6 shrink-0"></span>
</template>

<script>
import { nation } from '@/nations'

export default {
  props: {
    code: { type: String, default: '' }
  },
  computed: {
    country() {
      return nation(this.code)
    }
  }
}
</script>
