"""説明表のレベル別倍率候補と計算機の基準倍率を公式IDで突き合わせる。"""
from __future__ import annotations

import argparse
from collections import Counter
import json
from pathlib import Path
import re
import sys

from check import evaluate
from proof import label, read, skill_link


def records(diff):
    if diff.get("schema") != 1:
        raise ValueError("未対応のスキル差分形式です")
    data = diff.get("resources") or {}
    for row in data.get("power", []):
        ref = row["id"]
        if not re.fullmatch(r"[A-Za-z0-9_]+", ref):
            raise ValueError("公式IDを確認してください")
        for lv, cell in row["levels"].items():
            if int(lv) < 1 or not isinstance(cell["value"], int) or cell["value"] < 0:
                raise ValueError(f"{ref} のレベルまたは倍率が不正です")
            yield dict(ref=ref, lv=int(lv), value=cell["value"], label=cell["label"],
                       source=re.split(r"[/\\]", row["source"])[-1], change=row["change"],
                       conflict=ref in data.get("conflicts", []))


def probe(ref, level):
    # 比較するのは GetPower の戻り値。分割後のダメージやリプレイの正解値には流用しない。
    return dict(name="", ref=ref, index=1, base=100, lv=level, stat={"Pow": 0},
                learned={}, used={}, option=0, hp=0, sp=0, basis=100, damage=0)


def check(entries, evaluator=evaluate):
    pairs = sorted({(e["ref"], e["lv"]) for e in entries})
    if not pairs:
        raise ValueError("レベル別の倍率候補がありません。resources.power のある差分を指定してください")
    results = evaluator([probe(*pair) for pair in pairs])
    if len(results) != len(pairs):
        raise ValueError("比較結果の件数が一致しません")
    lookup = dict(zip(pairs, results))
    rows = []
    for e in entries:
        result = lookup[e["ref"], e["lv"]]
        if result.get("ref") != e["ref"] or "ratio" not in result:
            mark = "未計算"
        else:
            mark = "同値" if e["value"] == result["ratio"] else "差あり"
        rows.append({**e, "result": result, "state": mark})
    return rows


def render(rows, diff, verified):
    counts = Counter(r["state"] for r in rows)
    resources = diff["resources"]
    changed = {r["id"] for r in diff.get("changes", [])}
    changed.update(r["id"] for r in resources["power"] if r["change"] in ("added", "modified", "removed"))
    available = {r["ref"] for r in rows}
    summary = (f'{len(available)}スキル、出典・Lv別に{len(rows)}件。'
               f'同値 {counts["同値"]}、差あり {counts["差あり"]}、未計算 {counts["未計算"]}。')
    lines = ["# スキル説明表と計算機の比較", "", summary,
             "BaseLv 100、基本ステータス・JobLv・特性・習得・状態・追加オプション・HP・SPを0として GetPower を呼びました。"
             "条件を満たせないスキルや古い説明表が含まれ得ます。差だけで正誤を決めず、公式情報と実測を確認してください。",
             "同じ公式IDとLvでも出典ごとに1件として数えています。表間不一致はスキル単位です。",
             "", "## 週次確認", "",
             f"スキル表と説明倍率に追加・変更・削除のあるIDは {len(changed)}件。"
             "初回記録は差分に含めません。"]
    for ref in sorted(changed):
        lines.append(f"- {skill_link(ref)}　" + ("測定あり" if ref in verified else "測定未照合"))
    if verified:
        lines += ["", f"検証記事の公式ID {len(verified)}件のうち倍率候補あり {len(verified & available)}件、"
                  f"候補なし {len(verified - available)}件。差が出ない週も実測の再検証を続けてください。"]
    lines.extend(["", "## 出典・Lv別の比較", "",
                  "|公式ID|スキル|Lv|出典|項目|表（%）|計算機（%）|判定|週次|",
                  "|---|---|---:|---|---|---:|---:|---|---|"])
    for r in sorted(rows, key=lambda e: (e["ref"] not in changed, not e["conflict"], e["ref"], e["lv"], e["source"])):
        res = r["result"]
        status = ("表間不一致 " if r["conflict"] else "") + r["state"]
        value = res.get("ratio", "—")
        fields = [res.get("name", "—"), r["lv"], r["source"], r["label"], r["value"], value, status, r["change"]]
        lines.append(f'|{skill_link(r["ref"])}|' + "|".join(map(label, fields)) + "|")
    return "\n".join(lines) + "\n", summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("diff", type=Path, help="skill_diff.json")
    parser.add_argument("--reports", type=Path, help="検証記事の results.json")
    parser.add_argument("--out", type=Path, help="比較結果の出力先")
    args = parser.parse_args()
    diff = read(args.diff)
    rows = check(list(records(diff)))
    verified = set()
    if args.reports:
        verified = {r["result"]["ref"] for r in read(args.reports) if r["result"].get("ref")}
    report, summary = render(rows, diff, verified)
    dest = args.out or args.diff.parent / "skill-review"
    dest.mkdir(parents=True, exist_ok=True)
    (dest / "comparison.json").write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8")
    (dest / "comparison.md").write_text(report, encoding="utf-8")
    print(summary)
    print((dest / "comparison.md").resolve())


if __name__ == "__main__":
    try:
        main()
    except (ValueError, KeyError, OSError) as exc:
        sys.exit(str(exc))
