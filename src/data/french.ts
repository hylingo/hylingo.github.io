/**
 * 法语静态数据：26 字母 + 数字 1–100 + 变音符号 + 拼读规则。
 * 只用于「听」页表格与「练」页随机卡片，不参与 SRS / 云同步。
 */

export interface FrenchItem {
  /** 卡片 / 格子上显示的字母或组合 */
  char: string
  /** 读音提示：字母为法语读音名，其余为 IPA */
  hint: string
  /** 例词（字母没有） */
  example?: string
  /** 交给浏览器朗读的文本：字母读名称，其余读例词 */
  say: string
  /** 数字的法语写法，如 21 → vingt et un（只有数字有） */
  word?: string
  /** 真人录音（public/audio/ 下的相对路径），按声音序号排列；有则播放录音，不走浏览器朗读 */
  audio?: string[]
}

/** 录音的声音数量：字母 3 种都有；数字 1–100 只有声音 1，1–20 有声音 2，1–10 有声音 3 */
export const FRENCH_VOICE_COUNT = 3

function letter(char: string, name: string): FrenchItem {
  const file = `${char[0].toLowerCase()}.mp3`
  return { char, hint: name, say: name, audio: [1, 2, 3].map(v => `fr/letters/${v}/${file}`) }
}

function sound(char: string, ipa: string, example: string): FrenchItem {
  return { char, hint: ipa, example, say: example }
}

export const FRENCH_LETTERS: FrenchItem[] = [
  letter('A a', 'a'),
  letter('B b', 'bé'),
  letter('C c', 'cé'),
  letter('D d', 'dé'),
  letter('E e', 'e'),
  letter('F f', 'effe'),
  letter('G g', 'gé'),
  letter('H h', 'hache'),
  letter('I i', 'i'),
  letter('J j', 'ji'),
  letter('K k', 'ka'),
  letter('L l', 'elle'),
  letter('M m', 'emme'),
  letter('N n', 'enne'),
  letter('O o', 'o'),
  letter('P p', 'pé'),
  letter('Q q', 'ku'),
  letter('R r', 'erre'),
  letter('S s', 'esse'),
  letter('T t', 'té'),
  letter('U u', 'u'),
  letter('V v', 'vé'),
  letter('W w', 'double vé'),
  letter('X x', 'ixe'),
  letter('Y y', 'i grec'),
  letter('Z z', 'zède'),
]

export const FRENCH_ACCENTS: FrenchItem[] = [
  sound('é', '[e]', 'été'),
  sound('è', '[ɛ]', 'père'),
  sound('ê', '[ɛ]', 'fête'),
  sound('ë', '[ɛ]', 'Noël'),
  sound('à', '[a]', 'voilà'),
  sound('â', '[ɑ]', 'pâte'),
  sound('î', '[i]', 'île'),
  sound('ï', '[i]', 'naïf'),
  sound('ô', '[o]', 'hôtel'),
  sound('ù', '[u]', 'où'),
  sound('û', '[y]', 'sûr'),
  sound('ç', '[s]', 'garçon'),
  sound('œ', '[œ]', 'sœur'),
]

export const FRENCH_RULES: FrenchItem[] = [
  sound('ou', '[u]', 'vous'),
  sound('oi', '[wa]', 'moi'),
  sound('au / eau', '[o]', 'beau'),
  sound('ai / ei', '[ɛ]', 'maison'),
  sound('eu / œu', '[ø]', 'deux'),
  sound('ui', '[ɥi]', 'nuit'),
  sound('an / en', '[ɑ̃]', 'enfant'),
  sound('on', '[ɔ̃]', 'bonjour'),
  sound('in / ain / ein', '[ɛ̃]', 'pain'),
  sound('un', '[œ̃]', 'lundi'),
  sound('oin', '[wɛ̃]', 'loin'),
  sound('ch', '[ʃ]', 'chat'),
  sound('gn', '[ɲ]', 'montagne'),
  sound('ph', '[f]', 'photo'),
  sound('qu', '[k]', 'quatre'),
  sound('ill', '[j]', 'fille'),
  sound('tion', '[sjɔ̃]', 'nation'),
  sound('c + e, i, y', '[s]', 'merci'),
  sound('c + a, o, u', '[k]', 'café'),
  sound('g + e, i, y', '[ʒ]', 'rouge'),
  sound('g + a, o, u', '[g]', 'gare'),
  sound('s (voyelle + s + voyelle)', '[z]', 'rose'),
  sound('-er / -ez', '[e]', 'parler'),
  sound('h', '∅', 'homme'),
  sound('-e', '∅', 'table'),
  sound('-d / -s / -t / -x', '∅', 'petit'),
]

const FR_UNITS = [
  '', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix',
  'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf',
]
const FR_TENS: Record<number, string> = {
  20: 'vingt', 30: 'trente', 40: 'quarante', 50: 'cinquante', 60: 'soixante',
}

/** 1–100 的法语写法（法国本土说法：soixante-dix、quatre-vingts） */
export function frenchNumberWord(n: number): string {
  if (n === 100) return 'cent'
  if (n < 20) return FR_UNITS[n]
  if (n < 70) {
    const tens = FR_TENS[Math.floor(n / 10) * 10]
    const unit = n % 10
    if (unit === 0) return tens
    return unit === 1 ? `${tens} et un` : `${tens}-${FR_UNITS[unit]}`
  }
  if (n < 80) return n === 71 ? 'soixante et onze' : `soixante-${FR_UNITS[n - 60]}`
  if (n === 80) return 'quatre-vingts'
  return `quatre-vingt-${FR_UNITS[n - 80]}`
}

/** 数字 1–100：发音用录音，写法由 frenchNumberWord 生成 */
export const FRENCH_NUMBERS: FrenchItem[] = Array.from({ length: 100 }, (_, i) => {
  const n = i + 1
  const voices = n <= 10 ? [1, 2, 3] : n <= 20 ? [1, 2] : [1]
  const word = frenchNumberWord(n)
  return { char: String(n), hint: '', word, say: word, audio: voices.map(v => `fr/numbers/${v}/${n}.mp3`) }
})
