<script setup lang="ts">
import FirstSnow from '../wagle/first-snow.vue'
import PostPairs from '../wagle/post-pairs.vue'

defineProps<{ scene: 'snow' | 'pairs' }>()
const root = ref<HTMLElement | null>(null)
const run = ref(0)
let observer: IntersectionObserver | undefined

onMounted(() => {
  if (!root.value || !('IntersectionObserver' in window)) return
  observer = new IntersectionObserver(([entry]) => {
    if (!entry || entry.intersectionRatio < 0.12) return
    run.value++
    observer?.disconnect()
  }, { threshold: 0.12 })
  observer.observe(root.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <figure ref="root" class="wagle illustration not-prose" :data-scene="scene">
    <figcaption>
      <strong>{{ scene === 'snow' ? '세 곳에 올라온 사진 한 장' : '어떤 글끼리 비교할까요?' }}</strong>
    </figcaption>
    <FirstSnow v-if="scene === 'snow'" :key="run" :playing="run > 0" />
    <PostPairs v-else :key="run" :playing="run > 0" />
    <button :disabled="!run" type="button" @click="run++">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M3 4v6h6M3 10a9 9 0 1 1 2 8" />
      </svg>
      다시 재생
    </button>
  </figure>
</template>

<style scoped src="../wagle/figure.css"></style>
<style scoped>
.illustration {
  --green: light-dark(#1f6a5c, #7cc7b4);
  --red: light-dark(#bd3f2b, #f08a74);
  --gold: light-dark(#86610f, #e0b45c);
  text-align: center;
}
button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 16px;
  font: inherit;
  font-size: 14px;
  color: var(--soft);
  border-radius: 24px;
  cursor: pointer;
}
button:disabled { visibility: hidden; }
button:hover, button:focus-visible { color: var(--ink); background: color-mix(in srgb, var(--ink) 6%, transparent); }
@media (prefers-reduced-motion: reduce) {
  button { display: none; }
}
</style>
