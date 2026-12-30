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

## オフラインでツールをテストする

```sh
python -B -m unittest discover -s util/skill/verify
pnpm --dir tests test:run skill-reports.test.ts
```
