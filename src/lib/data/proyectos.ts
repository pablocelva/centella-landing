import { getCollection } from 'astro:content';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createPublicSupabaseClient } from '../supabase';
import { proyectoSchema, type ProyectoItem } from '../schemas';

interface SupabaseProyectoRow {
  slug: string;
  title: string;
  artist: string;
  release_date: string;
  category: string;
  cover_image: string;
  description: string | null;
  service_badges: unknown;
  streaming_links: unknown;
  featured: boolean | null;
  active: boolean | null;
  order: number | null;
}

/**
 * Convierte "2026-05-14" o "2025" en una clave ordenable YYYY-MM-DD.
 */
export function getSortableDate(yearOrDate: string): string {
  const trimmed = yearOrDate.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(/^\d{4}/);
  return match ? `${match[0]}-01-01` : '0000-01-01';
}

/**
 * Extrae el año (4 dígitos) para mostrar en tarjetas y filtros.
 */
export function formatDisplayYear(yearOrDate: string): string {
  const match = yearOrDate.trim().match(/^\d{4}/);
  return match ? match[0] : yearOrDate;
}

function sortByDateDesc(a: ProyectoItem, b: ProyectoItem): number {
  const dateDiff = getSortableDate(b.releaseDate).localeCompare(getSortableDate(a.releaseDate));
  if (dateDiff !== 0) return dateDiff;
  return a.title.localeCompare(b.title);
}

function mapSupabaseRow(row: SupabaseProyectoRow): ProyectoItem | null {
  const parsed = proyectoSchema.safeParse({
    slug: row.slug,
    title: row.title,
    artist: row.artist,
    releaseDate: row.release_date,
    category: row.category,
    coverImage: row.cover_image,
    description: row.description ?? '',
    serviceBadges: row.service_badges ?? [],
    streamingLinks: row.streaming_links ?? [],
    featured: row.featured ?? false,
    active: row.active ?? true,
    order: row.order ?? undefined,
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
        releaseDate: entry.data.releaseDate,
        category: entry.data.category,
        coverImage: entry.data.coverImage,
        fallbackCoverImage: entry.data.fallbackCoverImage,
        description: entry.data.description,
        serviceBadges: entry.data.serviceBadges,
        streamingLinks: entry.data.streamingLinks,
        featured: entry.data.featured,
        active: true,
        order: entry.data.order,
      })
    )
    .sort(sortByDateDesc);
}

export interface GetProyectosOptions {
  includeInactive?: boolean;
  supabaseClient?: SupabaseClient | null;
}

/**
 * Obtiene proyectos combinando Supabase (prioridad) con Content Collections locales (fallback).
 * Ordenados por fecha de lanzamiento (más reciente primero).
 */
export async function getProyectos(options: GetProyectosOptions = {}): Promise<ProyectoItem[]> {
  const { includeInactive = false, supabaseClient } = options;
  const localItems = await getLocalProyectos();
  const supabase = supabaseClient ?? createPublicSupabaseClient();

  if (supabase) {
    try {
      const { data, error } = await supabase.from('proyectos').select('*');

      if (!error && data && data.length > 0) {
        const bySlug = new Map<string, ProyectoItem>();
        for (const item of localItems) {
          bySlug.set(item.slug, item);
        }

        for (const row of data as SupabaseProyectoRow[]) {
          const mapped = mapSupabaseRow(row);
          if (!mapped) continue;
          const localMatch = bySlug.get(mapped.slug);
          if (mapped.active || includeInactive) {
            bySlug.set(mapped.slug, {
              ...mapped,
              // Preserva la ruta local del .md como respaldo (Capa 3) si Supabase usa Cloudinary
              fallbackCoverImage: localMatch?.fallbackCoverImage ?? localMatch?.coverImage,
            });
          } else {
            bySlug.delete(mapped.slug);
          }
        }

        return Array.from(bySlug.values()).sort(sortByDateDesc);
      }
    } catch (err) {
      console.warn('[proyectos] Error consultando Supabase, usando fallback local:', err);
    }
  }

  return localItems;
}

export async function getProyectoBySlug(slug: string): Promise<ProyectoItem | undefined> {
  const proyectos = await getProyectos();
  return proyectos.find((p) => p.slug === slug);
}
