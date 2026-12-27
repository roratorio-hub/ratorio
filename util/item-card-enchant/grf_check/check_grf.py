"""pygrf の更新分を計算機の装備・カード・エンチャントと照合する。書き込みは行わない。"""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
from difflib import unified_diff
from html import unescape
import json
from pathlib import Path
import re
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from capability_patch import ENGINE_DIR, Rec, parse_records
from craft_util import loadEquipmentTypeDict


EQUIPMENT = loadEquipmentTypeDict()
OTHER_EQUIPMENT = {'兜', 'シャドウ', '剣', '槍', '斧', '肩に掛けるもの'}


def generated_dir(source: Path) -> Path:
    """出力ルートなら最新の日付を採用。最新回が未完成でも古い回に戻らない。"""
    if (source / 'item.json').is_file():
        return source
    if (source / 'generated').is_dir():
        return source / 'generated'
    dates = [p for p in source.iterdir() if re.fullmatch(r'[0-9]{8}', p.name) and p.is_dir()]
    if not dates:
        raise ValueError(f'{source} に日付フォルダまたは generated がありません')
    return max(dates) / 'generated'


def load_items(directory: Path) -> dict:
    items = json.loads((directory / 'item.json').read_text(encoding='utf-8-sig'))
    if not isinstance(items, dict) or not items:
        raise ValueError('item.json にアイテム一覧がありません')
    for key, item in items.items():
        if not isinstance(item, dict) or str(item.get('id')) != key or not key.isdecimal():
            raise ValueError(f'item.json の ID が不正です ({key})')
        for field in ('displayname', 'type', 'description'):
            value = item.get(field)
            if not isinstance(value, str) or (field != 'description' and not value.strip()):
                raise ValueError(f'item.json の {field} が不正です (GRF ID {key})')
    return items


def changed_items(directory: Path, items: dict):
    path = directory / 'item_diff.json'
    if not path.exists():
        raise ValueError(f'{path} がありません。初回は --all で全件照合できます')
    diff = json.loads(path.read_text(encoding='utf-8-sig'))
    if diff['summary']['target_items'] != len(items) or diff['summary']['total_changes'] != len(diff['items']):
        raise ValueError('item_diff.json の集計とデータの件数が一致しません')
    seen = set()
    for entry in diff['items']:
        change = entry['change']
        key = str(entry['id'])
        if key in seen:
            raise ValueError(f'item_diff.json に GRF ID {key} が重複しています')
        seen.add(key)
        item = items.get(key)
        fields = entry.get('fields', {})
        if change == 'removed' and item is None and str(entry['before']['id']) == key:
            yield entry['before'], change, fields
        elif change == 'added' and item and item == entry['after']:
            yield item, change, fields
        elif change == 'modified' and item and fields and all(
                item.get(k) == v['after'] for k, v in fields.items()):
            yield item, change, fields
        else:
            raise ValueError(f'item_diff.json と item.json が一致しません (GRF ID {key})')


def lookup_key(item: dict) -> tuple[str, str] | None:
    """GRF ID と計算機の ID は別体系。計算機のテーブルと表示名で照合する。"""
    name = item['displayname'].strip()
    kind = item['type'].strip()
    if kind == 'カード' or item.get('is_card') or item.get('is_enchant'):
        return 'card', name
    if kind in EQUIPMENT or kind in OTHER_EQUIPMENT:
        return 'item', name
    return None


def load_index(equip_dir: Path) -> dict:
    index = defaultdict(list)
    for table in ('item', 'card'):
        js = (equip_dir / f'{table}.dat.js').read_text(encoding='utf-8')
        _, records = parse_records(js, table)
        if not records:
            raise ValueError(f'{table}.dat.js にレコードが見つかりません')
        for rec in records:
            if rec.name and rec.rtype not in (100, 999):  # セット・廃止
                name = rec.name
                # 初期のシャドウ装備は接頭辞なし。同名の一般装備とは区別する。
                if table == 'item' and 70 <= rec.rtype <= 83 and not name.startswith('[シャドウ]'):
                    name = '[シャドウ] ' + name
                index[table, name].append(rec)
    return index


def description(text: str) -> str:
    return unescape(re.sub(r'</?span\b[^>]*>', '', text))


def slot_description(item: dict) -> str:
    """装備情報欄のスロット数だけを除き、効果中の数字は比較に残す。"""
    text = description(item['description']).strip()
    footer = re.search(r'(?m)^系列\s*[:：]', text)
    if not footer:
        return text
    meta = re.sub(rf"スロット\s*[:：]\s*{item['slot']}(?!\d)", 'スロット', text[footer.end():])
    return text[:footer.end()] + meta


def slot_candidates(items, index: dict):
    """同名の2種類がスロット以外で一致し、計算機に片方しか表示されない装備を拾う。"""
    groups = defaultdict(list)
    for item in items:
        key = lookup_key(item)
        if key and key[0] == 'item':
            groups[key].append(item)
    for key, group in groups.items():
        records = index.get(key, [])
        if len(group) != 2 or len(records) != 1:
            continue
        a, b = group
        slots = {i.get('slot'): i['id'] for i in group}
        if len(slots) != 2 or not all(type(s) is int and 0 <= s <= 4 for s in slots):
            continue
        current = records[0].toks[5].text.strip()
        if current not in map(str, slots):
            continue
        # 古い装備では片方にしか収録されない補助項目がある。双方で取得できた値は一致が必要。
        common = (a.keys() & b.keys()) - {'id', 'slot', 'description'}
        if any(a[k] != b[k] for k in common):
            continue
        texts = {slot_description(i) for i in group}
        if len(texts) == 1 and '' not in texts:
            yield records[0].id, key[1], current, slots


