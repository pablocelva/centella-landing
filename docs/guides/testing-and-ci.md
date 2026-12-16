# Estrategia de Testing, QA y CI/CD

## 1. Pirámide de Pruebas Implementada

| Nivel | Herramienta | Qué verifica | Comando |
| :--- | :--- | :--- | :--- |
| **Análisis Estático** | `astro check` + TypeScript `strict` | Tipos TS, props de componentes `.astro` y contratos de módulos | `pnpm check` |
| **Tests Unitarios** | **Vitest 5** | Contratos Zod (`schemas.ts`), helper de Cloudinary/fallback (`images.ts`), fusión Supabase + fallback local (`repositories.test.ts`) | `pnpm test` |
| **Tests E2E** | **Playwright (Chromium)** | Carga HTTP `200` sin errores JS en todas las rutas públicas + redirección de `/admin` sin sesión + bloqueo de `/api/admin/*` | `pnpm test:e2e` |
| **Build de Producción** | `astro build` (`@astrojs/netlify`) | Prerenderizado completo de rutas estáticas + empaquetado de Netlify SSR Function | `pnpm build` |

---

## 2. Detalle de Archivos de Testing
- [`src/lib/__tests__/schemas.test.ts`](../src/lib/__tests__/schemas.test.ts): valida `proyectoSchema` y `servicioSchema` (defaults y rechazo de payloads inválidos).
- [`src/utils/__tests__/images.test.ts`](../src/utils/__tests__/images.test.ts): valida detección de URLs remotas, inyección de `f_auto,q_auto,w_...` sin duplicación y fallback local en `src/assets/`.
- [`src/lib/data/__tests__/repositories.test.ts`](../src/lib/data/__tests__/repositories.test.ts): mockea Supabase y `astro:content` para garantizar que el sitio público oculte borradores (`active: false`), que `/admin` los incluya y que el fallback local responda si Supabase no está configurado.
- [`e2e/smoke.spec.ts`](../e2e/smoke.spec.ts): pruebas end-to-end en navegador real Chromium sobre el servidor de Astro.

---

## 3. Pipeline CI/CD (GitHub Actions + Netlify)
Configurado en [`.github/workflows/ci.yml`](../.github/workflows/ci.yml):
- **Trigger:** cada `push` y `pull_request` hacia `main` (con cancelación automática de corridas obsoletas vía `concurrency`).
- **Pasos en CI:** `pnpm install --frozen-lockfile` -> `pnpm check` -> `pnpm test` -> `pnpm build` (Node 24 + pnpm 11).
- **CD en Netlify:** despliegue automático a producción tras merge a `main`, *Deploy Previews* por Pull Request y re-build bajo demanda desde `/admin` vía `NETLIFY_BUILD_HOOK_URL`.
