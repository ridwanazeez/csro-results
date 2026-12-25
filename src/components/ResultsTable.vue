<template>
  <div id="resultsTable" class="bg-canvas">
    <PageBanner
      :title="settings.resultsTitle || defaultTitle"
      :subtitle="date"
      :settings="settings"
    >
      <template #status><slot name="status" /></template>
      <template #actions><slot name="actions" /></template>
    </PageBanner>

    <div class="max-w-[100rem] px-2 py-4 lg:px-6 exporting:px-6">
      <div data-scroll class="overflow-x-auto contain-paint exporting:contain-none">
        <table class="w-full border-collapse whitespace-nowrap tabular-nums">
          <thead>
            <tr class="text-sm text-muted">
              <th class="px-2 py-2 font-medium">Pos</th>
              <th class="px-2 py-2 text-left font-medium">Driver</th>
              <th class="px-2 py-2 text-left font-medium">Team</th>
              <th class="px-2 py-2 text-left font-medium">Car</th>
              <th
                v-for="column in columns"
                :key="column.field"
                class="px-2 py-2 text-right font-medium"
              >
                {{ column.name }}
              </th>
              <th data-html2canvas-ignore><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(row, index) in rows"
              :key="index"
              class="border-t border-rule"
              :class="{ 'opacity-40': dragged === index, 'bg-raised': dragOver === index }"
              @dragover.prevent="dragOver = index"
              @drop.prevent="drop(index)"
            >
              <td
                class="cursor-grab px-2 py-1 text-center font-bold"
                draggable="true"
                title="Drag to reorder"
                @dragstart="dragStart($event, index)"
                @dragend="dragEnd"
              >
                {{ index + 1 }}
              </td>
              <td class="px-2 py-1">
                <div class="flex items-center gap-2.5">
                  <NationFlag :code="row.nation" />
                  <button
                    class="min-h-9 text-left font-semibold hover:underline"
                    title="Edit driver"
                    @click="openEdit(index)"
                  >
                    {{ row.driver || 'Unnamed driver' }}
                  </button>
                </div>
              </td>
              <td v-for="field in ['team', 'car']" :key="field" class="px-2 py-1 text-muted">
                <EditableText
                  :value="row[field]"
                  :label="`${field} for ${row.driver}`"
                  @edit="setCell(index, field, $event)"
                />
              </td>
              <td
                v-for="column in columns"
                :key="column.field"
                class="px-2 py-1 text-right"
                :class="{
                  'font-bold': column.field === 'Points',
                  'font-bold text-fastest': column.field === 'BestLap' && row.fastest
                }"
                :title="column.field === 'BestLap' && row.fastest ? 'Fastest lap' : undefined"
              >
                <EditableText
                  :value="row[column.field]"
                  :label="`${column.name} for ${row.driver}`"
                  @edit="setCell(index, column.field, $event)"
                />
              </td>
              <td data-html2canvas-ignore class="text-right">
                <button
                  class="size-9 rounded-chip text-xl text-muted hover:bg-raised hover:text-danger"
                  title="Remove row"
                  :aria-label="`Remove ${row.driver}`"
                  @click="removeRow(index)"
                >
                  ×
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p data-html2canvas-ignore class="px-2 pt-4 text-muted">
        Click a value to change it, or clear it to go back to the original. Click a driver to edit
        their details, and drag a position to reorder.
      </p>
    </div>

    <AppDialog v-if="form" title="Edit driver" @close="form = null">
      <form class="space-y-4" @submit.prevent="saveDriver">
        <div>
          <label for="driverName" class="font-medium">Name</label>
          <input id="driverName" v-model="form.name" class="field mt-1.5" type="text" required />
        </div>
        <div>
          <label for="driverNation" class="font-medium">Country</label>
          <select id="driverNation" v-model="form.nation" class="field mt-1.5">
            <option value="">No country</option>
            <!-- A country outside the list stays as it is unless changed -->
            <option v-if="form.nation && !known" :value="form.nation">{{ form.nation }}</option>
            <option v-for="item in nations" :key="item.code" :value="item.code">
              {{ item.name }}
            </option>
          </select>
        </div>
        <div>
          <label for="driverTeam" class="font-medium">Team</label>
          <input id="driverTeam" v-model="form.team" class="field mt-1.5" type="text" />
        </div>
        <div>
          <label for="driverCar" class="font-medium">Car</label>
          <input id="driverCar" v-model="form.car" class="field mt-1.5" type="text" />
        </div>
        <div>
          <label for="driverPosition" class="font-medium">Position</label>
          <input
            id="driverPosition"
            v-model.number="form.position"
            class="field mt-1.5"
            type="number"
            min="1"
            :max="rows.length"
            required
          />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="btn border-muted" @click="form = null">Cancel</button>
          <button type="submit" class="btn bg-accent text-on-accent">Save driver</button>
        </div>
      </form>
    </AppDialog>
  </div>
</template>

