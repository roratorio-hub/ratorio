"""実測表をローカルのスキル計算式に通し、数値と出典を比較する。"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from collections import Counter, defaultdict
from html import escape

import requests

from reports import LEARNED, article_url, find_articles, get_article, parse

ROOT = Path(__file__).resolve().parents[3]
DEFAULT = ROOT / "_draft" / "skill-check"


def evaluate(cases):
    pnpm = shutil.which("pnpm")
    if not pnpm:
        raise ValueError("pnpm が必要です。tests で pnpm install を行ってください。")
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp, "cases.json")
        path.write_text(json.dumps(cases, ensure_ascii=False), encoding="utf-8")
        subprocess.run([pnpm, "test:run", "skill-reports.test.ts"], cwd=ROOT / "tests",
                       env={**os.environ, "RATORIO_REPORT_CASES": str(path)}, check=True)
        results = Path(str(path) + ".result.json").read_text(encoding="utf-8")
    return json.loads(results)


def key(case):
    return json.dumps(case, sort_keys=True, ensure_ascii=False)


def analyze(cases, results, before):
    if len(cases) != len(results):
        raise ValueError("計算結果の件数が一致しません")
    previous = {key(r["case"]): r["result"] for r in before}
    rows = []
    for case, result in zip(cases, results):
        prior = previous.get(key(case))
        change = ""
        if prior is None and before:
            change = "新規・条件変更"
        elif prior is not None and prior != result:
            change = f'前回 {prior.get("calculated", "未計算")}'
        state = "要確認" if "error" in result else ("一致" if result["delta"] == 0 else "差あり")
        rows.append(dict(case=case, result=result, state=state, change=change))
    return rows


def h(value):
    return escape(str(value))


LABELS = {v: k for k, v in LEARNED.items()}
LABELS.update(SERE="上位精霊ID", RESEARCH_REPORT="リサーチレポート", KAGE_MICHI="影満ち", DRAGONIC_AURA_STATE="ドラゴニックオーラ状態")


def condition(m):
    values = [f"Base {m['base']}"]
    for field in ("stat", "learned", "used"):
        for name, value in m[field].items():
            label = "ヴィゴール状態" if field == "used" and name == "VIGOR" else LABELS.get(name, name)
            values.append(f"{label} {value if value is not True else 'ON'}")
    if m.get("race"):
        values.append({"SOLID": "無形", "UNDEAD": "不死"}[m["race"]])
    for attr in ("hp", "sp", "option"):
        if m[attr]:
            label = "追加条件" if attr == "option" else attr.upper()
            values.append(f"{label} {m[attr]}")
    return " / ".join(values)


def render(rows, reports):
    counts = Counter(row["state"] for row in rows)
    changed = sum(bool(r["change"]) for r in rows)
    warnings = sum(len(r["warnings"]) for r in reports)
    summary = (f'{len(reports)}記事　{len(rows):,}行　一致 {counts["一致"]:,}　差あり {counts["差あり"]}'
               f'　要確認 {counts["要確認"] + warnings}　前回から変化 {changed}')
    grouped = defaultdict(list)
    for row in rows:
        grouped[row["case"]["article"]].append(row)
    parts = ["""<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>スキル倍率の検証</title><style>
