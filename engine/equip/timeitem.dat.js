import { 時限効果 } from "./item-record.js";
/**
 * 「アイテム時限効果」のデータを定義しています
 * 一つの次元効果を複数の装備に紐づけることが可能です
 * その場合、装備1に紐づいた時限効果Aと装備2に紐づいた時限効果Aは同一データなので加算されません
 * 発動した数だけ加算されるような時限効果を表現したい場合にはデータを分けて定義してください
 */

export const TIME_ITEM_ID_NONE = 0;
export const TIME_ITEM_ID_AICILA_CARD = 1;
export const TIME_ITEM_ID_ICE_TITAN_CARD = 2;
export const TIME_ITEM_ID_ATOLOS_CARD = 3;
export const TIME_ITEM_ID_ANNOLIAN_CARD = 4;
export const TIME_ITEM_ID_ALCHEMIST_CARD_SET = 5;
export const TIME_ITEM_ID_ANSATSUSHANO_DUMASCUS_TOKKO = 6;
export const TIME_ITEM_ID_IXIONNO_HANE = 7;
export const TIME_ITEM_ID_VAMBERK_CARD = 8;
export const TIME_ITEM_ID_WOLF_HEZIN = 9;
export const TIME_ITEM_ID_ANGELIC_RING = 10;
export const TIME_ITEM_ID_GLORIOUS_GRENADEGUN = 11;
export const TIME_ITEM_ID_GLORIOUS_JAMADAHAR = 12;
export const TIME_ITEM_ID_GLORIOUS_TABLET = 13;
export const TIME_ITEM_ID_GLORIOUS_FUMASHURIKEN = 14;
export const TIME_ITEM_ID_GLORIOUS_BLOODY_ROAR = 15;
export const TIME_ITEM_ID_KOENNO_TWINEDGE = 16;
export const TIME_ITEM_ID_KOKKOCHAN = 17;
export const TIME_ITEM_ID_SABAKUNO_YUGURE_KAZE_SET = 18;
export const TIME_ITEM_ID_SHADOW_GUARD_WALKER_SET = 19;
export const TIME_ITEM_ID_SENTO_FUMASHURIKEN_TOKKO = 20;
export const TIME_ITEM_ID_SOENNO_TWINEDGE = 21;
export const TIME_ITEM_ID_SOLDIER_GATLINGGUN = 22;
export const TIME_ITEM_ID_SOLDIER_GRENADEGUN = 23;
export const TIME_ITEM_ID_SOLDIER_HANDGUN = 24;
export const TIME_ITEM_ID_TEGRYON = 25;
export const TIME_ITEM_ID_TOSHINO_BATTLE_FIST_YUMO = 26;
export const TIME_ITEM_ID_NAGANO_UROKO_YOROI = 27;
export const TIME_ITEM_ID_NOBLE_HAT = 28;
export const TIME_ITEM_ID_VIOLET_FEAR = 29;
export const TIME_ITEM_ID_BLOODY_EAT = 30;
export const TIME_ITEM_ID_BLUE_RIBBON = 31;
export const TIME_ITEM_ID_HODREMRIN_CARD = 32;
export const TIME_ITEM_ID_MISRIL_MAGIC_MANT = 33;
export const TIME_ITEM_ID_RING_OF_FLAME_LORD = 34;
export const TIME_ITEM_ID_SEIREN_VENSER_MVP_CARD = 35;
export const TIME_ITEM_ID_SOLDIER_SHOTGUN = 36;
export const TIME_ITEM_ID_VAINA = 37;
export const TIME_ITEM_ID_RUBEL = 38;
export const TIME_ITEM_ID_CHRONOS = 39;
export const TIME_ITEM_ID_NEMESIS = 40;
export const TIME_ITEM_ID_DUNAIL_CARD = 41;
export const TIME_ITEM_ID_RATATOSK_CAD = 42;
export const TIME_ITEM_ID_FIRA_CARD = 43;
export const TIME_ITEM_ID_IGNIS_CAP = 44;
export const TIME_ITEM_ID_RUDO_MASK = 45;
export const TIME_ITEM_ID_SHINPANNO_MACE_PHYSICAL = 46;
export const TIME_ITEM_ID_SHINPANNO_MACE_MAGICAL = 47;
export const TIME_ITEM_ID_SHINPANNO_MACE_2_PHYSICAL = 48;
export const TIME_ITEM_ID_SHINPANNO_MACE_2_MAGICAL = 49;
export const TIME_ITEM_ID_PEOTH_SET = 50;
export const TIME_ITEM_ID_SHIRAHANO_MANT = 51;
export const TIME_ITEM_ID_NAGANO_UROKOTATE = 52;
export const TIME_ITEM_ID_SHIBAINUBO_SET = 53;
export const TIME_ITEM_ID_VNDER_CANMER_SHUCHURYOKU_KOZYO = 54;
export const TIME_ITEM_ID_VNDER_CANMER_BAKURETSU_HADO = 55;
export const TIME_ITEM_ID_RALF_FONG_TWIEGE_666 = 56;
export const TIME_ITEM_ID_VALKYRIE_CIRCLET_SET = 57;
export const TIME_ITEM_ID_SHISHIONO_KABUTO = 58;
export const TIME_ITEM_ID_PIAMET_CHANGE = 59;
export const TIME_ITEM_ID_OWLDUKENO_SILKHAT_AMPLV2 = 60;
export const TIME_ITEM_ID_OKAMIMOYONO_TEKKO = 61;
export const TIME_ITEM_ID_OWLDUKENO_SILKHAT_AMPLV4 = 62;
export const TIME_ITEM_ID_OWLDUKENO_SILKHAT_AMPLV6 = 63;
export const TIME_ITEM_ID_KITSUNE_SUZU_RIBBON = 64;
export const TIME_ITEM_ID_NEKOMIMI_BERET_SET = 65;
export const TIME_ITEM_ID_DATENSHINO_TATE = 66;
export const TIME_ITEM_ID_BERET_BOSS_BOSHI = 67;
export const TIME_ITEM_ID_DULGER_HYUKKENOFUKU = 68;
export const TIME_ITEM_ID_AKUMA_BARAINO_SHO = 69;
export const TIME_ITEM_ID_RANDEL_ROLENCE_CARD = 70;
export const TIME_ITEM_ID_ATAMANORI_FEERIL_FUYUSURU_KENZYANO_ISHI_SET = 71;
export const TIME_ITEM_ID_EIYUNO_KONSEKI_SUPPORT = 72;
export const TIME_ITEM_ID_GEFFEN_MAHOTAIKAI_SUPPORT_ATK = 73;
export const TIME_ITEM_ID_GEFFEN_MAHOTAIKAI_SUPPORT_MATK = 74;
export const TIME_ITEM_ID_GEFFEN_MAHOTAIKAI_SUPPORT_RESIST = 75;
export const TIME_ITEM_ID_BANIRMIRTBO_FUYUSURU_KENZYANO_ISHI = 76;
export const TIME_ITEM_ID_SURVIVAL_CIRCLET_SET = 77;
export const TIME_ITEM_ID_YUSHANO_HIDDEN_CLOTH = 78;
export const TIME_ITEM_ID_ECLAGE_ORBE = 79;
export const TIME_ITEM_ID_12TH_ANIVERSERY_SUPPORT = 80;
export const TIME_ITEM_ID_RUEEZENO_AKAIKUTSU_PERMET_TURTLE_CARD = 81;
export const TIME_ITEM_ID_AWL_VAICAUNTNO_SILKHAT = 82;
export const TIME_ITEM_ID_SHADOW_STUFF = 83;
export const TIME_ITEM_ID_IORNE_STUFF = 84;
export const TIME_ITEM_ID_SARANO_ROBE = 85;
export const TIME_ITEM_ID_FURUBITA_BALLERINANO_KAMIKAZARI = 86;
export const TIME_ITEM_ID_FURUBITA_BLAZING_SOUL = 87;
export const TIME_ITEM_ID_FURUBITA_MINSTRELSONGNO_BOSHI = 88;
export const TIME_ITEM_ID_FURUBITA_SHADOW_CROWN = 89;
export const TIME_ITEM_ID_LEASER_OF_EAGLE_DELAY_CUT = 90;
export const TIME_ITEM_ID_LEASER_OF_EAGLE_TRUE_SIGHT = 91;
export const TIME_ITEM_ID_S_ATK = 92;
export const TIME_ITEM_ID_S_MATK = 93;
export const TIME_ITEM_ID_S_AVOID = 94;
export const TIME_ITEM_ID_S_MAXHP = 95;
export const TIME_ITEM_ID_S_QUICK = 96;
export const TIME_ITEM_ID_S_CRI = 97;
export const TIME_ITEM_ID_SHADOW_RING = 98;
export const TIME_ITEM_ID_POWERED_SET = 99;
export const TIME_ITEM_ID_SHIPPU = 100;
export const TIME_ITEM_ID_TENCHI = 101;
export const TIME_ITEM_ID_LOLANO_TEKKYU_SET = 102;
export const TIME_ITEM_ID_RUDONO_ROLLPAPER = 103;
export const TIME_ITEM_ID_RUDO_CARD = 104;
export const TIME_ITEM_ID_AVENGER_CLAYMORE = 105;
export const TIME_ITEM_ID_AVENGER_BLOODYROAR = 106;
export const TIME_ITEM_ID_AVENGER_GRENADEGUN = 107;
export const TIME_ITEM_ID_RISUMIMI_HOODBO = 108;
export const TIME_ITEM_ID_SUITEN = 109;
export const TIME_ITEM_ID_ROKINO_ASSASIN_MASK = 110;
export const TIME_ITEM_ID_TOZOKUNO_SUSUME_DAIIKKAN_BERSERK = 111;
export const TIME_ITEM_ID_TOZOKUNO_SUSUME_DAIIKKAN_OVER_TRUST_MAX = 112;
export const TIME_ITEM_ID_TOZOKUNO_SUSUME_DAIIKKAN_MAHORYOKU_ZOFUKU = 113;
export const TIME_ITEM_ID_TOKIMAZYUTSUSHINO_ROBE = 114;
export const TIME_ITEM_ID_HIMAWARI_SHONEN = 115;
export const TIME_ITEM_ID_JULIET_DE_RACHEL = 116;
export const TIME_ITEM_ID_GOFUSEKI_PEORTH_SET = 117;
export const TIME_ITEM_ID_RUNE_KNIGHT_SEIREN_CARD_RUNE_KNIGHT_SEIREN_MVP_CARD = 118;
export const TIME_ITEM_ID_WARLOCK_CATHERINE_CARD_WARLOCK_CATHERINE_MVP_CARD = 119;
export const TIME_ITEM_ID_RANGER_CECIL_CARD_RANGER_CECIL_MVP_CARD = 120;
export const TIME_ITEM_ID_ARCH_BISHOP_MARGARETTE_CARD_ARCH_BISHOP_MARGARETTE_MVP_CARD = 121;
export const TIME_ITEM_ID_GUILLOTINE_CROSS_ELEMES_CARD_GUILLOTINE_CROSS_ELEMES_MVP_CARD = 122;
export const TIME_ITEM_ID_MECHANIC_HAWARD_CARD_MECHANIC_HAWARD_MVP_CARD = 123;
export const TIME_ITEM_ID_ROYAL_GUARD_RANDEL_CARD_ROYAL_GUARD_RANDEL_MVP_CARD = 124;
export const TIME_ITEM_ID_SORCERER_CERIA_CARD_SORCERER_CERIA_MVP_CARD = 125;
export const TIME_ITEM_ID_MINSTREL_ARFOSIO_CARD_MINSTREL_ARFOSIO_MVP_CARD = 126;
export const TIME_ITEM_ID_WANDERER_TRENTINI_CARD_WANDERER_TRENTINI_MVP_CARD = 127;
export const TIME_ITEM_ID_SHURA_CHENG_CARD_SHURA_CHENG_MVP_CARD = 128;
export const TIME_ITEM_ID_SHADOW_CHASER_GARTY_CARD_SHADOW_CHASER_GARTY_MVP_CARD = 129;
export const TIME_ITEM_ID_GENETIC_EMUR_CARD_GENETIC_EMUR_MVP_CARD = 130;
export const TIME_ITEM_ID_AVENGER_JAMADAHAR = 131;
export const TIME_ITEM_ID_HYAKKA = 132;
export const TIME_ITEM_ID_SHINRINO_KAIHO = 133;
export const TIME_ITEM_ID_SHAKUNETSUNO_KEN = 134;
export const TIME_ITEM_ID_NARAKUNO_KEN = 135;
export const TIME_ITEM_ID_ZYOKANO_KEN = 136;
export const TIME_ITEM_ID_SHUGEKISHANO_ROBE = 137;
export const TIME_ITEM_ID_CUTIE_CARD = 138;
export const TIME_ITEM_ID_GODS_SWORD_ONRYOBUSHI_CARD = 139;
export const TIME_ITEM_ID_CANCER = 140;
export const TIME_ITEM_ID_SURVIVAL_SHOES_SURVIVAL_ROD_DEX_S1 = 141;
export const TIME_ITEM_ID_SURVIVAL_SHOES_SURVIVAL_ROD_INT_S1 = 142;
export const TIME_ITEM_ID_HAO = 143;
export const TIME_ITEM_ID_ZYOO_FACEWORM = 144;
export const TIME_ITEM_ID_JITTER_BUG = 145;
export const TIME_ITEM_ID_GOWAN = 146;
export const TIME_ITEM_ID_DAKITSUKI_SYAMUNEKO = 147;
export const TIME_ITEM_ID_FURUBITA_SHUGONOKANMURI = 148;
export const TIME_ITEM_ID_ULTIMATE_MODE_CHANGER_PEORTH_ARTIFACT = 149;
export const TIME_ITEM_ID_CELINENO_BROACH_AKURYONO_ITONO_TEBUKURO = 150;
export const TIME_ITEM_ID_FUSHINO_GUNDAN_NINSHIKIHYO_HIMAWARI_SHONEN = 151;
export const TIME_ITEM_ID_GOKETSU = 152;
export const TIME_ITEM_ID_ILLUSION_RENGEKINO_TSUME = 153;
export const TIME_ITEM_ID_TOKUSHUKANNKYO_KATSUDOYO_BOOTS_DARKLORD_CARD = 154;
export const TIME_ITEM_ID_FURUBITA_HAKENTAINO_YUBIWA_FURUBITA_BONECIRCRET = 155;
export const TIME_ITEM_ID_FUSHOHENO_GANTAI_SEIREN_VIENSER_MVP_CARD = 156;
export const TIME_ITEM_ID_ZETSUBONO_KAMI_MOROCC_CARD = 157;
export const TIME_ITEM_ID_ENCHANT_HONOIKAZUCHINOOKAMI_AR = 158;
export const TIME_ITEM_ID_ENCHANT_HONOIKAZUCHINOOKAMI_DEX100 = 159;
export const TIME_ITEM_ID_GREATER_DRACLE_HORN = 160;
export const TIME_ITEM_ID_OKAMINOKAMINO_HAGOROMO_KTULLANUX = 161;
export const TIME_ITEM_ID_SHINO_YOKUDO = 162;
export const TIME_ITEM_ID_DEMONISH_SWORD_ONRYOBUSHI_CARD = 163;
export const TIME_ITEM_ID_BOOSTER_LANCE_OS = 164;
export const TIME_ITEM_ID_X_FATAL_FLASH = 165;
export const TIME_ITEM_ID_X_FIRING_SHOT = 166;
export const TIME_ITEM_ID_X_LUCKY_STRIKE = 167;
export const TIME_ITEM_ID_X_OVER_POWER = 168;
export const TIME_ITEM_ID_X_SPELL_BUSTER = 169;
export const TIME_ITEM_ID_X_UNLIMIT_VITAL = 170;
export const TIME_ITEM_ID_AWL_BARRONNO_MANT = 171;
export const TIME_ITEM_ID_MAGICAL_CLOTH = 172;
export const TIME_ITEM_ID_EXTREME = 173;
export const TIME_ITEM_ID_SOLOMONNO_PENDANT = 174;
export const TIME_ITEM_ID_T_POWER_BOOST = 175;
export const TIME_ITEM_ID_T_MAGIC_BOOST = 176;
export const TIME_ITEM_ID_T_ASSAULT = 177;
export const TIME_ITEM_ID_PIKAPIKA_NYANNYAN_CROWN = 178;
export const TIME_ITEM_ID_CHAPUCHAPU_NYANPU_HAT = 179;
export const TIME_ITEM_ID_KUMANO_CHIKARA = 180;
export const TIME_ITEM_ID_KOSOKU = 181;
export const TIME_ITEM_ID_KOGAI = 182;
export const TIME_ITEM_ID_BOSOSHITA_MARYOKU = 183;
export const TIME_ITEM_ID_OWASHINO_GANKO = 184;
export const TIME_ITEM_ID_KOUUNNA_HI = 185;
export const TIME_ITEM_ID_KAKUSEI_OKAMINOKAMINO_HAGOROMO_KTULLANUX = 186;
export const TIME_ITEM_ID_OKAMINOKAMINO_HAGOROMO_FUINSARETA_KTULLANUX = 187;
export const TIME_ITEM_ID_KAKUSEI_OKAMINOKAMINO_HAGOROMO_FUINSARETA_KTULLANUX = 188;
export const TIME_ITEM_ID_METAL_DEATH_ADDER = 189;
export const TIME_ITEM_ID_SENZAI_KAIHO_GUILLOTINE_CROSS = 190;
export const TIME_ITEM_ID_POLLUX_BOOK = 191;
export const TIME_ITEM_ID_KAKUSE_TOKUSHU_KANKYO_KATSUDOYO_BOOTS_FUINSARETA_DARKLORD_CARD = 192;
export const TIME_ITEM_ID_TOKUSHU_KANKYO_KATSUDOYO_BOOTS_FUINSARETA_DARKLORD_CARD = 193;
export const TIME_ITEM_ID_GULARUSION_UNLIMIT = 194;
export const TIME_ITEM_ID_GULARUSION_AGI_PLUS = 195;
export const TIME_ITEM_ID_INVIDIA_BANDLE = 196;
export const TIME_ITEM_ID_S_FATAL_FLASH = 197;
export const TIME_ITEM_ID_S_FIRING_SHOT = 198;
export const TIME_ITEM_ID_S_LUCKY_STRIKE = 199;
export const TIME_ITEM_ID_S_OVER_POWER = 200;
export const TIME_ITEM_ID_S_SPELL_BUSTER = 201;
export const TIME_ITEM_ID_S_UNLIMIT_VITAL = 202;
export const TIME_ITEM_ID_CRYSTAL_BLADE_NECKLACE = 203;
export const TIME_ITEM_ID_IMPERIAL_ANIMAL_ROBE = 204;
export const TIME_ITEM_ID_GRACE_ANIMAL_ROBE = 205;
export const TIME_ITEM_ID_ROYAL_WHIP = 206;
export const TIME_ITEM_ID_ROYAL_CELLO = 207;
export const TIME_ITEM_ID_TATSUINUNO_UDEWA_GOKETSU = 208;
export const TIME_ITEM_ID_SANGAKU_HELMET = 209;
export const TIME_ITEM_ID_GRACE_MENUS_SUIT = 210;
export const TIME_ITEM_ID_PARACELSUS_GLOVE_HAO = 211;
export const TIME_ITEM_ID_MELON_ARMS = 212;
export const TIME_ITEM_ID_SHUKUSEINO_KUTSU = 213;
export const TIME_ITEM_ID_FUINSARETA_ATOLOS_CARD = 214;
export const TIME_ITEM_ID_ENCHANT_HOZYONO_MEGAMI_ATLOS = 215;
export const TIME_ITEM_ID_ENCHANT_HOZYONO_MEGAMI_FUINSARETA_ATOLOS_CARD = 216;
export const TIME_ITEM_ID_TRAVELER_RING_GOKETSU = 217;
export const TIME_ITEM_ID_DARK_TRIAD = 218;
export const TIME_ITEM_ID_ILLUSION_IBARANO_TSUE = 219;
export const TIME_ITEM_ID_ILLUSION_STUFF_OF_TEAR = 220;
export const TIME_ITEM_ID_ILLUSION_ANCIENT_DUGGER_TELECHINESIS_INSTENCE = 221;
export const TIME_ITEM_ID_ILLUSION_ANCIENT_DUGGER_MAGICAL_UP = 222;
export const TIME_ITEM_ID_SENZAI_KAKUSE_CRAZY_WEED = 223;
export const TIME_ITEM_ID_SENZAI_KAKUSE_ARROW_STORM = 224;
export const TIME_ITEM_ID_SENZAI_KAKUSE_JUDEX = 225;
export const TIME_ITEM_ID_SENZAI_KAKUSE_MANGETSU_KYAKU = 226;
export const TIME_ITEM_ID_SENZAI_KAKUSE_OTORO = 227;
export const TIME_ITEM_ID_SENZAI_KAKUSE_SAVAGENO_TAMASHI = 228;
export const TIME_ITEM_ID_SENZAI_KAKUSE_SISIKO = 229;
export const TIME_ITEM_ID_SENZAI_KAKUSE_ARMS_CANNON = 230;
export const TIME_ITEM_ID_SENZAI_KAKUSE_JACK_FROST = 231;
export const TIME_ITEM_ID_SENZAI_KAKUSE_IGNITION_BREAK = 232;
export const TIME_ITEM_ID_KOKUYOKUNO_SHITO = 233;
export const TIME_ITEM_ID_IKYONO_TOKATSUSHA_TURTLE_GENERAL = 234;
export const TIME_ITEM_ID_IKYONO_TOKATSUSHA_FUINSARETA_TURTLE_GENERAL = 235;
export const TIME_ITEM_ID_LUDE = 236;
export const TIME_ITEM_ID_SENZAI_KAKUSE_BUNISHING_BASTER = 237;
export const TIME_ITEM_ID_DETECT_STUFF = 238;
export const TIME_ITEM_ID_INORU_MONO = 239;
export const TIME_ITEM_ID_KYOKANSURU_MONO = 240;
export const TIME_ITEM_ID_KOFUKUWO_ATAERU_MONO = 241;
export const TIME_ITEM_ID_HOHOEMU_MONO = 242;
export const TIME_ITEM_ID_SINFUL_RUBY_NECKLACE = 243;
export const TIME_ITEM_ID_ZINRIKI = 244;
export const TIME_ITEM_ID_PLAGARION = 245;
export const TIME_ITEM_ID_MYSTERY_WING = 246;
export const TIME_ITEM_ID_VOLCARING = 247;
export const TIME_ITEM_ID_SHIGERING = 248;
export const TIME_ITEM_ID_DEMI_FREYA = 249;
export const TIME_ITEM_ID_LAVA_TODO = 250;
export const TIME_ITEM_ID_FUZINO_MAKEN = 251;
export const TIME_ITEM_ID_UNMEINO_YARI = 252;
export const TIME_ITEM_ID_SERENO_VIOLIN = 253;
export const TIME_ITEM_ID_ZYABARAKEN = 254;
export const TIME_ITEM_ID_HENI_CHIMERA_FULGOR = 255;
export const TIME_ITEM_ID_YUENNARU_TENZYONO_MIYAKO = 256;
export const TIME_ITEM_ID_URUNO_KAGO = 257;
export const TIME_ITEM_ID_MUNEN_MUSO = 258;
export const TIME_ITEM_ID_DOKUTSU_FUTOKA = 259;
export const TIME_ITEM_ID_KAKYU_RGAN = 260;
export const TIME_ITEM_ID_ENCHANT_GOKETSU_SENZAI_KAIHO_WIND_HAWK_3 = 261;
export const TIME_ITEM_ID_ENCHANT_GOKETSU_SENZAI_KAIHO_INQUISITOR_2 = 262;
export const TIME_ITEM_ID_CHOTOTSU_MOUSHIN = 269;
export const TIME_ITEM_ID_TRIANGLE_DISASTER = 275;
export const TIME_ITEM_ID_FLUSH_DETECT_STAFF = 276;
export const TIME_ITEM_ID_ENCHANT_GOKETSU_SENZAI_KAIHO_SHADOW_CHASER_2 = 277;
export const TIME_ITEM_ID_MAKENSHI_SAKRAY_CARD = 294;
export const TIME_ITEM_ID_ADD_ELEMENTAL_POISON_ATK_50 = 324;
export const TIME_ITEM_ID_ADD_ELEMENTAL_FIRE_ATK_50 = 325;
export const TIME_ITEM_ID_ADD_ELEMENTAL_WIND_ATK_50 = 326;
export const TIME_ITEM_ID_ADD_ELEMENTAL_EARTH_ATK_50 = 327;
export const TIME_ITEM_ID_ADD_ELEMENTAL_HOLY_ATK_100 = 328;
export const TIME_ITEM_ID_ADD_ELEMENTAL_HOLY_ATK_50 = 329;
export const TIME_ITEM_ID_ADD_ELEMENTAL_WATER_ATK_50 = 330;
export const TIME_ITEM_ID_ADD_ELEMENTAL_WIND_ATK_30 = 332;
export const TIME_ITEM_ID_ADD_ELEMENTAL_WATER_ATK_30 = 333;
export const TIME_ITEM_ID_ADD_ELEMENTAL_POISON_ATK_30 = 334;
export const TIME_ITEM_ID_ADD_ELEMENTAL_DARK_ATK_30 = 335;
export const TIME_ITEM_ID_ADD_ELEMENTAL_FIRE_ATK_30 = 364;
export const TIME_ITEM_ID_DIMENSIONAL_BOOTS_NO_FIXED_CAST = 365;

