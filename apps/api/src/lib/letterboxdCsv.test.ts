import { describe, expect, test } from "bun:test";
import { parseWatchlistCsv, WatchlistCsvValidationError } from "./letterboxdCsv";

const header = "Date,Name,Year,Letterboxd URI\n";

describe("parseWatchlistCsv", () => {
  test("parses a standard Letterboxd watchlist export", () => {
    const result = parseWatchlistCsv(
      `${header}2023-12-14,Vivre Sa Vie,1962,https://boxd.it/28s6\n2023-12-14,Mon Oncle,1958,https://boxd.it/2apy\n`
    );

    expect(result.entries).toEqual([
      { title: "Vivre Sa Vie", year: 1962, uri: "https://boxd.it/28s6" },
      { title: "Mon Oncle", year: 1958, uri: "https://boxd.it/2apy" }
    ]);
    expect(result.totalRows).toBe(2);
    expect(result.invalidRows).toBe(0);
  });

  test("handles quoted commas, quotes, CRLF and BOM", () => {
    const result = parseWatchlistCsv(
      `\uFEFFDate,Name,Year,Letterboxd URI\r\n2023-12-14,"Paris, Texas",1984,https://boxd.it/1abc\r\n2023-12-14,"The ""Quoted"" Film",2001,https://boxd.it/2def\r\n`
    );

    expect(result.entries[0].title).toBe("Paris, Texas");
    expect(result.entries[1].title).toBe('The "Quoted" Film');
  });

  test("deduplicates repeated URIs", () => {
    const result = parseWatchlistCsv(
      `${header}2023-12-14,Vivre Sa Vie,1962,https://boxd.it/28s6\n2023-12-14,Vivre Sa Vie,1962,https://boxd.it/28s6/\n`
    );

    expect(result.entries).toHaveLength(1);
    expect(result.duplicates).toBe(1);
  });

  test("rejects rows with invalid or non-Letterboxd URLs", () => {
    const result = parseWatchlistCsv(
      `${header}2023-12-14,Valid Film,1962,https://boxd.it/28s6\n2023-12-14,Invalid Film,1962,javascript:alert(1)\n`
    );

    expect(result.entries).toHaveLength(1);
    expect(result.invalidRows).toBe(1);
  });

  test("rejects a CSV without the required Letterboxd columns", () => {
    expect(() => parseWatchlistCsv("Title,Year\nFilm,2000\n")).toThrow(WatchlistCsvValidationError);
  });
});
