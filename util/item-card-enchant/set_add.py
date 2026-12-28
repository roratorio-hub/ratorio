#!/usr/bin/env python3
"""set_add.py

**登録済み**の装備品・カード・エンチャント同士に、後から追加されたセット効果を作る。

新規登録（item_craft.py / card_craft.py）は「新しいレコード」のセットを作る。公式の更新で
「既存のAと既存のBを一緒に装備したときの効果」が追加されたときは、本体のレコードを作り直さず、
セット効果のレコード・w_SE・逆引きだけを足したい。それがこのツール。

    python3 set_add.py --dry-run     # 何が足されるかだけ見る
    python3 set_add.py               # output_*.dat.js を書き出す（dat.js 本体は変えない）

入力は `セット追加.yaml`。set_list の書式は card-add / item-add と同じ（entity_list・entity_list_any・
separate・desc・capabilities）。本体（最上位のキー）が card_name / card_id ならカード側に、
item_name / item_id ならアイテム側に効果レコードを作る。

出力は card_craft.py / item_craft.py と同じ形式なので、`/card-add` `/item-add` の Step 7 と同じ要領で
`card.dat.js` / `item.dat.js`（行頭タブの有無は各コマンドの記述どおり）と `itemset.dat.js`
（各行の先頭にタブ1つ）のマーカー直前へ挿入する。

- 同じ組み合わせのセットが既にあるとエラー（二重登録しない）
- 時限発動効果（time_effects）は card-add と同じ書式で書ける（`output_timeitem.dat.js` に出る。効果レコードは共有しない）
- 1件でもエラーがあれば何も書き出さない
"""

from __future__ import annotations

import argparse
import os
import re
import sys
from dataclasses import dataclass, field

import yaml

import capability_patch as cp
import item_source
from craft_util import buildTimeItemRecord
from set_effect_merge import KIND_CARD, KIND_ITEM, effectPayload, loadReusableEffects
from set_util import buildPartnerMapLines, groupSetList, loadExistingSetMapKeys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_YAML = os.path.join(SCRIPT_DIR, 'セット追加.yaml')

SET_KEYS = {'set', 'entity_list', 'entity_list_any', 'separate', 'desc', 'capabilities', 'time_effects'}


@dataclass
class Context:
    dat: cp.Dat
    itemset_text: str
    reusable: dict          # {(種別, 効果レコードの中身): ID}。同じ内容の効果レコードを再利用するための表


@dataclass
class Output:
    card_lines: list = field(default_factory=list)
    item_lines: list = field(default_factory=list)
    itemset_lines: list = field(default_factory=list)
    timeitem_lines: list = field(default_factory=list)
    summary: list = field(default_factory=list)


def _max_assigned_set_id(text: str) -> int:
    return max((int(m) for m in re.findall(r'w_SE\[(\d+)\]\s*=\s*\[', text)), default=0)


def _capability_records(dat: cp.Dat, caps) -> str:
    out = ''
    for cap in cp.expand_caps({'capabilities': caps}):
        code, value, big = cp.encode_cap(cap, dat.skills)
        out += f'{code}{"n" if big else ""},{value},'
    return out


def _check_text(value, what: str) -> str:
    text = '' if value is None else str(value)
    if '"' in text or '\\' in text or '\n' in text:
        raise cp.PatchError(f'{what}に " \\ 改行は使えません')
    return text


