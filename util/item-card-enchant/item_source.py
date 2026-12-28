"""装備の編集形式と既存の1行配列を相互変換する。計算機と同じ変換処理を使用。"""
import json
import re
from functools import lru_cache
from pathlib import Path
import subprocess

CLI = Path(__file__).resolve().parents[1] / "dat" / "item-cli.mjs"


def convert(mode, text, kind="item"):
    try:
        result = subprocess.run(["node", str(CLI), mode, kind], input=text.encode("utf-8"), stdout=subprocess.PIPE)
    except FileNotFoundError as exc:
        raise RuntimeError("名前付き装備の変換には Node.js が必要です") from exc
    if result.returncode:
        raise ValueError(f"装備の変換に失敗しました（{mode}）")
    return result.stdout.decode("utf-8")


def named(source):
    return "item-record.js" in source and re.search(r"(?:装備|カード|ペット|時限効果|矢弾)\(\s*\{", source) is not None


@lru_cache(maxsize=5)
def compact(text):
    return convert("compact", text) if named(text) else text


def expanded_lines(records, kind="item"):
    if not records:
        return []
    return convert("expand", "\n".join(records), kind).split("\n")


def update(source, before, after, kind="item"):
    if not named(source):
        if before != source:
            raise ValueError("元データが変更されています")
        return after
    return convert("patch", json.dumps(dict(source=source, before=before, after=after), ensure_ascii=False), kind)
