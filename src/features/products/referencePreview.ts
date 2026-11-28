// Local thumbnails only: private originals and upload proofs never become public URLs.
const prefix = "presente-doce:reference-preview:";
const memory = new Map<string, string>();
const maxPreviews = 24;
const maxAge = 24 * 60 * 60 * 1000;

export function referencePreview(path: string): string | undefined {
  if (memory.has(path)) return memory.get(path);
  try {
    const item = JSON.parse(sessionStorage.getItem(prefix + path) || "null");
    if (
      item &&
      Date.now() - item.created < maxAge &&
      /^data:image\/jpeg;base64,/.test(item.src)
    )
      return item.src;
    sessionStorage.removeItem(prefix + path);
  } catch {
    /* Storage may be unavailable. */
  }
}

export async function rememberReferencePreview(path: string, file: File) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    const scale = Math.min(
      1,
      256 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) return;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const src = canvas.toDataURL("image/jpeg", 0.75);
    memory.set(path, src);
    if (memory.size > maxPreviews) memory.delete(memory.keys().next().value!);
    try {
      const keys = Object.keys(sessionStorage).filter((key) =>
        key.startsWith(prefix),
      );
      for (const key of keys.slice(
        0,
        Math.max(0, keys.length - maxPreviews + 1),
      ))
        sessionStorage.removeItem(key);
      sessionStorage.setItem(
        prefix + path,
        JSON.stringify({ created: Date.now(), src }),
      );
    } catch {
      /* Keep the in-memory thumbnail without blocking the purchase. */
    }
  } catch {
    /* A thumbnail failure must not discard a successful private upload. */
  } finally {
    URL.revokeObjectURL(url);
  }
}
