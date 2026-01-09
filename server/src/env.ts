import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.string().optional(),
  PORT: z.coerce.number().int().positive().optional().default(8787),

  MONGODB_URI: z.string().min(1),
  MONGODB_DB: z.string().min(1).optional(),

  /**
   * Token verification modes:
   * - "off": don't require/verify auth header
   * - "optional": verify if provided; still accept missing token
   * - "required": require valid Google ID token
   */
  AUTH_MODE: z.enum(["off", "optional", "required"]).optional().default("optional"),
  GOOGLE_CLIENT_ID: z.string().min(1).optional()
});

export type Env = z.infer<typeof EnvSchema>;

export function readEnv(raw: NodeJS.ProcessEnv = process.env): Env {
  const parsed = EnvSchema.safeParse(raw);
  if (!parsed.success) {
    const msg = parsed.error.issues
      .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment variables: ${msg}`);
  }
  return parsed.data;
}

