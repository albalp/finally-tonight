# FinallyTonight API

API de FinallyTonight, construida con Bun y Hono.

Actualmente resuelve películas contra TMDB y consulta disponibilidad de streaming mediante el endpoint de watch providers de TMDB, alimentado por JustWatch.

## Endpoints

- `GET /api/watchlist/:username`
- `GET /api/providers?country=MX`
- `GET /api/filter?username=alba&country=MX&platforms=Netflix,Max&genres=Fantasy&originCountries=MX`

## Advertencia sobre Letterboxd

La implementación de `/api/watchlist/:username` y parte de `/api/filter` todavía depende del prototipo que scrapea watchlists públicos de Letterboxd. Ese modo queda temporalmente como referencia/experimento local, pero **no es apto para producción pública**: los términos actuales de Letterboxd no permiten extracción automatizada salvo autorización.

La versión pública debe cambiar a importación manual del `watchlist.csv` exportado por cada usuaria desde su propia cuenta.

## Configuración

```bash
cp .env.example .env
# Agrega TMDB_API_KEY
```

Variables:

- `TMDB_API_KEY`: obligatoria, solo en backend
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

- watchlists: 12 minutos
- disponibilidad/proveedores: 6 horas

No hay trabajos en segundo plano. Las entradas expiran y se recalculan en la siguiente solicitud.

## Licencia

PolyForm Noncommercial 1.0.0. Ver `LICENSE` en la raíz del monorepo.
