# GRFの更新分と登録データの照合

装備・カード・エンチャントの新規登録や訂正の候補をターミナルに表示します。計算機のデータや入力ファイルは書き換えません。ブラウザやゲーム本体を起動せずに使えます。

## 準備

Python 3.10 以降と PyYAML を使います。PyYAML は [util/requirements.txt](../../requirements.txt) に含まれています。未導入の場合は `python -m pip install PyYAML` で追加できます。

入力には pygrf の `run_pipeline.py` が出力する形式の UTF-8 ファイルを使います。次の例ではリポジトリの隣に出力ルート `grf-results` があると仮定します。実行時は手元の出力先に読み替えてください。

~~~text
grf-results/
└── 20260106/
    └── generated/
        ├── item.json
        └── item_diff.json
~~~

- 出力ルートを指定すると、名前が8桁の最新の日付フォルダを選びます。日付フォルダや `generated` も直接指定できます。最新回の生成が完了してから実行してください。
- 通常は `item_diff.json` にある更新分を同じ回の `item.json` で照合します。差分の比較元は pygrf の前回成功分または生成時に指定した比較元です。
- 初回など差分がない場合は `--all` を使います。`--all`、`--slots`、`--id` は `item.json` だけで使えます。計算機側の比較対象は常に手元の作業ツリーです。

## 実行例

リポジトリのルートで実行します。各オプションは単独で指定します。

~~~shell
# 最新日の更新分
python -X utf8 util/item-card-enchant/grf_check/check_grf.py ../grf-results

# 日付を指定し、説明文の変更箇所も表示
python -X utf8 util/item-card-enchant/grf_check/check_grf.py ../grf-results/20260106 --details

# 全件の照合
python -X utf8 util/item-card-enchant/grf_check/check_grf.py ../grf-results --all

# 同名装備のスロット表記の確認
python -X utf8 util/item-card-enchant/grf_check/check_grf.py ../grf-results --slots

# GRF ID を指定し、作業マニュアルの「// 名前」形式で説明文を表示
python -X utf8 util/item-card-enchant/grf_check/check_grf.py ../grf-results --id 490656
~~~

`--id` と `--details` は手元で説明を確認するときに使います。生成ファイルやゲームの説明文はリポジトリに含めないでください。

## 結果の読み方

GRF と計算機の ID は別体系です。`GRF#` は生成物、`item#` は [item.dat.js](../../../engine/equip/item.dat.js)、`card#` は [card.dat.js](../../../engine/equip/card.dat.js) の ID です。テーブルと表示名で照合し、通常カードの「カード」接尾辞と旧シャドウ装備の表記差も考慮します。

| 判定 | 次に確認すること |
| --- | --- |
| 新規候補 | 表記違いや未実装品かどうかを確認し、必要なら `--id` で説明を読みます。 |
| 訂正候補 | 「計算機の値→GRF の値」の順で示します。公式の説明、同名別装備、計算機固有の表現を確認します。 |
| 変更確認 | 登録済みの名前で、説明文などに更新があります。`--details` で更新前後の差分を確認します。 |
| 同名確認・改名確認・削除確認 | ID の対応と過去のセーブデータへの影響を個別に確認します。 |
| 登録あり・対象外 | 件数だけ表示します。消耗品や衣装などは対象外です。 |

装備の照合項目は部位コード、Atk または Def、武器レベル、スロット、重量、要求レベルです。説明文の「系列」以降などから取得できた項目だけを比較します。武器レベルには下1桁、複数スロットの定義には各桁を使います。職業制限や能力、セット効果の正否は自動判定しません。カードとエンチャントは名前と更新の有無を確認します。候補が出ても誤りとは限りません。

### スロット表記の確認

`--slots` は全件から同名の装備が GRF に2件、計算機に1件あるものを探します。装備情報欄のスロット数以外の説明文と、双方にある属性が一致し、計算機が片方だけを表示している場合に候補を出します。

例えば `item#14  試験兜  1→0・1  S0=GRF#120  S1=GRF#121` なら、計算機はスロット1だけを表示し、GRF には0と1の両方があります。両方とも入手できるかを確認してから修正してください。3種類以上の同名装備や効果が異なるものは `--all` の「同名確認」で調べます。

## 登録と検証

新規登録は [item_craft](../item_craft.README.md) または [card_craft](../card_craft.README.md) を使います。既存の能力やセット効果は [capability_patch](../capability_patch.README.md) の `inspect` で調べられます。

~~~shell
# 計算機側のカード ID で能力を確認
python -X utf8 util/item-card-enchant/capability_patch.py inspect 4735 --kind card

# テストを実行。外部データは不要
python -X utf8 -m unittest discover -s util/item-card-enchant/grf_check
~~~
