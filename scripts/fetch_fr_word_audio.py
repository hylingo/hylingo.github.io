#!/usr/bin/env python3
"""
把法语单词的 Edge TTS 音频替换成 Lingua Libre 真人录音（Wikimedia Commons，CC BY-SA 4.0）。

Wikimedia 对匿名下载限速很严，所以本脚本故意很慢（默认每 4 秒一个文件，遇到 429 按
Retry-After 等待并自动放慢）。可随时 Ctrl-C，再次运行会从上次的位置继续。

  python scripts/fetch_fr_word_audio.py              # 全部
  python scripts/fetch_fr_word_audio.py --limit 500  # 只处理前 500 个还没换的词

输出：audio/fr/w<id>.mp3（覆盖同名 TTS 文件）；进度记在 audio/fr_human_log.json。
跑完后按 docs/r2-audio-upload.md 用 rclone 把 audio/fr 上传到 R2。
来源清单：scripts/fr_word_audio_sources.json（由 Wiktionary 提取，见 docs/fr-data-sources.md）。
"""
from __future__ import annotations

import argparse
import json
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCES = ROOT / "scripts" / "fr_word_audio_sources.json"
OUT_DIR = ROOT / "audio" / "fr"
LOG = ROOT / "audio" / "fr_human_log.json"
USER_AGENT = "hylingo-audio-fetch/1.0 (personal study tool)"


def is_mp3(data: bytes) -> bool:
    return len(data) > 800 and (data[:3] == b"ID3" or data[0] == 0xFF)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0, help="最多处理多少个词（0 = 不限）")
    ap.add_argument("--delay", type=float, default=4.0, help="两次请求之间的秒数")
    args = ap.parse_args()

    sources = json.loads(SOURCES.read_text(encoding="utf-8"))
    log: dict[str, str] = json.loads(LOG.read_text(encoding="utf-8")) if LOG.exists() else {}
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    todo = [k for k in sorted(sources, key=int) if k not in log]
    if args.limit:
        todo = todo[: args.limit]
    print(f"已有真人录音 {len(log)}，本次待处理 {len(todo)}", flush=True)

    delay = args.delay
    for n, key in enumerate(todo, 1):
        for name, url in sources[key]["sources"]:
            saved = False
            for _attempt in range(5):
                try:
                    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
                    data = urllib.request.urlopen(req, timeout=30).read()
                    if is_mp3(data):
                        (OUT_DIR / f"w{int(key):04d}.mp3").write_bytes(data)
                        log[key] = name
                        saved = True
                    break
                except urllib.error.HTTPError as e:
                    if e.code != 429:
                        break
                    wait = float(e.headers.get("Retry-After") or 10)
                    delay = min(delay * 1.5, 30)
                    print(f"  429，等待 {wait:.0f}s，间隔调为 {delay:.1f}s", flush=True)
                    time.sleep(wait + 1)
                except Exception:
                    time.sleep(5)
            time.sleep(delay)
            if saved:
                break
        if n % 20 == 0:
            LOG.write_text(json.dumps(log, ensure_ascii=False), encoding="utf-8")
            print(f"{n}/{len(todo)}  真人录音累计 {len(log)}", flush=True)
    LOG.write_text(json.dumps(log, ensure_ascii=False), encoding="utf-8")
    print(f"完成：真人录音 {len(log)} / {len(sources)}", flush=True)


if __name__ == "__main__":
    main()
