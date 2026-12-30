import { expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../helpers/browser.js';
import { gotoCalcx } from '../helpers/calcx-ready.js';
import { startStaticServer, closeServer } from '../helpers/objid-snapshot.js';


// #111 コメントの Save1～5。装備・エクスピアティオによるDEF無視の有無を比較する。
const saves = [
    'cx1cy1Fr8011101x201.7cz11.49Idcz12.41j1cz13.4fHB0cz14.41f3cz15.41gccz16.41h7cz17.4hC0cz18.41jdcz19.41k6cz1a.41k6cz1b.4hO9cz1c.4hOacA1Z_1127456b89a3cA128c0cC1.ecR1.4DccW100Bcg1cZ1q3',
    'cx1cy1Fr8011101x201.7cz11.49Idcz12.41j1cz13.4fHB0cz14.41f3cz15.41gccz16.41h7cz17003MhCw6nAxrmhcz18.41jdcz19.41k6cz1a.41k6cz1b.4hO9cz1c.4hOacA1Z_1127456b89a3cA128c0cC1.ecR1.4DccW100Bcg1cZ1q3',
    'cx1cy1Fr8011101x201.7cz11.49Idcz12.41j1cz13.4fHB1cz14.41f3cz15.41gccz16.41h7cz17003MhCw6nAxrmhcz18.41jdcz19.41k6cz1a.41k6cz1b.4hO9cz1c.4hOacA1Z_1127456b89a3cA128c0cC1.ecR1.4DccW100Bcg1cZ1q3',
    'cx1cy1Fr8011101x201.7cz11.49Idcz12.41j1cz13.4fHB1cz14.41f3cz15.41gccz16.41h7cz17.4hC0cz18.41jdcz19.41k6cz1a.41k6cz1b.4hO9cz1c.4hOacA1Z_1127456b89a3cA128c0cC1.ecR1.4DccW100Bcg1cZ1q3',
    'cx1cy1Fr8011101x201.7cz11.49Idcz12.41j1cz13.4fHB1cz14.41f3cz15.41gccz16.41h7cz17.4hC0cz18.41jdcz19.41k6cz1a.41k6cz1b.4hO9cz1c.4hOacA1Z_1127456b89a3cA128c0cC1.ecG1.g205cR1.4DccW100Bcg1cZ1q3',
];

it('ハンドガンのオンリーワンバレットでは錐の追加ATKが発生しない (#111)', async () => {
    const { server, baseUrl } = await startStaticServer(fileURLToPath(new URL('../../', import.meta.url)));
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage();
        const samples: { id: number; damage: number; kiri: number }[] = [];
        for (const save of saves) {
            await gotoCalcx(page, baseUrl + '/ro4/m/calcx.html?' + save);
            const sample = await page.evaluate(async () => {
                const load = new Function('id', 'return import(id)');
                const state = await load('/engine/runtime/ro4-state.js');
                const reg = (globalThis as any)._ratorioReg;
                const result = reg.calcFromModel(reg.extractModelFromDom()).GetActiveResult(0);
                return { id: result.skillId, damage: result.dmgUnitArray[0][1], kiri: state.n_A_QUAKE_KIRI };
            });
            samples.push(sample);
        }
        const weapons = await page.evaluate(async () => {
            const load = new Function('id', 'return import(id)');
            const { skillIgnoresDef } = await load('/engine/battle/battlecalc.js');
            const skills = await load('/engine/skill/skill.dat.js');
            const { ITEM_KIND_HANDGUN, ITEM_KIND_GATLINGGUN, ITEM_KIND_RIFLE } = await load('/engine/const/EnumItemKind.js');
            return [skills.SKILL_ID_ONLY_ONE_BULLET, skills.SKILL_ID_VIGILANT_AT_NIGHT, skills.SKILL_ID_COUNTER_SLASH, 0]
                .map(id => [ITEM_KIND_HANDGUN, ITEM_KIND_GATLINGGUN, ITEM_KIND_RIFLE].map(type => skillIgnoresDef(id, type)));
        });
        expect(weapons).toEqual([[true, false, false], [false, true, false], [true, true, true], [false, false, false]]);
        expect(samples[0].id).toBe(1216);
        expect(samples[0].damage).toBeGreaterThan(0);
        expect(samples[0].kiri).toBe(0);
        expect(samples).toEqual(saves.map(() => samples[0]));
    } finally {
        await browser.close();
        await closeServer(server);
    }
}, 120000);
