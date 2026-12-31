// 原記事の「実測データcsv形式」を見出しごと UTF-8 の記事番号.csv に保存する。
// node tests/check-sia-csv.mjs 1000.csv 1001.csv （1001 は掲載順に3表をまとめる）
// 引用符やセル内改行を含まない原表専用。ネットワークアクセスやデータの変更は行わない。
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const { tables } = JSON.parse(readFileSync(new URL('./integration/fixtures/sia-measurements.json', import.meta.url), 'utf8'));
const files = process.argv.slice(2);
if (!files.length) throw new Error('照合する記事番号.csv を指定してください');

let checked = 0;
let mismatches = 0;
let levels = 0;
let singles = 0;
const articles = new Set();

for (const file of files) {
    const id = /^(\d+)\.csv$/i.exec(basename(file))?.[1];
    const group = tables.filter(t => t.source.endsWith('/blog-entry-' + id + '.html'));
    if (!group.length || articles.has(id)) throw new Error(file + ' は対象外または重複しています');
    articles.add(id);

    const blocks = [];
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
        if (!line.trim()) continue;
        if (line.includes('"')) throw new Error(file + ' は引用符なしの原文CSVを指定してください');
        const cells = line.split(',').map(s => s.normalize('NFKC').trim().toLowerCase());
        if (cells[0] === '項番') blocks.push({ header: cells, rows: [] });
        else if (blocks.length && /^\d+$/.test(cells[0])) blocks.at(-1).rows.push(cells);
        else throw new Error(file + ' に表以外の行が含まれています');
    }
    if (blocks.length !== group.length) throw new Error(file + ' の表の数が一致しません');

    for (const [index, table] of group.entries()) {
        const { header, rows } = blocks[index];
        if (rows.length !== table.rows.length) throw new Error(table.id + ' の行数が一致しません');
        const find = pattern => header.findIndex(title => pattern.test(title));
        const columns = {
            n: 0, baseLv: find(/^lv$/), lv: find(/^スキルlv$/),
            ref: find(/^通常攻撃|^ボルトlv1のダメージ$/),
            pow: find(/^pow$/), con: find(/^con$/), spl: find(/^spl$/),
            patk: find(/^p\.atk$/), smatk: find(/^s\.matk$/),
            dmg: find(/^実測ダメージ$/),
        };
        const single = find(/^実測ダメージ\(1hit(分)?\)$/);
        const total = columns.dmg;
        // 1014と1022はテストも1Hit単位。1011は合計値を検査する。
        if (table.hits === 1 && single >= 0) columns.dmg = single;
        for (const [i, expected] of table.rows.entries()) {
            const cells = rows[i];
            const where = table.id + ' 項番' + expected.n;
            function compare(key, source, fixture) {
                if (source === fixture) return;
                console.error(where, key, '原表', source, 'テスト', fixture);
                mismatches++;
            }
            for (const [key, col] of Object.entries(columns)) {
                const value = key === 'baseLv' ? table.baseLv : expected[key];
                if (value === undefined) continue;
                if (col < 0 || !cells[col]) throw new Error(where + ' の列がありません ' + key);
                let raw = Number(cells[col]);
                // プニティオの原表には習得上限5を超える表記がある。
                // 該当10件だけ、Lvと公式倍率の両方が既知の組ならLv1～5として照合する。
                const n = expected.n;
                if (id === '1017' && key === 'lv' && ((16 <= n && n <= 20) || (26 <= n && n <= 30))) {
                    const level = (n - 1) % 5 + 1;
                    compare('倍率に対応するLv', value, level);
                    const percent = cells[find(/^スキルlv毎の公式の倍率$/)];
                    compare('公式倍率', percent, [null, '5100%', '5800%', '6450%', '7150%', '7800%'][level]);
                    if (raw === level + 5) {
                        raw -= 5;
                        levels++;
                    }
                }
                compare(key, raw, value);
            }
            if (id === '1022') {
                compare('5Hit合計', Number(cells[total]), expected.dmg * 5);
                singles++;
            }
            checked++;
        }
    }
}
console.log(articles.size, '記事', checked, '行、プニティオのLv読み替え', levels,
    '行、デモリッションの合計照合', singles, '行、不一致', mismatches, '項目');
if (mismatches) process.exitCode = 1;
