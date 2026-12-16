import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const proyectos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/proyectos' }),
  schema: z.object({
    title: z.string(),
    artist: z.string(),
    releaseDate: z.string(),
    category: z.enum(['Álbum', 'EP', 'Single']),
    coverImage: z.string(),
    fallbackCoverImage: z.string().optional(),
    description: z.string().default(''),
    serviceBadges: z.array(z.object({
      slug: z.string(),
      label: z.string()
    })),
    streamingLinks: z.array(z.object({
      platform: z.string(),
      url: z.string()
    })),
    featured: z.boolean().default(false),
    order: z.number().optional()
  })
});

const planSchema = z.object({
  name: z.string(),
  sessions: z.string().optional(),
  subtitle: z.string().optional(),
  description: z.string(),
  details: z.array(z.string()).or(z.string().transform(val => [val])).optional(),
  profile: z.array(z.string()).or(z.string().transform(val => [val])).optional(),
  requirements: z.array(z.string()).optional(),
  basePrice: z.string(),
  basePriceLabel: z.string().optional(),
  promoMixPrice: z.string().optional(),
  totalPromoPrice: z.string().optional(),
  bulkPrice: z.string().optional(),
  bulkLabel: z.string().optional(),
  highlight: z.boolean().default(false)
});

const servicios = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/servicios' }),
  schema: z.object({
    title: z.string(),
    number: z.string(),
    summary: z.string(),
    details: z.array(z.string()),
    tagline: z.string(),
    active: z.boolean().default(true),
    order: z.number().default(1),
    image: z.string().optional(),
    note: z.string().optional(),
    plans: z.array(planSchema).optional()
  })
});

export const collections = {
  proyectos,
  servicios
};
