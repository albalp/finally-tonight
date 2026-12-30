# FinallyTonight

[English](README.md) · **Español**

FinallyTonight te ayuda a decidir qué ver hoy: filtra un watchlist de películas por las plataformas de streaming que realmente tienes disponibles en tu país.

Este repositorio es un monorepo pequeño con dos aplicaciones:

```text
apps/
  web/  # interfaz React + Vite
  api/  # API Bun + Hono
```

## Estado del proyecto

Versión 1.0 en preparación para su primer despliegue público.

El flujo público importa el `watchlist.csv` que cada usuaria puede exportar manualmente desde su propia cuenta de Letterboxd. El prototipo original de scraping sigue presente solo como referencia/experimento local, está desactivado por defecto y **no debe activarse en producción**. Los términos actuales de Letterboxd no permiten extracción automatizada salvo autorización.

## Requisitos

- [Bun](https://bun.sh) 1.3 o superior
- Una API key v3 de [TMDB](https://www.themoviedb.org/settings/api)

## Configuración local

Instala dependencias de ambas aplicaciones:

```bash
bun run install:all
```

Configura la API:

```bash
cd apps/api
cp .env.example .env
# Edita .env y agrega TMDB_API_KEY
```

Nunca subas `.env` al repositorio.

## Ejecutar en desarrollo

En una terminal:

```bash
bun run dev:api
```

En otra terminal:

```bash
bun run dev:web
```

- API: <http://localhost:3000>
- Web: <http://localhost:5173>

Vite proxifica `/api` hacia `localhost:3000` durante desarrollo.

## Importar un watchlist

1. Inicia sesión en Letterboxd y abre <https://letterboxd.com/user/exportdata/>.
2. Descarga y descomprime el ZIP de exportación.
3. En FinallyTonight, selecciona el archivo extraído `watchlist.csv`.
4. Elige tu país de streaming, plataformas y filtros opcionales.

El CSV debe incluir las columnas `Date`, `Name`, `Year` y `Letterboxd URI`. Esta versión acepta archivos de hasta 2 MB y un máximo de 1,000 películas válidas. El archivo se procesa en memoria para resolver la consulta actual y no se guarda en una base de datos.

## Scripts raíz

```bash
bun run dev:api      # API con hot reload
bun run dev:web      # frontend Vite
bun run build        # build de producción de la web
bun run lint         # lint de la web
bun run test         # ejecutar tests de la API
bun run install:all  # instalar dependencias de api y web
```

## Fuentes de datos

- Metadatos de películas e imágenes: TMDB
- Disponibilidad por plataforma: JustWatch, accedida mediante el endpoint de watch providers de TMDB
- Watchlist: `watchlist.csv`, exportado manualmente por cada usuaria desde el ZIP de datos de Letterboxd

Antes del deploy habrá que añadir las atribuciones exigidas por TMDB y JustWatch, incluyendo el aviso de que FinallyTonight no está respaldado ni certificado por TMDB, y la atribución visible de JustWatch donde se muestre disponibilidad.

## Seguridad

- `TMDB_API_KEY` existe únicamente en el backend.
- La web no debe usar variables `VITE_` para secretos: todo lo compilado en el frontend es público.
- Los archivos `.env` están ignorados; solo se versionan ejemplos sin valores.
- Antes de cada release conviene ejecutar un escaneo de secretos sobre el árbol completo.

## Roadmap resumido

### 1.0 — base desplegable

- Monorepo y branding FinallyTonight
- Importación de `watchlist.csv` como modo público (implementada)
- SEO básico, privacidad, términos y atribuciones
- Rate limiting, validación y endurecimiento de API
- Deploy inicial en subdominio gratuito

### 2.0 — filtros con evidencia

- Clasificación por edad/apto para familia según fuente y país
- Contenido sexual reportado con fuente explícita y estado de confianza
- Información legal verificada sobre personas, solo con trazabilidad y sin inferencias

Todos los filtros nuevos usarán estados explícitos `sí / no / sin datos`. La ausencia de información nunca se mostrará como contenido apto, limpio o sin controversias.

## Licencia

El código se distribuye bajo [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0). Permite uso, copia, modificación y redistribución no comerciales. El uso comercial requiere una licencia separada de la titular.

Ver `LICENSE`.
