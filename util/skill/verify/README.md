# 検証記事とスキル倍率をまとめて比較する

ゲーム内で測定された基準ダメージと、手元の計算機の `CSkillManager.GetPower` を使います。記事の式をコードに変換したり、実装を自動変更したりしません。

## 初回

Python 3.10 以上と、tests で指定された Node.js・pnpm を使います。リポジトリ直下で実行します。

```sh
python -m pip install -r util/requirements.txt
pnpm --dir tests install --frozen-lockfile
python -X utf8 util/skill/verify/check.py https://siarodiary.blog.fc2.com/blog-entry-1023.html
```

`_draft/skill-check/index.html` をブラウザで開いてください。差のある行を絞り込み、記事・スキル名で検索できます。記事の推定式は参考表示のみです。

## 毎週の更新

1. 検証報告のリンク欄を UTF-8 の `_draft/urls.txt` に貼り付けます。CSV・TSV でも構いません。個人情報を含む回答は共有・コミットしないでください。
2. 変更前に下の1行目を実行します。対象は SIA さんのブログの公開記事URLのみです。重複はまとめ、未取得の記事だけを1秒以上の間隔で読みます。記事の訂正を取り込む場合は `--refresh` を追加します。
3. 計算式を修正し、下の2行目を実行します。変更前の結果は比較時に読み込んでから同じ場所に出力します。複数回比較する場合は最初の `results.json` を別名で保存してください。

```sh
python -X utf8 util/skill/verify/check.py _draft/urls.txt
python -X utf8 util/skill/verify/check.py _draft/urls.txt --offline --before _draft/skill-check/results.json
```

- `--out` で出力先と表の保存先を指定できます。調整前後で仕様が違う記事はリンク一覧と出力先を分けます。
- `--strict` は差・未対応・取得失敗で終了コード1。比較できる行が一つもないときは2です。JSON は読み取れた測定行のみを含み、表の読み取り警告は HTML に出ます。
- 数値の差は「計算値 − 実測値」です。基準に通常攻撃やボルトLv1の実測値を用い、表に1Hit列があればそちらと比較します。装備や敵の耐性、オートスペルを含む戦闘全体の再現には別途ブラウザでの検証が必要です。
- 2026年12月の表形式を対象とし、Pow・Spl・Con のいずれか一つを使う行に対応します。物理の分割、魔法の個別分割処理に対応しますが、特殊な戦闘計算は対象外です。条件列やスキル候補が不明な行は原文と照合し、必要に応じて `reports.py` とテストに条件を追加してください。
- 「特性係数」は他の条件を固定した2点間の変化量です。段階補正や複数の変数がある式はこれだけで確定できません。複数の BaseLv・特性・習得状態で確認し、式の変更は再現テストと一緒に提出してください。

## 実測の再検証と修正前後の比較

```sh
python -X utf8 util/skill/verify/proof.py _draft/skill-check/results.json --before _draft/before.json --out _draft/review
python -X utf8 util/skill/verify/proof.py _draft/review/regression.json --replay
```

- `--before` を省略すると現状のみを確認します。任意の `--grf path/to/skill.yaml` で同じ公式IDの有無と最大Lvを併記します。`--skill スキル名` は複数指定できます。
- `review.md` に同じ条件の変更行と未一致行をまとめます。出典・基準値・再現条件を確認し、PRには必要な行だけを引用してください。
- 1段ずつ小数を切り捨てた合計から整数倍率の上下限を求めます。習得・状態等に依存しない行について、基礎倍率＋特性×整数係数を仮定し、BaseLv補正の演算順を比較します。複数の式が同じ実測を再現する場合があるので、係数候補は確定値として扱いません。
- 測定と一致した条件だけを `regression.json` に初回保存します。既存のファイルは保持します。再検証で不一致・未計算があると終了コード1です。新しい基準は出力先を分けてレビューします。

## 説明表と公式ツールからの確認

```sh
python -X utf8 util/skill/verify/grf.py _draft/skill_diff.json --reports _draft/skill-check/results.json
python -X utf8 util/skill/verify/official.py _draft/ids.txt --dir _draft/week1 --fetch
python -X utf8 util/skill/verify/official.py _draft/ids.txt --dir _draft/week2 --fetch --before _draft/week1/official.json
```

- `grf.py` は抽出後のJSONを読みます。外部ツールがなくても以下の最小例で比較できます。`skill-review/comparison.md` とJSONに同じ公式IDの計算結果を出します。任意の `--reports` を指定すると検証記事の対象との重なりを集計します。
- `official.py` は公式スキルID（例 `SM_BASH`）を1行1件で受け付けます。標準では指定先に保存された `ID.html` を使い、`--fetch` がある場合だけ未保存ページを2秒間隔で取得します。週ごとに別の保存先を指定し、`official.md` で確認します。前回・今回の両方で読めたID・Lvの基礎倍率だけを比較します。装備・状態別の倍率や読めなかった行は原文で確認します。
- どちらも BaseLv 100、基本ステータス・JobLv・特性・習得・状態・追加指定・HP・SPが0の計算機と照合します。古い説明表、条件依存、倍率未定義、未登録IDを含みます。複数の基準値や実測で根拠を確認してから、本体修正と代表例のテストを独立したPRにまとめます。生成物・取得したHTML・フォームの原文はコミットしません。

```json
{
  "schema": 1,
  "changes": [{"id": "SM_BASH"}],
  "resources": {
    "conflicts": [],
    "power": [
      {"id": "SM_BASH", "source": "sample.txt", "change": "modified",
       "levels": {"1": {"label": "攻撃力", "value": 130}}}
    ]
  }
}
```

## オフラインでツールをテストする

```sh
python -B -m unittest discover -s util/skill/verify
pnpm --dir tests test:run skill-reports.test.ts
```
