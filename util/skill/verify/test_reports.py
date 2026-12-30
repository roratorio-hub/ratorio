import tempfile
import unittest
from pathlib import Path

from reports import article_url, extract, find_articles, parse
from check import analyze, render


class Verify(unittest.TestCase):
    def test_import(self):
        with tempfile.TemporaryDirectory() as temp:
            p = Path(temp, "data.csv")
            p.write_text(f'回答,"{article_url(12)}\n{article_url(13)}"\n'
                         f'{article_url(12)}\nhttps://example.org/blog-entry-77.html', encoding="utf-8-sig")
            self.assertEqual(find_articles([str(p)]), [12, 13])

    def test_parse(self):
        doc = extract("""<title>テストのスキル倍率調査</title>
        <div class="entry">Lv1＝通常倍率＋Pow×10</div>
        <div class="entry_more">項番,Lv,通常攻撃,Pow,スキルLv,スキルLv毎の公式の倍率,実測ダメージ,実測ダメージ（1Hit）,,備考<br>
        1,200,100,10,1,500%,2400,1200,,<br>2,200,100,10,1,500%,2400,不明,,</div>
        <div id="comments">3,200,100,10,1,500%,2400,1200,,</div>""")
        rows, warnings, formulas = parse(1, doc)
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["damage"], 1200)
        self.assertEqual(rows[0]["name"], "テスト")
        self.assertEqual(len(warnings), 1)
        self.assertEqual(len(formulas), 1)

    def test_per_row_skill_and_buffs(self):
        data = {"title": "複数スキル", "lines": [
            "項番,スキル,Lv,ボルトLv1のダメージ,Spl,スキルLv,上位精霊有無,実測ダメージ,スキルLv毎の公式の倍率",
            "1,テラドライブ,200,100,20,2,有,1000,500%",
            "2,ダイヤモンドストーム,200,100,20,2,無,1000,500%",
            "項番,スキル,Lv,通常攻撃,Pow,スキルLv,リサーチレポート有無,敵の種族,実測ダメージ,スキルLv毎の公式の倍率",
            "3,アシディファイドゾーン(地),200,100,20,2,有,不死,1000,500%",
        ]}
        cases, warnings, _ = parse(1, data)
        self.assertFalse(warnings)
        self.assertEqual([c["used"] for c in cases], [{"SERE": 16}, {"SERE": 0}, {"RESEARCH_REPORT": 1}])
        self.assertEqual(cases[2]["race"], "UNDEAD")

    def test_unfamiliar_condition_is_not_defaulted(self):
        doc = {"title": "テスト", "lines": [
            "項番,Lv,通常攻撃,Pow,スキルLv,新しい強化条件,実測ダメージ,スキルLv毎の公式の倍率",
            "1,200,100,10,1,有,1200,500%",
        ]}
        rows, warnings, _ = parse(1, doc)
        self.assertFalse(rows)
        self.assertIn("新しい強化条件", warnings[0])

    def test_report(self):
        case = dict(article=2, name="<b>skill</b>", index=1, base=200, stat={"Pow": 10},
                    lv=1, basis=100, damage=1200, learned={}, used={}, option=0, hp=0, sp=0)
        before = analyze([case], [dict(calculated=1199, delta=-1)], [])
        now = analyze([case], [dict(calculated=1200, delta=0)], before)
        self.assertEqual(now[0]["change"], "前回 1199")
        self.assertEqual(now[0]["state"], "一致")
        self.assertEqual(analyze([dict(case, base=201)], [dict(delta=0)], before)[0]["change"], "新規・条件変更")
        summary, page = render(now, [dict(article=2, title="<script>", formulas=[], warnings=[])])
        self.assertIn("一致 1", summary)
        self.assertIn("&lt;script&gt;", page)
        self.assertNotIn("<b>skill", page)
