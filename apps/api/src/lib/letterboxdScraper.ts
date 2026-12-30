import * as cheerio from "cheerio";
import { LetterboxdNotFoundError } from "../errors";
import { SCRAPER_DELAY_MS, SCRAPER_USER_AGENT } from "./env";
import { sleep } from "./cache";

const LETTERBOXD_BASE_URL = "https://letterboxd.com";

// Tope de páginas de seguridad: evita loops largos/infinitos si algo en el
// parseo falla silenciosamente. Un watchlist de >30 páginas (~800+ películas)
// es un caso extremo; si lo necesitas, sube este número a mano.
const MAX_PAGES = 30;

export interface ScrapedFilm {
  title: string;
  year: number | undefined;
  slug: string;
}

// Reglas de robots.txt de letterboxd.com para "User-agent: *" (revisado a mano
// el día de esta implementación). Las rutas de watchlist (/<user>/watchlist/ y
// /<user>/watchlist/page/N/) NO están en esta lista, así que están permitidas.
// Si Letterboxd cambia su robots.txt, esta función dejará de reflejar la
// realidad — por eso NO se reintenta nada raro automáticamente, solo se loguea.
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

// Heurística para detectar watchlist privado: el username existe (200 OK) pero
// la página no trae el listado de pósters y menciona "private" en el texto
// visible. La copia exacta de Letterboxd puede cambiar con el tiempo; si esta
// heurística deja de funcionar, ajústala aquí (no hay forma de confirmarlo
// con una API oficial).
function looksLikePrivateWatchlist($: cheerio.CheerioAPI): boolean {
  // Se excluye script/style: el JS inline de Letterboxd contiene la palabra
  // "private" en todas las páginas y causaba falsos positivos.
  const bodyText = $("body").clone().find("script, style, noscript").remove().end().text().toLowerCase();
  const hasPosterGrid = $("[data-item-slug], .poster-container, .film-poster").length > 0;
  if (hasPosterGrid || $(".empty-text").length > 0) return false;
  return /(is|are) private|private (profile|watchlist)/.test(bodyText);
}

function parseFilmsFromPage($: cheerio.CheerioAPI): ScrapedFilm[] {
  const films: ScrapedFilm[] = [];

  // Markup actual (2026): componente React "LazyPoster".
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

  // Fallback a markup legacy, por si el proyecto corre contra una versión
  // vieja de Letterboxd o el rollout de LazyPoster no llegó a esa cuenta.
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

// Scrapea el watchlist público completo de un usuario, paginando hasta que no
// haya más resultados. Aplica un delay entre requests para no golpear
// Letterboxd de forma agresiva.
export async function scrapeWatchlist(username: string): Promise<ScrapedFilm[]> {
  const allFilms: ScrapedFilm[] = [];

  for (let page = 1; page <= MAX_PAGES; page++) {
    if (page > 1) await sleep(SCRAPER_DELAY_MS);

    const { status, html } = await fetchWatchlistPage(username, page);

    if (status === 404) {
      if (page === 1) throw new LetterboxdNotFoundError(username, "not_found");
      break; // se acabaron las páginas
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

    // Si la página no trae un link a "siguiente página", no hace falta seguir.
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
