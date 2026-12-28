"""実測と基準ダメージから倍率候補を絞り、レビュー用の表と再実行用のケースを作る。"""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
import json
from math import floor
from pathlib import Path
import re
import sys

import yaml

from check import analyze, evaluate, key
from reports import article_url


def interval(m, count):
    """各段の小数切捨てを前提に、実測を再現できる整数倍率の閉区間を返す。"""
    basis, damage = m["basis"], m["damage"]
    if basis <= 0 or count < 1 or damage < 0 or damage % count:
        return None
    low = (damage * 100 + basis - 1) // basis
    high = ((damage + count) * 100 - 1) // basis
    return (low, high) if low <= high else None


def simple(m):
    # 習得・状態補正、敵種族、HP/SPなどを係数に誤って含めない。
    return (not any(m[k] for k in ("option", "hp", "sp", "race"))
            and not any(m["used"].values()) and not any(m["learned"].values())
            and len(m["stat"]) == 1 and next(iter(m["stat"].values())) > 0
            and m["official"] > 0 and m["base"] > 0)


def candidates(m, count):
    """モデルを二つに限定。現行コードの倍率や係数は探索に渡さない。"""
    limits = interval(m, count)
    if not limits or not simple(m):
        return set()
    lo, hi = limits
    base, stat = m["base"], next(iter(m["stat"].values()))
    possible = set()
    for coefficient in range(201):
        value = m["official"] + stat * coefficient
        for mode, ratio in (("乗算先", value * base // 100), ("除算先", floor(value * (base / 100)))):
            if lo <= ratio <= hi:
                possible.add((coefficient, mode))
    return possible


def load_grf(path):
    if not path:
        return {}
    if path.is_dir():
        path = path / "generated" / "skill.yaml"
    records = yaml.safe_load(path.read_text(encoding="utf-8-sig"))
    if not isinstance(records, list):
        raise ValueError("skill.yaml にスキル一覧がありません")
    table = {}
    for record in records:
        ref = record.get("id")
        if not ref:
            continue
        if ref in table:
            raise ValueError(f"skill.yaml でID {ref} が重複しています")
        table[ref] = record
    return table


def label(text):
    return re.sub(r"[\r\n|<>]", " ", str(text))


def skill_link(ref):
    if not isinstance(ref, str) or not re.fullmatch("[A-Za-z0-9_]+", ref):
        return "未特定"
    return f"[{ref}](https://rotool.gungho.jp/skill/{ref})"


def reference(row):
    article = int(row["case"]["article"])
    return f"[{article}の項番{int(row['case']['index'])}]({article_url(article)})"


def compare(rows, before, grf):
    by_skill = defaultdict(list)
    samples = defaultdict(list)
    prior = {key(r["case"]): r["result"] for r in before}
    changes, attention, tests = [], [], []
    counts = Counter(r["state"] for r in rows)
    for row in rows:
        m, result = row["case"], row["result"]
        by_skill[m["name"]].append(row)
        old = prior.get(key(m))
        if old and old.get("calculated") != result.get("calculated"):
            changes.append((row, old.get("calculated", "未計算")))
        if result.get("error"):
            attention.append((row, result["error"]))
            continue
        count = result["count"]
        if row["state"] == "一致":
            tests.append(m)
        else:
            limits = interval(m, count)
            reason = "整数倍率の候補なし" if not limits else f"倍率候補 {limits[0]}〜{limits[1]}%"
            attention.append((row, reason))
        if simple(m):
            stat = next(iter(m["stat"]))
            samples[(m["name"], m["lv"], stat, m["official"], count)].append(row)

    lines = [
        "# スキル倍率の検証結果", "",
        f'{len(by_skill)}スキル、{len(rows)}件。一致 {counts["一致"]}、差あり {counts["差あり"]}、要確認 {counts["要確認"]}。',
        f"同じ入力で計算ダメージが変化したものは {len(changes)}件。" if before else "変更前の比較対象は未指定です。",
        "記事の基準ダメージと計算機の倍率を照合しました。装備・敵を含む戦闘全体の検証は別途必要です。",
        "表の読込警告は元の index.html で確認してください。", "",
        "|スキル|公式ツール|一致 / 全件|GRFで同じ公式ID|出典|",
        "|---|---|---:|---|---|",
    ]
    for name, group in sorted(by_skill.items()):
        ref = next((r["result"]["ref"] for r in group if r["result"].get("ref")), None)
        evidence = "未指定" if grf is None else "なし"
        if grf and ref in grf:
            record = grf[ref]
            evidence = f'最大Lv {label(record.get("max_lv", "不明"))}'
        hits = sum(r["state"] == "一致" for r in group)
        refs = sorted({int(r["case"]["article"]) for r in group})
        links = " ".join(f"[{n}]({article_url(n)})" for n in refs)
        lines.append(f"|{label(name)}|{skill_link(ref)}|{hits} / {len(group)}|{evidence}|{links}|")
    lines += ["", "GRFは登録の照合にのみ使います。IDの一致はダメージ式の根拠にはなりません。"]
    for title, entries in (("要確認・差あり", attention), ("ダメージ変更", changes)):
        if not entries:
            continue
        extra = "理由" if entries is attention else "変更前"
        lines.extend(["", f"## {title}", "", f"|出典|スキル|Lv|実測|現行|{extra}|", "|---|---|---:|---:|---:|---|"])
        for row, last in entries:
            m, current = row["case"], row["result"].get("calculated", "未計算")
            lines.append(f'|{reference(row)}|{label(m["name"])}|{m["lv"]}|{m["damage"]}|{current}|{label(last)}|')

    lines += ["", "## 単純な倍率式を仮定したときの候補", "",
              "記事の基礎倍率に特性値×整数係数（0〜200）を足し、BaseLv補正後に切り捨てる仮説です。"
              "乗算先は整数演算で BaseLv を掛けてから100で割り、除算先は BaseLv/100 を先に計算します。",
              "複合条件を除き、同じスキル・Lv・基礎倍率・分割数で全行に合う候補だけを残しました。"
              "「比較可」でもこの仮説の範囲での候補に過ぎません。特性の異なる複数の実測を優先してください。",
              "", "|スキル|Lv|記事の基礎倍率|分割|特性|特性の種類数|係数候補|丸め順|判定|",
              "|---|---:|---:|---:|---|---:|---|---|---|"]
    for (name, lv, stat, power, count), group in sorted(samples.items()):
        options = set.intersection(*(candidates(r["case"], count) for r in group))
        values = {r["case"]["stat"][stat] for r in group}
        coefficients = sorted({coef for coef, _ in options})
        modes = sorted({mode for _, mode in options})
        mark = ("仮説不一致" if not options else "追加実測" if len(values) < 2 or len(coefficients) > 1 else "比較可")
        coeff = ", ".join(map(str, coefficients)) or "—"
        lines.append(f'|{label(name)}|{lv}|{power}%|{count}|{label(stat)}|{len(values)}|{coeff}|{"・".join(modes)}|{mark}|')
    return "\n".join(lines) + "\n", tests, len(changes), len(attention)


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="check.py の results.json、または --replay 時の regression.json")
    parser.add_argument("--out", type=Path, help="比較用資料の保存先")
    parser.add_argument("--before", type=Path, help="修正前の results.json")
    parser.add_argument("--grf", type=Path, help="抽出結果のディレクトリまたは skill.yaml")
    parser.add_argument("--skill", action="append", help="スキル名で絞る（複数指定可）")
    parser.add_argument("--replay", action="store_true", help="保存した一致行を現在の倍率関数で再検証")
    args = parser.parse_args()
    data = read(args.input)
    if not isinstance(data, list) or not data:
        raise ValueError("検証対象がありません")
    if args.replay:
        cases = [m for m in data if not args.skill or m["name"] in args.skill]
        if not cases:
            raise ValueError("該当する測定がありません")
        rows = analyze(cases, evaluate(cases), [])
        errors = [r for r in rows if r["state"] != "一致"]
        for item in errors:
            m, r = item["case"], item["result"]
            print(f'{m["name"]} Lv{m["lv"]} {reference(item)}　実測 {m["damage"]}　'
                  f'計算 {r.get("calculated", r.get("error"))}')
        print(f"再検証 {len(rows)}件　不一致・未計算 {len(errors)}件")
        return int(bool(errors))

    rows = [r for r in data if not args.skill or r["case"]["name"] in args.skill]
    if not rows:
        raise ValueError("該当する測定がありません")
    before = read(args.before) if args.before else []
    grf = load_grf(args.grf) if args.grf else None
    report, cases, changes, attention = compare(rows, before, grf)
    dest = args.out or args.input.parent / "evidence"
    dest.mkdir(parents=True, exist_ok=True)
    (dest / "review.md").write_text(report, encoding="utf-8")
    # 基準を無意識に更新しない。同じ場所で再検証するには --replay を使う。
    if cases:
        target = dest / "regression.json"
        if target.exists():
            print("既存の regression.json を保持しました。更新する場合は別の --out を指定してください")
        else:
            with target.open("x", encoding="utf-8") as stream:
                json.dump(cases, stream, ensure_ascii=False, indent=2)
    print(f"{len(rows)}件　変更 {changes}件　差・要確認 {attention}件　再検証候補 {len(cases)}件")
    print((dest / "review.md").resolve())
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (ValueError, KeyError, OSError, yaml.YAMLError) as error:
        sys.exit(str(error))
