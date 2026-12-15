import { getCollection } from 'astro:content';
import { createPublicSupabaseClient } from '../supabase';
import { proyectoSchema, type ProyectoItem } from '../schemas';

interface SupabaseProyectoRow {
  slug: string;
  title: string;
  artist: string;
  year: string;
  category: string;
  cover_image: string;
  description: string;
  body: string | null;
  service_badges: unknown;
  streaming_links: unknown;
  specs: unknown;
  featured: boolean | null;
  active: boolean | null;
  order: number | null;
}

function mapSupabaseRow(row: SupabaseProyectoRow): ProyectoItem | null {
  const parsed = proyectoSchema.safeParse({
    slug: row.slug,
    title: row.title,
    artist: row.artist,
    year: row.year,
    category: row.category,
    coverImage: row.cover_image,
    description: row.description,
    body: row.body ?? '',
    serviceBadges: row.service_badges ?? [],
    streamingLinks: row.streaming_links ?? [],
    specs: row.specs ?? [],
    featured: row.featured ?? true,
    active: row.active ?? true,
    order: row.order ?? 1,
  });

  if (!parsed.success) {
    console.warn(`[proyectos] Registro inválido en Supabase (${row.slug}):`, parsed.error.flatten());
    return null;
  }

  return parsed.data;
}

async function getLocalProyectos(): Promise<ProyectoItem[]> {
  const entries = await getCollection('proyectos');
  return entries
    .map((entry) =>
      proyectoSchema.parse({
        slug: entry.id,
        title: entry.data.title,
        artist: entry.data.artist,
        year: entry.data.year,
        category: entry.data.category,
        coverImage: entry.data.coverImage,
        description: entry.data.description,
        body: entry.body ?? '',
        serviceBadges: entry.data.serviceBadges,
        streamingLinks: entry.data.streamingLinks,
        specs: entry.data.specs,
        featured: entry.data.featured,
        active: true,
        order: entry.data.order,
      })
    )
    .sort((a, b) => a.order - b.order);
}

/**
 * Obtiene todos los proyectos activos desde Supabase.
 * Si Supabase no está configurado, falla o no tiene filas aún, cae a Content Collections locales.
 */
export async function getProyectos(): Promise<ProyectoItem[]> {
  const supabase = createPublicSupabaseClient();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('proyectos')
        .select('*')
        .eq('active', true)
        .order('order', { ascending: true });

      if (!error && data && data.length > 0) {
        const mapped = (data as SupabaseProyectoRow[])
          .map(mapSupabaseRow)
          .filter((item): item is ProyectoItem => item !== null);

        if (mapped.length > 0) {
          return mapped;
        }
      }
    } catch (err) {
      console.warn('[proyectos] Error consultando Supabase, usando fallback local:', err);
    }
  }

  return getLocalProyectos();
}

export async function getProyectoBySlug(slug: string): Promise<ProyectoItem | undefined> {
  const proyectos = await getProyectos();
  return proyectos.find((p) => p.slug === slug);
}
