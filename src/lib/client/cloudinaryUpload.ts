export type CloudinaryFolder =
  | 'centella/covers'
  | 'centella/servicios'
  | 'centella/estudio'
  | 'centella/secciones';

interface SignResponse {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
  error?: string;
}

export interface UploadResult {
  ok: boolean;
  url?: string;
  error?: string;
}

/**
 * Solicita una firma SHA-1 al servidor y sube el archivo directo a Cloudinary.
 */
export async function uploadSignedToCloudinary(
  file: File,
  folder: CloudinaryFolder,
  onStatus?: (message: string) => void
): Promise<UploadResult> {
  onStatus?.('Firmando subida segura...');

  try {
    const signRes = await fetch('/api/cloudinary/sign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folder }),
    });
    const signData = (await signRes.json()) as SignResponse;

    if (!signRes.ok) {
      const msg = signData.error || 'Error firmando subida';
      onStatus?.(msg);
      return { ok: false, error: msg };
    }

    onStatus?.('Subiendo imagen a Cloudinary...');
    const fd = new FormData();
    fd.append('file', file);
    fd.append('api_key', signData.apiKey);
    fd.append('timestamp', String(signData.timestamp));
    fd.append('signature', signData.signature);
    fd.append('folder', signData.folder);

    const uploadRes = await fetch(
      `https://api.cloudinary.com/v1_1/${signData.cloudName}/image/upload`,
      { method: 'POST', body: fd }
    );
    const uploadData = (await uploadRes.json()) as {
      secure_url?: string;
      error?: { message?: string };
    };

    if (!uploadRes.ok || !uploadData.secure_url) {
      const msg = uploadData.error?.message || 'Error subiendo a Cloudinary';
      onStatus?.(msg);
      return { ok: false, error: msg };
    }

    onStatus?.('Imagen subida correctamente.');
    return { ok: true, url: uploadData.secure_url };
  } catch {
    const msg = 'Error de red durante la subida.';
    onStatus?.(msg);
    return { ok: false, error: msg };
  }
}
