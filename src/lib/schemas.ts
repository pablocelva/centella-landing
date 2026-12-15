import { z } from 'astro/zod';

export const serviceBadgeSchema = z.object({
  slug: z.string().min(1),
  label: z.string().min(1),
});

export const streamingLinkSchema = z.object({
  platform: z.string().min(1),
  url: z.string().min(1),
});

export const specItemSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
});

export const proyectoSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  artist: z.string().min(1),
  year: z.string().min(1),
  category: z.string().min(1),
  coverImage: z.string().min(1),
  description: z.string().min(1),
  body: z.string().default(''),
  serviceBadges: z.array(serviceBadgeSchema).default([]),
  streamingLinks: z.array(streamingLinkSchema).default([]),
  specs: z.array(specItemSchema).default([]),
  featured: z.boolean().default(true),
  active: z.boolean().default(true),
  order: z.number().int().default(1),
});

export type ProyectoItem = z.infer<typeof proyectoSchema>;

export const servicePlanSchema = z.object({
  name: z.string().min(1),
  sessions: z.string().optional(),
  subtitle: z.string().optional(),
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

export const servicioSchema = z.object({
  slug: z.string().min(1),
  number: z.string().min(1),
  title: z.string().min(1),
  tagline: z.string().min(1),
  summary: z.string().min(1),
  details: z.array(z.string()).default([]),
  image: z.string().optional(),
  note: z.string().optional(),
  plans: z.array(servicePlanSchema).optional(),
  body: z.string().default(''),
  active: z.boolean().default(true),
  order: z.number().int().default(1),
});

export type ServicioItem = z.infer<typeof servicioSchema>;
