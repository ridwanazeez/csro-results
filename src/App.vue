<template>
  <StartScreen v-if="authState === 'loading'" title="Loading results…" role="status" />

  <StartScreen
    v-else-if="authState === 'unconfigured'"
    title="Database not connected"
    subtitle="This copy of the app was built without its database address."
  >
    <p class="mt-4">
      Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_KEY</code>, then build it again.
      The README has the steps.
    </p>
  </StartScreen>

  <StartScreen v-else-if="authState === 'offline'" title="Can't load results">
    <p class="mt-2" role="alert">{{ authForm.error }}</p>
    <p class="mt-2 text-muted">
      If your connection is fine, the Supabase project may be paused. Its owner can resume it from
      the Supabase dashboard.
    </p>
    <button class="btn mt-6 bg-accent text-on-accent" @click="init">Try again</button>
  </StartScreen>

  <!-- Nothing loads until the shared password is checked -->
  <StartScreen
    v-else-if="authState !== 'ready'"
    :title="authState === 'setup' ? 'Set a password' : 'Enter the password'"
    :subtitle="
      authState === 'setup'
        ? 'Admins use it to open the same results on any device. Anyone who has it can edit and delete everything, so make it long.'
        : 'Results are shared by all CSRO admins.'
    "
  >
    <form class="mt-7 space-y-5" @submit.prevent="submitAuth">
      <div>
        <label for="authPassword" class="font-medium">Password</label>
        <input
          id="authPassword"
          v-model="authForm.password"
          class="field mt-1.5"
          type="password"
          :autocomplete="authState === 'setup' ? 'new-password' : 'current-password'"
          :aria-invalid="!!authForm.error"
          aria-describedby="authError"
          required
          autofocus
        />
      </div>
      <div v-if="authState === 'setup'">
        <label for="authConfirm" class="font-medium">Confirm password</label>
        <input
          id="authConfirm"
          v-model="authForm.confirm"
          class="field mt-1.5"
          type="password"
          autocomplete="new-password"
          required
        />
      </div>
      <p v-if="authForm.error" id="authError" class="text-danger" role="alert">
        {{ authForm.error }}
      </p>
      <button
        type="submit"
        :disabled="authForm.busy"
        class="btn w-full bg-accent text-on-accent disabled:cursor-wait"
      >
        {{ authForm.busy ? 'Checking…' : authState === 'setup' ? 'Set password' : 'Unlock' }}
      </button>
    </form>
  </StartScreen>

  <!-- Every result belongs to one event -->
  <StartScreen
    v-else-if="!event"
    title="Choose an event"
    subtitle="Each event keeps its own results, standings and logos."
  >
    <ul v-if="events.length" class="mt-6 border-b border-rule">
      <li v-for="item in events" :key="item.id" class="flex items-center border-t border-rule">
        <button
          class="flex min-h-14 min-w-0 flex-1 items-center justify-between gap-4 px-2 py-2 text-left hover:bg-raised disabled:cursor-wait"
          :disabled="eventForm.busy"
          @click="pickEvent(item.id)"
        >
          <span class="min-w-0 font-semibold wrap-break-word">{{ item.name }}</span>
          <span class="shrink-0 text-muted">
            {{ item.resultCount }} {{ item.resultCount === 1 ? 'result' : 'results' }}
          </span>
        </button>
        <button
          class="size-11 shrink-0 rounded-chip text-xl text-muted hover:bg-raised hover:text-danger"
          title="Delete event"
          :aria-label="`Delete ${item.name}`"
          @click="deleteEvent(item)"
        >
          ×
        </button>
      </li>
    </ul>
    <p v-else class="mt-6 rounded-card bg-raised p-4">
      No events yet. Create one to start saving results.
    </p>

    <form class="mt-8" @submit.prevent="createEvent">
      <label for="eventName" class="font-medium">New event</label>
      <div class="mt-1.5 flex flex-wrap gap-2">
        <input
          id="eventName"
          v-model="eventForm.name"
          class="field min-w-0 flex-1 basis-48"
          type="text"
          placeholder="GT3 Winter Cup 2026"
          required
        />
        <button
          type="submit"
          class="btn bg-accent text-on-accent"
          :disabled="eventForm.busy || !eventForm.name.trim()"
        >
          Create event
        </button>
      </div>
      <p v-if="eventForm.error" class="mt-2 text-danger" role="alert">{{ eventForm.error }}</p>
    </form>

    <div class="mt-10 flex flex-wrap justify-between gap-x-6">
      <button class="min-h-11 underline hover:no-underline" @click="lock()">Lock</button>
      <button
        v-if="events.length"
        class="min-h-11 text-danger underline hover:no-underline"
        @click="globalReset"
      >
        Delete all events
      </button>
    </div>
  </StartScreen>

  <div
    v-else
    class="grid min-h-screen grid-rows-[auto_1fr] lg:grid-cols-[15rem_1fr] lg:grid-rows-1"
  >
    <SideNav
      :event-name="event.name"
      :saved-results="savedResults"
      :current-result-id="currentResultId"
      :current-view="currentView"
      @switch-event="switchEvent"
      @view="currentView = $event"
      @load-result="loadSavedResult"
      @delete-result="deleteSavedResult"
      @lock="lock()"
    />

    <main class="min-w-0">
      <!-- Always here, so Upload results works from any view -->
      <input
        id="fileUpload"
        ref="fileUpload"
        type="file"
        accept=".json,application/json"
        class="sr-only"
        tabindex="-1"
        aria-label="Results file"
        @change="handleFileUpload"
      />

      <template v-if="currentView === 'table'">
        <div
          v-if="!currentData"
          class="flex min-h-full flex-col items-start justify-center px-4 py-12 lg:px-16"
          :class="{ 'bg-raised': droppingFile }"
          @dragover.prevent="droppingFile = true"
          @dragleave.self="droppingFile = false"
          @drop.prevent="dropFile"
        >
          <h1 class="type-display text-4xl lg:text-5xl">Upload a results file</h1>
          <p class="mt-3 max-w-prose text-lg text-muted">
            Use the JSON file that the Assetto Corsa server saves after qualifying or a race. You
            can also drop it anywhere here.
          </p>
          <button class="btn mt-6 bg-accent text-on-accent" @click="$refs.fileUpload.click()">
            Choose file
          </button>
        </div>

        <ResultsTable
          v-else
          :key="resultKey"
          :settings="settings"
          :default-title="defaultTitle"
          :date="resultDate"
          :result-data="currentData"
          @change="autoSave"
          @toast="showToast"
        >
          <template #status>
            <span v-if="!currentResultId">Not saved yet</span>
            <span v-else-if="writes">Saving…</span>
            <template v-else-if="failed[currentResultId]">
              Changes not saved.
              <button class="underline" @click="autoSave">Try again</button>
            </template>
            <span v-else>Saved</span>
          </template>
          <template #actions>
            <button class="btn border-on-band" @click="$refs.fileUpload.click()">
              Upload results
            </button>
            <button
              class="btn"
              :class="currentResultId ? 'border-on-band' : 'bg-flash text-on-flash'"
              @click="openSaveDialog"
            >
              {{ currentResultId ? 'Rename' : 'Save result' }}
            </button>
            <button
              class="btn"
              :class="currentResultId ? 'bg-flash text-on-flash' : 'border-on-band'"
              :disabled="capturing"
              @click="saveImage('resultsTable')"
            >
              {{ capturing ? 'Saving image…' : 'Save image' }}
            </button>
          </template>
        </ResultsTable>
      </template>

      <StandingsView
        v-else-if="currentView === 'standings'"
        :saved-results="savedResults"
        :settings="settings"
        :adjustments="pointAdjustments"
        :hidden="hiddenStandings"
        @adjustments="saveAdjustments"
        @hidden="saveHidden"
      >
        <template #actions>
          <button
            class="btn bg-flash text-on-flash"
            :disabled="capturing"
            @click="saveImage('standingsTable')"
          >
            {{ capturing ? 'Saving image…' : 'Save image' }}
          </button>
        </template>
      </StandingsView>

      <BrandingView
        v-else
        :settings="settings"
        :default-title="defaultTitle"
        :date="resultDate"
        :result-name="currentResult?.name"
        @settings="updateSettings"
        @toast="showToast"
      />
    </main>
  </div>

  <AppDialog
    v-if="saveDialog"
    :title="currentResultId ? 'Rename result' : 'Save result'"
    @close="saveDialog = null"
  >
    <form @submit.prevent="confirmSave">
      <label for="resultName" class="font-medium">Name</label>
      <input
        id="resultName"
        v-model="saveDialog.name"
        class="field mt-1.5"
        type="text"
        autofocus
        required
        @focus="$event.target.select()"
      />
      <p v-if="duplicate" class="mt-2 text-warning">
        <template v-if="currentResultId">
          Another result is already called “{{ duplicate.name }}”.
        </template>
        <template v-else>
          “{{ duplicate.name }}” already exists. Saving replaces it with this result.
        </template>
      </p>
      <p v-if="saveDialog.error" class="mt-2 text-danger" role="alert">{{ saveDialog.error }}</p>
      <div class="mt-6 flex justify-end gap-2">
        <button type="button" class="btn border-muted" @click="saveDialog = null">Cancel</button>
        <button
          type="submit"
          class="btn bg-accent text-on-accent"
          :disabled="!saveDialog.name.trim() || saveDialog.busy || !!(duplicate && currentResultId)"
        >
          {{
            saveDialog.busy
              ? 'Saving…'
              : currentResultId
                ? 'Rename'
                : duplicate
                  ? 'Replace result'
                  : 'Save result'
          }}
        </button>
      </div>
    </form>
  </AppDialog>

  <AppDialog v-if="confirmDialog" :title="confirmDialog.title" @close="confirmDialog = null">
    <p>{{ confirmDialog.message }}</p>
    <div class="mt-6 flex justify-end gap-2">
      <button class="btn border-muted" @click="confirmDialog = null">Cancel</button>
      <button class="btn bg-danger text-on-danger" @click="confirmProceed">
        {{ confirmDialog.confirmLabel }}
      </button>
    </div>
  </AppDialog>

  <div
    v-if="toast"
    class="fixed inset-x-4 bottom-4 z-50 flex items-center justify-between gap-4 rounded-card border border-on-band/30 bg-band px-4 py-2 text-on-band shadow-xl sm:left-auto sm:max-w-md"
    role="status"
  >
    <span class="py-1.5">{{ toast.message }}</span>
    <button v-if="toast.action" class="min-h-9 font-bold text-flash underline" @click="runToast">
      {{ toast.action.label }}
    </button>
  </div>
