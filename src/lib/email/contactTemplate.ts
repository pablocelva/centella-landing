export interface ContactEmailData {
  name: string;
  email: string;
  service: string;
  message: string;
}

const SERVICE_LABELS: Record<string, string> = {
  produccion: 'Producción Musical',
  'produccion-musical': 'Producción Musical',
  mezcla: 'Mezcla',
  consultoria: 'Consultoría y Desarrollo',
  'consultoria-sonido': 'Consultoría y Desarrollo',
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatServiceLabel(service: string): string {
  return SERVICE_LABELS[service.toLowerCase()] ?? service;
}

export function buildContactEmail(data: ContactEmailData): {
  subject: string;
  html: string;
  text: string;
} {
  const serviceLabel = formatServiceLabel(data.service);
  const safeName = escapeHtml(data.name);
  const safeEmail = escapeHtml(data.email);
  const safeService = escapeHtml(serviceLabel);
  const safeMessage = escapeHtml(data.message).replace(/\n/g, '<br />');

  const subject = `[Estudio Centella] Nueva consulta de ${data.name} — ${serviceLabel}`;

  const text = [
    'ESTUDIO CENTELLA // NUEVA CONSULTA WEB',
    '--------------------------------------',
    `Artista / Proyecto: ${data.name}`,
    `Correo: ${data.email}`,
    `Servicio: ${serviceLabel}`,
    '',
    'Mensaje:',
    data.message,
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background-color:#f8f7f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#141414;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background-color:#ffffff;border:1px solid #141414;">
    <tr>
      <td style="background-color:#141414;color:#f8f7f4;padding:18px 24px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;">
        ESTUDIO CENTELLA // NUEVA CONSULTA WEB
      </td>
    </tr>
    <tr>
      <td style="padding:24px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-bottom:20px;">
          <tr>
            <td style="padding:8px 0;border-bottom:1px solid #e2ded5;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;color:#5e5d59;width:150px;">ARTISTA / PROYECTO</td>
            <td style="padding:8px 0;border-bottom:1px solid #e2ded5;font-size:14px;font-weight:600;color:#141414;">${safeName}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;border-bottom:1px solid #e2ded5;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;color:#5e5d59;">CORREO</td>
            <td style="padding:8px 0;border-bottom:1px solid #e2ded5;font-size:14px;color:#141414;"><a href="mailto:${safeEmail}" style="color:#141414;">${safeEmail}</a></td>
          </tr>
          <tr>
            <td style="padding:8px 0;border-bottom:1px solid #e2ded5;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;color:#5e5d59;">SERVICIO</td>
            <td style="padding:8px 0;border-bottom:1px solid #e2ded5;font-size:14px;color:#141414;">${safeService}</td>
          </tr>
        </table>

        <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;letter-spacing:0.1em;color:#5e5d59;margin-bottom:8px;">DETALLES DEL PROYECTO</div>
        <div style="background-color:#f8f7f4;border:1px solid #e2ded5;padding:16px;font-size:14px;line-height:1.65;color:#141414;">
          ${safeMessage}
        </div>

        <p style="margin:20px 0 0;font-size:12px;color:#5e5d59;">
          Puedes responder directamente a este correo para escribirle a <strong>${safeName}</strong>.
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding:14px 24px;border-top:1px solid #e2ded5;background-color:#f1efea;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;color:#5e5d59;">
        ESTUDIO CENTELLA — SANTIAGO, CHILE
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, html, text };
}
