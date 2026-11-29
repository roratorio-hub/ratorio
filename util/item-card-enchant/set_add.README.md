# set_add  

これは**登録済み**の装備品・カード・エンチャント同士に、後から追加された**セット効果**を作るためのツールです  
（新しいレコードのセットは [card_craft.py](./card_craft.README.md) / [item_craft.py](./item_craft.README.md)、  
既にあるセットの値や説明文の変更は [capability_patch.py](./capability_patch.README.md) を使います）  

例えば公式のアップデートで「カードAとエンチャントBを一緒に装備すると、〇〇」と効果が追加されたとき  
AもBも登録済みなので、レコード自体は作らず、**セット効果のレコード・w_SE・逆引き**だけを足します  

- 同じ組み合わせのセットが既にあるとエラーです（二重に登録しません）  
- 1件でもエラーがあれば、何も書き出しません  
- `dat.js` 本体は変更しません。`output_*.dat.js` を書き出すので、`/card-add` `/item-add` の Step 7 と同じ要領でマーカー直前に挿入してください  
- 時限発動効果（`time_effects`）は card-add と同じ書式で書けます（`output_timeitem.dat.js` に出ます。効果レコードは共有しません）  

## 使い方  

`セット追加.yaml` に書きます（`set_list` の書式は card-add / item-add と同じです）  

```yaml
set_add_list:
  - card_name: 亜空のストームナイト          # 本体。card_name / card_id / item_name / item_id のどれか1つ
    set_list:
      - set:
        entity_list:
          - card_name: 悠遠なる天上の都        # 相手。装備品なら item_name
        capabilities:
          - {name: スキルディレイ減少, value: 15}
          - {name: 近距離ダメージ増加, value: 15}
        desc: 説明文（能力で表せない効果だけ）
```

- 本体がカード（`card_name`）ならカード側（`output_card.dat.js`）に、アイテム（`item_name`）ならアイテム側（`output_item.dat.js`）に効果レコードを作ります  
  どちらを本体にしても動作は同じです。既存の慣例どおり、エンチャント以外の側を本体にしてください  
- 効果が同じセットは1つの効果レコードを共有します。人間の判断で別レコードにするときだけ `separate: true` を付けます  
  （付けたら、生成後にそのレコードIDを `set_effect_merge.py` の `INTENTIONALLY_SEPARATE` と  
  `tests/engine/set-effect-duplicates.test.ts` の同名の集合へ足します）  
- 「AまたはBのいずれかと共に装備時」は `entity_list_any` に並べます  

```
python3 set_add.py --dry-run     # 何が足されるかだけ見る（出力する行も表示）
python3 set_add.py               # output_card / output_item / output_itemset / output_timeitem .dat.js を書き出す
```

挿入したあとは `python3 itemset_checker.py`（今回のセットIDが出ないこと）と  
`python3 set_effect_merge.py --check`（0件であること）を実行してください  

## テスト  

```
python3 -m unittest test_set_add -v
```
