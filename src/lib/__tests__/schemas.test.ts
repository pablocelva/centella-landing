import { describe, it, expect } from 'vitest';
import { proyectoSchema, servicioSchema } from '../schemas';

describe('CMS Zod Schemas', () => {
  it('valida un proyecto completo correctamente y aplica defaults', () => {
    const result = proyectoSchema.safeParse({
      slug: 'artista-single',
      title: 'Mi Single',
      artist: 'Artista Demo',
      year: '2026',
      category: 'Producción & Mezcla',
      coverImage: 'https://res.cloudinary.com/demo/image/upload/v1/centella/covers/demo.jpg',
      description: 'Producción musical grabada en Santiago.',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.featured).toBe(true);
      expect(result.data.active).toBe(true);
      expect(result.data.order).toBe(1);
      expect(result.data.serviceBadges).toEqual([]);
    }
  });

  it('rechaza un proyecto sin slug o sin título', () => {
    const result = proyectoSchema.safeParse({
      slug: '',
      title: '',
      artist: 'Artista',
      year: '2026',
      category: 'Mezcla',
      coverImage: '/covers/test.jpg',
      description: 'Desc',
    });

    expect(result.success).toBe(false);
  });

  it('valida un servicio con detalles y aplica defaults', () => {
    const result = servicioSchema.safeParse({
      slug: 'mezcla',
      number: '02',
      title: 'Mezcla',
      tagline: 'INGENIERÍA DE SONIDO',
      summary: 'Mezcla profesional estéreo y stems.',
      details: ['Balance tonal', 'Espacialidad estéreo'],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.active).toBe(true);
      expect(result.data.details).toHaveLength(2);
    }
  });
});
