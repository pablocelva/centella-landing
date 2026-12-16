import type { ImageMetadata } from 'astro';

const localCovers = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/covers/*.{jpeg,jpg,png,webp,avif}',
  { eager: true }
);

const localStudioImages = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/images-estudio/*.{jpeg,jpg,png,webp,avif}',
  { eager: true }
);

const CLOUDINARY_CLOUD_NAME = import.meta.env.PUBLIC_CLOUDINARY_CLOUD_NAME;

export interface CloudinaryTransformOptions {
  width?: number;
  quality?: 'auto' | number;
  format?: 'auto' | 'webp' | 'avif';
  crop?: 'limit' | 'fill' | 'scale';
}

/**
 * Detecta si una ruta corresponde a una URL remota (Cloudinary u otro CDN HTTPS).
 */
export function isRemoteImageUrl(imagePath?: string): boolean {
  if (!imagePath) return false;
  return /^https?:\/\//i.test(imagePath);
}

/**
 * Optimiza una URL de Cloudinary o un public_id agregando f_auto, q_auto y ancho máximo.
 * Si no es una URL de Cloudinary ni hay cloud_name configurado, retorna la URL tal cual.
 */
export function buildCloudinaryUrl(
  imageOrPublicId: string,
  options: CloudinaryTransformOptions = {}
): string {
  const { width = 900, quality = 'auto', format = 'auto', crop = 'limit' } = options;
  const transforms = `f_${format},q_${quality},w_${width},c_${crop}`;

  // Si ya es una URL completa de Cloudinary, inyecta las transformaciones tras /upload/
  if (imageOrPublicId.includes('res.cloudinary.com') && imageOrPublicId.includes('/upload/')) {
    if (imageOrPublicId.includes('/upload/f_')) return imageOrPublicId;
    return imageOrPublicId.replace('/upload/', `/upload/${transforms}/`);
  }

  // Si es otra URL externa (ej. Unsplash), devolver tal cual
  if (isRemoteImageUrl(imageOrPublicId)) {
    return imageOrPublicId;
  }

  // Si es un public_id de Cloudinary (ej. "centella/covers/mi-disco")
  if (CLOUDINARY_CLOUD_NAME && !imageOrPublicId.startsWith('/')) {
    return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/${transforms}/${imageOrPublicId}`;
  }

  return imageOrPublicId;
}

/**
 * Genera un srcset responsive para URLs de Cloudinary (ej. 320w, 520w, 760w).
 */
export function buildCloudinarySrcSet(
  imageOrPublicId: string,
  widths: number[] = [320, 520, 760]
): string | undefined {
  if (!imageOrPublicId.includes('res.cloudinary.com')) return undefined;
  return widths
    .map((w) => `${buildCloudinaryUrl(imageOrPublicId, { width: w, quality: 'auto' })} ${w}w`)
    .join(', ');
}

/**
 * Genera una mini-imagen desenfocada (~1-2 KB) para efecto blur-up (LQIP) mientras carga Cloudinary.
 */
export function buildCloudinaryLqip(imageOrPublicId: string): string | undefined {
  if (!imageOrPublicId.includes('res.cloudinary.com') || !imageOrPublicId.includes('/upload/')) {
    return undefined;
  }
  return imageOrPublicId.replace('/upload/', '/upload/f_auto,q_10,w_24,e_blur:600,c_limit/');
}

/**
 * Resuelve rutas de portadas o imágenes de estudio (ej. "/covers/archivo.jpg" o "/images-estudio/estudio-3.jpeg")
 * hacia el objeto ImageMetadata de src/assets para optimizarlas con <Image />.
 */
export function resolveCoverImage(imagePath?: string): ImageMetadata | undefined {
  if (!imagePath || isRemoteImageUrl(imagePath)) return undefined;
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

/**
 * Resolución unificada: prioriza Cloudinary/remoto si existe y cae a imagen local de src/assets/.
 */
export function resolveImageSource(
  imagePath?: string,
  options?: CloudinaryTransformOptions
): { type: 'remote'; url: string } | { type: 'local'; asset: ImageMetadata } | null {
  if (imagePath && (isRemoteImageUrl(imagePath) || (CLOUDINARY_CLOUD_NAME && !imagePath.startsWith('/')))) {
    return { type: 'remote', url: buildCloudinaryUrl(imagePath, options) };
  }

  const localAsset = resolveCoverImage(imagePath);
  if (localAsset) {
    return { type: 'local', asset: localAsset };
  }

  return null;
}
