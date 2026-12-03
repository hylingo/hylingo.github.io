<script setup lang="ts">
import { computed, ref } from 'vue'
import { speakTTS } from '@/composables/useAudio'
import { useLang } from '@/i18n'
import { FRENCH_ALL, type FrenchItem } from '@/data/french'

const { t } = useLang()

function shuffled(): FrenchItem[] {
  const arr = [...FRENCH_ALL]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

const deck = ref<FrenchItem[]>(shuffled())
const index = ref(0)
const revealed = ref(false)

const current = computed(() => deck.value[index.value])

/** 点卡片：未翻开则翻开并朗读；已翻开则再读一遍 */
function onCardClick() {
  revealed.value = true
  speakTTS(current.value.say, 'fr-FR')
}

/** 下一张；抽完后重新洗牌 */
function next() {
  revealed.value = false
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
      <span class="text-4xl font-bold text-center leading-tight">{{ current.char }}</span>
      <template v-if="revealed">
        <span class="mt-4 text-xl" style="color: var(--primary)">{{ current.hint }}</span>
        <span v-if="current.example" class="mt-2 text-lg">{{ current.example }}</span>
      </template>
      <span v-else class="mt-4 text-[13px] theme-muted">{{ t('showAnswer') }}</span>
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
