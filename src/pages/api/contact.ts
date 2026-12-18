import type { APIRoute } from 'astro';
import { z } from 'astro/zod';
import { buildContactEmail } from '../../lib/email/contactTemplate';

export const prerender = false;

const contactPayloadSchema = z.object({
  name: z.string().trim().min(2, 'Ingresa tu nombre o proyecto').max(120),
  email: z.string().trim().email('Ingresa un correo electrónico válido').max(160),
  service: z.string().trim().min(1, 'Selecciona un servicio').max(80),
  message: z.string().trim().min(10, 'Cuéntame un poco más sobre tu proyecto').max(3000),
  website: z.string().optional(), // Honeypot anti-spam
});

export const POST: APIRoute = async ({ request, url }) => {
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) {
    return new Response(JSON.stringify({ error: 'Origen no permitido' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Solicitud inválida' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const parsed = contactPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ error: 'Revisa los campos del formulario antes de enviar.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Si un bot completó el campo honeypot oculto, responder 200 silencioso sin enviar correo
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const resendApiKey = import.meta.env.RESEND_API_KEY;
  const fromEmail =
    import.meta.env.CONTACT_FROM_EMAIL || 'Estudio Centella <onboarding@resend.dev>';
  const toEmail = import.meta.env.CONTACT_TO_EMAIL || 'acaballerogonz@gmail.com';

  if (!resendApiKey || resendApiKey.includes('tu-api-key')) {
    return new Response(
      JSON.stringify({
        error: 'El servicio de correo aún no está configurado en el servidor. Escríbeme por WhatsApp o copia mi correo.',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const emailContent = buildContactEmail({
    name: parsed.data.name,
    email: parsed.data.email,
    service: parsed.data.service,
    message: parsed.data.message,
  });

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: parsed.data.email,
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text,
      }),
    });

    if (!res.ok) {
      return new Response(
        JSON.stringify({ error: 'No se pudo enviar el correo en este momento. Intenta nuevamente.' }),
        { status: 502, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ ok: true, message: 'Mensaje enviado correctamente. Te responderé pronto.' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch {
    return new Response(
      JSON.stringify({ error: 'Error de conexión con el servicio de correo.' }),
      { status: 502, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
