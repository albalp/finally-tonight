# FinallyTonight

**English** · [Español](README.es.md)

FinallyTonight helps you decide what to watch tonight: it filters a movie watchlist by the streaming platforms you actually have available in your country.

This repository is a small monorepo with two applications:

```text
apps/
  web/  # React + Vite frontend
  api/  # Bun + Hono API
```

## Project status

Version 1.0 is being prepared for its first public deployment.

Important: the current implementation still contains the original prototype that reads public Letterboxd watchlists through scraping. That mode is temporarily kept only as a local reference/experiment and **must not be enabled or documented as a production mode**. Letterboxd's current terms do not allow automated extraction unless explicitly authorized. The public version must migrate to manual imports of the `watchlist.csv` file that each user can export from their own Letterboxd account.

## Requirements

- [Bun](https://bun.sh) 1.3 or later
- A v3 API key from [TMDB](https://www.themoviedb.org/settings/api)

## Local setup

Install dependencies for both applications:

```bash
bun run install:all
```

Configure the API:

```bash
cd apps/api
cp .env.example .env
# Edit .env and add TMDB_API_KEY
```

Never commit `.env` to the repository.

## Run in development

In one terminal:

```bash
bun run dev:api
```

In another terminal:

```bash
bun run dev:web
```

- API: <http://localhost:3000>
- Web: <http://localhost:5173>

During development, Vite proxies `/api` to `localhost:3000`.

## Root scripts

```bash
bun run dev:api      # API with hot reload
bun run dev:web      # Vite frontend
bun run build        # production build of the web app
bun run lint         # lint the web app
bun run install:all  # install API and web dependencies
```

## Data sources

- Movie metadata and images: TMDB
- Streaming availability: JustWatch, accessed through TMDB's watch providers endpoint
- Watchlist: currently the scraping prototype; public target: a file manually exported by each user

Before deployment, the required TMDB and JustWatch attribution must be added. This includes the notice that FinallyTonight is not endorsed or certified by TMDB, and visible JustWatch attribution wherever availability data is displayed.

## Security

- `TMDB_API_KEY` exists only in the backend.
- The web app must not use `VITE_` variables for secrets: anything compiled into the frontend bundle is public.
- `.env` files are ignored; only examples without values are committed.
- Run a secret scan over the complete tree before every release.

## Roadmap

### 1.0 — deployable foundation

- Monorepo and FinallyTonight branding
- `watchlist.csv` import as the public mode
- Basic SEO, privacy notice, terms, and attribution
- Rate limiting, validation, and API hardening
- Initial deployment to a free hosting subdomain

### 2.0 — evidence-based filters

- Age rating/family suitability by source and country
- Reported sexual content with an explicit source and confidence state
- Verified legal information about people, only with traceability and no inference

All new filters will use explicit `yes / no / unknown` states. Missing information will never be shown as suitable, clean, or controversy-free content.

## License

The code is distributed under the [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0). It allows noncommercial use, copying, modification, and redistribution. Commercial use requires a separate license from the rightsholder.

See `LICENSE`.
