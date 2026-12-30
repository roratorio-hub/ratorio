// 被ダメージ欄を開いた後、検索を使う時だけ索引を作る。MVPは計算機の専用マップを使用。
import { MonsterObjNew, MONSTER_ID_SEITAI_MVP_3F, MONSTER_ID_SEITAI_MVP_4F } from "../monster/monster.dat.js";
import { MONSTER_DATA_INDEX_BOSS_TYPE, MONSTER_DATA_INDEX_ID, MONSTER_DATA_INDEX_KANA } from "../const/EnumMonsterDataIndex.js";
import { MONSTER_BOSSTYPE_BOSS } from "../const/EnumMonsterBossType.js";
import { MONSTER_MAP_DATA_INDEX_DATA_ARRAY } from "../const/EnumMonsterMapDataIndex.js";
import { g_MonsterMapDataArray, MONSTER_MAP_ID_MVP_MONSTER, MONSTER_MAP_ID_CATEGORY_ALL, MONSTER_MAP_ID_MAP_ALL } from "../monster/monstermap.dat.js";
import { getMonsterSkillCatalog, getMonsterSkillVariants } from "../monster/monster-skill.dat.js";
import { automaticGroup, isRangeEstimate, calculationGroup, monsterSkillModel } from "./monster-skill-defaults.js";
import { reportedSkills } from "./monster-skill-conditions.js";
import { add, control, fmt } from "./monster-skill-view.js";

const mvp = new Set(g_MonsterMapDataArray[MONSTER_MAP_ID_MVP_MONSTER][MONSTER_MAP_DATA_INDEX_DATA_ARRAY]);
const bossIds = MonsterObjNew.filter(row => row[MONSTER_DATA_INDEX_BOSS_TYPE] === MONSTER_BOSSTYPE_BOSS)
	.map(row => row[MONSTER_DATA_INDEX_ID]);

// 能力値がすべて1の集約登録に各MVPの使用技や倍率を足さず、実体の選択肢を用意する。
const labs = new Map([
	[MONSTER_ID_SEITAI_MVP_3F, [370, 371, 372, 373, 374, 375]],
	[MONSTER_ID_SEITAI_MVP_4F, [619, 620, 621, 622, 623, 624, 625]],
]);

const aliases = new Map([["eq", "アースクエイク"], ["mレイジェネ", "mレイオブジェネシス"], ["毒沼", "ベナムフォグ"]]);

function normalize(text) {
	return text.normalize("NFKC").toLowerCase().replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 96));
}

let index;
function bossIndex() {
	return index ??= bossIds.map(id => {
		const catalog = getMonsterSkillCatalog(id);
		const forms = getMonsterSkillVariants(id);
		const skills = [...new Set([...catalog.skills, ...forms.flatMap(f => f.skills)])];
		const search = normalize([catalog.name, MonsterObjNew[id][MONSTER_DATA_INDEX_KANA],
			...forms.map(f => f.name), ...skills, ...reportedSkills(catalog)].join(" "));
		const status = catalog.archive ? "過去の資料" : forms.length ? "形態別" : skills.length ? catalog.status : catalog.key ? "技の記載なし" : catalog.status;
		return { id, name: catalog.name, skills, status, search, mvp: mvp.has(id) };
	});
}

