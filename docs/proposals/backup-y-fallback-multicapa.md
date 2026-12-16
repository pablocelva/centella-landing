# Propuesta: Backup Automático de Supabase y Fallback Multicapa de Imágenes

## 1. Objetivo
Garantizar alta disponibilidad, respaldo histórico versionado y máximo rendimiento en **Estudio Centella** combinando **Supabase + Cloudinary + Astro + Netlify**, asegurando que el sitio público nunca pierda contenido ni imágenes aunque un servicio externo se pause o falle temporalmente.

---

## 2. Backup Automático de Supabase hacia el Repositorio

### Arquitectura propuesta
Implementar un workflow de GitHub Actions (`.github/workflows/supabase-backup.yml`) con ejecución programada (`cron`) cada 5 días y disparo manual (`workflow_dispatch`).

### Flujo
1. GitHub Actions consulta las tablas públicas `proyectos` y `servicios` en Supabase usando `PUBLIC_SUPABASE_URL` y `PUBLIC_SUPABASE_ANON_KEY` (almacenados en *GitHub Actions Secrets*).
2. Un script en Node (`scripts/sync-backup.mjs`) formatea y actualiza los archivos de respaldo locales (en `src/content/` o `src/data/backup/`).
3. Si `git diff` detecta cambios respecto al último respaldo, el workflow hace commit automático (`chore(backup): sync Supabase snapshot`).

### Beneficios clave
- **Respaldo versionado gratuito:** historial completo en Git de cada cambio realizado desde `/admin`.
- **Prevención de pausa en Supabase Free:** al consultar la base de datos cada 5 días, se evita que Supabase pause el proyecto por la regla de 7 días de inactividad.
- **Fallback siempre actualizado:** si en algún build futuro Supabase no responde, el sitio compila con la copia más reciente y no con datos antiguos.

---

## 3. Fallback de Imágenes en 3 Capas (Cloudinary -> Local)

Para mantener el mejor rendimiento (LCP rápido, AVIF/WebP automático y CLS = `0`) sin depender de un único punto de fallo:

| Capa | Origen | Cuándo se usa | Ventaja |
| :--- | :--- | :--- | :--- |
| **Nivel 1 (Primario)** | **Cloudinary CDN** (`f_auto,q_auto,w_...,c_limit`) | Cuando el registro tiene URL o `public_id` de Cloudinary. | Edición instantánea desde `/admin`, entrega AVIF/WebP desde CDN global. |
| **Nivel 2 (Build-time)** | **`src/assets/`** vía `<Image />` de Astro | Cuando el registro no tiene imagen en Cloudinary o está vacío. | Optimización local a WebP en build-time, cero dependencias externas. |
| **Nivel 3 (Runtime)** | **Fallback en navegador (`onerror`)** | Si Cloudinary falla o está caído al momento de la visita. | Cambia automáticamente `src` a la URL local pre-optimizada (`/_astro/...`) sin romper el layout (`width`/`height` fijos). |

---

## 4. Checklist de Evolución de Contratos de Datos
Cuando se definan nuevos campos con el cliente (primero en `proyectos`, luego en `servicios`), actualizar siempre en este orden:
1. `supabase/schema.sql` (+ `ALTER TABLE` en Supabase SQL Editor).
2. `src/lib/schemas.ts` (contrato único de validación Zod).
3. `src/lib/data/proyectos.ts` / `src/lib/data/servicios.ts` (mapeo `snake_case` <-> `camelCase`).
4. `src/pages/api/admin/*.ts` y `src/pages/admin/index.astro` (endpoint y formulario del CMS).
