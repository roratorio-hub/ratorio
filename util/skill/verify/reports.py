"""情報提供フォームのリンクまたは検証記事から実測表を取り出す。"""
from __future__ import annotations

import csv
import json
import re
import time
import unicodedata
from pathlib import Path

from bs4 import BeautifulSoup
import requests

ROOT = "https://siarodiary.blog.fc2.com/"
LINK = re.compile(re.escape(ROOT) + r"blog-entry-([0-9]{1,8})\.html\b")
LEARNED = {
    "ヴィゴール習得Lv": "VIGOR", "影の舞習得Lv": "KAGE_NO_MAI",
    "バイオニックマスタリー習得Lv": "BIONICS_MASTERY",
    "独学-戦闘学-習得Lv": "DOKUGAKU_SENTOGAKU",
    "鈍器&本修練の習得Lv": "DONKI_HON_SHUREN",
    "槍&片手剣修練習得Lv": "YARI_KATATE_KEN_SHUREN",
    "ABRマスタリー習得Lv": "ABR_MASTERY", "スピリットマスタリー": "SPIRIT_MASTERY",
}
OPTIONS = {"リサーチレポート有無", "クリーパー召喚有無", "デュアルキャノン召喚有無",
           "狂気状態有無", "炎火滅魔神弾状態有無", "グランドジャッジメント状態"}
FLAGS = {"無": 0, "なし": 0, "有": 1, "あり": 1, "あり(Lv1)": 1}
BASIS = {"通常攻撃", "通常攻撃※", "通常攻撃のダメージ", "通常攻撃のダメージ※クリティカル無",
         "通常攻撃のダメージ(クリティカル無)", "ボルトLv1のダメージ"}
ADJUSTED = "左記の1.1倍(生命の力分)"
ONE = "実測ダメージ(1Hit)"
TOTAL = "実測ダメージ"
POWER = "スキルLv毎の公式の倍率"
KNOWN = set(LEARNED) | OPTIONS | BASIS | {
    "項番", "Lv", "スキル", "上位精霊有無", "敵の種族", "スキルLv", "Pow", "Con", "Spl", "P.Atk", "P.atk", "S.matk",
    "最大HP", "最大SP", "狂気状態", "影満ち有無", "ヴィゴール状態", "ドラゴニックオーラ有無",
    "スキルLv毎のスピリットマスタリー係数", ADJUSTED, TOTAL, ONE, POWER,
}


def article_url(article):
    return f"{ROOT}blog-entry-{article}.html"


def find_articles(sources):
    """CSV・TSV・貼り付けたテキストから対象ブログの記事番号だけを残す。"""
    found = {}
    for source in sources:
        if LINK.fullmatch(source):
            text = source
        else:
            text = Path(source).read_text(encoding="utf-8-sig")
        for number in LINK.findall(text):
            found[int(number)] = None
    if not found:
        raise ValueError("検証記事のリンクがありません。フォームの回答列または記事URLを指定してください。")
    return list(found)


def extract(html):
    soup = BeautifulSoup(html, "html.parser")
    if not soup.title or not soup.select_one(".entry"):
        raise ValueError("記事のタイトルまたは本文なし")
    title = soup.title.get_text(strip=True).split(" - ")[0]
    lines = []
    for section in soup.select(".entry, .entry_more"):
        for text in section.stripped_strings:
            for line in text.splitlines():
                # 本文やコメントは保存せず、表と式の候補のみ扱う。
                if line.count(",") >= 4 or re.search(r"[×÷＝=]", line):
                    lines.append(line.strip())
    return {"title": title, "lines": lines}


def get_article(number, directory, refresh):
    path = directory / f"{number}.json"
    if path.exists() and not refresh:
        return json.loads(path.read_text(encoding="utf-8"))
    time.sleep(1)
    with requests.get(article_url(number), timeout=(5, 20), allow_redirects=False, stream=True) as res:
        if res.status_code != 200:
            raise ValueError(f"記事取得失敗 HTTP {res.status_code}")
        body = bytearray()
        for chunk in res.iter_content(65536):
            body.extend(chunk)
            if len(body) > 2_000_000:
                raise ValueError("記事が2MBを超えています")
    data = extract(bytes(body))
    directory.mkdir(exist_ok=True, parents=True)
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return data


