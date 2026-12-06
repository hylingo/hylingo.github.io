import { ref } from 'vue'
import { recordListenTime } from './useStats'
import { getGapWavUri } from '@/utils/silentWavGap'
import { safeGet } from '@/storage/safeLS'
import { LS } from '@/storage/keys'

// Single persistent Audio element — essential on iOS to avoid exhausting audio channels
const audioEl = new Audio()
audioEl.setAttribute('playsinline', '')

function audioPath(fn: string): string {
  return `https://pub-b85a5fcff7574f24b2a311a6506ec730.r2.dev/${fn}`
}

export { audioEl, audioPath }

/**
 * 主轨播放：测页用过麦克风后，部分移动浏览器需 load + 重试 play 才能恢复。
 * onBothFailed：两次 play 均失败时回调（如列表循环里跳过当前条）。
 */
export function playMainTrack(src: string, onBothFailed?: () => void): void {
  audioEl.pause()
  audioEl.src = src
  try {
    audioEl.load()
  } catch {
    /* ignore */
  }
  const fail = onBothFailed ?? (() => {})
  void audioEl.play().catch(() => {
    void audioEl.play().catch(() => fail())
  })
}

/** 无音频文件时的浏览器朗读兜底；未指定 lang 时按当前学习语言（法语 fr-FR，其余沿用 ja-JP） */
export function speakTTS(text: string, lang?: string) {
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang ?? (safeGet(LS.STUDY_LANG) === 'fr' ? 'fr-FR' : 'ja-JP')
  u.rate = 0.8
  speechSynthesis.speak(u)
}

export function speak(word: string, audio?: string) {
  if (!audio) { speakTTS(word); return }
  audioEl.onended = null
  playMainTrack(audioPath(audio))
}

/**
 * 单次直接播放：用独立 Audio，不共享 audioEl，不触发 MediaSession／灵动岛。
 * 练习卡片点击这种短促播放走这条路径即可。
 */
let simpleAudio: HTMLAudioElement | null = null
function playSimple(src: string, onDuration?: (d: number) => void) {
  if (simpleAudio) { simpleAudio.pause(); simpleAudio.src = '' }
  const a = new Audio(src)
  a.setAttribute('playsinline', '')
  // 非标准属性，部分 WebKit 支持，用来劝退 Now Playing 出现
  ;(a as any).disableRemotePlayback = true
  a.preload = 'auto'
  simpleAudio = a
  a.onended = () => { if (onDuration) onDuration(a.duration) }
  void a.play().catch(() => {})
}

/** 仅播词条主音频 */
export function speakWithExample(word: string, audio?: string) {
  if (!audio) { speakTTS(word); return }
  playSimple(audioPath(audio), (d) => recordListenTime(d))
}

/** 播放随站点发布的本地录音（public/audio/ 下的相对路径），如法语字母、数字 */
export function playLocalAudio(path: string) {
  playSimple(`${import.meta.env.BASE_URL}audio/${path}`)
}

/** 播放例句音频（单次） */
export function playExampleAudio(audioFile: string) {
  audioEl.onended = () => {
    recordListenTime(audioEl.duration)
    audioEl.onended = null
  }
  playMainTrack(audioPath(audioFile))
}

export const looping = ref(false)
export const loopingWord = ref('')

/** 与列表循环相同：锁屏时节流 setTimeout，用静音间隙 + 保活 */
let practiceLoopSession = 0
let practiceGapAudio: HTMLAudioElement | null = null
let practiceSilentAudio: HTMLAudioElement | null = null

/** 停掉进行中的间隙音；元素本身保留复用（锁屏后新建的 Audio 在 iOS 上可能 play 不出来） */
function clearPracticeGap() {
  if (!practiceGapAudio) return
  practiceGapAudio.onended = null
  practiceGapAudio.pause()
}

/**
 * 在用户点击（手势）里调用：先建好间隙音元素并播一小段静音「解锁」，
 * 锁屏后再用它播间隙才不会被 iOS 拦下。
 */
function primePracticeGap() {
  if (!practiceGapAudio) {
    practiceGapAudio = new Audio()
    practiceGapAudio.setAttribute('playsinline', '')
  }
  practiceGapAudio.onended = null
  practiceGapAudio.src = getGapWavUri(50)
  practiceGapAudio.play().catch(() => {})
}

function startPracticeKeepAlive() {
  if (practiceSilentAudio) {
    if (practiceSilentAudio.paused) practiceSilentAudio.play().catch(() => {})
    return
  }
  // 与列表循环一致用 2 秒静音：太短的循环 data-URI 在 iOS 后台几分钟后会被丢掉
  practiceSilentAudio = new Audio(getGapWavUri(2000))
  practiceSilentAudio.loop = true
  practiceSilentAudio.volume = 0.01
  practiceSilentAudio.play().catch(() => {})
}

