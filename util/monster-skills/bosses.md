# ボス属性の使用スキルと被ダメージ試算

計算機のボス属性を持つ全登録が対象です。MVPは「MVPモンスター」マップの登録で、ボス属性の合計に含みます。

| 対象 | 登録数 | 公式候補あり | 使用名あり | 試算可能 | 自動試算可能 |
|---|---:|---:|---:|---:|---:|
| ボス属性 | 1642 | 1618 | 1570 | 1549 | 1501 |
| うちMVP | 268 | 268 | 268 | 268 | 268 |

形態指定を含め、該当する技が1つでもあれば1登録と数えます。自動試算には[未実測の掲載Lv](./ragnaplace.md)、[命中数や距離の仮定](./mvp-20.md)、[他個体の属性攻撃・ブレスの仮定](./mvp-7.md)、[物理・複合技の比較](./mvp-4.md)、[同名の魔法の比較](./spell-cases.md)、[旧資料の初撃・条件付き推定](./mvp-evidence.md)も含みます。公式使用欄にない報告、同名技の1発参考、記録値の合計は自動に含めません。[MVPの進捗](./mvp-progress.md)と[攻撃技の確認状況](./attack-audit.md)も参照できます。

| 登録IDと使用名の組 | 使用名あり | 試算可能 | 自動試算可能 | うち未実測の掲載Lv |
|---|---:|---:|---:|---:|
| 単独候補と全形態の共通技 | 14558 | 7824 | 6659 | 538 |
| 形態限定の技 | 53 | 32 | 7 | 0 |

## 複数の公式候補がある登録（10件）

形態名のリンク先は公式の個体ページです。限定技は共通技を除き、同じ登録で重複する使用名を1組にまとめます。

