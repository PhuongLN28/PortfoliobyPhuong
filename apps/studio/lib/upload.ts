export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif'];

export class UploadError extends Error {}

/** Kiểm tra phía client (API vẫn kiểm tra lại): loại ảnh và dung lượng. */
export function validateImage(file: Pick<File, 'type' | 'size'>): string | null {
  if (!IMAGE_TYPES.includes(file.type))
    return 'Only PNG, JPEG, WebP, GIF or AVIF images are supported.';
  if (file.size > MAX_IMAGE_BYTES) return 'Images can be up to 10 MB.';
  return null;
}

/**
 * Upload ảnh bằng presigned URL: xin URL từ Studio (đã đăng nhập, token admin ở server),
 * rồi PUT thẳng lên bucket S3-compatible. Trả về URL công khai của ảnh.
 */
export async function uploadImage(file: File): Promise<string> {
  const invalid = validateImage(file);
  if (invalid) throw new UploadError(invalid);

  const res = await fetch('/api/uploads/presign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filename: file.name || 'image',
      content_type: file.type,
      size: file.size,
    }),
  });
  if (res.status === 503)
    throw new UploadError(
      'Image storage is not configured yet (set the S3_* variables on the API).',
    );
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new UploadError(body.error ?? `Could not start the upload (${res.status}).`);
  }
  const presign = (await res.json()) as {
    upload_url: string;
    public_url: string;
    headers: Record<string, string>;
  };

  let put: Response;
  try {
    put = await fetch(presign.upload_url, { method: 'PUT', headers: presign.headers, body: file });
  } catch {
    throw new UploadError(
      'Upload failed. Check the bucket CORS settings allow PUT from this origin.',
    );
  }
  if (!put.ok) throw new UploadError(`Upload failed (${put.status}).`);
  return presign.public_url;
}
