<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { safeGet, safeGetJSON, safeSet, safeSetJSON } from '@/storage/safeLS'
import { LS } from '@/storage/keys'
import { playLocalAudio, speakLoopListLocal, speakLoopLocal, speakTTS, stopLoop } from '@/composables/useAudio'
import { useFrenchVoice } from '@/composables/useFrenchVoice'
import { useLang } from '@/i18n'
import { FRENCH_LETTERS, FRENCH_NUMBERS, type FrenchItem } from '@/data/french'

const { t } = useLang()
const { voice, voiceCount, nextVoice, audioFor } = useFrenchVoice()

type DeckKind = 'letters' | 'numbers'

/** 标为「记住了」的条目（按 char），存本机；字母和数字的 char 不重叠，共用一个集合 */
const known = ref(new Set<string>(safeGetJSON<string[]>(LS.FR_KNOWN, [])))
function saveKnown() {
  safeSetJSON(LS.FR_KNOWN, [...known.value])
}

/** 数字每 10 个一组：0 → 1–10，1 → 11–20 …；选的组存本机 */
const NUM_GROUP_SIZE = 10
const NUM_GROUPS = Math.ceil(FRENCH_NUMBERS.length / NUM_GROUP_SIZE)
const savedGroup = Number(safeGet(LS.FR_NUM_GROUP))
const numGroup = ref(Number.isInteger(savedGroup) && savedGroup >= 0 && savedGroup < NUM_GROUPS ? savedGroup : 0)
function groupLabel(g: number): string {
  return `${g * NUM_GROUP_SIZE + 1}–${Math.min((g + 1) * NUM_GROUP_SIZE, FRENCH_NUMBERS.length)}`
}

/** 当前练习范围：字母全部；数字只取选中的那组 */
function source(kind: DeckKind): FrenchItem[] {
  if (kind === 'letters') return FRENCH_LETTERS
  const start = numGroup.value * NUM_GROUP_SIZE
  return FRENCH_NUMBERS.slice(start, start + NUM_GROUP_SIZE)
}