export const ITEM_SP_TIME_OBJ = [
時限効果({
    "ID": 0, "名前": "装備/カードの時限性補助効果+NPC支援+期間限定",
    "発動元": [{"その他":0}],
    "説明": "なし"
}),
時限効果({
    "ID": 1, "名前": "アイシラカード",
    "発動元": [{"カード":472}],
    "説明": "詠唱-50%、FLEE+30",
    "能力": [
        { "効果": "FLEE加算", "値": 30 }
    ]
}),
時限効果({
    "ID": 2, "名前": "アイスタイタンカード",
    "発動元": [{"カード":484}],
    "説明": "DEF+10",
    "能力": [
        { "効果": "DEF加算", "値": 10 }
    ]
}),
時限効果({
    "ID": 3, "名前": "アトロスカード",
    "発動元": [{"カード":463}],
    "説明": "ASPD+100%",
    "能力": [
        { "効果": "ASPD増加", "値": 100 }
    ]
}),
時限効果({
    "ID": 4, "名前": "アノリアンカード",
    "発動元": [{"カード":224}],
    "説明": "集中力向上Lv1（★ステ欄下部注意参照★）"
}),
時限効果({
    "ID": 5, "名前": "アルケミスト優遇カードセット",
    "発動元": [{"カード":461}],
    "説明": "アドレナリンラッシュ(全ての武器)"
}),
時限効果({
    "ID": 6, "名前": "暗殺者のダマスカス(特攻)",
    "発動元": [{"装備":898}],
    "説明": "発勁効果(錐計算)",
    "能力": [
        { "効果": "相手の防御力が高いほど与えるダメージが増加", "値": 1 }
    ]
}),
時限効果({
    "ID": 7, "名前": "イクシオンの羽",
    "発動元": [{"装備":821}],
    "説明": "ASPD+7%",
    "能力": [
        { "効果": "ASPD増加", "値": 7 }
    ]
}),
時限効果({
    "ID": 8, "名前": "ヴァンベルクカード",
    "発動元": [{"カード":471}],
    "説明": "CRI+100",
    "能力": [
        { "効果": "CRI加算", "値": 100 }
    ]
}),
時限効果({
    "ID": 9, "名前": "ウルフヘジン",
    "発動元": [{"装備":708}],
    "説明": "物理被ダメージ20%減少、MDEF-20%"
}),
時限効果({
    "ID": 10, "名前": "エンジェリックリング",
    "発動元": [{"装備":1000}],
    "説明": "ヒール、サンク、Pピッチャーの回復量+20%",
    "能力": [
        { "効果": "ヒール系スキル使用時HP回復量増加", "値": 20 }
    ]
}),
時限効果({
    "ID": 11, "名前": "グロリアスグレネードガン",
    "発動元": [{"装備":1103}],
    "説明": "ASPD+20%",
    "能力": [
        { "効果": "ASPD増加", "値": 20 }
    ]
}),
時限効果({
    "ID": 12, "名前": "グロリアスジャマハダル(+9)",
    "発動元": [{"装備":1091}],
    "説明": "ASPD+100%",
    "能力": [
        { "効果": "ASPD増加", "値": 100 }
    ]
}),
時限効果({
    "ID": 13, "名前": "グロリアスタブレット",
    "発動元": [{"装備":1094}],
    "説明": "ATK+200",
    "能力": [
        { "効果": "ATK加算", "値": 200 }
    ]
}),
時限効果({
    "ID": 14, "名前": "グロリアス風魔手裏剣",
    "発動元": [{"装備":1098}],
    "説明": "風魔手裏剣投げと一閃のダメージ+100%",
    "能力": [
        { "効果": "スキルダメージ増加", "スキル": "風魔手裏剣投げ", "値": 100 },
        { "効果": "スキルダメージ増加", "スキル": "一閃", "値": 100 },
        { "効果": "スキルダメージ増加", "スキル": "一閃(MaxHP固定)", "値": 100 }
    ]
}),
時限効果({
    "ID": 15, "名前": "グロリアスブラッディロア(+9)",
    "発動元": [{"装備":1090}],
    "説明": "ASPD+100%",
    "能力": [
        { "効果": "ASPD増加", "値": 100 }
    ]
}),
時限効果({
    "ID": 16, "名前": "紅炎のツインエッジ",
    "発動元": [{"装備":933}],
    "説明": "一般モンスターの防御力無視",
    "能力": [
        { "効果": "PENETRATE_DEF", "値": 1 }
    ]
}),
時限効果({
    "ID": 17, "名前": "こっこちゃん",
    "発動元": [{"装備":1012}],
    "説明": "ラウドボイス"
}),
時限効果({
    "ID": 18, "名前": "砂漠の夕暮れ+砂漠の風セット",
    "発動元": [{"装備":818}],
    "説明": "ASPD+100%",
    "能力": [
        { "効果": "ASPD増加", "値": 100 }
    ]
}),
時限効果({
    "ID": 19, "名前": "シャドウガード+ウォーカーセット",
    "発動元": [{"装備":995}],
    "説明": "FLEE+20",
    "能力": [
        { "効果": "FLEE加算", "値": 20 }
    ]
}),
時限効果({
    "ID": 20, "名前": "戦闘風魔手裏剣(特攻)",
    "発動元": [{"装備":931}],
    "説明": "風魔手裏剣投げと一閃のダメージ+100%",
    "能力": [
        { "効果": "スキルダメージ増加", "スキル": "風魔手裏剣投げ", "値": 100 },
        { "効果": "スキルダメージ増加", "スキル": "一閃", "値": 100 },
        { "効果": "スキルダメージ増加", "スキル": "一閃(MaxHP固定)", "値": 100 }
    ]
}),
時限効果({
    "ID": 21, "名前": "蒼炎のツインエッジ",
    "発動元": [{"装備":932}],
    "説明": "一般モンスターの防御力無視",
    "能力": [
        { "効果": "PENETRATE_DEF", "値": 1 }
    ]
}),
時限効果({
    "ID": 22, "名前": "ソルジャーガトリングガン",
    "発動元": [{"装備":927}],
    "説明": "ATK+80",
    "能力": [
        { "効果": "ATK加算", "値": 80 }
    ]
}),
時限効果({
    "ID": 23, "名前": "ソルジャーグレネードガン",
    "発動元": [{"装備":929}],
    "説明": "ATK+300",
    "能力": [
        { "効果": "ATK加算", "値": 300 }
    ]
}),
時限効果({
    "ID": 24, "名前": "ソルジャーハンドガン",
    "発動元": [{"装備":925}],
    "説明": "ASPD+100%",
    "能力": [
        { "効果": "ASPD増加", "値": 100 }
    ]
}),
時限効果({
    "ID": 25, "名前": "テグリョン(JobLV70)",
    "発動元": [{"装備":934}],
    "説明": "ATK+50",
    "能力": [
        { "効果": "ATK加算", "値": 50 }
    ]
}),
時限効果({
    "ID": 26, "名前": "闘士のバトルフィスト(勇猛)",
    "発動元": [{"装備":916}],
    "説明": "阿修羅覇凰拳の詠唱-100%",
    "能力": [
        { "効果": "スキル変動詠唱割合減少", "スキル": "阿修羅覇凰拳(SP調整可)", "値": 100 },
        { "効果": "スキル変動詠唱割合減少", "スキル": "阿修羅覇凰拳(MaxSP-1固定)", "値": 100 }
    ]
}),
時限効果({
    "ID": 27, "名前": "ナーガの鱗鎧",
    "発動元": [{"装備":989}],
    "説明": "ATK+20",
    "能力": [
        { "効果": "ATK加算", "値": 20 }
    ]
}),
時限効果({
    "ID": 28, "名前": "ノーブルハット",
    "発動元": [{"装備":1129}],
    "説明": "アドレナリンラッシュ(全ての武器)"
}),
時限効果({
    "ID": 29, "名前": "バイオレットフィアー",
    "発動元": [{"装備":935}],
    "説明": "一般モンスターの防御力無視",
    "能力": [
        { "効果": "PENETRATE_DEF", "値": 1 }
    ]
}),
時限効果({
    "ID": 30, "名前": "ブラッディイート",
    "発動元": [{"装備":819}],
    "説明": "CRI+100、ATK+50",
    "能力": [
        { "効果": "CRI加算", "値": 100 },
        { "効果": "ATK加算", "値": 50 }
    ]
}),
時限効果({
    "ID": 31, "名前": "ブルーリボン",
    "発動元": [{"装備":885}],
    "説明": "集中力向上Lv2（★ステ欄下部注意参照★）"
}),
時限効果({
    "ID": 32, "名前": "完全回避+30",
    "発動元": [{"カード":467},{"装備":4605},{"装備":4606}],
    "説明": "完全回避+30",
    "能力": [
        { "効果": "完全回避", "値": 30 }
    ]
}),	// 467 ホドレムリン, 4605 封印された怨霊+ゴッズ, 4606 封印された怨霊+デモニッシュ
時限効果({
    "ID": 33, "名前": "ミスリルマジックマント",
    "発動元": [{"装備":709}],
    "説明": "魔法被ダメージ20%減少、DEF-20%"
}),
時限効果({
    "ID": 34, "名前": "リングオブフレームロード",
    "発動元": [{"装備":728}],
    "説明": "爆裂波動Lv1"
}),
時限効果({
    "ID": 35, "名前": "セイレン=ウィンザー(MVP)カード",
    "発動元": [{"カード":178}],
    "説明": "バーサーク"
}),
時限効果({
    "ID": 36, "名前": "ソルジャーショットガン",
    "発動元": [{"装備":928}],
    "説明": "ATK+100",
    "能力": [
        { "効果": "ATK加算", "値": 100 }
    ]
}),
時限効果({
    "ID": 37, "名前": "ヴァイナ",
    "発動元": [{"装備":1157}],
    "説明": "物理与ダメージ+10%",
    "能力": [
        { "効果": "物理ダメージ増加", "値": 10 }
    ]
}),
時限効果({
    "ID": 38, "名前": "ルーベル",
    "発動元": [{"装備":1158}],
    "説明": "バッシュ/ボウリングバッシュのダメージ+20%",
    "能力": [
        { "効果": "スキルダメージ増加", "スキル": "バッシュ", "値": 20 },
        { "効果": "スキルダメージ増加", "スキル": "ボウリングバッシュ", "値": 20 }
    ]
}),
時限効果({
    "ID": 39, "名前": "クロノス",
    "発動元": [{"装備":1172}],
    "説明": "MATK+12%/SP消費量+20%",
    "能力": [
        { "効果": "魔法ダメージ増加", "値": 12 },
        { "効果": "消費SP減少", "値": 20 }
    ]
}),
時限効果({
    "ID": 40, "名前": "ネメシス",
    "発動元": [{"装備":820}],
    "説明": "ATK+50",
    "能力": [
        { "効果": "ATK加算", "値": 50 }
    ]
}),
時限効果({
    "ID": 41, "名前": "ドゥネイールカード",
    "発動元": [{"カード":544}],
    "説明": "完全回避+10",
    "能力": [
        { "効果": "完全回避", "値": 10 }
    ]
}),
時限効果({
    "ID": 42, "名前": "ラタトスクカード",
    "発動元": [{"カード":545}],
    "説明": "固定詠唱-50%"
}),
時限効果({
    "ID": 43, "名前": "フィラカード",
    "発動元": [{"カード":547}],
    "説明": "CRI+20",
    "能力": [
        { "効果": "CRI加算", "値": 20 }
    ]
}),
時限効果({
    "ID": 44, "名前": "イグニスキャップ",
    "発動元": [{"装備":1461}],
    "説明": "一般モンスターの防御力無視",
    "能力": [
        { "効果": "PENETRATE_DEF", "値": 1 }
    ]
}),
時限効果({
    "ID": 45, "名前": "ルードマスク",
    "発動元": [{"装備":1468}],
    "説明": "ラウドボイス"
}),
時限効果({
    "ID": 46, "名前": "審判のメイス",
    "発動元": [{"装備":1569}],
    "説明": "悪魔への物理+20%",
    "能力": [
        { "効果": "悪魔形への物理ダメージ増加", "値": 20 }
    ]
}),
時限効果({
    "ID": 47, "名前": "審判のメイス",
    "発動元": [{"装備":1569}],
    "説明": "悪魔への魔法+20%",
    "能力": [
        { "効果": "悪魔形への魔法ダメージ増加", "値": 20 }
    ]
}),
時限効果({
    "ID": 48, "名前": "審判のメイスII",
    "発動元": [{"装備":1571}],
    "説明": "悪魔への物理+40%",
    "能力": [
        { "効果": "悪魔形への物理ダメージ増加", "値": 40 }
    ]
}),
時限効果({
    "ID": 49, "名前": "審判のメイスII",
    "発動元": [{"装備":1571}],
    "説明": "悪魔への魔法+40%",
    "能力": [
        { "効果": "悪魔形への魔法ダメージ増加", "値": 40 }
    ]
}),
時限効果({
    "ID": 50, "名前": "ペオースセット",
    "発動元": [{"装備":1586}],
    "説明": "コンセントレイションのAspd+2",
    "能力": [
        { "効果": "ASPD加算", "値": 2 }
    ]
}),
時限効果({
    "ID": 51, "名前": "白羽のマント",
    "発動元": [{"装備":1602}],
    "説明": "FLEE+20",
    "能力": [
        { "効果": "FLEE加算", "値": 20 }
    ]
}),
時限効果({
    "ID": 52, "名前": "ナーガの鱗盾",
    "発動元": [{"装備":993}],
    "説明": "盾精錬値×3%を物理反射"
}),
時限効果({
    "ID": 53, "名前": "柴犬帽(黒)+忠節の首輪",
    "発動元": [{"装備":1683}],
    "説明": "(仮)Atk+(30+30x頭精錬値)"
}),
時限効果({
    "ID": 54, "名前": "ヴンダーカンマー",
    "発動元": [{"装備":1404}],
    "説明": "集中力向上Lv5（★ステ欄下部注意参照★）"
}),
時限効果({
    "ID": 55, "名前": "ヴンダーカンマー",
    "発動元": [{"装備":1404}],
    "説明": "爆裂波動Lv3"
}),
時限効果({
    "ID": 56, "名前": "ラルフ・フォン・ツィーゲ666世",
    "発動元": [{"装備":1746}],
    "説明": "アドレナリンラッシュ(全ての武器)"
}),
時限効果({
    "ID": 57, "名前": "ヴァルキリーサークレットSET",
    "発動元": [{"装備":1786}],
    "説明": "ランドグリス変化(Hit-10)",
    "能力": [
        { "効果": "HIT加算", "値": -10 }
    ]
}),
時限効果({
    "ID": 58, "名前": "獅子王の兜",
    "発動元": [{"装備":1814}],
    "説明": "ラウドボイス"
}),
時限効果({
    "ID": 59, "名前": "ピアメット変化",
    "発動元": [{"装備":1886}],
    "説明": "ピアメットのリボン精錬値3毎にMatk+5"
}),
時限効果({
    "ID": 60, "名前": "オウルデュークのシルクハット",
    "発動元": [{"装備":1889}],
    "説明": "魔法力増幅Lv2"
}),
時限効果({
    "ID": 61, "名前": "狼紋様の手甲",
    "発動元": [{"装備":1988}],
    "説明": "ATK+100,FLEE-50",
    "能力": [
        { "効果": "ATK加算", "値": 100 },
        { "効果": "FLEE加算", "値": -50 }
    ]
}),
時限効果({
    "ID": 62, "名前": "オウルデュークのシルクハットSet",
    "発動元": [{"装備":2021}],
    "説明": "魔法力増幅Lv4"
}),
時限効果({
    "ID": 63, "名前": "オウルデュークのシルクハットSet",
    "発動元": [{"装備":2022}],
    "説明": "魔法力増幅Lv6"
}),
時限効果({
    "ID": 64, "名前": "狐耳鈴リボン",
    "発動元": [{"装備":2085}],
    "説明": "月夜花変化(Cri+100,遠距離物理+5%)",
    "能力": [
        { "効果": "CRI加算", "値": 100 },
        { "効果": "遠距離ダメージ増加", "値": 5 }
    ]
}),
時限効果({
    "ID": 65, "名前": "ネコミミベレーset",
    "発動元": [{"装備":2103}],
    "説明": "ワイルドローズに変身(All Status+8)",
    "能力": [
        { "効果": "全基本ステータス加算", "値": 8 }
    ]
}),
時限効果({
    "ID": 66, "名前": "堕天使の盾",
    "発動元": [{"装備":2118}],
    "説明": "ディレイ-10%～",
    "能力": [
        { "効果": "スキルディレイ減少", "値": 10 }
    ]
}),
時限効果({
    "ID": 67, "名前": "ベレーBOSS帽子(キングポリン変化)",
    "発動元": [{"その他":0}],
    "説明": "小中大へ物理+20%",
    "能力": [
        { "効果": "小型への物理ダメージ増加", "値": 20 },
        { "効果": "中型への物理ダメージ増加", "値": 20 },
        { "効果": "大型への物理ダメージ増加", "値": 20 }
    ]
}),
時限効果({
    "ID": 68, "名前": "ドゥルガー+ヒュッケ服",
    "発動元": [{"装備":2171}],
    "説明": "一般モンスターの防御力無視",
    "能力": [
        { "効果": "PENETRATE_DEF", "値": 1 }
    ]
}),
時限効果({
    "ID": 69, "名前": "悪魔祓いの書",
    "発動元": [{"装備":2178}],
    "説明": "魔法防御力無視"
}),
時限効果({
    "ID": 70, "名前": "ランデル=ロレンスカード",
    "発動元": [{"カード":719}],
    "説明": "オートガードLv3"
}),
時限効果({
    "ID": 71, "名前": "頭フィーリル+浮遊する賢者",
    "発動元": [{"装備":2281}],
    "説明": "ASPD+2,全武器DA_Lv10",
    "能力": [
        { "効果": "ASPD加算", "値": 2 }
    ]
}),
時限効果({
    "ID": 72, "名前": "■(期間限定)英雄支援",
    "発動元": [{"その他":0}],
    "説明": "英雄の痕跡+20%"
}),
時限効果({
    "ID": 73, "名前": "▲(NPC)ゲフェン魔法大会支援",
    "発動元": [{"その他":0}],
    "説明": "人間形ATK+10%",
    "能力": [
        { "効果": "人間形への物理ダメージ増加", "値": 10 }
    ]
}),
時限効果({
    "ID": 74, "名前": "▲(NPC)ゲフェン魔法大会支援",
    "発動元": [{"その他":0}],
    "説明": "人間形Matk+10%",
    "能力": [
        { "効果": "人間形への魔法ダメージ増加", "値": 10 }
    ]
}),
時限効果({
    "ID": 75, "名前": "▲(NPC)ゲフェン魔法大会支援",
    "発動元": [{"その他":0}],
    "説明": "人間形耐性+10%",
    "能力": [
        { "効果": "人間形モンスター耐性", "値": 10 }
    ]
}),
時限効果({
    "ID": 76, "名前": "バニル帽＋浮遊する賢者の石",
    "発動元": [{"装備":2284}],
    "説明": "ダブルキャスティングLv1"
}),
時限効果({
    "ID": 77, "名前": "サバイバルサークレットSET",
    "発動元": [{"装備":2339}],
    "説明": "変動詠唱時間-50%",
    "能力": [
        { "効果": "変動詠唱減少", "値": -50 }
    ]
}),
時限効果({
    "ID": 78, "名前": "勇者のヒドゥンクロース",
    "発動元": [{"装備":2361}],
    "説明": "Cri+20,Flee+20,Atk+10%,Matk+10%",
    "能力": [
        { "効果": "CRI加算", "値": 20 },
        { "効果": "FLEE加算", "値": 20 },
        { "効果": "物理ダメージ増加", "値": 10 },
        { "効果": "魔法ダメージ増加", "値": 10 }
    ]
}),
時限効果({
    "ID": 79, "名前": "▲(NPC)◯◯の手紙/エクラージュ オーブ支援",
    "発動元": [{"その他":0}],
    "説明": "ステータス+6(料理扱い),AtkとMatk+24"
}),
時限効果({
    "ID": 80, "名前": "■(期間限定)12thアニバ星座支援",
    "発動元": [{"その他":0}],
    "説明": "与ダメ+30%/被ダメ-40%"
}),
時限効果({
    "ID": 81, "名前": "ルイーゼの赤い靴+パーメットC",
    "発動元": [{"装備":2408}],
    "説明": "Def+200,Mdef+20",
    "能力": [
        { "効果": "DEF加算", "値": 200 },
        { "効果": "MDEF加算", "値": 20 }
    ]
}),
時限効果({
    "ID": 82, "名前": "オウルヴァイカウントのシルクハット",
    "発動元": [{"装備":2413}],
    "説明": "攻撃速度上昇"
}),
時限効果({
    "ID": 83, "名前": "シャドウスタッフ",
    "発動元": [{"装備":2428}],
    "説明": "ヘルインフェルノの詠唱時間-30%",
    "能力": [
        { "効果": "スキル変動詠唱割合減少", "スキル": "ヘルインフェルノ", "値": 30 }
    ]
}),
時限効果({
    "ID": 84, "名前": "アイオーンスタッフ",
    "発動元": [{"装備":2429}],
    "説明": "リリース後1秒魔法威力UP。ﾘﾘｰｽ後のため魔法力増幅無効"
}),
時限効果({
    "ID": 85, "名前": "サラのローブ",
    "発動元": [{"装備":2526}],
    "説明": "鎧精錬値1上がる度にMatk+8"
}),
時限効果({
    "ID": 86, "名前": "古びたバレリーナの髪飾り",
    "発動元": [{"装備":2596}],
    "説明": "シビアレインストームのダメージ+100%",
    "能力": [
        { "効果": "スキルダメージ増加", "スキル": "シビアレインストーム", "値": 100 }
    ]
}),
時限効果({
    "ID": 87, "名前": "古びたブレイジングソウル",
    "発動元": [{"装備":2600}],
    "説明": "詠唱時間-100%",
    "能力": [
        { "効果": "変動詠唱減少", "値": -100 }
    ]
}),
時限効果({
    "ID": 88, "名前": "古びたミンストレルソングの帽子",
    "発動元": [{"装備":2596}],
    "説明": "シビアレインストームのダメージ+100%",
    "能力": [
        { "効果": "スキルダメージ増加", "スキル": "シビアレインストーム", "値": 100 }
    ]
}),
時限効果({
    "ID": 89, "名前": "古びたシャドウクラウン",
    "発動元": [{"装備":2608}],
    "説明": "DEX+100",
    "能力": [
        { "効果": "DEX加算（旧）", "値": 100 }
    ]
}),
時限効果({
    "ID": 90, "名前": "レーザーオブイーグル",
    "発動元": [{"装備":2634}],
    "説明": "セシル=ディモン変化(スキルディレイ-100%)",
    "能力": [
        { "効果": "スキルディレイ減少", "値": 100 }
    ]
}),
時限効果({
    "ID": 91, "名前": "レーザーオブイーグル",
    "発動元": [{"装備":2634}],
    "説明": "セシル=ディモン変化後のトゥルーサイトLv2"
}),
時限効果({
    "ID": 92, "名前": "S-Atk",
    "発動元": [{"カード":944}],
    "説明": "ATK+150",
    "能力": [
        { "効果": "ATK加算", "値": 150 }
    ]
}),
時限効果({
    "ID": 93, "名前": "S-Matk",
    "発動元": [{"カード":945}],
    "説明": "MATK+150",
    "能力": [
        { "効果": "MATK加算", "値": 150 }
    ]
}),
時限効果({
    "ID": 94, "名前": "S-Avoid",
    "発動元": [{"カード":946}],
    "説明": "完全回避+100",
    "能力": [
        { "効果": "完全回避", "値": 100 }
    ]
}),
時限効果({
    "ID": 95, "名前": "S-MaxHP",
    "発動元": [{"カード":947}],
    "説明": "MaxHP+7500,HP+7500",
    "能力": [
        { "効果": "MAXHP加算", "値": 7500 }
    ]
}),
時限効果({
    "ID": 96, "名前": "S-Quick",
    "発動元": [{"カード":948}],
    "説明": "詠唱時間-100%,スキルディレイ-100%",
    "能力": [
        { "効果": "変動詠唱減少", "値": -100 },
        { "効果": "スキルディレイ減少", "値": 100 }
    ]
}),
時限効果({
    "ID": 97, "名前": "S-Cri",
    "発動元": [{"カード":949}],
    "説明": "Cri+100",
    "能力": [
        { "効果": "CRI加算", "値": 100 }
    ]
}),
時限効果({
    "ID": 98, "名前": "シャドウリング",
    "発動元": [{"装備":2704}],
    "説明": "トライアングルショット強化"
}),
時限効果({
    "ID": 99, "名前": "パワードセット",
    "発動元": [{"装備":2714}],
    "説明": "被弾時スキルディレイ-30%",
    "能力": [
        { "効果": "スキルディレイ減少", "値": 30 }
    ]
}),
時限効果({
    "ID": 100, "名前": "疾風",
    "発動元": [{"カード":1006}],
    "説明": "攻撃速度+70%、詠唱時間-70%、ｽｷﾙﾃﾞｨﾚｲ-70%",
    "能力": [
        { "効果": "ASPD増加", "値": 70 },
        { "効果": "変動詠唱減少", "値": -70 },
        { "効果": "スキルディレイ減少", "値": 70 }
    ]
}),
時限効果({
    "ID": 101, "名前": "天地",
    "発動元": [{"カード":1007}],
    "説明": "詠唱時間-70%、ｽｷﾙﾃﾞｨﾚｲ-70%、敵のDef・Mdef100%無視",
    "能力": [
        { "効果": "変動詠唱減少", "値": -70 },
        { "効果": "スキルディレイ減少", "値": 70 },
        { "効果": "IGNORE_DEF_ALL", "値": 100 },
        { "効果": "IGNORE_MDEF_ALL", "値": 100 }
    ]
}),
時限効果({
    "ID": 102, "名前": "ローラの鎖鉄球セット",
    "発動元": [{"装備":2747}],
    "説明": "敵のDef100%無視",
    "能力": [
        { "効果": "IGNORE_DEF_ALL", "値": 100 }
    ]
}),
時限効果({
    "ID": 103, "名前": "ルドのロールペーパー",
    "発動元": [{"装備":2753}],
    "説明": "聖属性魔法攻撃で与えるダメージ+10%",
    "能力": [
        { "効果": "聖属性魔法ダメージ増加", "値": 10 }
    ]
}),
時限効果({
    "ID": 104, "名前": "ルドカード",
    "発動元": [{"カード":1011}],
    "説明": "Agi+44",
    "能力": [
        { "効果": "AGI加算（旧）", "値": 44 }
    ]
}),
時限効果({
    "ID": 105, "名前": "アヴェンジャークレイモア",
    "発動元": [{"装備":2758}],
    "説明": "スキルディレイ-100%",
    "能力": [
        { "効果": "スキルディレイ減少", "値": 100 }
    ]
}),
時限効果({
    "ID": 106, "名前": "アヴェンジャーブラッディロア",
    "発動元": [{"装備":2761}],
    "説明": "Atk+100",
    "能力": [
        { "効果": "ATK加算", "値": 100 }
    ]
}),
時限効果({
    "ID": 107, "名前": "アヴェンジャーグレネードガン",
    "発動元": [{"装備":2769}],
    "説明": "攻撃速度+20%",
    "能力": [
        { "効果": "ASPD増加", "値": 20 }
    ]
}),
時限効果({
    "ID": 108, "名前": "リス耳フード帽",
    "発動元": [{"装備":2785}],
    "説明": "クリティカル攻撃で与えるダメージ+100%",
    "能力": [
        { "効果": "クリティカルダメージ増加", "値": 100 }
    ]
}),
時限効果({
    "ID": 109, "名前": "水天",
    "発動元": [{"カード":1067}],
    "説明": "詠唱時間-70%、スキルディレイ-70%、消費SP-70%",
    "能力": [
        { "効果": "変動詠唱減少", "値": -70 },
        { "効果": "スキルディレイ減少", "値": 70 },
        { "効果": "消費SP減少", "値": 70 }
    ]
}),
時限効果({
    "ID": 110, "名前": "ロキのアサシンマスク",
    "発動元": [{"装備":2854}],
    "説明": "Agi + 10、Atk + 10",
    "能力": [
        { "効果": "AGI加算（旧）", "値": 10 },
        { "効果": "ATK加算", "値": 10 }
    ]
}),
時限効果({
    "ID": 111, "名前": "盗賊のすすめ第一巻",
    "発動元": [{"装備":2860}],
    "説明": "バーサークLv1"
}),
時限効果({
    "ID": 112, "名前": "盗賊のすすめ第一巻",
    "発動元": [{"装備":2860}],
    "説明": "オーバートラストマックスLv5"
}),
時限効果({
    "ID": 113, "名前": "盗賊のすすめ第一巻",
    "発動元": [{"装備":2860}],
    "説明": "魔法力増幅Lv5"
}),
時限効果({
    "ID": 114, "名前": "時魔術師のローブ",
    "発動元": [{"装備":2880}],
    "説明": "Int+3×精錬値"
}),
時限効果({
    "ID": 115, "名前": "ひまわり少年",
    "発動元": [{"装備":2911}],
    "説明": "メテオストームで与えるダメージ+60%",
    "能力": [
        { "効果": "スキルダメージ増加", "スキル": "メテオストーム", "値": 60 }
    ]
}),
時限効果({
    "ID": 116, "名前": "ジュリエットディレイチェル",
    "発動元": [{"装備":2912}],
    "説明": "Atk+50",
    "能力": [
        { "効果": "ATK加算", "値": 50 }
    ]
}),
時限効果({
    "ID": 117, "名前": "業風石ペオースセット",
    "発動元": [{"装備":2968}],
    "説明": "スキルディレイ-70%",
    "能力": [
        { "効果": "スキルディレイ減少", "値": 70 }
    ]
}),
時限効果({
    "ID": 118, "名前": "ルーンナイトセイレンセット",
    "発動元": [{"カード":1187}],
    "説明": "Vit+100",
    "能力": [
        { "効果": "VIT加算（旧）", "値": 100 }
    ]
}),
時限効果({
    "ID": 119, "名前": "ウォーロックカトリーヌセット",
    "発動元": [{"カード":1190}],
    "説明": "Int+100",
    "能力": [
        { "効果": "INT加算（旧）", "値": 100 }
    ]
}),
時限効果({
    "ID": 120, "名前": "レンジャーセシルセット",
    "発動元": [{"カード":1193}],
    "説明": "Dex+100",
    "能力": [
        { "効果": "DEX加算（旧）", "値": 100 }
    ]
}),
時限効果({
    "ID": 121, "名前": "アークビショップマーガレッタセット",
    "発動元": [{"カード":1196}],
    "説明": "ヒール回復量+100%",
    "能力": [
        { "効果": "ヒール系スキル使用時HP回復量増加", "値": 100 }
    ]
}),
時限効果({
    "ID": 122, "名前": "ギロチンクロスエレメスセット",
    "発動元": [{"カード":1199}],
    "説明": "Agi+100",
    "能力": [
        { "効果": "AGI加算（旧）", "値": 100 }
    ]
}),
時限効果({
    "ID": 123, "名前": "メカニックハワードセット",
    "発動元": [{"カード":1202}],
    "説明": "Luk+100",
    "能力": [
        { "効果": "LUK加算（旧）", "値": 100 }
    ]
}),
時限効果({
    "ID": 124, "名前": "ロイヤルガードランデルセット",
    "発動元": [{"カード":1205}],
    "説明": "Vit+100",
    "能力": [
        { "効果": "VIT加算（旧）", "値": 100 }
    ]
}),
時限効果({
    "ID": 125, "名前": "ソーサラーセリアセット",
    "発動元": [{"カード":1208}],
    "説明": "Int+100",
    "能力": [
        { "効果": "INT加算（旧）", "値": 100 }
    ]
}),
時限効果({
    "ID": 126, "名前": "ミンストレルアルフォシオセット",
    "発動元": [{"カード":1211}],
    "説明": "Dex+100",
    "能力": [
        { "効果": "DEX加算（旧）", "値": 100 }
    ]
}),
時限効果({
    "ID": 127, "名前": "ワンダラートレンティーニセット",
    "発動元": [{"カード":1214}],
    "説明": "Dex+100",
    "能力": [
        { "効果": "DEX加算（旧）", "値": 100 }
    ]
}),
時限効果({
    "ID": 128, "名前": "修羅チェンセット",
    "発動元": [{"カード":1218}],
    "説明": "Str+100",
    "能力": [
        { "効果": "STR加算（旧）", "値": 100 }
    ]
}),
時限効果({
    "ID": 129, "名前": "シャドウチェイサーガーティセット",
    "発動元": [{"カード":1221}],
    "説明": "Agi+100",
    "能力": [
        { "効果": "AGI加算（旧）", "値": 100 }
    ]
}),
時限効果({
    "ID": 130, "名前": "ジェネティックエミュールセット",
    "発動元": [{"カード":1224}],
    "説明": "Luk+100",
    "能力": [
        { "効果": "LUK加算（旧）", "値": 100 }
    ]
}),
時限効果({
    "ID": 131, "名前": "アヴェンジャージャマダハル",
    "発動元": [{"装備":2762}],
    "説明": "クリダメ+20%",
    "能力": [
        { "効果": "クリティカルダメージ増加", "値": 20 }
    ]
}),
時限効果({
    "ID": 132, "名前": "百火",
    "発動元": [{"カード":1244}],
    "説明": "詠唱時間-70%、ｽｷﾙﾃﾞｨﾚｲ-70%、物理魔法ダメ+70%",
    "能力": [
        { "効果": "変動詠唱減少", "値": -70 },
        { "効果": "スキルディレイ減少", "値": 70 },
        { "効果": "全属性への物理ダメージ増加", "値": 70 },
        { "効果": "全属性への魔法ダメージ増加", "値": 70 }
    ]
}),
時限効果({
    "ID": 133, "名前": "真理の解放",
    "発動元": [{"カード":1245}],
    "説明": "完全回避+100、対ボス魔法ダメ+100%",
    "能力": [
        { "効果": "完全回避", "値": 100 },
        { "効果": "ボスへの魔法ダメージ増加", "値": 100 }
    ]
}),
時限効果({
    "ID": 134, "名前": "灼熱の剣",
    "発動元": [{"装備":3180}],
    "説明": "一般ﾓﾝｽﾀｰのDef100%無視",
    "能力": [
        { "効果": "IGNORE_DEF_NOTBOSS", "値": 100 }
    ]
}),
時限効果({
    "ID": 135, "名前": "奈落の剣",
    "発動元": [{"装備":3181}],
    "説明": "一般ﾓﾝｽﾀｰのDef100%無視",
    "能力": [
        { "効果": "IGNORE_DEF_NOTBOSS", "値": 100 }
    ]
}),
時限効果({
    "ID": 136, "名前": "浄化の剣",
    "発動元": [{"装備":3182}],
    "説明": "一般ﾓﾝｽﾀｰのDef100%無視",
    "能力": [
        { "効果": "IGNORE_DEF_NOTBOSS", "値": 100 }
    ]
}),
時限効果({
    "ID": 137, "名前": "襲撃者のローブ",
    "発動元": [{"装備":3193}],
    "説明": "魔法ﾀﾞﾒｰｼﾞ精錬値%UP"
}),
時限効果({
    "ID": 138, "名前": "CUTIEカード",
    "発動元": [{"カード":1282}],
    "説明": "ASPD+100%",
    "能力": [
        { "効果": "ASPD増加", "値": 100 }
    ]
}),
時限効果({
    "ID": 139, "名前": "ｺﾞｯｽﾞｿｰﾄﾞ&怨霊武士c",
    "発動元": [{"装備":3209}],
    "説明": "完全回避+100",
    "能力": [
        { "効果": "完全回避", "値": 100 }
    ]
}),
時限効果({
    "ID": 140, "名前": "キャンサー",
    "発動元": [{"カード":1286}],
    "説明": "DEF100%無視",
    "能力": [
        { "効果": "IGNORE_DEF_ALL", "値": 100 }
    ]
}),
時限効果({
    "ID": 141, "名前": "ｻﾊﾞｲﾊﾞﾙ(ｼｭｰｽﾞ&DEXﾛｯﾄﾞ)ｾｯﾄ",
    "発動元": [{"装備":3241}],
    "説明": "ﾁｪｰﾝﾗｲﾄﾆﾝｸﾞ +100%",
    "能力": [
        { "効果": "スキルダメージ増加", "スキル": "チェーンライトニング", "値": 100 }
    ]
}),
時限効果({
    "ID": 142, "名前": "ｻﾊﾞｲﾊﾞﾙ(ｼｭｰｽﾞ&INTﾛｯﾄﾞ)ｾｯﾄ",
    "発動元": [{"装備":3242}],
    "説明": "ﾁｪｰﾝﾗｲﾄﾆﾝｸﾞ +100%",
    "能力": [
        { "効果": "スキルダメージ増加", "スキル": "チェーンライトニング", "値": 100 }
    ]
}),
時限効果({
    "ID": 143, "名前": "覇王",
    "発動元": [{"カード":1297}],
    "説明": "STR +200",
    "能力": [
        { "効果": "STR加算（旧）", "値": 200 }
    ]
}),
時限効果({
    "ID": 144, "名前": "女王フェイスワームカード",
    "発動元": [{"カード":1305}],
    "説明": "AGI +100",
    "能力": [
        { "効果": "AGI加算（旧）", "値": 100 }
    ]
}),
時限効果({
    "ID": 145, "名前": "ジターバグカード",
    "発動元": [{"カード":1311}],
    "説明": "職業限定のトゥルーサイトLv1"
}),
時限効果({
    "ID": 146, "名前": "剛腕",
    "発動元": [{"カード":1322}],
    "説明": "ATK +100",
    "能力": [
        { "効果": "ATK加算", "値": 100 }
    ]
}),
時限効果({
    "ID": 147, "名前": "抱きつきシャムネコ",
    "発動元": [{"装備":3362}],
    "説明": "全ての基本ステータス +30",
    "能力": [
        { "効果": "全ステータス加算（HP・SPを含む旧効果）", "値": 30 }
    ]
}),
時限効果({
    "ID": 148, "名前": "古びた守護の冠",
    "発動元": [{"装備":2618}],
    "説明": "近接物理ダメージ 100%反射",
    "能力": [
        { "効果": "近距離物理攻撃反射", "値": 100 }
    ]
}),
時限効果({
    "ID": 149, "名前": "ペオース　アルティメットセット",
    "発動元": [{"装備":2539}],
    "説明": "スキルディレイ -70%",
    "能力": [
        { "効果": "スキルディレイ減少", "値": 70 }
    ]
}),
時限効果({
    "ID": 150, "名前": "セリーヌのブローチ　悪霊の糸の手袋セット",
    "発動元": [{"装備":3073}],
    "説明": "リコグナイズドスペルLv1"
}),
時限効果({
    "ID": 151, "名前": "不死の軍団認識票　ひまわり少年セット",
    "発動元": [{"装備":3422}],
    "説明": "火属性魔法攻撃+50%",
    "能力": [
        { "効果": "火属性魔法ダメージ増加", "値": 50 }
    ]
}),
時限効果({
    "ID": 152, "名前": "豪傑",
    "発動元": [{"カード":1348}],
    "説明": "完全回避+100、対ボス物理ダメ+100%",
    "能力": [
        { "効果": "完全回避", "値": 100 },
        { "効果": "ボスへの物理ダメージ増加", "値": 100 }
    ]
}),
時限効果({
    "ID": 153, "名前": "イリュージョン連撃の爪",
    "発動元": [{"装備":3507}],
    "説明": "Atk + 120",
    "能力": [
        { "効果": "ATK加算", "値": 120 }
    ]
}),
時限効果({
    "ID": 154, "名前": "特殊環境活動用ブーツ　ダークロードカードセット",
    "発動元": [{"装備":3522}],
    "説明": "火属性魔法攻撃ＵＰ"
}),
時限効果({
    "ID": 155, "名前": "古びた派遣隊の指輪　ボーンサークレット指輪セット",
    "発動元": [{"装備":3584}],
    "説明": "STR +200",
    "能力": [
        { "効果": "STR加算（旧）", "値": 200 }
    ]
}),
時限効果({
    "ID": 156, "名前": "負傷兵の眼帯　セイレンMVPカードセット",
    "発動元": [{"装備":3601}],
    "説明": "ATK +1000",
    "能力": [
        { "効果": "ATK加算", "値": 1000 }
    ]
}),
時限効果({
    "ID": 157, "名前": "絶望の神モロクカード",
    "発動元": [{"カード":1423}],
    "説明": "[インスピレーション]Lv1"
}),
時限効果({
    "ID": 158, "名前": "火雷大神",
    "発動元": [{"カード":1427}],
    "説明": "[アドレナリンラッシュ]Lv2"
}),
時限効果({
    "ID": 159, "名前": "火雷大神",
    "発動元": [{"カード":1427}],
    "説明": "Dex+100",
    "能力": [
        { "効果": "DEX加算（旧）", "値": 100 }
    ]
}),
時限効果({
    "ID": 160, "名前": "グレータードラクルホーン",
    "発動元": [{"装備":3273}],
    "説明": "ラウドボイス"
}),
時限効果({
    "ID": 161, "名前": "淤加美神の羽衣-ｸﾄﾙﾗﾅｯｸｽcSET",
    "発動元": [{"装備":3689}],
    "説明": "水属性耐性+100%",
    "能力": [
        { "効果": "水属性耐性", "値": 100 }
    ]
}),
時限効果({
    "ID": 162, "名前": "死の欲動",
    "発動元": [{"カード":1450}],
    "説明": "Flee+150、スキルディレイ-100%",
    "能力": [
        { "効果": "FLEE加算", "値": 150 },
        { "効果": "スキルディレイ減少", "値": 100 }
    ]
}),
時限効果({
    "ID": 163, "名前": "ﾃﾞﾓﾆｯｼｭｿｰﾄﾞ&怨霊武士c",
    "発動元": [{"装備":3801}],
    "説明": "完全回避+100",
    "能力": [
        { "効果": "完全回避", "値": 100 }
    ]
}),
時限効果({
    "ID": 164, "名前": "ブースターランス-OS",
    "発動元": [{"装備":3826}],
    "説明": "必中+50",
    "能力": [
        { "効果": "必中", "値": 50 }
    ]
}),
時限効果({
    "ID": 165, "名前": "X-FatalFlash",
    "発動元": [{"カード":1473}],
    "説明": "AGI+50",
    "能力": [
        { "効果": "AGI加算（旧）", "値": 50 }
    ]
}),
時限効果({
    "ID": 166, "名前": "X-FiringShot",
    "発動元": [{"カード":1474}],
    "説明": "DEX+50",
    "能力": [
        { "効果": "DEX加算（旧）", "値": 50 }
    ]
}),
時限効果({
    "ID": 167, "名前": "X-LuckyStrike",
    "発動元": [{"カード":1475}],
    "説明": "LUK+50",
    "能力": [
        { "効果": "LUK加算（旧）", "値": 50 }
    ]
}),
時限効果({
    "ID": 168, "名前": "X-OverPower",
    "発動元": [{"カード":1476}],
    "説明": "STR+50",
    "能力": [
        { "効果": "STR加算（旧）", "値": 50 }
    ]
}),
時限効果({
    "ID": 169, "名前": "X-SpellBuster",
    "発動元": [{"カード":1477}],
    "説明": "INT+50",
    "能力": [
        { "効果": "INT加算（旧）", "値": 50 }
    ]
}),
時限効果({
    "ID": 170, "名前": "X-UnlimitVital",
    "発動元": [{"カード":1478}],
    "説明": "VIT+50",
    "能力": [
        { "効果": "VIT加算（旧）", "値": 50 }
    ]
}),
時限効果({
    "ID": 171, "名前": "オウルバロンのマント",
    "発動元": [{"装備":3876}],
    "説明": "攻撃速度上昇"
}),
時限効果({
    "ID": 172, "名前": "マジカルクロース",
    "発動元": [{"装備":3906}],
    "説明": "特定魔法ダメージUP",
    "能力": [
        { "効果": "スキルダメージ増加", "スキル": "ファイアーボルト", "値": 100 },
        { "効果": "スキルダメージ増加", "スキル": "コールドボルト", "値": 100 },
        { "効果": "スキルダメージ増加", "スキル": "ライトニングボルト", "値": 100 },
        { "効果": "スキルダメージ増加", "スキル": "アーススパイク", "値": 100 }
    ]
}),
時限効果({
    "ID": 173, "名前": "Extreme",
    "発動元": [{"カード":1551}],
    "説明": "DEX+100",
    "能力": [
        { "効果": "DEX加算（旧）", "値": 100 }
    ]
}),
時限効果({
    "ID": 174, "名前": "ソロモンのペンダント",
    "発動元": [{"装備":3963}],
    "説明": "火・水・風・聖・無属性魔法ダメージ+30%",
    "能力": [
        { "効果": "火属性魔法ダメージ増加", "値": 30 },
        { "効果": "水属性魔法ダメージ増加", "値": 30 },
        { "効果": "風属性魔法ダメージ増加", "値": 30 },
        { "効果": "聖属性魔法ダメージ増加", "値": 30 },
        { "効果": "無属性魔法ダメージ増加", "値": 30 }
    ]
}),
時限効果({
    "ID": 175, "名前": "T-PowerBoost",
    "発動元": [{"カード":1613}],
    "説明": "Atk+100",
    "能力": [
        { "効果": "ATK加算", "値": 100 }
    ]
}),
時限効果({
    "ID": 176, "名前": "T-MagicBoost",
    "発動元": [{"カード":1614}],
    "説明": "Matk+100",
    "能力": [
        { "効果": "MATK加算", "値": 100 }
    ]
}),
時限効果({
    "ID": 177, "名前": "T-Assault",
    "発動元": [{"カード":1615}],
    "説明": "クリティカルダメージ + 40%",
    "能力": [
        { "効果": "クリティカルダメージ増加", "値": 40 }
    ]
}),
時限効果({
    "ID": 178, "名前": "ぴかぴかニャンニャンクラウン",
    "発動元": [{"装備":4037}],
    "説明": "消費SP - 100%",
    "能力": [
        { "効果": "消費SP減少", "値": 100 }
    ]
}),
時限効果({
    "ID": 179, "名前": "ちゃぷちゃぷニャンプーハット",
    "発動元": [{"装備":4046}],
    "説明": "完全回避 + 100",
    "能力": [
        { "効果": "完全回避", "値": 100 }
    ]
}),
時限効果({
    "ID": 180, "名前": "熊の力",
    "発動元": [{"カード":1300}],
    "説明": "Str + 200、1秒毎にHP - 500",
    "能力": [
        { "効果": "STR加算（旧）", "値": 200 }
    ]
}),
時限効果({
    "ID": 181, "名前": "光速",
    "発動元": [{"カード":1301}],
    "説明": "攻撃速度 + 100%、完全回避 + 100、1秒毎にHP - 400 , SP - 40",
    "能力": [
        { "効果": "ASPD増加", "値": 100 },
        { "効果": "完全回避", "値": 100 }
    ]
}),
時限効果({
    "ID": 182, "名前": "鋼鎧",
    "発動元": [{"カード":1302}],
    "説明": "物理攻撃で与えるダメージ - 50%、Matk - 50%、Def + 1000",
    "能力": [
        { "効果": "物理ダメージ増加", "値": -50 },
        { "効果": "魔法ダメージ増加", "値": -50 },
        { "効果": "DEF加算", "値": 1000 }
    ]
}),
時限効果({
    "ID": 183, "名前": "暴走した魔力",
    "発動元": [{"カード":888}],
    "説明": "Int + 200、1秒毎にSP - 200",
    "能力": [
        { "効果": "INT加算（旧）", "値": 200 }
    ]
}),
時限効果({
    "ID": 184, "名前": "大鷲の眼光",
    "発動元": [{"カード":1303}],
    "説明": "Dex + 200、1秒毎にSP - 50",
    "能力": [
        { "効果": "DEX加算（旧）", "値": 200 }
    ]
}),
時限効果({
    "ID": 185, "名前": "幸運な日",
    "発動元": [{"カード":1304}],
    "説明": "Luk + 200、一定確率で[宝箱]をドロップ",
    "能力": [
        { "効果": "LUK加算（旧）", "値": 200 }
    ]
}),
時限効果({
    "ID": 186, "名前": "覚醒淤加美神の羽衣-ｸﾄﾙﾗﾅｯｸｽcSET",
    "発動元": [{"装備":4066}],
    "説明": "水属性耐性+100%",
    "能力": [
        { "効果": "水属性耐性", "値": 100 }
    ]
}),
時限効果({
    "ID": 187, "名前": "淤加美神の羽衣-封印ｸﾄﾙﾗﾅｯｸｽcSET",
    "発動元": [{"装備":4068}],
    "説明": "水属性耐性+100%",
    "能力": [
        { "効果": "水属性耐性", "値": 100 }
    ]
}),
時限効果({
    "ID": 188, "名前": "覚醒淤加美神の羽衣-封印ｸﾄﾙﾗﾅｯｸｽcSET",
    "発動元": [{"装備":4067}],
    "説明": "水属性耐性+100%",
    "能力": [
        { "効果": "水属性耐性", "値": 100 }
    ]
}),
時限効果({
    "ID": 189, "名前": "メタルデスアダー",
    "発動元": [{"装備":4086}],
    "説明": "完全回避+100",
    "能力": [
        { "効果": "完全回避", "値": 100 }
    ]
}),
時限効果({
    "ID": 190, "名前": "潜在解放(ギロチンクロス)",
    "発動元": [{"カード":1691}],
    "説明": "完全回避+100",
    "能力": [
        { "効果": "完全回避", "値": 100 }
    ]
}),
時限効果({
    "ID": 191, "名前": "ポルックスブック",
    "発動元": [{"装備":4130}],
    "説明": "Atk+150",
    "能力": [
        { "効果": "ATK加算", "値": 150 }
    ]
}),
時限効果({
    "ID": 192, "名前": "覚醒特殊環境活動用ブーツ　封印されたダークロードカードセット",
    "発動元": [{"装備":4147}],
    "説明": "火属性魔法攻撃ＵＰ"
}),
時限効果({
    "ID": 193, "名前": "特殊環境活動用ブーツ　封印されたダークロードカードセット",
    "発動元": [{"装備":4149}],
    "説明": "火属性魔法攻撃ＵＰ"
}),
時限効果({
    "ID": 194, "名前": "アンリミット",
    "発動元": [{"装備":4160},{"カード":3357},{"カード":3365},{"装備":5557},{"装備":5789}],
    "説明": "アンリミット状態"
}),
時限効果({
    "ID": 195, "名前": "Agi + 100",
    "発動元": [{"装備":4160}],
    "説明": "Agi + 100",
    "能力": [
        { "効果": "AGI加算（旧）", "値": 100 }
    ]
}),
時限効果({
    "ID": 196, "名前": "インウィディアバンドル",
    "発動元": [{"装備":4167}],
    "説明": "完全回避+100",
    "能力": [
        { "効果": "完全回避", "値": 100 }
    ]
}),
時限効果({
    "ID": 197, "名前": "S-FatalFlash",
    "発動元": [{"カード":1774}],
    "説明": "AGI+50",
    "能力": [
        { "効果": "AGI加算（旧）", "値": 50 }
    ]
}),
時限効果({
    "ID": 198, "名前": "S-FiringShot",
    "発動元": [{"カード":1775}],
    "説明": "DEX+50",
    "能力": [
        { "効果": "DEX加算（旧）", "値": 50 }
    ]
}),
時限効果({
    "ID": 199, "名前": "S-LuckyStrike",
    "発動元": [{"カード":1776}],
    "説明": "LUK+50",
    "能力": [
        { "効果": "LUK加算（旧）", "値": 50 }
    ]
}),
時限効果({
    "ID": 200, "名前": "S-OverPower",
    "発動元": [{"カード":1777}],
    "説明": "STR+50",
    "能力": [
        { "効果": "STR加算（旧）", "値": 50 }
    ]
}),
時限効果({
    "ID": 201, "名前": "S-SpellBuster",
    "発動元": [{"カード":1778}],
    "説明": "INT+50",
    "能力": [
        { "効果": "INT加算（旧）", "値": 50 }
    ]
}),
時限効果({
    "ID": 202, "名前": "S-UnlimitVital",
    "発動元": [{"カード":1779}],
    "説明": "VIT+50",
    "能力": [
        { "効果": "VIT加算（旧）", "値": 50 }
    ]
}),
時限効果({
    "ID": 203, "名前": "クリスタルブレイドネックレス",
    "発動元": [{"装備":4240}],
    "説明": "物理攻撃時、全属性モンスターダメージ+15%",
    "能力": [
        { "効果": "全属性への物理ダメージ増加", "値": 15 }
    ]
}),
時限効果({
    "ID": 204, "名前": "インペリアルアニマルローブ",
    "発動元": [{"装備":4268}],
    "説明": "物理攻撃時、全属性モンスターダメージ+20%",
    "能力": [
        { "効果": "全属性への物理ダメージ増加", "値": 20 }
    ]
}),
時限効果({
    "ID": 205, "名前": "グレースアニマルローブ",
    "発動元": [{"装備":4269}],
    "説明": "物理攻撃時、全属性モンスターダメージ+50%",
    "能力": [
        { "効果": "全属性への物理ダメージ増加", "値": 50 }
    ]
}),
時限効果({
    "ID": 206, "名前": "ロイヤルウィップ",
    "発動元": [{"装備":4311}],
    "説明": "完全回避 + 100",
    "能力": [
        { "効果": "完全回避", "値": 100 }
    ]
}),
時限効果({
    "ID": 207, "名前": "ロイヤルチェロ",
    "発動元": [{"装備":4312}],
    "説明": "完全回避 + 100",
    "能力": [
        { "効果": "完全回避", "値": 100 }
    ]
}),
時限効果({
    "ID": 208, "名前": "辰戌の腕輪",
    "発動元": [{"装備":4315}],
    "説明": "完全回避 + 100",
    "能力": [
        { "効果": "完全回避", "値": 100 }
    ]
}),
時限効果({
    "ID": 209, "名前": "山岳ヘルメット",
    "発動元": [{"装備":4316}],
    "説明": "純粋VIT+1毎に[パワースイング]ダメ+1%"
}),
時限効果({
    "ID": 210, "名前": "グレースメナススーツ",
    "発動元": [{"装備":4330}],
    "説明": "必中+50%、物理全属性モンスター+15%",
    "能力": [
        { "効果": "必中", "値": 50 },
        { "効果": "全属性への物理ダメージ増加", "値": 15 }
    ]
}),
時限効果({
    "ID": 211, "名前": "パラケルススグローブ＆覇王セット",
    "発動元": [{"装備":4385}],
    "説明": "必中+100%",
    "能力": [
        { "効果": "必中", "値": 100 }
    ]
}),
時限効果({
    "ID": 212, "名前": "メロン武器",
    "発動元": [{"装備":4404},{"装備":4405},{"装備":4406},{"装備":4407},{"装備":4408},{"装備":4409},{"装備":4410},{"装備":4411},{"装備":4412},{"装備":4413},{"装備":4414},{"装備":4415},{"装備":4416},{"装備":4417},{"装備":4418},{"装備":4419},{"装備":4420},{"装備":4421},{"装備":4422},{"装備":4423},{"装備":4424},{"装備":4425},{"装備":4426}],
    "説明": "消費SP-100%",
    "能力": [
        { "効果": "消費SP減少", "値": 100 }
    ]
}),
時限効果({
    "ID": 213, "名前": "粛清の靴",
    "発動元": [{"装備":4449}],
    "説明": "ジュデックスのダメージ + BaseLv%",
    "能力": [
        { "効果": "スキルダメージ増加", "スキル": "ジュデックス", "BaseLvごと": 1, "値": 1 }
    ]
}),
時限効果({
    "ID": 214, "名前": "封印されたアトロスカード",
    "発動元": [{"カード":1941}],
    "説明": "ASPD+30%",
    "能力": [
        { "効果": "ASPD増加", "値": 30 }
    ]
}),
時限効果({
    "ID": 215, "名前": "豊穣の女神＆アトロスカード",
    "発動元": [{"カード":2029}],
    "説明": "ASPD+100%",
    "能力": [
        { "効果": "ASPD増加", "値": 100 }
    ]
}),
時限効果({
    "ID": 216, "名前": "豊穣の女神＆封印されたアトロスカード",
    "発動元": [{"カード":2036}],
    "説明": "ASPD+30%",
    "能力": [
        { "効果": "ASPD増加", "値": 30 }
    ]
}),
時限効果({
    "ID": 217, "名前": "トラベラーリング＆豪傑セット",
    "発動元": [{"装備":4515}],
    "説明": "アンリミット状態"
}),
時限効果({
    "ID": 218, "名前": "ダークトライアド",
    "発動元": [{"装備":4516}],
    "説明": "アンリミット状態"
}),
時限効果({
    "ID": 219, "名前": "イリュージョン茨の杖",
    "発動元": [{"装備":4555}],
    "説明": "闇属性魔法攻撃ダメージ + 50%",
    "能力": [
        { "効果": "闇属性魔法ダメージ増加", "値": 50 }
    ]
}),
時限効果({
    "ID": 220, "名前": "イリュージョンスタッフオブティアー",
    "発動元": [{"装備":4556}],
    "説明": "聖属性魔法攻撃ダメージ + 50%",
    "能力": [
        { "効果": "聖属性魔法ダメージ増加", "値": 50 }
    ]
}),
時限効果({
    "ID": 221, "名前": "イリュージョンエンシェントダガー",
    "発動元": [{"装備":4557}],
    "説明": "テレキネシスインテンスLv3状態"
}),
時限効果({
    "ID": 222, "名前": "イリュージョンエンシェントダガー",
    "発動元": [{"装備":4557}],
    "説明": "念属性魔法攻撃ダメージ + 50%",
    "能力": [
        { "効果": "念属性魔法ダメージ増加", "値": 50 }
    ]
}),
時限効果({
    "ID": 223, "名前": "潜在覚醒(クレイジーウィード)",
    "発動元": [{"カード":2147}],
    "説明": "[クレイジーウィード]の消費SP-59",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "クレイジーウィード", "値": 59 }
    ]
}),
時限効果({
    "ID": 224, "名前": "潜在覚醒(アローストーム)",
    "発動元": [{"カード":2148}],
    "説明": "[アローストーム]の消費SP-47",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "アローストーム", "値": 47 }
    ]
}),
時限効果({
    "ID": 225, "名前": "潜在覚醒(ジュデックス)",
    "発動元": [{"カード":2149}],
    "説明": "[ジュデックス]の消費SP-46",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "ジュデックス", "値": 46 }
    ]
}),
時限効果({
    "ID": 226, "名前": "潜在覚醒(満月脚)",
    "発動元": [{"カード":2151}],
    "説明": "[満月脚]の消費SP-79",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "満月脚", "値": 79 }
    ]
}),
時限効果({
    "ID": 227, "名前": "潜在覚醒(大トロ)",
    "発動元": [{"カード":2152}],
    "説明": "[大トロ]の消費SP-59",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "大トロ", "値": 59 }
    ]
}),
時限効果({
    "ID": 228, "名前": "潜在覚醒(サベージの魂)",
    "発動元": [{"カード":2154}],
    "説明": "[サベージの魂]の消費SP-59",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "サベージの魂", "値": 59 }
    ]
}),
時限効果({
    "ID": 229, "名前": "潜在覚醒(獅子吼)",
    "発動元": [{"カード":2155}],
    "説明": "[獅子吼]の消費SP-119",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "獅子吼", "値": 119 }
    ]
}),
時限効果({
    "ID": 230, "名前": "潜在覚醒(アームズキャノン)",
    "発動元": [{"カード":2157}],
    "説明": "[アームズキャノン]の消費SP-59",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "アームズキャノン", "値": 59 }
    ]
}),
時限効果({
    "ID": 231, "名前": "潜在覚醒(ジャックフロスト)",
    "発動元": [{"カード":2158}],
    "説明": "[ジャックフロスト]の消費SP-119",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "ジャックフロスト", "値": 119 }
    ]
}),
時限効果({
    "ID": 232, "名前": "潜在覚醒(イグニッションブレイク)",
    "発動元": [{"カード":2159}],
    "説明": "[イグニッションブレイク]の消費SP-54",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "イグニッションブレイク", "値": 54 }
    ]
}),
時限効果({
    "ID": 233, "名前": "黒翼の使徒",
    "発動元": [{"カード":2220}],
    "説明": "攻撃速度+100%、固定詠唱-100%",
    "能力": [
        { "効果": "ASPD増加", "値": 100 }
    ]
}),
時限効果({
    "ID": 234, "名前": "異境の統轄者＋タートルジェネラルc",
    "発動元": [{"カード":2313}],
    "説明": "火属性物理攻撃力 + 20%"
}),
時限効果({
    "ID": 235, "名前": "異境の統轄者＋封印タートルジェネラルc",
    "発動元": [{"カード":2354}],
    "説明": "火属性物理攻撃力 + 10%"
}),
時限効果({
    "ID": 236, "名前": "ルードカード(ノビ系限定)",
    "発動元": [{"カード":218}],
    "説明": "インデュアLv1"
}),
時限効果({
    "ID": 237, "名前": "潜在覚醒(バニシングバスター)",
    "発動元": [{"カード":2390}],
    "説明": "[バニシングバスター]の消費SP-74",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "バニシングバスター", "値": 74 }
    ]
}),
時限効果({
    "ID": 238, "名前": "ディテクトスタッフ",
    "発動元": [{"装備":4628}],
    "説明": "地属性魔法攻撃ダメージ + 50%",
    "能力": [
        { "効果": "地属性魔法ダメージ増加", "値": 50 }
    ]
}),
時限効果({
    "ID": 239, "名前": "祈る者",
    "発動元": [{"カード":2433}],
    "説明": "火属性物理攻撃力 + 10%"
}),
時限効果({
    "ID": 240, "名前": "共感する者",
    "発動元": [{"カード":2434}],
    "説明": "水属性物理攻撃力 + 10%"
}),
時限効果({
    "ID": 241, "名前": "幸福を与える者",
    "発動元": [{"カード":2435}],
    "説明": "地属性物理攻撃力 + 10%"
}),
時限効果({
    "ID": 242, "名前": "微笑む者",
    "発動元": [{"カード":2436}],
    "説明": "風属性物理攻撃力 + 10%"
}),
時限効果({
    "ID": 243, "名前": "シンフルルビーネックレス",
    "発動元": [{"装備":4677}],
    "説明": "必中攻撃 + 100%",
    "能力": [
        { "効果": "必中", "値": 100 }
    ]
}),
時限効果({
    "ID": 244, "名前": "神力",
    "発動元": [{"装備":4685},{"装備":5488},{"カード":2417},{"装備":5393},{"装備":5394},{"装備":5395},{"装備":5396},{"装備":5397},{"装備":5398},{"装備":5399},{"装備":5400},{"装備":5422},{"装備":5429},{"装備":5366},{"カード":3105},{"カード":2643},{"カード":3611},{"装備":5490},{"装備":5570},{"装備":5701},{"装備":5792},{"装備":5794},{"装備":5918},{"カード":1254}],
    "説明": "BaseLv10毎に全基本ステータス+1、MaxHP+1%、Flee/Atk/Matk+10",
    "能力": [
        { "効果": "全基本ステータス加算", "BaseLvごと": 10, "値": 1 },
        { "効果": "MAXHP増加", "BaseLvごと": 10, "値": 1 },
        { "効果": "FLEE加算", "BaseLvごと": 10, "値": 10 },
        { "効果": "ATK加算", "BaseLvごと": 10, "値": 10 },
        { "効果": "MATK加算", "BaseLvごと": 10, "値": 10 }
    ]
}),
時限効果({
    "ID": 245, "名前": "プラガリオン",
    "発動元": [{"カード":2486}],
    "説明": "風属性物理攻撃力 + 20%"
}),
時限効果({
    "ID": 246, "名前": "完全回避 + 95",
    "発動元": [{"装備":4693},{"カード":3371},{"カード":4480}],
    "説明": "完全回避 + 95",
    "能力": [
        { "効果": "完全回避", "値": 95 }
    ]
}),
時限効果({
    "ID": 247, "名前": "ボルケリンカード",
    "発動元": [{"カード":2539}],
    "説明": "地属性物理攻撃力 + 20%"
}),
時限効果({
    "ID": 248, "名前": "シゲリンカード",
    "発動元": [{"カード":2543}],
    "説明": "Flee + 50",
    "能力": [
        { "効果": "FLEE加算", "値": 50 }
    ]
}),
時限効果({
    "ID": 249, "名前": "デミフレイヤカード",
    "発動元": [{"カード":2550}],
    "説明": "[インスピレーション]Lv1"
}),
時限効果({
    "ID": 250, "名前": "ラーヴァトードカード",
    "発動元": [{"カード":2553}],
    "説明": "毒属性物理攻撃力 + 10%"
}),
時限効果({
    "ID": 251, "名前": "不治の魔剣",
    "発動元": [{"装備":4823}],
    "説明": "無属性魔法ダメ + 50%",
    "能力": [
        { "効果": "無属性魔法ダメージ増加", "値": 50 }
    ]
}),
時限効果({
    "ID": 252, "名前": "運命の槍",
    "発動元": [{"装備":4825}],
    "説明": "聖属性魔法ダメ + 50%",
    "能力": [
        { "効果": "聖属性魔法ダメージ増加", "値": 50 }
    ]
}),
時限効果({
    "ID": 253, "名前": "精霊のバイオリン",
    "発動元": [{"装備":4829}],
    "説明": "無属性魔法ダメ + 50%",
    "能力": [
        { "効果": "無属性魔法ダメージ増加", "値": 50 }
    ]
}),
時限効果({
    "ID": 254, "名前": "蛇腹剣",
    "発動元": [{"装備":4831}],
    "説明": "無属性魔法ダメ + 50%",
    "能力": [
        { "効果": "無属性魔法ダメージ増加", "値": 50 }
    ]
}),
時限効果({
    "ID": 255, "名前": "変異キメラフルゴル",
    "発動元": [{"カード":2619}],
    "説明": "聖属性物理攻撃力 + 10%"
}),
時限効果({
    "ID": 256, "名前": "削除予定（神力）",
    "発動元": [],
    "説明": "ステータスUP",
    "能力": [
        { "効果": "全基本ステータス加算", "BaseLvごと": 10, "値": 1 },
        { "効果": "MAXHP増加", "BaseLvごと": 10, "値": 1 },
        { "効果": "FLEE加算", "BaseLvごと": 10, "値": 10 },
        { "効果": "ATK加算", "BaseLvごと": 10, "値": 10 },
        { "効果": "MATK加算", "BaseLvごと": 10, "値": 10 }
    ]
}),	// No.244 に統合予定したのでセーブデータのparseが必要
時限効果({
    "ID": 257, "名前": "ウルの加護",
    "発動元": [{"カード":2646}],
    "説明": "アンリミット状態"
}),
時限効果({
    "ID": 258, "名前": "無念無想",
    "発動元": [{"カード":2682}],
    "説明": "Cri+100、クリダメ+100%",
    "能力": [
        { "効果": "CRI加算", "値": 100 },
        { "効果": "クリティカルダメージ増加", "値": 100 }
    ]
}),
時限効果({
    "ID": 259, "名前": "洞窟不凍花",
    "発動元": [{"カード":2690}],
    "説明": "水属性物理攻撃力 + 20%"
}),
時限効果({
    "ID": 260, "名前": "下級ルガン",
    "発動元": [{"カード":2708}],
    "説明": "闇属性物理攻撃力 + 10%"
}),
時限効果({
    "ID": 261, "名前": "潜在解放(ウィンドホークIII)＋豪傑",
    "発動元": [{"カード":2731}],
    "説明": "アンリミット状態"
}),
時限効果({
    "ID": 262, "名前": "潜在解放(インクイジターII)＋豪傑",
    "発動元": [{"カード":2740}],
    "説明": "消費SP軽減(爆火系列)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "炎火滅魔神弾", "値": 299 },
        { "効果": "スキル消費SP固定値減少", "スキル": "爆火神弾", "値": 169 },
        { "効果": "スキル消費SP固定値減少", "スキル": "聖油洗礼", "値": 199 },
        { "効果": "スキル消費SP固定値減少", "スキル": "烈火気弾", "値": 109 }
    ]
}),
];

