// Node.js 24 で node tests/check-rifle-aspd.mjs を実行。
// https://github.com/roratorio-hub/ratorio/issues/450 のナイトウォッチの公開セーブ。
// 予測と実測を分けて比較する。計算機の設定・保存データには書き込まない。
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { gotoCalcx } from './helpers/calcx-ready.ts';
import { startStaticServer, closeServer } from './helpers/objid-snapshot.ts';

const saves = [
    "cx1cy1ErWpgncTostOM30202L0cz11003-n0z2EiRknjBRkdJu2cz12001k1jhgpnp7cz13003-n3zmdHgFIFgkAwIC1cz14003-hUlhJAHpGjskFj-ccz15003YhqBbgCzIxeytN5cz16003ujPJ6SDSl4DCtqe2cz17003-juFmZvzyIujXnUvd2cz18003-jZLKBD-vXDKDGvC_0cz19002KhqmQbUyijTve0cz1a003-hLeuICFkHpwOClEecz1b.4hP5cz1c.4hOacz1d00M0jPgw103cz1e00M0jPhw633cz1f.4jOv0cz1g00M0jPiwa33cz1h00M0hPz803cz1i00M0jPkwg03cA1Z_1127456b89a3cA128c0cA1vgfdejgh2cC1.ecD1.efc0baaa5aaa1acK1.42.4g.311cR1.4JgcW100Bch1cZ1C3",
    "cx1cy1ErWpgneTostOM30202L0cz11002Gn0z2Em5LlIu2cz12.41j1cz13002Gn3zmdHrkhIC1cz14002GhUlhJCmNk-ccz15002Ehql9H4uN5cz16002ajPJ6Snhoe2cz17002GjuFmZzHsJvd2cz18002GjZLKBv-HuC_0cz19002GhqmQH4rdvP8cz1a002GhLeuIBz3iEecz1b.4hP5cz1c.4hOacz1d00M0jPgw103cz1e00M0jPhw633cz1f.4jOv0cz1g00M0jPiwa33cz1h00M0hPz803cz1i00M0jPkwg03cA1Z_1127456b89a3cA128c0cA1vgfdejgh2cC1.ecD1.efc0baaa5aaa1acK1.42.4g.311cR1.4JgcW100Bch1cZ1C3"
];
const observations = new Map([[76, 192], [78, 193]]);

// この2セーブの共通条件に限定。速度POTなし、シングルアクションLv10、固定+1。
function compare({ total, dex, base, speed, raw }) {
    const before = base + Math.sqrt(total * (10 - 1 / 400) + dex * 9 / 49);
    const gain = (200 - before) * 0.05;
    const after = before + gain;
    const apply = value => value + (200 - value) * speed / 100 + 1;
    const display = value => Math.min(193, Math.floor(value));
    const half = value => Math.floor(value * 2) / 2;
    return {
        live: display(raw),
        noRounding: display(apply(after)),
        floorBefore: display(apply(Math.floor(before) * 0.95 + 10)),
        floorAfter: display(apply(Math.floor(after))),
        halfBefore: display(apply(half(before) * 0.95 + 10)),
        halfAfter: display(apply(half(after))),
        floorGain: display(apply(before + Math.floor(gain))),
    };
}

const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../', import.meta.url)));
let browser;
try {
    browser = await chromium.launch();
    const page = await browser.newPage();
    await page.route(/^https?:/, route => route.request().url().startsWith(baseUrl + '/')
        ? route.continue() : route.abort());
    const cases = [];
    for (const [index, url] of saves.entries()) {
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html?' + url);
        const sample = await page.evaluate(async () => {
            const p = await import('/engine/runtime/roro-state.js');
            const r = await import('/engine/runtime/ro4-state.js');
            const { GetAdditionalAspdPercent } = await import('/engine/status/aspd.js');
            const { g_constDataManager } = await import('/engine/runtime/global.js');
            const { CONST_DATA_KIND_JOB } = await import('/engine/const/EnumConstDataKind.js');
            const { ITEM_KIND_RIFLE } = await import('/engine/const/EnumItemKind.js');
            const { SKILL_ID_SINGLE_ACTION } = await import('/engine/skill/skill.dat.js');
            const { LearnedSkillSearch } = await import('/engine/skill/learnedskill.js');
            const { UsedSkillSearch } = await import('/engine/skill/skillstate.js');
            const reg = globalThis._ratorioReg;
            const initial = reg.extractModelFromDom();
            const job = g_constDataManager.GetDataObject(CONST_DATA_KIND_JOB, p.n_A_JOB);
            if (p.n_A_WeaponType !== ITEM_KIND_RIFLE) throw new Error('not a rifle');
            const data = [];
            for (let agi = 1; agi <= 82; agi++) {
                const model = structuredClone(initial);
                model.status.agi = agi;
                reg.calcFromModel(model);
                data.push({
                    agi, total: p.n_A_AGI, dex: p.n_A_DEX, base: job.GetWeaponAspd(p.n_A_WeaponType),
                    speed: GetAdditionalAspdPercent(), raw: r.aspdRaw,
                });
            }
            return {
                original: initial.status.agi, pot: initial.status.speedPot, data,
                single: Math.max(LearnedSkillSearch(SKILL_ID_SINGLE_ACTION), UsedSkillSearch(SKILL_ID_SINGLE_ACTION)),
            };
        });
        assert.equal(sample.original, [76, 78][index]);
        assert.equal(sample.pot, 0);
        assert.equal(sample.single, 10);
        for (const d of sample.data) {
            assert.deepEqual([d.total, d.dex, d.base, d.speed], [d.agi + 58, 186, 139, 65]);
        }
        cases.push(sample.data);
    }

    // 同じ素AGIに揃えたとき、他の条件が計算に影響しないことを確認する。
    assert.deepEqual(cases[0], cases[1]);
    const rows = cases[0].map(d => ({
        agi: d.agi, observed: observations.get(d.agi) ?? null, raw: d.raw, ...compare(d),
    }));
    // 上限以外の境界でも2仮説の大小が逆になる。実測済みの条件とは区別する。
    const methods = Object.keys(compare(cases[0][0]));
    const candidates = methods.filter(key =>
        rows.every(row => row.observed === null || row[key] === row.observed));
    console.log('全報告に一致する比較候補', candidates);
    console.table(rows.filter(row => row.observed !== null ||
        new Set(candidates.map(key => row[key])).size > 1));
    console.table(methods.map(method => ({
        method,
        first192: rows.find(row => row[method] >= 192)?.agi ?? null,
        first193: rows.find(row => row[method] === 193)?.agi ?? null,
        matches: rows.filter(row => row.observed === row[method]).length,
        samples: observations.size,
    })));
} finally {
    await browser?.close();
    await closeServer(server);
}
