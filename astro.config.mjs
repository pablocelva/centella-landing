import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify';

// https://astro.build/config
export default defineConfig({
  site: 'https://centella-estudio.example.com',
  output: 'static',
  adapter: netlify(),
  compressHTML: true,
  scopedStyleStrategy: 'attribute',
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover'
  },
  vite: {
    ssr: {
      noExternal: ['@supabase/ssr', '@supabase/supabase-js']
    }
  }
});

