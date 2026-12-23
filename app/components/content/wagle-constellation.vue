<script setup lang="ts">
type Site = 'A' | 'B' | 'C'
type Topic = 'play' | 'taunt' | 'photo'
interface Group {
  topic: Topic
  at: [number, number]
  link: string
  path: string
  posts: [Site, number, number][]
  label: [number, number, 'start' | 'middle']
}
interface Layout { name: string, box: string, hub: [number, number], ring: number, groups: Group[] }

const sites: Site[] = ['A', 'B', 'C']
const topics: Record<Topic, { title: string, count: string }> = {
  play: { title: '투수 교체 분석', count: '원글 2개' },
  taunt: { title: '상대 팬 조롱', count: '원글 3개' },
  photo: { title: '현장 사진', count: '원글 1개' },
}
// 모양은 커뮤니티, 색은 이야기를 뜻한다.
const shapes: Record<Site, string> = {
  A: 'M-21 0a21 21 0 1 0 42 0a21 21 0 1 0-42 0z',
  B: 'M-12-19h24a7 7 0 0 1 7 7v24a7 7 0 0 1-7 7h-24a7 7 0 0 1-7-7v-24a7 7 0 0 1 7-7z',
  C: 'M-5-22.5Q0-27 5-22.5L22.5-5Q27 0 22.5 5L5 22.5Q0 27-5 22.5L-22.5 5Q-27 0-22.5-5z',
}
const play = { topic: 'play' as const, path: 'M36-12L-34 10', posts: [['A', -34, 10], ['B', 36, -12]] as Group['posts'] }
const taunt = { topic: 'taunt' as const, path: 'M-44 22L2-34L46 20z', posts: [['A', -44, 22], ['B', 2, -34], ['C', 46, 20]] as Group['posts'] }
const photo = { topic: 'photo' as const, path: 'M0 0h.01', posts: [['C', 0, 0]] as Group['posts'] }

const layouts: Layout[] = [
  { name: 'wide', box: '0 36 640 312', hub: [318, 184], ring: 80, groups: [
    { ...play, at: [128, 104], link: 'M318 184Q236 150 164 92', label: [0, 66, 'middle'] },
    { ...photo, at: [200, 292], link: 'M318 184Q236 222 200 292', label: [48, -2, 'start'] },
    { ...taunt, at: [506, 170], link: 'M318 184Q392 206 462 192', label: [0, 80, 'middle'] },
  ] },
  { name: 'narrow', box: '0 14 300 380', hub: [104, 190], ring: 63, groups: [
    { ...play, at: [84, 64], link: 'M104 190Q118 122 116 54', label: [76, -4, 'start'] },
    { ...photo, at: [232, 176], link: 'M104 190Q172 200 232 176', label: [0, 57, 'middle'] },
    { ...taunt, at: [112, 330], link: 'M104 190Q100 250 114 296', label: [90, -2, 'start'] },
  ] },
]

const muted = ref(false)
const picked = ref<Site | null>(null)
const root = ref<HTMLElement | null>(null)
const stage = ref('')
let observer: IntersectionObserver | undefined

const status = computed(() => muted.value
  ? '투수 교체 분석 2개와 현장 사진 1개가 남았습니다.'
  : '원글 6개가 모두 보입니다.')
const description = computed(() => `가상 예시. ‘어제의 역전승’ 주위에 A와 B의 투수 교체 분석 글, C의 현장 사진, A·B·C의 조롱 글이 내용별로 묶여 있다. ${status.value}`)

