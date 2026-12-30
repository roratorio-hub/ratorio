import { ELM_ID_UNDEAD } from "../const/EnumElmId.js";
import { effectiveResists } from "./incoming-defense.js";
import { equippedRules } from "./monster-skill-damage.js";

export const fmt = n => n.toLocaleString("ja-JP");

export function add(parent, tag, text, className) {
	const el = document.createElement(tag);
	if (text != null) el.textContent = text;
	if (className) el.className = className;
	parent.append(el);
	return el;
}

export function link(parent, text, url) {
	const a = add(parent, "a", text);
	a.href = url;
	a.target = "_blank";
	a.rel = "noopener noreferrer";
}

export function control(parent, tag, field, title) {
	const label = add(parent, "label", title);
	const el = add(label, tag);
	el.id = "OBJID_MOB_SKILL_" + field;
	return el;
}

export function number(parent, field, title, value, min, max) {
	const el = control(parent, "input", field, title);
	el.type = "number";
	el.min = min;
	el.max = max;
	el.step = 1;
	el.value = value;
	return el;
}

export const quakeTargetLabel = "EQ分散人数（本人・仲間・ホムンクルス・精霊を含む）";

export const elementNames = ["無", "水", "地", "火", "風", "毒", "聖", "闇", "念", "不死"];
export function describeSkillElement(model) {
	if (model.kind === "corrupt") return "不死鎧限定";
	if (model.kind === "tetra") return "無→地→水→火";
	return elementNames[model.element];
}
export const formatRange = (a, b) => a === b ? fmt(a) : fmt(a) + " ～ " + fmt(b);

// 命中数を決められない連続攻撃は、防御適用済みの最小値と最大値にそれぞれの回数を掛ける。
export function totalForHits(range, hits) {
	const [few, many] = Array.isArray(hits) ? hits : [hits, hits];
	return [Math.min(...range) * few, Math.max(...range) * many];
}

export function showDamage(out, range, hits, maxHp, { total = false, divisions, currentHp } = {}) {
	const low = Math.min(...range);
	const high = Math.max(...range);
	const [min, max] = totalForHits(range, hits);
	if (![min, max].every(Number.isSafeInteger)) {
		out.textContent = "計算に必要な数値が不足しています。";
		return;
	}
	const title = hits === 1 && !total && !divisions ? "被ダメージ" : "合計被ダメージ";
	add(out, "span", title);
	add(out, "strong", formatRange(min, max));
	if (Array.isArray(hits) || hits > 1) {
		const count = Array.isArray(hits) ? formatRange(...hits) : hits;
		add(out, "small", "1回 " + formatRange(low, high) + " × " + count + " Hit");
	}
	if (divisions) {
		const each = formatRange(Math.floor(low / divisions), Math.floor(high / divisions));
		add(out, "small", divisions + "分割表示の目安　1回 " + each);
	}
	if (currentHp != null) {
		add(out, "small", "被弾後のHP " + formatRange(Math.max(0, currentHp - max), Math.max(0, currentHp - min)));
	} else if (maxHp > 0) {
		const hp = maxHp - max;
		add(out, "small", hp > 0 ? "満タンから最大被弾で残りHP " + fmt(hp) : "最大被弾に耐えるにはHPが " + fmt(1 - hp) + " 不足",
			hp > 0 ? "is-safe" : "is-danger");
	}
}

