import { uploadSignedToCloudinary } from './cloudinaryUpload';
import { showAdminToast } from './adminCms';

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

export function initAdminSections(): void {
  const configs: Array<{
    key: 'home_hero' | 'contact_banner' | 'about_page';
    modalId: string;
    formId: string;
    fileId: string;
    inputId: string;
    statusId: string;
    previewBoxId: string;
    previewImgId: string;
  }> = [
    {
      key: 'home_hero',
      modalId: 'modal_home_hero',
      formId: 'form_home_hero',
      fileId: 'file_home_hero',
      inputId: 'img_home_hero',
      statusId: 'status_home_hero',
      previewBoxId: 'pbox_home_hero',
      previewImgId: 'pimg_home_hero',
    },
    {
      key: 'contact_banner',
      modalId: 'modal_contact_banner',
      formId: 'form_contact_banner',
      fileId: 'file_contact_banner',
      inputId: 'img_contact_banner',
      statusId: 'status_contact_banner',
      previewBoxId: 'pbox_contact_banner',
      previewImgId: 'pimg_contact_banner',
    },
    {
      key: 'about_page',
      modalId: 'modal_about_page',
      formId: 'form_about_page',
      fileId: 'file_about_page',
      inputId: 'img_about_page',
      statusId: 'status_about_page',
      previewBoxId: 'pbox_about_page',
      previewImgId: 'pimg_about_page',
    },
  ];

  configs.forEach((cfg) => {
    const dialog = document.getElementById(cfg.modalId) as HTMLDialogElement | null;
    const form = document.getElementById(cfg.formId) as HTMLFormElement | null;
    const imgInput = document.getElementById(cfg.inputId) as HTMLInputElement | null;
    const statusEl = document.getElementById(cfg.statusId);

    document.querySelector(`[data-open-section="${cfg.key}"]`)?.addEventListener('click', () => {
      updatePreview(cfg.previewBoxId, cfg.previewImgId, imgInput?.value);
      dialog?.showModal();
    });

    dialog?.querySelector('[data-modal-close]')?.addEventListener('click', () => dialog.close());
    dialog?.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });

    imgInput?.addEventListener('input', () => {
      updatePreview(cfg.previewBoxId, cfg.previewImgId, imgInput.value);
    });

    document.getElementById(cfg.fileId)?.addEventListener('change', async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file || !imgInput) return;
      const res = await uploadSignedToCloudinary(file, 'centella/secciones', (msg) => {
        if (statusEl) statusEl.textContent = msg;
      });
      if (res.ok && res.url) {
        imgInput.value = res.url;
        updatePreview(cfg.previewBoxId, cfg.previewImgId, res.url);
        showAdminToast('Imagen subida a Cloudinary.');
      } else if (res.error) {
        showAdminToast(res.error, true);
      }
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const content: Record<string, string> = {};
      fd.forEach((value, key) => {
        content[key] = String(value).trim();
      });

      const res = await fetch('/api/admin/secciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: cfg.key, content }),
      });
      const json = (await res.json()) as { error?: string };
      if (res.ok) {
        dialog?.close();
        showAdminToast('Sección guardada. Presiona "PUBLICAR CAMBIOS" para actualizar el sitio.');
      } else {
        showAdminToast(json.error || 'Error al guardar sección', true);
      }
    });
  });
}
