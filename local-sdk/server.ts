// Substituto local mínimo do @hatch/space-sdk (que é interno do Muse e
// não existe fora dele). Só implementa o que este app usa: defineAction,
// z (reexport do zod) e os tipos ActionsModule/Ctx. O código do app em
// client/ e server/ é o mesmo do espaço; muda só o import.
import { z } from "zod";

export { z };

export interface BlobHead {
  key: string;
  contentType: string;
  sizeBytes: number;
}

export interface Ctx {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db<T = unknown>(): any;
  blobs: {
    put(
      key: string,
      bytes: Uint8Array | ArrayBuffer,
      opts?: { contentType?: string },
    ): Promise<void>;
    getUrl(key: string): Promise<string>;
    head(key: string): Promise<BlobHead | null>;
    list(prefix?: string): Promise<Array<{ key: string }>>;
    delete(key: string): Promise<void>;
  };
  inference: {
    complete<T>(
      prompt: string,
      opts: { schema: z.ZodType<T>; timeout_secs?: number },
    ): Promise<T>;
  };
  invalidateQueries(): void;
}

export interface ActionDef<Req, Res> {
  description: string;
  request: z.ZodType<Req>;
  response: z.ZodType<Res>;
  handler: (ctx: Ctx, args: Req) => Promise<Res>;
}

export type ActionsModule = Record<string, ActionDef<never, unknown>>;

export function defineAction<Req, Res>(
  def: ActionDef<Req, Res>,
): ActionDef<Req, Res> {
  return def;
}
