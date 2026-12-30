"""公式スキル詳細の基礎倍率を保存し、前回と計算機の両方に照合する。"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import re
import sys
import time
import unicodedata

from bs4 import BeautifulSoup
import requests

from grf import check
from proof import label, read, skill_link


def parse(html):
    page = BeautifulSoup(html, "html.parser")
    rows = [tr.td for tr in page.select("tr") if tr.th and tr.td and tr.th.get_text(strip=True) == "効果詳細"]
    if len(rows) != 1:
        raise ValueError("効果詳細の表を確認してください")
    text = unicodedata.normalize("NFKC", rows[0].get_text(" ", strip=True))
    parts = re.split(r"\[Lv\s*(\d+)\]", text)
    levels = {}
    for lv, block in zip(parts[1::2], parts[2::2]):
        # 装備別や発動中の条件付き倍率、確率、攻撃力の加算などは拾わない。
        hits = re.findall(r"(?:^|/)\s*(?:魔法)?攻撃力\s*(\d+)\s*%(?=\s|/|$)", block)
        if len(hits) == 1 and lv not in levels:
            levels[lv] = int(hits[0])
        elif len(hits) > 1 or lv in levels:
            raise ValueError(f"Lv{lv} の倍率が複数あります")
    if not levels:
        raise ValueError("条件なしの攻撃力表記を特定できません")
    if set(levels) != set(parts[1::2]):
        raise ValueError("一部のLvで攻撃力を特定できません")
    return levels


def entries(pages, before):
    for ref, levels in pages.items():
        for lv, value in levels.items():
            previous = before.get(ref, {}).get(lv)
            yield dict(ref=ref, lv=int(lv), value=value, previous=previous,
                       changed=previous is not None and value != previous)


def collect(refs, directory, fetch):
    pages, warnings = {}, {}
    if fetch:
        directory.mkdir(parents=True, exist_ok=True)
    if not all(re.fullmatch("[A-Z][A-Z0-9_]{1,100}", ref) for ref in refs):
        raise ValueError("一覧には公式スキルIDを1行1件で指定してください")
    for ref in refs:
        path = directory / (ref + ".html")
        if not path.exists() and fetch:
            time.sleep(2)
            response = requests.get(f"https://rotool.gungho.jp/skill/{ref}", timeout=15, allow_redirects=False)
            if response.status_code != 200:
                raise ValueError(f"{ref} の取得を停止しました。HTTP {response.status_code}")
            with path.open("xb") as f:
                f.write(response.content)
        try:
            pages[ref] = parse(path.read_bytes())
        except (ValueError, FileNotFoundError) as exc:
            warnings[ref] = "HTML未保存" if isinstance(exc, FileNotFoundError) else str(exc)
    return pages, warnings


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ids", type=Path, help="公式IDを1行に1件記載したUTF-8テキスト")
    parser.add_argument("--dir", required=True, type=Path, help="ID.html を保存した作業ディレクトリ")
    parser.add_argument("--fetch", action="store_true", help="未保存のページだけを公式サイトから取得")
    parser.add_argument("--before", type=Path, help="前回の official.json")
    args = parser.parse_args()
    refs = list(dict.fromkeys(args.ids.read_text(encoding="utf-8-sig").split()))
    before = read(args.before) if args.before else {}
    if args.before and args.before.resolve() == (args.dir / "official.json").resolve():
        raise ValueError("前回と今回の出力先を分けてください")
    pages, warnings = collect(refs, args.dir, args.fetch)
    if not pages:
        raise ValueError("比較できる倍率がありません。指定したID・保存先・HTMLを確認してください")
    rows = check(list(entries(pages, before)))
    diffs = [r for r in rows if r["state"] == "差あり"]
    missing = [r for r in rows if r["state"] == "未計算"]
    changed = [r for r in rows if r["changed"]]
    summary = (f"{len(refs)}スキルのうち比較対象 {len(pages)}、読取保留 {len(warnings)}。"
               f"Lv別に{len(rows)}件、前回から変更 {len(changed)}、計算機と差あり {len(diffs)}、未計算 {len(missing)}。")
    lines = ["# 公式ツールの基礎倍率と計算機", "", summary,
             "前回からの変更は両方にあるID・Lvだけを比較します。判定はBaseLv 100で行い、120・150を参考に併記します。"
             "基本ステータス・JobLv・特性・状態・習得・追加オプション・HP・SPが0の GetPower と照合しました。"
             "発動条件・装備・補正の違いがあり、差があっても式の誤りとは限りません。",
             "", "|公式ID|スキル|Lv|前回（%）|今回（%）|Base100（%）|Base120（%）|Base150（%）|判定|",
             "|---|---|---:|---:|---:|---:|---:|---:|---|"]
    for r in sorted(rows, key=lambda r: (not r["changed"], r["state"] == "同値", r["ref"], r["lv"])):
        result = r["result"]
        fields = [result.get("name", "—"), r["lv"], r["previous"] if r["previous"] is not None else "—",
                  r["value"], *result.get("probes", ["—"] * 3), ("公式変更 " if r["changed"] else "") + r["state"]]
        lines.append(f'|{skill_link(r["ref"])}|' + "|".join(map(label, fields)) + "|")
    lines.extend(["", "## 読取保留", ""])
    lines.extend(f"- {skill_link(ref)}　{label(reason)}" for ref, reason in warnings.items())
    (args.dir / "official.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    (args.dir / "official.json").write_text(json.dumps(pages, ensure_ascii=False, indent=2), encoding="utf-8")
    print(summary)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, requests.RequestException) as exc:
        sys.exit(str(exc))