<script>
import { NATIONS, nation } from '@/nations'
import { carName, carOf, fastestLap, lapsOf, pointsFor } from '@/results'
import { formatGap, formatTime, hasTime } from '@/time'
import AppDialog from './AppDialog.vue'
import EditableText from './EditableText.vue'
import NationFlag from './NationFlag.vue'
import PageBanner from './PageBanner.vue'

export default {
  components: { AppDialog, EditableText, NationFlag, PageBanner },
  props: {
    settings: { type: Object, default: () => ({}) },
    defaultTitle: { type: String, default: '' },
    date: { type: String, default: '' },
    // App's working copy, edited in place. App gives this component a new key when it
    // swaps the result for another one.
    resultData: { type: Object, default: null }
  },
  emits: ['change', 'toast'],
  data() {
    return {
      tableData: this.resultData,
      nations: NATIONS,
      dragged: null,
      dragOver: null,
      form: null // the driver being edited
    }
  },
  computed: {
    // `field` is also the name of the edited value: Points -> customPoints
    columns() {
      const type = this.tableData.Type
      return [
        { field: 'Laps', name: 'Laps' },
        { field: 'BestLap', name: 'Best lap' },
        ...(type === 'QUALIFY' ? [{ field: 'Gap', name: 'Gap' }] : []),
        { field: 'TotalTime', name: 'Total time' },
        ...(type === 'RACE' ? [{ field: 'Points', name: 'Points' }] : [])
      ]
    },
    rows() {
      const data = this.tableData
      const fastest = fastestLap(data)
      const first = data.Result[0]?.BestLap
      return data.Result.map((row, i) => {
        const car = carOf(data, row)
        const timed = hasTime(row.BestLap) && hasTime(first)
        return {
          driver: row.DriverName,
          nation: car?.Driver?.Nation,
          team: car?.Driver?.Team || '',
          car: carName(car?.Model),
          fastest: row.BestLap === fastest,
          Laps: row.customLaps || lapsOf(data, row),
          BestLap: row.customBestLap || formatTime(row.BestLap),
          Gap:
            row.customGap ||
            (i === 0 ? formatGap(0) : timed ? formatGap(row.BestLap - first) : '-'),
          TotalTime: row.customTotalTime || formatTime(row.TotalTime),
          Points: pointsFor(row, i + 1)
        }
      })
    },
    known() {
      return nation(this.form.nation)
    }
  },
  methods: {
    // The driver's entry in Cars, added if the file has none, so team/car edits stick
    entry(row) {
      let car = carOf(this.tableData, row)
      if (!car) {
        this.tableData.Cars ||= []
        this.tableData.Cars.push({ CarId: row.CarId, Model: '', Driver: { Name: row.DriverName } })
        car = this.tableData.Cars.at(-1)
      }
      return car
    },
    setCell(index, field, text) {
      const row = this.tableData.Result[index]
      if (field === 'team') this.entry(row).Driver.Team = text
      else if (field === 'car') this.entry(row).Model = text
      else if (text) row[`custom${field}`] = text
      else delete row[`custom${field}`]
      this.$emit('change')
    },
    move(from, to) {
      const results = [...this.tableData.Result]
      results.splice(to, 0, results.splice(from, 1)[0])
      this.tableData.Result = results
    },
    dragStart(event, index) {
      this.dragged = index
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', '') // Firefox needs data to start a drag
      event.dataTransfer.setDragImage(event.target.closest('tr'), 20, 20)
    },
    drop(index) {
      if (this.dragged === null || this.dragged === index) return
      this.move(this.dragged, index)
      this.$emit('change')
    },
    dragEnd() {
      this.dragged = null
      this.dragOver = null
    },
    removeRow(index) {
      const before = this.tableData.Result
      this.tableData.Result = before.filter((_, i) => i !== index)
      this.$emit('change')
      this.$emit('toast', `Removed ${before[index].DriverName || 'driver'}`, {
        label: 'Undo',
        run: () => {
          this.tableData.Result = before
          this.$emit('change')
        }
      })
    },
    openEdit(index) {
      const row = this.rows[index]
      this.form = {
        index,
        name: row.driver,
        nation: nation(row.nation)?.code || row.nation || '',
        team: row.team,
        car: row.car,
        position: index + 1
      }
    },
    saveDriver() {
      const { index, name, position, ...form } = this.form
      const row = this.tableData.Result[index]
      const oldName = row.DriverName
      const newName = name.trim()
      if (!newName) return

      const car = this.entry(row)
      car.Driver.Team = form.team.trim()
      car.Driver.Nation = form.nation
      if (form.car.trim() !== this.rows[index].car) car.Model = form.car.trim()
      if (newName !== oldName) {
        car.Driver.Name = newName
        row.DriverName = newName
        for (const lap of this.tableData.Laps || []) {
          if (lap.DriverName === oldName) lap.DriverName = newName
        }
      }
      if (position - 1 !== index) this.move(index, position - 1)
      this.form = null
      this.$emit('change')
    }
  }
}
</script>
