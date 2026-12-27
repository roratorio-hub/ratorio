import io
import json
from collections import Counter
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import check_grf as check


SWORD = {
    'id': 123456, 'type': '短剣', 'displayname': 'テスト武器', 'slot': 2,
    'description': 'Atk : 40\n系列 : 短剣\n武器レベル : 4\nAtk : 50 Matk : 90\n'
                   '重量 : <span style="color:#777777">30</span>\n要求レベル : 10',
}
CARD = {'id': 999, 'type': 'カード', 'displayname': 'テストカード', 'description': '新しい効果'}


class GrfCheckTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.directory = self.root / '20261208' / 'generated'
        self.directory.mkdir(parents=True)
        equip = self.root / 'equip'
        equip.mkdir()
        (equip / 'item.dat.js').write_text('''
            [11,1,0,50,1400004,32,30,10,"テスト武器","","",0],
            [12,77,0,0,0,0,0,0,"同名鎧","","",0],
            [13,60,0,0,0,0,0,0,"同名鎧","","",0],
            ItemObjNew[14] = [14,50,0,5,0,1,20,80,"試験兜","","",0];
            [15,100,0,0,0,0,0,0,"セット","","",0],
        ''', encoding='utf-8')
        (equip / 'card.dat.js').write_text('''
            [15,1,"テスト","","",0],
            CardObjNew[16] = [16,99,"効果","","",0];
        ''', encoding='utf-8')
        self.index = check.load_index(equip)
        self.items = {str(i['id']): i for i in [SWORD, CARD]}
        (self.directory / 'item.json').write_text(json.dumps(self.items, ensure_ascii=False), encoding='utf-8-sig')

    def assess(self, item, change='added', fields=None):
        return check.review(item, change, fields or {}, self.index, Counter())

    def write_diff(self, *changes):
        payload = {'items': changes, 'summary': {'target_items': 2, 'total_changes': len(changes)}}
        (self.directory / 'item_diff.json').write_text(json.dumps(payload), encoding='utf-8')

    def test_multislot_and_packed_weapon_level(self):
        self.assertEqual(self.assess(SWORD), ('登録あり', ['item#11'], []))
        self.assertEqual(self.assess(dict(SWORD, slot=3))[0], '登録あり')
        self.assertEqual(self.assess(dict(SWORD, slot=1))[2], ['スロット 32→1'])

    def test_basic_fields_are_compared_only_in_footer(self):
        item = dict(SWORD, description='Def : 80\n系列 : 兜\nDef : 8 Mdef : 3\n重量 : 50\n要求レベル : 90',
                    type='兜', position='上段', slot=1, displayname='試験兜')
        self.assertEqual(self.assess(item),
                         ('訂正候補', ['item#14'], ['Def 5→8', '重量 20→50', '要求レベル 80→90']))
        self.assertEqual(self.assess(dict(SWORD, description='Atk : 123'))[0], '登録あり')

    def test_table_specific_names(self):
        self.assertEqual(self.assess(CARD)[1], ['card#15'])
        enchant = dict(CARD, type='消耗品/その他', displayname='効果', is_enchant=True)
        self.assertEqual(self.assess(enchant)[1], ['card#16'])
        self.assertEqual(self.assess(dict(enchant, is_enchant=False))[0], '対象外')
        self.assertEqual(self.assess(dict(SWORD, displayname='セット'))[0], '新規候補')
        shadow = dict(SWORD, type='シャドウ', displayname='[シャドウ] 同名鎧')
        self.assertEqual(self.assess(shadow)[1], ['item#12'])

    def test_ambiguous_names_never_suggest_a_correction(self):
        duplicate = Counter({check.lookup_key(SWORD): 2})
        self.assertEqual(check.review(SWORD, 'added', {}, self.index, duplicate)[0], '同名確認')
        self.index['item', 'テスト武器'] *= 2
        self.assertEqual(self.assess(SWORD)[0], '同名確認')

    def test_slot_pairs_report_only_the_missing_variant(self):
        pair = {str(n): dict(id=n, displayname='試験兜', type='兜', position='上段', slot=n,
                            description=f'系列 : 兜\nスロット : <span>{n}</span>') for n in (1, 0)}
        (self.directory / 'item.json').write_text(json.dumps(pair), encoding='utf-8')
        with patch.object(check, 'ENGINE_DIR', self.root), redirect_stdout(io.StringIO()) as output:
            check.main([str(self.root), '--slots'])
        self.assertIn('item#14\t試験兜\t1→0・1\tS0=GRF#0\tS1=GRF#1', output.getvalue())
        self.assertNotIn('系列', output.getvalue())
        self.assertEqual(list(check.slot_candidates([SWORD, dict(SWORD, id=1, slot=3)], self.index)), [])

    def test_slot_pairs_require_matching_equipment_and_effects(self):
        base = dict(SWORD, displayname='同名鎧', type='鎧', slot=0, description='効果\n系列 : 鎧')
        other = dict(base, id=456, slot=1)
        self.assertEqual(len(list(check.slot_candidates([base, other], self.index))), 1)
        for changed in (dict(other, description='別効果'), dict(other, type='靴'), dict(other, slot=0)):
            self.assertEqual(list(check.slot_candidates([base, changed], self.index)), [])
        self.assertEqual(list(check.slot_candidates([base, other, dict(other, slot=2)], self.index)), [])
        self.index['item', '同名鎧'] *= 2
        self.assertEqual(list(check.slot_candidates([base, other], self.index)), [])

    def test_slot_numbers_in_effects_are_not_ignored(self):
        items = [dict(id=n, type='鎧', displayname='同名鎧', slot=n,
                      description=f'条件スロット : {n}\n系列 : 鎧\nスロット : {n}') for n in (0, 1)]
        self.assertEqual(list(check.slot_candidates(items, self.index)), [])

    def test_removed_and_renamed_are_not_new_items(self):
        self.assertEqual(self.assess(CARD, 'removed')[0], '削除確認')
        fields = {'displayname': {'before': CARD['displayname'], 'after': '改名後カード'}}
        result = self.assess(dict(CARD, displayname='改名後カード'), 'modified', fields)
        self.assertEqual(result, ('改名確認', ['card#15'], ['旧名 テストカード']))

    def test_first_run_and_latest_incomplete(self):
        self.assertEqual(check.generated_dir(self.root), self.directory)
        self.assertEqual(check.generated_dir(self.directory.parent), self.directory)
        self.assertEqual(check.generated_dir(self.directory), self.directory)
        with self.assertRaisesRegex(ValueError, '--all'):
            list(check.changed_items(self.directory, self.items))
        (self.root / '20261215').mkdir()
        with self.assertRaises(FileNotFoundError):
            check.load_items(check.generated_dir(self.root))

    def test_disagreeing_files_are_rejected(self):
        self.write_diff({'id': SWORD['id'], 'change': 'added', 'after': dict(SWORD, slot=3)})
        with self.assertRaisesRegex(ValueError, '一致しません'):
            list(check.changed_items(self.directory, self.items))
        self.write_diff({'id': 31, 'change': 'removed', 'before': CARD})
        with self.assertRaisesRegex(ValueError, '一致しません'):
            list(check.changed_items(self.directory, self.items))

    def test_duplicate_changes_are_rejected(self):
        added = {'id': SWORD['id'], 'change': 'added', 'after': SWORD}
        self.write_diff(added, added)
        with self.assertRaisesRegex(ValueError, '重複'):
            list(check.changed_items(self.directory, self.items))

    def test_bad_input_reports_the_field_and_id(self):
        invalid = {'999': dict(CARD, type=None)}
        (self.directory / 'item.json').write_text(json.dumps(invalid), encoding='utf-8')
        with redirect_stderr(io.StringIO()) as error, self.assertRaises(SystemExit) as exit_code:
            check.main([str(self.root), '--all'])
        self.assertEqual(exit_code.exception.code, 2)
        self.assertIn('type が不正です (GRF ID 999)', error.getvalue())

    def test_cli_uses_grf_id_and_does_not_modify_inputs(self):
        self.write_diff({'id': SWORD['id'], 'change': 'added', 'after': SWORD},
                        {'id': CARD['id'], 'change': 'modified',
                         'fields': {'description': {'before': '古い効果', 'after': '新しい効果'}}})
        before = {p: p.read_bytes() for p in self.root.rglob('*') if p.is_file()}
        with patch.object(check, 'ENGINE_DIR', self.root), redirect_stdout(io.StringIO()) as output:
            check.main([str(self.root), '--details'])
            check.main([str(self.root), '--id', str(SWORD['id'])])
            check.main([str(self.root), '--all'])
        self.assertIn('変更確認\tGRF#999\tcard#15', output.getvalue())
        self.assertIn('対象日 20261208', output.getvalue())
        self.assertNotIn(str(self.root), output.getvalue())
        self.assertIn('-古い効果\n+新しい効果', output.getvalue())
        self.assertIn('// テスト武器', output.getvalue())
        self.assertIn('重量 : 30', output.getvalue())
        self.assertIn('登録あり 2 件', output.getvalue())
        self.assertEqual(before, {p: p.read_bytes() for p in self.root.rglob('*') if p.is_file()})


if __name__ == '__main__':
    unittest.main()
