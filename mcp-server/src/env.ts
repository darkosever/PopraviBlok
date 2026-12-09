import { z } from 'zod';

const EnvSchema = z.object({
  SUPABASE_URL: z.string().url('SUPABASE_URL mora biti veljaven URL'),
  SUPABASE_ANON_KEY: z.string().min(1, 'SUPABASE_ANON_KEY je obvezen'),
  AGENT_EMAIL: z.string().email('AGENT_EMAIL mora biti veljaven e-naslov'),
  AGENT_PASSWORD: z.string().min(1, 'AGENT_PASSWORD je obvezen'),
});

export type Env = z.infer<typeof EnvSchema>;

export function loadEnv(): Env {
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(
      `Manjkajo ali neveljavne okoljske spremenljivke:\n${issues}\n` +
        `Glej mcp-server/.env.example in nastavi .env.local pred zagonom.`,
    );
  }
  return parsed.data;
}
