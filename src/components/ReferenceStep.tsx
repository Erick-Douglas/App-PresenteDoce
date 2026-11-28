import { ImagePlus } from "lucide-react";
import { useState } from "react";
import type { OrderReferences } from "../config/types";
import { storeAction } from "../features/platform/api";
import { uploadOrderReference } from "../features/products/catalogApi";

export function ReferenceStep({ value, onChange, onBusy }: {
  value: OrderReferences;
  onChange: (next: OrderReferences) => void;
  onBusy: (busy: boolean) => void;
}) {
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(0);

  async function upload(slot: number, file: File) {
    setErrors((current) => ({ ...current, [slot]: "" }));
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size < 1 || file.size > 2097152) {
      setErrors((current) => ({ ...current, [slot]: "Use JPEG, PNG ou WebP de até 2 MiB." }));
      return;
    }
    setBusy(slot);
    onBusy(true);
    try {
      const permit = await storeAction<{ path: string; uploadToken: string; proof: string }>("reference.permit", {
        draft: value.draft, slot, mime: file.type, size: file.size,
      });
      await uploadOrderReference(permit.path, permit.uploadToken, file);
      onChange({ ...value, photos: [...value.photos.filter((photo) => photo.slot !== slot), { slot, path: permit.path, proof: permit.proof }] });
    } catch (cause) {
      setErrors((current) => ({ ...current, [slot]: cause instanceof Error ? cause.message : "Não foi possível enviar. Pode continuar sem a foto." }));
    } finally {
      setBusy(0);
      onBusy(false);
    }
  }

  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted">Etapa opcional. Adicione até duas fotos ou descreva o que tem em mente.</p>
      <div className="reference-slots">
        {[1, 2].map((slot) => {
          const attached = value.photos.some((photo) => photo.slot === slot);
          return (
            <div key={slot} className="reference-slot">
              <label className="reference-upload">
                <ImagePlus size={22} strokeWidth={1.5} aria-hidden="true" />
                <span>{attached ? "Substituir" : "Adicionar"} foto {slot}</span>
                <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={!!busy} onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (file) void upload(slot, file);
                }} />
              </label>
              {busy === slot && <p role="status">A enviar…</p>}
              {errors[slot] && <p role="alert" className="module-error">{errors[slot]}</p>}
              {attached && <button className="ui-quiet-action" type="button" disabled={!!busy} onClick={() => onChange({ ...value, photos: value.photos.filter((photo) => photo.slot !== slot) })}>Remover foto {slot}</button>}
            </div>
          );
        })}
      </div>
      <label className="module-field">
        Texto de referência (opcional)
        <textarea className="ui-field" maxLength={300} value={value.text} disabled={!!busy} onChange={(event) => onChange({ ...value, text: event.target.value })} />
      </label>
    </div>
  );
}
