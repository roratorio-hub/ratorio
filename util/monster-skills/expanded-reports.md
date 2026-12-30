# 敵の被ダメージ計算の追加調査

2026年12月29日の追加調査で、公式の使用欄がある組の自動試算は725組から963組になりました。1組は計算機の1登録と1スキルの組み合わせです。手入力を含めた試算対象は147種類・10,216組、自動試算は689登録・58種類です。

| 初期値の根拠 | 変更前 | 変更後 | 増減 |
|---|---:|---:|---:|
| 個体別の被弾報告から推定 | 41 | 44 | +3 |
| 使用Lvの報告 | 33 | 42 | +9 |
| RagnaPlaceの掲載Lvで参考試算 | 62 | 288 | +226 |
| 既存の専用式・反射・条件付き等 | 589 | 589 | 0 |

[掲載Lvの照合結果](./ragna-comparison.md)は、[個体ごとの被弾報告](../../engine/battle/monster-skill-measurements.js)と[使用Lvの記録](../../engine/battle/monster-skill-level-reports.js)を先に適用してから生成します。実測値と合わない場合や、使用Lvの報告が食い違う場合は、掲載Lvを自動適用しません。

## 追加した実測条件

| 個体 | 推定値 | 照合条件と限界 |
|---|---|---|
| [#612 ランデル=ロレンス（転生二次職）（オーラ）](https://siarodiary.blog.fc2.com/blog-entry-701.html) | グランドクロス 1発500% | 2023年の概数4条件に共通する474～508%からLv10相当を選択。下表参照 |
| [#1713 魔術師ルキフル（A）（MD）](https://siarodiary.blog.fc2.com/blog-entry-518.html) | Mサイキックウェーブ 1発5,100% × 7発 | 2021年に試練で測った88発から報告者が逆算した軽減前120万～215万と、Matk32,767の±30%を照合。共通範囲5,048～5,231%。報告時の鎧や耐性は二重に掛けない。LP上の不発は対象外 |
| [#1929 次元犯罪者リゲル（難易度★★★★）](https://kihomiver6.hatenablog.jp/entry/2026/08/30/100412) | キリングオーラ 20万と仮定 | 火力兼壁の念鎧で約35,000。記事内の装備例に合わせてEC30%と仮定し、200,000 × 0.25 × 0.7 で再現。軽減前の値は概算で、他の難易度には適用しない |

## グランドクロスとグランドダークネス

[ランデルの実測](https://siarodiary.blog.fc2.com/blog-entry-701.html)と[パワフルアムダライスの実測](https://siarodiary.blog.fc2.com/blog-entry-702.html)を参考に、[6条件の照合](./mvp-4.md)で式を見直しました。敵Lv＋STRを残してAtk部分に無属性耐性、INT＋Matkに聖または闇属性耐性を掛けます。MRESは魔法部分だけに適用します。RESと遠距離物理耐性は計算から外しました。

[同名のプレイヤー技の計算方法](https://rrenewal-ro.daa.jp/skill_rb_crusader.html)と[旧倍率表](https://www7b.biglobe.ne.jp/~nanasesakura/rod/romvpskill.htm)を参考に、両部分の合計を半分にして倍率を掛け、除算・減算のDEFとMDEFを合計して引く仮説です。[輝くベアドールの闇GX](https://ro-eagle.hatenablog.com/entry/2026/08/19/084148)で闇鎧なら無効、毒鎧なら半減とされているため、敵の鎧相性補正は1回としました。1～3発で比較できます。敵の防御計算順や端数の完全な再現は未確認です。

| #612 の条件 | 報告の概数（1発） | 500%での試算 |
|---|---:|---:|
| 耐性なし | 23,000～29,000 | 20,558～31,921 |
| 無50% | 14,000～20,000 | 13,721～21,665 |
| 聖95%・人5% | 16,000～20,000 | 14,425～21,135 |
| 無70%・聖90% | 6,000～7,000 | 5,895～8,399 |

未記載の防御値・耐性は0、鎧相性は100%として比較しました。実測の最低・最高を試算範囲に含められることを確認する検査です。報告値が概数なのでLvを確定はできません。

## Mセルフディストラクション（自爆）

公式記載の39登録で自爆時の敵HPを指定できます。「敵HP満タンで比較」は登録された最大HPで計算します。[リヒテルンの報告](https://ragnarokonline.blog.jp/archives/4489798.html)から、火耐性を無視して火属性の鎧相性を適用する仮説です。DEF、MDEF、ECや特殊装備の影響は含めていません。

[#1015 実験体アムダライスで約60,000](https://tamareki.blog/memorial-dungeon/ritualroom-solo/)という報告が最大HPに近い一方で、自爆直前のHPは不明です。火鎧では相性表の25%で計算し、[火鎧で半減とする攻略記録](https://cresseblog.com/2016/11/10/banquet/)も併記します。自決や他のギミックには流用しません。

## 使用Lvと発数

- [輝くベアドール（MD）](https://ro-eagle.hatenablog.com/entry/2026/08/19/084148)はホーリークロスLv10の450%を2発として軽減します。物理パルスストライクLv5も追加しました。
- [オークロード](https://www7b.biglobe.ne.jp/~nanasesakura/rod/romvpdata-ol.htm)のコールドボルトとファイアーボルト、[タートルジェネラル](https://www7b.biglobe.ne.jp/~nanasesakura/rod/romvpdata-kame.htm)のソニックブロー、[堕ちた大神官ヒバム](https://www7b.biglobe.ne.jp/~nanasesakura/rod/romvpdata-hibam.htm)の致命的な傷、ヴァンパイアギフト、グランドクロス、グランドダークネスは行動別の掲載Lvと一致しました。
- [コンボアタック](https://wikiwiki.jp/mobbreeder/敵専用スキル)は総倍率100＋25×LvをLv＋1分割、[ソニックブロー](https://ragnaplace.com/en/jro/skill/136)は総倍率400＋40×Lvを8分割と仮定します。[致命的な傷](https://www7b.biglobe.ne.jp/~nanasesakura/rod/romvpskill.htm)は初撃を100%とし、回復減少率は使いません。
- [ボルト3種・サンダーストーム](https://rrenewal-ro.daa.jp/skill_ra_magician.html)と[アーススパイク・ユピテルサンダー](https://rrenewal-ro.daa.jp/skill_rb_wizard.html)は1発100%と仮定し、前者とアーススパイクはLvと同数、ユピテルサンダーはLv＋2発で計算します。フロストダイバーは1発100＋10×Lvです。実際の発数や倍率は変更できます。
- [オークヒーロー](https://www7b.biglobe.ne.jp/~nanasesakura/rod/romvpdata-oh.htm)のサンダーストームは旧記録の表記がLv11でも注記が20発です。[ランドグリスの取り巻き](https://rohunterrina.blog.fc2.com/blog-entry-40.html)のユピテルサンダーはLv28の報告と[旧資料の30発](https://www7b.biglobe.ne.jp/~nanasesakura/rod/romvpskill.htm)が整合します。この2技の上限超過分は20発・30発に対応する掲載Lvだけを未実測の参考値としています。
- [頭領タコ](https://www7b.biglobe.ne.jp/~nanasesakura/rod/romvpdata-tako.htm)のウォーターボールは旧資料Lv11と[掲載Lv10](https://ragnaplace.com/en/ro/jp/mob/2194/2194)の差を解消できず、前回の参考値を外しました。タートルジェネラルにもLv5と10の行動があり、こちらも初期値を決めていません。

RagnaPlaceの発動条件は行動中の状態名として表示します。「怒り状態（Angry）」をラッシュアタックの発動と同一視しません。攻撃者数や発動のきっかけとなるスキル名で威力・命中数を変える処理も行いません。

## 自爆の詠唱条件から比較する14体

[アポカリプス](https://ragnaplace.com/en/ro/jp/mob/1365/1365)とヘルアポカリプスは10%未満、ゴブリンライダー、パンツァーゴブリン、ロータージャイロは50%未満です。[生体4のオーラ7体](https://ragnaplace.com/en/ro/jp/mob/2230/2230)は3%未満、狂気のカーサは25%未満、[真面目なアンドレの幼虫](https://ragnaplace.com/en/ro/jp/mob/21388/21388)は20%未満です。個別の参照先は各試算画面にもあります。

「掲載条件の上限で比較」で、最大HP × 条件の割合を切り上げて1を引きます。例としてアポカリプスは最大HP196,110の10%未満なので19,610です。詠唱開始時の上限を仮定して比較する機能です。詠唱中に受けた攻撃や回復、ゲーム内でのHP割合の丸めは未確認です。自動試算数には含めません。

公式の使用欄、個体ID、HPと日本版DBの技ID173・内部名・Lv1を確認します。ノクシャスの連鎖自爆やベアドールの人数条件は除外します。
