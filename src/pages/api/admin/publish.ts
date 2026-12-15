import type { APIRoute } from 'astro';

export const prerender = false;

/**
 * Dispara el Netlify Build Hook para regenerar el sitio estático con los cambios de Supabase.
 */
export const POST: APIRoute = async () => {
  const buildHookUrl = import.meta.env.NETLIFY_BUILD_HOOK_URL;

  if (!buildHookUrl || buildHookUrl.includes('tu-hook-id')) {
    return new Response(
      JSON.stringify({
        error: 'NETLIFY_BUILD_HOOK_URL no está configurado. Los cambios se guardaron en Supabase, pero debes configurar el Build Hook en Netlify para publicar automáticamente.',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const res = await fetch(buildHookUrl, { method: 'POST' });
    if (!res.ok) {
      return new Response(
        JSON.stringify({ error: `Netlify respondió con estado ${res.status}` }),
        { status: 502, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ ok: true, message: 'Publicación iniciada en Netlify. El sitio se actualizará en ~30 segundos.' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch {
    return new Response(
      JSON.stringify({ error: 'No se pudo conectar con Netlify Build Hook.' }),
      { status: 502, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
