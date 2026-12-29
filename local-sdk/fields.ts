// Substituto local do @hatch/space-sdk/fields (macro de build do Muse
// que gera maxLength/min/max pros inputs a partir do schema). Localmente
// devolve objetos vazios: os limites continuam valendo no servidor
// (zod), só não viram atributos HTML automáticos.
export function actionFields<T>(): {
  [K in keyof T]: Record<string, Record<string, never>>;
} {
  const inner = new Proxy(
    {},
    { get: () => ({}) },
  ) as Record<string, Record<string, never>>;
  return new Proxy(
    {},
    { get: () => inner },
  ) as { [K in keyof T]: Record<string, Record<string, never>> };
}
