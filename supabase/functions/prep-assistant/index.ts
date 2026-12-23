import { createHandler } from './handler.ts';
import type { UsageStore } from './handler.ts';

const env = (name: string, fallback = '') => Deno.env.get(name) ?? fallback;

function secretKey(): string {
  const keys = env('SUPABASE_SECRET_KEYS');
  return keys ? JSON.parse(keys).default : env('SUPABASE_SERVICE_ROLE_KEY');
}

async function rpc(name: string, args: Record<string, unknown>): Promise<unknown> {
  const res = await fetch(`${env('SUPABASE_URL')}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: secretKey() },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`${name} ${res.status}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const usage: UsageStore = {
  reserve: async (dailyLimit) => (await rpc('ai_usage_reserve', { p_task: 'prep-assistant', p_daily_limit: dailyLimit })) as number | null,
  finish: async (id, r) => {
    await rpc('ai_usage_finish', {
      p_id: id, p_ok: r.ok, p_input_tokens: r.inputTokens ?? null, p_output_tokens: r.outputTokens ?? null, p_error: r.error ?? null,
    });
  },
};

Deno.serve(createHandler({
  enabled: env('AI_ENABLED', 'true') === 'true',
  accessCode: env('AI_ACCESS_CODE'),
  allowedOrigins: env('AI_ALLOWED_ORIGINS', 'https://artporres.github.io,http://localhost:5174').split(','),
  aiBaseUrl: env('AI_BASE_URL', 'https://api.openai.com/v1'),
  aiModel: env('AI_MODEL', 'gpt-5.4-mini'),
  aiKey: env('AI_API_KEY'),
  dailyLimit: Number(env('AI_DAILY_LIMIT', '20')),
}, usage));
