import { describe, it, expect } from 'vitest';
import { buildContactEmail, formatServiceLabel } from '../contactTemplate';

describe('Contact Email Template (Resend)', () => {
  it('formatea etiquetas de servicio correctamente', () => {
    expect(formatServiceLabel('produccion')).toBe('Producción Musical');
    expect(formatServiceLabel('mezcla')).toBe('Mezcla');
    expect(formatServiceLabel('consultoria')).toBe('Consultoría y Desarrollo');
  });

  it('genera HTML editorial, texto plano y escapa caracteres peligrosos (XSS)', () => {
    const email = buildContactEmail({
      name: 'Banda <script>alert(1)</script>',
      email: 'artista@ejemplo.cl',
      service: 'mezcla',
      message: 'Hola,\nQuiero mezclar 3 canciones.',
    });

    expect(email.subject).toContain('Mezcla');
    expect(email.html).not.toContain('<script>');
    expect(email.html).toContain('&lt;script&gt;');
    expect(email.html).toContain('ESTUDIO CENTELLA');
    expect(email.html).toContain('Hola,<br />Quiero mezclar 3 canciones.');
    expect(email.text).toContain('Artista / Proyecto: Banda <script>alert(1)</script>');
  });
});