function stopPracticeKeepAlive() {
  if (!practiceSilentAudio) return
  practiceSilentAudio.pause()
  practiceSilentAudio.src = ''
  practiceSilentAudio = null
}

function schedulePracticeGap(delayMs: number, session: number, action: () => void) {
  if (session !== practiceLoopSession) return
  if (!looping.value) return
  if (delayMs <= 0) {
    action()
    return
  }
  if (!practiceGapAudio) practiceGapAudio = new Audio()
  const gap = practiceGapAudio
  gap.onended = () => {
    if (session !== practiceLoopSession) return
    if (!looping.value) return
    action()
  }
  gap.src = getGapWavUri(delayMs)
  gap.play().catch(() => {
    if (session !== practiceLoopSession) return
    if (!looping.value) return
    action()
  })
}

export function speakLoop(word: string, audio?: string) {
  loopSrc(word, audio ? audioPath(audio) : undefined)
}

/** 循环播放本地音频（public/audio/ 下的相对路径），如法语字母 / 数字录音 */
export function speakLoopLocal(word: string, path: string) {
  loopSrcs(word, [`${import.meta.env.BASE_URL}audio/${path}`])
}

/**
 * 按顺序循环播放一组本地音频（如法语数字 1–10），放完最后一条回到第一条。
 * onIndex：每开始播放一条时回调其下标，用于界面显示当前播到哪。
 */
export function speakLoopListLocal(word: string, paths: string[], onIndex?: (i: number) => void) {
  loopSrcs(word, paths.map(p => `${import.meta.env.BASE_URL}audio/${p}`), onIndex)
}

function loopSrc(word: string, src?: string) {
  loopSrcs(word, src ? [src] : [])
}

/** 锁屏界面显示当前播放的内容，并告诉系统「正在播放」，有助于 iOS 后台继续放 */
function setPracticeMediaSession(title: string) {
  if (!('mediaSession' in navigator)) return
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title,
      album: 'HyLingo',
      artwork: [{ src: 'cover.jpg', sizes: '1024x1024', type: 'image/jpeg' }],
    })
    navigator.mediaSession.playbackState = 'playing'
  } catch {
    /* ignore */
  }
}

/** 循环卡住时（锁屏回来发现主轨已放完、间隙音也没在放）用来手动推进 */
let practiceAdvance: (() => void) | null = null

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !looping.value) return
    if (practiceSilentAudio?.paused) practiceSilentAudio.play().catch(() => {})
    const gapIdle = !practiceGapAudio || practiceGapAudio.paused
    if (audioEl.paused && !audioEl.ended && audioEl.currentTime > 0) {
      audioEl.play().catch(() => {})
    } else if (audioEl.paused && gapIdle) {
      practiceAdvance?.()
    }
  })
}

function loopSrcs(word: string, srcs: string[], onIndex?: (i: number) => void) {
  clearPracticeGap()
  practiceLoopSession++
  const session = practiceLoopSession
  looping.value = true
  loopingWord.value = word
  // 这里通常在点击里执行：顺手解锁间隙音和保活音，锁屏后才能继续
  primePracticeGap()
  startPracticeKeepAlive()
  let i = 0
  practiceAdvance = () => playOnce()
  function playOnce() {
    if (session !== practiceLoopSession) return
    if (!looping.value) return
    if (!srcs.length) {
      looping.value = false
      stopPracticeKeepAlive()
      return
    }
    const idx = i
    i = (i + 1) % srcs.length
    onIndex?.(idx)
    setPracticeMediaSession(srcs.length > 1 ? `${word} · ${idx + 1}/${srcs.length}` : word)
    audioEl.onended = () => {
      recordListenTime(audioEl.duration)
      if (session !== practiceLoopSession) return
      if (!looping.value) return
      schedulePracticeGap(800, session, playOnce)
    }
    // 某条加载失败时跳到下一条，不让整个循环卡住
    playMainTrack(srcs[idx], () => schedulePracticeGap(800, session, playOnce))
  }
  playOnce()
}

export function stopLoop() {
  practiceLoopSession++
  practiceAdvance = null
  if (looping.value && 'mediaSession' in navigator) navigator.mediaSession.playbackState = 'none'
  looping.value = false
  loopingWord.value = ''
  clearPracticeGap()
  audioEl.onended = null
  audioEl.pause()
  stopPracticeKeepAlive()
  try {
    audioEl.currentTime = 0
  } catch {
    /* ignore */
  }
}


export function pause() {
  audioEl.pause()
}

export function resume() {
  audioEl.play().catch(() => {})
}

export function useAudio() {
  return {
    audioEl,
    speak,
    speakWithExample,
    speakLoop,
    stopLoop,
    looping,
    pause,
    resume,
  }
}
