import { ref } from 'vue'
import { safeGet, safeSet } from '@/storage/safeLS'
import { LS } from '@/storage/keys'
import { FRENCH_VOICE_COUNT, type FrenchItem } from '@/data/french'

/** 当前选用的声音序号（0 起），「听」页与「练」页共用，存本机 */
const saved = Number(safeGet(LS.FR_VOICE))
const voice = ref(Number.isInteger(saved) && saved >= 0 && saved < FRENCH_VOICE_COUNT ? saved : 0)

export function useFrenchVoice() {
  /** 切到下一种声音，到头回到第一种 */
  function nextVoice() {
    voice.value = (voice.value + 1) % FRENCH_VOICE_COUNT
    safeSet(LS.FR_VOICE, String(voice.value))
  }

  /** 该条目在当前声音下的录音；这种声音没录这一条时退回声音 1；没有录音返回 undefined */
  function audioFor(item: FrenchItem): string | undefined {
    return item.audio?.[voice.value] ?? item.audio?.[0]
  }

  return { voice, voiceCount: FRENCH_VOICE_COUNT, nextVoice, audioFor }
}
