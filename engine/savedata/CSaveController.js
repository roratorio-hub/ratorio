import { CSaveDataConverter } from "./CSaveDataConverter.js";
import {
    initializeZstd, zstdCompressSync, zstdDecompressSync, base64ToUint8Array, uint8ArrayToBase64,
} from "./zstd-codec.js";
import { CSingletonMapper } from "./CSingletonMapper.js";
import { CMultiValueMapper } from "./CMultiValueMapper.js";
import { CSaveDataPropInfo } from "./CSaveDataPropInfo.js";
import { CSaveDataUnitTypeManager } from "./CSaveDataUnitTypeManager.js";
import { CSaveDataUnitParse } from "./CSaveDataUnitParse.js";
import { SAVE_DATA_UNIT_TYPE_SETTINGS } from "./CSaveDataUnit.js";
// === AUTO-GENERATED IMPORTS ===
import { CSaveDataManager } from "./CSaveDataManager.js";
import { calc } from "../battle/battlecalc.js";
import { n_B_KYOUKA } from "../monster/mobconfbuf.js";
import { n_B_IJYOU } from "../monster/mobconfdebuf.js";
import { GetJobName } from "../data/mig.job.h.js";
import { floorBigInt32 } from "../runtime/util.js";
import { g_Chart, rebuildHistoryPanel } from "../ui/calchistory.js";
// === END AUTO-GENERATED IMPORTS ===
// C-6: 共有 state 追加分
import {
         n_A_JOB,
} from "../runtime/roro-state.js";

// C-6: ro4 側共有 state（旧 battlecalc.js window 変数）
import {
         n_A_BaseLV,
} from "../runtime/ro4-state.js";


/**
 * 計算機メインコントローラクラス.
 */
export class CSaveController {

	/**
	 * ストレージタイプ（ローカルストレージ）.
	 */
	static get STORAGE_TYPE_LOCALSTORAGE () {
		return "localStorage";
	}

	/**
	 * ストレージデータ名（計算機設定）.
	 */
	static get STORAGE_NAME_SETTINGS () {
		return "RRTST";
	}

	/**
	 * ストレージデータ名（キャラクターデータ）.
	 */
	static get STORAGE_NAME_CHARA_DATA () {
		return "RRTCD";
	}

	/**
	 * ストレージデータデリミタ（データユニット）.
	 */
	static get STORAGE_DATA_DELIMITER_UNIT () {
		return ";";
	}

	/**
	 * ストレージデータデリミタ（データプロパティ）.
	 */
	static get STORAGE_DATA_DELIMITER_PROP () {
		return ",";
	}

	/**
	 * キャラクターデータの数.
	 */
	static get CHARA_DATA_COUNT () {
		return 500;
	}

	/**
	 * キャラクターデータの名前の文字列長.
	 */
	static get CHARA_DATA_NAME_LENGTH () {
		return 40;
	}

	/**
	 * キャラクターデータのデフォルト名.
	 */
	static get CHARA_DATA_NAME_DEFAULT () {
		return "No Data";
	}



	/**
	 * JSONを全面的に利用するフラグ.(URLが長大になるため現状では利用しない設定だが将来性のために必要)
	 */
	static bJSON = false;


	/**
	 * 計算機設定データユニット.
	 */
	static #settingDataUnit = null;

