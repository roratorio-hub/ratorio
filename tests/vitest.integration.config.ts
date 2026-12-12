import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'node',
        globals: true,
        include: ['integration/**/*.test.ts', 'integration/**/*.test.js'],
        testTimeout: 60000,
        hookTimeout: 30000,
        // 各テストファイルが beforeAll で個別に Chromium を起動するため、並列数を抑えて
        // 同時起動数（CPU の奪い合い）を制限する。
        maxWorkers: 4,
    },
});
