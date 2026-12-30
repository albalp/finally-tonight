export const MAX_WATCHLIST_CSV_BYTES = 2 * 1024 * 1024;
export const MAX_WATCHLIST_ROWS = 1000;

export interface WatchlistCsvEntry {
  title: string;
  year: number | undefined;
  uri: string;
}

export interface WatchlistCsvParseResult {
  entries: WatchlistCsvEntry[];
  totalRows: number;
  duplicates: number;
  invalidRows: number;
}

export class WatchlistCsvValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WatchlistCsvValidationError";
  }
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let fieldStarted = false;

  const finishField = () => {
    row.push(field);
    field = "";
    fieldStarted = false;
  };

  const finishRow = () => {
    finishField();
    rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"' && !fieldStarted) {
      inQuotes = true;
      fieldStarted = true;
      continue;
    }

    if (char === ",") {
      finishField();
      continue;
    }

    if (char === "\n" || char === "\r") {
      finishRow();
      if (char === "\r" && text[i + 1] === "\n") i++;
      continue;
    }

    field += char;
    fieldStarted = true;
  }

  if (inQuotes) {
    throw new WatchlistCsvValidationError("El CSV está mal formado: hay comillas sin cerrar.");
  }

  row.push(field);
  if (row.length > 1 || fieldStarted || field.trim() !== "") {
    rows.push(row);
  }

  return rows;
}

function normalizeHeader(value: string): string {
  return value.replace(/^\uFEFF/, "").trim().toLowerCase();
}

function normalizeUriKey(uri: string): string {
  return uri.trim().replace(/\/+$/, "").toLowerCase();
}

function isSupportedLetterboxdUri(value: string): boolean {
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      (hostname === "boxd.it" || hostname === "letterboxd.com" || hostname === "www.letterboxd.com")
    );
  } catch {
    return false;
  }
}

function parseYear(value: string): number | undefined {
  if (!/^\d{4}$/.test(value)) return undefined;
  const year = Number(value);
  return year >= 1878 && year <= 2100 ? year : undefined;
}

export function parseWatchlistCsv(csvText: string): WatchlistCsvParseResult {
  if (new Blob([csvText]).size > MAX_WATCHLIST_CSV_BYTES) {
    throw new WatchlistCsvValidationError("El archivo supera el máximo permitido de 2 MB.");
  }

  const rows = parseCsvRows(csvText).filter((row) => row.some((cell) => cell.trim() !== ""));
  if (rows.length === 0) {
    throw new WatchlistCsvValidationError("El archivo está vacío.");
  }

  const headers = rows[0].map(normalizeHeader);
  const requiredHeaders = ["date", "name", "year", "letterboxd uri"];
  const missingHeaders = requiredHeaders.filter((header) => !headers.includes(header));
  if (missingHeaders.length > 0) {
    throw new WatchlistCsvValidationError(
      `El CSV no parece ser watchlist.csv de Letterboxd; faltan columnas: ${missingHeaders.join(", ")}.`
    );
  }

  const nameIndex = headers.indexOf("name");
  const yearIndex = headers.indexOf("year");
  const uriIndex = headers.indexOf("letterboxd uri");
  const entries: WatchlistCsvEntry[] = [];
  const seenUris = new Set<string>();
  let totalRows = 0;
  let duplicates = 0;
  let invalidRows = 0;

  for (const row of rows.slice(1)) {
    if (row.every((cell) => cell.trim() === "")) continue;
    totalRows++;

    const title = row[nameIndex]?.trim() ?? "";
    const uri = row[uriIndex]?.trim() ?? "";
    const year = parseYear(row[yearIndex]?.trim() ?? "");

    if (!title || !isSupportedLetterboxdUri(uri)) {
      invalidRows++;
      continue;
    }

    const uriKey = normalizeUriKey(uri);
    if (seenUris.has(uriKey)) {
      duplicates++;
      continue;
    }

    seenUris.add(uriKey);
    entries.push({ title, year, uri });
  }

  if (entries.length > MAX_WATCHLIST_ROWS) {
    throw new WatchlistCsvValidationError(
      `El watchlist tiene ${entries.length} películas; esta versión admite un máximo de ${MAX_WATCHLIST_ROWS}.`
    );
  }

  if (entries.length === 0) {
    throw new WatchlistCsvValidationError("No se encontraron películas válidas en watchlist.csv.");
  }

  return { entries, totalRows, duplicates, invalidRows };
}
