// #1351 ドルイドの暫定基礎値。全レベルで情報募集中の表示を維持する。
// https://docs.google.com/spreadsheets/d/1MCG4gsiYtS3qwKS0JiEVFzETcP6AK57VOg63VfI99EY/edit#gid=0
// [BaseLv, HP, SP]。Vit・Intと、右側の表ではジョンダ支援20%も除いた値。
// Lv89 のHPは報告Vit3とJob55の補正(+3)が整合しないため推定扱い。
const base = [
    [9, 112, 37],
    [10, 125, 40],
    [11, 138, 43],
    [12, 151, 46],
    [13, 166, 49],
    [14, 182, 51],
    [15, 198, 54],
    [16, 214, 57],
    [17, 232, 60],
    [18, 251, 63],
    [19, 270, 66],
    [20, 289, 69],
    [21, 310, 73],
    [22, 332, 76],
    [23, 354, 80],
    [24, 376, 84],
    [25, 400, 88],
    [26, 425, 92],
    [27, 449, 96],
    [28, 475, 100],
    [29, 501, 103],
    [30, 529, 107],
    [74, 2460, 323],
    [84, 3098, 387],
    [89, null, 426],
    [93, 3736, 456],
    [98, 4117, 495],
    [99, 4195, 502],
];

// 未報告の間を近隣の測定点を通る二次曲線で補間する。Lv1～8のみ外挿。
// サーバーの成長式は未確定。追加報告があれば測定点を優先する。
function estimate(level, column, levels) {
    const sum = levels.reduce((total, x) => {
        let term = base.find(row => row[0] === x)[column];
        for (const y of levels) {
            if (x !== y) term *= (level - y) / (x - y);
        }
        return total + term;
    }, 0);
    return Math.round(sum);
}

function hp(level) {
    if (level < 9) return estimate(level, 1, [9, 30, 74]);
    if (level < 74) return estimate(level, 1, [30, 74, 84]);
    if (level < 93) return estimate(level, 1, [74, 84, 93]);
    return estimate(level, 1, [84, 93, 98]);
}

function sp(level) {
    if (level < 9) return estimate(level, 2, [9, 10]);
    if (level < 74) return estimate(level, 2, [30, 74, 84]);
    if (level < 84) return estimate(level, 2, [74, 84, 93]);
    if (level < 89) return estimate(level, 2, [84, 89, 93]);
    if (level < 93) return estimate(level, 2, [89, 93, 98]);
    return estimate(level, 2, [93, 98, 99]);
}

function buildTable(column, fallback) {
    const reported = new Map(base.map(row => [row[0], row[column]]));
    return Array.from({ length: 99 }, (_, i) => reported.get(i + 1) ?? fallback(i + 1));
}

export const druidBaseHp = buildTable(1, hp);
export const druidBaseSp = buildTable(2, sp);
