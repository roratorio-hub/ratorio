import { describe, it, expect } from 'vitest';
import { CBattleCalcResult } from '@engine/battle/CBattleCalcResult.js';
import { MONSTER_DATA_INDEX_HP } from '@engine/const/EnumMonsterDataIndex.js';
import {
    SKILL_ID_NUMATIC_PROCERA, SKILL_ID_DEEP_BLIND_TRAP, SKILL_ID_SOLID_TRAP,
    SKILL_ID_SWIFT_TRAP, SKILL_ID_FLAME_TRAP,
} from '@engine/skill/skill.dat.js';
import { CBattleCalcResultAll, instobject, createInstObjContext } from '@engine/battle/CBattleCalcResultAll.js';

describe('CBattleCalcResultAll.js', () => {
    function ground(skillId: number, lifetime: number, interval: number) {
        const result = new CBattleCalcResult();
        result.skillId = skillId;
        result.bGroundInstallation = true;
        result.objectLifeTime = lifetime;
        result.damageInterval = interval;
        result.attackInterval = interval / 1000;
        result.castFixed = 1;
        result.coolTime = lifetime / 1000;
        const all = new CBattleCalcResultAll();
        all.activeResultArray = [result];
        all.mobData = [];
        all.GetDamageSummaryMaxPerAtk = all.GetDamageSummaryAvePerAtk = all.GetDamageSummaryMinPerAtk = () => 100;
        return { result, all };
    }

    it('ニューマティックプロセラは詠唱後0・3・6・9秒、12秒目の攻撃はない（#793）', () => {
        const { result, all } = ground(SKILL_ID_NUMATIC_PROCERA, 12000, 3000);
        expect(result.GetDamageCountSummary()).toBe(4);
        for (const [index, time] of [1, 4, 7, 10, 14, 17, 20, 23].entries()) {
            all.mobData[MONSTER_DATA_INDEX_HP] = 100 * index + 1;
            expect(all.GetAttackSecondSummaryMinInterval()).toBe(time);
            expect(all.GetAttackSecondSummaryAveInterval()).toBe(time);
            expect(all.GetAttackSecondSummaryMaxInterval()).toBe(time);
        }
    });

    it('再設置が可能な場合は新旧両方の攻撃を数え、強制ディレイがあれば優先する', () => {
        const { result, all } = ground(SKILL_ID_NUMATIC_PROCERA, 12000, 3000);
        result.coolTime = 4;
        all.mobData[MONSTER_DATA_INDEX_HP] = 401;
        // 1, 4, 6（再設置）, 7, 9秒
        expect(all.GetAttackSecondSummaryAveInterval()).toBeCloseTo(9);
        result.delayForce = 12000;
        expect(all.GetAttackSecondSummaryAveInterval()).toBe(14);
    });

    it('無詠唱なら戦闘開始時の初撃を重ね置きDPSにも含める', () => {
        const { result } = ground(SKILL_ID_NUMATIC_PROCERA, 12000, 3000);
        const hits = result._getHitsPerSecondActual(0, 0, 3, false);
        // 0～11秒の111窓。初撃の1窓と、3・6・9秒の各10窓。
        expect(hits.ave).toBeCloseTo(31 / 111);
    });

    it.each([SKILL_ID_DEEP_BLIND_TRAP, SKILL_ID_SOLID_TRAP, SKILL_ID_SWIFT_TRAP, SKILL_ID_FLAME_TRAP])(
        'トラップ %i は初回間隔の経過後から持続時間内の攻撃だけを数える（#1013）', (id) => {
            // アドバンスドトラップLv5込みのLv2～5
            for (const [life, interval, count] of [[30700, 900, 34], [15100, 600, 25], [8500, 400, 21], [6100, 300, 20]]) {
                const { result, all } = ground(id, life, interval);
                expect(result.GetDamageCountSummary()).toBe(count);
                expect(all.GetSkillCount(count * 10 + 1)).toBe(11);
                all.mobData[MONSTER_DATA_INDEX_HP] = count * 100;
                expect(all.GetAttackSecondSummaryAveInterval()).toBeCloseTo(1 + count * interval / 1000);
                all.mobData[MONSTER_DATA_INDEX_HP]++;
                expect(all.GetAttackSecondSummaryAveInterval()).toBeCloseTo(2 + (life + interval) / 1000);
            }
        },
    );

    describe('instobject: 設置スキル計算オブジェクト（残件台帳 B-08: 再入可能化）', () => {
        it('getHitCount はヒット間隔から経過ヒット数を返す（ctx を使わないため引数省略可）', () => {
            const obj = new instobject();
            obj.init(0, 999999, 0, 0, 0, 0, 10, 5);
            expect(obj.getHitCount(0)).toBe(0);
            expect(obj.getHitCount(5)).toBe(1);
            expect(obj.getHitCount(10)).toBe(2);
        });

        // cooltime を lifetime より大きくして skillinterval を大きくし、
        // maxhit 回のループ内では新規オブジェクトが生成されない（再帰なし）
        // シンプルな条件にする。cooltime=0 だと skillinterval=0 になり
        // 初回から再帰生成が始まってしまうため。
        it('exec は maxcount 到達時刻を ctx.finalTime へ書き込む', () => {
            const ctx = createInstObjContext();
            const obj = new instobject(ctx);
            obj.init(0, /* maxcount */ 1, /* starttime */ 0, /* casttime */ 0, /* delay */ 0, /* cooltime */ 100, /* lifetime */ 10, /* interval */ 5);
            ctx.array.push(obj);
            expect(obj.exec()).toBe(true);
            expect(ctx.finalTime).toBe(5);
            expect(ctx.isApproximate).toBe(false);
        });

        it('2つの ctx は互いに独立している（同時に使っても混線しない）', () => {
            const ctxA = createInstObjContext();
            const objA = new instobject(ctxA);
            objA.init(0, 1, /* starttime */ 0, 0, 0, 100, 10, 5);
            ctxA.array.push(objA);

            const ctxB = createInstObjContext();
            const objB = new instobject(ctxB);
            objB.init(0, 1, /* starttime */ 100, 0, 0, 100, 10, 2);
            ctxB.array.push(objB);

            // A・B を「交互に」進めても、互いの array/finalTime に影響しないこと。
            expect(objB.exec()).toBe(true);
            expect(objA.exec()).toBe(true);

            expect(ctxA.finalTime).toBe(5);   // starttime(0) + interval(5)*1
            expect(ctxB.finalTime).toBe(102); // starttime(100) + interval(2)*1
            expect(ctxA.array).not.toBe(ctxB.array);
        });
    });
});
