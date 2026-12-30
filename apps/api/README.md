# FinallyTonight API

API de FinallyTonight, construida con Bun y Hono.

Actualmente resuelve películas contra TMDB y consulta disponibilidad de streaming mediante el endpoint de watch providers de TMDB, alimentado por JustWatch.

## Endpoints

- `POST /api/filter`: modo público. Recibe JSON con `csv`, `country`, `platforms`, `genres` y `originCountries`.
- `GET /api/providers?country=MX`
- `GET /api/watchlist/:username`: prototipo experimental, desactivado por defecto.
- `GET /api/filter?username=...`: prototipo experimental, desactivado por defecto.

## Letterboxd

El modo público usa el `watchlist.csv` exportado manualmente por cada usuaria desde el ZIP de datos de Letterboxd. El CSV debe incluir `Date`, `Name`, `Year` y `Letterboxd URI`; se validan tamaño, columnas, URLs, duplicados y un máximo de 1,000 películas válidas.

El scraping de watchlists públicos permanece solo como referencia/experimento local y requiere `ENABLE_LETTERBOXD_SCRAPER=true`. **No debe activarse en producción**: los términos actuales de Letterboxd no permiten extracción automatizada salvo autorización.

## Configuración

```bash
cp .env.example .env
# Agrega TMDB_API_KEY
```

Variables:

- `TMDB_API_KEY`: obligatoria, solo en backend
- `ENABLE_LETTERBOXD_SCRAPER`: opcional, default desactivado; solo para el prototipo local de scraping
- `SCRAPER_USER_AGENT`: opcional, solo relevante para el prototipo local de scraping
- `SCRAPER_DELAY_MS`: opcional, default 600
- `PORT`: opcional, default 3000

## Ejecutar

```bash
bun install
bun run dev
```

La API escucha en `http://localhost:3000`.

## Caché

El caché actual es en memoria y pasivo:

- watchlists/importaciones CSV resueltas: 12 minutos
- disponibilidad/proveedores: 6 horas

No hay trabajos en segundo plano. Las entradas expiran y se recalculan en la siguiente solicitud.

## Licencia

PolyForm Noncommercial 1.0.0. Ver `LICENSE` en la raíz del monorepo.
