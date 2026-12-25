<template>
  <div
    class="flex flex-col bg-band text-on-band lg:sticky lg:top-0 lg:h-screen"
    :class="{ 'max-lg:min-h-screen': open }"
  >
    <div class="flex items-center justify-between px-4 py-3 lg:px-6 lg:pt-5">
      <img class="w-28" :src="logo" alt="CSRO, Caribbean Sim Racing Organisation" />
      <button
        class="btn border-on-band lg:hidden"
        :aria-expanded="open"
        aria-controls="menu"
        @click="open = !open"
      >
        {{ open ? 'Close' : 'Menu' }}
      </button>
    </div>

    <div id="menu" class="min-h-0 flex-1 flex-col lg:flex" :class="open ? 'flex' : 'hidden'">
      <div class="px-6 pb-4">
        <p class="font-bold wrap-break-word">{{ eventName }}</p>
        <button class="min-h-11 underline hover:no-underline" @click="go('switch-event')">
          Switch event
        </button>
      </div>

      <nav class="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-2.5 pb-4">
        <button
          v-for="item in views"
          :key="item.id"
          class="flex min-h-11 shrink-0 items-center rounded-chip px-3.5 text-left font-semibold"
          :class="currentView === item.id ? 'bg-flash text-on-flash' : 'hover:bg-on-band/15'"
          :aria-current="currentView === item.id ? 'page' : undefined"
          @click="go('view', item.id)"
        >
          {{ item.name }}
        </button>

        <p v-if="!savedResults.length" class="px-3.5 pt-4 text-band-muted">
          Saved results are listed here.
        </p>
        <template v-for="group in groups" :key="group.name">
          <p v-if="group.name" class="px-3.5 pt-4 text-sm text-band-muted">{{ group.name }}</p>
          <div
            v-for="result in group.results"
            :key="result.id"
            class="flex shrink-0 items-center rounded-chip"
            :class="
              currentView === 'table' && result.id === currentResultId
                ? 'bg-on-band/20'
                : 'hover:bg-on-band/10'
            "
          >
            <button
              class="min-h-11 min-w-0 flex-1 px-3.5 py-1 text-left wrap-break-word"
              :aria-current="
                currentView === 'table' && result.id === currentResultId ? 'true' : undefined
              "
              @click="go('load-result', result.id)"
            >
              {{ result.name }}
            </button>
            <button
              class="size-11 shrink-0 rounded-chip text-xl text-band-muted hover:text-on-band"
              :aria-label="`Delete ${result.name}`"
              title="Delete result"
              @click="$emit('delete-result', result.id)"
            >
              ×
            </button>
          </div>
        </template>
      </nav>

      <div class="flex flex-wrap gap-x-5 border-t border-on-band/30 px-6 py-3">
        <button class="min-h-11 font-semibold hover:underline" @click="toggleDark()">
          {{ isDark ? 'Light mode' : 'Dark mode' }}
        </button>
        <button
          class="min-h-11 font-semibold hover:underline"
          title="Forget the password on this device"
          @click="$emit('lock')"
        >
          Lock
        </button>
        <p class="w-full text-sm text-band-muted">
          Version {{ version }}, built by
          <a href="https://ridwanazeez.com" target="_blank" rel="noopener" class="underline"
            >Ridwan Azeez</a
          >
        </p>
      </div>
    </div>
  </div>
</template>

<script>
import { useDark, useToggle } from '@vueuse/core'
import { roundName } from '@/results'
import { version } from '../../package.json'

export default {
  props: {
    eventName: { type: String, default: '' },
    savedResults: { type: Array, default: () => [] },
    currentResultId: { type: String, default: null },
    currentView: { type: String, default: 'table' }
  },
  emits: ['switch-event', 'view', 'load-result', 'delete-result', 'lock'],
  setup() {
    const isDark = useDark()
    return { isDark, toggleDark: useToggle(isDark) }
  },
  data() {
    return {
      open: false, // the menu on a phone
      version,
      logo: import.meta.env.BASE_URL + 'images/csro-logo.png',
      views: [
        { id: 'table', name: 'Results' },
        { id: 'standings', name: 'Standings' },
        { id: 'branding', name: 'Branding' }
      ]
    }
  },
  computed: {
    // Qualifying and race of one round sit together
    groups() {
      const groups = new Map()
      for (const result of this.savedResults) {
        const name = roundName(result.data)
        if (!groups.has(name)) groups.set(name, { name, results: [] })
        groups.get(name).results.push(result)
      }
      return [...groups.values()]
    }
  },
  methods: {
    go(event, value) {
      this.open = false
      this.$emit(event, value)
    }
  }
}
</script>
