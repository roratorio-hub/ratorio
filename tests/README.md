# ratorio テスト環境

## 保存枠のロード時間を測る

Node.js 22.18 以降で、下記のセットアップ後に `tests` から実行します。

```bash
pnpm exec playwright install chromium --only-shell
node measure-save-load.mjs                 # 現在の作業ツリーで3周
node measure-save-load.mjs .. 1 3          # 全項目の自動再計算を有効にして1周
node measure-save-load.mjs ../../別のツリー 3 0
```

第1引数は比較したいリポジトリのルート、第2引数は周回数、第3引数は自動再計算の設定値です。
一時ブラウザで `sample-savedata-new.md` の保存枠を順に切り替え、ロードボタン押下から処理中表示の解除までを測ります。
起動、最初の1回、再出力の照合時間は含みません。再保存したURLのデータが元と異なる場合は停止します。
比較時には別のテストを同時に走らせず、同じPC・同じ設定で測定してください。

## テストの実行

```bash
cd ratorio/tests

pnpm test:run <テストファイル名>       # ユニットテスト（1ファイル指定）例: engine/hmjob
pnpm test:run                          # ユニットテスト（全件）
pnpm test:integration                  # インテグレーションテスト（Playwright）
```

## 環境セットアップ

### 通常の環境（Windows / macOS / Linux ネイティブ）

```bash
cd ratorio/tests
pnpm install
```

### Docker Desktop / WSL2 環境での注意

`/workspace` が Windows ファイルシステム（9p マウント）上にある場合、
pnpm の virtual store もその上に置かれ、vitest のワーカープロセスが並列起動する際に
EIO (I/O error) が多発してテストが正常に実行できないことがある。

回避するには、virtual store を Linux ファイルシステム上に移す `.npmrc` を手動で作成する。
このファイルは `.gitignore` 対象のため、各環境で手動作成が必要。

```bash
# tests/.npmrc（環境に合わせてパスを変更する）
echo 'virtual-store-dir=/home/vscode/.pnpm-store-ratorio' > /workspace/ratorio/tests/.npmrc

# node_modules を作り直す
rm -rf /workspace/ratorio/tests/node_modules
cd /workspace/ratorio/tests && pnpm install
```

`/home/vscode` の部分は実際の Linux ホームディレクトリに合わせること。
設定後、`node_modules/vitest` が Linux fs 上のパスへのシンボリックリンクになっていれば成功。

```bash
ls -la /workspace/ratorio/tests/node_modules/vitest
# → /home/vscode/.pnpm-store-ratorio/... へのシンボリックリンクであることを確認
```
