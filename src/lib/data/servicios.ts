import { getCollection } from 'astro:content';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createPublicSupabaseClient } from '../supabase';
import { servicioSchema, type ServicioItem } from '../schemas';

interface SupabaseServicioRow {
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  details: unknown;
  image: string | null;
  note: string | null;
  plans: unknown;
  active: boolean | null;
  order: number | null;
}

function mapSupabaseRow(row: SupabaseServicioRow): ServicioItem | null {
  const parsed = servicioSchema.safeParse({
    slug: row.slug,
    title: row.title,
    tagline: row.tagline,
    summary: row.summary,
    details: row.details ?? [],
    image: row.image ?? undefined,
    note: row.note ?? undefined,
    plans: Array.isArray(row.plans) && row.plans.length > 0 ? row.plans : undefined,
    active: row.active ?? true,
    order: row.order ?? 1,
  });

  if (!parsed.success) {
    console.warn(`[servicios] Registro inválido en Supabase (${row.slug}):`, parsed.error.flatten());
    return null;
  }

  return parsed.data;
}

async function getLocalServicios(): Promise<ServicioItem[]> {
  const entries = await getCollection('servicios');
  return entries
    .filter((entry) => entry.data.active !== false)
    .map((entry) =>
      servicioSchema.parse({
        slug: entry.id,
        title: entry.data.title,
        tagline: entry.data.tagline,
        summary: entry.data.summary,
        details: entry.data.details,
        image: entry.data.image,
        fallbackImage: entry.data.fallbackImage,
        note: entry.data.note,
        plans: entry.data.plans,
        active: entry.data.active,
        order: entry.data.order,
      })
    )
    .sort((a, b) => a.order - b.order);
}

export interface GetServiciosOptions {
  includeInactive?: boolean;
  supabaseClient?: SupabaseClient | null;
}

/**
 * Obtiene servicios combinando Supabase (prioridad) con Content Collections locales (fallback).
 * En /admin se pasa includeInactive: true y el cliente autenticado para ver también borradores.
 */
export async function getServicios(options: GetServiciosOptions = {}): Promise<ServicioItem[]> {
  const { includeInactive = false, supabaseClient } = options;
  const localItems = await getLocalServicios();
  const supabase = supabaseClient ?? createPublicSupabaseClient();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('servicios')
        .select('*')
        .order('order', { ascending: true });

      if (!error && data && data.length > 0) {
        const bySlug = new Map<string, ServicioItem>();
        for (const item of localItems) {
          bySlug.set(item.slug, item);
        }

        for (const row of data as SupabaseServicioRow[]) {
          const mapped = mapSupabaseRow(row);
          if (!mapped) continue;
          const localMatch = bySlug.get(mapped.slug);
          if (mapped.active || includeInactive) {
            bySlug.set(mapped.slug, {
              ...mapped,
              fallbackImage: localMatch?.fallbackImage ?? localMatch?.image,
            });
          } else {
            bySlug.delete(mapped.slug);
          }
        }

        return Array.from(bySlug.values()).sort((a, b) => a.order - b.order);
      }
    } catch (err) {
      console.warn('[servicios] Error consultando Supabase, usando fallback local:', err);
    }
  }

  return localItems;
}

export async function getServicioBySlug(slug: string): Promise<ServicioItem | undefined> {
  const servicios = await getServicios();
  return servicios.find((s) => s.slug === slug);
}
