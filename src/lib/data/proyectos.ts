import { getCollection } from 'astro:content';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createPublicSupabaseClient } from '../supabase';
import { proyectoSchema, type ProyectoCategory, type ProyectoItem } from '../schemas';

interface SupabaseProyectoRow {
  slug: string;
  title: string;
  artist: string;
  year: string;
  category: string;
  cover_image: string;
  description: string | null;
  service_badges: unknown;
  streaming_links: unknown;
  featured: boolean | null;
  active: boolean | null;
  order: number | null;
}

function normalizeCategory(raw: string): ProyectoCategory {
  const lower = raw.toLowerCase();
  if (lower.includes('ep')) return 'EP';
  if (lower.includes('single') || lower.includes('sencillo')) return 'Single';
  return 'Álbum';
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
  const dateDiff = getSortableDate(b.year).localeCompare(getSortableDate(a.year));
  if (dateDiff !== 0) return dateDiff;
  return a.title.localeCompare(b.title);
}

function mapSupabaseRow(row: SupabaseProyectoRow): ProyectoItem | null {
  const parsed = proyectoSchema.safeParse({
    slug: row.slug,
    title: row.title,
    artist: row.artist,
    year: row.year,
    category: normalizeCategory(row.category),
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
    .map((entry) => {
      const mergedDescription = [entry.data.description, entry.body?.trim()]
        .filter(Boolean)
        .join('\n\n');

      return proyectoSchema.parse({
        slug: entry.id,
        title: entry.data.title,
        artist: entry.data.artist,
        year: entry.data.year,
        category: normalizeCategory(entry.data.category),
        coverImage: entry.data.coverImage,
        description: mergedDescription,
        serviceBadges: entry.data.serviceBadges,
        streamingLinks: entry.data.streamingLinks,
        featured: entry.data.featured,
        active: true,
        order: entry.data.order,
      });
    })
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
          if (mapped.active || includeInactive) {
            bySlug.set(mapped.slug, mapped);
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
