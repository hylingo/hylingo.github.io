<script setup lang="ts">
import { computed, ref } from 'vue'
import { playLocalAudio, speakTTS } from '@/composables/useAudio'
import { useLang } from '@/i18n'
import { FRENCH_CARDS, type FrenchItem } from '@/data/french'

const { t } = useLang()

function shuffled(): FrenchItem[] {
  const arr = [...FRENCH_CARDS]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

const deck = ref<FrenchItem[]>(shuffled())
const index = ref(0)

const current = computed(() => deck.value[index.value])

/** 点卡片：播放录音核对自己的读法；卡片上只显示字母 / 数字 */
function onCardClick() {
  const item = current.value
  if (item.audio) playLocalAudio(item.audio)
  else speakTTS(item.say, 'fr-FR')
}

/** 下一张；抽完后重新洗牌 */
function next() {
  if (index.value + 1 < deck.value.length) {
    index.value++
  } else {
    deck.value = shuffled()
    index.value = 0
  }
}
</script>

<template>
  <div class="pt-4 mx-auto max-w-[420px]">
    <button
      type="button"
      class="theme-card w-full min-h-[260px] p-6 flex flex-col items-center justify-center cursor-pointer transition-all duration-150 active:scale-[0.99]"
      @click="onCardClick"
    >
      <span class="text-6xl font-bold text-center leading-tight">{{ current.char }}</span>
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
