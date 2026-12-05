# Chart.js（vendored）

出典: https://www.npmjs.com/package/chart.js
バージョン: 4.5.1（`dist/chart.umd.min.js` と `LICENSE.md` を無改変でコピー）

全チャートタイプ登録済みの UMD ビルド。`@kurkle/color` 0.3.2 を内包する（どちらも MIT）。
`index.js` はこのリポジトリで追加した ESM の入口で、`import Chart from ".../lib/chartjs/index.js"` で使う。

CDN から静的 import すると、取得に失敗しただけで計算機全体が起動しなくなるため同梱している。
ソースマップは同梱していない。

更新するときは同パッケージの新しい `dist/chart.umd.min.js` と `LICENSE.md` で丸ごと置き換える。
