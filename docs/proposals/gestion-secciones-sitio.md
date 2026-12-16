# Propuesta: Gestión de Componentes y Secciones del Sitio en `/admin`

## 1. Objetivo
Permitir administrar desde `/admin` los textos e imágenes de secciones clave del sitio (**Hero del Home**, **Banner de Contacto** y **Acerca de**) manteniendo la arquitectura híbrida actual (SSG + Supabase + Cloudinary + Fallback local en 3 capas) sin sobre-complicar el modelo de datos.

---

## 2. Arquitectura Propuesta: Tabla Única Tipada por Clave (`site_sections`)

### A. Base de datos (`public.site_sections` en Supabase)
```sql
CREATE TABLE public.site_sections (
  key TEXT PRIMARY KEY,          -- 'home_hero' | 'contact_banner' | 'about_page'
  content JSONB NOT NULL,        -- JSON validado estrictamente por Zod
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```
- **RLS idéntico al resto del CMS:** `SELECT` público para `anon` y `authenticated`; `INSERT` / `UPDATE` exclusivo para `public.is_admin()`.
- **Escalabilidad sin migraciones:** si más adelante se requiere editar el footer o un aviso en `/contacto`, basta con agregar una nueva `key` y su esquema Zod sin crear tablas nuevas.

### B. Contratos Zod + Fallback Local (`src/lib/data/siteSections.ts`)
- Cada sección define su esquema Zod independiente (`homeHeroSchema`, `contactBannerSchema`, `aboutPageSchema`) y un objeto `DEFAULT_SITE_SECTIONS` con los textos e imágenes actuales del repositorio (`estudio-1.jpeg`, `estudio-2.jpeg`, `estudio-5.jpeg`).
- `getSiteSection('home_hero')` consulta Supabase en build-time; si la fila no existe o Supabase falla, devuelve el default local intacto.
- Las imágenes utilizan el mismo flujo de **3 capas** (`SmartCoverImage` / `resolveImageSource`): Cloudinary como Capa 1 + `estudio-*.jpeg` local como Capa 3.

### C. Experiencia en el Admin (`/admin/secciones`)
Agregar una pestaña **`SECCIONES`** en `AdminLayout.astro` -> `/admin/secciones` con 3 tarjetas claras que abren su modal de edición:
1. **Hero del Home (`home_hero`):** etiqueta superior, titular `h1`, imagen de fondo (Cloudinary + fallback `estudio-2.jpeg`) y posición vertical (`object-position`, ej. `50%`).
2. **Banner de Contacto (`contact_banner`):** texto principal, texto del botón, imagen de fondo (Cloudinary + fallback `estudio-5.jpeg`) y posición vertical (`object-position`, ej. `35%`).
3. **Acerca de (`about_page`):** titular principal, bloque `[01] Historia`, bloque `[02] Enfoque de trabajo` e imagen lateral (Cloudinary + fallback `estudio-1.jpeg`).
