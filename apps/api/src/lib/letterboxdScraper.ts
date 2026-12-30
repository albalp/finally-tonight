import * as cheerio from "cheerio";
import { LetterboxdNotFoundError } from "../errors";
import { SCRAPER_DELAY_MS, SCRAPER_USER_AGENT } from "./env";
import { sleep } from "./cache";

const LETTERBOXD_BASE_URL = "https://letterboxd.com";

// Safety cap against parser failures or unusually large watchlists.
const MAX_PAGES = 30;

export interface ScrapedFilm {
  title: string;
  year: number | undefined;
  slug: string;
}

// Snapshot of Letterboxd robots.txt rules. Watchlist paths were allowed when written.
const DISALLOWED_PATTERNS = [
  /\/[^/]+\/by\//,
  /\/[^/]+\/popular\/this\//,
  /\/[^/]+\/on\//,
  /\/[^/]+\/tag\//,
  /\/[^/]+\/genre\//,
  /\/[^/]+\/country\//,
  /\/[^/]+\/language\//,
  /\/[^/]+\/decade\//,
  /^\/films\/year\//,
  /^\/films\/[^/]+\/year\//,
  /^\/films\/[^/]+\/size\/large\//,
  /\/[^/]+\/friends\//
];

function assertAllowedByRobots(pathname: string): void {
  const disallowed = DISALLOWED_PATTERNS.some((pattern) => pattern.test(pathname));
  if (disallowed) {
    throw new Error(
      `La ruta "${pathname}" está deshabilitada por robots.txt de Letterboxd. ` +
        `No se hace la request. Revisa src/lib/letterboxdScraper.ts.`
    );
  }
}

async function fetchWatchlistPage(username: string, page: number): Promise<{ status: number; html: string }> {
  const pathname = page === 1 ? `/${username}/watchlist/` : `/${username}/watchlist/page/${page}/`;
  assertAllowedByRobots(pathname);

  const res = await fetch(`${LETTERBOXD_BASE_URL}${pathname}`, {
    headers: {
      "User-Agent": SCRAPER_USER_AGENT,
      Accept: "text/html"
    }
  });

  return { status: res.status, html: res.status === 200 ? await res.text() : "" };
}

// Best-effort private-watchlist detection; Letterboxd markup and copy can change.
function looksLikePrivateWatchlist($: cheerio.CheerioAPI): boolean {
  // Inline scripts mention "private" and can cause false positives.
  const bodyText = $("body").clone().find("script, style, noscript").remove().end().text().toLowerCase();
  const hasPosterGrid = $("[data-item-slug], .poster-container, .film-poster").length > 0;
  if (hasPosterGrid || $(".empty-text").length > 0) return false;
  return /(is|are) private|private (profile|watchlist)/.test(bodyText);
}

function parseFilmsFromPage($: cheerio.CheerioAPI): ScrapedFilm[] {
  const films: ScrapedFilm[] = [];

  // Current LazyPoster markup.
  $("[data-item-slug]").each((_, el) => {
    const node = $(el);
    const slug = node.attr("data-item-slug");
    const itemName = node.attr("data-item-name") ?? "";
    if (!slug) return;

    const match = itemName.match(/^(.*)\s\((\d{4})\)\s*$/);
    const title = match ? match[1].trim() : itemName.trim();
    const year = match ? Number(match[2]) : undefined;

    films.push({ title, year, slug });
  });

  if (films.length > 0) return films;

  // Legacy poster markup fallback.
  $(".film-poster[data-film-slug], .poster[data-film-slug]").each((_, el) => {
    const node = $(el);
    const slugPath = node.attr("data-film-slug") ?? node.attr("data-target-link");
    if (!slugPath) return;
    const slug = slugPath.replace(/^\/film\//, "").replace(/\/$/, "");
    const title = node.find("img").attr("alt")?.trim() ?? slug;
    films.push({ title, year: undefined, slug });
  });

  return films;
}

// Fetches public watchlist pages with a delay between requests.
export async function scrapeWatchlist(username: string): Promise<ScrapedFilm[]> {
  const allFilms: ScrapedFilm[] = [];

  for (let page = 1; page <= MAX_PAGES; page++) {
    if (page > 1) await sleep(SCRAPER_DELAY_MS);

    const { status, html } = await fetchWatchlistPage(username, page);

    if (status === 404) {
      if (page === 1) throw new LetterboxdNotFoundError(username, "not_found");
      break;
    }
    if (status !== 200) {
      throw new Error(`Letterboxd respondió ${status} al pedir la página ${page} del watchlist de "${username}"`);
    }

    const $ = cheerio.load(html);

    if (page === 1 && looksLikePrivateWatchlist($)) {
      throw new LetterboxdNotFoundError(username, "private");
    }

    const films = parseFilmsFromPage($);
    if (films.length === 0) break;

    allFilms.push(...films);

    const hasNextPage = $(`a.next, a[href*="/watchlist/page/${page + 1}/"]`).length > 0;
    if (!hasNextPage) break;
  }

  if (allFilms.length >= MAX_PAGES * 28) {
    console.warn(
      `[letterboxd] Se alcanzó el tope de seguridad de ${MAX_PAGES} páginas para "${username}". ` +
        `Puede que el watchlist esté incompleto. Sube MAX_PAGES en letterboxdScraper.ts si lo necesitas.`
    );
  }

  return allFilms;
}
