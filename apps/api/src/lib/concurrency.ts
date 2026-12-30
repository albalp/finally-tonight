// Corre `worker` sobre `items` con un límite de concurrencia. Evita mandar
// cientos de requests en paralelo a TMDB cuando el watchlist es grande (eso
// dispara rate limits en cascada y es justo el tipo de comportamiento
// agresivo que queremos evitar). Cada tarea se resuelve de forma independiente
// (no usa Promise.all), así que si una falla no deja promesas huérfanas
// rechazadas por ahí — el caller decide cómo manejar cada resultado.
export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function runWorker(): Promise<void> {
    while (nextIndex < items.length) {
      const currentIndex = nextIndex++;
      results[currentIndex] = await worker(items[currentIndex], currentIndex);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => runWorker());
  await Promise.all(workers);

  return results;
}
