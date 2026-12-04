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
  /** 真人录音（public/audio/ 下的相对路径）；有则播放录音，不走浏览器朗读 */
  audio?: string
}

function letter(char: string, name: string): FrenchItem {
  return { char, hint: name, say: name, audio: `fr/letters/${char[0].toLowerCase()}.mp3` }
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

/** 数字 1–100：只显示数字本身，发音用录音 */
export const FRENCH_NUMBERS: FrenchItem[] = Array.from({ length: 100 }, (_, i) => {
  const n = String(i + 1)
  return { char: n, hint: '', say: n, audio: `fr/numbers/${n}.mp3` }
})

/** 「练」页随机卡片：只考字母和数字 */
export const FRENCH_CARDS: FrenchItem[] = [
  ...FRENCH_LETTERS,
  ...FRENCH_NUMBERS,
]
