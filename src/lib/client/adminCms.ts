import { uploadSignedToCloudinary } from './cloudinaryUpload';
import {
  appendEmptyPlan,
  collectPlansFromEditor,
  renderPlansEditor,
} from './adminPlansEditor';

let toastTimeout: ReturnType<typeof setTimeout> | undefined;

export function showAdminToast(message: string, isError = false): void {
  const toast = document.getElementById('adminToast');
  if (!toast) return;
  toast.textContent = message;
  toast.dataset.error = isError ? 'true' : 'false';
  toast.hidden = false;

  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.hidden = true;
  }, 4500);
}

function updatePreview(boxId: string, imgId: string, url?: string): void {
  const box = document.getElementById(boxId);
  const img = document.getElementById(imgId) as HTMLImageElement | null;
  if (!box || !img) return;
  const trimmed = (url ?? '').trim();
  if (trimmed && /^https?:\/\//i.test(trimmed)) {
    img.src = trimmed;
    box.hidden = false;
  } else {
    img.src = '';
    box.hidden = true;
  }
}

function askAdminConfirm(message: string, title = '¿Confirmar acción?'): Promise<boolean> {
  const dialog = document.getElementById('adminConfirmDialog') as HTMLDialogElement | null;
  const titleEl = document.getElementById('confirmDialogTitle');
  const msgEl = document.getElementById('confirmDialogMessage');
  const okBtn = document.getElementById('confirmOkBtn');
  const cancelBtn = document.getElementById('confirmCancelBtn');

  if (!dialog || !titleEl || !msgEl || !okBtn || !cancelBtn) {
    return Promise.resolve(window.confirm(message));
  }

  titleEl.textContent = title;
  msgEl.textContent = message;

  return new Promise((resolve) => {
    const cleanup = (result: boolean) => {
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      dialog.removeEventListener('cancel', onCancel);
      dialog.close();
      resolve(result);
    };
    const onOk = () => cleanup(true);
    const onCancel = () => cleanup(false);

    okBtn.addEventListener('click', onOk, { once: true });
    cancelBtn.addEventListener('click', onCancel, { once: true });
    dialog.addEventListener('cancel', onCancel, { once: true });
    dialog.showModal();
  });
}

function setupModalController(modalId: string, form: HTMLFormElement | null) {
  const dialog = document.getElementById(modalId) as HTMLDialogElement | null;
  let isDirty = false;

  form?.addEventListener('input', () => {
    isDirty = true;
  });
  form?.addEventListener('change', () => {
    isDirty = true;
  });

  async function tryClose(): Promise<void> {
    if (!dialog) return;
    if (isDirty) {
      const ok = await askAdminConfirm(
        'Tienes cambios sin guardar en este formulario. Si cierras ahora, se perderán.',
        '¿Descartar cambios?'
      );
      if (!ok) return;
    }
    isDirty = false;
    dialog.close();
  }

  dialog?.querySelector('[data-modal-close]')?.addEventListener('click', () => {
    void tryClose();
  });

  // Cerrar al hacer clic fuera de la caja del modal (en el backdrop)
  dialog?.addEventListener('click', (e) => {
    if (e.target === dialog) {
      void tryClose();
    }
  });

  // Interceptar Escape para pedir confirmación si hay cambios sin guardar
  dialog?.addEventListener('cancel', (e) => {
    if (isDirty) {
      e.preventDefault();
      void tryClose();
    }
  });

  return {
    open(titleText?: string) {
      isDirty = false;
      const titleEl = dialog?.querySelector<HTMLElement>('.admin-modal-title');
      if (titleEl && titleText) titleEl.textContent = titleText;
      dialog?.showModal();
    },
    markClean() {
      isDirty = false;
    },
    close() {
      isDirty = false;
      dialog?.close();
    },
  };
}

