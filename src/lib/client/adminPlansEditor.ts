import type { ServicePlanItem } from '../schemas';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function linesToArray(raw: string): string[] | undefined {
  const arr = raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  return arr.length > 0 ? arr : undefined;
}

function createPlanCardElement(plan: Partial<ServicePlanItem> = {}): HTMLDetailsElement {
  const detailsEl = document.createElement('details');
  detailsEl.className = 'plan-editor-card';
  detailsEl.open = !plan.name;

  const titleLabel = plan.name ? escapeHtml(plan.name) : 'Nuevo Plan';
  const detailsText = Array.isArray(plan.details) ? plan.details.join('\n') : '';
  const profileText = Array.isArray(plan.profile) ? plan.profile.join('\n') : '';
  const reqText = Array.isArray(plan.requirements) ? plan.requirements.join('\n') : '';

  detailsEl.innerHTML = `
    <summary class="plan-editor-summary">
      <span data-plan-title-preview>${titleLabel}</span>
      <button type="button" data-remove-plan class="plan-remove-btn">ELIMINAR</button>
    </summary>
    <div class="plan-editor-body">
      <div class="plan-grid-2">
        <label class="plan-field">
          <span>NOMBRE DEL PLAN *</span>
          <input data-p="name" required value="${escapeHtml(plan.name ?? '')}" placeholder="Producción estándar" />
        </label>
        <label class="plan-field">
          <span>ALCANCE (SESIONES / PISTAS)</span>
          <input data-p="scope" value="${escapeHtml(plan.scope ?? '')}" placeholder="7 sesiones (24 horas) / Hasta 40 pistas" />
        </label>
      </div>
      <label class="plan-field">
        <span>DESCRIPCIÓN *</span>
        <textarea data-p="description" rows="2" required>${escapeHtml(plan.description ?? '')}</textarea>
      </label>
      <div class="plan-grid-2">
        <label class="plan-field">
          <span>PRECIO BASE *</span>
          <input data-p="basePrice" required value="${escapeHtml(plan.basePrice ?? '')}" placeholder="$500.000" />
        </label>
        <label class="plan-field">
          <span>ETIQUETA PRECIO BASE (OPCIONAL)</span>
          <input data-p="basePriceLabel" value="${escapeHtml(plan.basePriceLabel ?? '')}" placeholder="1 O 2 CANCIONES:" />
        </label>
      </div>
      <div class="plan-grid-2">
        <label class="plan-field">
          <span>PRECIO COMBO MEZCLA (OPCIONAL)</span>
          <input data-p="promoMixPrice" value="${escapeHtml(plan.promoMixPrice ?? '')}" placeholder="$135.000" />
        </label>
        <label class="plan-field">
          <span>TOTAL COMBO (OPCIONAL)</span>
          <input data-p="totalPromoPrice" value="${escapeHtml(plan.totalPromoPrice ?? '')}" placeholder="$635.000" />
        </label>
      </div>
      <div class="plan-grid-2">
        <label class="plan-field">
          <span>ETIQUETA VOLUMEN (OPCIONAL)</span>
          <input data-p="bulkLabel" value="${escapeHtml(plan.bulkLabel ?? '')}" placeholder="DE 3 EN ADELANTE:" />
        </label>
        <label class="plan-field">
          <span>PRECIO VOLUMEN (OPCIONAL)</span>
          <input data-p="bulkPrice" value="${escapeHtml(plan.bulkPrice ?? '')}" placeholder="$135.000 (unidad)" />
        </label>
      </div>
      <label class="plan-field">
        <span>DISTRIBUCIÓN DE SESIONES (UNO POR LÍNEA, OPCIONAL)</span>
        <textarea data-p="details" rows="2">${escapeHtml(detailsText)}</textarea>
      </label>
      <label class="plan-field">
        <span>PERFIL DEL PROYECTO (UNO POR LÍNEA, OPCIONAL)</span>
        <textarea data-p="profile" rows="2">${escapeHtml(profileText)}</textarea>
      </label>
      <label class="plan-field">
        <span>REQUERIMIENTOS TÉCNICOS (UNO POR LÍNEA, OPCIONAL)</span>
        <textarea data-p="requirements" rows="3">${escapeHtml(reqText)}</textarea>
      </label>
      <label class="plan-check">
        <input type="checkbox" data-p="highlight" ${plan.highlight ? 'checked' : ''} />
        Marcar como RECOMENDADO
      </label>
    </div>
  `;

  const nameInput = detailsEl.querySelector<HTMLInputElement>('[data-p="name"]');
  const preview = detailsEl.querySelector<HTMLElement>('[data-plan-title-preview]');
  nameInput?.addEventListener('input', () => {
    if (preview) preview.textContent = nameInput.value.trim() || 'Nuevo Plan';
  });

  detailsEl.querySelector('[data-remove-plan]')?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    detailsEl.remove();
  });

  return detailsEl;
}

export function renderPlansEditor(container: HTMLElement | null, plans: ServicePlanItem[] = []): void {
  if (!container) return;
  container.innerHTML = '';
  plans.forEach((plan) => container.appendChild(createPlanCardElement(plan)));
}

export function appendEmptyPlan(container: HTMLElement | null): void {
  if (!container) return;
  container.appendChild(createPlanCardElement({}));
}

export function collectPlansFromEditor(container: HTMLElement | null): ServicePlanItem[] {
  if (!container) return [];
  const cards = container.querySelectorAll<HTMLElement>('.plan-editor-card');
  const plans: ServicePlanItem[] = [];

  cards.forEach((card) => {
    const val = (key: string) =>
      (card.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-p="${key}"]`)?.value ?? '').trim();

    const name = val('name');
    const description = val('description');
    const basePrice = val('basePrice');
    if (!name || !description || !basePrice) return;

    plans.push({
      name,
      scope: val('scope') || undefined,
      description,
      basePrice,
      basePriceLabel: val('basePriceLabel') || undefined,
      promoMixPrice: val('promoMixPrice') || undefined,
      totalPromoPrice: val('totalPromoPrice') || undefined,
      bulkLabel: val('bulkLabel') || undefined,
      bulkPrice: val('bulkPrice') || undefined,
      details: linesToArray(val('details')),
      profile: linesToArray(val('profile')),
      requirements: linesToArray(val('requirements')),
      highlight: Boolean(card.querySelector<HTMLInputElement>('[data-p="highlight"]')?.checked),
    });
  });

  return plans;
}
