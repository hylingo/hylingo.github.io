<script setup lang="ts">
import { ref } from 'vue'
import { playLocalAudio, speakTTS } from '@/composables/useAudio'
import { useFrenchVoice } from '@/composables/useFrenchVoice'
import { useLang } from '@/i18n'
import { FRENCH_LETTERS, FRENCH_ACCENTS, FRENCH_NUMBERS, FRENCH_RULES, type FrenchItem } from '@/data/french'

const { t } = useLang()
const { voice, voiceCount, nextVoice, audioFor } = useFrenchVoice()

const tab = ref<'letters' | 'numbers' | 'rules'>('letters')
const activeChar = ref('')

function play(item: FrenchItem) {
  activeChar.value = item.char
  const audio = audioFor(item)
  if (audio) playLocalAudio(audio)
  else speakTTS(item.say, 'fr-FR')
  setTimeout(() => { activeChar.value = '' }, 800)
}
</script>

<template>
  <div class="px-4 pt-2 pb-5 md:px-10 md:max-w-[600px]">
    <!-- 字母 / 拼读 切换 -->
    <div class="flex justify-center gap-2 mb-4">
      <button
        class="px-5 py-[7px] rounded-full text-[13px] font-medium cursor-pointer transition-all duration-300"
        :class="tab === 'letters' ? 'border-2 kana-tab-pill--active' : 'border-2 border-[var(--border)] bg-transparent theme-muted'"
        @click="tab = 'letters'"
      >{{ t('frLetters') }}</button>
      <button
        class="px-5 py-[7px] rounded-full text-[13px] font-medium cursor-pointer transition-all duration-300"
        :class="tab === 'numbers' ? 'border-2 kana-tab-pill--active' : 'border-2 border-[var(--border)] bg-transparent theme-muted'"
        @click="tab = 'numbers'"
      >{{ t('frNumbers') }}</button>
      <button
        class="px-5 py-[7px] rounded-full text-[13px] font-medium cursor-pointer transition-all duration-300"
        :class="tab === 'rules' ? 'border-2 kana-tab-pill--active' : 'border-2 border-[var(--border)] bg-transparent theme-muted'"
        @click="tab = 'rules'"
      >{{ t('frRules') }}</button>
    </div>

    <!-- 切换录音的声音（字母、数字用录音；拼读用浏览器朗读，不显示） -->
    <div v-if="tab !== 'rules'" class="flex justify-end mb-2">
      <button
        class="px-3 py-1 rounded-full text-[12px] font-medium cursor-pointer border border-[var(--border)] bg-transparent theme-muted"
        @click="nextVoice"
      >{{ t('frVoice') }} {{ voice + 1 }}/{{ voiceCount }}</button>
    </div>

    <!-- 字母 + 变音符号 -->
    <template v-if="tab === 'letters'">
      <div
        v-for="(group, gi) in [FRENCH_LETTERS, FRENCH_ACCENTS]"
        :key="gi"
        class="grid grid-cols-5 gap-1"
        :class="gi > 0 ? 'mt-4' : ''"
      >
        <button
          v-for="item in group"
          :key="item.char"
          class="aspect-square rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all duration-150 active:scale-95"
          :class="activeChar === item.char
            ? 'btn-grad-primary btn-grad-primary--borderless text-white shadow-md'
            : 'kana-cell theme-text'"
          @click="play(item)"
        >
          <span class="text-xl font-bold leading-none">{{ item.char }}</span>
          <span
            class="text-[11px] mt-1"
            :class="activeChar === item.char ? 'text-white/85' : ''"
            :style="activeChar === item.char ? '' : 'color: var(--primary)'"
          >{{ item.hint }}</span>
        </button>
      </div>
    </template>

    <!-- 数字 1–100：和字母一样的方格（4 列，长写法如 quatre-vingt-dix-neuf 放得下）-->
    <div v-else-if="tab === 'numbers'" class="grid grid-cols-4 gap-1">
      <button
        v-for="item in FRENCH_NUMBERS"
        :key="item.char"
        class="aspect-square rounded-xl px-1 flex flex-col items-center justify-center cursor-pointer transition-all duration-150 active:scale-95"
        :class="activeChar === item.char
          ? 'btn-grad-primary btn-grad-primary--borderless text-white shadow-md'
          : 'kana-cell theme-text'"
        @click="play(item)"
      >
        <span class="text-xl font-bold leading-none tabular-nums">{{ item.char }}</span>
        <span
          class="text-[11px] leading-tight mt-1 text-center"
          :class="activeChar === item.char ? 'text-white/85' : ''"
          :style="activeChar === item.char ? '' : 'color: var(--primary)'"
        >{{ item.word }}</span>
      </button>
    </div>

    <!-- 拼读规则 -->
    <div v-else class="space-y-1">
      <button
        v-for="item in FRENCH_RULES"
        :key="item.char"
        class="w-full rounded-xl px-4 py-3 flex items-center gap-3 text-left cursor-pointer transition-all duration-150 active:scale-[0.99]"
        :class="activeChar === item.char
          ? 'btn-grad-primary btn-grad-primary--borderless text-white shadow-md'
          : 'kana-cell theme-text'"
        @click="play(item)"
      >
        <span class="flex-1 min-w-0 text-base font-bold">{{ item.char }}</span>
        <span
          class="w-14 shrink-0 text-[13px]"
          :class="activeChar === item.char ? 'text-white/85' : ''"
          :style="activeChar === item.char ? '' : 'color: var(--primary)'"
        >{{ item.hint }}</span>
        <span class="w-20 shrink-0 text-[14px] text-right">{{ item.example }}</span>
      </button>
    </div>
  </div>
</template>
