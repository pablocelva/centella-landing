import { describe, it, expect } from 'vitest';
import {
  buildCloudinaryLqip,
  buildCloudinarySrcSet,
  buildCloudinaryUrl,
  isRemoteImageUrl,
  resolveCoverImage,
  resolveImageSource,
} from '../images';

describe('Cloudinary & Local Fallback Image Helpers', () => {
  it('detecta correctamente URLs remotas HTTP/HTTPS', () => {
    expect(isRemoteImageUrl('https://res.cloudinary.com/demo/image/upload/v1/foto.jpg')).toBe(true);
    expect(isRemoteImageUrl('/covers/local.jpg')).toBe(false);
    expect(isRemoteImageUrl(undefined)).toBe(false);
  });

  it('inyecta f_auto, q_auto y ancho en URLs de Cloudinary', () => {
    const url = 'https://res.cloudinary.com/demo/image/upload/v123/centella/covers/disco.jpg';
    const optimized = buildCloudinaryUrl(url, { width: 800 });
    expect(optimized).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800,c_limit/v123/centella/covers/disco.jpg'
    );
  });

  it('no duplica transformaciones si la URL de Cloudinary ya tiene f_', () => {
    const alreadyOptimized =
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_600/v123/disco.jpg';
    expect(buildCloudinaryUrl(alreadyOptimized, { width: 800 })).toBe(alreadyOptimized);
  });

  it('resuelve fallback local desde src/assets para imágenes del repositorio', () => {
    const local = resolveCoverImage('/images-estudio/estudio-2.jpeg');
    expect(local).toBeDefined();

    const resolved = resolveImageSource('/images-estudio/estudio-2.jpeg');
    expect(resolved?.type).toBe('local');
  });

  it('prioriza URL remota de Cloudinary en resolveImageSource', () => {
    const url = 'https://res.cloudinary.com/demo/image/upload/v1/centella/covers/test.jpg';
    const resolved = resolveImageSource(url, { width: 640 });
    expect(resolved).toEqual({
      type: 'remote',
      url: 'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_640,c_limit/v1/centella/covers/test.jpg',
    });
  });

  it('genera srcset responsive y LQIP blur-up para URLs de Cloudinary', () => {
    const url = 'https://res.cloudinary.com/demo/image/upload/v1/centella/covers/test.jpg';
    const srcset = buildCloudinarySrcSet(url, [320, 520]);
    expect(srcset).toContain('w_320,c_limit/v1/centella/covers/test.jpg 320w');
    expect(srcset).toContain('w_520,c_limit/v1/centella/covers/test.jpg 520w');

    const lqip = buildCloudinaryLqip(url);
    expect(lqip).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_10,w_24,e_blur:600,c_limit/v1/centella/covers/test.jpg'
    );
  });
});
