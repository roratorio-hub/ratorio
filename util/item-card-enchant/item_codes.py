"""既存の装備用コード表から item-record.js が参照する名前を出力する。"""
import json
import re
from collections import Counter
from pathlib import Path

import yaml

import capability_patch as cp

HERE = Path(__file__).resolve().parent
ENGINE = HERE.parents[1] / "engine"


def names(filename, key):
    table = yaml.safe_load((HERE / filename).read_text(encoding="utf-8"))
    result = {}
    for row in table[key]:
        result.setdefault(row["code"], row["name"])
    return result


def fields():
    kind = names("装備部位コード.yaml", "equipment")
    kind.update({92: "衣装", 93: "矢", 94: "弾", 999: "未使用"})
    yield "部位", kind
    cards = names("カード部位コード.yaml", "card")
    cards.update({0: "なし", 10: "下段", 91: "習得", 100: "セット", 999: "未使用"})
    yield "カード部位", cards
    yield "職業", names("装備可能コード.yaml", "equipable_list")
    # 旧効果の1〜7と、セット用の211〜217は適用範囲が異なる。
    effects = {
        -1: "区切り", 1: "STR加算（旧）", 2: "AGI加算（旧）", 3: "VIT加算（旧）",
        4: "INT加算（旧）", 5: "DEX加算（旧）", 6: "LUK加算（旧）",
        7: "全ステータス加算（HP・SPを含む旧効果）", 20: "属性",
        193: "精錬不可", 197: "射程", 240: "攻城戦TEレンタル",
        241: "プレイヤーへの物理ダメージ増加", 242: "プレイヤーへの魔法ダメージ増加",
        264: "全属性耐性", 1000: "指定モンスターへの物理ダメージ増加",
        3000: "指定モンスターへの耐性",
        **cp.CAP_NAME_BY_CODE,
    }
    for i in range(1, 400):
        if label := cp.enum_name(i):
            effects.setdefault(i, label.removeprefix("ITEM_SP_"))
    yield "効果", effects
    yield "装備位置", {v: k for k, v in cp.cu.AT_EQUIP_LOCATION_CODE.items()}
    yield "職業限定", {1: "NOVICE", 16: "MONK", **{v: k for k, v in cp.cu.RESTRICT_JOB_CODE.items()}}
    base = {v: f"BaseLv{k}以上" for k, v in cp.cu.AT_BASE_LV_CODE.items()}
    base.update({3: "BaseLv99以下", 8: "ペットが親しい以上", 9: "ペットが極めて親しい以上"})
    yield "発動条件", base
    yield "拡張BaseLv", {v: f"BaseLv{k}以上" for k, v in cp.cu.AT_BASE_LV_EX_CODE.items()}
    yield "基本ステータスごと", {**{v: f"{k}10ごと" for k, v in cp.cu.PER_STATUS_10_CODE.items()},
                                  7: "DEX1ごと", 8: "VIT1ごと"}
    yield "基本ステータス", {v: k for k, v in cp.cu.PER_STATUS_10_CODE.items()}
    status = {}
    constants = (ENGINE / "const/EnumItemSpId.js").read_text(encoding="utf-8")
    for stat, level, offset in re.findall(r"ITEM_SP_PURE_([A-Z]+)_(\d+)_OFFSET\s*=\s*(\d+);", constants):
        status[int(offset) // 10**9] = f"{stat}{level}以上"
    yield "ステータス条件", status
    # 辞書のキーは既存データから参照されるため、改名時は item.dat.js も同時に確認する。
    skills = cp.SkillTable((ENGINE / "skill/skill.dat.js").read_text(encoding="utf-8"))
    yield "スキル", {i: name for i, name in skills.by_id.items() if len(set(skills.by_name[name])) == 1}


def generate():
    text = "// util/item-card-enchant/item_codes.py で生成。値は計算機の既存ID。\n"
    for name, mapping in fields():
        counts = Counter(mapping.values())
        unique = {v: k for k, v in sorted(mapping.items()) if counts[v] == 1}
        text += f"export const {name} = " + json.dumps(unique, ensure_ascii=False, indent=4) + ";\n\n"
    return text.rstrip() + "\n"


if __name__ == "__main__":
    (ENGINE / "equip/item-codes.js").write_bytes(generate().encode("utf-8"))