export const ITEM_SP_TIME_OBJ_SORT = [0,80,79,73,74,75,121,84,1,2,105,107,131,106,69,3,71,4,5,6,234,235,7,44,239,219,221,222,220,153,196,204,37,57,8,119,257,9,54,55,252,10,82,60,62,63,171,61,184,161,187,260,186,188,192,64,140,240,122,180,194,195,203,205,210,160,39,11,12,13,14,15,185,16,182,152,181,117,241,146,233,17,139,77,142,141,18,85,209,130,248,58,145,100,162,53,19,83,129,98,254,213,128,116,144,51,46,47,48,49,243,244,133,109,253,35,157,150,262,261,190,230,224,232,227,223,228,229,231,225,237,226,20,21,125,22,23,36,24,174,218,147,208,66,179,238,25,249,163,101,259,26,111,112,113,41,68,114,154,193,217,52,27,65,40,28,29,143,76,211,99,59,178,115,132,43,214,164,151,251,156,245,30,31,89,148,155,86,87,88,50,149,67,255,215,216,183,32,158,159,242,247,191,172,246,33,126,258,123,189,212,256,78,250,42,56,70,108,34,81,236,45,38,118,104,103,90,91,120,206,124,207,102,110,127,173,92,93,95,97,94,96,197,198,199,200,201,202,177,176,175,165,166,167,168,169,170,72];

