// 名前で値を登録・参照するレジストリ（依存ゼロ）。直接 import すると循環する相手の参照に使う。
// 登録は register('X', value)、取得は get('X')。
// 実体は globalThis._ratorioReg（結合テストがページ内から直接参照する）。
if (!globalThis._ratorioReg) globalThis._ratorioReg = Object.create(null);
const _reg = globalThis._ratorioReg;
export function register(name, value) { _reg[name] = value; }
export function get(name) { return _reg[name]; }
