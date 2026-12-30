# 敵と同名のプレイヤースキル28種の比較表

敵の使用Lvと倍率は未確認です。[試算欄](./README.md#計算機で試す)で条件を選び、実測と比較します。技名のリンク先はRO公式ツールのプレイヤー向け説明です。

- **L** は比較するプレイヤースキルのLv。倍率は物理ならAtk、魔法ならMatkに対する百分率です。属性の「選択」は無属性を仮の初期値とし、武器や矢の属性を指定します。
- **連続攻撃** は1発ごとに軽減します。**分割** は総量を軽減してから表示を分けます。回数の記載がない技は1回分です。

## 近接物理と距離を切り替える技

| 技名と出典 | Lv | 属性 | 倍率（%） | 比較条件 |
|---|---|---|---|---|
| [バッシュ](//rotool.gungho.jp/skill/SM_BASH) | 1～10 | 選択 | 100＋30L | 命中時 |
| [マグナムブレイク](//rotool.gungho.jp/skill/SM_MAGNUM) | 1～10 | 火 | 中心100＋20L、外周50＋10L | 5×5の外周は半減。発動後の強化を除く |
| [メマーナイト](//rotool.gungho.jp/skill/MC_MAMMONITE) | 1～10 | 選択 | 100＋50L | 基本倍率 |
| [ピアース](//rotool.gungho.jp/skill/KN_PIERCE) | 1～10 | 選択 | 100＋10L | 小型1回、中型2回、大型3回の連続攻撃 |
| [ブランディッシュスピア](//rotool.gungho.jp/skill/KN_BRANDISHSPEAR) | 1～10 | 選択 | 下限100＋20L | Lv4～10の上限は順に270、300、330、420、455、490、562 |
| [ボウリングバッシュ](//rotool.gungho.jp/skill/KN_BOWLINGBASH) | 1～10 | 選択 | 100＋40L | 連鎖を含む命中数を指定 |
| [シールドチャージ](//rotool.gungho.jp/skill/CR_SHIELDCHARGE) | 1～5 | 選択 | 100＋20L | スタンと移動を除く |
| [ホーリークロス](//rotool.gungho.jp/skill/CR_HOLYCROSS) | 1～10 | 聖 | 100＋35L | 2分割。両手槍による倍化を除く |
| [ソニックブロー](//rotool.gungho.jp/skill/AS_SONICBLOW) | 1～10 | 選択 | 400＋40L | 8分割。エンチャントデッドリーポイズン補正を除く |
| [グリムトゥース](//rotool.gungho.jp/skill/AS_GRIMTOOTH) | 1～5 | 選択 | 100＋20L | [既存式](../../engine/skill/thief/2a-assassin.js)ではLv1・2は近接、Lv3以上は遠距離 |
| [メテオアサルト](//rotool.gungho.jp/skill/ASC_METEORASSAULT) | 1～10 | 選択 | 40＋40L | 状態異常を除く |
| [インティミデイト](//rotool.gungho.jp/skill/RG_INTIMIDATE) | 1～5 | 選択 | 100＋30L | 移動を除く |
| [寸勁](//rotool.gungho.jp/skill/MO_BALKYOUNG) | 1 | 選択 | 300 | 直接攻撃された対象のみ |
| [フェオリチャギ](//rotool.gungho.jp/skill/TK_STORMKICK) | 1～7 | 選択 | 160＋20L | 3分割。素手とタイリギの補正を除く |

## 遠距離物理

| 技名と出典 | Lv | 属性 | 倍率（%） | 比較条件 |
|---|---|---|---|---|
| [スピアスタブ](//rotool.gungho.jp/skill/KN_SPEARSTAB) | 1～10 | 選択 | 100＋20L | ノックバックを除く |
| [スピアブーメラン](//rotool.gungho.jp/skill/KN_SPEARBOOMERANG) | 1～5 | 選択 | 100＋50L | 敵の射程は未確認 |
| [ダブルストレイフィング](//rotool.gungho.jp/skill/AC_DOUBLE) | 1～10 | 選択 | 90＋10L | 2回の連続攻撃 |
| [アローシャワー](//rotool.gungho.jp/skill/AC_SHOWER) | 1～10 | 選択 | 150＋10L | 範囲内の1体分 |
| [チャージアロー](//rotool.gungho.jp/skill/AC_CHARGEARROW) | 1 | 選択 | 150 | ノックバックを除く |
| [シャープシューティング](//rotool.gungho.jp/skill/SN_SHARPSHOOTING) | 1～5 | 選択 | 200＋50L | クリティカルなし |
| [トマホーク投げ](//rotool.gungho.jp/skill/ITM_TOMAHAWK) | 1 | 風 | 100 | 風属性を仮定 |
| [指弾](//rotool.gungho.jp/skill/MO_FINGEROFFENSIVE) | 1～5 | 選択 | 125＋25L | 消費気弾数だけ連続攻撃。最大L回 |
| [ティオアプチャギ](//rotool.gungho.jp/skill/TK_JUMPKICK) | 1～7 | 選択 | 30＋10L | 3分割。BaseLvや落法などの補正を除く |

## 魔法

| 技名と出典 | Lv | 属性 | 倍率（%） | 比較条件 |
|---|---|---|---|---|
| [ファイアーボール](//rotool.gungho.jp/skill/MG_FIREBALL) | 1～10 | 火 | 中心140＋20L、外周105＋15L | 中心3×3と外周5×5を区別 |
| [ファイアーウォール](//rotool.gungho.jp/skill/MG_FIREWALL) | 1～10 | 火 | 50 | 移動と設置位置に応じて命中数を指定 |
| [ソウルストライク](//rotool.gungho.jp/skill/MG_SOULSTRIKE) | 1～10 | 念 | 通常100、不死属性の鎧100＋5L | L÷2を切り上げた回数の連続攻撃 |
| [ロードオブヴァーミリオン](//rotool.gungho.jp/skill/WZ_VERMILION) | 1～10 | 風 | 順に100、105、115、130、150、175、205、240、280、330 | 毎秒1回を4秒間。各回を10分割 |
| [アースストレイン](//rotool.gungho.jp/skill/WL_EARTHSTRAIN) | 1～5 | 地 | 2000＋100L | 2分割。[既存式](../../engine/skill/magician/4a-warlock.js)のBaseLv100相当。掲載Lvのあるアースストレインは[敵BaseLvの補正](./mvp-73.md)を仮定 |

## 更新時の確認

1. 同名技の比較用JSONの `skills` から公式リンク末尾のIDを引きます。`info.SkillName`、`info.MaxLv`、`rates`、`description.direct_damage` を照合します。
2. 231候補のうち220件は抽出値に対応します。マグナムブレイクの外周10件とファイアーウォールの50%は公式本文も確認します。攻撃回数と分割数の変更は別々に確認します。
3. [比較条件](../../engine/battle/monster-shared-spells.js)と[テスト](../../tests/engine/monster-shared-spells.test.ts)を更新し、`tests` ディレクトリで `node ./node_modules/vitest/vitest.mjs run engine/monster-shared-spells.test.ts` を実行します。
