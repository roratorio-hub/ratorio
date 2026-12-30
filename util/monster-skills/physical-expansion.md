# 敵の物理攻撃を装備条件で比較する

2026年12月29日版の追加対象から、装備破壊3技とメンタルブレイカーをHP被害の対象外に修正しました。どの技も使用名の一致を確認してから比較欄を表示します。**いずれも敵の使用倍率は未確定**です。対応する同名技の数値は選択した場合だけ適用します。表示中の防御は現在の装備と支援から取得します。

[個体と使用名](../../engine/monster/monster-skill.dat.js) → [攻撃の分類](../../engine/battle/monster-physical-skills.js) → [防御の計算](../../engine/battle/monster-skill-damage.js) → [比較画面](../../engine/battle/monster-skill-inputs.js)

## HP被害に含めない効果

- ブレイクアーマー、ブレイクヘルム、ブレイクシールドは装備破壊です。ストリップ系は装備脱衣です。後続の被害を確認するときだけ対象装備を外して比較します。マグナムブレイクなどは別の攻撃です。
- メンタルブレイカーは[Lv別の資料](https://www7b.biglobe.ne.jp/~nanasesakura/rod/romvpskill.htm)と提供された表から、最大SPの12・16・25・50・100%を切り捨てます。被弾前SPを超える分は引きません。回避やキリエで防いだ場合は対象外です。
- [火山での実測記録](https://atirl.blog.fc2.com/blog-entry-10.html)に基づき、ナイトメアで12%、ナイトメアテラーで25%を表示します。Lvは割合に相当する候補です。別個体には適用しません。

## 物理ダメージが発生する場合の比較

以下の第三者DBは日本版のスキル分類を確認する用途に限り、一律100%の表記は倍率として採用しません。HPへの攻撃が確認できた場合に、倍率・射程・攻撃属性を変えて比較します。

| 使用名 | 登録数 | 根拠と対象 |
|---|---:|---|
| [ワイドクリティカルウーンズ](https://ragnaplace.com/ja/ro/jp/skill/749/m) | 11 | 範囲物理の1発。回復力低下は計算外 |
| [ダークピアーシング](https://ragnaplace.com/ja/ro/jp/skill/715/m) | 1 | 武器攻撃。名称から闇属性や防御貫通を決めない |
| [オートカウンター](https://rotool.gungho.jp/skill/KN_AUTOCOUNTER) | 5 | [距離判定の検証](https://siarodiary.blog.fc2.com/blog-entry-844.html)で近接。反撃成立時のクリティカル込みの仮倍率を入力 |

## 同名技と比較できる近接攻撃

公式説明、計算機の[シーフ](../../engine/skill/thief/1-thief.js)と[ハンター](../../engine/skill/archer/2a-hunter.js)の実装を照合。通常物理の軽減が効く場合の参考です。

| 使用名 | 登録数 | 1発分の比較候補 | 留意点 |
|---|---:|---|---|
| [砂まき](https://rotool.gungho.jp/skill/TF_SPRINKLESAND) | 34 | 地130% | 特殊ダメージに対する耐性の適用範囲は未確認 |
| [フリージングトラップ](https://rotool.gungho.jp/skill/HT_FREEZINGTRAP) | 13 | 水100% | 同上。凍結は除外 |
| [インベナム](https://rotool.gungho.jp/skill/TF_POISON) | 24 | 毒100% | [追加ダメージ15×Lv](./mvp-73.md)を軽減前に加算する仮説。加算なしも選べます。毒の継続ダメージは対象外 |

## 軽減前の威力を指定する攻撃

同名技で消費HP、消費SP、盾の重量・精錬などが影響するものは、倍率の代わりにこれらを含めた軽減前の1発分を入力します。プレイヤー版と同じく無属性、RES無視、装備DEFと減算DEFをともに直接引くと仮定しました。従来の防御計算にこの仮定は適用しません。

| 使用名 | 登録数 | 防御条件 |
|---|---:|---|
| [シールドブーメラン](https://rotool.gungho.jp/skill/CR_SHIELDBOOMERANG) | 17 | [盾の投擲](../../engine/skill/swordman/2b-crusader.js)を参考に遠距離1回。盾補正の順序は未検証 |
| [シールドチェーン](https://rotool.gungho.jp/skill/PA_SHIELDCHAIN) | 3 | 遠距離5連続。各発でDEFを引く |
| [一閃](https://rotool.gungho.jp/skill/NJ_ISSEN) | 13 | [距離判定の検証](https://siarodiary.blog.fc2.com/blog-entry-844.html)から遠距離1回 |
| [阿修羅覇凰拳](https://rotool.gungho.jp/skill/MO_EXTREMITYFIST) | 17 | 近接1回 |

## AtkとMatkを使う遠距離物理

| 使用名 | 登録数 | 仮の1発分 | 条件 |
|---|---:|---|---|
| [アシッドテラー](https://rotool.gungho.jp/skill/AM_ACIDTERROR) | 52 | 280～600% | 無属性。プレイヤー版の公式説明からLvごとに80ポイントずつ増加。計算機のプレイヤー側の旧倍率は使用しない |
| [デモンストレーション](https://rotool.gungho.jp/skill/AM_DEMONSTRATION) | 31 | 120～200% | 設置1発の倍率。物理には無属性耐性、魔法には火属性耐性。最後に火の鎧相性。滞在中の命中数を変更可能 |
| [ソウルブレイカー](https://rotool.gungho.jp/skill/ASC_BREAKER) | 37 | 350～800% | 無属性耐性あり。念鎧の相性は反映しない仮説 |
| [アシッドデモンストレーション](https://rotool.gungho.jp/skill/CR_ACIDDEMONSTRATION) | 23 | [22組は現在のVitから仮倍率を計算](./mvp-50.md)。能力値に差がある1組は手入力 | 無属性。各発を軽減後に半減し、1～10発分を合計。手入力はVit補正込み。係数、上限と半減順序は未確認 |

[デモンストレーションとソウルブレイカーの被弾報告](https://ro-eagle.hatenablog.com/entry/2025/10/26/172110)、[エドガの報告](https://ro-eagle.hatenablog.com/entry/2025/08/17/162818)、[PvPでのMRESの比較](https://siarodiary.blog.fc2.com/blog-entry-658.html)を参考に共通の仮説で計算します。下記の順序は4技すべてで検証済みのものではありません。

1. Atkに±20%の幅を持たせ、爆裂時はAtk部分だけを3倍にします。物理側のサイズ・属性等の耐性を適用してStrを足します。
2. Matkに±30%の幅を持たせ、Intを足します。魔法側のサイズ・属性等の耐性とMRESを適用します。
3. 両者の合計に入力倍率を掛け、装備DEF・減算DEF・装備MDEF・減算MDEFを1回ずつ引きます。RESは無視します。
4. 鎧相性・種族・遠距離耐性・スキル専用耐性・支援などを反映します。種族耐性は二重にかかる説もありますが、実測と一致しないとの報告から1回と仮定しました。

[単体テスト](../../tests/engine/monster-physical-skills.test.ts)では初期値の未適用、物理と魔法の属性耐性の切り分け、防御値の直接減算、MRES、連撃の単位、対人半減を確認します。
