// Chart.js の最小スタブ。
// calchistory.js が import する lib/chartjs/index.js を、vitest.config.ts の alias で本スタブに差し替える。
//
// 単体テストでは calchistory.js の DOM 構築は実際には走らない（テスト側が calcx.html
// 相当の DOM を用意しないため各要素参照が null になり早期 return する）ため、
// import が解決でき new Chart() / Chart.getChart() が最低限のシグネチャを満たせば十分。
export default class Chart {
    static instances = {};
    static getChart() { return null; }
    constructor() {}
    destroy() {}
    update() {}
}
