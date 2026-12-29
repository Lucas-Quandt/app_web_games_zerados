// Substituto local mínimo do @hatch/space-sdk/client: o cliente RPC
// fala com o servidor local (local/server.ts) em POST /actions.
import { QueryClient } from "@tanstack/react-query";

export const spaceQueryClient = new QueryClient();

export function setFailureNoticeText(
  _fn: (error: unknown, message: string) => string,
): void {
  // No Muse isso muda o texto do aviso de erro; localmente o app já
  // mostra os erros junto dos controles, então aqui é um no-op.
}

export type ApiResponse<
  A,
  K extends keyof A,
> = A[K] extends { handler: (...args: never[]) => Promise<infer R> }
  ? R
  : never;

export function createActionClient<A>(): {
  [K in keyof A]: A[K] extends {
    handler: (ctx: never, args: infer Req) => Promise<infer Res>;
  }
    ? (args: Req) => Promise<Res>
    : never;
} {
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (typeof prop !== "string") return undefined;
        return async (args: unknown) => {
          const res = await fetch("./actions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: prop, args: args ?? {} }),
          });
          const data = (await res.json().catch(() => null)) as {
            result?: unknown;
            error?: string;
          } | null;
          if (!res.ok || !data || data.error) {
            throw new Error(
              data?.error ?? "Não consegui falar com o servidor local.",
            );
          }
          return data.result;
        };
      },
    },
  ) as never;
}
