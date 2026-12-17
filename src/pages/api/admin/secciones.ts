import type { APIRoute } from 'astro';
import { z } from 'astro/zod';
import { createSupabaseServerClient } from '../../../lib/supabase';
import { validateSectionContent } from '../../../lib/data/siteSections';

export const prerender = false;

const sectionPayloadSchema = z.object({
  key: z.enum(['home_hero', 'contact_banner', 'about_page']),
  content: z.record(z.string(), z.unknown()),
});

export const POST: APIRoute = async ({ request, cookies }) => {
  const supabase = createSupabaseServerClient(request, cookies);
  if (!supabase) {
    return new Response(JSON.stringify({ error: 'Supabase no configurado' }), { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'JSON inválido' }), { status: 400 });
  }

  const parsedEnvelope = sectionPayloadSchema.safeParse(body);
  if (!parsedEnvelope.success) {
    return new Response(JSON.stringify({ error: 'Sección inválida' }), { status: 400 });
  }

  const { key, content } = parsedEnvelope.data;
  const validated = validateSectionContent(key, content);
  if (!validated.success) {
    return new Response(
      JSON.stringify({ error: 'Campos inválidos para la sección', details: validated.error.flatten() }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const { data, error } = await supabase
    .from('site_sections')
    .upsert({ key, content: validated.data }, { onConflict: 'key' })
    .select()
    .single();

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  return new Response(JSON.stringify({ ok: true, data }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