| 登録 | 公式候補 | 全形態共通の使用名 | 形態限定の使用名 |
|---|---|---|---|
| #503 守護石 | [守護石（1）](https://rotool.gungho.jp/monster/S_EMPEL_1)、[守護石（2）](https://rotool.gungho.jp/monster/S_EMPEL_2) | なし | なし |
| #593 テンタクルス | [テンタクルス（1）](https://rotool.gungho.jp/monster/KRAKEN_LEG_1)、[テンタクルス（2）](https://rotool.gungho.jp/monster/KRAKEN_LEG_2)、[テンタクルス（3）](https://rotool.gungho.jp/monster/KRAKEN_LEG_3)、[テンタクルス（4）](https://rotool.gungho.jp/monster/KRAKEN_LEG_4)、[テンタクルス（5）](https://rotool.gungho.jp/monster/KRAKEN_LEG_5) | テレポート | ワイドサイレンス、ワイドフリーズ、ワイドブリーディング、ワイドスリープ、サイト、ワイドスタン、ワイドカース、ワイドソウルドレイン、ワイドストーン、ワイドコンフューズ |
| #644 バコナワ | [バコナワ（第一形態）](https://rotool.gungho.jp/monster/BAKONAWA_1)、[バコナワ（第二形態）](https://rotool.gungho.jp/monster/BAKONAWA_2)、[バコナワ（第三形態）](https://rotool.gungho.jp/monster/BAKONAWA_3) | なし | ヒール、メテオストーム、ソニックブロー、クリティカルスラッシュ、コンボアタック、ダークブレス、ラッシュアタック、ブリーディングアタック、致命的な傷、ロードオブヴァーミリオン、ウォーターボール、ストームガスト、リフレクトシールド、ウェポンブレイカー、ブレイクアーマー、アイスブレス、ドラゴンフィアー |
| #1831 ワイト | [ワイト（4th）（赤）](https://rotool.gungho.jp/monster/JP_E_MONSTER_354)、[ワイト（4th）](https://rotool.gungho.jp/monster/JP_MD_C_GHOUL) | Mクラウドキル、Mハウリングオブマンドラゴラ、Mファントムスラスト、アローシャワー、ストリップウェポン、テレキネシスアタック、ブレイクアーマー、ホーリーアタック、ポイズンアタック、ワイドストーン | Mディフェンダー、リフレクトシールド、マジックミラー、Mサイキックウェーブ |
| #1840 呪いのブラッディナイト | [呪いのブラッディナイト JP_E_MONSTER_213](https://rotool.gungho.jp/monster/JP_E_MONSTER_213)、[呪いのブラッディナイト JP_E_MONSTER_356](https://rotool.gungho.jp/monster/JP_E_MONSTER_356) | Mクラウドキル、Mハウリングオブマンドラゴラ、Mファントムスラスト、アローシャワー、キリングオーラ、グラデュアルグラビティ、ストリップウェポン、ツーハンドクイッケン、ディスペル、ホーリーアタック、ポイズンアタック、ワイドストーン | なし |
| #1847 呪われたレイドリック | [呪われたレイドリック（4th）（赤）](https://rotool.gungho.jp/monster/JP_E_MONSTER_355)、[呪われたレイドリック（4th）](https://rotool.gungho.jp/monster/JP_MD_C_RAYDRIC) | Mクラウドキル、Mハウリングオブマンドラゴラ、Mファントムスラスト、アローシャワー、ストリップウェポン、テレキネシスアタック、ベナムフォグ、ホーリーアタック、ワイドストーン | Mディフェンダー、リフレクトシールド、マジックミラー、Mサイキックウェーブ |
| #1848 呪われたレイドリックA | [呪われたレイドリックA（4th）](https://rotool.gungho.jp/monster/JP_MD_C_RAY_ARCHER)、[呪われたレイドリックA（4th）（赤）](https://rotool.gungho.jp/monster/JP_MD_C_RAY_ARCHER_G) | Mクラウドキル、Mハウリングオブマンドラゴラ、Mファントムスラスト、アローシャワー、ストリップウェポン、テレキネシスアタック、ホーリーアタック、ワイドストーン | Mディフェンダー、リフレクトシールド、マジックミラー、Mサイキックウェーブ |
| #1849 呪われた執事 | [呪われた執事（4th）（赤）](https://rotool.gungho.jp/monster/JP_E_MONSTER_353)、[呪われた執事（4th）](https://rotool.gungho.jp/monster/JP_MD_C_ZOMBIE) | Mクラウドキル、Mハウリングオブマンドラゴラ、Mファントムスラスト、アローシャワー、ストリップウェポン、テレキネシスアタック、ブレイクアーマー、ベナムフォグ、ホーリーアタック、ポイズンアタック、ワイドストーン | Mディフェンダー、リフレクトシールド、マジックミラー、Mサイキックウェーブ、Mレイオブジェネシス |
| #1853 変貌のカーリッツバーグ | [変貌のカーリッツバーグ（4th）](https://rotool.gungho.jp/monster/JP_MD_C_KHALITZ)、[変貌のカーリッツバーグ（4th）（赤）](https://rotool.gungho.jp/monster/JP_MD_C_KHALITZ_G) | Mクラウドキル、Mハウリングオブマンドラゴラ、Mファントムスラスト、アローシャワー、ストリップウェポン、テレキネシスアタック、ブレイクアーマー、ホーリーアタック、ポイズンアタック、ワイドストーン | Mディフェンダー、リフレクトシールド、マジックミラー、Mサイキックウェーブ |
| #1854 変貌の白騎士 | [変貌の白騎士（4th）](https://rotool.gungho.jp/monster/JP_MD_C_W_KNIGHT)、[変貌の白騎士（4th）（赤）](https://rotool.gungho.jp/monster/JP_MD_C_W_KNIGHT_G) | Mクラウドキル、Mハウリングオブマンドラゴラ、Mファントムスラスト、アローシャワー、ストリップウェポン、テレキネシスアタック、ブレイクアーマー、ベナムフォグ、ホーリーアタック、ポイズンアタック、ワイドストーン | Mレイオブジェネシス、Mディフェンダー、リフレクトシールド、マジックミラー、Mサイキックウェーブ |

## 公式の個体を特定できない登録（現行ツールで24件）

