/**
 * 被ダメージ範囲の上下端が倍率とともに単調増加（同値も可）する式に限る。
 * 観測した最小～最大を両方含む整数倍率の範囲を求める。適合は式の確定を意味しない。
 */
export function matchingRates(rangeAt, min, max = min) {
	if (![min, max].every(Number.isSafeInteger) || min < 0 || min > max) return null;
	return matchingInterval(rangeAt, min, max);
}

export function ratesBelow(rangeAt, bound) {
	if (!Number.isSafeInteger(bound) || bound < 1) return null;
	return matchingInterval(rangeAt, bound - 1, null);
}

function firstTrue(rangeAt, test, ceiling = 60000) {
	let left = 1, right = ceiling + 1;
	while (left < right) {
		const middle = Math.floor((left + right) / 2);
		if (test(rangeAt(middle))) right = middle;
		else left = middle + 1;
	}
	return left;
}

// 倍率そのものは推定しない。指定回数の合計がHPに届く最初の整数倍率を上下端ごとに算出。
export function lethalRates(rangeAt, hp, ceiling = 60000) {
	if (!Number.isSafeInteger(hp) || hp < 1) return null;
	const bound = rangeAt(ceiling);
	if (!bound.every(Number.isSafeInteger) || bound[1] < hp) return null;
	const possible = firstTrue(rangeAt, ([, high]) => high >= hp, ceiling);
	const certain = bound[0] < hp ? null : firstTrue(rangeAt, ([low]) => low >= hp, ceiling);
	return { possible, certain };
}

function matchingInterval(rangeAt, min, max) {
	const low = max == null ? 1 : firstTrue(rangeAt, ([, upper]) => upper >= max);
	const high = firstTrue(rangeAt, ([lower]) => lower > min) - 1;
	return low <= high ? [low, high] : null;
}

// 「基本倍率 ＋ Lv × 係数」として定義した技だけが対象。整数倍率そのものの区間は維持する。
export function matchingLevels({ baseRate = 0, perLevel, maxLevel }, interval) {
	if (!interval || !(perLevel > 0) || !Number.isInteger(maxLevel)) return null;
	const first = Math.max(1, Math.ceil((interval[0] - baseRate) / perLevel));
	const last = Math.min(maxLevel, Math.floor((interval[1] - baseRate) / perLevel));
	return first <= last ? [first, last] : null;
}

// 各条件の装備や相性で個別に逆算した後、同じ攻撃属性で共通する整数倍率だけ残す。
export function commonRates(a, b) {
	if (!a || !b) return null;
	const low = Math.max(a[0], b[0]);
	const high = Math.min(a[1], b[1]);
	return low <= high ? [low, high] : null;
}

// 同じ3発合計になる候補も、使用Lvと適用方法を識別して返す。
// 被弾判定は倍率を丸めず、各段の端数処理まで計算してから行う。
export function quakeCandidates(matches) {
	const found = [];
	for (let level = 1; level <= 10; level++) {
		for (const divisor of [1, 3]) {
			if (matches(level, divisor)) found.push({ level, divisor, total: 500 * (level + 1) * 3 / divisor });
		}
	}
	return found;
}
