// Allowlist de tipos de imagen aceptados para subidas a Vercel Blob. Usar el
// MIME type verificado (nunca la extensión del nombre de archivo del cliente)
// para la extensión real y el contentType explícito del blob — evita que un
// archivo .svg disfrazado de imagen termine serviéndose con contentType image/svg+xml.
const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export function extensionParaImagen(mimeType: string): string | null {
  return ALLOWED_IMAGE_TYPES[mimeType] ?? null;
}
