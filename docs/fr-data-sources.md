# 法语语料来源与许可

法语数据全部来自公开语料，仅供个人、非商业学习使用。

## 句子（`public/data/fr_articles.json`，音频 `fr/tatoeba_<audioId>.mp3`）

- 来源：[Tatoeba](https://tatoeba.org/downloads)
- 文本许可：CC BY 2.0 FR（法语原句、中文 / 英文译文）
- 录音：真人朗读，许可由朗读者各自指定，只选用了以下两种：
  - CC BY-SA 4.0：vlecomte
  - CC BY-NC 4.0（**仅限非商业**）：Phoenix、Aiji、sacredceltic、Adrien_FR
- 筛选条件：有许可明确的录音、同时有中文和英文译文、长度 6–70 字符；按长度排序后每 20 句一组。
- 无许可声明的录音（约 1,950 条）没有使用。

## 单词（`public/data/fr_nouns.json`，音频 `fr/w<id>.mp3`）

- 词频与选词：[Lexique 3.83](http://www.lexique.org/)（CC BY-SA 4.0），原先按电影字幕 + 书籍词频取前 5,000 个词元；
  现在只保留其中约 740 个日常生活用词，按 15 个主题手工挑选并排序
  （基础常用、问候寒暄、数字时间、人与家庭、身体健康、饮食餐厅、住家用品、城市出行、购物、
  学校教育、工作职场、天气自然、兴趣娱乐、常用动词、形容描述），主题写在每个词的 `topic` 字段。
  词的 id、释义、音标、音频沿用原 5,000 词表；原表里没有的词（如 septembre、musée、euro）未收录。
- 释义、音标：英文 Wiktionary，经 [kaikki.org / wiktextract](https://kaikki.org/dictionary/French/) 提取（CC BY-SA 4.0）。
  释义为英文；中文 Wiktionary 的法语释义质量不稳定，没有采用。最高频的二十几个虚词释义为手工简化。
- 音频：
  - 真人录音：[Lingua Libre](https://lingualibre.org/)（Wikimedia Commons，CC BY-SA 4.0），文件名形如 `LL-Q150 (fra)-<朗读者>-<词>.wav`。
  - 暂无真人录音或尚未下载到的词：Edge TTS（fr-FR-DeniseNeural）合成。

## 字母、数字与拼读规则（`src/data/french.ts`）

手工整理。

- 26 个字母、数字 1–100 的发音（`public/audio/fr/letters/<声音>/`、`public/audio/fr/numbers/<声音>/`）：
  共 3 种声音（字母 3 种齐全；数字 1–100 只有声音 1，1–20 有声音 2，1–10 有声音 3），
  从本人下载的短视频中截取的真人录音，**原作者与许可不明**，不属于上面的公开语料，仅供个人学习；
  公开发布前需确认授权或换成有许可的录音。
- 数字声音 1 中的 1–69 以及 70、71、72、79、80、81、90、91、99、100 已换成 Édito A1（Didier，2022）
  教材配套录音（Livre 音轨 09、15、23）的截取片段；其余 21 个数字教材没有录音，仍是原短视频声音。
  **教材录音有版权**，同样仅供个人学习，公开发布前需确认授权。
- 变音符号、拼读规则：发音使用浏览器内置法语语音。
