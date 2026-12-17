import type { SupabaseClient } from '@supabase/supabase-js';
import { createPublicSupabaseClient } from '../supabase';
import {
  aboutPageSchema,
  contactBannerSchema,
  homeHeroSchema,
  type SiteSectionKey,
  type SiteSectionsMap,
} from '../schemas';

export const DEFAULT_SITE_SECTIONS: SiteSectionsMap = {
  home_hero: {
    tag: 'ESTUDIO DE PRODUCCIÓN MUSICAL & MEZCLA',
    title: 'Sonido orgánico, calidez y precisión técnica para tus producciones discográficas.',
    image: 'https://res.cloudinary.com/sons84od/image/upload/v1797537660/centella/secciones/m2w8dgsergxlhg5i3vgo.jpg',
    fallbackImage: '/images-estudio/estudio-2.jpeg',
  },
  contact_banner: {
    text: '¿TIENES UN PROYECTO O ÁLBUM EN PUERTA? Escríbeme para agendar una sesión de evaluación de tu material.',
    buttonText: 'AGENDAR SESIÓN',
    image: 'https://res.cloudinary.com/sons84od/image/upload/v1797537722/centella/secciones/kwnwvbbiskyomacdsf2c.jpg',
    fallbackImage: '/images-estudio/estudio-5.jpeg',
    imagePosition: 'center 35%',
  },
  about_page: {
    tag: 'ACERCA DEL ESTUDIO & FILOSOFÍA SONORA',
    title: 'Espacio de experimentación y creación musical.',
    historyTag: 'HISTORIA',
    historyHeading: 'Fundado en Santiago de Chile',
    historyText:
      'Estudio Centella nace como un proyecto de producción musical independiente donde la tecnología y la sensibilidad artística conviven en equilibrio. La gran música se logra esculpiendo el sonido con paciencia y cuidando cada detalle de la producción.',
    approachTag: 'ENFOQUE DE TRABAJO',
    approachHeading: 'Traducción Transparente y Personalizada',
    approachText:
      'El entorno de trabajo está diseñado para ofrecer una escucha transparente y precisa. Cada producción, mezcla y masterización es tratada con dedicación directa uno a uno para que tu música traduzca fielmente en cualquier reproductor.',
    image: 'https://res.cloudinary.com/sons84od/image/upload/v1797537757/centella/secciones/u2vmehnfkd85f0h7icvb.jpg',
    fallbackImage: '/images-estudio/estudio-1.jpeg',
  },
};

const SECTION_SCHEMAS = {
  home_hero: homeHeroSchema,
  contact_banner: contactBannerSchema,
  about_page: aboutPageSchema,
} as const;

export async function getAllSiteSections(
  supabaseClient?: SupabaseClient | null
): Promise<SiteSectionsMap> {
  const result: SiteSectionsMap = {
    home_hero: { ...DEFAULT_SITE_SECTIONS.home_hero },
    contact_banner: { ...DEFAULT_SITE_SECTIONS.contact_banner },
    about_page: { ...DEFAULT_SITE_SECTIONS.about_page },
  };

  const supabase = supabaseClient ?? createPublicSupabaseClient();
  if (!supabase) return result;

  try {
    const { data, error } = await supabase.from('site_sections').select('key, content');
    if (error || !data) return result;

    for (const row of data as Array<{ key: string; content: unknown }>) {
      if (row.key === 'home_hero') {
        const parsed = homeHeroSchema.safeParse({
          ...DEFAULT_SITE_SECTIONS.home_hero,
          ...(typeof row.content === 'object' && row.content ? row.content : {}),
          fallbackImage: DEFAULT_SITE_SECTIONS.home_hero.fallbackImage,
        });
        if (parsed.success) result.home_hero = parsed.data;
      } else if (row.key === 'contact_banner') {
        const parsed = contactBannerSchema.safeParse({
          ...DEFAULT_SITE_SECTIONS.contact_banner,
          ...(typeof row.content === 'object' && row.content ? row.content : {}),
          fallbackImage: DEFAULT_SITE_SECTIONS.contact_banner.fallbackImage,
        });
        if (parsed.success) result.contact_banner = parsed.data;
      } else if (row.key === 'about_page') {
        const parsed = aboutPageSchema.safeParse({
          ...DEFAULT_SITE_SECTIONS.about_page,
          ...(typeof row.content === 'object' && row.content ? row.content : {}),
          fallbackImage: DEFAULT_SITE_SECTIONS.about_page.fallbackImage,
        });
        if (parsed.success) result.about_page = parsed.data;
      }
    }
  } catch (err) {
    console.warn('[site_sections] Error consultando Supabase, usando defaults locales:', err);
  }

  return result;
}

export async function getSiteSection<K extends SiteSectionKey>(
  key: K,
  supabaseClient?: SupabaseClient | null
): Promise<SiteSectionsMap[K]> {
  const all = await getAllSiteSections(supabaseClient);
  return all[key];
}

export function validateSectionContent(key: SiteSectionKey, content: unknown) {
  return SECTION_SCHEMAS[key].safeParse(content);
}
