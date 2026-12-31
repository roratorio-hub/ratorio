// Node.js 24 で node tests/check-ads-player.mjs を実行。出力はゲーム内の実測値ではない。
// https://github.com/roratorio-hub/ratorio/issues/497 の追加検証用。対人ADSの1Hit平均を比較する。
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { gotoCalcx } from './helpers/calcx-ready.ts';
import { startStaticServer, closeServer } from './helpers/objid-snapshot.ts';

const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../', import.meta.url)));
let browser;
try {
    browser = await chromium.launch();
    const page = await browser.newPage();
    await page.route(/^https?:/, async route => {
        const url = route.request().url();
        if (!url.startsWith(baseUrl + '/')) return route.abort();
        if (!url.endsWith('/skill-formula-shared.js')) return route.continue();
        const response = await route.fetch();
        const js = await response.text();
        // ブラウザ内の比較用。対象を記録し、仮説の計算時だけMATK部分にMRESを適用。
        const start = /export function ApplyG6AcidDemonstrationFormula\([^)]*\)\s*\{/g;
        assert.equal(js.match(start)?.length, 1);
        const magic = 'w_MATK[i] = ApplyResistElement(mobData, w_MATK[i]);';
        assert.equal(js.split(magic).length, 2);
        const body = js.replace(start, '$&\n globalThis.adsTarget = mobData.slice();')
            .replace(magic, magic + '\n if (globalThis.adsMres) w_MATK[i] = globalThis.adsMres(mobData, w_MATK[i]);');
        return route.fulfill({ response, body });
    });
    await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
    const hits = await page.evaluate(async () => {
        const { ApplyMresResist } = await import('/engine/chara/hmjob.js');
        const idx = await import('/engine/const/EnumMonsterDataIndex.js');
        const p = await import('/engine/monster/mobconfplayer.js');
        const { CMonsterMapAreaComponentManager: map } = await import('/engine/monster/CMonsterMapAreaComponentManager.js');
        const { MONSTER_ID_PLAYER } = await import('/engine/monster/monster.dat.js');
        const { SKILL_ID_ACID_DEMONSTRATION } = await import('/engine/skill/skill.dat.js');
        const reg = globalThis._ratorioReg;
        const model = reg.extractModelFromDom();
        const { MIG_JOB_ID_CREATOR } = await import('/engine/data/mig.job.dat.js');
        Object.assign(model.status, { jobId: MIG_JOB_ID_CREATOR, baseLv: 99, int: 99 });
        model.attackMethod = { sourceType: 0, skillId: SKILL_ID_ACID_DEMONSTRATION, skillLv: 10, optionValueArray: [] };
        const target = model.mobConfTaisei;
        target[p.MOB_CONF_PLAYER_ID_SENTO_AREA] = p.MOB_CONF_PLAYER_ID_SENTO_AREA_NONE;
        for (const key of ['DEF_DIV','DEF_MINUS','MDEF_DIV','MDEF_MINUS']) target[p['MOB_CONF_PLAYER_ID_' + key]] = 0;
        map.GetMonsterId = () => MONSTER_ID_PLAYER;
        const cases = [
            // RES・MRESのみを変更。https://siarodiary.blog.fc2.com/blog-entry-691.html
            { res: 9, mres: 9 }, { res: 218, mres: 9 }, { res: 218, mres: 218 },
            // 物理の比重を増やすと、MRESをMATKだけに掛ける場合と最後に掛ける場合の差が広がる。
            { str: 99, int: 1, res: 218, mres: 9 }, { str: 99, int: 1, res: 218, mres: 218 },
            // 無属性耐性と人耐性を独立に変更。鎧、DEF、MDEFは固定。
            {}, { neutral: 20 }, { human: 20 }, { neutral: 20, human: 20 },
            ...[109, 119, 120, 121, 150, 200, 300].map(vit => ({ vit })),
        ];
        return cases.map(({ str = 1, int = 99, vit = 100, res = 0, mres = 0, neutral = 0, human = 0 }) => {
            Object.assign(model.status, { str, int });
            target[p.MOB_CONF_PLAYER_ID_VIT] = vit;
            target[p.MOB_CONF_PLAYER_ID_RES] = res;
            target[p.MOB_CONF_PLAYER_ID_MRES] = mres;
            target[p.MOB_CONF_PLAYER_ID_MU_ZOKUSEI_TAISEI] = neutral;
            target[p.MOB_CONF_PLAYER_ID_NINGEN_KEI_TAISEI] = human;
            globalThis.adsTarget = null;
            const hit = reg.calcFromModel(model).GetActiveResult(0).dmgUnitArray[0][1];
            const mob = globalThis.adsTarget;
            if (mob[idx.MONSTER_DATA_INDEX_ID] !== MONSTER_ID_PLAYER ||
                mob[idx.MONSTER_DATA_INDEX_RES] !== res || mob[idx.MONSTER_DATA_INDEX_MRES] !== mres ||
                mob[idx.MONSTER_DATA_INDEX_VIT] !== vit ||
                p.n_B_TAISEI[p.MOB_CONF_PLAYER_ID_MU_ZOKUSEI_TAISEI] !== neutral ||
                p.n_B_TAISEI[p.MOB_CONF_PLAYER_ID_NINGEN_KEI_TAISEI] !== human) {
                throw new Error('対人設定がADS式に反映されていません');
            }
            // MRESを変えたときだけ、適用位置の違う2案を現行値と並べる。
            if (!mres) return { str, int, vit, res, mres, neutral, human, hit };
            const onFinal = ApplyMresResist(mob, hit);
            globalThis.adsMres = ApplyMresResist;
            try {
                const onMatk = reg.calcFromModel(model).GetActiveResult(0).dmgUnitArray[0][1];
                return { str, int, vit, res, mres, neutral, human, hit, onMatk, onFinal };
            } finally {
                delete globalThis.adsMres;
            }
        });
    });
    assert.ok(hits.every(row => Number.isFinite(row.hit) && row.hit > 0));
    for (const { mres, onMatk, onFinal } of hits) {
        if (mres) assert.ok(Number.isFinite(onMatk) && Number.isFinite(onFinal));
    }
    console.table(hits);
} finally {
    await browser?.close();
    await closeServer(server);
}