// 実際に採用した項目だけを表示。無視する耐性はスキルごとの注記に示す。
export function describeDefense(fields, kind, defense, ranged, attackElement, rule = equippedRules[kind]) {
	const d = defense;
	const lines = [];
	if (kind === "reflect") return;
	if (kind === "evilEye") {
		add(fields, "small", (d.ghost ? "念鎧 × 25%" : "念鎧なし") + " ・ アンチマジック " + fmt(d.antiMagic) + "%", "mob-skill-defense");
		return;
	}
	if (["maxPain", "ghostPulse", "pulseII", "corrupt"].includes(kind)) {
		if (kind === "maxPain") {
			lines.push(d.ghost ? "念鎧 × 25%" : "念鎧なし", "個体耐性 " + fmt(d.resist.individual) + "%");
			if (d.buffRate) lines.push("防御支援 " + fmt(d.buffRate) + "%");
			if (d.penaltyRate) lines.push("増加 " + fmt(d.penaltyRate) + "%");
			if (d.zephyr) lines.push("ゼファーで無効");
			if (d.gospel) lines.push("ゴスペルで半減");
		} else if (kind !== "corrupt") {
			lines.push("鎧相性 " + fmt(d.armorRate) + "%");
			if (d.pulseBuff) lines.push("防御支援 " + fmt(d.pulseBuff) + "%");
		}
		lines.push("EC " + fmt(d.energyRate) + "%");
		add(fields, "small", lines.join(" ・ "), "mob-skill-defense");
		return;
	}
	if (["venom", "cloud"].includes(kind) && d.armorRate <= 0) {
		const armor = d.armorElement === ELM_ID_UNDEAD ? "不死鎧" : "毒鎧";
		add(fields, "small", kind === "venom" ? armor + "で毒沼を100%無効化" : "鎧の属性相性で無効", "mob-skill-defense");
		return;
	}
	if (kind === "selfDestruct") {
		add(fields, "small", "火属性の鎧相性 " + fmt(d.armorRate) + "%", "mob-skill-defense");
		return;
	}
	if (kind === "darkBreath") {
		add(fields, "small", d.armorRate <= 0 ? "鎧の属性相性で無効" : "HP割合攻撃", "mob-skill-defense");
		return;
	}
	if (kind === "critical" || rule.ghostAndECOnly) {
		lines.push(d.ghost ? "念鎧 × 25%" : "念鎧なし");
		if (kind === "critical") lines.push("専用耐性 " + fmt(d.criticalResistance) + "%");
	} else if (kind === "venom") {
		lines.push("DEF合計 " + fmt(d.hard + d.soft), "鎧相性 " + fmt(d.armorRate) + "%", "毒属性耐性は無効");
	} else {
		const prefix = rule.magic ? "M" : "";
		const hard = rule.ignoreHard ? "無視" : fmt(rule.magic ? d.mHard : d.hard);
		const soft = rule.ignoreSoft ? "無視" : fmt(rule.magic ? d.mSoft : d.soft);
		const res = rule.ignoreRes ? "無視" : fmt(rule.magic ? d.mres : d.res);
		lines.push(prefix + (rule.flatHard ? "DEF（両方を減算） " : "DEF ") + hard + " ＋ " + soft + " ／ " + prefix + "RES " + res);
		if (kind === "grandCross") {
			lines.push("DEF（両方を減算） " + fmt(d.hard) + " ＋ " + fmt(d.soft) + " ／ RES 無視");
			lines.push("魔法部分の" + elementNames[attackElement] + "属性耐性 " + fmt(d.magicResist.element) + "%");
		}
		if (kind === "combined") {
			lines.push("MDEF（両方を減算） " + fmt(d.mHard) + " ＋ " + fmt(d.mSoft) + " ／ MRES " + fmt(d.mres));
			lines.push("魔法部分の" + elementNames[attackElement] + "属性耐性 " + fmt(d.magicResist.element) + "%");
		}
		if (kind !== "tetra" && rule.armor !== false) lines.push("鎧相性 " + fmt(d.armorRate) + "%");
		const rates = effectiveResists(d, rule);
		if (rule.ignoredResists) lines.push("属性攻撃・種族・一般／ボス耐性を無視と仮定");
		if (rule.ignoreResists) lines.push("装備耐性を無視");
		const element = kind === "combined" || kind === "grandCross" ? "物理部分の無属性耐性"
			: attackElement == null ? null : elementNames[attackElement] + "属性耐性";
		for (const [name, value] of [
			["個体・地域", rates.environment], ["サイズ", rates.size], ["一般／ボス", rates.category],
			[kind === "cloud" ? "毒属性耐性" : element ?? "属性攻撃", rates.element], ["敵属性", rates.monsterElement], ["種族", rates.race],
			["遠距離", ranged && rates.longRange], ["ディフェンダー", ranged && d.defenderRate],
		]) {
			if (rule.ignoreResists && name !== "ディフェンダー") continue;
			if (value || name === "毒属性耐性" || name === element && !rule.ignoredResists?.includes("element")) lines.push(name + " " + fmt(value) + "%");
		}
		if (d.passive) lines.push("職業スキル減算 " + fmt(d.passive));
		if (ranged && d.zephyr) lines.push("ゼファーで無効");
		if (d.gospel) lines.push("ゴスペルで半減");
	}
	if (d.skillResistance || kind === "tetra" || kind === "spell") lines.push("専用耐性 " + fmt(d.skillResistance ?? 0) + "%");
	if (d.magicImmune) lines.push("黄金蟲カードで無効");
	if (d.energyRate || rule.ghostAndECOnly) lines.push("EC " + fmt(d.energyRate) + "%");
	if (!rule.ghostAndECOnly && kind !== "venom") {
		if (d.buffRate) lines.push("防御支援 " + fmt(d.buffRate) + "%");
		if (d.penaltyRate) lines.push("被ダメージ増加 " + fmt(d.penaltyRate) + "%");
	}
	add(fields, "small", lines.join(" ・ "), "mob-skill-defense");
}