// 絞り込みかプレビューの時だけ判定する。同じ技は共通欄を優先し、報告のみの技は集計しない。
const previewCache = new Map();
function skillPreview(id) {
	if (previewCache.has(id)) return previewCache.get(id);
	const catalog = getMonsterSkillCatalog(id);
	const forms = getMonsterSkillVariants(id);
	const automatic = [], other = [], names = [], assumptions = [], estimates = [];
	for (const skill of catalog.skills) {
		const model = monsterSkillModel(id, catalog, skill);
		if (!model) names.push(skill);
		else if (automaticGroup(calculationGroup(model))) {
			automatic.push(skill);
			if (isRangeEstimate(model)) estimates.push(skill);
			if (model.commonHit || model.levelReport?.database) assumptions.push(skill);
		}
		else other.push(skill);
	}
	const variants = forms.map(form => {
		const auto = [], rest = [];
		for (const skill of form.skills) {
			if (catalog.skills.includes(skill)) continue;
			const model = monsterSkillModel(id, form, skill);
			if (model && automaticGroup(calculationGroup(model))) {
				auto.push(skill);
				if (isRangeEstimate(model)) estimates.push(skill);
			}
			else rest.push(skill);
		}
		return { name: form.name, auto, rest };
	});
	const estimateOnly = estimates.length > 0 && estimates.length === automatic.length + variants.reduce((n, form) => n + form.auto.length, 0);
	const preview = { automatic, other, names, variants, assumptions, estimateOnly };
	previewCache.set(id, preview);
	return preview;
}

