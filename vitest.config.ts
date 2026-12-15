import { getViteConfig } from 'astro/config';

export default getViteConfig({
  // @ts-expect-error Vitest extends Vite's UserConfig with `test`
  test: {
    include: ['src/**/*.test.ts'],
  },
});
