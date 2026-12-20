import "server-only";
import { env } from "@/lib/env";

export const IMAGE_BUCKET = "jerseys";

export function imageUrl(path: string): string {
  return `${new URL(env.supabaseUrl).origin}/storage/v1/object/public/${IMAGE_BUCKET}/${path}`;
}