/** 洗牌，跳过已记住的 */
function shuffled(kind: DeckKind): FrenchItem[] {
  const arr = source(kind).filter(it => !known.value.has(it.char))
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/** 字母和数字分开考 */
const kind = ref<DeckKind>('letters')
const deck = ref<FrenchItem[]>(shuffled(kind.value))
const index = ref(0)
/** 点过卡片后为 true：数字卡此时才显示法语写法 */
const revealed = ref(false)

const current = computed<FrenchItem | undefined>(() => deck.value[index.value])
/** 当前这组里已记住的数量 */
const knownCount = computed(() => source(kind.value).filter(it => known.value.has(it.char)).length)

function setKind(k: DeckKind) {
  if (kind.value === k) return
  kind.value = k
  deck.value = shuffled(k)
  index.value = 0
  revealed.value = false
}

function setGroup(g: number) {
  if (numGroup.value === g) return
  numGroup.value = g
  safeSet(LS.FR_NUM_GROUP, String(g))
  deck.value = shuffled(kind.value)
  index.value = 0
  revealed.value = false
}

/**
 * 循环播放，两种模式：
 * - card：卡片右上角按钮，反复播放当前这张卡；换卡时跟着换
 * - group：顶部按钮，按顺序循环播放当前范围（字母 A–Z / 选中的那组数字，如 1–10）
 * 换组 / 换声音 / 切字母数字时自动按新范围重新开始。
 */
type LoopMode = 'off' | 'card' | 'group'
const loopMode = ref<LoopMode>('off')
/** group 模式下正在播放的条目 */
const groupPlaying = ref<FrenchItem | null>(null)

/** 顶部按钮上的范围文字：字母 A–Z，数字如 1–10 */
const rangeLabel = computed(() => (kind.value === 'letters' ? 'A–Z' : groupLabel(numGroup.value)))

function startCardLoop(item: FrenchItem | undefined) {
  const audio = item && audioFor(item)
  if (audio) speakLoopLocal(item.char, audio)
  else stopLoop()
}

function startGroupLoop() {
  const items = source(kind.value).filter(it => audioFor(it))
  speakLoopListLocal(rangeLabel.value, items.map(it => audioFor(it)!), i => {
    groupPlaying.value = items[i]
  })
}

function setLoopMode(mode: LoopMode) {
  loopMode.value = mode
  groupPlaying.value = null
  if (mode === 'card') startCardLoop(current.value)
  else if (mode === 'group') startGroupLoop()
  else stopLoop()
}

function toggleCardLoop() {
  setLoopMode(loopMode.value === 'card' ? 'off' : 'card')
}

function toggleGroupLoop() {
  setLoopMode(loopMode.value === 'group' ? 'off' : 'group')
}

watch(current, () => {
  if (loopMode.value === 'card') startCardLoop(current.value)
})
watch([kind, numGroup], () => {
  if (loopMode.value === 'group') setLoopMode('group')
})
watch(voice, () => {
  if (loopMode.value !== 'off') setLoopMode(loopMode.value)
})
onBeforeUnmount(() => {
  if (loopMode.value !== 'off') stopLoop()
})

/** 点卡片：播放录音核对自己的读法；数字卡同时显示写法 */
function onCardClick() {
  revealed.value = true
  const item = current.value
  if (!item) return
  // 卡片循环中：从头再放一遍，避免和单次播放叠在一起
  if (loopMode.value === 'card') { startCardLoop(item); return }
  // 整组循环中点卡片：先停掉整组循环，再单独播这张
  if (loopMode.value === 'group') setLoopMode('off')
  const audio = audioFor(item)
  if (audio) playLocalAudio(audio)
  else speakTTS(item.say, 'fr-FR')
}

/** 记住了：从牌组移除并存本机，接着显示下一张 */
function markKnown() {
  const item = current.value
  if (!item) return
  known.value.add(item.char)
  saveKnown()
  revealed.value = false
  deck.value.splice(index.value, 1)
  if (index.value >= deck.value.length) {
    deck.value = shuffled(kind.value)
    index.value = 0
  }
}

/** 清掉当前这组的「记住了」，重新全部练 */
function resetKnown() {
  for (const it of source(kind.value)) known.value.delete(it.char)
  saveKnown()
  deck.value = shuffled(kind.value)
  index.value = 0
  revealed.value = false
}

function confirmReset() {
  if (window.confirm(t('frResetKnown') + '?')) resetKnown()
}

/** 下一张；抽完后重新洗牌 */
function next() {
  revealed.value = false
  if (index.value + 1 < deck.value.length) {
    index.value++
  } else {
    deck.value = shuffled(kind.value)
    index.value = 0
  }
}
</script>

<template>
  <div class="pt-4 mx-auto max-w-[420px]">
    <!-- 字母 / 数字 切换 + 声音切换 -->
    <div class="flex items-center gap-2 mb-4">
      <button
        v-for="k in (['letters', 'numbers'] as const)"
        :key="k"
        class="px-5 py-[7px] rounded-full text-[13px] font-medium cursor-pointer transition-all duration-300"
        :class="kind === k ? 'border-2 kana-tab-pill--active' : 'border-2 border-[var(--border)] bg-transparent theme-muted'"
        @click="setKind(k)"
      >{{ t(k === 'letters' ? 'frLetters' : 'frNumbers') }}</button>
      <button
        class="ml-auto px-3 py-1 rounded-full text-[12px] font-medium cursor-pointer transition-all duration-300 inline-flex items-center gap-1"
        :class="loopMode === 'group' ? 'border kana-tab-pill--active' : 'border border-[var(--border)] bg-transparent theme-muted'"
        :aria-pressed="loopMode === 'group'"
        :title="t('loopPlay') + ' ' + rangeLabel"
        @click="toggleGroupLoop"
      ><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 014-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 01-4 4H3"/></svg><span class="tabular-nums">{{ rangeLabel }}</span><span
        v-if="loopMode === 'group' && groupPlaying"
        class="tabular-nums"
      > · {{ groupPlaying.char.split(' ')[0] }}</span></button>
      <button
        class="px-3 py-1 rounded-full text-[12px] font-medium cursor-pointer border border-[var(--border)] bg-transparent theme-muted"
        @click="nextVoice"
      >{{ t('frVoice') }} {{ voice + 1 }}/{{ voiceCount }}</button>
    </div>

    <!-- 数字分组：每 10 个一组 -->
    <div v-if="kind === 'numbers'" class="flex flex-wrap gap-1.5 mb-4">
      <button
        v-for="g in NUM_GROUPS"
        :key="g"
        class="px-3 py-1 rounded-full text-[12px] font-medium tabular-nums cursor-pointer transition-all duration-300"
        :class="numGroup === g - 1 ? 'border-2 kana-tab-pill--active' : 'border-2 border-[var(--border)] bg-transparent theme-muted'"
        @click="setGroup(g - 1)"
      >{{ groupLabel(g - 1) }}</button>
    </div>

    <div
      v-if="!current"
      class="theme-card w-full min-h-[260px] p-6 flex flex-col items-center justify-center gap-4"
    >
      <span class="text-xl font-semibold">{{ t('frAllKnown') }}</span>
      <button
        type="button"
        class="px-6 py-2 rounded-full text-white text-sm font-semibold cursor-pointer btn-grad-primary btn-grad-primary--borderless"
        @click="resetKnown"
      >{{ t('frResetKnown') }}</button>
    </div>

    <div v-else class="relative">
      <button
        type="button"
        class="theme-card w-full min-h-[260px] p-6 flex flex-col items-center justify-center cursor-pointer transition-all duration-150 active:scale-[0.99]"
        @click="onCardClick"
      >
        <span class="text-6xl font-bold text-center leading-tight">{{ current.char }}</span>
        <span
          v-if="revealed && current.word"
          class="mt-4 text-xl text-center"
          style="color: var(--primary)"
        >{{ current.word }}</span>
      </button>
      <!-- 卡片右上角：循环播放这一张 -->
      <button
        type="button"
        class="absolute top-3 right-3 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-all duration-300"
        :class="loopMode === 'card' ? 'border-2 kana-tab-pill--active' : 'border-2 border-[var(--border)] bg-transparent theme-muted'"
        :aria-pressed="loopMode === 'card'"
        :aria-label="t('loopPlay')"
        :title="t('loopPlay')"
        @click="toggleCardLoop"
      ><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 014-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 01-4 4H3"/><path d="M11 10h1v4"/></svg></button>
    </div>

    <div v-if="current" class="mt-4 flex items-center gap-2">
      <span class="text-[13px] tabular-nums theme-muted">{{ index + 1 }} / {{ deck.length }}</span>
      <button
        v-if="knownCount"
        type="button"
        class="text-[12px] theme-muted underline underline-offset-2 cursor-pointer bg-transparent border-0"
        :title="t('frResetKnown')"
        @click="confirmReset"
      >{{ t('frKnownCount', { n: knownCount }) }} ↺</button>
      <button
        type="button"
        class="ml-auto px-4 py-2 rounded-full text-sm font-medium cursor-pointer border-2 border-[var(--border)] bg-transparent"
        @click="markKnown"
      >{{ t('frKnown') }}</button>
      <button
        type="button"
        class="px-6 py-2 rounded-full text-white text-sm font-semibold cursor-pointer btn-grad-primary btn-grad-primary--borderless"
        @click="next"
      >{{ t('next') }}</button>
    </div>
  </div>
</template>
