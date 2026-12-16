# AGENTS.md — Guía para Agentes de IA (Estudio Centella)

Este documento define el contexto técnico, convenciones y reglas obligatorias para trabajar en este repositorio.

---

## 1. Stack y Entorno
- **Framework:** Astro `7.5.1` en modo híbrido (`output: 'static'` + `@astrojs/netlify`).
- **Lenguaje y Estilos:** TypeScript (`astro/tsconfigs/strict`), CSS Modules (`*.module.css`) y tokens globales en `src/styles/global.css`.
- **Servicios:** Supabase (`@supabase/supabase-js` + `@supabase/ssr`), Cloudinary (Signed Uploads SHA-1 sin SDK cliente) y Netlify Build Hooks.
- **Runtime / Gestor:** Node.js `24` LTS y `pnpm 11` (en Windows PowerShell usar `pnpm.cmd` si la política de ejecución bloquea `.ps1`).

---

## 2. Arquitectura y Modularización
- **Regla de tamaño:** mantener los archivos `.astro`, `.ts` y `.module.css` por debajo de **~250–300 líneas**. Extraer lógica cliente a `src/lib/client/*.ts` y sub-componentes del CMS a `src/components/admin/`.
- **Sitio público vs. CMS:**
  - Todas las rutas públicas son **SSG** (no agregar `export const prerender = false` fuera de `/admin/*` y `/api/*`).
  - Todas las páginas públicas deben leer datos a través de `src/lib/data/proyectos.ts` (`getProyectos()`) y `src/lib/data/servicios.ts` (`getServicios()`), nunca acoplarse solo a `getCollection()` sin mantener la fusión Supabase + fallback local.
- **Imágenes:** usar `resolveImageSource()` de `src/utils/images.ts` para soportar URLs de Cloudinary (`f_auto,q_auto`) con fallback a `src/assets/`.

---

## 3. Reglas de Seguridad (No Negociables)
- **Sesiones:** siempre en cookies `HttpOnly`, `Secure` (producción) y `SameSite=Lax` vía `createSupabaseServerClient()` (`src/lib/supabase.ts`). Nunca guardar tokens en `localStorage`.
- **Autenticación en servidor:** validar siempre con `supabase.auth.getUser()` + verificación en `public.admin_users` dentro de `src/middleware.ts` (nunca confiar solo en `getSession()`).
- **Caché de `/admin`:** mantener `Cache-Control: no-store, no-cache, must-revalidate, private` en respuestas autenticadas para evitar exposición por *bfcache*.
- **Secretos:** nunca imprimir, loguear ni commitear `.env`, `CLOUDINARY_API_SECRET` ni `NETLIFY_BUILD_HOOK_URL`.
- **Validación:** todo payload de `/api/*` debe validarse con esquemas **Zod** (`src/lib/schemas.ts`).

---

## 4. Evolución de Contratos de Datos
Al agregar, renombrar o eliminar campos en `proyectos` o `servicios`, actualizar siempre las 4 capas en orden:
1. `supabase/schema.sql` (y migración SQL en Supabase).
2. `src/lib/schemas.ts` (y `src/content.config.ts` si aplica al fallback local).
3. `src/lib/data/proyectos.ts` o `src/lib/data/servicios.ts`.
4. `src/pages/api/admin/*.ts` + `src/components/admin/*Form.astro` + `src/lib/client/adminCms.ts`.

---

## 5. Verificación Obligatoria antes de Cerrar Cambios
Ejecutar siempre antes de dar una tarea por terminada:
```bash
pnpm check      # 0 errors en TypeScript y plantillas .astro
pnpm test       # Vitest unit tests (src/**/*.test.ts)
pnpm build      # Prerender estático + SSR Function de Netlify
```
Para cambios en rutas públicas, middleware o `/admin`, ejecutar además:
```bash
pnpm test:e2e   # Playwright E2E (e2e/smoke.spec.ts)
```

---

## 6. Estilo de Comunicación y Contenido del Sitio
- **Idioma del sitio:** Español, voz en primera persona singular (*"Escríbeme"*, nunca plural).
- **Estética:** Minimalista editorial, sin emojis en el código ni en la UI.
- **Documentación:** guías técnicas en `docs/guides/` y propuestas en `docs/proposals/`.