export function findBosses(query = "", filter = "all") {
	if (filter === "lab") {
		const ids = labs.get(Number(query)) ?? [];
		return bossIndex().filter(row => ids.includes(row.id));
	}
	const terms = normalize(query).split(/\s+/).filter(Boolean).map(s => aliases.get(s) ?? s);
	return bossIndex().filter(row => {
		if (filter === "mvp" && !row.mvp) return false;
		if (filter === "mvpRange" && (!row.mvp || !skillPreview(row.id).estimateOnly)) return false;
		if (filter === "mvpAuto" || filter === "mvpPending") {
			if (!row.mvp) return false;
			const { automatic, variants } = skillPreview(row.id);
			const ready = automatic.length > 0 || variants.some(form => form.auto.length > 0);
			if (ready !== (filter === "mvpAuto")) return false;
		}
		if (filter === "empty" && row.skills.length) return false;
		if (filter === "unknown" && row.status !== "未対応") return false;
		if (filter === "forms" && row.status !== "形態別") return false;
		if (filter === "archive" && row.status !== "過去の資料") return false;
		return terms.every(s => s === "mvp" ? row.mvp : /^#?\d+$/.test(s) ? row.id === Number(s.replace("#", "")) : row.search.includes(s));
	});
}

export function bossCategory(id) {
	return mvp.has(id) ? "ボス属性・MVP一覧" : MonsterObjNew[id]?.[MONSTER_DATA_INDEX_BOSS_TYPE] === MONSTER_BOSSTYPE_BOSS ? "ボス属性" : "";
}

export async function switchMonster(id) {
	// 通常の選択処理に任せて装備・敵情報・表示対象を一緒に更新する。マップ外だけ全マップに戻す。
	const { CMonsterMapAreaComponentManager: manager } = await import("../monster/CMonsterMapAreaComponentManager.js");
	const monster = manager.customSelectMonster;
	if (Array.from(monster.objSelectData.options).some(option => option.value === String(id))) {
		monster.ChangeSelectedDataId(id, false);
		// プログラムからの変更では画面の change イベントが発生しない。
		monster.objSelectData.tomselect?.setValue(monster.objSelectData.value, true);
	} else {
		manager.ChangeSelect(MONSTER_MAP_ID_CATEGORY_ALL, MONSTER_MAP_ID_MAP_ALL, id, false);
		// 全マップへの切替で候補も変わる。敵選択の3欄だけ作り直し、装備欄は触らない。
		globalThis.LoadTomSelectSpecify?.(".OBJID_MONSTER_MAP_CATEGORY, .OBJID_MONSTER_MAP_MAP, .OBJID_MONSTER_MAP_MONSTER");
		document.getElementById("OBJID_BUTTON_CALC").click();
	}
	return manager.GetMonsterId() === id;
}

export function drawBossSearch(parent, activeId) {
	const box = add(parent, "details", null, "mob-boss-search");
	add(box, "summary", "ボス検索　全" + fmt(bossIds.length) + "件（MVP " + mvp.size + "件）");
	const lab = labs.has(activeId);
	box.ontoggle = () => {
		if (!box.open || box.querySelector("select")) return;
		const area = add(box, "div");
		const fields = add(area, "div", null, "mob-skill-fields");
		const filter = control(fields, "select", "BOSS_FILTER", "対象");
		if (lab) filter.add(new Option("この階の生体MVP", "lab"));
		for (const [value, label] of [["all", "全ボス"], ["mvp", "MVP一覧"],
			["mvpAuto", "MVP・自動試算あり"], ["mvpRange", "MVP・命中数・距離・他個体の倍率の仮定のみ"], ["mvpPending", "MVP・自動試算なし"], ["forms", "形態別"], ["empty", "技の記載なし・未確認"], ["archive", "過去の資料"], ["unknown", "公式個体未特定"]]) {
			filter.add(new Option(label, value));
		}
		const query = control(fields, "input", "BOSS_QUERY", "検索");
		query.type = "search";
		query.placeholder = "名前・技名・計算機ID";
		query.onkeydown = event => { if (event.key === "Enter") event.preventDefault(); };
		const list = control(fields, "select", "BOSS_ID", "候補");
		const count = add(fields, "small");
		const preview = add(area, "div");
		const jump = add(area, "button", "この敵に切り替えて再計算");
		jump.type = "button";
		add(area, "small", " 現在のマップにいない敵は全マップから選択します。");
		function describe() {
			preview.replaceChildren();
			jump.disabled = !list.value || Number(list.value) === activeId;
			if (!list.value) return;
			const id = Number(list.value);
			const catalog = getMonsterSkillCatalog(id);
			const forms = getMonsterSkillVariants(id);
			const { automatic, other, names, variants, assumptions } = skillPreview(id);
			add(preview, "b", catalog.name);
			if (catalog.status !== "名前・能力値一致") add(preview, "small", "　" + (catalog.archive ? "過去の資料" : catalog.status));
			add(preview, "small", "　" + (forms.length ? "共通" : "") + "使用名 " + catalog.skills.length + "件・試算対象 " + (automatic.length + other.length) + "件");
			if (automatic.length) add(preview, "div", "自動試算　" + automatic.join("、"));
			if (assumptions.length) add(preview, "small", "うち掲載Lv・共通初撃・命中数・距離・他個体の倍率の仮定（個体別の威力は未実測）　" + assumptions.join("、"));
			if (other.length) add(preview, "div", "その他の試算　" + other.join("、"));
			if (names.length) add(preview, "small", "使用名のみ　" + names.join("、"));
			const extra = reportedSkills(catalog);
			if (extra.length) add(preview, "div", "プレイヤー報告のみ　" + extra.join("、"));
			for (const { name, auto, rest } of variants) {
				if (auto.length) add(preview, "div", name + "（自動試算）　" + auto.join("、"));
				if (rest.length) add(preview, "div", name + "　" + rest.join("、"));
			}
			if (catalog.archive) add(preview, "div", catalog.archive.note);
			else if (!forms.length && !catalog.skills.length) add(preview, "div", catalog.key ? "公式の使用欄に記載なし" : "個体を特定できていません。");
		}
		function update() {
			const items = findBosses(filter.value === "lab" ? String(activeId) : query.value, filter.value);
			query.disabled = filter.value === "lab";
			const options = document.createDocumentFragment();
			for (const row of items) options.append(new Option("#" + row.id + " " + row.name, String(row.id)));
			list.replaceChildren(options);
			count.textContent = fmt(items.length) + "件";
			describe();
		}
		filter.onchange = query.oninput = update;
		list.onchange = describe;
		jump.onclick = async () => {
			jump.disabled = true;
			if (!await switchMonster(Number(list.value))) {
				add(preview, "small", "選択できませんでした。選択中のマップや手入力設定を確認してください。", "mob-skill-caution");
				jump.disabled = false;
			}
		};
		update();
	};
	if (lab) box.open = true;
}
