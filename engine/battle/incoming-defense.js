/**
 * 被ダメージの共通処理。耐性は軽減する％、鎧相性は被ダメージの％。
 * 通常欄は段階ごとに丸め、実測に基づく倍率は報告と同じく最後に丸める。
 * グローバルな装備状態を参照せず、同じ関数で測定時の条件も再生する。
 */
export function subtractPercent(value, percent, deferRounding = false) {
	if (!percent) return value;
	if (deferRounding) return value * ((100 - percent) / 100);
	return value - Math.floor(value * percent / 100);
}

export function applyRes(value, res, deferRounding) {
	if (!res) return value;
	const factor = (2000 + res) / (2000 + 5 * res);
	return deferRounding ? value * factor : value - Math.floor(value * (1 - factor));
}

function applyDef(value, hard, base, deferRounding) {
	const reduced = value * (base + hard) / (base + 10 * hard);
	return deferRounding ? reduced : Math.floor(reduced);
}

/** EC → 排他的な防御スキルの最大値 → 逆属性のペナルティ。 */
export function applyDefenseBuffs(value, defense, deferRounding = false) {
	value = subtractPercent(value, defense.energyRate, deferRounding);
	value = subtractPercent(value, defense.buffRate, deferRounding);
	const penalty = value * (defense.penaltyRate ?? 0) / 100;
	return value + (deferRounding ? penalty : Math.floor(penalty));
}

// 報告で効果が見られなかった耐性だけを外し、鎧の属性相性や専用耐性は残す。
export function effectiveResists(defense, rule) {
	const rates = defense.resist ?? {};
	if (!rule.ignoredResists) return rates;
	const effective = { ...rates };
	for (const name of rule.ignoredResists) delete effective[name];
	return effective;
}

/**
 * 通常系スキルの1 Hit。weapon は倍率適用後のAtk／Matk部分。
 * Lv+Str部分には種族以降のみ掛かる。除算防御・減算防御・RES系は独立。
 */
export function mitigateHit(weapon, base, defense, rule = {}) {
	const {
		magic = false, ranged = false, armor = true, mdefBase = 4000, deferRounding = false, flatHard = false,
		ignoreHard = false, ignoreSoft = false, ignoreRes = false, ignoreResists = false,
	} = rule;
	const rates = effectiveResists(defense, rule);
	const reduce = (amount, pct) => subtractPercent(amount, pct, deferRounding);
	let damage = weapon;
	if (!ignoreResists) {
		damage = reduce(damage, rates.environment);
		damage = reduce(damage, rates.size);
		damage = reduce(damage, rates.category);
	}
	if (armor && !rule.armorAfterMdef && defense.armorRate != null) {
		damage = damage * defense.armorRate / 100;
		if (!deferRounding) damage = Math.floor(damage);
	}
	if (!ignoreResists) {
		damage = reduce(damage, rates.element);
		damage = reduce(damage, rates.monsterElement);
	}
	damage += base;
	if (!ignoreResists) {
		damage = reduce(damage, rates.race);
		if (ranged && !magic) damage = reduce(damage, rates.longRange);
		// 専用耐性は同スキルの素手部分にも適用。通常の属性耐性とは別枠。
		if (defense.skillResistance >= 100) return 0;
		damage = reduce(damage, defense.skillResistance);
	}
	if (magic) {
		if (!ignoreRes) damage = applyRes(damage, defense.mres, deferRounding);
		if (!ignoreHard && !flatHard) damage = applyDef(damage, defense.mHard ?? 0, mdefBase, deferRounding);
		if (!ignoreHard && flatHard) damage -= defense.mHard ?? 0;
		if (!ignoreSoft) damage -= defense.mSoft ?? 0;
		if (armor && rule.armorAfterMdef) damage *= defense.armorRate / 100;
	} else {
		if (rule.rateAfterRes != null) {
			// 迷宮のダークロードの分割前ダメージからの仮説。RES軽減量を切り捨ててから倍率を適用。
			// 除算DEFの係数を先に求める。DEF230で整数境界の丸め方により1の差が出る。
			if (!ignoreRes) damage = Math.ceil(applyRes(damage, defense.res, true));
			damage = damage * rule.rateAfterRes / 100;
			const hard = defense.hard ?? 0;
			if (!ignoreHard && !flatHard) damage = Math.floor(damage * ((4000 + hard) / (4000 + 10 * hard)));
		} else {
			if (!ignoreHard && !flatHard) damage = applyDef(damage, defense.hard ?? 0, 4000, deferRounding);
			if (!ignoreRes) damage = applyRes(damage, defense.res, deferRounding);
		}
		if (!ignoreHard && flatHard) damage -= defense.hard ?? 0;
		if (!ignoreSoft) damage -= defense.soft ?? 0;
		damage -= defense.passive ?? 0;
		if (ranged) damage = reduce(damage, defense.defenderRate);
	}
	damage = applyDefenseBuffs(damage, defense, deferRounding);
	if (!magic && defense.area) damage = defense.area(damage);
	damage = Math.max(damage, 1);
	if (!magic && ranged && defense.zephyr) return 0;
	if (!magic && defense.gospel) damage /= 2;
	return Math.floor(damage);
}

/** マックスペインで反射される量（与ダメージの半減処理後）への補正。 */
export function maxPainHit(reflected, defense) {
	if (reflected <= 0) return 0;
	let amount = subtractPercent(reflected, defense.resist.individual);
	amount = applyDefenseBuffs(amount, defense);
	if (defense.ghost) amount = subtractPercent(amount, 75);
	if (defense.area) amount = defense.area(amount);
	if (defense.zephyr) return 0;
	amount = Math.max(1, amount);
	if (defense.gospel) return Math.floor(amount / 2);
	// 旧欄は同じ値を7枠に入れ、両端を切り捨てて平均した。小数入力時も維持。
	return Math.round((Math.floor(amount) * 2 + amount * 5) / 7);
}

// 半減済みの与ダメージを二重に半減しない。発動前の試算では攻撃1回の合計を半減する。
export function maxPainDamage(dealt, defense, alreadyReduced = false) {
	return maxPainHit(alreadyReduced ? dealt : Math.floor(dealt / 2), defense);
}

// 端数と複数の軽減を順番どおりに適用し、反射1回でHPが1以上残る最大の与ダメージを求める。
export function maxPainSafeDamage(hp, defense, alreadyReduced = false) {
	if (!Number.isFinite(hp) || hp < 1) return null;
	const safe = n => maxPainDamage(n, defense, alreadyReduced) < hp;
	let low = 0;
	let high = Math.max(1, Math.floor(hp));
	while (safe(high)) {
		if (high >= Number.MAX_SAFE_INTEGER / 2) return Infinity;
		high *= 2;
	}
	while (high - low > 1) {
		const mid = low + Math.floor((high - low) / 2);
		if (safe(mid)) low = mid;
		else high = mid;
	}
	return low;
}
