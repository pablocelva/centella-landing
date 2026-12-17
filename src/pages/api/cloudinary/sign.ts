import type { APIRoute } from 'astro';
import { createHash } from 'node:crypto';
import { z } from 'astro/zod';

export const prerender = false;

const signRequestSchema = z.object({
  folder: z.enum(['centella/covers', 'centella/servicios', 'centella/secciones']).default('centella/covers'),
});

/**
 * Genera una firma segura SHA-1 en servidor para subir directo a Cloudinary
 * sin exponer CLOUDINARY_API_SECRET al navegador.
 */
export const POST: APIRoute = async ({ request }) => {
  const cloudName = import.meta.env.PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = import.meta.env.CLOUDINARY_API_KEY;
  const apiSecret = import.meta.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return new Response(
      JSON.stringify({ error: 'Cloudinary no está configurado en las variables de entorno.' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = signRequestSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(JSON.stringify({ error: 'Carpeta de destino inválida' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = parsed.data.folder;

  // Parámetros ordenados alfabéticamente según especificación de Cloudinary
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = createHash('sha1')
    .update(`${paramsToSign}${apiSecret}`)
    .digest('hex');

  return new Response(
    JSON.stringify({
      cloudName,
      apiKey,
      timestamp,
      folder,
      signature,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};
