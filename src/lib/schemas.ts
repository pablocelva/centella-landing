import { z } from 'astro/zod';

export const PROYECTO_CATEGORIES = ['Álbum', 'EP', 'Single'] as const;
export type ProyectoCategory = (typeof PROYECTO_CATEGORIES)[number];

export const serviceBadgeSchema = z.object({
  slug: z.string().min(1),
  label: z.string().min(1),
});

export const streamingLinkSchema = z.object({
  platform: z.string().min(1),
  url: z.string().min(1),
});

export const proyectoSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  artist: z.string().min(1),
  releaseDate: z.string().min(4),
  category: z.enum(PROYECTO_CATEGORIES),
  coverImage: z.string().min(1),
  fallbackCoverImage: z.string().optional(),
  description: z.string().default(''),
  serviceBadges: z.array(serviceBadgeSchema).min(1, 'Selecciona al menos un servicio'),
  streamingLinks: z.array(streamingLinkSchema).min(1, 'Agrega al menos un enlace de streaming'),
  featured: z.boolean().default(false),
  active: z.boolean().default(true),
  order: z.number().int().optional(),
});

export type ProyectoItem = z.infer<typeof proyectoSchema>;

export const servicePlanSchema = z.object({
  name: z.string().min(1),
  scope: z.string().optional(),
  description: z.string().min(1),
  details: z.array(z.string()).optional(),
  profile: z.array(z.string()).optional(),
  requirements: z.array(z.string()).optional(),
  basePrice: z.string().min(1),
  basePriceLabel: z.string().optional(),
  promoMixPrice: z.string().optional(),
  totalPromoPrice: z.string().optional(),
  bulkPrice: z.string().optional(),
  bulkLabel: z.string().optional(),
  highlight: z.boolean().default(false),
});

export type ServicePlanItem = z.infer<typeof servicePlanSchema>;

export const servicioSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  tagline: z.string().min(1),
  summary: z.string().min(1),
  details: z.array(z.string()).default([]),
  image: z.string().optional(),
  fallbackImage: z.string().optional(),
  note: z.string().optional(),
  plans: z.array(servicePlanSchema).optional(),
  active: z.boolean().default(true),
  order: z.number().int().default(1),
});

export type ServicioItem = z.infer<typeof servicioSchema>;
