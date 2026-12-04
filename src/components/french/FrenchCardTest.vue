<script setup lang="ts">
import { computed, ref } from 'vue'
import { playLocalAudio, speakTTS } from '@/composables/useAudio'
import { useFrenchVoice } from '@/composables/useFrenchVoice'
import { useLang } from '@/i18n'
import { FRENCH_LETTERS, FRENCH_NUMBERS, type FrenchItem } from '@/data/french'

const { t } = useLang()
const { voice, voiceCount, nextVoice, audioFor } = useFrenchVoice()

type DeckKind = 'letters' | 'numbers'

function shuffled(kind: DeckKind): FrenchItem[] {
  const arr = [...(kind === 'letters' ? FRENCH_LETTERS : FRENCH_NUMBERS)]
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

const current = computed(() => deck.value[index.value])

function setKind(k: DeckKind) {
  if (kind.value === k) return
  kind.value = k
  deck.value = shuffled(k)
  index.value = 0
  revealed.value = false
}

/** 点卡片：播放录音核对自己的读法；数字卡同时显示写法 */
function onCardClick() {
  revealed.value = true
  const item = current.value
  const audio = audioFor(item)
  if (audio) playLocalAudio(audio)
  else speakTTS(item.say, 'fr-FR')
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
        class="ml-auto px-3 py-1 rounded-full text-[12px] font-medium cursor-pointer border border-[var(--border)] bg-transparent theme-muted"
        @click="nextVoice"
      >{{ t('frVoice') }} {{ voice + 1 }}/{{ voiceCount }}</button>
    </div>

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

    <div class="mt-4 flex items-center justify-between">
      <span class="text-[13px] tabular-nums theme-muted">{{ index + 1 }} / {{ deck.length }}</span>
      <button
        type="button"
        class="px-6 py-2 rounded-full text-white text-sm font-semibold cursor-pointer btn-grad-primary btn-grad-primary--borderless"
        @click="next"
      >{{ t('next') }}</button>
    </div>
  </div>
</template>
