import { uploadSignedToCloudinary } from './cloudinaryUpload';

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

export function initAdminCms(activeTabClass: string): void {
  // 1. Pestañas
  const tabBtns = document.querySelectorAll<HTMLButtonElement>('[data-tab]');
  const tabPanels = document.querySelectorAll<HTMLElement>('[data-tab-panel]');
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      tabBtns.forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle(activeTabClass, isActive);
        b.setAttribute('aria-selected', String(isActive));
      });
      tabPanels.forEach((panel) => {
        panel.hidden = panel.dataset.tabPanel !== target;
      });
    });
  });

  // 2. Subidas firmadas a Cloudinary + Vista previa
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

  // 3. CRUD Proyectos
  const proyectoForm = document.getElementById('proyectoForm') as HTMLFormElement | null;
  const deleteProyectoBtn = document.getElementById('deleteProyectoBtn') as HTMLButtonElement | null;

  document.querySelectorAll<HTMLButtonElement>('#proyectosList [data-proyecto]').forEach((row) => {
    row.addEventListener('click', () => {
      if (!proyectoForm || !row.dataset.proyecto) return;
      const p = JSON.parse(row.dataset.proyecto);
      (proyectoForm.elements.namedItem('slug') as HTMLInputElement).value = p.slug || '';
      (proyectoForm.elements.namedItem('order') as HTMLInputElement).value = String(p.order ?? 1);
      (proyectoForm.elements.namedItem('projectTitle') as HTMLInputElement).value = p.title || '';
      (proyectoForm.elements.namedItem('artist') as HTMLInputElement).value = p.artist || '';
      (proyectoForm.elements.namedItem('year') as HTMLInputElement).value = p.year || '';
      (proyectoForm.elements.namedItem('category') as HTMLInputElement).value = p.category || '';
      (proyectoForm.elements.namedItem('coverImage') as HTMLInputElement).value = p.coverImage || '';
      (proyectoForm.elements.namedItem('description') as HTMLTextAreaElement).value = p.description || '';
      (proyectoForm.elements.namedItem('featured') as HTMLInputElement).checked = Boolean(p.featured);
      (proyectoForm.elements.namedItem('active') as HTMLInputElement).checked = p.active !== false;
      updatePreview('proyectoPreviewBox', 'proyectoPreviewImg', p.coverImage);
      if (deleteProyectoBtn) deleteProyectoBtn.hidden = false;
    });
  });

  document.getElementById('newProyectoBtn')?.addEventListener('click', () => {
    proyectoForm?.reset();
    updatePreview('proyectoPreviewBox', 'proyectoPreviewImg', '');
    if (deleteProyectoBtn) deleteProyectoBtn.hidden = true;
  });

  proyectoForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(proyectoForm);
    const payload = {
      slug: String(fd.get('slug') ?? '').trim(),
      order: Number(fd.get('order')) || 1,
      title: String(fd.get('projectTitle') ?? '').trim(),
      artist: String(fd.get('artist') ?? '').trim(),
      year: String(fd.get('year') ?? '').trim(),
      category: String(fd.get('category') ?? '').trim(),
      coverImage: String(fd.get('coverImage') ?? '').trim(),
      description: String(fd.get('description') ?? '').trim(),
      featured: fd.get('featured') === 'on',
      active: fd.get('active') === 'on',
    };

    const res = await fetch('/api/admin/proyectos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { error?: string };
    if (res.ok) {
      showAdminToast('Producción guardada. Presiona "PUBLICAR CAMBIOS" para actualizar el sitio.');
    } else {
      showAdminToast(json.error || 'Error al guardar producción', true);
    }
  });

  deleteProyectoBtn?.addEventListener('click', async () => {
    if (!proyectoForm) return;
    const slug = (proyectoForm.elements.namedItem('slug') as HTMLInputElement).value.trim();
    if (!slug || !confirm(`¿Eliminar el proyecto "${slug}"?`)) return;
    const res = await fetch('/api/admin/proyectos', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug }),
    });
    if (res.ok) window.location.reload();
  });

  // 4. CRUD Servicios
  const servicioForm = document.getElementById('servicioForm') as HTMLFormElement | null;
  const deleteServicioBtn = document.getElementById('deleteServicioBtn') as HTMLButtonElement | null;

  document.querySelectorAll<HTMLButtonElement>('#serviciosList [data-servicio]').forEach((row) => {
    row.addEventListener('click', () => {
      if (!servicioForm || !row.dataset.servicio) return;
      const s = JSON.parse(row.dataset.servicio);
      (servicioForm.elements.namedItem('slug') as HTMLInputElement).value = s.slug || '';
      (servicioForm.elements.namedItem('number') as HTMLInputElement).value = s.number || '';
      (servicioForm.elements.namedItem('order') as HTMLInputElement).value = String(s.order ?? 1);
      (servicioForm.elements.namedItem('serviceTitle') as HTMLInputElement).value = s.title || '';
      (servicioForm.elements.namedItem('tagline') as HTMLInputElement).value = s.tagline || '';
      (servicioForm.elements.namedItem('image') as HTMLInputElement).value = s.image || '';
      (servicioForm.elements.namedItem('summary') as HTMLTextAreaElement).value = s.summary || '';
      (servicioForm.elements.namedItem('detailsText') as HTMLTextAreaElement).value = Array.isArray(s.details)
        ? s.details.join('\n')
        : '';
      (servicioForm.elements.namedItem('active') as HTMLInputElement).checked = s.active !== false;
      updatePreview('servicioPreviewBox', 'servicioPreviewImg', s.image);
      if (deleteServicioBtn) deleteServicioBtn.hidden = false;
    });
  });

  document.getElementById('newServicioBtn')?.addEventListener('click', () => {
    servicioForm?.reset();
    updatePreview('servicioPreviewBox', 'servicioPreviewImg', '');
    if (deleteServicioBtn) deleteServicioBtn.hidden = true;
  });

  servicioForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(servicioForm);
    const details = String(fd.get('detailsText') ?? '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload = {
      slug: String(fd.get('slug') ?? '').trim(),
      number: String(fd.get('number') ?? '').trim(),
      order: Number(fd.get('order')) || 1,
      title: String(fd.get('serviceTitle') ?? '').trim(),
      tagline: String(fd.get('tagline') ?? '').trim(),
      image: String(fd.get('image') ?? '').trim() || undefined,
      summary: String(fd.get('summary') ?? '').trim(),
      details,
      active: fd.get('active') === 'on',
    };

    const res = await fetch('/api/admin/servicios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { error?: string };
    if (res.ok) {
      showAdminToast('Servicio guardado. Presiona "PUBLICAR CAMBIOS" para actualizar el sitio.');
    } else {
      showAdminToast(json.error || 'Error al guardar servicio', true);
    }
  });

  deleteServicioBtn?.addEventListener('click', async () => {
    if (!servicioForm) return;
    const slug = (servicioForm.elements.namedItem('slug') as HTMLInputElement).value.trim();
    if (!slug || !confirm(`¿Eliminar el servicio "${slug}"?`)) return;
    const res = await fetch('/api/admin/servicios', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug }),
    });
    if (res.ok) window.location.reload();
  });
}
