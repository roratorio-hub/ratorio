// 平均値の経路で実際に乗算された係数を集計する。固定値は積に含めない。
export function summarizeFactors(steps) {
	if (!steps?.some(step => step.skill)) return null;
	let product = 100;
	let statusProduct = null;
	for (const step of steps) {
		if (step.statusStart) statusProduct = 100;
		if (step.percent == null) continue;
		if (!Number.isFinite(step.percent)) return null;
		product = product * step.percent / 100;
		if (statusProduct !== null) statusProduct = statusProduct * step.percent / 100;
	}
	return { product, statusProduct };
}

export function appendAttackFactors(root, part, result) {
	const paths = result.factorTrace?.map(summarizeFactors);
	if (!paths?.some(Boolean)) return;
	const panel = document.createElement("details");
	panel.style.gridColumn = "1 / -1";
	panel.classList.add("BTLRSLT_TAB_DAMAGE", part);
	const summary = document.createElement("summary");
	summary.textContent = "主撃の倍率と計算順";
	panel.appendChild(summary);
	panel.addEventListener("toggle", () => {
		if (!panel.open || panel.childElementCount > 1) return;
		const fmt = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 4 });
		paths.forEach((totals, i) => {
			if (!totals) return;
			const header = document.createElement("strong");
			const kind = i ? "クリティカル" : "通常";
			const base = totals.statusProduct === null ? "MATK" : "武器ATK";
			header.textContent = kind + "　" + base + " × " + fmt.format(totals.product) + "%";
			if (totals.statusProduct !== null) header.textContent += "　素手ATK × " + fmt.format(totals.statusProduct) + "%";
			const list = document.createElement("ol");
			list.style.cssText = "margin:0.3em 0 0.6em; padding-left:2em";
			for (const step of result.factorTrace[i]) {
				if (!step.skill && (step.percent === 100 || step.flat === 0)) continue;
				const item = document.createElement("li");
				const value = step.percent == null
					? (step.flat > 0 ? "+" : "") + fmt.format(step.flat)
					: "× " + fmt.format(step.percent) + "%";
				item.textContent = step.label + " " + value;
				list.appendChild(item);
			}
			panel.append(header, list);
		});
		const note = document.createElement("small");
		note.textContent = "主撃の平均値で、サイズ補正後の乗算を集計します。固定値の加減算、端数処理、命中率、ヒット数、追撃や対人補正は積に含みません。";
		panel.appendChild(note);
	});
	root.appendChild(panel);
}