*{box-sizing:border-box}body{color:#182f3b;background:#f1f5f7;font:15px/1.6 system-ui;margin:auto;padding:24px;max-width:1320px}
h1{font-size:26px;margin:4px 0}header{border-top:4px solid #0c7566;margin-bottom:20px}
b,a{color:#09645b}details{margin:10px 0;background:white;border:1px solid #cbd9dc;border-radius:6px;padding:10px 16px}
summary{cursor:pointer;font-weight:bold;padding:4px}summary span{float:right;color:#38616d}
table{border-collapse:collapse;font-size:14px;width:100%;font-variant-numeric:tabular-nums}
td,th{text-align:right;padding:6px;border-bottom:1px solid #dee7ea;white-space:nowrap}
td:nth-child(2){text-align:left;white-space:normal;min-width:170px}th{background:#e5eff2}
.alert{background:#fff2de;color:#8a4107}.changed{box-shadow:inset 4px 0 #1363b9}
div{overflow:auto}input{padding:7px;border:1px solid #7799a4;border-radius:4px}
label{margin-right:1em}body.diff tr.same{display:none}small{color:#466776}li{overflow-wrap:anywhere}
</style><header><h1>スキル倍率の検証</h1>""", f"<b>{h(summary)}</b>",
             """<p>記事の基準ダメージと現行のスキル倍率を使った比較です。装備・敵を含む戦闘全体の再現ではありません。差は計算値から実測値を引いた値です。</p>
<label>記事・スキルを検索 <input id="q" type="search"></label>
<label><input type="checkbox" id="diff"> 差・要確認・変化のある行のみ</label>
<p><small>特性係数は他の条件を保ち、BaseLv100で特性値を0から100にしたときの倍率差を100で割った参考値です。記事中の推定式は実行しません。</small></p></header>"""]
    for report in reports:
        article = report["article"]
        group = grouped[article]
        trouble = sum(r["state"] != "一致" or bool(r["change"]) for r in group) + len(report["warnings"])
        title = report["title"]
        parts.append(f'<details class="report" data-diff="{trouble}" {"open" if trouble else ""}>'
                     f'<summary><span>{len(group)}行　注目 {trouble}</span>{article}　{h(title)}</summary>'
                     f'<a href="{article_url(article)}" rel="noreferrer">検証記事を開く</a>')
        for message in report["warnings"]:
            parts.append(f'<p class="alert">{h(message)}</p>')
        if report["formulas"]:
            parts.append('<details><summary>記事の推定式候補</summary><ul>')
            parts.extend(f"<li>{h(line)}</li>" for line in report["formulas"])
            parts.append("</ul></details>")
        parts.append("""<div><table><thead><tr><th>項番</th><th>スキル・条件</th><th>Lv</th><th>基準</th>
<th>記事の基礎倍率 %</th><th>特性係数</th><th>倍率 %</th><th>実測</th><th>計算</th><th>差</th><th>判定</th></tr></thead><tbody>""")
        for row in group:
            m, r = row["case"], row["result"]
            style = "alert" if row["state"] != "一致" else ""
            style += " changed" if row["change"] else ("" if style else "same")
            values = [m["index"], m["name"] + "　" + condition(m), m["lv"], m["basis"],
                      m.get("official", "—"), r.get("slope", "—"), r.get("ratio", "—"), m["damage"], r.get("calculated", "—"),
                      r.get("delta", "—"), r.get("error", row["state"]).removeprefix("Error: ") + " " + row["change"]]
            parts.append(f'<tr class="{style}">' + "".join(f"<td>{h(x)}</td>" for x in values) + "</tr>")
        parts.append("</tbody></table></div></details>")
    parts.append("""<script>
const q=document.querySelector('#q'), diff=document.querySelector('#diff');
function filter(){
  document.body.classList.toggle('diff',diff.checked);
  for(const el of document.querySelectorAll('.report')){
    el.hidden=!el.querySelector('summary').textContent.includes(q.value.trim()) || (diff.checked && el.dataset.diff==='0');
  }
}
q.oninput=diff.onchange=filter;
</script></html>""")
    return summary, "\n".join(parts)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sources", nargs="+", help="記事URLまたは回答列を含むUTF-8テキスト・CSV")
    parser.add_argument("--out", type=Path, default=DEFAULT)
    parser.add_argument("--before", type=Path, help="前回のresults.json")
    parser.add_argument("--offline", action="store_true", help="記事取得を行わず、保存済みの表だけを使う")
    parser.add_argument("--refresh", action="store_true", help="取得済みの記事も再読込する")
    parser.add_argument("--strict", action="store_true", help="不一致や判定不能があれば終了コード1")
    args = parser.parse_args()
    if args.offline and args.refresh:
        parser.error("--offline と --refresh は同時に指定できません")
    before = json.loads(args.before.read_text(encoding="utf-8")) if args.before else []
    cases, reports = [], []
    for article in sorted(find_articles(args.sources), reverse=True):
        try:
            if args.offline and not (args.out / "articles" / f"{article}.json").is_file():
                raise ValueError("未取得の記事です。オフラインでは取得しません")
            data = get_article(article, args.out / "articles", args.refresh)
            rows, warnings, formulas = parse(article, data)
            cases.extend(rows)
            title = data["title"]
        except (requests.RequestException, ValueError, KeyError) as error:
            title, warnings, formulas = "読込失敗", [str(error)], []
        reports.append(dict(article=article, title=title, warnings=warnings, formulas=formulas))
    rows = analyze(cases, evaluate(cases) if cases else [], before)
    summary, html = render(rows, reports)
    args.out.mkdir(exist_ok=True, parents=True)
    (args.out / "results.json").write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8")
    (args.out / "index.html").write_text(html, encoding="utf-8")
    print(summary)
    print((args.out / "index.html").resolve())
    problems = any(r["warnings"] for r in reports) or any(r["state"] != "一致" for r in rows)
    return 2 if not rows else int(args.strict and problems)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