</template>

<script>
import AppDialog from './components/AppDialog.vue'
import BrandingView from './components/BrandingView.vue'
import ResultsTable from './components/ResultsTable.vue'
import SideNav from './components/SideNav.vue'
import StandingsView from './components/StandingsView.vue'
import StartScreen from './components/StartScreen.vue'
import { configured, DUPLICATE_NAME, EVENT_GONE, rpc, WRONG_PASSWORD } from './db.js'
import { sessionName } from './results.js'
import { captureElement } from './screenshot.js'
import { formatDate } from './time.js'

const DEFAULT_SETTINGS = {
  seriesTitle: 'CSRO Championship',
  resultsTitle: '',
  standingsTitle: '',
  seriesLogo: null,
  mainLogo: null
}

// Keys from before data moved to Supabase; imported once, then removed
const LEGACY_KEYS = [
  'CSRO_RESULT',
  'CSRO_SAVED_RESULTS',
  'CSRO_SETTINGS',
  'CSRO_POINT_ADJUSTMENTS',
  'CSRO_HIDDEN_STANDINGS'
]

const PASSWORD_CHANGED = 'The password has changed. Enter the new one.'

const clone = (data) => JSON.parse(JSON.stringify(data))

export default {
  components: { AppDialog, BrandingView, ResultsTable, SideNav, StandingsView, StartScreen },
  data() {
    return {
      // 'loading' | 'unconfigured' | 'offline' | 'setup' | 'locked' | 'ready'
      authState: 'loading',
      authForm: { password: '', confirm: '', error: '', busy: false },
      password: localStorage.getItem('CSRO_PASSWORD'),
      events: [],
      event: null, // { id, name } of the open event
      eventForm: { name: '', error: '', busy: false },
      currentData: null,
      currentResultId: localStorage.getItem('CSRO_CURRENT_RESULT_ID'),
      currentView: 'table', // 'table' | 'standings' | 'branding'
      resultKey: 0, // bumped when currentData is swapped, to rebuild the table around it
      settings: { ...DEFAULT_SETTINGS },
      settingsTimer: null, // set while typed settings wait to be written
      pointAdjustments: {},
      hiddenStandings: [],
      savedResults: [],
      queue: Promise.resolve(), // writes run one at a time, in order
      writes: 0, // how many are waiting or running
      failed: {}, // result id -> true when its last save failed
      saveDialog: null, // { name, busy, error }
      confirmDialog: null, // { title, message, confirmLabel, onConfirm }
      toast: null, // { message, action }
      toastTimer: null,
      droppingFile: false,
      capturing: false
    }
  },
  computed: {
    currentResult() {
      return this.savedResults.find((r) => r.id === this.currentResultId)
    },
    defaultTitle() {
      return `${sessionName(this.currentData || {})} Results`
    },
    resultDate() {
      return formatDate(this.currentData?.Date)
    },
    duplicate() {
      const name = this.saveDialog?.name.trim()
      return this.savedResults.find((r) => r.name === name && r.id !== this.currentResultId)
    }
  },
  mounted() {
    window.addEventListener('beforeunload', this.warnUnsaved)
    this.init()
  },
  methods: {
    // --- Password -----------------------------------------------------------
    async init() {
      if (!configured) {
        this.authState = 'unconfigured'
        return
      }
      this.authState = 'loading'
      try {
        if (!(await rpc('csro_status'))) this.authState = 'setup'
        else if (this.password) await this.unlock(this.password)
        else this.authState = 'locked'
      } catch (error) {
        if (error.code === WRONG_PASSWORD) {
          this.forget(PASSWORD_CHANGED)
        } else {
          // Keep the remembered password; this is probably just the network
          this.authForm.error = error.message
          this.authState = 'offline'
        }
      }
    },
    async submitAuth() {
      const { password, confirm } = this.authForm
      if (this.authState === 'setup') {
        if (password.length < 8) {
          this.authForm.error = 'Use at least 8 characters.'
          return
        }
        if (password !== confirm) {
          this.authForm.error = "The passwords don't match."
          return
        }
      }
      this.authForm.busy = true
      this.authForm.error = ''
      try {
        if (this.authState === 'setup') {
          await rpc('csro_setup', { p_password: password })
          this.authState = 'locked' // it's set now, even if the next step fails
        }
        await this.unlock(password)
        this.authForm = { password: '', confirm: '', error: '', busy: false }
      } catch (error) {
        this.authForm.busy = false
        this.authForm.error =
          error.code === WRONG_PASSWORD ? "That password isn't right." : error.message
      }
    },
    async unlock(password) {
      this.events = await rpc('csro_load', { p_password: password })
      this.password = password
      localStorage.setItem('CSRO_PASSWORD', password)
      try {
        if (await this.importLegacyData()) this.events = await this.call('csro_load')
      } catch (error) {
        // Local copies are kept, so the import retries on the next unlock
        this.showToast(`Couldn't move this browser's saved results. ${error.message}`)
      }
      // A reload goes back to the event this device had open
      const last = this.events.find((e) => e.id === localStorage.getItem('CSRO_EVENT_ID'))
      if (last) await this.openEvent(last.id).catch(() => {})
      this.authState = 'ready'
    },
    lock() {
      this.leaveEvent(() => this.forget())
    },
    // Drops the password and everything on screen
    forget(message = '') {
      clearTimeout(this.settingsTimer)
      this.settingsTimer = null
      this.password = null
      localStorage.removeItem('CSRO_PASSWORD')
      this.newUpload()
      this.closeEvent()
      this.confirmDialog = null
      this.authForm = { password: '', confirm: '', error: message, busy: false }
      this.authState = 'locked'
    },

    // --- Events -------------------------------------------------------------
    async openEvent(id) {
      const event = await this.call('csro_load_event', { p_id: id })
      this.event = { id: event.id, name: event.name }
      this.settings = { ...DEFAULT_SETTINGS, ...event.settings }
      this.pointAdjustments = event.pointAdjustments
      this.hiddenStandings = event.hiddenStandings
      this.savedResults = event.results
      this.failed = {}
      localStorage.setItem('CSRO_EVENT_ID', id)

      // Reopen this device's last result if it's in this event. A result from
      // another event is closed; an unsaved upload stays so it can be saved here.
      if (this.currentResult) this.openResult(this.currentResult)
      else if (this.currentResultId) this.newUpload()
      this.currentView = 'table'
    },
    closeEvent() {
      this.saveDialog = null
      this.event = null
      this.savedResults = []
      this.failed = {}
      localStorage.removeItem('CSRO_EVENT_ID')
    },
    // Finishes pending writes first, so they can't land in the next event
    async leaveEvent(next) {
      this.flushSettings()
      await this.queue
      if (Object.keys(this.failed).length) {
        this.confirm(
          {
            title: 'Leave without saving?',
            message: "Some changes to this event's results couldn't be saved and will be lost.",
            confirmLabel: 'Leave anyway'
          },
          next
        )
      } else {
        next()
      }
    },
    async pickEvent(id) {
      this.eventForm.busy = true
      try {
        await this.openEvent(id)
      } catch (error) {
        this.showToast(`Couldn't open the event. ${error.message}`)
      }
      this.eventForm.busy = false
    },
    switchEvent() {
      this.leaveEvent(() => this.showEvents())
    },
    async showEvents() {
      // Show the right count at once; the refresh below catches other devices' changes
      const open = this.events.find((e) => e.id === this.event?.id)
      if (open) open.resultCount = this.savedResults.length
      this.closeEvent()
      try {
        this.events = await this.call('csro_load')
      } catch (error) {
        this.showToast(`Couldn't refresh events. ${error.message}`)
      }
    },
    async createEvent() {
      const name = this.eventForm.name.trim()
      if (!name || this.eventForm.busy) return
      const id = crypto.randomUUID()
      this.eventForm.busy = true
      this.eventForm.error = ''
      try {
        await this.call('csro_create_event', { p_id: id, p_name: name })
        this.events = [{ id, name, resultCount: 0 }, ...this.events]
        await this.openEvent(id)
        this.eventForm = { name: '', error: '', busy: false }
      } catch (error) {
        this.eventForm.busy = false
        this.eventForm.error = error.message
      }
    },
    deleteEvent(item) {
      const count = item.resultCount === 1 ? '1 result' : `${item.resultCount} results`
      this.confirm(
        {
          title: 'Delete event?',
          message: `This deletes “${item.name}” and its ${count} for everyone. It can't be undone.`,
          confirmLabel: 'Delete event'
        },
        async () => {
          try {
            await this.call('csro_delete_event', { p_id: item.id })
            this.events = this.events.filter((e) => e.id !== item.id)
          } catch (error) {
            this.showToast(`Couldn't delete the event. ${error.message}`)
          }
        }
      )
    },
    globalReset() {
      this.confirm(
        {
          title: 'Delete all events?',
          message:
            "This deletes every event, with all its results, titles and logos, for everyone. The password stays the same. It can't be undone.",
          confirmLabel: 'Delete everything'
        },
        async () => {
          try {
            await this.call('csro_reset')
            this.events = []
            this.newUpload()
          } catch (error) {
            this.showToast(`Couldn't delete the events. ${error.message}`)
          }
        }
      )
    },

    // --- Talking to the database ----------------------------------------------
    // Every call after unlocking goes through here, so a password changed elsewhere
    // locks the app
    async call(fn, args = {}) {
      try {
        return await rpc(fn, { p_password: this.password, ...args })
      } catch (error) {
        if (error.code === WRONG_PASSWORD) this.forget(PASSWORD_CHANGED)
        if (error.code === DUPLICATE_NAME) {
          error.message = 'Another device just saved a result with that name. Reload to see it.'
        }
        if (EVENT_GONE.includes(error.code)) {
          error.message = 'This event was deleted, maybe on another device.'
          // Leave it only if it's the event on screen, not a late write for an old one
          if (this.event && [args.p_id, args.p_event_id].includes(this.event.id)) {
            this.events = this.events.filter((e) => e.id !== this.event.id)
            this.showEvents()
            this.showToast(error.message)
          }
        }
        throw error
      }
    },
    // Runs a write after the ones before it, so an older copy can't land after a newer one
    write(fn, args) {
      this.writes += 1
      const run = this.queue.then(() => this.call(fn, args)).finally(() => (this.writes -= 1))
      this.queue = run.catch(() => {})
      return run
    },
    // Writes one field of the open event (settings, pointAdjustments, hiddenStandings)
    updateEvent(patch, what) {
      const args = { p_id: this.event.id, p_patch: clone(patch) }
      const save = () =>
        this.write('csro_update_event', args).catch((error) => {
          if (this.event?.id !== args.p_id) return
          this.showToast(`Couldn't save ${what}. ${error.message}`, {
            label: 'Try again',
            run: save
          })
        })
      return save()
    },
    warnUnsaved(event) {
      const unsavedUpload = this.currentData && !this.currentResultId
      if (this.writes || this.settingsTimer || unsavedUpload || Object.keys(this.failed).length) {
        event.preventDefault()
      }
    },
    async importLegacyData() {
      // One-time move of results saved in this browser before the Supabase
      // switch, into a new event. Local copies are only removed once every
      // upload has succeeded.
      const read = (key) => {
        try {
          return JSON.parse(localStorage.getItem(key))
        } catch {
          return null
        }
      }
      const results = read('CSRO_SAVED_RESULTS') || []
      const draft = read('CSRO_RESULT') // unsaved working copy
      if (!results.length && !draft) {
        LEGACY_KEYS.forEach((key) => localStorage.removeItem(key))
        return false
      }

      if (results.length) {
        const settings = read('CSRO_SETTINGS')
        const adjustments = read('CSRO_POINT_ADJUSTMENTS')
        const hidden = read('CSRO_HIDDEN_STANDINGS')
        const base = settings?.seriesTitle?.trim() || 'Imported results'
        let name = base
        for (let n = 2; this.events.some((e) => e.name === name); n++) name = `${base} (${n})`
        const id = crypto.randomUUID()

        await this.call('csro_create_event', { p_id: id, p_name: name })
        try {
          for (const r of results) {
            await this.call('csro_save_result', {
              p_event_id: id,
              p_id: r.id,
              p_name: r.name,
              p_data: this.trimResultData(r.data)
            })
          }
          const patch = {}
          if (settings) patch.settings = settings
          if (adjustments) patch.pointAdjustments = adjustments
          if (hidden) patch.hiddenStandings = hidden
          await this.call('csro_update_event', { p_id: id, p_patch: patch })
        } catch (error) {
          // Don't leave a half-filled event behind for the retry to trip over
          await this.call('csro_delete_event', { p_id: id }).catch(() => {})
          throw error
        }
        localStorage.setItem('CSRO_EVENT_ID', id)
      }
      LEGACY_KEYS.forEach((key) => localStorage.removeItem(key))
      if (draft?.Result) this.currentData = this.trimResultData(draft)
      this.showToast("Moved this browser's saved results to the database")
      return true
    },

    // --- Results ------------------------------------------------------------
    handleFileUpload(event) {
      const file = event.target.files[0]
      event.target.value = '' // so the same file can be picked again
      if (file) this.readFile(file)
    },
    dropFile(event) {
      this.droppingFile = false
      const file = event.dataTransfer.files[0]
      if (file) this.readFile(file)
    },
    async readFile(file) {
      let data
      try {
        data = JSON.parse((await file.text()).replace(/^\uFEFF/, ''))
      } catch {
        this.showToast("That file isn't JSON. Pick the results file from the server.")
        return
      }
      if (!Array.isArray(data?.Result) || !data.Type) {
        this.showToast("That file isn't an Assetto Corsa result.")
        return
      }
      if (!data.Result.length) {
        this.showToast('That session has no drivers in it.')
        return
      }
      this.discardUpload(() => {
        this.flushSettings()
        // The last result's title would be wrong on this one
        if (this.currentResultId) this.settings = { ...this.settings, resultsTitle: '' }
        this.setCurrentResultId(null) // not saved yet
        this.showData(this.trimResultData(data))
      })
    },
    // Asks before an upload that was never saved is replaced
    discardUpload(next) {
      if (!this.currentData || this.currentResultId) {
        next()
        return
      }
      this.confirm(
        {
          title: 'Discard this result?',
          message: "The result you uploaded hasn't been saved. Opening another one discards it.",
          confirmLabel: 'Discard result'
        },
        next
      )
    },
    showData(data) {
      this.currentData = data
      this.currentView = 'table'
      this.resultKey += 1
    },
    setCurrentResultId(id) {
      this.currentResultId = id
      if (id) localStorage.setItem('CSRO_CURRENT_RESULT_ID', id)
      else localStorage.removeItem('CSRO_CURRENT_RESULT_ID')
    },
    trimResultData(data) {
      // Keep only the fields the app actually reads. The raw Assetto Corsa JSON
      // carries Events, Penalties, per-lap Conditions/Sectors, session config,
      // etc. — none of which are rendered.
      if (!data || typeof data !== 'object' || Array.isArray(data)) return data
      return {
        Version: data.Version,
        Type: data.Type,
        Date: data.Date,
        TrackName: data.TrackName,
        EventName: data.EventName,
        Cars: (data.Cars || []).map((c) => ({
          CarId: c.CarId,
          Model: c.Model,
          Driver: { Name: c.Driver?.Name, Team: c.Driver?.Team, Nation: c.Driver?.Nation }
        })),
        // Result rows are small and hold the user's inline edits (customPoints,
        // customBestLap, …) — preserve them untouched.
        Result: data.Result,
        Laps: (data.Laps || []).map((l) => ({
          CarId: l.CarId,
          DriverName: l.DriverName,
          LapTime: l.LapTime
        })),
        // Titles shown when this result was saved (restored when it's opened)
        Titles: data.Titles
      }
    },
    // Edits to a saved result are written straight away. A new upload has no name yet,
    // so its edits stay on screen until Save result.
    autoSave() {
      if (this.currentResult) {
        this.storeResult(this.currentResult.id, this.currentResult.name).catch(() => {})
      }
    },
    openSaveDialog() {
      const suggested = [sessionName(this.currentData), this.resultDate].filter(Boolean).join(' - ')
      this.saveDialog = { name: this.currentResult?.name || suggested, busy: false, error: '' }
    },
    async confirmSave() {
      const dialog = this.saveDialog
      const name = dialog.name.trim()
      // Enter or a second click while saving would store the upload twice
      if (!name || dialog.busy || (this.duplicate && this.currentResultId)) return
      dialog.busy = true
      dialog.error = ''
      const data = this.currentData
      const id = this.currentResultId || this.duplicate?.id || crypto.randomUUID()
      try {
        await this.storeResult(id, name)
        if (this.currentData === data) this.setCurrentResultId(id)
        this.saveDialog = null
        this.showToast(`Saved “${name}”`)
      } catch (error) {
        if (this.saveDialog) Object.assign(this.saveDialog, { busy: false, error: error.message })
      }
    },
    // Writes the result on screen. Everything it needs is copied now, before the write
    // waits its turn: by then another result or event may be open.
    async storeResult(id, name) {
      const { seriesTitle, resultsTitle } = this.settings
      const eventId = this.event.id
      const existing = this.savedResults.find((r) => r.id === id)
      const result = {
        id,
        name,
        data: clone({
          ...this.trimResultData(this.currentData),
          Titles: { seriesTitle, resultsTitle }
        }),
        timestamp: Date.now()
      }
      const keep = () => {
        const i = this.savedResults.findIndex((r) => r.id === id)
        if (i === -1) this.savedResults.push(result)
        else this.savedResults[i] = result
      }
      // An edit shows in the list and standings at once, and survives opening another
      // result before the write finishes
      const isEdit = existing && id === this.currentResultId && existing.name === name
      if (isEdit) keep()

      try {
        await this.write('csro_save_result', {
          p_event_id: eventId,
          p_id: id,
          p_name: name,
          p_data: result.data
        })
      } catch (error) {
        if (isEdit && this.event?.id === eventId) {
          this.failed[id] = true
          this.showToast(`Couldn't save “${name}”. ${error.message}`)
        }
        throw error
      }
      if (this.event?.id !== eventId) return
      if (!isEdit) keep()
      delete this.failed[id]
    },
    openResult(result) {
      this.toast = null // an Undo would act on the result being closed
      // Work on a copy so unsaved edits don't change the saved result
      // Show the titles it was saved with; results saved before titles were stored keep the current ones
      if (result.data.Titles) this.settings = { ...this.settings, ...result.data.Titles }
      this.setCurrentResultId(result.id)
      this.showData(clone(result.data))
    },
    loadSavedResult(id) {
      if (id === this.currentResultId && this.currentData) {
        this.currentView = 'table'
        return
      }
      this.discardUpload(() => {
        this.flushSettings()
        const result = this.savedResults.find((r) => r.id === id)
        if (result) this.openResult(result)
      })
    },
    newUpload() {
      this.currentData = null
      this.setCurrentResultId(null)
    },
    deleteSavedResult(id) {
      const { name } = this.savedResults.find((r) => r.id === id)
      this.confirm(
        {
          title: 'Delete result?',
          message: `This deletes “${name}” for everyone and takes its points out of the standings. It can't be undone.`,
          confirmLabel: 'Delete result'
        },
        async () => {
          try {
            await this.write('csro_delete_result', { p_id: id })
          } catch (error) {
            this.showToast(`Couldn't delete “${name}”. ${error.message}`)
            return
          }
          this.savedResults = this.savedResults.filter((r) => r.id !== id)
          delete this.failed[id]
          if (this.currentResultId === id) this.newUpload()
        }
      )
    },
    async saveImage(elementId) {
      this.capturing = true
      const name =
        elementId === 'standingsTable'
          ? `${this.event.name} standings`
          : this.currentResult?.name || this.defaultTitle
      try {
        await captureElement(elementId, name)
      } catch (error) {
        console.error('Error saving the image:', error)
        this.showToast("Couldn't make the image. Try again.")
      }
      this.capturing = false
    },

    // --- Branding and standings -----------------------------------------------
    updateSettings(patch) {
      this.settings = { ...this.settings, ...patch }
      // Settings change per keystroke; write once typing pauses
      clearTimeout(this.settingsTimer)
      this.settingsTimer = setTimeout(this.flushSettings, 800)
    },
    // Writes typed settings now. Runs before anything that changes what's open.
    flushSettings() {
      if (!this.settingsTimer) return
      clearTimeout(this.settingsTimer)
      this.settingsTimer = null
      this.updateEvent({ settings: this.settings }, 'the branding')
      // Titles belong to the open result as well
      const titles = this.currentResult?.data.Titles || {}
      if (
        this.currentData &&
        (titles.seriesTitle !== this.settings.seriesTitle ||
          titles.resultsTitle !== this.settings.resultsTitle)
      ) {
        this.autoSave()
      }
    },
    saveAdjustments(adjustments) {
      this.pointAdjustments = adjustments
      this.updateEvent({ pointAdjustments: adjustments }, 'the points')
    },
    saveHidden(hidden) {
      this.hiddenStandings = hidden
      this.updateEvent({ hiddenStandings: hidden }, 'the removed rows')
    },

    // --- Messages -------------------------------------------------------------
    showToast(message, action = null) {
      this.toast = { message, action }
      clearTimeout(this.toastTimer)
      this.toastTimer = setTimeout(
        () => (this.toast = null),
        action || message.length > 40 ? 8000 : 3000
      )
    },
    runToast() {
      const { run } = this.toast.action
      this.toast = null
      run()
    },
    confirm(options, onConfirm) {
      this.confirmDialog = { ...options, onConfirm }
    },
    confirmProceed() {
      const { onConfirm } = this.confirmDialog
      this.confirmDialog = null
      onConfirm()
    }
  }
}
</script>
