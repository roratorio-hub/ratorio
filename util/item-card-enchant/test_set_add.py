import io
import os
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout

import capability_patch as cp
import set_add as sa
from test_capability_patch import SKILL_TEXT, TIMEITEM_TEXT

ITEM_TEXT = '''export const ItemObjNew = [
	[100,60,162,100,0,1,100,200,"テストアーマー","テスト","",243,7,0],
	[101,100,0,0,0,0,0,0,0,0,"",0],
];
ItemObjNew[102] = [102,60,162,100,0,1,100,200,"もう一つの防具","モウ","",0];
'''

CARD_TEXT = '''export const CardObjNew = [
	[10,99,"エンチャントA","A","",0],
	[11,200,"カードB","B","",0],
	[12,200,"カードC","C","",0],
	[13,200,"カードD","D","",0],
	[14,100,0,"","",20100,100,0],
];
CardObjNew[15] = [15,99,"既存の相手","E","",0];
'''

ITEMSET_TEXT = '''export const w_SE = [
	[],
	[-14,-10,-15],
];
w_SE[2] = [101,100,-15,];
ItemIdToSetIdMap[100] = [2,];
CardIdToSetIdMap[10] = [1,];
CardIdToSetIdMap[15] = [1,2,];
'''


def make_dat():
    return cp.Dat(ITEM_TEXT, CARD_TEXT, ITEMSET_TEXT, SKILL_TEXT, TIMEITEM_TEXT)


def make_ctx(**kw):
    return sa.Context(dat=make_dat(), itemset_text=ITEMSET_TEXT, reusable={}, **kw)


def entry(owner, *sets):
    return {**owner, 'set_list': [dict(s) for s in sets]}


def cond(**kw):
    return {'entity_list': [kw]}


