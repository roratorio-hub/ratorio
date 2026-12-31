// ニュートラルバリアーの装備Def・装備Mdef増加率（%）。遠距離攻撃の判定は別処理。
// https://www.divine-pride.net/database/skill/2273
const defenseBonus = [0, 15, 20, 25];

export function neutralBarrierBonus(level) {
	return defenseBonus[level] ?? 0;
}
