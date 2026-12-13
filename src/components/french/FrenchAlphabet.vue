<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { playLocalAudio, speakLoopListLocal, speakTTS, stopLoop } from '@/composables/useAudio'
import { useFrenchVoice } from '@/composables/useFrenchVoice'
import { useLang } from '@/i18n'
import { FRENCH_LETTERS, FRENCH_ACCENTS, FRENCH_NUMBERS, FRENCH_RULES, type FrenchItem } from '@/data/french'

const { t } = useLang()
const { voice, voiceCount, nextVoice, audioFor } = useFrenchVoice()

const tab = ref<'letters' | 'numbers' | 'rules'>('letters')
const activeChar = ref('')

/**
 * 多选循环：打开「多选」后，点方格是选中 / 取消（不发音）；
 * 「循环 n 个」按表格顺序循环播放选中的。只有带录音的条目能选（变音符号用浏览器朗读，不参与）。
 * 循环中改选择或换声音会按新的选择重新开始；关多选、切页签、离开页面时停止。
 */
const selectMode = ref(false)
const selected = ref(new Set<string>())
const loopingSel = ref(false)

/** 当前页签里可多选的条目（按表格顺序） */
const selectable = computed<FrenchItem[]>(() =>
  (tab.value === 'letters' ? FRENCH_LETTERS : tab.value === 'numbers' ? FRENCH_NUMBERS : []).filter(it => audioFor(it)),
)
const selectedItems = computed(() => selectable.value.filter(it => selected.value.has(it.char)))

function canSelect(item: FrenchItem): boolean {
  return selectMode.value && !!audioFor(item) && tab.value !== 'rules'
}

function startSelLoop() {
  const items = selectedItems.value
  if (!items.length) { stopSelLoop(); return }
  loopingSel.value = true
  const label = items.map(it => it.char).join(' ')
  speakLoopListLocal(label, items.map(it => audioFor(it)!), i => { activeChar.value = items[i]?.char ?? '' })
}

function stopSelLoop() {
  if (loopingSel.value) stopLoop()
  loopingSel.value = false
  activeChar.value = ''
}

function toggleSelLoop() {
  if (loopingSel.value) stopSelLoop()
  else startSelLoop()
}

function toggleSelectMode() {
  selectMode.value = !selectMode.value
  if (!selectMode.value) stopSelLoop()
}

function clearSelection() {
  selected.value = new Set()
  stopSelLoop()
}

function toggleSelected(item: FrenchItem) {
  const next = new Set(selected.value)
  if (next.has(item.char)) next.delete(item.char)
  else next.add(item.char)
  selected.value = next
  if (loopingSel.value) startSelLoop()
}

function onCell(item: FrenchItem) {
  if (selectMode.value) {
    if (canSelect(item)) toggleSelected(item)
    return
  }
  play(item)
}

watch(tab, () => {
  stopSelLoop()
  selected.value = new Set()
  if (tab.value === 'rules') selectMode.value = false
})
watch(voice, () => { if (loopingSel.value) startSelLoop() })
onBeforeUnmount(stopSelLoop)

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
    <div v-if="tab !== 'rules'" class="flex items-center gap-2 mb-2">
      <!-- 多选 → 循环播放选中的 -->
      <button
        class="px-3 py-1 rounded-full text-[12px] font-medium cursor-pointer transition-all duration-300"
        :class="selectMode ? 'border kana-tab-pill--active' : 'border border-[var(--border)] bg-transparent theme-muted'"
        :aria-pressed="selectMode"
        @click="toggleSelectMode"
      >{{ t('frMultiSelect') }}</button>
      <template v-if="selectMode">
        <button
          class="px-3 py-1 rounded-full text-[12px] font-medium transition-all duration-300 inline-flex items-center gap-1"
          :class="[
            loopingSel ? 'border kana-tab-pill--active' : 'border border-[var(--border)] bg-transparent theme-muted',
            selectedItems.length ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed',
          ]"
          :disabled="!selectedItems.length"
          :aria-pressed="loopingSel"
          @click="toggleSelLoop"
        ><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 014-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 01-4 4H3"/></svg>{{ t('frLoopSelected', { n: selectedItems.length }) }}</button>
        <button
          v-if="selectedItems.length"
          class="px-2 py-1 text-[12px] theme-muted underline underline-offset-2 cursor-pointer bg-transparent border-0"
          @click="clearSelection"
        >{{ t('frClearSelection') }}</button>
      </template>
      <button
        class="ml-auto px-3 py-1 rounded-full text-[12px] font-medium cursor-pointer border border-[var(--border)] bg-transparent theme-muted"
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
          class="relative aspect-square rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all duration-150 active:scale-95"
          :class="[
            activeChar === item.char
              ? 'btn-grad-primary btn-grad-primary--borderless text-white shadow-md'
              : 'kana-cell theme-text',
            selectMode && selected.has(item.char) && activeChar !== item.char ? 'ring-2 ring-[var(--primary)]' : '',
            selectMode && !canSelect(item) ? 'opacity-35 cursor-not-allowed' : '',
          ]"
          :aria-pressed="selectMode ? selected.has(item.char) : undefined"
          @click="onCell(item)"
        >
          <span
            v-if="selectMode && selected.has(item.char)"
            class="absolute top-1 right-1.5 text-[11px] font-bold leading-none"
            :class="activeChar === item.char ? 'text-white' : ''"
            :style="activeChar === item.char ? '' : 'color: var(--primary)'"
          >✓</span>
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
        class="relative aspect-square rounded-xl px-1 flex flex-col items-center justify-center cursor-pointer transition-all duration-150 active:scale-95"
        :class="[
          activeChar === item.char
            ? 'btn-grad-primary btn-grad-primary--borderless text-white shadow-md'
            : 'kana-cell theme-text',
          selectMode && selected.has(item.char) && activeChar !== item.char ? 'ring-2 ring-[var(--primary)]' : '',
          selectMode && !canSelect(item) ? 'opacity-35 cursor-not-allowed' : '',
        ]"
        :aria-pressed="selectMode ? selected.has(item.char) : undefined"
        @click="onCell(item)"
      >
        <span
          v-if="selectMode && selected.has(item.char)"
          class="absolute top-1 right-1.5 text-[11px] font-bold leading-none"
          :class="activeChar === item.char ? 'text-white' : ''"
          :style="activeChar === item.char ? '' : 'color: var(--primary)'"
        >✓</span>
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
