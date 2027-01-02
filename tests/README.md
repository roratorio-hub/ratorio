# ratorio テスト環境

## テストの実行

以下のコマンドはリポジトリのルートから実行する。

```bash
cd tests

pnpm test:run <テストファイル名>       # ユニットテスト（1ファイル指定）例: engine/hmjob
pnpm test:run                          # ユニットテスト（全件）
pnpm test:integration                  # インテグレーションテスト（Playwright）
```

## 変更前とのブラウザ比較

変更を加える前に `tests` で `node make-baseline.mjs` を実行すると、以後の
`pnpm test:integration` で変更前の画面項目と戦闘結果も比較できる。
既定の保存先は `tests/node_modules/.cache/split-baseline`。既存のディレクトリは
上書きしない。別の比較対象を使う場合は、環境変数 `SPLIT_BASELINE_DIR` に
比較先リポジトリのルートの絶対パスを指定する。

## 環境セットアップ

### 通常の環境（Windows / macOS / Linux ネイティブ）

```bash
cd tests
pnpm install
```

### Docker Desktop / WSL2 環境での注意

リポジトリが Windows ファイルシステム（9p マウント）上にある場合、
pnpm の virtual store もその上に置かれ、vitest のワーカープロセスが並列起動する際に
EIO (I/O error) が多発してテストが正常に実行できないことがある。

回避するには、virtual store を Linux ファイルシステム上に移す `.npmrc` を手動で作成する。
このファイルは `.gitignore` 対象のため、各環境で手動作成が必要。

```bash
# tests/.npmrc（環境に合わせてパスを変更する）
cd tests
echo 'virtual-store-dir=/home/vscode/.pnpm-store-ratorio' > .npmrc

# node_modules を作り直す
rm -rf node_modules
pnpm install
```

`/home/vscode` の部分は実際の Linux ホームディレクトリに合わせること。
設定後、`node_modules/vitest` が Linux fs 上のパスへのシンボリックリンクになっていれば成功。

```bash
ls -la node_modules/vitest
# → /home/vscode/.pnpm-store-ratorio/... へのシンボリックリンクであることを確認
```
