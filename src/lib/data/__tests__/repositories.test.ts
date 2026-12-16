import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('astro:content', () => ({
  getCollection: vi.fn(async (name: string) => {
    if (name === 'servicios') {
      return [
        {
          id: 'mezcla',
          body: '',
          data: {
            number: '02',
            title: 'Mezcla Local',
            tagline: 'INGENIERÍA',
            summary: 'Resumen local',
            details: ['Detalle 1'],
            active: true,
            order: 2,
          },
        },
      ];
    }
    return [
      {
        id: 'disco-local',
        body: '',
        data: {
          title: 'Disco Local',
          artist: 'Artista Local',
          releaseDate: '2025-01-01',
          category: 'Álbum',
          coverImage: '/covers/local.jpg',
          description: 'Desc local',
          serviceBadges: [{ slug: 'mezcla', label: 'Mezcla' }],
          streamingLinks: [{ platform: 'Spotify', url: 'https://open.spotify.com/album/1' }],
          specs: [],
          featured: true,
          order: 1,
        },
      },
    ];
  }),
}));

vi.mock('../../supabase', () => ({
  createPublicSupabaseClient: vi.fn(() => null),
}));

import { getServicios } from '../servicios';
import { getProyectos } from '../proyectos';

describe('Data Repositories (Supabase merge + Local fallback)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('usa el fallback local cuando Supabase no está configurado', async () => {
    const servicios = await getServicios();
    expect(servicios).toHaveLength(1);
    expect(servicios[0].slug).toBe('mezcla');

    const proyectos = await getProyectos();
    expect(proyectos).toHaveLength(1);
    expect(proyectos[0].slug).toBe('disco-local');
  });

  it('fusiona Supabase sobre local y oculta registros inactivos en vista pública', async () => {
    const mockSupabase = {
      from: () => ({
        select: () => ({
          order: async () => ({
            data: [
              {
                slug: 'mezcla',
                number: '02',
                title: 'Mezcla Editada en Supabase',
                tagline: 'INGENIERÍA',
                summary: 'Resumen remoto',
                details: ['Detalle remoto'],
                image: null,
                note: null,
                plans: [],
                body: '',
                active: true,
                order: 1,
              },
              {
                slug: 'prueba-oculta',
                number: '04',
                title: 'Prueba Oculta',
                tagline: 'TEST',
                summary: 'No debe verse en público',
                details: [],
                image: null,
                note: null,
                plans: [],
                body: '',
                active: false,
                order: 4,
              },
            ],
            error: null,
          }),
        }),
      }),
    };

    const publicServicios = await getServicios({
      includeInactive: false,
      supabaseClient: mockSupabase as never,
    });
    expect(publicServicios).toHaveLength(1);
    expect(publicServicios[0].title).toBe('Mezcla Editada en Supabase');

    const adminServicios = await getServicios({
      includeInactive: true,
      supabaseClient: mockSupabase as never,
    });
    expect(adminServicios).toHaveLength(2);
    expect(adminServicios.find((s) => s.slug === 'prueba-oculta')?.active).toBe(false);
  });
});
