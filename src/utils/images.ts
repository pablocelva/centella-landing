import type { ImageMetadata } from 'astro';

const localCovers = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/covers/*.{jpeg,jpg,png,webp,avif}',
  { eager: true }
);

const localStudioImages = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/images-estudio/*.{jpeg,jpg,png,webp,avif}',
  { eager: true }
);

/**
 * Resuelve rutas de portadas o imágenes de estudio (ej. "/covers/archivo.jpg" o "/images-estudio/estudio-3.jpeg")
 * hacia el objeto ImageMetadata de src/assets para optimizarlas con <Image />.
 */
export function resolveCoverImage(imagePath?: string): ImageMetadata | undefined {
  if (!imagePath) return undefined;
  const fileName = imagePath.split('/').pop();
  if (!fileName) return undefined;

  const coverMatch = localCovers[`/src/assets/covers/${fileName}`]?.default;
  if (coverMatch) return coverMatch;

  const studioMatch = localStudioImages[`/src/assets/images-estudio/${fileName}`]?.default;
  if (studioMatch) return studioMatch;

  return undefined;
}

/**
 * Resuelve la imagen correspondiente a un servicio tanto por su frontmatter como por su slug/id.
 */
export function resolveServiceStudioImage(serviceId: string, frontmatterImage?: string): ImageMetadata | undefined {
  const fromFrontmatter = resolveCoverImage(frontmatterImage);
  if (fromFrontmatter) return fromFrontmatter;

  if (serviceId.includes('produccion')) {
    return localStudioImages['/src/assets/images-estudio/estudio-4.jpeg']?.default;
  }
  if (serviceId.includes('mezcla')) {
    return localStudioImages['/src/assets/images-estudio/estudio-3.jpeg']?.default;
  }
  if (serviceId.includes('consultoria')) {
    return localStudioImages['/src/assets/images-estudio/estudio-2.jpeg']?.default;
  }
  return undefined;
}
