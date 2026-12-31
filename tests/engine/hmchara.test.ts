import { describe, it, expect } from 'vitest';
import { IsUnconfirmedHP, IsUnconfirmedSP } from '@engine/chara/hmchara.js';
import { MIG_JOB_ID_DRUID, MIG_JOB_ID_KARNOS, MIG_JOB_ID_ALITEA } from '@engine/data/mig.job.dat.js';

describe('hmchara.js', () => {
    it('ドルイドとアリテアの仮テーブルは未確認扱いとし、カルノスには影響しない', () => {
        for (const [job, level] of [
            [MIG_JOB_ID_DRUID, 1], [MIG_JOB_ID_DRUID, 30], [MIG_JOB_ID_DRUID, 99],
            [MIG_JOB_ID_ALITEA, 200], [MIG_JOB_ID_ALITEA, 285],
        ]) {
            expect(IsUnconfirmedHP(job, level)).toBe(true);
            expect(IsUnconfirmedSP(job, level)).toBe(true);
        }
        expect(IsUnconfirmedHP(MIG_JOB_ID_KARNOS, 100)).toBe(false);
        expect(IsUnconfirmedSP(MIG_JOB_ID_KARNOS, 100)).toBe(false);
    });

    // JOB_ID_GILOTINCROSS = 47: HP/SP未確認レベル [186,187,188,189,191,193,195,196,197,198]
    // JOB_ID_NOVICE = 0: エントリなし（undefined）
    describe('IsUnconfirmedHP', () => {
        it('jobId が配列長以上なら true を返す', () => {
            expect(IsUnconfirmedHP(9999, 1)).toBe(true);
        });

        it('hpspArray[jobId] が配列でなければ false を返す', () => {
            expect(IsUnconfirmedHP(0, 50)).toBe(false);
        });

        it('level が HP 配列内にあれば true を返す', () => {
            expect(IsUnconfirmedHP(47, 186)).toBe(true);
        });

        it('level が HP 配列にない場合は false を返す', () => {
            expect(IsUnconfirmedHP(47, 1)).toBe(false);
        });
    });

    describe('IsUnconfirmedSP', () => {
        it('jobId が配列長以上なら true を返す', () => {
            expect(IsUnconfirmedSP(9999, 1)).toBe(true);
        });

        it('hpspArray[jobId] が配列でなければ false を返す', () => {
            expect(IsUnconfirmedSP(0, 10)).toBe(false);
        });

        it('level が SP 配列内にあれば true を返す', () => {
            expect(IsUnconfirmedSP(47, 186)).toBe(true);
        });

        it('level が SP 配列にない場合は false を返す', () => {
            expect(IsUnconfirmedSP(47, 1)).toBe(false);
        });
    });
});
