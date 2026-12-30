// 通常のAtk・Matk倍率を使わない攻撃。発動率や状態異常の成功率は計算しない。
import { ELM_ID_VANITY } from "../const/EnumElmId.js";

export const mirrorSource = "https://siarodiary.blog.fc2.com/blog-entry-542.html";
export const reflectSource = "https://ragnarokonline.gungho.jp/news/play/kue8e6000003cbox.html";

export function specialSkill(skill) {
	switch (skill) {
	case "マジックミラー":
		return { kind: "reflect", magic: true, reflection: 100, capped: true,
			label: "魔法反射・実測から推定", source: mirrorSource };
	case "リフレクトシールド":
		return { kind: "reflect", shield: true, capped: true,
			label: "近接反射・仮のLv", source: "https://rrenewal-ro.daa.jp/skill_rb_crusader.html" };
	case "Mリフレクトダメージ":
		// 公式パッチ対象の8体は skillPreset 優先。ほかの個体に10%を流用しない。
		return { kind: "reflect", label: "反射率入力", source: reflectSource };
	case "ダークブレッシング":
		return { kind: "coma", element: ELM_ID_VANITY, label: "成功時の残りHP",
			source: "https://clotho1006.blog.fc2.com/blog-entry-437.html" };
	case "プレッシャー":
		return { kind: "pressure", element: ELM_ID_VANITY, label: "同名スキルの仮のLv",
			source: "https://ragnaplace.com/en/jro/skill/367" };
	case "石投げ":
		return { kind: "stone", element: ELM_ID_VANITY, label: "固定値を比較",
			source: "https://ragnaplace.com/en/jro/skill/152" };
	default:
		return null;
	}
}

// 反射1回に対する上限。モンスター自身の最大HPとレベルを使用する。
export function reflectionLimit(mob) {
	return Math.floor(mob.hp * mob.level / 100);
}

export function reflectedDamage(mob, { dealt, rate = 10, resistance = 0, capped = false }) {
	const limit = capped ? reflectionLimit(mob) : Infinity;
	const reflect = value => {
		// 反射率の端数は切り捨てと仮定。耐性による減少量を切り捨てた後に上限判定。
		const raw = Math.floor(value * rate / 100);
		return Math.min(limit, raw - Math.floor(raw * resistance / 100));
	};
	return Array.isArray(dealt) ? dealt.map(reflect) : [reflect(dealt), reflect(dealt)];
}

export const pressureSpPercent = level => 15 + 5 * level;

export function pressureDamage(level) {
	if (!Number.isInteger(level) || level < 1 || level > 5) throw new RangeError("プレッシャーの仮のLvは1～5です。");
	return 500 + 300 * level;
}
