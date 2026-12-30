import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';

it('対プレイヤーのADSが除算・減算のDEFとMDEFを合計して差し引く', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html');
        const damage = await page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            const p = await load('/engine/monster/mobconfplayer.js');
            const { CMonsterMapAreaComponentManager: map } = await load('/engine/monster/CMonsterMapAreaComponentManager.js');
            const { MONSTER_ID_PLAYER } = await load('/engine/monster/monster.dat.js');
            const { SKILL_ID_ACID_DEMONSTRATION } = await load('/engine/skill/skill.dat.js');
            const reg = (globalThis as any)._ratorioReg;
            const model = reg.extractModelFromDom();
            model.attackMethod = { sourceType: 0, skillId: SKILL_ID_ACID_DEMONSTRATION, skillLv: 10, optionValueArray: [] };
            const target = model.mobConfTaisei;
            target[p.MOB_CONF_PLAYER_ID_VIT] = 100;
            target[p.MOB_CONF_PLAYER_ID_SENTO_AREA] = p.MOB_CONF_PLAYER_ID_SENTO_AREA_NONE;
            const getId = map.GetMonsterId;
            map.GetMonsterId = () => MONSTER_ID_PLAYER;
            try {
                return [[0,0,0,0], [80,0,0,0], [0,80,0,0], [0,0,80,0], [0,0,0,80], [80,80,80,80], [0,0,0,0]].map(values => {
                    [target[p.MOB_CONF_PLAYER_ID_DEF_DIV], target[p.MOB_CONF_PLAYER_ID_DEF_MINUS],
                        target[p.MOB_CONF_PLAYER_ID_MDEF_DIV], target[p.MOB_CONF_PLAYER_ID_MDEF_MINUS]] = values;
                    const result = reg.calcFromModel(model);
                    return result.GetActiveResult(0).dmgUnitArray[0][1] as number;
                });
            } finally {
                map.GetMonsterId = getId;
            }
        });
        // Lv10では合計80を差し引くと、1/2、10Hit分割、対人1/2を経て1Hitあたり2減る。
        const base = damage[0];
        expect(base).toBeGreaterThan(8);
        expect(damage.map(value => base - value)).toEqual([0, 2, 2, 2, 2, 8, 0]);
    } finally {
        await browser.close();
        await closeServer(server);
    }
});

