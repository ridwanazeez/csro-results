<template>
  <div id="standingsTable" class="bg-canvas">
    <PageBanner
      :title="settings.standingsTitle || 'Standings'"
      :subtitle="raceCount === 1 ? 'After 1 race' : `After ${raceCount} races`"
      :settings="settings"
    >
      <template #actions><slot name="actions" /></template>
    </PageBanner>

    <p v-if="!raceCount" class="max-w-prose px-4 py-8 lg:px-8">
      Standings add up the points from every saved race in this event. Save a race result to start
      them; qualifying doesn't count.
    </p>
    <div
      v-else
      class="grid max-w-[100rem] items-start gap-x-10 gap-y-8 px-4 py-6 lg:px-8 xl:grid-cols-[3fr_2fr] exporting:grid-cols-[3fr_2fr] exporting:px-8"
    >
      <section
        v-for="group in groups"
        :key="group.type"
        class="min-w-0"
        :class="{
          'xl:row-span-2 exporting:row-span-2': group.type === 'driver'
        }"
      >
        <h2 class="type-display mb-2 text-2xl">{{ group.title }}</h2>
        <div data-scroll class="overflow-x-auto contain-paint exporting:contain-none">
          <table class="w-full border-collapse tabular-nums">
            <thead>
              <tr class="text-sm text-muted">
                <th class="w-12 px-2 py-2 font-medium">Pos</th>
                <th class="px-2 py-2 text-left font-medium">{{ group.column }}</th>
                <th v-if="group.type === 'driver'" class="px-2 py-2 text-left font-medium">Team</th>
                <th class="px-2 py-2 text-right font-medium">Points</th>
                <th data-html2canvas-ignore><span class="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(row, index) in table[group.type]"
                :key="row.name"
                class="border-t border-rule"
              >
                <td class="px-2 py-1 text-center font-bold">{{ index + 1 }}</td>
                <td class="px-2 py-1 font-semibold">
                  <div class="flex items-center gap-2.5">
                    <NationFlag v-if="group.type !== 'team'" :code="row.nation" />
                    {{ row.name }}
                  </div>
                </td>
                <td v-if="group.type === 'driver'" class="px-2 py-1 text-muted">{{ row.team }}</td>
                <td
                  class="px-2 py-1 text-right font-bold"
                  :title="`Calculated: ${row.basePoints}. Clear to reset.`"
                >
                  <EditableText
                    :value="row.points"
                    :label="`Points for ${row.name}`"
                    @edit="setPoints(group.type, row, $event)"
                  />
                </td>
                <td data-html2canvas-ignore class="w-9">
                  <button
                    class="size-9 rounded-chip text-xl text-muted hover:bg-raised hover:text-danger"
                    title="Remove row"
                    :aria-label="`Remove ${row.name}`"
                    @click="$emit('hidden', [...hidden, `${group.type}:${row.name}`])"
                  >
                    ×
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <button
          v-if="hiddenCount(group.type)"
          data-html2canvas-ignore
          class="min-h-11 px-2 underline hover:no-underline"
          @click="
            $emit(
              'hidden',
              hidden.filter((key) => !key.startsWith(`${group.type}:`))
            )
          "
        >
          Restore {{ hiddenCount(group.type) }} removed
        </button>
      </section>
    </div>
  </div>
</template>

<script>
import { round2, standings } from '@/results'
import EditableText from './EditableText.vue'
import NationFlag from './NationFlag.vue'
import PageBanner from './PageBanner.vue'

export default {
  components: { EditableText, NationFlag, PageBanner },
  props: {
    savedResults: { type: Array, default: () => [] },
    settings: { type: Object, default: () => ({}) },
    adjustments: { type: Object, default: () => ({}) },
    hidden: { type: Array, default: () => [] } // removed rows, "type:name"
  },
  emits: ['adjustments', 'hidden'],
  data() {
    return {
      groups: [
        { type: 'driver', title: 'Drivers', column: 'Driver' },
        { type: 'team', title: 'Teams', column: 'Team' },
        { type: 'country', title: 'Countries', column: 'Country' }
      ]
    }
  },
  computed: {
    table() {
      return standings(this.savedResults, this.adjustments, this.hidden)
    },
    raceCount() {
      return this.savedResults.filter((r) => r.data?.Type === 'RACE').length
    }
  },
  methods: {
    hiddenCount(type) {
      return this.hidden.filter((key) => key.startsWith(`${type}:`)).length
    },
    setPoints(type, row, text) {
      const value = Number(text)
      if (!Number.isFinite(value)) return // the cell puts the old number back
      const next = { ...this.adjustments }
      const key = `${type}:${row.name}`
      if (text === '' || value === row.basePoints) delete next[key]
      else next[key] = round2(value - row.basePoints)
      this.$emit('adjustments', next)
    }
  }
}
</script>