ITEM_SP_TIME_OBJ[263] = 時限効果({
    "ID": 263, "名前": "魔獣の爪牙",
    "発動元": [{"カード":2886}],
    "説明": "物理・魔法攻撃命中時、一定確率で10秒間、Pow + 100",
    "能力": [
        { "効果": "POW加算", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[264] = 時限効果({
    "ID": 264, "名前": "不滅の肉体",
    "発動元": [{"カード":2887}],
    "説明": "物理・魔法攻撃命中時、一定確率で10秒間、Sta + 100",
    "能力": [
        { "効果": "STA加算", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[265] = 時限効果({
    "ID": 265, "名前": "叡知の王冠",
    "発動元": [{"カード":2888}],
    "説明": "物理・魔法攻撃命中時、一定確率で10秒間、Wis + 100",
    "能力": [
        { "効果": "WIS加算", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[266] = 時限効果({
    "ID": 266, "名前": "根源への到達",
    "発動元": [{"カード":2889}],
    "説明": "物理・魔法攻撃命中時、一定確率で10秒間、Spl + 100",
    "能力": [
        { "効果": "SPL加算", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[267] = 時限効果({
    "ID": 267, "名前": "蒼穹の覇者",
    "発動元": [{"カード":2890}],
    "説明": "物理・魔法攻撃命中時、一定確率で10秒間、Con + 100",
    "能力": [
        { "効果": "CON加算", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[268] = 時限効果({
    "ID": 268, "名前": "天与の才",
    "発動元": [{"カード":2891}],
    "説明": "物理・魔法攻撃命中時、一定確率で10秒間、Crt + 100",
    "能力": [
        { "効果": "CRT加算", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(263);
ITEM_SP_TIME_OBJ_SORT.push(264);
ITEM_SP_TIME_OBJ_SORT.push(265);
ITEM_SP_TIME_OBJ_SORT.push(266);
ITEM_SP_TIME_OBJ_SORT.push(267);
ITEM_SP_TIME_OBJ_SORT.push(268);
ITEM_SP_TIME_OBJ[269] = 時限効果({
    "ID": 269, "名前": "猪突猛進",
    "発動元": [{"カード":2831},{"装備":3818},{"装備":4268},{"装備":4269},{"装備":4455}],
    "説明": "HPが1000上がる度に アニマル系スキルで与えるダメージ + 1%"
});
ITEM_SP_TIME_OBJ_SORT.push(269);
ITEM_SP_TIME_OBJ[270] = 時限効果({
    "ID": 270, "名前": "完全回避 + 95",
    "発動元": [{"カード":2885}],
    "説明": "完全回避 + 95",
    "能力": [
        { "効果": "完全回避", "値": 95 }
    ]
});	// No.246に統合予定
ITEM_SP_TIME_OBJ_SORT.push(270);
ITEM_SP_TIME_OBJ[271] = 時限効果({
    "ID": 271, "名前": "鳴り響く小太刀",
    "発動元": [{"装備":5176}],
    "説明": "闇属性魔法攻撃ダメージ + 50%",
    "能力": [
        { "効果": "闇属性魔法ダメージ増加", "値": 50 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(271);
ITEM_SP_TIME_OBJ[272] = 時限効果({
    "ID": 272, "名前": "潜在覚醒(クロスリッパースラッシャーI)",
    "発動元": [{"カード":2828}],
    "説明": "ローリングカッターのダメージ + 150%",
    "能力": [
        { "効果": "スキルダメージ増加", "スキル": "ローリングカッター", "値": 150 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(272);
ITEM_SP_TIME_OBJ[273] = 時限効果({
    "ID": 273, "名前": "潜在解放(天帝IV)",
    "発動元": [{"カード":3071}],
    "説明": "[天命落星]で与えるダメージ + 100%",
    "能力": [
        { "効果": "スキルダメージ増加", "スキル": "天命落星", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(273);
ITEM_SP_TIME_OBJ[274] = 時限効果({
    "ID": 274, "名前": "削除予定（神力）",
    "発動元": [],
    "説明": "ステータスUP",
    "能力": [
        { "効果": "全基本ステータス加算", "BaseLvごと": 10, "値": 1 },
        { "効果": "MAXHP増加", "BaseLvごと": 10, "値": 1 },
        { "効果": "FLEE加算", "BaseLvごと": 10, "値": 10 },
        { "効果": "ATK加算", "BaseLvごと": 10, "値": 10 },
        { "効果": "MATK加算", "BaseLvごと": 10, "値": 10 }
    ]
});	// No.244 に統合したのでセーブデータのparseが必要
ITEM_SP_TIME_OBJ_SORT.push(274);
ITEM_SP_TIME_OBJ[275] = 時限効果({
    "ID": 275, "名前": "トライアングルディザスター",
    "発動元": [{"装備":4654}],
    "説明": "アンリミット状態"
});
ITEM_SP_TIME_OBJ_SORT.push(275);
ITEM_SP_TIME_OBJ[276] = 時限効果({
    "ID": 276, "名前": "フラッシュディテクトスタッフ",
    "発動元": [{"装備":5264}],
    "説明": "地属性魔法攻撃で与えるダメージ + 50%",
    "能力": [
        { "効果": "地属性魔法ダメージ増加", "値": 50 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(276);
ITEM_SP_TIME_OBJ[277] = 時限効果({
    "ID": 277, "名前": "アンリミット",
    "発動元": [{"カード":2881}],
    "説明": "アンリミット状態"
});	// No.194に統合予定
ITEM_SP_TIME_OBJ_SORT.push(277);
ITEM_SP_TIME_OBJ[278] = 時限効果({
    "ID": 278, "名前": "潜在解放(ジェネティックII)+豪傑",
    "発動元": [{"カード":2879}],
    "説明": "[カートトルネード]使用時3秒間、必中攻撃 + 100%",
    "能力": [
        { "効果": "必中", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(278);
ITEM_SP_TIME_OBJ[279] = 時限効果({
    "ID": 279, "名前": "潜在解放(アビスチェイサーIV)+豪傑",
    "発動元": [{"カード":2918}],
    "説明": "消費SP軽減(４次遠距離物理系列)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "チェーンリアクションショット", "値": 169 },
        { "効果": "スキル消費SP固定値減少", "スキル": "フレンジショット", "値": 109 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ヒットアンドスライディング", "値": 109 },
        { "効果": "スキル消費SP固定値減少", "スキル": "チェイシングショット", "値": 199 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(279);
ITEM_SP_TIME_OBJ[280] = 時限効果({
    "ID": 280, "名前": "潜在解放(マイスターIII)+豪傑",
    "発動元": [{"カード":2937}],
    "説明": "消費SP軽減(4次徒歩系列)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "アックスストンプ", "値": 299 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ラッシュストライク", "値": 299 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ラッシュクエイク", "値": 439 },
        { "効果": "スキル消費SP固定値減少", "スキル": "マイティスマッシュ", "値": 249 },
        { "効果": "スキル消費SP固定値減少", "スキル": "パワフルスイング", "値": 249 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(280);
ITEM_SP_TIME_OBJ[281] = 時限効果({
    "ID": 281, "名前": "潜在解放(ハイパーノービスIII)+真理の解放",
    "発動元": [{"カード":2933}],
    "説明": "消費SP軽減(ユピテルサンダーストーム,ヘルズドライブ,ナパームバルカンストライク)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "ユピテルサンダーストーム", "値": 79 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ヘルズドライブ", "値": 69 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ナパームバルカンストライク", "値": 109 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(281);
ITEM_SP_TIME_OBJ[282] = 時限効果({
    "ID": 282, "名前": "雪ウサギウミウシ",
    "発動元": [{"カード":3218}],
    "説明": "念属性物理攻撃力 + 10%",
    "能力": [
        { "効果": "念属性物理ダメージ増加", "値": 10 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(282);
ITEM_SP_TIME_OBJ[283] = 時限効果({
    "ID": 283, "名前": "潜在解放(インクイジターV,X)",
    "発動元": [{"カード":3247},{"カード":3462}],
    "説明": "烙印コンボ第二撃・第三撃のダメージ+100%",
    "能力": [
        { "効果": "スキルダメージ増加", "スキル": "第二撃：信念", "値": 100 },
        { "効果": "スキルダメージ増加", "スキル": "第三撃：断罪", "値": 100 },
        { "効果": "スキルダメージ増加", "スキル": "第二撃：審判", "値": 100 },
        { "効果": "スキルダメージ増加", "スキル": "第三撃：浄化", "値": 100 },
        { "効果": "スキルダメージ増加", "スキル": "第二撃：滅魔の火", "値": 100 },
        { "効果": "スキルダメージ増加", "スキル": "第三撃：滅火撃", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(283);
ITEM_SP_TIME_OBJ[284] = 時限効果({
    "ID": 284, "名前": "潜在解放(インクイジターVI)",
    "発動元": [{"カード":3249}],
    "説明": "烙印コンボの消費SP軽減",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "第一撃：烙印", "値": 139 },
        { "効果": "スキル消費SP固定値減少", "スキル": "第二撃：信念", "値": 169 },
        { "効果": "スキル消費SP固定値減少", "スキル": "第二撃：審判", "値": 169 },
        { "効果": "スキル消費SP固定値減少", "スキル": "第二撃：滅魔の火", "値": 169 },
        { "効果": "スキル消費SP固定値減少", "スキル": "第三撃：断罪", "値": 199 },
        { "効果": "スキル消費SP固定値減少", "スキル": "第三撃：浄化", "値": 199 },
        { "効果": "スキル消費SP固定値減少", "スキル": "第三撃：滅火撃", "値": 199 },
        { "効果": "スキル消費SP固定値減少", "スキル": "第零撃：破天撃", "値": 299 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(284);
ITEM_SP_TIME_OBJ[285] = 時限効果({
    "ID": 285, "名前": "潜在解放(ドラゴンナイトVII)",
    "発動元": [{"カード":3281}],
    "説明": "消費SP軽減(ハックアンドスラッシャー,ストームスラッシュ)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "ハックアンドスラッシャー", "値": 189 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ストームスラッシュ", "値": 109 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(285);
ITEM_SP_TIME_OBJ[286] = 時限効果({
    "ID": 286, "名前": "潜在解放(トルバドゥール&トルヴェールIV,VIII)",
    "発動元": [{"カード":3283},{"カード":3468}],
    "説明": "メタリックフューリーのダメージ+100%",
    "能力": [
        { "効果": "スキルダメージ増加", "スキル": "メタリックフューリー", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(286);
ITEM_SP_TIME_OBJ[287] = 時限効果({
    "ID": 287, "名前": "潜在解放(トルバドゥール&トルヴェールV)",
    "発動元": [{"カード":3285}],
    "説明": "消費SP軽減(メタリックフューリー,リズミカルウェーブ)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "メタリックフューリー", "値": 129 },
        { "効果": "スキル消費SP固定値減少", "スキル": "リズミカルウェーブ", "値": 229 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(287);
ITEM_SP_TIME_OBJ[288] = 時限効果({
    "ID": 288, "名前": "潜在解放(ナイトウォッチVI)",
    "発動元": [{"カード":3289}],
    "説明": "消費SP軽減(4次ガトリング系列)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "ビジラントアットナイト", "値": 179 },
        { "効果": "スキル消費SP固定値減少", "スキル": "マガジンフォーワン", "値": 99 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ミッドナイトフォーリン", "値": 269 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(288);
ITEM_SP_TIME_OBJ[289] = 時限効果({
    "ID": 289, "名前": "潜在解放(バイオロVII)",
    "発動元": [{"カード":3293}],
    "説明": "消費SP軽減(メイヘミックソーンズ)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "メイヘミックソーンズ", "値": 299 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ランパントヴァイン", "値": 169 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(289);
ITEM_SP_TIME_OBJ[290] = 時限効果({
    "ID": 290, "名前": "潜在解放(ハイパーノービスIX)",
    "発動元": [{"カード":3297}],
    "説明": "消費SP軽減(シールドチェーンラッシュ,スパイラルピアースマックス)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "シールドチェーンラッシュ", "値": 99 },
        { "効果": "スキル消費SP固定値減少", "スキル": "スパイラルピアースマックス", "値": 59 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ウィンドカッターターボ", "値": 79 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(290);
ITEM_SP_TIME_OBJ[291] = 時限効果({
    "ID": 291, "名前": "潜在解放(マイスターVIII)",
    "発動元": [{"カード":3301}],
    "説明": "消費SP軽減(4次メカ系列)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "スパークブラスター", "値": 249 },
        { "効果": "スキル消費SP固定値減少", "スキル": "攻撃装置有効化", "値": 249 },
        { "効果": "スキル消費SP固定値減少", "スキル": "トリプルレーザー", "値": 139 },
        { "効果": "スキル消費SP固定値減少", "スキル": "エナジーキャノネード", "値": 299 },
        { "効果": "スキル消費SP固定値減少", "スキル": "オーバードライブプロトコル", "値": 249 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(291);
ITEM_SP_TIME_OBJ[292] = 時限効果({
    "ID": 292, "名前": "潜在解放(蜃気楼&不知火VI)",
    "発動元": [{"カード":3305}],
    "説明": "消費SP軽減(四次術系列スキル)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "赤炎砲", "値": 279 },
        { "効果": "スキル消費SP固定値減少", "スキル": "雷電砲", "値": 279 },
        { "効果": "スキル消費SP固定値減少", "スキル": "冷血砲", "値": 249 },
        { "効果": "スキル消費SP固定値減少", "スキル": "金龍砲", "値": 199 },
        { "効果": "スキル消費SP固定値減少", "スキル": "暗転砲", "値": 229 },
        { "効果": "スキル消費SP固定値減少", "スキル": "幻術 -暗黒龍-", "値": 409 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(292);
ITEM_SP_TIME_OBJ[293] = 時限効果({
    "ID": 293, "名前": "潜在解放(天帝VI)",
    "発動元": [{"カード":3309}],
    "説明": "消費SP軽減(四次太陽・月系列スキル,天羅万象)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "天地一陽", "値": 149 },
        { "効果": "スキル消費SP固定値減少", "スキル": "天地一月", "値": 269 },
        { "効果": "スキル消費SP固定値減少", "スキル": "天気身陽", "値": 269 },
        { "効果": "スキル消費SP固定値減少", "スキル": "天気身月", "値": 269 },
        { "効果": "スキル消費SP固定値減少", "スキル": "太天一陽", "値": 229 },
        { "効果": "スキル消費SP固定値減少", "スキル": "天陽", "値": 229 },
        { "効果": "スキル消費SP固定値減少", "スキル": "太天一月", "値": 229 },
        { "効果": "スキル消費SP固定値減少", "スキル": "天月", "値": 229 },
        { "効果": "スキル消費SP固定値減少", "スキル": "天羅万象", "値": 229 },
        { "効果": "スキル消費SP固定値減少", "スキル": "七星天脚", "値": 229 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(293);
ITEM_SP_TIME_OBJ[294] = 時限効果({
    "ID": 294, "名前": "魔剣士サクライ",
    "発動元": [{"カード":3310}],
    "説明": "[インスピレーション]Lv1"
});
ITEM_SP_TIME_OBJ_SORT.push(294);
ITEM_SP_TIME_OBJ[295] = 時限効果({
    "ID": 295, "名前": "潜在解放(シャドウクロスVIII)",
    "発動元": [{"カード":3267}],
    "説明": "[カウンタースラッシュ]状態"
});
ITEM_SP_TIME_OBJ_SORT.push(295);
ITEM_SP_TIME_OBJ[296] = 時限効果({
    "ID": 296, "名前": "削除予定（神力）",
    "発動元": [],
    "説明": "ステータスUP",
    "能力": [
        { "効果": "全基本ステータス加算", "BaseLvごと": 10, "値": 1 },
        { "効果": "MAXHP増加", "BaseLvごと": 10, "値": 1 },
        { "効果": "FLEE加算", "BaseLvごと": 10, "値": 10 },
        { "効果": "ATK加算", "BaseLvごと": 10, "値": 10 },
        { "効果": "MATK加算", "BaseLvごと": 10, "値": 10 }
    ]
});	// No.244 に統合したのでセーブデータのparseが必要
ITEM_SP_TIME_OBJ_SORT.push(296);
ITEM_SP_TIME_OBJ[297] = 時限効果({
    "ID": 297, "名前": "潜在覚醒(ハンドレッドスピアI)",
    "発動元": [{"カード":3375}],
    "説明": "[ハンドレッドスピア]の消費SP-59",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "ハンドレッドスピア", "値": 59 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(297);
ITEM_SP_TIME_OBJ[298] = 時限効果({
    "ID": 298, "名前": "潜在覚醒(フェイントボムI)",
    "発動元": [{"カード":3379}],
    "説明": "[フェイントボム]の消費SP-29",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "フェイントボム", "値": 29 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(298);
ITEM_SP_TIME_OBJ[299] = 時限効果({
    "ID": 299, "名前": "潜在覚醒(ピンポイントアタックI)",
    "発動元": [{"カード":3381}],
    "説明": "[ピンポイントアタック]の消費SP-49",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "ピンポイントアタック", "値": 49 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(299);
ITEM_SP_TIME_OBJ[300] = 時限効果({
    "ID": 300, "名前": "潜在覚醒(コールドスローワーI)",
    "発動元": [{"カード":3383}],
    "説明": "[コールドスローワー]の消費SP-19",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "コールドスローワー", "値": 19 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(300);
ITEM_SP_TIME_OBJ[301] = 時限効果({
    "ID": 301, "名前": "潜在解放(アークメイジXII)",
    "発動元": [{"カード":3479}],
    "説明": "固定詠唱短縮(クライマックス系列スキル)",
    "能力": [
        { "効果": "スキル固定詠唱ミリ秒減少", "スキル": "クリムゾンアロー", "値": 500 },
        { "効果": "スキル固定詠唱ミリ秒減少", "スキル": "フローズンスラッシュ", "値": 500 },
        { "効果": "スキル固定詠唱ミリ秒減少", "スキル": "ストームキャノン", "値": 500 },
        { "効果": "スキル固定詠唱ミリ秒減少", "スキル": "ロックダウン", "値": 500 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(301);
ITEM_SP_TIME_OBJ[302] = 時限効果({
    "ID": 302, "名前": "潜在解放(アークメイジXIV)",
    "発動元": [{"カード":3481}],
    "説明": "消費SP軽減(クライマックス系列スキル)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "クリムゾンアロー", "値": 359 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ストームキャノン", "値": 359 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ディストラクティブハリケーン", "値": 359 },
        { "効果": "スキル消費SP固定値減少", "スキル": "フローズンスラッシュ", "値": 329 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ロックダウン", "値": 329 },
        { "効果": "スキル消費SP固定値減少", "スキル": "クリスタルインパクト", "値": 329 },
        { "効果": "スキル消費SP固定値減少", "スキル": "オールブルーム", "値": 449 },
        { "効果": "スキル消費SP固定値減少", "スキル": "バイオレントクエイク", "値": 409 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(302);
ITEM_SP_TIME_OBJ[303] = 時限効果({
    "ID": 303, "名前": "潜在解放(インペリアルガードXII)",
    "発動元": [{"カード":3487}],
    "説明": "CT短縮(4次物理系列スキル)",
    "能力": [
        { "効果": "再使用待機時間減少", "スキル": "オーバースラッシュ", "値": 300 },
        { "効果": "再使用待機時間減少", "スキル": "グランドジャッジメント", "値": 300 },
        { "効果": "再使用待機時間減少", "スキル": "シールドシューティング", "値": 300 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(303);
ITEM_SP_TIME_OBJ[304] = 時限効果({
    "ID": 304, "名前": "P.Atk増加",
    "発動元": [{"カード":3577},{"カード":3591},{"カード":3605},{"カード":3607},{"カード":4081},{"カード":4116}],
    "説明": "P.Atk+30",
    "能力": [
        { "効果": "P.ATK加算", "値": 30 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(304);
ITEM_SP_TIME_OBJ[305] = 時限効果({
    "ID": 305, "名前": "S.Matk増加",
    "発動元": [{"カード":3585},{"カード":4114}],
    "説明": "S.Matk+30",
    "能力": [
        { "効果": "S.MATK加算", "値": 30 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(305);
ITEM_SP_TIME_OBJ[306] = 時限効果({
    "ID": 306, "名前": "魔喰いの顎",
    "発動元": [{"カード":3608}],
    "説明": "詠唱時間とスキル使用時の消費SPを-100%",
    "能力": [
        { "効果": "変動詠唱減少", "値": -100 },
        { "効果": "消費SP減少", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(306);
ITEM_SP_TIME_OBJ[307] = 時限効果({
    "ID": 307, "名前": "潜在解放(インペリアルガードIV)",
    "発動元": [{"カード":2935}],
    "説明": "消費SP軽減(4次物理系列スキル)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "オーバースラッシュ", "値": 239 },
        { "効果": "スキル消費SP固定値減少", "スキル": "レイディアントスピア", "値": 239 },
        { "効果": "スキル消費SP固定値減少", "スキル": "グランドジャッジメント", "値": 429 },
        { "効果": "スキル消費SP固定値減少", "スキル": "シールドシューティング", "値": 159 },
        { "効果": "スキル消費SP固定値減少", "スキル": "インペリアルクロス", "値": 139 },
        { "効果": "スキル消費SP固定値減少", "スキル": "シールドスラム", "値": 289 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(307);
ITEM_SP_TIME_OBJ[308] = 時限効果({
    "ID": 308, "名前": "潜在解放(カーディナルVI)",
    "発動元": [{"カード":2953}],
    "説明": "消費SP軽減(4次魔法系列攻撃スキル)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "アルビトリウム", "値": 439 },
        { "効果": "スキル消費SP固定値減少", "スキル": "フレーメン", "値": 439 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ディヴィヌスフロス", "値": 439 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ニューマティックプロセラ", "値": 659 },
        { "効果": "スキル消費SP固定値減少", "スキル": "レックスエクスピアトリクス", "値": 249 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(308);
ITEM_SP_TIME_OBJ[309] = 時限効果({
    "ID": 309, "名前": "潜在解放(スピリットハンドラーIII)",
    "発動元": [{"カード":2941}],
    "説明": "消費SP軽減(4次物理系列攻撃スキル)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "タイガースラッシュ", "値": 99 },
        { "効果": "スキル消費SP固定値減少", "スキル": "タイガーハウリング", "値": 199 },
        { "効果": "スキル消費SP固定値減少", "スキル": "タイガーストライク", "値": 169 },
        { "効果": "スキル消費SP固定値減少", "スキル": "タイガーバトリング", "値": 169 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(309);
ITEM_SP_TIME_OBJ[310] = 時限効果({
    "ID": 310, "名前": "潜在解放(ドラゴンナイトIV)",
    "発動元": [{"カード":2931}],
    "説明": "消費SP軽減(マッドネス系列、ドラゴニックピアース/オーラ)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "ハックアンドスラッシャー", "値": 189 },
        { "効果": "スキル消費SP固定値減少", "スキル": "マッドネスクラッシャー", "値": 189 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ドラゴニックオーラ", "値": 189 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ドラゴニックピアース", "値": 109 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(310);
ITEM_SP_TIME_OBJ[311] = 時限効果({
    "ID": 311, "名前": "潜在解放(ナイトウォッチII)",
    "発動元": [{"カード":2939}],
    "説明": "消費SP軽減(4次ライフル系列)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "オンリーワンバレット", "値": 99 },
        { "効果": "スキル消費SP固定値減少", "スキル": "スパイラルシューティング", "値": 179 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ワイルドショット", "値": 219 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(311);
ITEM_SP_TIME_OBJ[312] = 時限効果({
    "ID": 312, "名前": "潜在解放(天帝II)",
    "発動元": [{"カード":2945}],
    "説明": "消費SP軽減(4次星系列攻撃スキル)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "天地万星", "値": 269 },
        { "効果": "スキル消費SP固定値減少", "スキル": "天命落星", "値": 269 },
        { "効果": "スキル消費SP固定値減少", "スキル": "天星", "値": 269 },
        { "効果": "スキル消費SP固定値減少", "スキル": "天星の行", "値": 269 },
        { "効果": "スキル消費SP固定値減少", "スキル": "七星天脚", "値": 229 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(312);
ITEM_SP_TIME_OBJ[313] = 時限効果({
    "ID": 313, "名前": "潜在解放(バイオロIV)",
    "発動元": [{"カード":2929}],
    "説明": "消費SP軽減(アシディファイドゾーン)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "アシディファイドゾーン(火)", "値": 539 },
        { "効果": "スキル消費SP固定値減少", "スキル": "アシディファイドゾーン(風)", "値": 539 },
        { "効果": "スキル消費SP固定値減少", "スキル": "アシディファイドゾーン(水)", "値": 479 },
        { "効果": "スキル消費SP固定値減少", "スキル": "アシディファイドゾーン(地)", "値": 479 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(313);
ITEM_SP_TIME_OBJ[314] = 時限効果({
    "ID": 314, "名前": "潜在解放(シャドウクロスIII)",
    "発動元": [{"カード":2943}],
    "説明": "消費SP軽減(サベージインパクト系、フェイタルシャドウクロー)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "インパクトクレーター", "値": 209 },
        { "効果": "スキル消費SP固定値減少", "スキル": "サベージインパクト", "値": 209 },
        { "効果": "スキル消費SP固定値減少", "スキル": "フェイタルシャドウクロー", "値": 309 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(314);
ITEM_SP_TIME_OBJ[315] = 時限効果({
    "ID": 315, "名前": "潜在解放(蜃気楼&不知火II)",
    "発動元": [{"カード":2947}],
    "説明": "消費SP軽減(4次物理系列攻撃スキル)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "影狩り", "値": 229 },
        { "効果": "スキル消費SP固定値減少", "スキル": "影の舞", "値": 189 },
        { "効果": "スキル消費SP固定値減少", "スキル": "影一閃", "値": 189 },
        { "効果": "スキル消費SP固定値減少", "スキル": "幻術 -影縫い-", "値": 279 },
        { "効果": "スキル消費SP固定値減少", "スキル": "影激流", "値": 189 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(315);
ITEM_SP_TIME_OBJ[316] = 時限効果({
    "ID": 316, "名前": "潜在解放(トルバドゥール&トルヴェールII)",
    "発動元": [{"カード":2949}],
    "説明": "消費SP軽減(リズムシューティング、ロゼブロッサム)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "リズムシューティング", "値": 109 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ロゼブロッサム", "値": 229 },
        { "効果": "スキル消費SP固定値減少", "スキル": "フーガデフレーシュ", "値": 229 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(316);
ITEM_SP_TIME_OBJ[317] = 時限効果({
    "ID": 317, "名前": "潜在解放(ウィンドホークV)",
    "発動元": [{"カード":2951}],
    "説明": "消費SP軽減(ゲイルストーム系列)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "クレッシブボルト", "値": 119 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ゲイルストーム", "値": 169 },
        { "効果": "スキル消費SP固定値減少", "スキル": "フラグメントボルト", "値": 209 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(317);
ITEM_SP_TIME_OBJ[318] = 時限効果({
    "ID": 318, "名前": "潜在解放(エレメンタルマスターXV)",
    "発動元": [{"カード":3850}],
    "説明": "消費SP軽減(4次魔法攻撃スキル)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "コンフラグレーション", "値": 439 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ライトニングランド", "値": 439 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ダイヤモンドストーム", "値": 399 },
        { "効果": "スキル消費SP固定値減少", "スキル": "テラドライブ", "値": 399 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ベナムスワンプ", "値": 349 },
        { "効果": "スキル消費SP固定値減少", "スキル": "エレメンタルバスター", "値": 529 },
        { "効果": "スキル消費SP固定値減少", "スキル": "サイキックストリーム", "値": 419 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(318);
ITEM_SP_TIME_OBJ[319] = 時限効果({
    "ID": 319, "名前": "潜在解放(シャドウクロスXV)",
    "発動元": [{"カード":3866}],
    "説明": "消費SP軽減(シャドウスタブ系、フェイタルシャドウクロー)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "シャドウスタブ", "値": 99 },
        { "効果": "スキル消費SP固定値減少", "スキル": "エターナルスラッシュ", "値": 119 },
        { "効果": "スキル消費SP固定値減少", "スキル": "フェイタルシャドウクロー", "値": 309 },
        { "効果": "スキル消費SP固定値減少", "スキル": "クロススラッシュ", "値": 209 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(319);
ITEM_SP_TIME_OBJ[320] = 時限効果({
    "ID": 320, "名前": "潜在解放(バイオロXVII)",
    "発動元": [{"カード":3876}],
    "説明": "消費SP軽減(パウダー系)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "エクスプロッシブパウダー", "値": 299 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ダストエクスプロージョン", "値": 299 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ミステリーパウダー", "値": 359 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(320);
ITEM_SP_TIME_OBJ[321] = 時限効果({
    "ID": 321, "名前": "潜在解放(ソウルアセティックXIV)",
    "発動元": [{"カード":3880}],
    "説明": "消費SP軽減(4次魔法攻撃スキル)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "青龍符", "値": 199 },
        { "効果": "スキル消費SP固定値減少", "スキル": "白虎符", "値": 359 },
        { "効果": "スキル消費SP固定値減少", "スキル": "朱雀符", "値": 359 },
        { "効果": "スキル消費SP固定値減少", "スキル": "玄武符", "値": 359 },
        { "効果": "スキル消費SP固定値減少", "スキル": "四方五行陣", "値": 359 },
        { "効果": "スキル消費SP固定値減少", "スキル": "四方神符", "値": 299 },
        { "効果": "スキル消費SP固定値減少", "スキル": "黄龍陣", "値": 299 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(321);
ITEM_SP_TIME_OBJ[322] = 時限効果({
    "ID": 322, "名前": "潜在解放(蜃気楼&不知火XV)",
    "発動元": [{"カード":3884}],
    "説明": "消費SP軽減(苦無系スキル)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "苦無 -歪曲-", "値": 279 },
        { "効果": "スキル消費SP固定値減少", "スキル": "幻術 -苦無-", "値": 279 },
        { "効果": "スキル消費SP固定値減少", "スキル": "苦無 -回転-", "値": 229 },
        { "効果": "スキル消費SP固定値減少", "スキル": "苦無 -屈折-", "値": 189 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(322);
ITEM_SP_TIME_OBJ[323] = 時限効果({
    "ID": 323, "名前": "潜在解放(ナイトウォッチXV)",
    "発動元": [{"カード":3888}],
    "説明": "消費SP軽減(ワイルド・スパイラル・ミッドナイト)",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "スパイラルシューティング", "値": 179 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ワイルドファイア", "値": 229 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ミッドナイトフォーリン", "値": 269 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(323);
ITEM_SP_TIME_OBJ[324] = 時限効果({
    "ID": 324, "名前": "毒属性物理攻撃力 + 50%",
    "発動元": [{"カード":3902},{"カード":3908}],
    "説明": "毒属性物理攻撃力 + 50%"
});
ITEM_SP_TIME_OBJ[325] = 時限効果({
    "ID": 325, "名前": "火属性物理攻撃力 + 50%",
    "発動元": [{"カード":3905}],
    "説明": "火属性物理攻撃力 + 50%"
});
ITEM_SP_TIME_OBJ[326] = 時限効果({
    "ID": 326, "名前": "風属性物理攻撃力 + 50%",
    "発動元": [{"カード":3914},{"カード":3923}],
    "説明": "風属性物理攻撃力 + 50%"
});
ITEM_SP_TIME_OBJ[327] = 時限効果({
    "ID": 327, "名前": "地属性物理攻撃力 + 50%",
    "発動元": [{"カード":3917}],
    "説明": "地属性物理攻撃力 + 50%"
});
ITEM_SP_TIME_OBJ[328] = 時限効果({
    "ID": 328, "名前": "聖属性物理攻撃力 + 100%",
    "発動元": [{"カード":3920}],
    "説明": "聖属性物理攻撃力 + 100%"
});
ITEM_SP_TIME_OBJ[329] = 時限効果({
    "ID": 329, "名前": "聖属性物理攻撃力 + 50%",
    "発動元": [{"カード":3926}],
    "説明": "聖属性物理攻撃力 + 50%"
});
ITEM_SP_TIME_OBJ[330] = 時限効果({
    "ID": 330, "名前": "水属性物理攻撃力 + 50%",
    "発動元": [{"カード":3932}],
    "説明": "水属性物理攻撃力 + 50%"
});
ITEM_SP_TIME_OBJ_SORT.push(324);
ITEM_SP_TIME_OBJ_SORT.push(325);
ITEM_SP_TIME_OBJ_SORT.push(326);
ITEM_SP_TIME_OBJ_SORT.push(327);
ITEM_SP_TIME_OBJ_SORT.push(328);
ITEM_SP_TIME_OBJ_SORT.push(329);
ITEM_SP_TIME_OBJ_SORT.push(330);
ITEM_SP_TIME_OBJ[331] = 時限効果({
    "ID": 331, "名前": "Vit + 100",
    "発動元": [{"カード":4033}],
    "説明": "Vit + 100",
    "能力": [
        { "効果": "VIT加算", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(331);
// --- 2026-01-20 ---
ITEM_SP_TIME_OBJ[332] = 時限効果({
    "ID": 332, "名前": "風属性物理攻撃力 + 30%",
    "発動元": [{"カード":4098}],
    "説明": "風属性物理攻撃力 + 30%"
});
ITEM_SP_TIME_OBJ[333] = 時限効果({
    "ID": 333, "名前": "水属性物理攻撃力 + 30%",
    "発動元": [{"カード":4100}],
    "説明": "水属性物理攻撃力 + 30%"
});
ITEM_SP_TIME_OBJ_SORT.push(332);
ITEM_SP_TIME_OBJ_SORT.push(333);
// --- 2026-02-08 ---
ITEM_SP_TIME_OBJ[334] = 時限効果({
    "ID": 334, "名前": "毒属性物理攻撃力 + 30%",
    "発動元": [{"カード":4134}],
    "説明": "毒属性物理攻撃力 + 30%"
});
ITEM_SP_TIME_OBJ_SORT.push(334);
// --- 2026-02-08 ---
ITEM_SP_TIME_OBJ[335] = 時限効果({
    "ID": 335, "名前": "闇属性物理攻撃力 + 30%",
    "発動元": [{"カード":4178}],
    "説明": "闇属性物理攻撃力 + 30%"
});
ITEM_SP_TIME_OBJ_SORT.push(335);
// --- 2026-04-14 ---
ITEM_SP_TIME_OBJ[336] = 時限効果({
    "ID": 336, "名前": "魔弓の弦音",
    "発動元": [{"カード":4266}],
    "説明": "Hit+150, 攻撃速度+100%",
    "能力": [
        { "効果": "HIT加算", "値": 150 },
        { "効果": "ASPD増加", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(336);
//
ITEM_SP_TIME_OBJ[337] = 時限効果({
    "ID": 337, "名前": "冥犬の共吠え",
    "発動元": [{"カード":4287}],
    "説明": "必中攻撃+50%, 命中物理攻撃で与えるダメージ+50%",
    "能力": [
        { "効果": "必中", "値": 50 },
        { "効果": "命中物理攻撃で与えるダメージ増加", "値": 50 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(337);
ITEM_SP_TIME_OBJ[338] = 時限効果({
    "ID": 338, "名前": "マグヌス・ドミヌス",
    "発動元": [{"装備":5700}],
    "説明": "固定詠唱時間-1秒",
    "能力": [
        { "効果": "固定詠唱ミリ秒減少", "値": 1000 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(338);
//
ITEM_SP_TIME_OBJ[339] = 時限効果({
    "ID": 339, "名前": "Str+30",
    "発動元": [{"カード":4390}],
    "説明": "Str+30",
    "能力": [
        { "効果": "STR加算", "値": 30 }
    ]
});
ITEM_SP_TIME_OBJ[340] = 時限効果({
    "ID": 340, "名前": "Agi+30",
    "発動元": [{"カード":4370},{"カード":4374}],
    "説明": "Agi+30",
    "能力": [
        { "効果": "AGI加算", "値": 30 }
    ]
});
ITEM_SP_TIME_OBJ[341] = 時限効果({
    "ID": 341, "名前": "Vit+30",
    "発動元": [{"カード":4382},{"カード":4386}],
    "説明": "Vit+30",
    "能力": [
        { "効果": "VIT加算", "値": 30 }
    ]
});
ITEM_SP_TIME_OBJ[342] = 時限効果({
    "ID": 342, "名前": "Int+30",
    "発動元": [{"カード":4365},{"カード":4376}],
    "説明": "Int+30",
    "能力": [
        { "効果": "INT加算", "値": 30 }
    ]
});
ITEM_SP_TIME_OBJ[343] = 時限効果({
    "ID": 343, "名前": "Dex+30",
    "発動元": [{"カード":4378},{"カード":4384},{"カード":4388}],
    "説明": "Dex+30",
    "能力": [
        { "効果": "DEX加算", "値": 30 }
    ]
});
ITEM_SP_TIME_OBJ[344] = 時限効果({
    "ID": 344, "名前": "Luk+30",
    "発動元": [{"カード":4372},{"カード":4380}],
    "説明": "Luk+30",
    "能力": [
        { "効果": "LUK加算", "値": 30 }
    ]
});
ITEM_SP_TIME_OBJ[345] = 時限効果({
    "ID": 345, "名前": "ヒール系スキル使用時、HP回復量+30%",
    "発動元": [{"カード":4363}],
    "説明": "ヒール系スキル使用時、HP回復量+30%",
    "能力": [
        { "効果": "ヒール系スキル使用時HP回復量増加", "値": 30 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(339);
ITEM_SP_TIME_OBJ_SORT.push(340);
ITEM_SP_TIME_OBJ_SORT.push(341);
ITEM_SP_TIME_OBJ_SORT.push(342);
ITEM_SP_TIME_OBJ_SORT.push(343);
ITEM_SP_TIME_OBJ_SORT.push(344);
ITEM_SP_TIME_OBJ_SORT.push(345);
//
ITEM_SP_TIME_OBJ[346] = 時限効果({
    "ID": 346, "名前": "潜在解放(アークメイジXXIII)",
    "発動元": [{"カード":4404}],
    "説明": "20秒間、[フローズンスラッシュ]、[ロックダウン]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "フローズンスラッシュ", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "ロックダウン", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[347] = 時限効果({
    "ID": 347, "名前": "潜在解放(アビスチェイサーXXI)",
    "発動元": [{"カード":4408}],
    "説明": "20秒間、[オメガアビスストライク]、[アビスフレイム]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "オメガアビスストライク", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "アビスフレイム", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[348] = 時限効果({
    "ID": 348, "名前": "潜在解放(アリテアXXI)/傲慢なタナトスの苦悩",
    "発動元": [{"カード":4412},{"カード":4498}],
    "説明": "20秒間、[ロアリングピアサー]、[ロアリングチャージ]、[フューリアスストーム]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "ロアリングピアサー", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "ロアリングチャージ", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "フューリアスストーム", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[349] = 時限効果({
    "ID": 349, "名前": "潜在解放(インクイジターXVII)",
    "発動元": [{"カード":4414}],
    "説明": "20秒間、[烈火気弾]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "烈火気弾", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[350] = 時限効果({
    "ID": 350, "名前": "潜在解放(インペリアルガードXX)",
    "発動元": [{"カード":4418}],
    "説明": "20秒間、[ジャッジメントクロス]、[インペリアルプレッシャー]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "ジャッジメントクロス", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "インペリアルプレッシャー", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[351] = 時限効果({
    "ID": 351, "名前": "潜在解放(ウィンドホークXXII)",
    "発動元": [{"カード":4422}],
    "説明": "20秒間、[クレッシブボルト]、[ゲイルストーム]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "クレッシブボルト", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "ゲイルストーム", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[352] = 時限効果({
    "ID": 352, "名前": "潜在解放(エレメンタルマスターXXI)",
    "発動元": [{"カード":4424}],
    "説明": "20秒間、[ダイヤモンドストーム]、[テラドライブ]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "ダイヤモンドストーム", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "テラドライブ", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[353] = 時限効果({
    "ID": 353, "名前": "潜在解放(カーディナルXXII)",
    "発動元": [{"カード":4428}],
    "説明": "20秒間、[アルビトリウム]、[ニューマティックプロセラ]、[フレーメン]、[ディヴィヌスフロス]、[レックスエクスピアトリクス]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "アルビトリウム", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "ニューマティックプロセラ", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "フレーメン", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "ディヴィヌスフロス", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "レックスエクスピアトリクス", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[354] = 時限効果({
    "ID": 354, "名前": "潜在解放(蜃気楼&不知火XXIV)",
    "発動元": [{"カード":4440}],
    "説明": "20秒間、[苦無 -歪曲-]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "苦無 -歪曲-", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[355] = 時限効果({
    "ID": 355, "名前": "潜在解放(スピリットハンドラーXXIV)",
    "発動元": [{"カード":4442}],
    "説明": "20秒間、[タイガーバトリング]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "タイガーバトリング", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[356] = 時限効果({
    "ID": 356, "名前": "潜在解放(ソウルアセティックXVII)",
    "発動元": [{"カード":4444}],
    "説明": "20秒間、[青龍符]、[白虎符]、[朱雀符]、[玄武符]、[四方神符]、[死霊浄化]、[四方五行陣]、[黄龍陣]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "青龍符", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "白虎符", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "朱雀符", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "玄武符", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "四方神符", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "死霊浄化", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "四方五行陣", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "黄龍陣", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[357] = 時限効果({
    "ID": 357, "名前": "潜在解放(天帝XV)",
    "発動元": [{"カード":4448}],
    "説明": "20秒間、[太天一月]、[天月]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "太天一月", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "天月", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[358] = 時限効果({
    "ID": 358, "名前": "潜在解放(ドラゴンナイトXX)",
    "発動元": [{"カード":4450}],
    "説明": "20秒間、[ドラゴニックブレス]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "ドラゴニックブレス", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[359] = 時限効果({
    "ID": 359, "名前": "潜在解放(トルバドゥール&トルヴェールXVII)",
    "発動元": [{"カード":4452}],
    "説明": "20秒間、[リズムシューティング]、[ロゼブロッサム]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "リズムシューティング", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "ロゼブロッサム", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[360] = 時限効果({
    "ID": 360, "名前": "潜在解放(ナイトウォッチXVIII)",
    "発動元": [{"カード":4454}],
    "説明": "20秒間、[オンリーワンバレット]、[スパイラルシューティング]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "オンリーワンバレット", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "スパイラルシューティング", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[361] = 時限効果({
    "ID": 361, "名前": "潜在解放(バイオロXIX)",
    "発動元": [{"カード":4456}],
    "説明": "20秒間、[メイヘミックソーンズ]、[ランパントヴァイン]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "メイヘミックソーンズ", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "ランパントヴァイン", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[362] = 時限効果({
    "ID": 362, "名前": "潜在解放(ハイパーノービスXXIII)",
    "発動元": [{"カード":4460}],
    "説明": "20秒間、[ユピテルサンダーストーム]、[ヘルズドライブ]、[ナパームバルカンストライク]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "ユピテルサンダーストーム", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "ヘルズドライブ", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "ナパームバルカンストライク", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ[363] = 時限効果({
    "ID": 363, "名前": "潜在解放(マイスターXIX)",
    "発動元": [{"カード":4462}],
    "説明": "20秒間、[スパークブラスター]、[トリプルレーザー]、[エナジーキャノネード]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "スパークブラスター", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "トリプルレーザー", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "エナジーキャノネード", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(346);
ITEM_SP_TIME_OBJ_SORT.push(347);
ITEM_SP_TIME_OBJ_SORT.push(348);
ITEM_SP_TIME_OBJ_SORT.push(349);
ITEM_SP_TIME_OBJ_SORT.push(350);
ITEM_SP_TIME_OBJ_SORT.push(351);
ITEM_SP_TIME_OBJ_SORT.push(352);
ITEM_SP_TIME_OBJ_SORT.push(353);
ITEM_SP_TIME_OBJ_SORT.push(354);
ITEM_SP_TIME_OBJ_SORT.push(355);
ITEM_SP_TIME_OBJ_SORT.push(356);
ITEM_SP_TIME_OBJ_SORT.push(357);
ITEM_SP_TIME_OBJ_SORT.push(358);
ITEM_SP_TIME_OBJ_SORT.push(359);
ITEM_SP_TIME_OBJ_SORT.push(360);
ITEM_SP_TIME_OBJ_SORT.push(361);
ITEM_SP_TIME_OBJ_SORT.push(362);
ITEM_SP_TIME_OBJ_SORT.push(363);
//
ITEM_SP_TIME_OBJ[364] = 時限効果({
    "ID": 364, "名前": "火属性物理攻撃力 + 30%",
    "発動元": [{"カード":4490}],
    "説明": "火属性物理攻撃力 + 30%"
});
ITEM_SP_TIME_OBJ_SORT.push(364);
//

ITEM_SP_TIME_OBJ[365] = 時限効果({
    "ID": 365, "名前": "ディメンショナルブーツ",
    "発動元": [{"装備":5871}],
    "説明": "10秒間、固定詠唱時間 -100%",
    "能力": [
        { "効果": "固定詠唱割合減少", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(365);
ITEM_SP_TIME_OBJ[366] = 時限効果({
    "ID": 366, "名前": "強欲なゴブリンキング",
    "発動元": [{"カード":4596}],
    "説明": "20秒間、[プライマルクロー]、[フェラルクロー]、[アルファクロー]、[サベージランジ]、[フレンジファング]の固定詠唱時間 -100%",
    "能力": [
        { "効果": "スキル固定詠唱割合減少", "スキル": "プライマルクロー", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "フェラルクロー", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "アルファクロー", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "サベージランジ", "値": 100 },
        { "効果": "スキル固定詠唱割合減少", "スキル": "フレンジファング", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(366);
ITEM_SP_TIME_OBJ[367] = 時限効果({
    "ID": 367, "名前": "潜在解放(アビスチェイサーXXIV)",
    "発動元": [{"カード":4608}],
    "説明": "20秒間、[アビスダガー]、[デフトスタブ]、[チェイシングブレイク]の消費SP -199、[ヒットアンドスライディング]、[ファントムダガー]の消費SP -109",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "アビスダガー", "値": 199 },
        { "効果": "スキル消費SP固定値減少", "スキル": "デフトスタブ", "値": 199 },
        { "効果": "スキル消費SP固定値減少", "スキル": "チェイシングブレイク", "値": 199 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ヒットアンドスライディング", "値": 109 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ファントムダガー", "値": 109 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(367);
ITEM_SP_TIME_OBJ[368] = 時限効果({
    "ID": 368, "名前": "潜在解放(カーディナルXXV)",
    "発動元": [{"カード":4618}],
    "説明": "20秒間、[エフィリゴ]の消費SP -309、[ペティティオ]、[プニティオ]の消費SP -209",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "エフィリゴ", "値": 309 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ペティティオ", "値": 209 },
        { "効果": "スキル消費SP固定値減少", "スキル": "プニティオ", "値": 209 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(368);
ITEM_SP_TIME_OBJ[369] = 時限効果({
    "ID": 369, "名前": "潜在解放(ナイトウォッチXXIII)",
    "発動元": [{"カード":4632}],
    "説明": "20秒間、[オンリーワンバレット]、[マガジンフォーワン]の消費SP -99、[ワイルドショット]の消費SP -219",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "オンリーワンバレット", "値": 99 },
        { "効果": "スキル消費SP固定値減少", "スキル": "マガジンフォーワン", "値": 99 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ワイルドショット", "値": 219 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(369);
ITEM_SP_TIME_OBJ[370] = 時限効果({
    "ID": 370, "名前": "潜在解放(ハイパーノービスXXVII)",
    "発動元": [{"カード":4638}],
    "説明": "20秒間、[ダブルボウリングバッシュ]、[ハイマグナムブレイク]の消費SP -79、[メガソニックブロー]の消費SP -59",
    "能力": [
        { "効果": "スキル消費SP固定値減少", "スキル": "ダブルボウリングバッシュ", "値": 79 },
        { "効果": "スキル消費SP固定値減少", "スキル": "ハイマグナムブレイク", "値": 79 },
        { "効果": "スキル消費SP固定値減少", "スキル": "メガソニックブロー", "値": 59 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(370);
ITEM_SP_TIME_OBJ[371] = 時限効果({
    "ID": 371, "名前": "半龍王女メア＋悠遠なる天上の都",
    "発動元": [{"カード":4716}],
    "説明": "10秒間、固定詠唱時間 -100%",
    "能力": [
        { "効果": "固定詠唱割合減少", "値": 100 }
    ]
});
ITEM_SP_TIME_OBJ_SORT.push(371);
// <<< INSERT NEW DATA ABOVE THIS LINE >>>

/**
 * CSaveDataUnitTimeBuffで各IDの領域に 9 bit確保されています
 * 512 以上のIDを定義したければ領域を拡張してください
 */