export function initAdminCms(): void {
  // 1. Subidas firmadas a Cloudinary + Vista previa
  const proyectoCoverInput = document.getElementById('proyectoCoverInput') as HTMLInputElement | null;
  const proyectoUploadStatus = document.getElementById('proyectoUploadStatus');
  document.getElementById('proyectoFileInput')?.addEventListener('change', async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file || !proyectoCoverInput) return;
    const res = await uploadSignedToCloudinary(file, 'centella/covers', (msg) => {
      if (proyectoUploadStatus) proyectoUploadStatus.textContent = msg;
    });
    if (res.ok && res.url) {
      proyectoCoverInput.value = res.url;
      updatePreview('proyectoPreviewBox', 'proyectoPreviewImg', res.url);
      showAdminToast('Portada subida a Cloudinary.');
    } else if (res.error) {
      showAdminToast(res.error, true);
    }
  });

  proyectoCoverInput?.addEventListener('input', () => {
    updatePreview('proyectoPreviewBox', 'proyectoPreviewImg', proyectoCoverInput.value);
  });

  const servicioImageInput = document.getElementById('servicioImageInput') as HTMLInputElement | null;
  const servicioUploadStatus = document.getElementById('servicioUploadStatus');
  document.getElementById('servicioFileInput')?.addEventListener('change', async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file || !servicioImageInput) return;
    const res = await uploadSignedToCloudinary(file, 'centella/servicios', (msg) => {
      if (servicioUploadStatus) servicioUploadStatus.textContent = msg;
    });
    if (res.ok && res.url) {
      servicioImageInput.value = res.url;
      updatePreview('servicioPreviewBox', 'servicioPreviewImg', res.url);
      showAdminToast('Imagen de servicio subida a Cloudinary.');
    } else if (res.error) {
      showAdminToast(res.error, true);
    }
  });

  servicioImageInput?.addEventListener('input', () => {
    updatePreview('servicioPreviewBox', 'servicioPreviewImg', servicioImageInput.value);
  });

  // 2. CRUD Proyectos (con Modal)
  const proyectoForm = document.getElementById('proyectoForm') as HTMLFormElement | null;
  const deleteProyectoBtn = document.getElementById('deleteProyectoBtn') as HTMLButtonElement | null;
  const featuredCheck = document.getElementById('proyectoFeaturedCheck') as HTMLInputElement | null;
  const orderField = document.getElementById('proyectoOrderField');
  const STREAMING_PLATFORMS = ['Spotify', 'Apple Music', 'YouTube', 'Bandcamp'] as const;
  const proyectoModal = setupModalController('proyectoModal', proyectoForm);

  function syncOrderVisibility(): void {
    if (!orderField || !featuredCheck) return;
    orderField.hidden = !featuredCheck.checked;
  }

  featuredCheck?.addEventListener('change', syncOrderVisibility);
  syncOrderVisibility();

  function toDateInputValue(raw?: string): string {
    const trimmed = (raw ?? '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(/^\d{4}/);
    return match ? `${match[0]}-01-01` : '';
  }

  document.querySelectorAll<HTMLButtonElement>('[data-edit-proyecto]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!proyectoForm || !btn.dataset.editProyecto) return;
      const p = JSON.parse(btn.dataset.editProyecto);
      (proyectoForm.elements.namedItem('slug') as HTMLInputElement).value = p.slug || '';
      (proyectoForm.elements.namedItem('category') as HTMLSelectElement).value = p.category || 'Álbum';
      (proyectoForm.elements.namedItem('projectTitle') as HTMLInputElement).value = p.title || '';
      (proyectoForm.elements.namedItem('artist') as HTMLInputElement).value = p.artist || '';
      (proyectoForm.elements.namedItem('releaseDate') as HTMLInputElement).value = toDateInputValue(p.releaseDate);
      (proyectoForm.elements.namedItem('order') as HTMLInputElement).value = p.order ? String(p.order) : '';
      (proyectoForm.elements.namedItem('coverImage') as HTMLInputElement).value = p.coverImage || '';
      (proyectoForm.elements.namedItem('description') as HTMLTextAreaElement).value = p.description || '';
      (proyectoForm.elements.namedItem('featured') as HTMLInputElement).checked = Boolean(p.featured);
      (proyectoForm.elements.namedItem('active') as HTMLInputElement).checked = p.active !== false;

      const selectedSlugs = new Set<string>(
        Array.isArray(p.serviceBadges) ? p.serviceBadges.map((b: { slug: string }) => b.slug) : []
      );
      proyectoForm
        .querySelectorAll<HTMLInputElement>('input[name="serviceBadge"]')
        .forEach((cb) => {
          cb.checked = selectedSlugs.has(cb.value);
        });

      const linksMap = new Map<string, string>();
      if (Array.isArray(p.streamingLinks)) {
        p.streamingLinks.forEach((l: { platform: string; url: string }) => {
          linksMap.set(l.platform.toLowerCase(), l.url);
        });
      }
      STREAMING_PLATFORMS.forEach((platform) => {
        const input = proyectoForm.elements.namedItem(`stream_${platform}`) as HTMLInputElement | null;
        if (input) input.value = linksMap.get(platform.toLowerCase()) ?? '';
      });

      syncOrderVisibility();
      updatePreview('proyectoPreviewBox', 'proyectoPreviewImg', p.coverImage);
      if (deleteProyectoBtn) deleteProyectoBtn.hidden = false;
      proyectoModal.open(`Editar: ${p.title}`);
    });
  });

  document.getElementById('newProyectoBtn')?.addEventListener('click', () => {
    proyectoForm?.reset();
    syncOrderVisibility();
    updatePreview('proyectoPreviewBox', 'proyectoPreviewImg', '');
    if (deleteProyectoBtn) deleteProyectoBtn.hidden = true;
    proyectoModal.open('Nueva Producción');
  });

  proyectoForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(proyectoForm);

    const serviceBadges: Array<{ slug: string; label: string }> = [];
    proyectoForm
      .querySelectorAll<HTMLInputElement>('input[name="serviceBadge"]:checked')
      .forEach((cb) => {
        serviceBadges.push({ slug: cb.value, label: cb.dataset.label || cb.value });
      });

    if (serviceBadges.length === 0) {
      showAdminToast('Selecciona al menos 1 servicio realizado.', true);
      return;
    }

    const streamingLinks: Array<{ platform: string; url: string }> = [];
    STREAMING_PLATFORMS.forEach((platform) => {
      const url = String(fd.get(`stream_${platform}`) ?? '').trim();
      if (url) streamingLinks.push({ platform, url });
    });

    if (streamingLinks.length === 0) {
      showAdminToast('Agrega al menos 1 enlace de streaming.', true);
      return;
    }

    const isFeatured = fd.get('featured') === 'on';
    const rawOrder = String(fd.get('order') ?? '').trim();
    const parsedOrder = rawOrder ? Number(rawOrder) : undefined;

    const payload = {
      slug: String(fd.get('slug') ?? '').trim(),
      category: String(fd.get('category') ?? 'Álbum'),
      title: String(fd.get('projectTitle') ?? '').trim(),
      artist: String(fd.get('artist') ?? '').trim(),
      releaseDate: String(fd.get('releaseDate') ?? '').trim(),
      coverImage: String(fd.get('coverImage') ?? '').trim(),
      description: String(fd.get('description') ?? '').trim(),
      serviceBadges,
      streamingLinks,
      featured: isFeatured,
      order: isFeatured ? (parsedOrder || 1) : undefined,
      active: fd.get('active') === 'on',
    };

    const res = await fetch('/api/admin/proyectos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { error?: string };
    if (res.ok) {
      proyectoModal.close();
      showAdminToast('Producción guardada. Recargando lista...');
      setTimeout(() => window.location.reload(), 650);
    } else {
      showAdminToast(json.error || 'Error al guardar producción', true);
    }
  });

  deleteProyectoBtn?.addEventListener('click', async () => {
    if (!proyectoForm) return;
    const slug = (proyectoForm.elements.namedItem('slug') as HTMLInputElement).value.trim();
    if (!slug) return;
    const confirmed = await askAdminConfirm(
      `Se eliminará permanentemente la producción "${slug}" de Supabase.`,
      '¿Eliminar producción?'
    );
    if (!confirmed) return;
    const res = await fetch('/api/admin/proyectos', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug }),
    });
    if (res.ok) {
      proyectoModal.markClean();
      window.location.reload();
    }
  });

  // 3. CRUD Servicios (con Modal + Editor de Planes)
  const servicioForm = document.getElementById('servicioForm') as HTMLFormElement | null;
  const deleteServicioBtn = document.getElementById('deleteServicioBtn') as HTMLButtonElement | null;
  const plansContainer = document.getElementById('servicioPlansContainer');
  const servicioModal = setupModalController('servicioModal', servicioForm);

  document.getElementById('addPlanBtn')?.addEventListener('click', () => {
    appendEmptyPlan(plansContainer);
  });

  document.querySelectorAll<HTMLButtonElement>('[data-edit-servicio]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!servicioForm || !btn.dataset.editServicio) return;
      const s = JSON.parse(btn.dataset.editServicio);
      (servicioForm.elements.namedItem('slug') as HTMLInputElement).value = s.slug || '';
      (servicioForm.elements.namedItem('order') as HTMLInputElement).value = String(s.order ?? 1);
      (servicioForm.elements.namedItem('serviceTitle') as HTMLInputElement).value = s.title || '';
      (servicioForm.elements.namedItem('tagline') as HTMLInputElement).value = s.tagline || '';
      (servicioForm.elements.namedItem('image') as HTMLInputElement).value = s.image || '';
      (servicioForm.elements.namedItem('summary') as HTMLTextAreaElement).value = s.summary || '';
      (servicioForm.elements.namedItem('detailsText') as HTMLTextAreaElement).value = Array.isArray(s.details)
        ? s.details.join('\n')
        : '';
      (servicioForm.elements.namedItem('note') as HTMLTextAreaElement).value = s.note || '';
      (servicioForm.elements.namedItem('active') as HTMLInputElement).checked = s.active !== false;
      renderPlansEditor(plansContainer, Array.isArray(s.plans) ? s.plans : []);
      updatePreview('servicioPreviewBox', 'servicioPreviewImg', s.image);
      if (deleteServicioBtn) deleteServicioBtn.hidden = false;
      servicioModal.open(`Editar: ${s.title}`);
    });
  });

  document.getElementById('newServicioBtn')?.addEventListener('click', () => {
    servicioForm?.reset();
    renderPlansEditor(plansContainer, []);
    updatePreview('servicioPreviewBox', 'servicioPreviewImg', '');
    if (deleteServicioBtn) deleteServicioBtn.hidden = true;
    servicioModal.open('Nuevo Servicio');
  });

  servicioForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(servicioForm);
    const details = String(fd.get('detailsText') ?? '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const plans = collectPlansFromEditor(plansContainer);

    const payload = {
      slug: String(fd.get('slug') ?? '').trim(),
      order: Number(fd.get('order')) || 1,
      title: String(fd.get('serviceTitle') ?? '').trim(),
      tagline: String(fd.get('tagline') ?? '').trim(),
      image: String(fd.get('image') ?? '').trim() || undefined,
      summary: String(fd.get('summary') ?? '').trim(),
      details,
      note: String(fd.get('note') ?? '').trim() || undefined,
      plans: plans.length > 0 ? plans : undefined,
      active: fd.get('active') === 'on',
    };

    const res = await fetch('/api/admin/servicios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { error?: string };
    if (res.ok) {
      servicioModal.close();
      showAdminToast('Servicio guardado. Recargando lista...');
      setTimeout(() => window.location.reload(), 650);
    } else {
      showAdminToast(json.error || 'Error al guardar servicio', true);
    }
  });

  deleteServicioBtn?.addEventListener('click', async () => {
    if (!servicioForm) return;
    const slug = (servicioForm.elements.namedItem('slug') as HTMLInputElement).value.trim();
    if (!slug) return;
    const confirmed = await askAdminConfirm(
      `Se eliminará permanentemente el servicio "${slug}" de Supabase.`,
      '¿Eliminar servicio?'
    );
    if (!confirmed) return;
    const res = await fetch('/api/admin/servicios', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug }),
    });
    if (res.ok) {
      servicioModal.markClean();
      window.location.reload();
    }
  });
}