def plan_additions(ctx: Context, entries: list) -> Output:
    dat = ctx.dat
    out = Output()
    card_id = max(dat.by_id['card'], default=0)
    item_id = max(dat.by_id['item'], default=0)
    set_id = _max_assigned_set_id(ctx.itemset_text)
    time_id = max((r.id for r in dat.recs['time']), default=0)
    defined_items, defined_cards = loadExistingSetMapKeys(ctx.itemset_text)
    existing = {tuple(sorted([s.base] + s.partners)): s for s in dat.sets}
    reusable = dict(ctx.reusable)
    map_ids: dict = {}          # {('item'|'card', ID): [setId, ...]}（本体側・相手側の両方）
    made: dict = {}             # この実行で作った組み合わせ

    for entry in entries:
        owner_keys = [k for k in cp.ENTITY_KEYS if k in entry]
        if len(owner_keys) != 1:
            raise cp.PatchError(f'本体は {cp.ENTITY_KEYS} のどれか1つだけを指定してください: {list(entry)}')
        owner = dat.resolve_entity({owner_keys[0]: entry[owner_keys[0]]}, '本体')
        owner_signed = dat.signed(owner)
        kind = KIND_ITEM if owner.kind == 'item' else KIND_CARD
        set_list = entry.get('set_list')
        if not isinstance(set_list, list) or not set_list:
            raise cp.PatchError(f'{entry[owner_keys[0]]}: set_list がありません')
        for s in set_list:
            unknown = set(s) - SET_KEYS
            if unknown:
                raise cp.PatchError(f'set_list の未対応のキー {sorted(unknown)}')

        for set_info, conditions in groupSetList(set_list):
            desc = _check_text(set_info.get('desc'), '説明文')
            payload = effectPayload(kind, desc, _capability_records(dat, set_info.get('capabilities') or []))
            can_reuse = not set_info.get('separate') and not set_info.get('time_effects')
            effect_id = reusable.get((kind, payload)) if can_reuse else None
            if effect_id is None:
                if kind == KIND_ITEM:
                    item_id += 1
                    effect_id = item_id
                    out.item_lines.append(f'ItemObjNew[{effect_id}] = [{effect_id},100,{payload}];')
                else:
                    card_id += 1
                    effect_id = card_id
                    out.card_lines.append(f'CardObjNew[{effect_id}] = [{effect_id},100,{payload}];')
                if can_reuse:
                    reusable[(kind, payload)] = effect_id
            effect_signed = effect_id if kind == KIND_ITEM else -effect_id
            for time_effect in set_info.get('time_effects') or []:
                time_id += 1
                out.timeitem_lines.extend(buildTimeItemRecord(
                    time_id, 1 if kind == KIND_ITEM else 2, effect_id, time_effect))

            for entity_list in conditions:
                if not entity_list:
                    raise cp.PatchError(f'{owner.name}: セットの条件（entity_list）が空です')
                partners = [dat.resolve_entity(e, 'セットの相手') for e in entity_list]
                key = tuple(sorted([owner_signed] + [dat.signed(p) for p in partners]))
                if key in existing:
                    raise cp.PatchError(
                        f'{owner.name} + {"/".join(str(p.name) for p in partners)}: 同じ組み合わせのセットが既にあります'
                        f'（w_SE の効果 {existing[key].rec_id}）。値や説明文の変更は capability_patch.py を使ってください')
                if key in made:
                    raise cp.PatchError(
                        f'{owner.name} + {"/".join(str(p.name) for p in partners)}: 同じ組み合わせがセット追加.yaml内で重複しています')
                set_id += 1
                made[key] = set_id
                signed = [dat.signed(p) for p in partners]
                out.itemset_lines.append(f'w_SE[{set_id}] = [{effect_signed},{owner_signed},'
                                         + ''.join(f'{x},' for x in signed) + '];')
                for member in [owner] + partners:
                    map_ids.setdefault((member.kind, member.id), []).append(set_id)
                out.summary.append(
                    f'w_SE[{set_id}] {owner.name} + {" + ".join(str(p.name) for p in partners)}'
                    f' → {"item" if kind == KIND_ITEM else "card"}の効果 {effect_id}')

    out.itemset_lines.extend(buildPartnerMapLines(map_ids, defined_items, defined_cards))
    return out


def load_entries(path: str) -> list:
    with open(path, encoding='utf-8') as f:
        cfg = yaml.safe_load(f) or {}
    entries = cfg.get('set_add_list')
    if not isinstance(entries, list) or not entries:
        raise cp.PatchError(f'{path} に set_add_list がありません')
    return entries


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description='既存同士のセット効果を追加する')
    p.add_argument('--engine-dir', default=cp.ENGINE_DIR)
    p.add_argument('--yaml', default=DEFAULT_YAML)
    p.add_argument('--out-dir', default=SCRIPT_DIR, help='output_*.dat.js の出力先')
    p.add_argument('--dry-run', action='store_true', help='書き出さずに内容だけ表示する')
    args = p.parse_args(argv)
    try:
        dat = cp.load_dat(args.engine_dir)
        itemset_text = cp.read_text(cp.dat_paths(args.engine_dir)['itemset'])
        ctx = Context(dat, itemset_text, loadReusableEffects(args.engine_dir))
        out = plan_additions(ctx, load_entries(args.yaml))
    except cp.PatchError as e:
        print(f'エラー（何も書き出しません）: {e}', file=sys.stderr)
        return 2
    for line in out.summary:
        print('  + ' + line)
    print(f'--- セット {len(out.summary)}件、card効果 {len(out.card_lines)}件、item効果 {len(out.item_lines)}件、'
          f'時限効果 {sum(1 for l in out.timeitem_lines if l.startswith("ITEM_SP_TIME_OBJ["))}件 ---')
    for kind, lines in (('item', out.item_lines), ('card', out.card_lines), ('timeitem', out.timeitem_lines)):
        if lines and item_source.named(cp.read_text(cp.dat_paths(args.engine_dir)[kind])):
            lines[:] = item_source.expanded_lines(lines, kind)
    if args.dry_run:
        for title, lines in (('card.dat.js', out.card_lines), ('item.dat.js', out.item_lines),
                             ('itemset.dat.js', out.itemset_lines), ('timeitem.dat.js', out.timeitem_lines)):
            print(f'\n--- {title} ---')
            print('\n'.join(lines))
        print('\n(--dry-run: 書き出しなし)')
        return 0
    for name, lines in (('output_card.dat.js', out.card_lines), ('output_item.dat.js', out.item_lines),
                        ('output_itemset.dat.js', out.itemset_lines), ('output_timeitem.dat.js', out.timeitem_lines)):
        with open(os.path.join(args.out_dir, name), 'w', encoding='utf-8') as f:
            f.write('\n'.join(lines))
    print(f'書き出し: {args.out_dir} の output_card / output_item / output_itemset / output_timeitem .dat.js（dat.js 本体は変更していません）')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
