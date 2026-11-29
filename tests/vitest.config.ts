import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
    test: {
        environment: 'happy-dom',
        globals: true,
        include: ['engine/**/*.test.ts'],
        exclude: [
            'node_modules',
            'integration',
        ],
        coverage: {
            provider: 'v8',
            exclude: ['node_modules', '**/*.config.ts'],
        },
        execArgv: ['--max-old-space-size=8192'],
        // 2026-08-12: skill/ の職業ツリー再分割（43→77ファイル、plan:
        // roro-m-js-skill-https-rotool-gungho-jp-s-glittery-cupcake）で CSkillManager.js が
        // 属する循環依存グループ（global.js 等17ファイル）の初回 import が渡すファイル数が増え、
        // 全テスト並列実行時（esbuild transform のワーカー間競合）に beforeAll の
        // `await import(...)` がデフォルト10秒のhookTimeoutを超えることがある
        // （engine/CShadowEquipController.test.ts 等。単体実行や再実行では容易に間に合う＝
        // 循環自体がハングしているのではなく、cold transform の実時間コスト）。
        // 実測に基づき安全マージンとして倍にする。
        hookTimeout: 20000,
        // calcCoreFromModel() を呼ぶテストは、そのファイルの最初の1件に cold start（大型 dat.js の初回 import と
        // 計算エンジンの初期化）が乗る。単体実行でも数秒かかり、全スイート並列実行ではデフォルトの
        // 5000ms を超えることがある（2026-11: skill-adjust-2026-10-buffs.test.ts の先頭のテストが約6〜7秒）。
        // hookTimeout と同じ理由で、実測に基づいて余裕を持たせる。
        testTimeout: 20000,
    },
    resolve: {
        alias: [
            // Chart.js の CDN(https:) ESM import は Node/vitest では解決できないためスタブへ差し替える。
            // 実ブラウザ（calcx.html）と integration(Playwright) は本物の CDN をそのまま使う。
            {
                find: /^https:\/\/cdn\.jsdelivr\.net\/npm\/chart\.js@[\d.]+\/auto\/\+esm$/,
                replacement: path.resolve(__dirname, './helpers/chart-stub.js'),
            },
            { find: '@engine', replacement: path.resolve(__dirname, '../engine') },
            { find: '@helpers', replacement: path.resolve(__dirname, './helpers') },
            { find: '@types-engine', replacement: path.resolve(__dirname, './types') },
        ],
    },
});
