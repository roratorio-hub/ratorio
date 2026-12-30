import {
	SKILL_ID_NUMATIC_PROCERA, SKILL_ID_DEEP_BLIND_TRAP, SKILL_ID_SOLID_TRAP,
	SKILL_ID_SWIFT_TRAP, SKILL_ID_FLAME_TRAP,
} from "../skill/skill.dat.js";

// 初撃のタイミングを確認できたスキルだけを扱う。持続時間と間隔はミリ秒。
export function getGroundHitTiming({ skillId, objectLifeTime, damageInterval }) {
	if (!(objectLifeTime > 0 && damageInterval > 0)) return null;
	switch (skillId) {
	case SKILL_ID_NUMATIC_PROCERA:
		// 設置直後と3・6・9秒後。12秒目は消滅のみ（#793）。
		return { first: 0, count: Math.ceil(objectLifeTime / damageInterval) };
	case SKILL_ID_DEEP_BLIND_TRAP:
	case SKILL_ID_SOLID_TRAP:
	case SKILL_ID_SWIFT_TRAP:
	case SKILL_ID_FLAME_TRAP:
		// 最初の間隔が経過するまで攻撃しない（#1013）。
		return { first: damageInterval, count: Math.floor(objectLifeTime / damageInterval) };
	default:
		return null;
	}
}

// 必要な攻撃回数に達するまでの秒数。最後の攻撃から消滅までの時間は含めない。
export function getGroundAttackSeconds(result, hits) {
	const timing = getGroundHitTiming(result);
	if (!timing || !timing.count) return null;
	const cast = result.castVary + result.castFixed;
	const cycle = cast + Math.max(result.delaySkill, result.coolTime, result.delayForce / 1000);
	const { first, count } = timing;
	const interval = result.damageInterval / 1000;
	const start = cast + first / 1000;
	if (hits <= 1) return start;

	if (cycle >= (count - 1) * interval) {
		return start + Math.floor((hits - 1) / count) * cycle + ((hits - 1) % count) * interval;
	}

	// 重ね置き時は、各設置の第i撃がcycleごとに繰り返される。
	// 必要回数が多くても設置物を1個ずつ生成せず、到達時刻を二分探索する。
	if (cycle <= 0) return null;
	let low = 0;
	let high = (hits - 1) * cycle;
	for (let step = 0; step < 53; step++) {
		const time = (low + high) / 2;
		let total = 0;
		for (let i = 0; i < count && i * interval <= time; i++) {
			total += 1 + Math.floor((time - i * interval) / cycle);
		}
		if (total >= hits) high = time;
		else low = time;
	}
	return start + high;
}
