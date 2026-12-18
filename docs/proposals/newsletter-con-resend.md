# Propuesta: Newsletter y Campañas con Resend (Fase Futura)

## 1. Objetivo
Permitir a los visitantes suscribirse a novedades de **Estudio Centella** (lanzamientos, disponibilidad de agenda, promociones de mezcla/producción) usando la capa gratuita de **Resend Audiences & Broadcasts** (hasta 1.000 contactos y 3.000 correos/mes gratis).

---

## 2. Prerrequisito
Verificar el dominio propio del estudio (ej. `estudiocentella.cl`) en **Resend -> Domains** agregando los registros DNS (DKIM/SPF) para poder enviar correos a terceros desde `contacto@estudiocentella.cl` o `novedades@estudiocentella.cl`.

---

## 3. Arquitectura Propuesta
1. **Resend Audience:** crear una audiencia `"Estudio Centella — Newsletter"` en Resend y guardar su `RESEND_AUDIENCE_ID` en variables de entorno.
2. **Endpoint SSR (`src/pages/api/newsletter.ts`, `export const prerender = false`):**
   - Valida el correo con **Zod** + campo honeypot anti-spam + verificación `Origin`.
   - Registra el contacto vía `POST https://api.resend.com/audiences/${RESEND_AUDIENCE_ID}/contacts` usando `RESEND_API_KEY`.
3. **Componente UI (`NewsletterForm.astro`):**
   - Bloque compacto minimalista (input de correo + botón `SUSCRIBIRME`) integrable en el Footer o sobre el Banner de Contacto.
4. **Envío de campañas:**
   - El cliente redacta y envía sus newsletters directamente desde el editor visual de **Resend -> Broadcasts** (incluye manejo automático de bajas / *Unsubscribe* y métricas de apertura).
