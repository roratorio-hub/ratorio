/** parse-dat.mjs が読み取った表。keys と ids は出現順に対応する。 */
interface DatTable {
    keys: number[];
    ids: number[];
    positional: boolean;
    literal: boolean;
    mismatch: string[];
    assigns: number;
}

export function parseDat(source: string): {
    consts: Map<string, string>;
    tables: Map<string, DatTable>;
    unread: string[];
};
