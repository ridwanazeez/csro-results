<template>
  <div>
    <div class="exporting overflow-x-auto" aria-label="Preview of the image header">
      <div class="min-w-2xl">
        <PageBanner
          :title="settings.resultsTitle || defaultTitle"
          :subtitle="date"
          :settings="settings"
        />
      </div>
    </div>

    <div class="max-w-2xl space-y-6 px-4 py-7 lg:px-8">
      <p class="text-muted">
        This header goes on every image you save. Changes save as you type, for this event.
      </p>

      <div>
        <label for="seriesTitle" class="font-medium">Series title</label>
        <textarea
          id="seriesTitle"
          class="field mt-1.5"
          rows="2"
          :value="settings.seriesTitle"
          @input="set('seriesTitle', $event.target.value)"
        ></textarea>
      </div>
      <div>
        <label for="resultsTitle" class="font-medium">Results title</label>
        <input
          id="resultsTitle"
          class="field mt-1.5"
          type="text"
          :value="settings.resultsTitle"
          :placeholder="defaultTitle"
          @input="set('resultsTitle', $event.target.value)"
        />
        <p class="mt-1 text-sm text-muted">
          {{ resultName ? `For “${resultName}” only.` : 'For the next result you save.' }}
        </p>
      </div>
      <div>
        <label for="standingsTitle" class="font-medium">Standings title</label>
        <input
          id="standingsTitle"
          class="field mt-1.5"
          type="text"
          :value="settings.standingsTitle"
          placeholder="Standings"
          @input="set('standingsTitle', $event.target.value)"
        />
      </div>

      <div v-for="logo in logos" :key="logo.key">
        <p class="font-medium">{{ logo.label }}</p>
        <div class="mt-1.5 flex flex-wrap items-center gap-3">
          <img
            v-if="settings[logo.key]"
            :src="settings[logo.key]"
            :alt="logo.label"
            class="max-h-16 max-w-40 rounded-card bg-band p-2"
          />
          <input
            :id="logo.key"
            type="file"
            accept="image/*"
            class="peer sr-only"
            @change="changeLogo($event, logo.key)"
          />
          <label
            :for="logo.key"
            class="btn border-muted peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2"
          >
            {{ settings[logo.key] ? 'Replace image' : 'Upload image' }}
          </label>
          <button
            v-if="settings[logo.key]"
            class="min-h-11 px-2 underline hover:no-underline"
            @click="set(logo.key, null)"
          >
            {{ logo.remove }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import PageBanner from './PageBanner.vue'

const MAX_LOGO = 800 // px; logos are stored in the database, so keep them small

export default {
  components: { PageBanner },
  props: {
    settings: { type: Object, default: () => ({}) },
    defaultTitle: { type: String, default: 'Race Results' },
    date: { type: String, default: '' },
    resultName: { type: String, default: '' }
  },
  emits: ['settings', 'toast'],
  data() {
    return {
      logos: [
        { key: 'mainLogo', label: 'Main logo', remove: 'Use the CSRO logo' },
        { key: 'seriesLogo', label: 'Series logo', remove: 'Remove' }
      ]
    }
  },
  methods: {
    set(key, value) {
      this.$emit('settings', { [key]: value })
    },
    async changeLogo(event, key) {
      const file = event.target.files[0]
      event.target.value = '' // so the same file can be picked again
      if (!file) return
      const url = URL.createObjectURL(file)
      try {
        const img = new Image()
        img.src = url
        await img.decode()
        const scale = Math.min(1, MAX_LOGO / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(img.width * scale))
        canvas.height = Math.max(1, Math.round(img.height * scale))
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        this.set(key, canvas.toDataURL('image/png'))
      } catch {
        this.$emit('toast', "That image couldn't be read. Try a PNG or JPG.")
      } finally {
        URL.revokeObjectURL(url)
      }
    }
  }
}
</script>
