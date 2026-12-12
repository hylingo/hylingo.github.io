#!/usr/bin/env python3
"""把 Édito A1 第 2–10 单元的句子和单词并入法语数据。

内容源文件在 scripts/fr_edito/uN.json（每单元一份：sets = 句子组，words = 单词）。
本脚本可重复运行：先删掉数据里已有的第 2–10 单元条目，再按源文件重新加入，
第 1 单元和「课本指令」不动。

    python3 scripts/build_fr_edito.py

音频文件名是固定的（R2 上的 fr/ 目录）：
    句子  fr/edito_u{单元}_{组:02d}_{句:02d}.mp3
    单词  fr/w{单元*10000 + 源文件里的序号}.mp3
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'scripts' / 'fr_edito'
ARTICLES = ROOT / 'public' / 'data' / 'fr_articles.json'
NOUNS = ROOT / 'public' / 'data' / 'fr_nouns.json'
UNITS = range(2, 11)
INSTRUCTION_TOPIC = '课本指令'


def dump(path, data, like):
    """按原文件的排版写回（原来有缩进就保留缩进，否则写紧凑格式）。"""
    if '\n ' in like:
        text = json.dumps(data, ensure_ascii=False, indent=2) + '\n'
    else:
        text = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    path.write_text(text, encoding='utf-8')


def main():
    art_text = ARTICLES.read_text(encoding='utf-8')
    noun_text = NOUNS.read_text(encoding='utf-8')
    articles = json.loads(art_text)
    nouns = json.loads(noun_text)

    ours = re.compile(r'^fr-edito-u(\d+)-')
    items = [a for a in articles['items']
             if not (ours.match(a['id']) and int(ours.match(a['id']).group(1)) in UNITS)]
    topics = {f'Unité {u}' for u in UNITS}
    nouns = [n for n in nouns if n.get('topic') not in topics]
    seen = {n['word'] for n in nouns}

    new_words = []
    for u in UNITS:
        d = json.loads((SRC / f'u{u}.json').read_text(encoding='utf-8'))
        for si, st in enumerate(d['sets'], 1):
            segments = []
            for gi, g in enumerate(st['segments'], 1):
                seg = {'word': g['fr'], 'jp': g['en'], 'en': g['en'], 'zh': g['zh'], 'reading': '',
                       'audio': f'fr/edito_u{u}_{si:02d}_{gi:02d}.mp3'}
                if g.get('speaker'):
                    seg['speaker'] = g['speaker']
                segments.append(seg)
            items.append({'id': f'fr-edito-u{u}-{si:02d}', 'level': 'A1', 'format': 'essay',
                          'titleWord': st['title'], 'titleJp': st['title'], 'titleEn': st['title'],
                          'titleZh': st['titleZh'], 'segments': segments})
        for i, w in enumerate(d['words'], 1):
            if w['word'] in seen:  # 前面单元已经有的词不重复收
                continue
            seen.add(w['word'])
            wid = u * 10000 + i
            new_words.append({'id': wid, 'word': w['word'], 'reading': w['ipa'], 'meaning': w['zh'],
                              'meaningEn': w['en'], 'topic': f'Unité {u}', 'audio': f'fr/w{wid}.mp3'})

    # 新单元的词放在「课本指令」之前
    cut = next((i for i, n in enumerate(nouns) if n.get('topic') == INSTRUCTION_TOPIC), len(nouns))
    nouns = nouns[:cut] + new_words + nouns[cut:]
    articles['items'] = items

    dump(ARTICLES, articles, art_text)
    dump(NOUNS, nouns, noun_text)
    print(f'句子组 {len(items)}（新增单元 {sum(1 for a in items if ours.match(a["id"]) and int(ours.match(a["id"]).group(1)) in UNITS)}），'
          f'单词 {len(nouns)}（新增 {len(new_words)}）')


if __name__ == '__main__':
    main()
