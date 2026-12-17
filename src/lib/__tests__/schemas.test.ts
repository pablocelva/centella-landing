import { describe, it, expect } from 'vitest';
import {
  contactBannerSchema,
  homeHeroSchema,
  proyectoSchema,
  servicioSchema,
} from '../schemas';

describe('CMS Zod Schemas (V2)', () => {
  it('valida un proyecto V2 completo correctamente y aplica defaults', () => {
    const result = proyectoSchema.safeParse({
      slug: 'artista-single',
      title: 'Mi Single',
      artist: 'Artista Demo',
      releaseDate: '2026-05-14',
      category: 'Single',
      coverImage: 'https://res.cloudinary.com/demo/image/upload/v1/centella/covers/demo.jpg',
      serviceBadges: [{ slug: 'mezcla', label: 'Mezcla' }],
      streamingLinks: [{ platform: 'Spotify', url: 'https://open.spotify.com/track/123' }],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.description).toBe('');
      expect(result.data.featured).toBe(false);
      expect(result.data.active).toBe(true);
      expect(result.data.order).toBeUndefined();
    }
  });

  it('rechaza un proyecto sin serviceBadges, sin streamingLinks o con formato inválido', () => {
    const result = proyectoSchema.safeParse({
      slug: 'test',
      title: 'Test',
      artist: 'Artista',
      releaseDate: '2026-01-01',
      category: 'OtroFormato',
      coverImage: '/covers/test.jpg',
      serviceBadges: [],
      streamingLinks: [],
    });

    expect(result.success).toBe(false);
  });

  it('valida un servicio V2 con planes (scope + precios opcionales) y aplica defaults', () => {
    const result = servicioSchema.safeParse({
      slug: 'mezcla',
      title: 'Mezcla',
      tagline: 'INGENIERÍA DE SONIDO',
      summary: 'Mezcla profesional estéreo y stems.',
      details: ['Balance tonal', 'Espacialidad estéreo'],
      note: '*Nota de prueba',
      plans: [
        {
          name: 'Mezcla estándar',
          scope: 'Hasta 40 pistas de audio',
          description: 'Plan completo',
          basePrice: '$150.000',
          bulkLabel: 'DE 3 EN ADELANTE:',
          bulkPrice: '$135.000',
        },
      ],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.active).toBe(true);
      expect(result.data.details).toHaveLength(2);
      expect(result.data.plans?.[0].scope).toBe('Hasta 40 pistas de audio');
      expect(result.data.plans?.[0].highlight).toBe(false);
    }
  });

  it('valida secciones del sitio (home_hero y contact_banner) con defaults de fallback', () => {
    const hero = homeHeroSchema.safeParse({
      tag: 'ESTUDIO CENTELLA',
      title: 'Sonido orgánico',
      image: 'https://res.cloudinary.com/demo/image/upload/v1/centella/estudio/hero.jpg',
    });
    expect(hero.success).toBe(true);
    if (hero.success) {
      expect(hero.data.fallbackImage).toBe('/images-estudio/estudio-2.jpeg');
    }

    const banner = contactBannerSchema.safeParse({
      text: 'Escríbeme para agendar',
      buttonText: 'AGENDAR',
      image: 'https://res.cloudinary.com/demo/image/upload/v1/centella/estudio/cta.jpg',
    });
    expect(banner.success).toBe(true);
    if (banner.success) {
      expect(banner.data.imagePosition).toBe('center 35%');
      expect(banner.data.fallbackImage).toBe('/images-estudio/estudio-5.jpeg');
    }
  });
});
