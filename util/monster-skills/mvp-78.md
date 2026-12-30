# 2026年12月30日　MVP78体の追跡と優先4技の照合

[進捗一覧](./mvp-progress.md)では、装備以外の数値を追加入力せずに1技以上を試算できれば1体と数えます。今回の追加はMVP5体、MVP全体では33組。追加した5体の優先4技はいずれも保留です。残る73体には試算対象が474組あります。

| 計算機ID・個体 | 初期値 | 根拠・制限 |
|---|---|---|
| [#1267 汚染されたブリナラネア](https://rotool.gungho.jp/monster/BRINARANEA_H) | ホーリーライト 125% | [公式の聖魔法](https://rotool.gungho.jp/skill/AL_HOLYLIGHT)を仮定。Mクラウドキルの倍率には使いません |
| [#1413 無限のエドガ](https://ragnaplace.com/en/ro/jp/mob/3426/3426) | ファイアーボール Lv43、中心1,000% | 通常の追跡とファイアーウォールへの反応で掲載Lv一致。オーラセリアで実測と両立した式を仮定 |
| [#1416 無限のオークヒーロー](https://ragnaplace.com/en/ro/jp/mob/3429/3429) | サンダーストーム Lv20、100%×20発 | 攻撃中とファイアーウォールへの反応で掲載Lv一致。命中数は変更可 |
| [#1469 イングリッド](https://rotool.gungho.jp/monster/INGRID) | トマホーク投げ 100% | [公式の風属性遠距離物理](https://rotool.gungho.jp/skill/ITM_TOMAHAWK)を仮定。EQとパルスの使用Lvは不明 |
| [#2149 憤怒のトレンティーニ（インフェルノ・MVP）](https://rotool.gungho.jp/monster/MD_S_H_W_B_MW_F) | チャージアロー 150% | [公式の遠距離物理](https://rotool.gungho.jp/skill/AC_CHARGEARROW)を仮定。矢属性は変更可。[ブックオブデスの調査](https://siarodiary.blog.fc2.com/blog-entry-844.html)ではニューマが有効 |

5体とも威力は未実測です。無限の2体は公式欄と行動表に別の差があります。差のある技、発動条件、内部名などの再検査に失敗すると自動設定しません。ハード個体には適用しません。

## 優先4技

- **ハードロックタイタン #1880のEQ**　[2024年8月の報告](https://shawanozzle.hatenablog.com/entry/2024/08/27/203842)本文の概数と[個体名がある被弾ログ](https://cdn-ak.f.st-hatena.com/images/fotolife/s/shawanozzle/20240827/20240827202426.png)を確認。念鎧のみ、単独、爆裂なしで60,327・47,169・51,789。1発の整数倍率の共通範囲は1,173～1,354%。仮Lv1～10を毎発適用と3等分で調べると、Lv6を3等分した場合の上限60,013は1発目に届かず、Lv8を3等分した場合の下限52,222は2発目を超えます。残ったLv7の3等分（合計4,000%）は1発46,420～68,586です。[同じ平原の別報告](https://mabaneko.blog.fc2.com/blog-entry-184.html)の概数44,000～59,000は下端が2,420低く、実際のLvを確定できません。[地下洞窟のパンチバグ](https://rojuju2c.com/mjo_wst01/)には転用しません。
- **誘いの魔眼 #681のEQ**　[日本版の行動表](https://ragnaplace.com/en/ro/jp/mob/2475/2475)の待機中・HP30%未満はLv4、反撃不能時はLv2。ヘルジャッジメントもLv5・6・8・10を条件付きで選べます。発動率や優先順位は未確認です。
- **パルスストライク**　[アルフォシオ](https://ragnaplace.com/en/ro/jp/mob/2240/2240)と[トレンティーニ](https://ragnaplace.com/en/ro/jp/mob/2241/2241)の転生二次職の通常・オーラ・MVP計6体は5技の掲載Lvが共通。[MVP攻略記録](https://ro338.blog.jp/archives/17847885.html)の防御方法から物理版を仮定し、攻撃中のLv5（500%）を試算します。攻略当時と現在の遠近判定には注意してください。[インプ](https://ragnaplace.com/en/ro/jp/mob/1837/1837)は鎧破壊と脱衣だけが異なり、掲載Lv3。どちらも他の個体や念魔法版には転用しません。
- **Mクラウドキル・Mレイオブジェネシス**　[堕落した天使ウミウシ](https://ro-eagle.hatenablog.com/entry/2025/10/04/101719)と雪嵐天使ウミウシは別個体。[星座の塔74階](https://dogtan666.blog.fc2.com/blog-entry-1198.html)は念服と聖耐性の対策記録で、個別の被弾値がありません。新たな初期値は設定せず、[一括比較](./mvp-four-skills.md)の対象を技別に拡張しました。

## 検査と更新

[同名の単発攻撃](../../engine/battle/monster-skill-level-reports.js)は公式のLv欄が1だけで、取得した行動表の技ID・内部名・Lvも一致したものです。上記の3技に[砂まき](https://rotool.gungho.jp/skill/TF_SPRINKLESAND)と[寸勁](https://rotool.gungho.jp/skill/MO_BALKYOUNG)を含みます。使用個体ごとの掲載Lvがない場合は共通の初撃として区別し、実測優先です。別のLvが掲載されたら生成時に再検査を要求します。

[サイレンスアタック](https://ragnaplace.com/en/ro/jp/skill/178/178)など状態異常攻撃6種は、個体別の掲載Lv1～5を確認できた場合に限り、日本版DBの標準値である武器攻撃100%・1発を仮定します。状態異常そのものの確率や出血・毒の継続ダメージは含みません。属性と遠近は変更できます。照合方法と更新手順は[日本版DBの検証手順](./ragnaplace.md)を参照してください。
