# Estudio Centella — Web, Catálogo Discográfico & Admin CMS (Jamstack Híbrido)

![Astro](https://img.shields.io/badge/Astro-7.5.1-BC52EE?style=flat-square&logo=astro&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20RLS-3FCF8E?style=flat-square&logo=supabase&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Cloudinary-Signed%20Uploads-3448C5?style=flat-square&logo=cloudinary&logoColor=white)
![Netlify](https://img.shields.io/badge/Netlify-Hybrid%20SSR%20%2B%20SSG-00C7B7?style=flat-square&logo=netlify&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24%20LTS-339933?style=flat-square&logo=node.js&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-11-F69220?style=flat-square&logo=pnpm&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-11%2F11%20passed-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright%20E2E-2%2F2%20passed-2EAD33?style=flat-square&logo=playwright&logoColor=white)
![CI/CD](https://img.shields.io/badge/GitHub%20Actions-CI%20%2B%20Netlify%20CD-2088FF?style=flat-square&logo=githubactions&logoColor=white)
![Coverage](https://img.shields.io/badge/Core%20Logic%20Coverage-Schemas%20%7C%20Repos%20%7C%20Images%20%7C%20E2E-success?style=flat-square)

Aplicación web híbrida, catálogo discográfico y **CMS autoadministrable** para **Estudio Centella** (producción musical, mezcla y consultoría artística en Santiago, Chile), construida bajo una arquitectura **Jamstack Híbrida / Serverless BaaS** enfocada en rendimiento extremo, seguridad en servidor, resiliencia con fallback local y mantenibilidad modular.

---

## Índice

1. [Decisiones de Ingeniería](#decisiones-de-ingeniería)
2. [Inicio Rápido (sin credenciales requeridas)](#inicio-rápido-sin-credenciales-requeridas)
3. [Stack Tecnológico y Arquitectura por Capas](#stack-tecnológico-y-arquitectura-por-capas)
4. [Sistema de Diseño y Textura Visual](#sistema-de-diseño-y-textura-visual)
5. [Colecciones de Contenido, Supabase y Validación (Zod)](#colecciones-de-contenido-supabase-y-validación-zod)
6. [Optimizaciones de Rendimiento](#optimizaciones-de-rendimiento)
7. [Seguridad, Testing y CI/CD](#seguridad-testing-y-cicd)
8. [Despliegue en Netlify](#despliegue-en-netlify)
9. [Documentación Detallada (`docs/`)](#documentación-detallada-docs)

---

## Decisiones de Ingeniería

Este proyecto resuelve un sitio corporativo + portafolio + panel administrador de producción **sin sobre-ingeniería ni costos de servidor**, aplicando estándares modernos:

- **Arquitectura Híbrida (`@astrojs/netlify`):** todo el sitio público (`/`, `/proyectos/*`, `/servicios/*`, `/acerca-de`, `/contacto`) se compila a **HTML estático (SSG)** con cero bundle de frameworks JS en cliente; únicamente `/admin/*` y `/api/*` corren como **Serverless Functions (SSR)** bajo demanda.
- **Resiliencia Total (Fallback Automático):** la capa de repositorios (`src/lib/data/`) consulta **Supabase** y fusiona por `slug` con las **Content Collections locales (`src/content/`)**. Si no hay credenciales `.env` o si un servicio externo falla, el sitio sigue compilando y operando sin caídas.
- **Seguridad End-to-End:**
  - Sesiones de administrador en **cookies `HttpOnly`, `Secure` y `SameSite=Lax`** (`@supabase/ssr`), nunca en `localStorage`.
  - Middleware de servidor (`src/middleware.ts`) con verificación `supabase.auth.getUser()`, lista blanca `public.admin_users`, protección CSRF por origen y `Cache-Control: no-store` contra *bfcache*.
  - **Row Level Security (RLS)** en PostgreSQL y **Signed Uploads (SHA-1)** en Cloudinary sin exponer `CLOUDINARY_API_SECRET`.
- **Rendimiento & SEO:** imágenes optimizadas a WebP/AVIF (`<Image />` + Cloudinary `f_auto,q_auto`), View Transitions nativas, prefetch inteligente, caché inmutable de 1 año en `/_astro/*` y `noindex, nofollow` en `/admin`.
- **Calidad & CI/CD:** código modular (< 250 líneas por componente), validación de contratos con **Zod**, tests unitarios con **Vitest**, E2E con **Playwright** y pipeline automático en **GitHub Actions + Netlify**.

---

## Inicio Rápido (sin credenciales requeridas)

Puedes levantar el sitio completo en menos de 1 minuto; el fallback local se activa automáticamente si no existe `.env`:

```bash
git clone <url-del-repositorio>
cd centella-prod
pnpm install
pnpm dev
```

Abre `http://localhost:4321` en tu navegador. *(Para activar el CMS `/admin` con Supabase y Cloudinary, copia `.env.example` a `.env` siguiendo [`docs/guides/services-setup.md`](docs/guides/services-setup.md)).*

### Comandos principales

| Comando | Descripción |
| :--- | :--- |
| `pnpm dev` | Servidor de desarrollo en `http://localhost:4321` |
| `pnpm check` | Verificación estricta de TypeScript y plantillas `.astro` (`@astrojs/check`) |
| `pnpm test` | Ejecuta los 11 tests unitarios con **Vitest** |
| `pnpm test:e2e` | Ejecuta los 2 tests E2E en Chromium con **Playwright** |
| `pnpm build` | Compila rutas estáticas, imágenes WebP y función SSR de Netlify en `dist/` |
| `pnpm preview` | Previsualiza el build de producción |

---

## Stack Tecnológico y Arquitectura por Capas

- **Modelo Híbrido (`@astrojs/netlify`):** el sitio público se prerenderiza a HTML estático (SSG) y solo `/admin/*` y `/api/*` se ejecutan en servidor (SSR).
- **Navegación y Audio Generativo:** View Transitions (`<ClientRouter />`), prefetch inteligente y sintetizador ambiental generativo con **Web Audio API** persistente entre páginas (`transition:persist`).
- **Modularidad:** componentes y módulos acotados (< 250 líneas), estilos aislados con CSS Modules y lógica cliente desacoplada en `src/lib/client/`.

| Capa | Ubicación | Responsabilidad |
| :--- | :--- | :--- |
| **Presentación & UI** | `src/pages/`, `src/components/`, `src/layouts/` | Páginas SSG públicas, panel `/admin` modularizado y CSS Modules |
| **Lógica Cliente** | `src/lib/client/` | Módulos TS puros (`carousel.ts`, `adminCms.ts`, `cloudinaryUpload.ts`) |
| **API & Seguridad** | `src/middleware.ts`, `src/pages/api/` | Auth `HttpOnly`, firma Cloudinary SHA-1, CRUD Zod y Build Hook |
| **Datos & Contratos** | `src/lib/schemas.ts`, `src/lib/data/`, `src/utils/images.ts` | Validación Zod, repositorios Supabase + fallback local y helper Cloudinary |
| **Infraestructura & QA** | `supabase/schema.sql`, `netlify.toml`, `.github/workflows/ci.yml`, `e2e/` | Esquema PostgreSQL + RLS, headers CDN, CI/CD y suite de pruebas |

---

## Sistema de Diseño y Textura Visual

La identidad visual emplea una paleta editorial cálida y minimalista definida con variables CSS en `src/styles/global.css`:

```css
:root {
  --bg-canvas: #f8f7f4;
  --bg-card: #f1efea;
  --bg-card-hover: #eae7e0;
  --bg-dark: #161616;
  --text-main: #141414;
  --text-muted: #5e5d59;
  --text-light: #96938a;
  --text-inverse: #f8f7f4;
  --border-subtle: #e2ded5;
  --border-strong: #141414;
  --accent-stone: #d4cfc3;
  --max-width: 1200px;
}
```

- **Grano de Papel (`body::before`):** superposición fija (`pointer-events: none`) con filtro SVG `feTurbulence` en mosaicos de `160x160px`.
- **Retícula de Puntos (`body::after`):** patrón sutil de `24x24px` generado con `radial-gradient`.
- **Tipografías de Sistema:** pilas nativas `sans-serif`, `serif` y `monospace` sin descarga de fuentes externas que bloqueen el primer pintado.

---

## Colecciones de Contenido, Supabase y Validación (Zod)

Los contratos de datos se validan con **Zod** tanto en build-time (`src/content.config.ts`) como en runtime (`src/lib/schemas.ts`), fusionando **Supabase** (prioridad) con **Content Collections locales** (`src/content/*.md`) como fallback automático:

- **`proyectos` (`public.proyectos` + `src/content/proyectos/*.md`):** `slug`, `title`, `artist`, `releaseDate`, `category` (`Álbum | EP | Single`), `coverImage`, `fallbackCoverImage`, `description`, `serviceBadges`, `streamingLinks`, `featured`, `active`, `order`. Las portadas se renderizan con `SmartCoverImage.astro` (Cloudinary `srcset` + LQIP blur-up + fallback local en 3 capas).
- **`servicios` (`public.servicios` + `src/content/servicios/*.md`):** `slug`, `number`, `title`, `tagline`, `summary`, `details`, `image`, `note`, `plans`, `active`, `order`.

---

## Optimizaciones de Rendimiento

1. **Imágenes WebP/AVIF (~96% de ahorro):** las portadas locales en `src/assets/` se procesan en build-time con `<Image />` y Sharp (`~6.6 MB` -> `~257 KB` en Home); las imágenes del CMS se entregan desde Cloudinary con `f_auto,q_auto,w_...,c_limit`.
2. **LCP y CLS = 0:** `loading="eager"` + `fetchpriority="high"` sobre el pliegue, `loading="lazy"` + `fetchpriority="low"` fuera de pantalla y atributos `width`/`height` explícitos.
3. **Fluidez en Safari (macOS) y View Transitions:** filtro `feTurbulence` optimizado (`numOctaves='1'`, mosaico `160x160px`) y transición única de opacidad sobre `root` (`120ms`/`150ms`).
4. **Hilo Principal Despejado:** listeners con guardia singleton en `window`, `ResizeObserver` en caché para el carrusel e `IntersectionObserver` + `astro:before-preparation` para pausar `requestAnimationFrame` al salir del viewport o navegar.
5. **Prefetch y Caché Inmutable:** `prefetchAll: true` (`hover`) + `data-astro-prefetch="viewport"` en navegación principal y `Cache-Control: public, max-age=31536000, immutable` en `/_astro/*`.

---

## Seguridad, Testing y CI/CD

- **Seguridad:** sesiones en cookies `HttpOnly`, `Secure` y `SameSite=Lax` (`@supabase/ssr`), verificación `supabase.auth.getUser()` + `public.admin_users`, protección CSRF por origen, `Cache-Control: no-store` contra *bfcache*, políticas **RLS** en PostgreSQL y **Signed Uploads (SHA-1)** en Cloudinary.
- **Testing:** `11` tests unitarios en **Vitest** (esquemas Zod, repositorios con fallback, helper Cloudinary) + `2` tests E2E en **Playwright** (rutas públicas sin errores JS y protección de `/admin` y `/api/admin/*`).
- **CI/CD:** GitHub Actions (`.github/workflows/ci.yml`) ejecuta `pnpm check` -> `pnpm test` -> `pnpm build` en cada push/PR a `main`, integrado con deploy continuo y *Deploy Previews* en Netlify.

---

## Despliegue en Netlify

`netlify.toml` define Node.js 24, cabeceras de seguridad y caché inmutable para activos compilados:

```toml
[build]
  command = "pnpm build"
  publish = "dist"

[build.environment]
  NODE_VERSION = "24"

[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "DENY"
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"

[[headers]]
  for = "/_astro/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
```

Los cambios guardados desde `/admin` se publican en producción mediante un **Netlify Build Hook** (`NETLIFY_BUILD_HOOK_URL`).

---

## Documentación Detallada (`docs/`)

Para mantener este README conciso, toda la documentación técnica profunda vive en `docs/`:

- **[Guía de Arquitectura y Árbol de Archivos](docs/guides/architecture.md)** — flujo híbrido SSG/SSR, árbol completo del proyecto, seguridad y rendimiento.
- **[Guía de Configuración de Servicios](docs/guides/services-setup.md)** — guía paso a paso para Supabase (SQL + RLS + Auth), Cloudinary y Netlify.
- **[Guía de Testing, QA y CI/CD](docs/guides/testing-and-ci.md)** — detalle de Vitest, Playwright E2E y pipeline de GitHub Actions.
- **[Propuesta: Backup Automático y Fallback Multicapa](docs/proposals/backup-y-fallback-multicapa.md)** — hoja de ruta para sincronización periódica de Supabase hacia Git y fallback de imágenes en 3 niveles.
