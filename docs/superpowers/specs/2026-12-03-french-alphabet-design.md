# 法语（字母 + 拼读 + 随机卡片测试）设计

## 目的

新增第三门学习语言：法语。范围刻意很小——只学字母和拼读规则，并能用随机卡片自测。
不做文章、对话、单词表。

## 目标 / 非目标

- 目标
  - 「听」页：法语字母表（26 字母 + 变音符号）与拼读规则（字母组合 → 发音）两张表，点击发音。
  - 「练」页：随机卡片测试，从上述全部条目中随机抽。
  - 在「我的」页学习语言切换里加入 FR。
- 非目标
  - 不做法语文章 / 对话 / 单词 / 语法。
  - 卡片测试不接入 SRS、掌握度、收藏、语音识别评分。
  - 法语进度不做 Firebase 云同步。
  - 不生成 / 上传法语音频文件。

## 方案对比

- **A. 独立的法语组件（选定）**：新增静态数据 + 两个小组件，`App.vue` 按 `studyLang === 'fr'` 分支渲染。
  不碰现有练习 / 同步管线。改动小、风险低，符合「信息不要太多」。
- B. 把法语条目塞进现有 `DataItem` + `useQuiz` + `PracticePanel` 管线：可复用 SRS 和录音评分，
  但 `PracticePanel` 的评分是日语专用（`jpSpeechMatch`），Firebase 桶只认 `ja`/`en`，
  需要改同步结构和大量分支。对这个范围来说过重。
- C. 不新增语言，只在日语下加一个「法语」分类 tab：最省事，但语义错乱（法语挂在日语下面），不采用。

## 设计

### 数据 `src/data/french.ts`

静态数组，三组：

- `letters`：26 个字母，字段 `{ char, name }`（如 `a / a`、`b / bé`、`w / double vé`）。
- `accents`：`é è ê ë à â ù û î ï ô ç œ`，字段 `{ char, ipa, example }`。
- `rules`：约 20 条拼读规则，字段 `{ char, ipa, example }`，包括：
  `ou, oi, au/eau, ai/ei, eu/œu, an/en, on, in/ain, un, ch, gn, ph, qu, ill, tion, h(不发音), 词尾辅音不发音,
  c(软/硬), g(软/硬), s(元音间)`。

### 路由与语言

- `StudyLang` 增加 `'fr'`；路由 `:lang(ja|en|fr)`；法语唯一分类 `alphabet`，即 `/fr/alphabet`、`/fr/alphabet/practice`。
- `switchStudyLang`：切到 `fr` 时 cat 固定为 `alphabet`；从 `fr` 切走时 cat 落到 `articles`。
- `fr` 下 `loadData` 不发请求（无词库 / 文章）。
- Firebase 同步类型保持只含 `ja`/`en`（新增 `SyncedLang` 类型或等价处理），`fr` 不进云端结构。

### 界面

- 「听」页 `FrenchAlphabet.vue`：沿用 `KanaGrid` 的样式与交互，顶部两个 pill：「字母」/「拼读」。
  - 字母：5 列网格，大字 + 小字读音名；变音符号接在后面。
  - 拼读：每行一条——组合、IPA、例词；点击读例词。
- 「练」页 `FrenchCardTest.vue`：
  - 把全部条目洗牌；卡片只显示字母 / 组合。
  - 点卡片（或「看答案」）→ 显示读音名 / IPA + 例词，并播放发音。
  - 「下一个」→ 下一张；显示进度 `3 / 59`；抽完自动重新洗牌。
- 法语下隐藏 `CategoryTabs`（只有一个分类）。
- 页眉标题 `Français`；桌面侧栏背景旗换成法国三色旗；「我的」页学习语言按钮加 `FR`。

### 发音

用浏览器内置语音：`speakTTS` 增加可选 `lang` 参数（默认仍为 `ja-JP`），法语传 `fr-FR`。
字母读字母本身，变音符号 / 拼读规则读例词。

## 留给实现者

- 拼读规则的具体条目与例词（约 20 条，以常见为准）。
- 卡片样式细节，沿用现有 `theme-card` / `kana-cell` 风格即可。
- 现有测试 `learnStorage.test.ts` 断言 `STUDY_LANGS` 为 `['ja','en']`——保持不变（法语不参与同步）。

## 追加（同日）：法语单词与句子

应要求在字母 / 拼读之外加入公开语料，要求带发音、真人录音优先。

- 法语改为走现有的词表 / 文章管线：`fr_nouns.json`（5,000 词）+ `fr_articles.json`（500 句，每 20 句一组存成短文），
  分类 tab 为「句子 / 单词 / 字母」，没有对话。字母页与随机卡片保留在 `alphabet` 分类下。
- 语料来源与许可见 `docs/fr-data-sources.md`。释义为英文（中文 Wiktionary 的法语释义质量不稳，未采用）。
- 音频：句子用 Tatoeba 真人录音；单词先用 Edge TTS 全量生成，再由 `scripts/fetch_fr_word_audio.py`
  逐步替换成 Lingua Libre 真人录音（Wikimedia 限速，需慢速分批）。
- 法语学习进度只存本机（`learn_fr_*`），不进 Firebase 云同步结构。
- 练习页语音识别在法语下改用 `fr-FR`，比对按拉丁文字归一化。