def number(text):
    if not re.fullmatch(r"[0-9]{1,12}", text):
        raise ValueError(f"数値が不明 {text[:24]}")
    return int(text)


def measurement(name, row):
    if unknown := set(row) - KNOWN:
        raise ValueError("未対応の列 " + "、".join(sorted(unknown)))
    if len(BASIS.intersection(row)) != 1:
        raise ValueError("基準ダメージを特定できません")
    basis = ADJUSTED if ADJUSTED in row else next(iter(BASIS.intersection(row)))
    measured = ONE if ONE in row else TOTAL
    name = row.get("スキル", name)
    learned, used = {}, {}
    option = 0
    for label, value in row.items():
        if label in LEARNED:
            learned[LEARNED[label]] = number(value)
        elif label == "上位精霊有無":
            used["SERE"] = FLAGS[value] * {"ダイヤモンドストーム": 14, "テラドライブ": 16}[name]
        elif label == "リサーチレポート有無" and name.startswith("アシディファイドゾーン"):
            used["RESEARCH_REPORT"] = FLAGS[value]
        elif label in OPTIONS:
            option = FLAGS[value]
        elif label == "狂気状態":
            option = {"無": 0, "I": 1, "II": 2, "III": 3}[value]
        elif label == "影満ち有無":
            used["KAGE_MICHI"] = FLAGS[value]
        elif label == "ヴィゴール状態":
            # 状態の有無と習得Lvは独立。既存の仕様テストと同じく状態だけを立てる。
            if FLAGS[value]:
                used["VIGOR"] = True
        elif label == "ドラゴニックオーラ有無":
            if name == "ドラゴニックブレス":
                used["DRAGONIC_AURA_STATE"] = 2 * FLAGS[value]
            elif name == "ドラゴニックピアース":
                option = FLAGS[value]
            else:
                raise ValueError("ドラゴニックオーラの扱いを確認してください")
    stat = {k: number(row[k]) for k in ("Pow", "Spl", "Con") if k in row}
    if len(stat) != 1 or not number(row[basis]) or not number(row["Lv"]):
        raise ValueError("特性または基準値が不明です")
    race = {"無形": "SOLID", "不死": "UNDEAD"}[row["敵の種族"]] if "敵の種族" in row else None
    return dict(name=name, race=race, index=number(row["項番"]), base=number(row["Lv"]),
                lv=number(row["スキルLv"]), stat=stat, learned=learned, used=used, option=option,
                hp=number(row.get("最大HP", "0")), sp=number(row.get("最大SP", "0")),
                basis=number(row[basis]), damage=number(row[measured]), unit=measured,
                official=number(row[POWER].removesuffix("%")))


def parse(article, data):
    title = data["title"]
    name = re.split(r"の(?:スキル倍率|倍率|Pow影響分|Con影響分|Spl影響分)調査", title)[0]
    cases, warnings, formulas = [], [], []
    columns = []
    for line in data["lines"]:
        if line.count(",") < 4:
            if re.search(r"[＝=]", line) and "Lv" in line and len(line) < 300:
                formulas.append(line)
            continue
        cells = [unicodedata.normalize("NFKC", s.strip()) for s in next(csv.reader([line]))]
        if cells[0] == "項番":
            columns = [s.replace("(1Hit分)", "(1Hit)") for s in cells]
            if "" in columns:
                columns = columns[:columns.index("")]
        elif cells[0] and not any(cells[1:]):
            name = cells[0]
            columns = []
        elif cells[0].isdigit():
            try:
                if not columns or len(cells) < len(columns) or len(set(columns)) != len(columns):
                    raise ValueError("見出し、列数を確認してください")
                case = measurement(name, dict(zip(columns, cells)))
                cases.append(dict(article=article, **case))
            except (KeyError, ValueError) as e:
                warnings.append(f"項番{cells[0]}　{e}")
    if not cases and not warnings:
        warnings.append("対応する実測表なし")
    return cases, warnings, formulas