onMounted(() => {
  if (!root.value || !('IntersectionObserver' in window)) return
  stage.value = 'intro wait'
  observer = new IntersectionObserver((entries) => {
    if (!entries.some(entry => entry.isIntersecting)) return
    stage.value = 'intro'
    observer?.disconnect()
  }, { threshold: 0.25 })
  observer.observe(root.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <figure ref="root" class="wagle not-prose" :class="stage">
    <figcaption>
      <span>가상 예시</span>
      <strong>어제 경기 이야기 여섯 편</strong>
    </figcaption>

    <svg v-for="l in layouts" :key="l.name" class="sky" :class="l.name" :viewBox="l.box" role="img" :aria-label="description">
      <circle class="ring" :cx="l.hub[0]" :cy="l.hub[1]" :r="l.ring" />
      <path
        v-for="(g, i) in l.groups" :key="g.topic" class="link" :class="[g.topic, { off: muted && g.topic === 'taunt' }]"
        :d="g.link" pathLength="1" :style="{ '--d': `${250 + i * 180}ms` }"
      />
      <g v-for="(g, i) in l.groups" :key="`${g.topic}-group`" :class="g.topic" :transform="`translate(${g.at[0]} ${g.at[1]})`">
        <g class="posts" :class="{ off: muted && g.topic === 'taunt' }">
          <g class="fade" :style="{ '--d': `${450 + i * 180}ms` }">
            <path class="cloud" :d="g.path" />
            <path class="thread" :d="g.path" />
          </g>
          <g v-for="([site, x, y], n) in g.posts" :key="site" :transform="`translate(${x} ${y})`">
            <g class="post pop" :class="{ on: picked === site }" :style="{ '--d': `${450 + i * 180 + n * 90}ms` }">
              <path :d="shapes[site]" />
              <text y="6.4">{{ site }}</text>
            </g>
          </g>
        </g>
        <g class="fade" :transform="`translate(${g.label[0]} ${g.label[1]})`" :text-anchor="g.label[2]" :style="{ '--d': `${650 + i * 180}ms` }">
          <text class="title" :class="{ quiet: muted && g.topic === 'taunt' }">{{ topics[g.topic].title }}</text>
          <text class="count" :class="{ gone: muted && g.topic === 'taunt' }" y="18">{{ topics[g.topic].count }}</text>
          <text v-if="g.topic === 'taunt'" class="count" :class="{ gone: !muted }" y="18">3개 뮤트됨</text>
        </g>
      </g>
      <g :transform="`translate(${l.hub[0]} ${l.hub[1]})`">
        <g class="hub pop">
          <circle r="50" />
          <path class="seam" d="M-38-32.5Q-27 0-38 32.5M38-32.5Q27 0 38 32.5" />
          <path class="stitch" d="M-38-32.5Q-27 0-38 32.5M38-32.5Q27 0 38 32.5" />
          <text y="-4">어제의</text>
          <text y="16">역전승</text>
        </g>
      </g>
    </svg>

    <div class="panel">
      <div class="sites" role="group" aria-label="커뮤니티별 글 찾기">
        <button
          v-for="s in sites" :key="s" type="button" :aria-pressed="picked === s" :aria-label="`${s} 커뮤니티 글 찾기`"
          @click="picked = picked === s ? null : s"
        >
          <svg viewBox="-27 -27 54 54" aria-hidden="true" class="post" :class="{ on: picked === s }">
            <path :d="shapes[s]" /><text y="8">{{ s }}</text>
          </svg>
          커뮤니티
        </button>
      </div>
      <button type="button" class="mute" :aria-pressed="muted" @click="muted = !muted">
        {{ muted ? '다시 보기' : '비슷한 조롱 글 뮤트하기' }}
      </button>
      <p class="status" aria-live="polite">{{ status }}</p>
      <p class="note">A, B, C를 누르면 같은 커뮤니티의 글이 표시됩니다.</p>
    </div>
  </figure>
</template>

<style scoped>
.wagle {
  color-scheme: light dark;
  --paper: light-dark(#faf8f3, #191b1e);
  --ink: light-dark(#24272b, #ebe8e1);
  --soft: light-dark(#62676d, #a6aaae);
  --line: light-dark(#d3cdc0, #41454b);
  --ease: cubic-bezier(.22, .8, .2, 1);
  --c: var(--ink);
  container-type: inline-size;
  margin: 2.5rem 0;
  padding: 20px 0 18px;
  border-block: 1px solid var(--line);
  background: var(--paper);
  color: var(--ink);
  line-height: 1.55;
  word-break: keep-all;
}
.light .wagle { color-scheme: light; }
.dark .wagle { color-scheme: dark; }
.play { --c: light-dark(#1f6a5c, #7cc7b4); }
.taunt { --c: light-dark(#bd3f2b, #f08a74); }
.photo { --c: light-dark(#86610f, #e0b45c); }

figcaption, .panel { padding-inline: 12px; text-align: center; }
figcaption span { display: block; color: var(--soft); font-size: 12.5px; }
figcaption strong { font-size: 17px; font-weight: 700; letter-spacing: -.02em; }

.sky { display: none; width: 100%; height: auto; margin: 10px auto; overflow: visible; }
.narrow { display: block; max-width: 380px; }
.ring { fill: none; stroke: var(--line); stroke-dasharray: 1 6; stroke-linecap: round; stroke-width: 1.5; }
.link { fill: none; stroke: var(--c); stroke-width: 1.4; stroke-dasharray: 1 1.1; transition: stroke-dashoffset .8s var(--ease), opacity .8s; }
.link.off { stroke-dashoffset: 1; opacity: 0; }
.cloud { fill: var(--c); stroke: var(--c); stroke-width: 72; stroke-linecap: round; stroke-linejoin: round; opacity: .1; }
.thread { fill: none; stroke: var(--c); stroke-width: 1.4; }
.posts { transition: transform .9s var(--ease), opacity .8s var(--ease); }
.posts.off { transform: translate(10px, 6px) scale(.76); opacity: 0; }

.post path { fill: var(--paper); stroke: var(--c); stroke-width: 1.8; transition: fill .3s; }
.post text { fill: var(--c); font-size: 18px; font-weight: 700; text-anchor: middle; transition: fill .3s; }
.post.on path { fill: var(--c); }
.post.on text { fill: var(--paper); }
.title { fill: var(--ink); font-size: 15px; font-weight: 700; letter-spacing: -.02em; transition: fill .5s; }
.title.quiet { fill: var(--soft); }
.count { fill: var(--soft); font-size: 12.5px; transition: opacity .5s; }
.count.gone { opacity: 0; }

.hub circle { fill: var(--paper); stroke: var(--ink); stroke-width: 1.8; }
.hub text { fill: var(--ink); font-size: 16px; font-weight: 800; letter-spacing: -.02em; text-anchor: middle; }
.seam, .stitch { fill: none; stroke: var(--soft); }
.stitch { stroke-width: 7; stroke-dasharray: 1.2 6; }

.sites { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; max-width: 340px; margin: 0 auto 8px; }
button { min-height: 44px; border: 0; border-radius: 8px; font: inherit; cursor: pointer; touch-action: manipulation; }
button:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
.sites button { display: flex; align-items: center; justify-content: center; gap: 5px; padding: 0; background: none; color: var(--soft); font-size: 12.5px; }
.sites button[aria-pressed='true'] { color: var(--ink); font-weight: 700; }
.sites svg { flex: none; width: 24px; height: 24px; }
.sites svg path { stroke-width: 3; }
.sites svg text { font-size: 24px; }
.mute { min-width: 230px; padding: 0 20px; background: var(--ink); color: var(--paper); font-size: 15px; font-weight: 700; transition: transform .2s; }
.mute:active { transform: scale(.98); }
.status { margin: 12px 0 0; font-size: 14px; }
.note { margin: 4px 0 0; color: var(--soft); font-size: 12.5px; }

.intro .pop { animation: pop .75s var(--ease) var(--d, 0ms) backwards; }
.intro .fade { animation: fade .7s ease-out var(--d) backwards; }
.intro .link { animation: draw .8s var(--ease) var(--d) backwards; }
.wait .pop, .wait .fade, .wait .link { animation-play-state: paused; }
@keyframes pop { from { opacity: 0; transform: scale(.6); } }
@keyframes fade { from { opacity: 0; } }
@keyframes draw { from { stroke-dashoffset: 1; } }

@container (min-width: 560px) {
  .wide { display: block; }
  .narrow { display: none; }
  figcaption strong { font-size: 19px; }
}
@media (prefers-reduced-motion: reduce) {
  .wagle * { animation: none !important; transition: none !important; }
}
</style>
