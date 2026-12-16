# Arquitectura Técnica — Estudio Centella

## 1. Paradigma: Jamstack Híbrido / Serverless BaaS
El proyecto utiliza **Astro 7.5** con el adaptador oficial **`@astrojs/netlify`** en modo `output: 'static'`, lo que habilita un modelo híbrido óptimo:
- **Sitio público (`/`, `/proyectos/*`, `/servicios/*`, `/acerca-de`, `/contacto`):** 100% prerenderizado en build-time (SSG). Cero latencia de base de datos en cada visita, SEO técnico completo y carga instantánea desde la CDN de Netlify.
- **CMS y APIs (`/admin/*`, `/api/*`):** marcados con `export const prerender = false` para ejecutarse como **Netlify Functions (SSR)** solo cuando el administrador inicia sesión o guarda cambios.
- **Publicación bajo demanda:** al editar contenido en `/admin`, el cliente guarda en Supabase y presiona **PUBLICAR CAMBIOS**, disparando un **Netlify Build Hook** que regenera el sitio estático en ~15–30s.

---

## 2. Flujo de Datos con Fallback Resiliente
```text
Supabase (PostgreSQL + RLS)  ──┐
                               ├──> src/lib/data/*.ts (Validación Zod + Fusión por slug) ──> Páginas Astro
src/content/*.md (Local)     ──┘
```
- **Prioridad:** cualquier registro activo en Supabase sobrescribe o amplía los `.md` locales.
- **Borradores (`active = false`):** las políticas **RLS** de Postgres ocultan automáticamente registros inactivos al cliente anónimo público; `/admin` consulta con el cliente autenticado (`includeInactive: true`) para verlos y reactivarlos.
- **Resiliencia:** si faltan variables `.env` (por ejemplo, al clonar el repo para evaluar en local) o si Supabase no responde, el sitio compila automáticamente con los `.md` y assets locales sin romperse.

---

## 3. Estructura de Archivos por Capas

```text
├── .github/workflows/
│   └── ci.yml                       # Pipeline CI: astro check -> vitest -> astro build
├── docs/
│    └── guides/
│    │   ├── architecture.md              # Este documento
│    │   ├── services-setup.md            # Guía de configuración Supabase, Cloudinary y Netlify
│    │   └── testing-and-ci.md            # Estrategia de QA, Vitest y Playwright
│    └── proposals/
│        └── backup-y-fallback-multicapa.md
├── e2e/
│   └── smoke.spec.ts                # Tests E2E con Playwright (rutas públicas + seguridad /admin)
├── supabase/
│   └── schema.sql                   # Tablas (admin_users, proyectos, servicios), índices y RLS
├── src/
│   ├── assets/                      # Imágenes locales optimizadas a WebP (covers y estudio)
│   ├── components/
│   │   ├── admin/                   # Formularios modulares del CMS (ProyectoForm, ServicioForm)
│   │   ├── ContactBanner.astro      # Banner CTA global reutilizable
│   │   ├── Header.astro / Footer.astro
│   │   ├── ProjectGridCard.astro    # Card de catálogo (Cloudinary + fallback local)
│   │   ├── ProjectsCarousel.astro   # Carrusel infinito modularizado
│   │   └── ServiceCard.astro        # Card de servicios con imagen lateral
│   ├── content/                     # Content Collections locales (fallback versionado en Git)
│   ├── layouts/
│   │   ├── Layout.astro             # Layout público con View Transitions y SEO
│   │   └── AdminLayout.astro        # Layout privado del CMS (noindex, nofollow)
│   ├── lib/
│   │   ├── client/                  # Módulos TS cliente (carousel.ts, adminCms.ts, cloudinaryUpload.ts)
│   │   ├── data/                    # Repositorios Supabase + fallback (proyectos.ts, servicios.ts)
│   │   ├── schemas.ts               # Contratos de datos únicos con Zod
│   │   └── supabase.ts              # Clientes SSG (público) y SSR (cookies HttpOnly)
│   ├── pages/
│   │   ├── admin/                   # /admin/login y dashboard /admin
│   │   ├── api/                     # Endpoints auth, cloudinary/sign y CRUD admin
│   │   ├── proyectos/               # Catálogo y detalle /proyectos/[slug]
│   │   ├── servicios/               # Listado y detalle /servicios/[slug]
│   │   ├── index.astro              # Home
│   │   ├── acerca-de.astro          # Filosofía del estudio
│   │   └── contacto.astro           # Formulario de contacto
│   ├── utils/
│   │   └── images.ts                # Helper Cloudinary (f_auto,q_auto) + fallback src/assets/
│   └── middleware.ts                # Protección /admin y /api/* (CSRF, getUser, admin_users, no-store)
├── astro.config.mjs                 # Configuración híbrida + @astrojs/netlify
├── netlify.toml                     # Headers de seguridad y caché inmutable /_astro/*
├── playwright.config.ts             # Configuración E2E Chromium
└── vitest.config.ts                 # Configuración unit tests con Astro
```

---

## 4. Seguridad y Rendimiento Aplicados
- **Autenticación en servidor:** sesiones almacenadas en cookies `HttpOnly`, `Secure` (producción) y `SameSite=Lax` vía `@supabase/ssr`. Validación estricta con `supabase.auth.getUser()` en `src/middleware.ts`.
- **Protección contra bfcache:** `Cache-Control: no-store, no-cache, must-revalidate, private` en todas las respuestas autenticadas de `/admin/*` y `/api/*`.
- **Subidas firmadas (Signed Uploads):** `CLOUDINARY_API_SECRET` solo existe en el servidor (`/api/cloudinary/sign` genera la firma SHA-1 temporal).
- **Optimización Web:** imágenes locales procesadas a WebP por Astro (`<Image />`), URLs de Cloudinary con `f_auto,q_auto,w_...,c_limit`, `ResizeObserver` + `IntersectionObserver` en el carrusel y caché inmutable de 1 año en `/_astro/*`.