	/**
	 * キャラクターデータの配列.
	 */
	static #charaDataArray = (() => {
		const unitArray = [];
		for (let idx = 0; idx < CSaveController.CHARA_DATA_COUNT; idx++) {
			unitArray.push(["", ""]);
		}
		return unitArray;
	})();

	/**
	 * 現在の状況を扱っているセーブデータマネージャ.
	 */
	static #saveDataManagerCur = null;



	/**
	 * データテキストをサニタイジングする.
	 * @param {string} dataText データテキスト
	 * @returns サニタイズされたデータテキスト
	 */
	static sanitizeDataText (dataText) {
		const regDataText = /[^-_\.\~a-zA-Z0-9]/g;
		return dataText.replaceAll(regDataText, "");
	}



	/**
	 * セーブの名前をエンコードする.
	 * @param {string} saveName 入力された名前文字列
	 * @returns エンコードされた文字列
	 */
	static encodeSaveName (saveName) {

		// 名前が未設定の場合は、職業とレベルを設定する
		if (saveName.length == 0) {
			saveName = (GetJobName(n_A_JOB) + "(Lv" + n_A_BaseLV + ")");
		}

		// 文字単位で走査し、絵文字などのサロゲートペアを二重に保存しない。
		let nameEncoded = "";
		for (const character of saveName) {
			if (nameEncoded.length >= 4 * CSaveController.CHARA_DATA_NAME_LENGTH) break;
			nameEncoded += CSaveDataConverter.ConvertNtoSMIG(character.codePointAt(0), 4);
		}

		return nameEncoded;
	}

	/**
	 * セーブの名前をデコードする.
	 * @param {string} saveName エンコードされた名前文字列
	 * @returns デコードされた文字列
	 */
	static decodeSaveName (saveName) {

		const codePointArray = [];
		for (let idx = 0; idx < saveName.length; idx += 4) {

			// 該当文字部分をスライス
			const sliced = saveName.slice(idx, idx + 4);
			if (sliced.length != 4) {
				return "復元エラー";
			}

			// コードポイントにデコードして収集
			const codePoint = floorBigInt32(CSaveDataConverter.ConvertStoNMIG(sliced));
			// 以前の保存処理では、補助文字の直後に下位サロゲートがもう一度入っていた。
			const previous = codePointArray.at(-1);
			if (previous >= 0x10000 && codePoint === 0xdc00 + (previous & 0x3ff)) continue;
			codePointArray.push(codePoint);
		}

		// 復元して返す
		try {
			return String.fromCodePoint(...codePointArray);
		}
		catch (err) {
			return "復元エラー";
		}
	}

	/**
	 * キャラクター名を取得する.
	 * @param {int} index 取得するインデックス（０オリジン）
	 * @returns {string} キャラクター名
	 */
	static getDisplayName (index) {

		// ストレージデータ配列の範囲外の場合は、処理不可
		if ((index < 0) || (index >= this.#charaDataArray.length)) {
			return "";
		}

		const charaData = this.#charaDataArray[index];

		let charaName = "";
		if (charaData.length != 2) {
			charaName = CSaveController.CHARA_DATA_NAME_DEFAULT;
		}
		else if (charaData[0].length == 0) {
			charaName = CSaveController.CHARA_DATA_NAME_DEFAULT;
		}
		else {
			charaName = this.decodeSaveName(charaData[0]);
		}

		return ("No." + (index + 1) + ":" + charaName);
	}



	/**
	 * 計算機の設定を取得する.
	 * @param {string} propName プロパティ名
	 * @returns 指定のプロパティ:データがある場合、undefined:データがない場合
	 */
	static getSettingProp (propName) {
		return this.#settingDataUnit ? this.#settingDataUnit.getProp(propName) : undefined;
	}

	/**
	 * 計算機の設定を設定する.
	 * @param {string} propName プロパティ名
	 * @param {int} propValue プロパティ値
	 */
	static setSettingProp (propName, propValue) {

		if (!this.#settingDataUnit) {
			return;
		}

		this.#settingDataUnit.setProp(propName, propValue);

		// ローカルストレージへ保存
		this.SaveSettingToLocalStorageMIG();
	}

	/**
	 * 現在のデータを指定のインデックスにセーブする.
	 * @param {int} index セーブするインデックス（０オリジン）
	 * @param {string} charaName キャラクター名（空文字列可）
	 * @returns {string} セレクトボックス表示用キャラクター名
	 */
	static saveCharaData (index, charaName) {

		// ストレージデータ配列の範囲外の場合は、処理不可
		if ((index < 0) || (index >= this.#charaDataArray.length)) {
			return "";
		}

		// 名前と計算機データをエンコード
		const nameEncoded = this.encodeSaveName(charaName);
		const calcsEncoded = this.encodeToURL();

		if (!calcsEncoded) return "";
		return this.#writeCharaSlot(index, [nameEncoded, calcsEncoded]);
	}

	/**
	 * ブラウザの保存枠からセーブデータ文字列を取得する
	 * saveload-mig.js@OnClickClipboardSaveData() から呼び出されるデバッグ関数
	 * @param {*} index 
	 * @returns {string[2]} [セーブデータ名, セーブデータ文字列]
	 */
	static getSaveData (index) {
		// ストレージデータ配列の範囲外の場合は、処理不可
		if ((index < 0) || (index >= this.#charaDataArray.length)) {
			return "";
		}
		// 名前と計算機データを取得
		const charaData = this.#charaDataArray[index];
		const nameDecoded = this.decodeSaveName(charaData[0]);
		const dataURL = charaData[1];
		return [nameDecoded, dataURL];
	}


	/**
	 * 指定のインデックスからロードする.
	 * @param {int} index ロードするインデックス（０オリジン）
	 * @returns {string} キャラクター名
	 */
	static loadCharaData (index) {

		// ストレージデータ配列の範囲外の場合は、処理不可
		if ((index < 0) || (index >= this.#charaDataArray.length)) {
			return "";
		}

		// 名前と計算機データを取得
		const charaData = this.#charaDataArray[index];
		const nameDecoded = this.decodeSaveName(charaData[0]);
		const dataURL = charaData[1];

		// データがない場合は処理しない
		if (dataURL.length == 0) {
			return "";
		}

		// 計算機データの読み込み
		CSaveController.loadFromURL(dataURL);

		return nameDecoded;
	}

	/**
	 * 指定のインデックスを削除する.
	 * @param {int} index 削除するインデックス（０オリジン）
	 * @returns {string} セレクトボックス表示用キャラクター名
	 */
	static deleteCharaData (index) {

		// ストレージデータ配列の範囲外の場合は、処理不可
		if ((index < 0) || (index >= this.#charaDataArray.length)) {
			return "";
		}

		return this.#writeCharaSlot(index, ["", ""]);
	}

	/**
	 * URLへデータを出力する.
	 * @returns {string} データURL文字列（クエリ部分のみ）
	 */
	static encodeToURL (Chart = false) {
		try {
			calc();
			if (!CSaveController.#saveDataManagerCur){
				CSaveController.#saveDataManagerCur = new CSaveDataManager();
			}

			let baseData;
			if (CSaveController.bJSON) {
				// basedata をシリアライズ
				baseData = CSaveController.#saveDataManagerCur.encodeToJSON();
			}
			else {
				baseData = CSaveController.#saveDataManagerCur.encodeToURL();
				baseData = CSaveDataConverter.CompressDataTextMIG(baseData);
			}

			// chartdata をシリアライズ
			let chartData = null;
			const hasClipData = g_Chart != null && g_Chart.data?.datasets?.[0]?.data?.length > 0;
			if (hasClipData && Chart !== false) {
				if (confirm("【重要】クリップデータを保存しますか？")) {
					chartData = this.#serializeChartData(g_Chart);
					if (chartData.length > 4000) {
						if (!confirm("【重要】URLが長くなりアドレスバーから読み込めない恐れがあります。\n\nURL入力ボタンからなら読み込めます。このままクリップデータを保存しますか？")) {
							chartData = null;
						}
					}
				}
			}

			// 1度だけ JSON 化
			const dataObj = {
				base: baseData,
				chart: chartData
			};

			const jsonString = JSON.stringify(dataObj);
			const inputBytes = this.stringToByteArray(jsonString);

			const compressed = zstdCompressSync(inputBytes);
			const base64String = uint8ArrayToBase64(compressed);
			return `dx${base64String}`;

		} catch (ex) {
			console.error('[encodeToURL]', ex);
			return "";
		}
	}

	static stringToByteArray(str) {
		// TextEncoder を使用して UTF-8 エンコーディング（制御文字対応）
		if (typeof TextEncoder !== 'undefined') {
			return new TextEncoder().encode(str);
		}

		// フォールバック: 従来の方法
		var array = new (window.Uint8Array !== void 0 ? Uint8Array : Array)(str.length);
		var i;
		var il;

		for (i = 0, il = str.length; i < il; ++i) {
			array[i] = str.charCodeAt(i) & 0xff;
		}

		return array;
	}


	/**
	 * チャートデータをシリアライズする（循環参照対策済み）.
	 * @param {Object} chartData チャートデータオブジェクト
	 * @returns {string|null} JSON 文字列、またはシリアライズ失敗時は null
	 */
	static #serializeChartData (chartData) {
		try {
			// WeakSet を使用して訪問済みオブジェクトを追跡
			const visited = new WeakSet();

			// オブジェクトをシリアライズ可能な形式に変換
			const sanitizeValue = (value, depth = 0) => {
				// 深さ制限（無限ループ防止）
				if (depth > 20) {
					return undefined;
				}

				// null は通す
				if (value === null) {
					return null;
				}

				// 基本型
				const valueType = typeof value;
				if (valueType === 'string' || valueType === 'number' || valueType === 'boolean') {
					return value;
				}

				// BigInt → 文字列
				if (valueType === 'bigint') {
					return value.toString();
				}

				// 関数、シンボル、undefined はスキップ
				if (valueType === 'function' || valueType === 'symbol' || valueType === 'undefined') {
					return undefined;
				}

				// オブジェクト型
				if (valueType === 'object') {
					// 循環参照チェック
					if (visited.has(value)) {
						return undefined;
					}
					visited.add(value);

					// DOM ノード、Window オブジェクトはスキップ
					if (
						value instanceof Node ||
						value instanceof HTMLElement ||
						value instanceof Window ||
						value instanceof HTMLCollection ||
						value instanceof NodeList
					) {
						return undefined;
					}

					// Date → ISO 文字列
					if (value instanceof Date) {
						return value.toISOString();
					}

					// Set → Array
					if (value instanceof Set) {
						try {
							return Array.from(value).map(v => sanitizeValue(v, depth + 1));
						} catch (e) {
							return undefined;
						}
					}

					// Map → Object（値も再帰的に処理）
					if (value instanceof Map) {
						const obj = {};
						try {
							value.forEach((v, k) => {
								const sanitizedValue = sanitizeValue(v, depth + 1);
								if (sanitizedValue !== undefined) {
									obj[String(k)] = sanitizedValue;
								}
							});
						} catch (e) {
							// Map の処理に失敗した場合
							return undefined;
						}
						return obj;
					}

					// 通常のオブジェクト → キーと値を再帰的に処理
					if (value.constructor === Object || value.constructor === undefined) {
						const obj = {};
						try {
							for (const key in value) {
								if (Object.prototype.hasOwnProperty.call(value, key)) {
									const sanitizedValue = sanitizeValue(value[key], depth + 1);
									if (sanitizedValue !== undefined) {
										obj[key] = sanitizedValue;
									}
								}
							}
						} catch (e) {
							// オブジェクトのプロパティアクセスに失敗
							return undefined;
						}
						return obj;
					}

					// その他のオブジェクト型（クラスインスタンス等）
					try {
						const obj = {};
						for (const key in value) {
							try {
								const sanitizedValue = sanitizeValue(value[key], depth + 1);
								if (sanitizedValue !== undefined) {
									obj[key] = sanitizedValue;
								}
							} catch (e) {
								// キーのアクセスに失敗したら次へ
								continue;
							}
						}
						return obj;
					} catch (e) {
						return undefined;
					}
				}

				return value;
			};

			// データをサニタイズしてから JSON.stringify
			if (CSaveController.bJSON) {
				const sanitized = sanitizeValue(chartData);
				const jsonData = JSON.stringify(sanitized);
				return jsonData;
			}
			else {
				// ほしいのはChartのdataだけなので、そこだけJSONにする
				return JSON.stringify(g_Chart.data);
			}
		} catch (error) {
			console.warn("チャートデータのシリアライズに失敗しました:", error);
			// フォールバック: 空のオブジェクトを返す
			return JSON.stringify({});
		}
	}


	/**
	 * 復元されたチャートデータを canvas に再描画する.
	 * @param {*} restored パース済みのチャートデータ（bJSON時はg_Chart相当のオブジェクト全体、
	 *   非bJSON時は chart.data のみを持つ { data: ... }）
	 */
	static #restoreChartDisplay (restored) {

		if (!restored || typeof restored !== 'object') {
			console.log("[Chart] restored chart data is not a valid object, type:", typeof restored);
			return;
		}

		// 復元データから必要な情報を抽出
		let chartDataObj = null;

		// Chart.js の構造に対応
		if (restored.config && restored.config._config) {
			// Chart.js インスタンスの構造
			chartDataObj = this.#normalizeChartData(restored.config._config.data);
		} else if (restored.type && restored.data) {
			// シンプルな config オブジェクト
			chartDataObj = this.#normalizeChartData(restored.data);
		} else if (restored.data) {
			// データのみの場合
			chartDataObj = this.#normalizeChartData(restored.data);
		}

		if (!chartDataObj) {
			console.warn("[Chart] no data found in restored chart data, keys:", Object.keys(restored));
			return;
		}

		// サニタイズ: Chart.js に渡す前に関数・DOM等を取り除く
		const sanitizeForChart = (obj, depth = 0) => {
			if (depth > 10 || obj == null) return obj;
			if (typeof obj === 'function') return undefined;
			if (typeof obj !== 'object') return obj;
			if (obj instanceof Node || obj instanceof Window) return undefined;
			if (Array.isArray(obj)) {
				return obj.map(v => sanitizeForChart(v, depth + 1)).filter(v => v !== undefined);
			}
			const out = {};
			for (const k in obj) {
				if (!Object.prototype.hasOwnProperty.call(obj, k)) continue;
				const v = obj[k];
				// skip functions
				if (typeof v === 'function') {
					continue;
				}
				// remove DOM
				if (v && (v instanceof Node || v.canvas)) {
					continue;
				}
				// convert BigInt to string
				if (typeof v === 'bigint') {
					out[k] = v.toString();
					continue;
				}
				// numeric-ish strings or numbers: keep as number where appropriate
				if (k === 'data' && Array.isArray(v)) {
					out[k] = v.map(item => {
						if (typeof item === 'bigint') return Number(item);
						if (typeof item === 'string' && /^\d+$/.test(item)) return Number(item);
						return item;
					});
					continue;
				}
				// color-related values: stringify
				if (/(color|background|border|fill|font)/i.test(k)) {
					try { out[k] = String(v); } catch (e) { continue; }
					continue;
				}
				const sanitized = sanitizeForChart(v, depth + 1);
				if (sanitized !== undefined) out[k] = sanitized;
			}
			return out;
		};

		chartDataObj = sanitizeForChart(chartDataObj);

		// パネルを復元データで作り直す
		rebuildHistoryPanel(chartDataObj);
	}


	/**
	 * シリアライズされたチャートデータを正規化する.
	 * オブジェクト形式の配列を Array 形式に変換.
	 * @param {Object} data シリアライズされたデータ
	 * @returns {Object} 正規化されたデータ
	 */
	static #normalizeChartData (data) {
		if (!data || typeof data !== 'object') {
			return data;
		}

		const normalized = { ...data };

		// labels をオブジェクトから配列に変換
		if (normalized.labels && typeof normalized.labels === 'object' && !Array.isArray(normalized.labels)) {
			normalized.labels = Object.values(normalized.labels);
		}

		// datasets をオブジェクトから配列に変換
		if (normalized.datasets && typeof normalized.datasets === 'object' && !Array.isArray(normalized.datasets)) {
			normalized.datasets = Object.values(normalized.datasets);

			// 各 dataset の中の配列形式のプロパティも正規化
			normalized.datasets = normalized.datasets.map(dataset => {
				const normalizedDataset = { ...dataset };

				// data が object の場合は Array に変換
				if (normalizedDataset.data && typeof normalizedDataset.data === 'object' && !Array.isArray(normalizedDataset.data)) {
					normalizedDataset.data = Object.values(normalizedDataset.data);
				}

				// metadata が object の場合は Array に変換
				if (normalizedDataset.metadata && typeof normalizedDataset.metadata === 'object' && !Array.isArray(normalizedDataset.metadata)) {
					normalizedDataset.metadata = Object.values(normalizedDataset.metadata);
				}

				return normalizedDataset;
			});
		}

		return normalized;
	}


	/** 圧縮形式の外枠だけを読み取る。全件インポートの確認時には画面に反映しない。 */
	static #decodeCompressedData(query) {
		const bytes = zstdDecompressSync(base64ToUint8Array(query.slice(2)));
		const data = JSON.parse(new TextDecoder().decode(bytes));
		if (typeof data?.base !== "string" || !data.base) {
			throw new Error("セーブデータの本体がありません。");
		}
		return data;
	}

	/**
	 * URLからデータを読み込む.
	 * @param {string} urlText データURL文字列（クエリ部分のみ）
	 */
	static loadFromURL (urlText) {

		if(urlText.startsWith('dx')){
			const { base: baseData, chart: chartData } = this.#decodeCompressedData(urlText);

			if (CSaveController.bJSON) {
				let parsedData;
				try {
					parsedData = JSON.parse(baseData);
				} catch (e) {
					console.warn('[loadFromURL] failed to JSON.parse basedata', e);
					parsedData = [];
				}

				const restoredUnitArray = [];
				const pdlen = Array.isArray(parsedData) ? parsedData.length : 0;
				for (let pidx = 0; pidx < pdlen; pidx++) {
					const unit = parsedData[pidx];
					const restoredParsedMap = new CMultiValueMapper();
					try {
						Object.entries(unit.parsedMap).forEach(([key, value]) => {
							const restoredValue = (typeof value === 'string' && /^\d+$/.test(value)) ? BigInt(value) : value;
							restoredParsedMap.add(key, restoredValue);
						});
					} catch (e) {
						try {
							for (const k in unit.parsedMap) {
								const v = unit.parsedMap[k];
								const restoredValue = (typeof v === 'string' && /^\d+$/.test(v)) ? BigInt(v) : v;
								restoredParsedMap.add(k, restoredValue);
							}
						} catch (ee) {}
					}

					const restoredPropInfoMap = new CSingletonMapper();
					try {
						Object.entries(unit.propInfoMap).forEach(([key, value]) => {
							const propInfo = new CSaveDataPropInfo(value.name, value.bits);
							restoredPropInfoMap.set(key, propInfo);
						});
					} catch (e) {
						try {
							for (const k in unit.propInfoMap) {
								const v = unit.propInfoMap[k];
								const propInfo = new CSaveDataPropInfo(v.name, v.bits);
								restoredPropInfoMap.set(k, propInfo);
							}
						} catch (ee) {}
					}

					restoredUnitArray.push({ parsedMap: restoredParsedMap, propInfoMap: restoredPropInfoMap });
				}
				const mgr = new CSaveDataManager();
				mgr.restoreFromParsedData(restoredUnitArray);
				CSaveController.setSaveDataManagerCur(mgr);

			}
			else {

				// サニタイジング
				let dataText = this.sanitizeDataText(baseData);

				// ゼロ値圧縮の展開
				dataText = CSaveDataConverter.ExtractDataTextMIG(dataText);

				// セーブデータ読み込み
				const saveDataManagerNew = new CSaveDataManager();
				saveDataManagerNew.parseDataText(dataText);
				// 旧形式から移行した場合には、全体のコンパクションが必要なので
				saveDataManagerNew.doCompaction();

				// メンバ変数を置き換え
				CSaveController.#saveDataManagerCur = saveDataManagerNew;

			}

			// モンスター状態異常等のクリア
			// 職業変更など引き継ぎたいケースもあるので、ロード処理のここでクリアする
			if (Array.isArray(n_B_KYOUKA)) {
				n_B_KYOUKA.fill(0);
			}
			if (Array.isArray(n_B_IJYOU)) {
				n_B_IJYOU.fill(0);
			}

			// データ復元
			CSaveController.#saveDataManagerCur.applyDataToControls();

			// 再計算
			calc();

			// 検索可能ドロップダウンリストのロード
			LoadTomSelect();



			// chartdata があれば復元
			if (chartData && chartData.length > 1) {
				let restored;
				if (CSaveController.bJSON) {
					restored = JSON.parse(chartData, (key, value) => {
						if (typeof value === 'string' && /^\d+$/.test(value)) {
							// leave numeric-looking strings as-is (no BigInt conversion here)
						}
						return value;
					});
				}
				else {
					// Chartのデータはchart.dataのみに絞っているのでこれだけでよい
					restored = { data: JSON.parse(chartData) };
				}
				// チャートの復元
				CSaveController.#restoreChartDisplay(restored);
			}

		} else {

			// サニタイジング
			let dataText = this.sanitizeDataText(urlText);

			// ゼロ値圧縮の展開
			dataText = CSaveDataConverter.ExtractDataTextMIG(dataText);

			// モンスター状態異常等のクリア
			// 職業変更など引き継ぎたいケースもあるので、ロード処理のここでクリアする
			if (Array.isArray(n_B_KYOUKA)) {
				n_B_KYOUKA.fill(0);
			}
			if (Array.isArray(n_B_IJYOU)) {
				n_B_IJYOU.fill(0);
			}

			// セーブデータ読み込み
			const saveDataManagerNew = new CSaveDataManager();
			saveDataManagerNew.parseDataText(dataText);
			// 旧形式から移行した場合には、全体のコンパクションが必要なので
			saveDataManagerNew.doCompaction();

			// データ復元
			saveDataManagerNew.applyDataToControls();

			// メンバ変数を置き換え
			CSaveController.#saveDataManagerCur = saveDataManagerNew;

			// 再計算
			calc();

			// 検索可能ドロップダウンリストのロード
			LoadTomSelect();
		}
	}



	/**
	 * ブラウザのローカルストレージが使用可能かを判定する.
	 * （MDN参照：https://developer.mozilla.org/ja/docs/Web/API/Web_Storage_API/Using_the_Web_Storage_API#localstorage_%E3%81%AE%E6%A9%9F%E8%83%BD%E6%A4%9C%E5%87%BA）
	 * @param {string} type ストレージタイプ（"localStorage" or "sessionStorage"）
	 * @returns true:使用可能、false:使用不可
	 */
	static isAvailableBrowserStorage (type) {

		try {

			const storage = window[type];

			const x = '__storage_test__';
			storage.setItem(x, x);
			storage.removeItem(x);

			return true;
		}
		catch (e) {
			return false;
		}
	}

	/**
	 * ローカルストレージから計算機設定を読み込む.
	 */
	static LoadSettingFromLocalStorageMIG () {

		let rrtstAll;
		try {
			rrtstAll = localStorage.getItem(CSaveController.STORAGE_NAME_SETTINGS);
		} catch {
			// 保存が許可されていなくても既定設定で計算できるようにする。
		}

		// ローカルストレージが空の場合は初期化する
		if (!rrtstAll) {
			this.#settingDataUnit = new (CSaveDataUnitTypeManager.getUnitClass(SAVE_DATA_UNIT_TYPE_SETTINGS))();
			this.#settingDataUnit.SetUpAsDefault();
			return;
		}

		// サニタイジング
		const rrtst = this.sanitizeDataText(rrtstAll);

		// パース
		const parser = new CSaveDataUnitParse();
		parser.parse(rrtst, 0);

		this.#settingDataUnit = parser.saveDataUnitArray[0];
	}

	/**
	 * ローカルストレージへ計算機設定を保存する.
	 * @returns true:成功、false:失敗
	 */
	static SaveSettingToLocalStorageMIG () {

		// 計算機設定データを保存
		if (!this.#settingDataUnit) {
			return false;
		}

		const [dataText, indexOffset] = this.#settingDataUnit.encodeToURL("", 0);
		try {
			localStorage.setItem(CSaveController.STORAGE_NAME_SETTINGS, dataText);
		}
		catch (err) {
			return false;
		}

		return true;
	}

	/**
	 * ローカルストレージからデータを読み込む.
	 * @returns （なし）
	 */
	static LoadFromLocalStorageMIG () {

		// 容量が上限に達していても読み込みはできるので、テスト書き込みは行わない。
		let rrtcdAll;
		try {
			rrtcdAll = localStorage.getItem(CSaveController.STORAGE_NAME_CHARA_DATA);
		} catch {
			return;
		}
		const rrtcdArray = (rrtcdAll ? rrtcdAll.split(CSaveController.STORAGE_DATA_DELIMITER_UNIT) : []);

		// データを補正し、余白をトリム
		for (let idx = 0; idx < this.#charaDataArray.length; idx++) {

			// ストレージから読み取ったデータがない場合、処理しない
			if (idx >= rrtcdArray.length) {
				break;
			}
			if (rrtcdArray[idx] == null) {
				continue;
			}

			// データがある場合、名前データとセーブデータを分離する
			const splitted = rrtcdArray[idx].split(CSaveController.STORAGE_DATA_DELIMITER_PROP);

			// データがおかしい場合は、次へ
			if (splitted.length != 2) {
				continue;
			}

			// データ保持
			let nameData = splitted[0];
			let saveData = splitted[1];

			// サニタイジング
			nameData = this.sanitizeDataText(nameData);
			saveData = this.sanitizeDataText(saveData);

			// 配列データとして追加して、次へ
			this.#charaDataArray[idx] = [nameData, saveData];
		}
	}

	/**
	 * 他のタブで更新した別枠を巻き戻さず、保存に成功した場合だけ画面側のデータを更新する。
	 * @returns {string} 表示名。書き込み失敗または同じ枠の競合時は空文字。
	 */
	static #writeCharaSlot (index, next) {
		const key = this.STORAGE_NAME_CHARA_DATA;
		const separator = this.STORAGE_DATA_DELIMITER_PROP;
		try {
			const stored = localStorage.getItem(key);
			const slots = stored ? stored.split(this.STORAGE_DATA_DELIMITER_UNIT) : [];
			// 同じ枠の内容が読み込み時から変わっていたら、未確認の上書き・削除を防ぐ。
			if ((slots[index] ?? separator) !== this.#charaDataArray[index].join(separator)) {
				return "";
			}
			while (slots.length <= index) slots.push(separator);
			slots[index] = next.join(separator);
			// 途中の空き枠は位置を維持する。全件削除時もバックアップ用に空の1枠を残す。
			while (slots.length > 1 && slots.at(-1) === separator) slots.pop();
			localStorage.setItem(key, slots.join(this.STORAGE_DATA_DELIMITER_UNIT));
		} catch {
			return "";
		}
		this.#charaDataArray[index] = next;
		return this.getDisplayName(index);
	}


	static getSaveDataManagerCur() {
		if (!CSaveController.#saveDataManagerCur){
			CSaveController.#saveDataManagerCur = new CSaveDataManager();
		}
		return this.#saveDataManagerCur;
	}

	static setSaveDataManagerCur(manager) {
		this.#saveDataManagerCur = manager;
	}

	/**
	 * ローカルストレージに保存されている全セーブデータをテキストファイルにエクスポートする
	 * @returns 
	 */
	static exportAllCharaData() {
		let dataText;
		try {
			dataText = localStorage.getItem(this.STORAGE_NAME_CHARA_DATA);
		} catch {
			alert("セーブデータを読み取れません。ブラウザの保存設定を確認してください。");
			return;
		}
		if(dataText){
			const saveData = new Blob([`#ratoriohub-savedata#\n${dataText}`], {type:"text/plain"});
			const a = document.createElement("a");
			const url = URL.createObjectURL(saveData);
			a.href = url;
			a.download = "ratoriohub.txt";
			a.click();
			setTimeout(() => URL.revokeObjectURL(url), 0);
		}
	}

	/**
	 * テキストファイルに保存された全セーブデータをローカルストレージにインポートする
	 * @returns 
	 */
	static importAllCharaData() {
		const input = document.createElement("input");
		input.type = "file";
		input.onchange = async () => {
			const file = input.files[0];
			if (!file) return;
			let data;
			try {
				data = this.#readBackup(await file.text());
			} catch {
				alert("ファイルを読み取れませんでした。保存中のデータは変更していません。");
				return;
			}
			if (!data) {
				alert("指定されたセーブデータファイルが不正です。読み込めません。");
				return;
			}
			if (!confirm("【重要】ブラウザに保存されているROラトリオHUBの全てのセーブデータが、選択したファイルの内容で上書きされます。\n\nこの操作は元に戻すことができません。本当に読み込みますか？")) return;
			try {
				localStorage.setItem(this.STORAGE_NAME_CHARA_DATA, data);
			} catch {
				alert("インポートに失敗しました。保存先の空き容量とブラウザの保存設定を確認してください。");
				return;
			}
			location.reload();
		};
		input.click();
	}

	/** ファイルのヘッダと各保存枠の形式を確認する。旧版の少ない枠数も受け付ける。 */
	static #readBackup(text) {
		const [header, data, ...extra] = text.split(/\r?\n/);
		if (header !== "#ratoriohub-savedata#" || !data || extra.some(line => line !== "")) return null;
		const slots = data.split(this.STORAGE_DATA_DELIMITER_UNIT);
		if (slots.length > this.CHARA_DATA_COUNT) return null;
		for (const slot of slots) {
			if (slot === this.STORAGE_DATA_DELIMITER_PROP) continue;
			const [name, query, tail] = slot.split(this.STORAGE_DATA_DELIMITER_PROP);
			if (!name || !query || tail !== undefined || name.length % 4 !== 0
				|| name.length > this.CHARA_DATA_NAME_LENGTH * 4
				|| !/^[a-zA-Z0-9_-]+$/.test(name) || this.sanitizeDataText(query) !== query) return null;
			if (query.startsWith("dx")) this.#decodeCompressedData(query);
		}
		return data;
	}

}

import { register } from "../runtime/engine-registry.js";
register('CSaveController', CSaveController);

