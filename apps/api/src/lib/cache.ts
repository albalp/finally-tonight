// Cache en memoria muy simple con TTL, suficiente para la versión actual de FinallyTonight.
// No hay refresh automático en background: cada entrada expira "de forma pasiva"
// la próxima vez que se consulta después del TTL (no hay ningún cron/interval
// corriendo solo). Si en algún momento se agrega un refresh periódico, debe
// documentarse explícitamente aquí y en el README.
export class TtlCache<T> {
  private store = new Map<string, { value: T; expiresAt: number }>();

  constructor(private ttlMs: number) {}

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: T): void {
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
