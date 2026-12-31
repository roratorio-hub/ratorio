interface ParsedTable {
    ids: number[];
    keys: number[];
    positional: boolean;
    literal: boolean;
    mismatch: string[];
    assigns: number;
}

export function parseDat(source: string): {
    consts: Map<string, string>;
    tables: Map<string, ParsedTable>;
    unread: string[];
};
