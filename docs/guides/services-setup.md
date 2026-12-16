# Guía de Configuración de Servicios (Supabase, Cloudinary y Netlify)

> **Nota:** Para levantar el proyecto en local **no necesitas configurar ningún servicio externo**. Sin archivo `.env`, el sitio funciona automáticamente usando las Content Collections e imágenes locales del repositorio como fallback.

---

## 1. Supabase (Base de Datos PostgreSQL + Auth + RLS)
1. Crea un proyecto en https://supabase.com/dashboard (región recomendada para Chile: `South America (São Paulo)`).
2. Ve a **SQL Editor -> New query**, pega el contenido completo de [supabase/schema.sql](../supabase/schema.sql) y ejecútalo. Esto crea:
   - `public.admin_users` (lista blanca de administradores)
   - `public.proyectos` y `public.servicios` con triggers `updated_at`
   - Políticas **Row Level Security (RLS)**: lectura pública solo para `active = true`; escritura exclusiva para usuarios en `admin_users`.
3. Crea un usuario administrador en **Authentication -> Users -> Add user -> Create new user** (marcando *Auto Confirm User*).
4. Copia el **User UID** y regístralo en `public.admin_users`:
   ```sql
   INSERT INTO public.admin_users (user_id, email)
   VALUES ('UUID-DEL-USUARIO', 'correo@ejemplo.com');
   ```
5. Copia tus credenciales desde **Project Settings**:
   - **Data API -> Project URL** -> `PUBLIC_SUPABASE_URL` (`https://xxxx.supabase.co`)
   - **API Keys -> Publishable key** (o *Legacy anon public*) -> `PUBLIC_SUPABASE_ANON_KEY`

---

## 2. Cloudinary (Gestión y Optimización de Imágenes)
1. Entra a https://console.cloudinary.com -> **Settings -> API Keys**.
2. Anota:
   - `PUBLIC_CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET` *(solo servidor — nunca exponer al cliente)*
3. Las carpetas (`centella/covers`, `centella/servicios`) se crean automáticamente al subir la primera imagen desde `/admin`.

---

## 3. Netlify (Deploy Continuo + Build Hook)
1. Ve a **Site configuration -> Build & deploy -> Build hooks -> Add build hook** (rama `main`) y copia la URL en `NETLIFY_BUILD_HOOK_URL`.
2. Ve a **Site configuration -> Environment variables** y carga las 6 variables de [.env.example](../.env.example):
   - **Marcar como Secret (candado):** `CLOUDINARY_API_SECRET`, `CLOUDINARY_API_KEY`, `NETLIFY_BUILD_HOOK_URL`.
   - **Dejar públicas (sin candado):** `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, `PUBLIC_CLOUDINARY_CLOUD_NAME` *(evita falsos positivos del Secrets Scanner de Netlify)*.
3. En **Supabase -> Authentication -> URL Configuration**, actualiza el **Site URL** a `https://TU-SITIO.netlify.app/admin/login` y agrega `https://TU-SITIO.netlify.app/**` en **Redirect URLs**.
