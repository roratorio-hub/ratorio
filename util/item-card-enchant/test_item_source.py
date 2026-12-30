import unittest

import item_source


class ItemSourceTest(unittest.TestCase):
    def test_生成後に既存ツールで値を訂正できる(self):
        for kind, line in (
            ("item", 'ItemObjNew[15] = [15,60,0,5,0,1,5,200,"鎧","ヨロイ","",13,123,0];'),
            ("card", 'CardObjNew[15] = [15,99,"エンチャント",,"",13,123,0];'),
            ("timeitem", 'ITEM_SP_TIME_OBJ[15] = [15,"名前","説明",[[2,15]],13,123,0];'),
            ("pet", '[15,"名前","ナマエ","",13,123,0],'),
        ):
            with self.subTest(kind=kind):
                data = "\n".join(item_source.expanded_lines([line], kind))
                self.assertIn('"値": 123', data)
                # 先頭のコメント・別の行はそのままにする。
                source = "// item-record.js\r\n" + data.replace("\n", "\r\n") + "\r\n// 末尾\r\n"
                before = item_source.compact(source)
                self.assertIn(line, before)
                new = item_source.update(source, before, before.replace(",123,", ",321,"), kind)
                self.assertEqual(new, source.replace('"値": 123', '"値": 321'))

    def test_古い形式はそのまま(self):
        old = 'ItemObjNew[15] = [15,100,0,0,0,0,0,0,0,0,"",13,123,0];'
        self.assertEqual(item_source.compact(old), old)
        self.assertEqual(item_source.update(old, old, old), old)
        with self.assertRaises(ValueError):
            item_source.update(old, "古いデータ", old)


if __name__ == "__main__":
    unittest.main()