このうち19件は過去の資料に個体の記録があります。能力差のある候補や攻略資料のみの例も含め、上の公式集計からは除外しています。

- [#645 (×)バコナワの意志](https://ragnarokonline.gungho.jp/special/episode/port-malaya/data_monster.html)　メテオストームの使用報告があります。計算機の登録Matkが0のため、倍率による試算は保留しています。 [当時の記録](https://marurupon.blog.fc2.com/blog-entry-11.html)
- [#713 (仮)ジュラルリン](https://ragnarokonline.gungho.jp/special/dimensiondiver3/data.html)　隣接時にハンマーフォールLv1の報告。直接攻撃の倍率には使いません。 [当時の記録](https://www.roquest.work/?Event%2FDimensionDiver3rd=)
- [#714 (仮)スピリン](https://ragnarokonline.gungho.jp/special/dimensiondiver3/data.html)　隣接時にハンマーフォールLv1の報告。直接攻撃の倍率には使いません。 [当時の記録](https://www.roquest.work/?Event%2FDimensionDiver3rd=)
- [#718 (仮)デッドラゴラ](https://ragnarokonline.gungho.jp/special/dimensiondiver3/data.html)　旧公式のLv105と登録Lv100に差があります。自決の記述から自爆ダメージは推定しません。
- [#731 (仮)冥王ハーデス(2013)](https://ragnarokonline.gungho.jp/special/dimensiondiver3/data.html)　旧公式はHP642,003・Atk2,542。登録HP643,003・Atk3,215と異なります。弱体化後のハムデスとは別に扱います。
- [#732 (仮)ハムデス(2013)](https://ragnarokonline.gungho.jp/special/dimensiondiver3/data.html)　冥王ハーデスの弱体化後。旧公式のAtk1,466と登録値に差があります。
- [#733 (仮)死神ジョーカー(2013)](https://ragnarokonline.gungho.jp/special/dimensiondiver3/data.html)　旧公式のAtk1,375と登録値に差があります。特定攻撃での自決は被弾試算から除外します。
- [#734 (仮)アラマキ(2013)](https://www.roquest.work/?Event%2FDimensionDiver3rd=)　当時の攻略資料でLv・HP・属性は一致。使用技と攻撃能力は未確認です。
- [#735 (仮)魔龍ヤルフォイ(2013)](https://ragnarokonline.gungho.jp/special/dimensiondiver3/data.html)　旧公式のAtk614と登録値に差があります。カート系の技は弱体化の条件です。
- [#736 (仮)バツフォイ(2013)](https://ragnarokonline.gungho.jp/special/dimensiondiver3/data.html)　魔龍ヤルフォイの弱体化後。旧公式のAtk1,912と登録値に差があります。
- [#737 (仮)暗黒神ナイ(2013)](https://ragnarokonline.gungho.jp/special/dimensiondiver3/data.html)　旧公式のAtk1,121と登録値に差があります。火の設置技は弱体化の条件です。
- [#738 (仮)ネフレン(2013)](https://ragnarokonline.gungho.jp/special/dimensiondiver3/data.html)　暗黒神ナイの弱体化後。旧公式のAtk1,391と登録値に差があります。
- [#739 (仮)魚帝ママン(2013)](https://ragnarokonline.gungho.jp/special/dimensiondiver3/data.html)　旧公式のAtk2,245と登録値に差があります。ブラストマインは弱体化の条件です。
- [#740 (仮)メンサ(2013)](https://ragnarokonline.gungho.jp/special/dimensiondiver3/data.html)　魚帝ママンの弱体化後。旧公式のAtk1,229と登録値に差があります。
- [#742 (仮)女帝GG(2013)](https://ragnarokonline.gungho.jp/special/dimensiondiver3/data.html)　遠距離攻撃の記述がありますが技名は未確認。旧公式のAtk8,816と登録値に差があります。
- [#972 無慈悲なジオイアの影](https://ragnarokonline.gungho.jp/special/13th-anniversary/dungeon.html)　庭園での戦闘記録。風耐性の記述だけでは攻撃名は特定できません。 [当時の記録](https://rolog.blog.jp/archives/2292915.html)
- [#973 将軍デヒョンの影](https://ragnarokonline.gungho.jp/special/13th-anniversary/dungeon.html)　回廊で取り巻きの召喚を確認。本体のウォーターボールは採用していません。 [当時の記録](https://rolog.blog.jp/archives/2293270.html)
- [#974 亡者の守護者カデスの影](https://ragnarokonline.gungho.jp/special/13th-anniversary/dungeon.html)　祭祀場の戦闘記録。取り巻きの召喚以外の技名は未確認です。 [当時の記録](https://rolog.blog.jp/archives/2305350.html)
- [#975 狂信者ヒュリエルの影](https://ragnarokonline.gungho.jp/special/13th-anniversary/dungeon.html)　旧市街地でボスのアースクエイクを確認。同じ戦闘のファイアーボルトは発動元未確認です。 [当時の記録](https://rolog.blog.jp/archives/2305982.html)

- 未対応　#518 (×)クブリン(未実装)、#1442 タイニー
- テスト・手入力等　#654 スイカ(BOSS)(test用)、#1139 生体MVP（3F）、#1140 生体MVP（4F）

## 公式の使用スキル欄に技がない登録（48件）

#63 ナイトガーディアン、#503 守護石、#504 バリケード、#638 忌み木のビョンウンゴ、#700 呪いのカーリッツバーグ、#710 魔王の部下、#711 怪しい存在、#743 大長老アイリン、#744 フェイヨン警備兵、#745 フェイヨン守護兵、#746 大人しい警備犬、#747 凶暴な警備犬、#807 炎火のモロクの現身、#808 歪んだモロクの現身、#809 冷気のモロクの現身、#820 モルス・グール、#821 モルス・オシリス、#822 モルス・アーチャー、#824 モルス・ベリット、#827 モロク??、#900 ギガンテス、#901 機動のギガンテス、#902 レッドギガンテス、#903 双斧ギガンテス、#904 機動の双斧ギガンテス、#905 双斧レッドギガンテス、#1164 鋭いアイシクル、#1296 呪詛の魔眼、#1315 ガーディアンの部品、#1338 呪いの茨、#1348 サンドバッグマン(無1)、#1349 サンドバッグマン(念1)、#1350 サンドバッグマン（無4）、#1351 サンドバッグマン（水4）、#1352 サンドバッグマン（地4）、#1353 サンドバッグマン（火4）、#1354 サンドバッグマン（風4）、#1355 サンドバッグマン（毒4）、#1356 サンドバッグマン（聖4）、#1357 サンドバッグマン（闇4）、#1358 サンドバッグマン（念4）、#1359 サンドバッグマン（不死4）、#1677 メイズクリスタル（MD）、#1833 強力な呪いの茨、#1844 呪いの茨、#2466 ウォーターメロン、#2578 強欲なオウルデューク（ハード）、#2613 強靭な強欲なオウルデューク（ハード）

## 使用名はあるが専用の被ダメージ試算がない登録（21件）

回復や移動、状態異常など、ダメージを与えない技も使用名に含めます。

#37 エクリプス、#494 モロクの現身（精霊型）、#505 治癒の茨、#508 浄化の茨、#593 テンタクルス、#603 頭領タコの足、#637 憤怒のビョンウンゴ、#759 アンソニ（MD）、#763 工場警備員の魂、#826 モルス・プランクトン、#1009 不死の串刺し軍団兵、#1192 白色のベアドール、#1432 ぐにゃぐにゃした蟻の卵、#1451 ジュエル、#1664 ハッピーポリン（A）（MD）、#1665 ハッピーポリン（B）（MD）、#1666 ハッピーポリン（C）（MD）、#1667 ハッピーポリン（D）（MD）、#1898 アイスウィンドの卵、#1949 暴食のフレームスカル、#1988 暴食のフレームスカル（ノーマル）

## 更新

リポジトリのルートで `node util/monster-skills/bosses.mjs --check` を実行します。差分を確認してから `--write` で再生成します。
