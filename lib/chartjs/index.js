// UMD ビルドは ES モジュールとして読み込むと globalThis.Chart に登録されるので、それを default export にする。
import "./chart.umd.min.js";

export default globalThis.Chart;
