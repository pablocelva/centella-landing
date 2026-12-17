-- ============================================================================
-- Estudio Centella — Esquema Supabase + Row Level Security (RLS)
-- Ejecutar en: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Tabla de administradores autorizados
-- Solo los usuarios cuyo auth.uid() exista aquí pueden escribir en el CMS.
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Un usuario autenticado solo puede consultar su propio registro admin
CREATE POLICY "admin_users_read_self"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Función helper para validar si el usuario autenticado es administrador
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
  );
$$;

-- Trigger helper para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 2. Tabla: proyectos (Portafolio de producciones)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.proyectos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  artist TEXT NOT NULL,
  release_date TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Álbum', 'EP', 'Single')),
  cover_image TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  service_badges JSONB NOT NULL DEFAULT '[]'::jsonb,
  streaming_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  "order" INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_proyectos_order ON public.proyectos ("order" ASC);
CREATE INDEX IF NOT EXISTS idx_proyectos_active ON public.proyectos (active);

DROP TRIGGER IF EXISTS trg_proyectos_updated_at ON public.proyectos;
CREATE TRIGGER trg_proyectos_updated_at
  BEFORE UPDATE ON public.proyectos
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.proyectos ENABLE ROW LEVEL SECURITY;

-- Lectura pública: solo proyectos activos
CREATE POLICY "proyectos_public_select"
  ON public.proyectos
  FOR SELECT
  TO anon, authenticated
  USING (active = TRUE OR public.is_admin());

-- Escritura: solo administradores verificados
CREATE POLICY "proyectos_admin_insert"
  ON public.proyectos
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "proyectos_admin_update"
  ON public.proyectos
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "proyectos_admin_delete"
  ON public.proyectos
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 3. Tabla: servicios (Servicios y planes del estudio)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.servicios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  tagline TEXT NOT NULL,
  summary TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '[]'::jsonb,
  image TEXT,
  note TEXT,
  plans JSONB NOT NULL DEFAULT '[]'::jsonb,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  "order" INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_servicios_order ON public.servicios ("order" ASC);
CREATE INDEX IF NOT EXISTS idx_servicios_active ON public.servicios (active);

DROP TRIGGER IF EXISTS trg_servicios_updated_at ON public.servicios;
CREATE TRIGGER trg_servicios_updated_at
  BEFORE UPDATE ON public.servicios
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.servicios ENABLE ROW LEVEL SECURITY;

-- Lectura pública: solo servicios activos
CREATE POLICY "servicios_public_select"
  ON public.servicios
  FOR SELECT
  TO anon, authenticated
  USING (active = TRUE OR public.is_admin());

-- Escritura: solo administradores verificados
CREATE POLICY "servicios_admin_insert"
  ON public.servicios
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "servicios_admin_update"
  ON public.servicios
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "servicios_admin_delete"
  ON public.servicios
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 4. Tabla: site_sections (Secciones editables: home_hero, contact_banner, about_page)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.site_sections (
  key TEXT PRIMARY KEY,
  content JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_site_sections_updated_at ON public.site_sections;
CREATE TRIGGER trg_site_sections_updated_at
  BEFORE UPDATE ON public.site_sections
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.site_sections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "site_sections_public_select"
  ON public.site_sections
  FOR SELECT
  TO anon, authenticated
  USING (TRUE);

CREATE POLICY "site_sections_admin_insert"
  ON public.site_sections
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "site_sections_admin_update"
  ON public.site_sections
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 4. Paso manual tras crear el usuario admin en Authentication -> Users:
-- INSERT INTO public.admin_users (user_id, email)
-- VALUES ('UUID-DEL-USUARIO-AQUI', 'correo@cliente.com');
-- ============================================================================