def differences(item: dict, rec: Rec) -> list[str]:
    """装備の基本項目だけを比較する。能力中の Atk 等と混同しないよう系列以降に限る。"""
    if rec.kind != 'item':
        return []
    kind = item['type'].strip()
    if kind == '兜':
        kind = item.get('position', '').strip()
    elif kind == 'シャドウ':
        kind += item.get('position', '').strip()
    footer = re.split(r'(?m)^系列\s*[:：]', description(item.get('description', '')))[1:]
    stats = dict(re.findall(r'(?:^|\s)(Atk|Def|攻撃|武器レベル|重量|要求レベル|スロット)\s*[:：]\s*(\d+)(?![\d.])',
                            footer[-1] if footer else ''))
    power = 'Atk' if rec.rtype < 50 else 'Def'
    fields = [
        (1, '部位コード', EQUIPMENT.get(kind)),
        (3, power, stats.get(power, stats.get('攻撃') if power == 'Atk' else None)),
        (4, '武器レベル', stats.get('武器レベル')),
        (5, 'スロット', item.get('slot', stats.get('スロット'))),
        (6, '重量', stats.get('重量')),
        (7, '要求レベル', stats.get('要求レベル')),
    ]
    result = []
    for column, label, expected in fields:
        if expected is None:
            continue
        actual = rec.toks[column].text.strip()
        # 武器レベルは下1桁。上位にはエンチャント等の情報が入る。
        if column == 4:
            actual = str(int(actual) % 10)
        # GetSlotText と同じく、32 ならスロット2・3の両方に対応する。
        if column == 5 and str(expected) in set(actual):
            continue
        if str(expected) != actual:
            result.append(f'{label} {actual}→{expected}')
    return result


def find_records(item: dict, key: tuple[str, str], index: dict) -> list[Rec]:
    table, name = key
    candidates = index.get(key, [])
    if not candidates and table == 'card' and item['type'] == 'カード':
        candidates = index.get((table, name.removesuffix('カード')), [])
    return candidates


def review(item: dict, change: str, fields: dict, index: dict, names: Counter):
    key = lookup_key(item)
    if key is None:
        return '対象外', [], []
    candidates = find_records(item, key, index)
    old = fields.get('displayname', {}).get('before')
    if old:
        candidates = candidates + find_records(item, (key[0], old.strip()), index)
    ids = sorted({f'{rec.kind}#{rec.id}' for rec in candidates})
    if change == 'removed':
        return '削除確認', ids, []
    if 'displayname' in fields:
        return '改名確認', ids, [f'旧名 {old}']
    if len(candidates) > 1 or names[key] > 1:
        return '同名確認', ids, []
    if not candidates:
        return '新規候補', ids, []
    delta = differences(item, candidates[0])
    if delta:
        return '訂正候補', ids, delta
    if change == 'modified':
        return '変更確認', ids, list(fields)
    return '登録あり', ids, []


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path, help='pygrf の出力ルート、日付フォルダ、または generated')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--all', action='store_true', help='更新分に限らず全件照合')
    mode.add_argument('--slots', action='store_true', help='全件から同名装備のスロット表記漏れを抽出')
    mode.add_argument('--id', type=int, help='指定した GRF ID の作業用テキストを表示')
    mode.add_argument('--details', action='store_true', help='更新分と説明文の変更箇所を表示')
    args = parser.parse_args(argv)
    try:
        directory = generated_dir(args.source)
        items = load_items(directory)
        if args.id is not None:
            if str(args.id) not in items:
                parser.error(f'GRF ID {args.id} は見つかりません')
            item = items[str(args.id)]
            print(f"// {item['displayname']}\n{description(item['description'])}")
            return
        # 照合結果を共有する場合にもローカルの絶対パスを含めない。
        if re.fullmatch(r'[0-9]{8}', directory.parent.name):
            print(f'対象日 {directory.parent.name}')
        index = load_index(Path(ENGINE_DIR) / 'equip')
        if args.slots:
            candidates = sorted(slot_candidates(items.values(), index))
            for item_id, name, current, slots in candidates:
                expected = '・'.join(map(str, sorted(slots)))
                print(f'item#{item_id}', name, f'{current}→{expected}',
                      *(f'S{s}=GRF#{slots[s]}' for s in sorted(slots)), sep='\t')
            print(f'スロット表記の確認候補 {len(candidates)} 件')
            return
        rows = ([(i, 'all', {}) for i in items.values()] if args.all
                else list(changed_items(directory, items)))
        names = Counter(lookup_key(i) for i in items.values())
        counts = Counter()
        for item, change, fields in rows:
            status, ids, notes = review(item, change, fields, index, names)
            counts[status] += 1
            if status in ('対象外', '登録あり'):
                continue
            print(status, f"GRF#{item['id']}", ','.join(ids) or '-', item['displayname'], *notes, sep='\t')
            if args.details and 'description' in fields:
                before, after = [description(fields['description'][k] or '').splitlines() for k in ('before', 'after')]
                for line in unified_diff(before, after, '更新前', '更新後', n=1, lineterm=''):
                    print(line)
        print(f'対象データ {len(rows)} 件', *(f'{k} {v} 件' for k, v in counts.items()), sep=' / ')
    except (OSError, ValueError, TypeError, KeyError) as exc:
        parser.error(str(exc))


if __name__ == '__main__':
    main()
