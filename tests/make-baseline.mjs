#!/usr/bin/env node
/**
 * 巨大ファイル分割（foot.js/head.js）の before/after 差分ハーネス用ベースラインを作る。
 *
 * 現在のツリーを丸ごとコピーする（git のブランチ操作は禁止事項のため、
 * 「ただのディレクトリコピー」でベースラインを用意する。参照:
 * .claude/context/remaining-work.md「残作業 1」/ 作業計画のPhase 0）。
 *
 * 分割作業に着手する前に一度だけ実行する。
 * split-regression.test.ts はここで作ったディレクトリと現在のツリーを
 * 2つの静的サーバーで配信し、同一URL・同一操作列の結果を突き合わせる。
 *
 * 実行: node make-baseline.mjs [出力先ディレクトリ]
 *   省略時は $SPLIT_BASELINE_DIR（未設定ならtests/node_modules/.cache/split-baseline）を使う。
 */
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const PROJECT_ROOT = join(__dirname, '..'); // tests/.. = ratorio/

// split-regression.test.ts と定義を揃えてある（どちらか一方だけ変えないこと）。
const DEFAULT_BASELINE_DIR = join(PROJECT_ROOT, 'tests/node_modules/.cache/split-baseline');

const dest = resolve(process.argv[2] ?? process.env.SPLIT_BASELINE_DIR ?? DEFAULT_BASELINE_DIR);

// 静的配信に不要なディレクトリと git 管理データを除外する。
// calcx.html が実際に読むファイルだけを持てば十分。
const EXCLUDES = new Set([
    '.git', 'node_modules', '_draft', '解析メモ',
    'tests', 'util', '.circleci', '.github', '.vscode',
]);

// 出力先の取り違えによるデータ消失を防ぐため、既存ディレクトリは上書きしない。
mkdirSync(dirname(dest), { recursive: true });
mkdirSync(dest);
console.log(`ベースライン作成: ${PROJECT_ROOT} → ${dest}`);
for (const entry of readdirSync(PROJECT_ROOT)) {
    if (EXCLUDES.has(entry)) continue;
    cpSync(join(PROJECT_ROOT, entry), join(dest, entry), { recursive: true });
}
console.log('完了。split-regression.test.ts は SPLIT_BASELINE_DIR（未設定ならこの既定パス）を参照する。');
