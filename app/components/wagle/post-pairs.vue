<script setup lang="ts">
defineProps<{ playing: boolean }>()

// The newest post comes first, so the first five edges are exactly its comparisons.
const points = [[100, 54], [162, 90], [162, 162], [100, 198], [38, 162], [38, 90]] as const
const edges = points.flatMap((a, i) => points.slice(i + 1).map(b => `M${a.join(' ')}L${b.join(' ')}`))
const sides = [
  { label: '전체 비교', fresh: false, edges, dots: points.slice() },
  { label: '새 글만 비교', fresh: true, edges: edges.slice(0, 5), dots: points.slice(1) },
]
</script>

<template>
  <div class="compare" :class="{ playing }" role="img" aria-label="왼쪽은 여섯 개의 글을 빠짐없이 서로 잇고, 오른쪽은 새 글 하나만 기존 글 다섯 개와 잇는 비교 그림">
    <div v-for="side in sides" :key="side.label" class="side" :class="{ fresh: side.fresh }">
      <svg viewBox="0 0 200 216" aria-hidden="true">
        <path v-for="(d, i) in side.edges" :key="d" class="edge" :d="d" pathLength="1" :style="{ '--i': i }" />
        <circle v-for="([x, y], i) in side.dots" :key="`${x}-${y}`" class="dot" :cx="x" :cy="y" r="10" :style="{ '--i': i }" />
        <g v-if="side.fresh" class="newcomer">
          <circle class="halo" cx="100" cy="54" r="20" />
          <circle class="core" cx="100" cy="54" r="13" />
          <text x="100" y="25">새 글</text>
        </g>
      </svg>
      <span>{{ side.label }}</span>
    </div>
  </div>
</template>

<style scoped>
.compare {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(12px, 8cqi, 56px);
  width: 100%;
  max-width: 480px;
  margin: 12px auto;
}
.side { display: grid; gap: 10px; text-align: center; }
svg { display: block; width: 100%; height: auto; overflow: visible; }
span { color: var(--ink); font-size: clamp(14px, 3.4cqi, 19px); font-weight: 600; line-height: 1.4; }
.edge { fill: none; stroke: var(--ink); stroke-width: 2; stroke-linecap: round; opacity: .5; }
.fresh .edge { stroke: var(--red); stroke-width: 3.5; opacity: 1; }
.dot { fill: var(--ink); }
.dot, .core { stroke: var(--paper); stroke-width: 4; }
.dot, .halo { transform-box: fill-box; transform-origin: center; }
.core, .halo, text { fill: var(--red); }
.halo { opacity: .2; }
text { font-size: 23px; font-weight: 700; text-anchor: middle; }

@media (prefers-reduced-motion: no-preference) {
  .playing .dot { animation: pop .4s calc(var(--i) * .05s) ease-out backwards; }
  .playing .edge { animation: draw .3s calc(.5s + var(--i) * .18s) ease-out backwards; }
  .playing .newcomer { animation: land .7s .5s cubic-bezier(.3, 1.3, .5, 1) backwards; }
  .playing .fresh .edge { animation-delay: calc(1.3s + var(--i) * .18s); }
  .playing .fresh .dot { animation: pop .4s calc(var(--i) * .05s) ease-out backwards, touch .4s calc(1.5s + var(--i) * .18s) ease-out; }
  .playing .halo { animation: ripple .9s 2.4s ease-out; }
}
@keyframes pop { from { opacity: 0; transform: scale(.2); } 70% { transform: scale(1.15); } }
@keyframes touch { 45% { transform: scale(1.35); } }
@keyframes land { from { opacity: 0; transform: translate(26px, -30px); } }
@keyframes ripple { 40% { opacity: .35; transform: scale(1.25); } }
@keyframes draw {
  from { opacity: 0; stroke-dasharray: 1 2; stroke-dashoffset: 1.05; }
  to { stroke-dasharray: 1 2; stroke-dashoffset: 0; }
}
</style>
