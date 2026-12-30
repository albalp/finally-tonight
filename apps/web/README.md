# FinallyTonight Web

Interfaz web de FinallyTonight, construida con React, Vite, Tailwind CSS y TanStack Query.

La aplicación permite seleccionar el `watchlist.csv` exportado desde Letterboxd, aplicar filtros de país, plataformas, géneros y países de origen, y consume la API en `apps/api`.

## Desarrollo

Desde la raíz del monorepo:

```bash
bun run dev:web
```

O desde esta carpeta:

```bash
bun install
bun run dev
```

Durante desarrollo, Vite proxifica `/api` a `http://localhost:3000`.

## Verificación

```bash
bun run lint
bun run build
```

## Notas

- No pongas secretos en variables `VITE_`; todo lo incluido en el bundle del navegador es público.
- La documentación general del proyecto está en el README raíz.
- Licencia: PolyForm Noncommercial 1.0.0.
