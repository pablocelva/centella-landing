import { test, expect } from '@playwright/test';

test.describe('Estudio Centella — Smoke & Security E2E', () => {
  test('navegación pública carga sin errores de consola', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const publicRoutes = ['/', '/proyectos', '/servicios', '/acerca-de', '/contacto'];
    for (const route of publicRoutes) {
      const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), `HTTP status para ${route}`).toBe(200);
      await expect(page.locator('h1').first()).toBeVisible();
    }

    expect(pageErrors, 'No deben ocurrir errores JS no controlados').toEqual([]);
  });

  test('protección de /admin y /api/admin sin sesión activa', async ({ page, request }) => {
    await page.goto('/admin', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.locator('h1')).toContainText('Acceso Administrador');

    const apiRes = await request.post('/api/admin/proyectos', {
      data: { slug: 'hack-attempt' },
    });
    expect([401, 403, 503]).toContain(apiRes.status());
  });
});
