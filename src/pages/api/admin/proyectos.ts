import type { APIRoute } from 'astro';
import { z } from 'astro/zod';
import { createSupabaseServerClient } from '../../../lib/supabase';
import { proyectoSchema } from '../../../lib/schemas';

export const prerender = false;

const deleteSchema = z.object({
  slug: z.string().min(1),
});

export const GET: APIRoute = async ({ request, cookies }) => {
  const supabase = createSupabaseServerClient(request, cookies);
  if (!supabase) {
    return new Response(JSON.stringify({ error: 'Supabase no configurado' }), { status: 503 });
  }

  const { data, error } = await supabase
    .from('proyectos')
    .select('*')
    .order('order', { ascending: true });

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  return new Response(JSON.stringify({ data }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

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

  const parsed = proyectoSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ error: 'Datos de proyecto inválidos', details: parsed.error.flatten() }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const p = parsed.data;
  const { data, error } = await supabase
    .from('proyectos')
    .upsert(
      {
        slug: p.slug,
        title: p.title,
        artist: p.artist,
        year: p.year,
        category: p.category,
        cover_image: p.coverImage,
        description: p.description,
        body: p.body,
        service_badges: p.serviceBadges,
        streaming_links: p.streamingLinks,
        specs: p.specs,
        featured: p.featured,
        active: p.active,
        order: p.order,
      },
      { onConflict: 'slug' }
    )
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

export const DELETE: APIRoute = async ({ request, cookies }) => {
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

  const parsed = deleteSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(JSON.stringify({ error: 'Slug requerido' }), { status: 400 });
  }

  const { error } = await supabase.from('proyectos').delete().eq('slug', parsed.data.slug);
  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
