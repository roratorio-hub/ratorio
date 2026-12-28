import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import grf
import proof


def measurement(**values):
    return dict(dict(name="試験", lv=1, article=10, index=1, stat={"Spl": 5}, official=100,
                     basis=100, damage=110, base=100, option=0, hp=0, sp=0, race=None,
                     learned={}, used={}), **values)


class ProofTests(unittest.TestCase):
    def test_interval(self):
        self.assertEqual(proof.interval(measurement(), 1), (110, 110))
        self.assertEqual(proof.interval(measurement(), 5), (110, 114))
        self.assertIsNone(proof.interval(measurement(damage=111), 5))
        self.assertIsNone(proof.interval(measurement(basis=1060, damage=301325), 1))
        self.assertIsNone(proof.interval(measurement(basis=0), 1))
        # 切り捨てで同じ値になる上下端を総当たりと照合する。
        for basis in [20, 100, 1413]:
            for count in [1, 5, 10]:
                for ratio in [1, 37, 130]:
                    damage = basis * ratio // (100 * count) * count
                    possible = [n for n in range(300) if basis * n // (100 * count) * count == damage]
                    self.assertEqual(proof.interval(measurement(basis=basis, damage=damage), count),
                                     (min(possible), max(possible)))

    def test_candidates(self):
        self.assertEqual(proof.candidates(measurement(), 1), {(2, "乗算先"), (2, "除算先")})
        self.assertEqual(proof.candidates(measurement(used={"BUFF": True}), 1), set())
        self.assertEqual(proof.candidates(measurement(base=230, damage=252), 1), {(2, "除算先")})
        self.assertEqual(proof.candidates(measurement(base=230, damage=253), 1), {(2, "乗算先")})

    def test_grf(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp, "generated", "skill.yaml")
            p.parent.mkdir()
            p.write_text("- id: SAMPLE\n  max_lv: 10\n", encoding="utf-8")
            self.assertEqual(proof.load_grf(Path(tmp))["SAMPLE"]["max_lv"], 10)
            p.write_text("- id: SAMPLE\n- id: SAMPLE\n", encoding="utf-8")
            with self.assertRaises(ValueError):
                proof.load_grf(p)

    def test_compare(self):
        m = measurement()
        result = dict(count=1, ref="SAMPLE", calculated=110, delta=0)
        before = [{"case": m, "result": {"calculated": 109}}]
        rows = proof.analyze([m, measurement(lv=3)], [result, {"error": "未対応"}], [])
        msg, cases, changes, attention = proof.compare(rows, before, {"SAMPLE": {"max_lv": 10}})
        self.assertIn("最大Lv 10", msg)
        self.assertIn("未対応", msg)
        self.assertEqual((cases, changes, attention), ([m], 1, 1))
        before[0]["case"] = measurement(stat={"Spl": 42})
        self.assertEqual(proof.compare(rows, before, None)[2], 0)

    def test_replay(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp, "regression.json")
            path.write_text(json.dumps([measurement()]), encoding="utf-8")
            with patch("sys.argv", ["proof.py", str(path), "--replay"]), patch("proof.evaluate") as evaluate:
                for result, code in (({"delta": 0}, 0), ({"delta": 1, "calculated": 111}, 1),
                                     ({"error": "未計算"}, 1)):
                    evaluate.return_value = [result]
                    self.assertEqual(proof.main(), code)

    def test_official(self):
        from official import parse, collect, entries

        def table(text):
            return f"<table><tr><th>効果詳細</th><td>{text}</td></tr></table>"

        self.assertEqual(parse(table("[Lv 1] 攻撃力 230% / 範囲 3セル<br>[Lv 2] 射程 5セル / 攻撃力 260%")),
                         {"1": 230, "2": 260})
        self.assertEqual(parse(table("[Lv 1] 攻撃力 110% / 状態中 130%")), {"1": 110})
        self.assertEqual(parse(table("[Lv 1] AP回復量 2 / 攻撃力 3975% 範囲 3 x 3セル")), {"1": 3975})
        with self.assertRaises(ValueError):
            parse(table("[Lv 1] 攻撃力 100% [Lv 2] 調査中"))
        for value in ("攻撃力 +15%", "武器A攻撃力 10% 武器B攻撃力 15%", "確率 10%", "攻撃力 10% / 攻撃力 20%"):
            with self.assertRaises(ValueError):
                parse(table("[Lv 1] " + value))
        rows = list(entries({"A": {"1": 220, "2": 230}}, {"A": {"1": 210}}))
        self.assertEqual([r["changed"] for r in rows], [True, False])
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            with self.assertRaises(ValueError):
                collect(["../unsafe"], directory, False)
            with patch("official.requests.get") as get:
                self.assertIn("AB_CD", collect(["AB_CD"], directory, False)[1])
                get.assert_not_called()

    def test_description_tables(self):
        def row(value):
            return dict(id="SM_BASH", source="data\\skilldesctable.txt", change="modified",
                        levels={"1": {"label": "攻撃力", "value": value}})
        diff = {"schema": 1, "resources": {"power": [row(130), row(150)], "conflicts": ["SM_BASH"]}}
        entries = list(grf.records(diff))

        def evaluate(cases):
            self.assertEqual(len(cases), 1)
            return [{"ref": cases[0]["ref"], "ratio": 130}]

        rows = grf.check(entries, evaluate)
        self.assertEqual([r["state"] for r in rows], ["同値", "差あり"])
        msg, _ = grf.render(rows, diff, {"SM_BASH"})
        self.assertIn("表間不一致", msg)
        self.assertIn("測定あり", msg)
        self.assertEqual(grf.check(entries, lambda _: [{"error": "未登録"}])[0]["state"], "未計算")
        with self.assertRaises(ValueError):
            grf.check(entries, lambda _: [])