class PlanTest(unittest.TestCase):
    def test_カードが本体のセットはカードの効果レコードとw_SEと逆引きを作る(self):
        e = entry({'card_name': 'カードB'}, {**cond(card_name='エンチャントA'),
                                           'capabilities': [{'name': 'MAXHP増加', 'value': 15}]})
        out = sa.plan_additions(make_ctx(), [e])
        self.assertEqual(out.card_lines, ['CardObjNew[16] = [16,100,0,"","",15,15,0];'])
        self.assertEqual(out.item_lines, [])
        self.assertEqual(out.itemset_lines[0], 'w_SE[3] = [-16,-11,-10,];')
        self.assertIn('CardIdToSetIdMap[10] = CardIdToSetIdMap[10].concat([3]);', out.itemset_lines)

    def test_本体の逆引きが未定義なら代入にする_定義済みならconcatにする(self):
        e = entry({'card_name': 'カードB'}, cond(card_name='エンチャントA'))
        out = sa.plan_additions(make_ctx(), [e])
        self.assertIn('CardIdToSetIdMap[11] = [3,];', out.itemset_lines)
        self.assertIn('CardIdToSetIdMap[10] = CardIdToSetIdMap[10].concat([3]);', out.itemset_lines)

    def test_アイテムが本体ならアイテムの効果レコードを作りカードの逆引きも足す(self):
        e = entry({'item_name': 'もう一つの防具'}, {**cond(card_name='エンチャントA'),
                                                  'desc': '説明', 'capabilities': [{'name': 'MAXHP増加', 'value': 5}]})
        out = sa.plan_additions(make_ctx(), [e])
        self.assertEqual(out.item_lines, ['ItemObjNew[103] = [103,100,0,0,0,0,0,0,0,0,"説明",15,5,0];'])
        self.assertEqual(out.itemset_lines[0], 'w_SE[3] = [103,102,-10,];')
        self.assertIn('ItemIdToSetIdMap[102] = [3,];', out.itemset_lines)

    def test_効果が同じセットは1つの効果レコードを共有する(self):
        caps = [{'name': 'MAXHP増加', 'value': 15}]
        e = entry({'card_name': 'カードB'},
                  {**cond(card_name='エンチャントA'), 'capabilities': caps},
                  {**cond(card_name='カードC'), 'capabilities': caps})
        out = sa.plan_additions(make_ctx(), [e])
        self.assertEqual(len(out.card_lines), 1)
        self.assertEqual(out.itemset_lines[:2], ['w_SE[3] = [-16,-11,-10,];', 'w_SE[4] = [-16,-11,-12,];'])

    def test_separateを付けると同じ効果でも別の効果レコードになる(self):
        caps = [{'name': 'MAXHP増加', 'value': 15}]
        e = entry({'card_name': 'カードB'},
                  {**cond(card_name='エンチャントA'), 'capabilities': caps, 'separate': True},
                  {**cond(card_name='カードC'), 'capabilities': caps, 'separate': True})
        out = sa.plan_additions(make_ctx(), [e])
        self.assertEqual(len(out.card_lines), 2)

    def test_複数の本体を続けて処理するとIDが連番になり同じ効果は共有される(self):
        caps = [{'name': 'MAXHP増加', 'value': 15}]
        out = sa.plan_additions(make_ctx(), [
            entry({'card_name': 'カードB'}, {**cond(card_name='エンチャントA'), 'capabilities': caps}),
            entry({'card_name': 'カードC'}, {**cond(card_name='エンチャントA'), 'capabilities': caps}),
            entry({'card_name': 'カードD'}, {**cond(card_name='エンチャントA'), 'capabilities': [{'name': 'MAXSP増加', 'value': 1}]}),
        ])
        self.assertEqual(len(out.card_lines), 2)
        rows = [l for l in out.itemset_lines if l.startswith('w_SE')]
        self.assertEqual(rows, ['w_SE[3] = [-16,-11,-10,];', 'w_SE[4] = [-16,-12,-10,];', 'w_SE[5] = [-17,-13,-10,];'])
        self.assertIn('CardIdToSetIdMap[10] = CardIdToSetIdMap[10].concat([3,4,5]);', out.itemset_lines)

    def test_entity_list_anyは候補ごとの条件に展開される(self):
        e = entry({'card_name': 'カードB'}, {'entity_list_any': [{'card_name': 'エンチャントA'}, {'card_name': 'カードC'}],
                                           'desc': '説明'})
        out = sa.plan_additions(make_ctx(), [e])
        self.assertEqual(len(out.card_lines), 1)
        rows = [l for l in out.itemset_lines if l.startswith('w_SE')]
        self.assertEqual(rows, ['w_SE[3] = [-16,-11,-10,];', 'w_SE[4] = [-16,-11,-12,];'])

    def test_ID指定でも本体を解決できる(self):
        out = sa.plan_additions(make_ctx(), [entry({'card_id': 11}, {**cond(card_id=10), 'desc': 'x'})])
        self.assertEqual(out.itemset_lines[0], 'w_SE[3] = [-16,-11,-10,];')

    def test_スキル名でskills指定もできる(self):
        e = entry({'card_name': 'カードB'}, {**cond(card_name='エンチャントA'), 'capabilities': [
            {'name': 'スキルダメージ増加', 'skills': ['ホークブーメラン', 'ワイルドウォーク'], 'value': 1, 'per_lv': 5}]})
        out = sa.plan_additions(make_ctx(), [e])
        self.assertIn('50000000006046,1,', out.card_lines[0])
        self.assertIn('50000000006291,1,', out.card_lines[0])

    def test_既に同じ組み合わせのセットがあるとエラー(self):
        e = entry({'card_name': 'エンチャントA'}, {**cond(card_name='既存の相手'), 'desc': 'x'})
        with self.assertRaisesRegex(cp.PatchError, '既に'):
            sa.plan_additions(make_ctx(), [e])

    def test_同じ組み合わせを本体と相手を入れ替えて既存と判定する(self):
        e = entry({'card_name': 'エンチャントA'}, {**cond(card_name='既存の相手'), 'desc': 'x'})
        e2 = entry({'card_name': '既存の相手'}, {**cond(card_name='エンチャントA'), 'desc': 'x'})
        for x in (e, e2):
            with self.assertRaises(cp.PatchError):
                sa.plan_additions(make_ctx(), [x])

    def test_YAML内で同じ組み合わせを2回書くとエラー(self):
        e = entry({'card_name': 'カードB'}, {**cond(card_name='エンチャントA'), 'desc': 'x'},
                  {**cond(card_name='エンチャントA'), 'desc': 'y'})
        with self.assertRaisesRegex(cp.PatchError, '重複'):
            sa.plan_additions(make_ctx(), [e])

    def test_時限効果は効果レコードを共有せず時限効果のレコードも作る(self):
        te = [{'name': '時限テスト', 'explain': '10秒間、固定詠唱時間 -100%',
               'capabilities': [{'name': '固定詠唱割合減少', 'value': 100}]}]
        out = sa.plan_additions(make_ctx(), [
            entry({'card_name': 'カードB'}, {**cond(card_name='エンチャントA'), 'time_effects': te}),
            entry({'card_name': 'カードC'}, {**cond(card_name='エンチャントA'), 'time_effects': te}),
        ])
        self.assertEqual(len(out.card_lines), 2)
        self.assertEqual(out.timeitem_lines, [
            'ITEM_SP_TIME_OBJ[8] = [8,"時限テスト","10秒間、固定詠唱時間 -100%",[[2,16]],382,100,0];',
            'ITEM_SP_TIME_OBJ_SORT.push(8);',
            'ITEM_SP_TIME_OBJ[9] = [9,"時限テスト","10秒間、固定詠唱時間 -100%",[[2,17]],382,100,0];',
            'ITEM_SP_TIME_OBJ_SORT.push(9);',
        ])

    def test_アイテムが本体の時限効果の出所はアイテム(self):
        te = [{'name': '時限', 'explain': '説明'}]
        out = sa.plan_additions(make_ctx(), [entry({'item_name': 'もう一つの防具'},
                                                   {**cond(card_name='エンチャントA'), 'time_effects': te})])
        self.assertIn('[[1,103]]', out.timeitem_lines[0])

    def test_存在しない名前やあいまいな名前はエラー(self):
        for bad in (entry({'card_name': '無い'}, cond(card_name='エンチャントA')),
                    entry({'card_name': 'カードB'}, cond(card_name='無い')),
                    entry({'card_name': 'カードB'}, {'entity_list': []})):
            with self.subTest(bad=bad), self.assertRaises(cp.PatchError):
                sa.plan_additions(make_ctx(), [bad])

    def test_既存の効果レコードと同じ内容は再利用する(self):
        reusable = {('card', '0,"","",15,15,0'): 14}
        ctx = sa.Context(dat=make_dat(), itemset_text=ITEMSET_TEXT, reusable=reusable)
        e = entry({'card_name': 'カードB'}, {**cond(card_name='エンチャントA'), 'capabilities': [{'name': 'MAXHP増加', 'value': 15}]})
        out = sa.plan_additions(ctx, [e])
        self.assertEqual(out.card_lines, [])
        self.assertEqual(out.itemset_lines[0], 'w_SE[3] = [-14,-11,-10,];')


class CommandTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        root = self.tmp.name
        for rel, text in (('equip/item.dat.js', ITEM_TEXT), ('equip/card.dat.js', CARD_TEXT),
                          ('equip/itemset.dat.js', ITEMSET_TEXT), ('skill/skill.dat.js', SKILL_TEXT),
                          ('equip/timeitem.dat.js', TIMEITEM_TEXT)):
            os.makedirs(os.path.dirname(os.path.join(root, rel)), exist_ok=True)
            with open(os.path.join(root, rel), 'w', encoding='utf-8') as f:
                f.write(text)
        self.yaml = os.path.join(root, 'set.yaml')
        self.out = os.path.join(root, 'out')
        os.makedirs(self.out)

    def run_cli(self, *argv):
        out, err = io.StringIO(), io.StringIO()
        with redirect_stdout(out), redirect_stderr(err):
            code = sa.main(['--engine-dir', self.tmp.name, '--out-dir', self.out, *argv])
        return code, out.getvalue(), err.getvalue()

    def write_yaml(self, body):
        with open(self.yaml, 'w', encoding='utf-8') as f:
            f.write(body)

    BODY = '''set_add_list:
  - card_name: カードB
    set_list:
      - set:
        entity_list:
          - card_name: エンチャントA
        capabilities:
          - {name: MAXHP増加, value: 15}
'''

    def read(self, name):
        with open(os.path.join(self.out, name), encoding='utf-8') as f:
            return f.read()

    def test_出力ファイルを書き出し_dat本体は変更しない(self):
        self.write_yaml(self.BODY)
        code, out, _ = self.run_cli('--yaml', self.yaml)
        self.assertEqual(code, 0)
        self.assertEqual(self.read('output_card.dat.js'), 'CardObjNew[16] = [16,100,0,"","",15,15,0];')
        self.assertIn('w_SE[3] = [-16,-11,-10,];', self.read('output_itemset.dat.js'))
        self.assertEqual(self.read('output_item.dat.js'), '')
        self.assertEqual(self.read('output_timeitem.dat.js'), '')
        with open(os.path.join(self.tmp.name, 'equip/card.dat.js'), encoding='utf-8') as f:
            self.assertEqual(f.read(), CARD_TEXT)

    def test_dry_runは何も書き出さない(self):
        self.write_yaml(self.BODY)
        code, out, _ = self.run_cli('--yaml', self.yaml, '--dry-run')
        self.assertEqual(code, 0)
        self.assertEqual(os.listdir(self.out), [])
        self.assertIn('w_SE[3]', out)

    def test_エラーのときは何も書き出さず終了コード2(self):
        self.write_yaml(self.BODY.replace('エンチャントA', '無い'))
        code, _, err = self.run_cli('--yaml', self.yaml)
        self.assertEqual(code, 2)
        self.assertEqual(os.listdir(self.out), [])
        self.assertIn('無い', err)


if __name__ == '__main__':
    unittest.main()
