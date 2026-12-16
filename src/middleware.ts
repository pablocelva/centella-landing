import { defineMiddleware } from 'astro:middleware';
import { createSupabaseServerClient, isSupabaseConfigured } from './lib/supabase';

const PROTECTED_PAGE_PREFIX = '/admin';
const LOGIN_PATH = '/admin/login';
const PROTECTED_API_PREFIXES = ['/api/admin', '/api/cloudinary'];

function isSameOrigin(request: Request, url: URL): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true; // Peticiones server-side o navegación directa
  return origin === url.origin;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { url, request, cookies, redirect } = context;
  const pathname = url.pathname;

  const isAdminPage = pathname.startsWith(PROTECTED_PAGE_PREFIX) && pathname !== LOGIN_PATH;
  const isProtectedApi = PROTECTED_API_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (!isAdminPage && !isProtectedApi) {
    return next();
  }

  // Protección CSRF básica para métodos que modifican estado
  if (isProtectedApi && !['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
    if (!isSameOrigin(request, url)) {
      return new Response(JSON.stringify({ error: 'Origen no permitido' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  // Si Supabase aún no está configurado, permitir ver la pantalla de login con aviso
  if (!isSupabaseConfigured()) {
    if (isProtectedApi) {
      return new Response(
        JSON.stringify({ error: 'Supabase no está configurado en las variables de entorno.' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return redirect(`${LOGIN_PATH}?setup=pending`);
  }

  const supabase = createSupabaseServerClient(request, cookies);
  if (!supabase) {
    return redirect(LOGIN_PATH);
  }

  // Siempre verificar con getUser() en servidor (nunca confiar solo en getSession())
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    if (isProtectedApi) {
      return new Response(JSON.stringify({ error: 'No autenticado' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return redirect(LOGIN_PATH);
  }

  // Verificar que el usuario pertenezca a public.admin_users
  const { data: adminRecord } = await supabase
    .from('admin_users')
    .select('user_id, email')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!adminRecord) {
    if (isProtectedApi) {
      return new Response(JSON.stringify({ error: 'Acceso denegado: no eres administrador' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return redirect(`${LOGIN_PATH}?error=unauthorized`);
  }

  context.locals.user = {
    id: user.id,
    email: user.email ?? adminRecord.email,
  };

  const response = await next();
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  response.headers.set('Pragma', 'no-cache');
  return response;
});
