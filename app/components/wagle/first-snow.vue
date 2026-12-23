<script setup lang="ts">
defineProps<{ playing: boolean }>()

// Painted back to front, so B closes the fan.
const posts = [
  { mark: 'A', at: [-74, -82], color: 'var(--green)', title: 'M-68 70q6-8 12 0t12 0 12 0 12 0M-68 84h46',
    from: 'translate(-156px, 22px) rotate(-6deg) scale(.74)', to: 'translate(-62px, 8px) rotate(-13deg) scale(1)' },
  { mark: 'C', at: [74, -82], color: 'var(--gold)', title: 'M-68 76h28M-28 76q6-8 12 0t12 0 12 0 12 0 12 0 12 0',
    from: 'translate(156px, 26px) rotate(6deg) scale(.74)', to: 'translate(62px, 8px) rotate(13deg) scale(1)' },
  { mark: 'B', at: [0, -98], color: 'var(--red)', title: 'M-68 68h88M-68 84q6-8 12 0t12 0 12 0 12 0',
    from: 'translate(0px, -12px) rotate(3deg) scale(.74)', to: 'translate(0px, -6px) rotate(-1deg) scale(1)' },
] as const
const trees = [[54, 91], [67, 86], [79, 82], [124, 84], [137, 90], [150, 96]] as const
const houses = [[6, 114, 24], [37, 117, 20], [120, 114, 28]] as const
const flakes = [
  [10, 16], [20, 62], [31, 8], [46, 46], [52, 20], [62, 70], [70, 38], [78, 14], [84, 66],
  [112, 24], [120, 62], [128, 40], [138, 12], [146, 72], [153, 32], [70, 108], [98, 112], [110, 124],
] as const
</script>

<template>
  <svg class="first-snow" :class="{ playing }" viewBox="0 0 480 352" role="img" aria-label="첫눈 내린 남산타워를 담은 A, B, C 커뮤니티의 게시물 세 장이 원본 그대로 ‘서울의 첫눈’이라는 한 주제로 모이는 그림">
    <g transform="translate(240 156)">
      <g v-for="(post, i) in posts" :key="post.mark" class="post" :style="{ '--from': post.from, '--to': post.to, '--i': i }">
        <rect x="-87" y="-93" width="180" height="196" rx="7" fill="#0b2027" opacity=".16" />
        <rect x="-90" y="-98" width="180" height="196" rx="6" fill="#fdf8ea" stroke="var(--line)" stroke-width="1.5" />

        <svg x="-80" y="-88" width="160" height="140" viewBox="0 0 160 140">
          <path fill="#12363f" d="M0 0h160v140H0z" />
          <path fill="#1c4952" d="M0 58q38-14 78-4t82-8v94H0z" />
          <circle cx="34" cy="34" r="17" fill="#fff3cf" opacity=".12" />
          <circle cx="34" cy="34" r="9" fill="#fff3cf" />
          <path fill="#2f626a" d="M0 98q20-20 42-10t44-6 40 2 34-8v64H0z" />
          <g class="tower">
            <path stroke="#fdf3d8" stroke-width="1.6" stroke-linecap="round" d="M100 15v22" />
            <path stroke="#e0664a" stroke-width="3" d="M100 25v6" />
            <path fill="#cfdcd3" d="M96.5 56h7l2 40h-11z" />
            <path fill="#8dabaa" d="M100.5 56h3l2 40h-5z" />
            <path fill="#fdf3d8" d="M94 36h12v6h8l-3 8h-1l-5 8H95l-5-8h-1l-3-8h8z" />
            <path class="glow" stroke="#f3a93c" stroke-width="3" stroke-dasharray="3 1.5" d="M90 46h20" />
          </g>
          <path fill="#b4cac3" d="M0 122C40 112 62 92 100 92s46 16 60 20v28H0z" />
          <path fill="none" stroke="#0b2830" d="M0 84q46 10 95 5M24 88v4" />
          <rect x="18" y="91" width="12" height="8" rx="2.5" fill="#e0664a" />
          <path stroke="#ffe3a1" stroke-width="3" d="M20.5 94.5h7" />
          <g v-for="[x, y] in trees" :key="x">
            <path fill="#2c5f5c" :d="`M${x} ${y}l-6 13h12z`" />
            <path fill="#fdf3d8" :d="`M${x} ${y}l-3 6.5 3-1.5 3 1.5z`" />
          </g>
          <g v-for="[x, y, w] in houses" :key="x">
            <rect :x="x" :y="y" :width="w" height="24" fill="#1b434b" />
            <path fill="#fffaf0" stroke="#8dabaa" stroke-width=".6" :d="`M${x - 4} ${y + 2}q${w / 2} -3 ${w / 2 + 4} -12q4 9 ${w / 2 + 4} 12z`" />
            <path class="glow" stroke="#ffc65c" stroke-width="6" :d="`M${x + 4} ${y + 8}h5M${x + w - 9} ${y + 8}h5`" />
          </g>
          <path fill="#fdf3d8" d="M0 131q38-8 80-1t80-3v13H0z" />
          <circle v-for="([x, y], n) in flakes" :key="n" class="flake" :cx="x" :cy="y" :r="0.9 + (n % 3) * 0.45" fill="#fffaf0" :style="{ '--i': n % 5 }" />
        </svg>
        <path :d="post.title" fill="none" stroke="#35545a" stroke-width="3" stroke-linecap="round" />
        <g :transform="`translate(${post.at[0]} ${post.at[1]})`">
          <circle r="19" fill="var(--paper)" :stroke="post.color" stroke-width="4" />
          <text dy=".35em" font-size="23">{{ post.mark }}</text>
        </g>
      </g>
    </g>
    <text class="topic" x="240" y="321" font-size="30">서울의 첫눈</text>
    <path class="stroke" pathLength="1" d="M160 338q40-7 82-3t78-3" fill="none" stroke="var(--gold)" stroke-width="4" stroke-linecap="round" />
  </svg>
</template>

<style scoped>
.first-snow { display: block; width: 100%; max-width: 440px; height: auto; margin: 12px auto; }
.post { transform: var(--to); }
text { fill: var(--ink); font-weight: 700; text-anchor: middle; }

@media (prefers-reduced-motion: no-preference) {
  .playing .post { animation: gather 2.6s calc(var(--i) * .14s) backwards; }
  .playing .flake { animation: fall 2.8s calc(var(--i) * .18s) cubic-bezier(.3, .5, .6, 1) backwards; }
  .playing .glow { animation: appear .9s .7s ease-out backwards; }
  .playing .topic { animation: appear .6s 2.4s ease-out backwards; }
  .playing .stroke { animation: draw .7s 2.6s ease-out backwards; }
}
@keyframes gather {
  0% { opacity: 0; transform: var(--from); }
  14% { opacity: 1; }
  46% { transform: var(--from); animation-timing-function: cubic-bezier(.35, 1.2, .5, 1); }
  100% { opacity: 1; transform: var(--to); }
}
@keyframes fall { from { opacity: 0; transform: translate(-9px, -64px); } 25% { opacity: 1; } }
@keyframes appear { from { opacity: 0; } }
@keyframes draw {
  from { opacity: 0; stroke-dasharray: 1 2; stroke-dashoffset: 1.05; }
  10% { opacity: 1; }
  to { stroke-dasharray: 1 2; stroke-dashoffset: 0; }
}
</style>
