import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Env } from './env.js';

export async function createAgentClient(env: Env): Promise<SupabaseClient> {
  const client = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: true },
  });

  const { error } = await client.auth.signInWithPassword({
    email: env.AGENT_EMAIL,
    password: env.AGENT_PASSWORD,
  });
  if (error) {
    throw new Error(`Prijava agenta ni uspela: ${error.message}`);
  }

  return client;
}
