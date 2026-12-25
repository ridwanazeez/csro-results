<template>
  <!-- The black and gold header, on the page and on the saved image. The logos appear
       only on the image (`exporting`): the page already has one in the menu. -->
  <header class="relative overflow-hidden bg-band text-on-band">
    <div
      class="flex min-h-28 flex-wrap items-center gap-x-8 gap-y-4 px-4 py-6 md:pr-44 lg:pl-8 exporting:flex-nowrap exporting:pr-52 exporting:pl-8"
    >
      <div class="hidden shrink-0 items-center gap-6 exporting:flex">
        <img class="max-h-20 max-w-48" :src="settings.mainLogo || defaultLogo" alt="Main logo" />
        <img
          v-if="settings.seriesLogo"
          class="max-h-20 max-w-40"
          :src="settings.seriesLogo"
          alt="Series logo"
        />
      </div>
      <div class="min-w-0 flex-1 basis-72">
        <p v-if="settings.seriesTitle" class="text-lg wrap-break-word whitespace-pre-line">
          {{ settings.seriesTitle }}
        </p>
        <h1 class="type-display text-3xl wrap-break-word lg:text-4xl exporting:text-4xl">
          {{ title }}
        </h1>
        <p v-if="subtitle || $slots.status" class="mt-1 flex flex-wrap gap-x-4">
          <span v-if="subtitle">{{ subtitle }}</span>
          <span data-html2canvas-ignore><slot name="status" /></span>
        </p>
      </div>
      <div v-if="$slots.actions" data-html2canvas-ignore class="flex flex-wrap gap-2">
        <slot name="actions" />
      </div>
    </div>
    <div
      class="absolute inset-y-0 right-0 hidden w-40 bg-flash [clip-path:polygon(35%_0,100%_0,100%_100%,0_100%)] md:block exporting:block"
      aria-hidden="true"
    ></div>
  </header>
</template>

<script>
export default {
  props: {
    title: { type: String, default: '' },
    subtitle: { type: String, default: '' },
    settings: { type: Object, default: () => ({}) }
  },
  data() {
    return { defaultLogo: import.meta.env.BASE_URL + 'images/csro-logo.png' }
  }
}
</script>
