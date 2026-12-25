<template>
  <!-- Screens before an event is open: password, connection problems, event list -->
  <main class="grid min-h-screen grid-rows-[auto_1fr] lg:grid-cols-[2fr_3fr] lg:grid-rows-1">
    <div class="relative overflow-hidden bg-band p-5 text-on-band lg:p-10">
      <div
        class="absolute inset-0 bg-flash [clip-path:polygon(78%_0,100%_0,100%_100%,64%_100%)] lg:[clip-path:polygon(0_100%,100%_62%,100%_100%)]"
        aria-hidden="true"
      ></div>
      <img class="relative w-32 lg:w-52" :src="logo" alt="CSRO" />
      <p class="type-display relative mt-8 hidden text-5xl lg:block">Results<br />generator</p>
    </div>
    <div class="flex flex-col justify-center px-4 py-10 sm:px-10">
      <div class="mx-auto w-full max-w-md">
        <h1 class="type-display text-3xl">{{ title }}</h1>
        <p v-if="subtitle" class="mt-2 text-muted">{{ subtitle }}</p>
        <slot />
      </div>
    </div>
  </main>
</template>

<script>
export default {
  props: {
    title: { type: String, default: '' },
    subtitle: { type: String, default: '' }
  },
  data() {
    return { logo: import.meta.env.BASE_URL + 'images/csro-logo.png' }
  }
}
</script>
